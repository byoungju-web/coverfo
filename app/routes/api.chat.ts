import { type ActionFunctionArgs } from '@remix-run/cloudflare';
import { createDataStream, generateId } from 'ai';
import { MAX_RESPONSE_SEGMENTS, MAX_TOKENS, type FileMap } from '~/lib/.server/llm/constants';
import { CONTINUE_PROMPT } from '~/lib/common/prompts/prompts';
import { streamText, type Messages, type StreamingOptions } from '~/lib/.server/llm/stream-text';
import type { IProviderSetting } from '~/types/model';
import { createScopedLogger } from '~/utils/logger';
import { getFilePaths, selectContext } from '~/lib/.server/llm/select-context';
import type { ContextAnnotation, ProgressAnnotation } from '~/types/context';
import { WORK_DIR } from '~/utils/constants';
import { createSummary } from '~/lib/.server/llm/create-summary';
import { extractPropertiesFromMessage } from '~/lib/.server/llm/utils';
import type { DesignScheme } from '~/types/design-scheme';
import { MCPService } from '~/lib/services/mcpService';
import { StreamRecoveryManager } from '~/lib/.server/llm/stream-recovery';
import { autoSearchQuery, braveSearch, formatBraveResults } from '~/lib/.server/brave'; // coverfo Brave 자동 검색
import { buildTooLong, chatGate, chatGateDone, chatGateUndoer, forceBuildModel, forceDiscussModel, lengthNote } from '~/lib/engine/chat-gate'; // coverfo 로그인·무료 횟수·크레딧 (서버 확인)
import { addHereNote } from '~/lib/engine/here-note'; // coverfo v857 📍 지금 있는 나라
import { cfAnswerRun, cfNearReply, cfWeatherReply } from '~/lib/engine/cf-answer'; // coverfo v858 💬 짧은 답 · 🌤 날씨 바로 답
import { cfStepRun } from '~/lib/.server/cfstep'; // coverfo v674 🪜 chat 단계 모드 (자료 먼저 모으고 AI 는 한 번)

export async function action(args: ActionFunctionArgs) {
  return chatAction(args);
}

const logger = createScopedLogger('api.chat');

function parseCookies(cookieHeader: string): Record<string, string> {
  const cookies: Record<string, string> = {};

  const items = cookieHeader.split(';').map((cookie) => cookie.trim());

  items.forEach((item) => {
    const [name, ...rest] = item.split('=');

    if (name && rest) {
      const decodedName = decodeURIComponent(name.trim());
      const decodedValue = decodeURIComponent(rest.join('=').trim());
      cookies[decodedName] = decodedValue;
    }
  });

  return cookies;
}

async function chatAction({ context, request }: ActionFunctionArgs) {
  const streamRecovery = new StreamRecoveryManager({
    timeout: 45000,
    maxRetries: 2,
    onTimeout: () => {
      logger.warn('Stream timeout - attempting recovery');
    },
  });

  const { messages, files, promptId, contextOptimization, supabase, chatMode, designScheme, maxLLMSteps, cfNear } =
    await request.json<{
      messages: Messages;
      files: any;
      promptId?: string;
      contextOptimization: boolean;
      chatMode: 'discuss' | 'build';
      designScheme?: DesignScheme;
      supabase?: {
        isConnected: boolean;
        hasSelectedProject: boolean;
        credentials?: {
          anonKey?: string;
          supabaseUrl?: string;
        };
      };
      maxLLMSteps: number;
      cfNear?: { x: number; y: number } | null; // coverfo v869 📍 폰 위치 (지역 없이 장소를 물었을 때만)
    }>();

  /* v858 🌤 날씨만 묻는 말은 기상청 자료로 바로 답한다 (AI·검색 없음 → 요금 문지기보다 먼저 · 크레딧 0) */
  if (chatMode === 'discuss') {
    const wx = await cfWeatherReply({ env: (context.cloudflare?.env || {}) as any, request, messages: messages as any[] });

    if (wx) {
      return wx;
    }

    /* v869 📍 지역 없이 "맛집 알려줘" → 폰 위치 둘레의 관광공사 자료로 바로 답한다 (AI 없음 · 크레딧 0 · 위치는 저장하지 않음) */
    const near = await cfNearReply({ env: (context.cloudflare?.env || {}) as any, request, messages: messages as any[], pos: cfNear });

    if (near) {
      return near;
    }
  }

  /*
   * coverfo 요금 문지기 (2026-10-10, v210 글 답변 1회 0.2 = 1크레딧에 5회): 로그인 · 크레딧(앱 생성 8)을 서버가 직접 확인합니다.
   * 화면을 거치지 않고 이 주소를 직접 불러도 같은 확인을 거치므로, 로그인 없이·한도 없이 쓸 수 없습니다.
   */
  const gateMode: 'discuss' | 'build' = chatMode === 'discuss' ? 'discuss' : 'build';

  // v929 앱 생성: 보내는 대화가 너무 길면 크레딧을 빼기 전에 막음
  const tooLong = gateMode === 'build' ? buildTooLong(messages as any[], files, contextOptimization) : null;

  if (tooLong) {
    return tooLong;
  }

  const gate = await chatGate(request, (context.cloudflare?.env || {}) as any, gateMode);

  if (gate.deny) {
    return gate.deny;
  }

  const gateEnv: any = context.cloudflare?.env || {};
  const undoOnce = chatGateUndoer(gateEnv, gate.charge);
  const cfStepUndo: { fn: null | (() => Promise<void>) } = { fn: null }; // v674 단계 모드로 더 뺀 크레딧 되돌리기

  // 응답이 끝난 뒤에도 되돌리기가 끝까지 실행되게 (Cloudflare waitUntil)
  const undoCharge = () => {
    const p = Promise.all([undoOnce(), cfStepUndo.fn ? cfStepUndo.fn() : null]).then(() => undefined);
    const w = (context as any).cloudflare?.ctx;

    if (w && typeof w.waitUntil === 'function') {
      w.waitUntil(p);
    }

    return p;
  };

  // 글 답변은 서버가 정한 저가 모델로만 (직접 호출로 비싼 모델을 쓰지 못하게)
  if (gateMode === 'discuss') {
    forceDiscussModel(messages as any[], gateEnv);
  } else {
    forceBuildModel(messages as any[], gateEnv); // v929 앱 생성도 서버가 정한 모델로만
  }

  const cookieHeader = request.headers.get('Cookie');
  const apiKeys = JSON.parse(parseCookies(cookieHeader || '').apiKeys || '{}');
  const providerSettings: Record<string, IProviderSetting> = JSON.parse(
    parseCookies(cookieHeader || '').providers || '{}',
  );

  const cumulativeUsage = {
    completionTokens: 0,
    promptTokens: 0,
    totalTokens: 0,
  };
  const encoder: TextEncoder = new TextEncoder();
  let progressCounter: number = 1;
  let segments = 1; // v929 이어 쓰기까지 더한 답 조각 수 (예전 확인은 늘 0이라 끝없이 이어 쓸 수 있었음)

  try {
    const mcpService = MCPService.getInstance();
    const totalMessageContent = messages.reduce((acc, message) => acc + message.content, '');
    logger.debug(`Total message length: ${totalMessageContent.split(' ').length}, words`);

    let lastChunk: string | undefined = undefined;

    const dataStream = createDataStream({
      async execute(dataStream) {
        streamRecovery.startMonitoring();

        const filePaths = getFilePaths(files || {});
        let filteredFiles: FileMap | undefined = undefined;
        let summary: string | undefined = undefined;
        let messageSliceId = 0;

        const processedMessages = await mcpService.processToolInvocations(messages, dataStream);

        /*
         * ── coverfo: Brave 자동 검색 (B 방식) ──────────────────────────────
         * 글 답변(discuss)에서 마지막 사용자 메시지가 최신 정보를 묻는 것처럼 보이면
         * (또는 "검색:" 으로 시작하면) Brave 로 먼저 찾아 그 결과를 메시지 뒤에 붙여 모델에 넘깁니다.
         * 키가 없거나 검색이 실패하면 아무것도 붙이지 않고 그냥 진행합니다(채팅이 막히지 않게).
         *
         * v674 🪜 단계 모드: 여행 코스·알아보기·포도야 비서 일이면 cfstep.ts 가 자료(관광공사·기상청·Brave)를 먼저 모아
         * 메시지 뒤에 붙이고, 답에 'cfstep' 주석(장소·사진·좌표)을 달아 화면이 지도·장소 카드로 그립니다.
         * 그때는 아래 자동 검색을 하지 않습니다 (검색을 두 번 하지 않게). 실패하면 지금처럼 그냥 진행합니다.
         */
        let cfStepOn = false;

        if (chatMode === 'discuss') {
          const say = (label: string, message: string, done: boolean) =>
            dataStream.writeData({
              type: 'progress',
              label,
              status: done ? 'complete' : 'in-progress',
              order: progressCounter++,
              message,
            } satisfies ProgressAnnotation);

          /* v858 💬 여행 코스·비서 일이 아니면 짧은 답 (Brave 본문 검색 1번) — 맡았으면 단계 모드·옛 자동 검색을 건너뜀 */
          try {
            cfStepOn = await cfAnswerRun({
              env: (context.cloudflare?.env || {}) as any,
              auth: request.headers.get('Authorization') || '',
              messages: processedMessages as any[],
              progress: say,
              annotate: (a: any) => dataStream.writeMessageAnnotation(a),
            });
          } catch (e: any) {
            logger.warn('cf answer skipped: ' + String(e?.message || e));
          }
        }

        if (chatMode === 'discuss' && !cfStepOn) {
          try {
            const run = await cfStepRun({
              env: (context.cloudflare?.env || {}) as any,
              request,
              messages: processedMessages as any[],
              charge: gate.charge,
              progress: (label: string, message: string, done: boolean) =>
                dataStream.writeData({
                  type: 'progress',
                  label,
                  status: done ? 'complete' : 'in-progress',
                  order: progressCounter++,
                  message,
                } satisfies ProgressAnnotation),
              annotate: (a: any) => dataStream.writeMessageAnnotation(a),
            });

            if (run) {
              cfStepOn = true;
              cfStepUndo.fn = run.undo;
            }
          } catch (e: any) {
            logger.warn('cf step mode skipped: ' + String(e?.message || e));
          }
        }

        try {
          const braveEnv: any = context.cloudflare?.env;
          const lastUser = processedMessages.filter((m) => m.role === 'user').slice(-1)[0];
          const lastText = lastUser && typeof lastUser.content === 'string' ? lastUser.content : '';
          const q = !cfStepOn && chatMode === 'discuss' && braveEnv?.BRAVE_API_KEY ? autoSearchQuery(lastText) : null;

          if (q && lastUser) {
            dataStream.writeData({
              type: 'progress',
              label: 'search',
              status: 'in-progress',
              order: progressCounter++,
              message: 'Searching the web',
            } satisfies ProgressAnnotation);

            const results = await braveSearch(braveEnv, q, 8);

            if (results.length) {
              (lastUser as any).content = `${lastText}\n\n${formatBraveResults(q, results)}`;
            }

            dataStream.writeData({
              type: 'progress',
              label: 'search',
              status: 'complete',
              order: progressCounter++,
              message: results.length ? `Found ${results.length} web results` : 'No web results',
            } satisfies ProgressAnnotation);
          }
        } catch (e: any) {
          logger.warn('Brave auto search skipped: ' + String(e?.message || e));
        }

        if (chatMode === 'discuss') {
          addHereNote(processedMessages as any[], cookieHeader); // 📍 지금 있는 나라 기준으로 답하게
        }

        if (processedMessages.length > 3) {
          messageSliceId = processedMessages.length - 3;
        }

        if (filePaths.length > 0 && contextOptimization) {
          logger.debug('Generating Chat Summary');
          dataStream.writeData({
            type: 'progress',
            label: 'summary',
            status: 'in-progress',
            order: progressCounter++,
            message: 'Analysing Request',
          } satisfies ProgressAnnotation);

          // Create a summary of the chat
          console.log(`Messages count: ${processedMessages.length}`);

          summary = await createSummary({
            messages: [...processedMessages],
            env: context.cloudflare?.env,
            apiKeys,
            providerSettings,
            promptId,
            contextOptimization,
            onFinish(resp) {
              if (resp.usage) {
                logger.debug('createSummary token usage', JSON.stringify(resp.usage));
                cumulativeUsage.completionTokens += resp.usage.completionTokens || 0;
                cumulativeUsage.promptTokens += resp.usage.promptTokens || 0;
                cumulativeUsage.totalTokens += resp.usage.totalTokens || 0;
              }
            },
          });
          dataStream.writeData({
            type: 'progress',
            label: 'summary',
            status: 'complete',
            order: progressCounter++,
            message: 'Analysis Complete',
          } satisfies ProgressAnnotation);

          dataStream.writeMessageAnnotation({
            type: 'chatSummary',
            summary,
            chatId: processedMessages.slice(-1)?.[0]?.id,
          } as ContextAnnotation);

          // Update context buffer
          logger.debug('Updating Context Buffer');
          dataStream.writeData({
            type: 'progress',
            label: 'context',
            status: 'in-progress',
            order: progressCounter++,
            message: 'Determining Files to Read',
          } satisfies ProgressAnnotation);

          // Select context files
          console.log(`Messages count: ${processedMessages.length}`);
          filteredFiles = await selectContext({
            messages: [...processedMessages],
            env: context.cloudflare?.env,
            apiKeys,
            files,
            providerSettings,
            promptId,
            contextOptimization,
            summary,
            onFinish(resp) {
              if (resp.usage) {
                logger.debug('selectContext token usage', JSON.stringify(resp.usage));
                cumulativeUsage.completionTokens += resp.usage.completionTokens || 0;
                cumulativeUsage.promptTokens += resp.usage.promptTokens || 0;
                cumulativeUsage.totalTokens += resp.usage.totalTokens || 0;
              }
            },
          });

          if (filteredFiles) {
            logger.debug(`files in context : ${JSON.stringify(Object.keys(filteredFiles))}`);
          }

          dataStream.writeMessageAnnotation({
            type: 'codeContext',
            files: Object.keys(filteredFiles).map((key) => {
              let path = key;

              if (path.startsWith(WORK_DIR)) {
                path = path.replace(WORK_DIR, '');
              }

              return path;
            }),
          } as ContextAnnotation);

          dataStream.writeData({
            type: 'progress',
            label: 'context',
            status: 'complete',
            order: progressCounter++,
            message: 'Code Files Selected',
          } satisfies ProgressAnnotation);

          // logger.debug('Code Files Selected');
        }

        const options: StreamingOptions = {
          supabaseConnection: supabase,
          toolChoice: 'auto',
          tools: mcpService.toolsWithoutExecute,
          maxSteps: Math.min(5, Math.max(1, Math.floor(Number(maxLLMSteps)) || 1)), // v929 화면이 보낸 수를 그대로 믿지 않음
          onStepFinish: ({ toolCalls }) => {
            // add tool call annotations for frontend processing
            toolCalls.forEach((toolCall) => {
              mcpService.processToolCall(toolCall, dataStream);
            });
          },
          onFinish: async ({ text: content, finishReason, usage }) => {
            logger.debug('usage', JSON.stringify(usage));

            if (usage) {
              cumulativeUsage.completionTokens += usage.completionTokens || 0;
              cumulativeUsage.promptTokens += usage.promptTokens || 0;
              cumulativeUsage.totalTokens += usage.totalTokens || 0;
            }

            // v929 앱 생성은 1조각, 글 답변은 2조각까지. 한도에서 끊기면 오류 대신 안내를 붙이고 정상으로 끝냄
            const atLimit = finishReason === 'length' && segments >= (gateMode === 'build' ? 1 : MAX_RESPONSE_SEGMENTS);

            if (atLimit && gateMode === 'build') {
              dataStream.write(`0:${JSON.stringify(lengthNote(content))}\n`);
            }

            if (finishReason !== 'length' || atLimit) {
              await chatGateDone(gateEnv, gate.charge); // coverfo: 크레딧 작업 기록 '완료'

              dataStream.writeMessageAnnotation({
                type: 'usage',
                value: {
                  completionTokens: cumulativeUsage.completionTokens,
                  promptTokens: cumulativeUsage.promptTokens,
                  totalTokens: cumulativeUsage.totalTokens,
                },
              });
              dataStream.writeData({
                type: 'progress',
                label: 'response',
                status: 'complete',
                order: progressCounter++,
                message: 'Response Generated',
              } satisfies ProgressAnnotation);
              await new Promise((resolve) => setTimeout(resolve, 0));

              // stream.close();
              return;
            }

            segments++;
            logger.info(`Reached max token limit (${MAX_TOKENS}): Continuing message (segment ${segments})`);

            const lastUserMessage = processedMessages.filter((x) => x.role == 'user').slice(-1)[0];
            const { model, provider } = extractPropertiesFromMessage(lastUserMessage);
            processedMessages.push({ id: generateId(), role: 'assistant', content });
            processedMessages.push({
              id: generateId(),
              role: 'user',
              content: `[Model: ${model}]\n\n[Provider: ${provider}]\n\n${CONTINUE_PROMPT}`,
            });

            const result = await streamText({
              messages: [...processedMessages],
              env: context.cloudflare?.env,
              options,
              apiKeys,
              files,
              providerSettings,
              promptId,
              contextOptimization,
              contextFiles: filteredFiles,
              chatMode,
              designScheme,
              summary,
              messageSliceId,
            });

            result.mergeIntoDataStream(dataStream);

            (async () => {
              for await (const part of result.fullStream) {
                if (part.type === 'error') {
                  const error: any = part.error;
                  logger.error(`${error}`);

                  return;
                }
              }
            })();

            return;
          },
        };

        dataStream.writeData({
          type: 'progress',
          label: 'response',
          status: 'in-progress',
          order: progressCounter++,
          message: 'Generating Response',
        } satisfies ProgressAnnotation);

        const result = await streamText({
          messages: [...processedMessages],
          env: context.cloudflare?.env,
          options,
          apiKeys,
          files,
          providerSettings,
          promptId,
          contextOptimization,
          contextFiles: filteredFiles,
          chatMode,
          designScheme,
          summary,
          messageSliceId,
        });

        (async () => {
          for await (const part of result.fullStream) {
            streamRecovery.updateActivity();

            if (part.type === 'error') {
              const error: any = part.error;
              logger.error('Streaming error:', error);
              streamRecovery.stop();
              await undoCharge(); // coverfo: 답을 못 만들었으면 크레딧·무료 횟수 되돌림

              // Enhanced error handling for common streaming issues
              if (error.message?.includes('Invalid JSON response')) {
                logger.error('Invalid JSON response detected - likely malformed API response');
              } else if (error.message?.includes('token')) {
                logger.error('Token-related error detected - possible token limit exceeded');
              }

              return;
            }
          }
          streamRecovery.stop();
        })();
        result.mergeIntoDataStream(dataStream);
      },
      onError: (error: any) => {
        undoCharge(); // coverfo: 답을 못 만들었으면 크레딧·무료 횟수 되돌림

        // Provide more specific error messages for common issues
        const errorMessage = error.message || 'Unknown error';

        if (errorMessage.includes('model') && errorMessage.includes('not found')) {
          return 'Custom error: Invalid model selected. Please check that the model name is correct and available.';
        }

        if (errorMessage.includes('Invalid JSON response')) {
          return 'Custom error: The AI service returned an invalid response. This may be due to an invalid model name, API rate limiting, or server issues. Try selecting a different model or check your API key.';
        }

        if (
          errorMessage.includes('API key') ||
          errorMessage.includes('unauthorized') ||
          errorMessage.includes('authentication')
        ) {
          return 'Custom error: Invalid or missing API key. Please check your API key configuration.';
        }

        if (errorMessage.includes('token') && errorMessage.includes('limit')) {
          return 'Custom error: Token limit exceeded. The conversation is too long for the selected model. Try using a model with larger context window or start a new conversation.';
        }

        if (errorMessage.includes('rate limit') || errorMessage.includes('429')) {
          return 'Custom error: API rate limit exceeded. Please wait a moment before trying again.';
        }

        if (errorMessage.includes('network') || errorMessage.includes('timeout')) {
          return 'Custom error: Network error. Please check your internet connection and try again.';
        }

        return `Custom error: ${errorMessage}`;
      },
    }).pipeThrough(
      new TransformStream({
        transform: (chunk, controller) => {
          if (!lastChunk) {
            lastChunk = ' ';
          }

          if (typeof chunk === 'string') {
            if (chunk.startsWith('g') && !lastChunk.startsWith('g')) {
              controller.enqueue(encoder.encode(`0: "<div class=\\"__boltThought__\\">"\n`));
            }

            if (lastChunk.startsWith('g') && !chunk.startsWith('g')) {
              controller.enqueue(encoder.encode(`0: "</div>\\n"\n`));
            }
          }

          lastChunk = chunk;

          let transformedChunk = chunk;

          if (typeof chunk === 'string' && chunk.startsWith('g')) {
            let content = chunk.split(':').slice(1).join(':');

            if (content.endsWith('\n')) {
              content = content.slice(0, content.length - 1);
            }

            transformedChunk = `0:${content}\n`;
          }

          // Convert the string stream to a byte stream
          const str = typeof transformedChunk === 'string' ? transformedChunk : JSON.stringify(transformedChunk);
          controller.enqueue(encoder.encode(str));
        },
      }),
    );

    // coverfo: 이번 요청의 요금 결과를 화면에 알려 줌 (안내 문구용)
    const cfHeaders: Record<string, string> = {};

    if (gate.charge) {
      cfHeaders['X-CF-Charged'] = String(gate.charge.cost);

      if (gate.charge.freeLeft !== null) {
        cfHeaders['X-CF-Free-Left'] = String(gate.charge.freeLeft);
      }

      if (gate.charge.balance) {
        cfHeaders['X-CF-Balance'] = String(gate.charge.balance.free + gate.charge.balance.paid);
        cfHeaders['X-CF-Free'] = String(gate.charge.balance.free); // 남은 무료 크레딧
        cfHeaders['X-CF-Paid'] = String(gate.charge.balance.paid); // 남은 충전 크레딧
      }

      cfHeaders['X-CF-Used-Free'] = String(gate.charge.usedFree || 0);
      cfHeaders['X-CF-Used-Paid'] = String(gate.charge.usedPaid || 0);

      if (gate.charge.pack) {
        // v210 글 답변 묶음 (1크레딧 = 답변 5회)
        cfHeaders['X-CF-Pack-Left'] = String(gate.charge.pack.left);
        cfHeaders['X-CF-Pack-Size'] = String(gate.charge.pack.size);
        cfHeaders['X-CF-Pack-Bought'] = gate.charge.pack.bought ? '1' : '0';
      }

      if (gate.charge.note) {
        cfHeaders['X-CF-Note'] = gate.charge.note.replace(/[^a-z_]/gi, '').slice(0, 40);
      }
    }

    return new Response(dataStream, {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        Connection: 'keep-alive',
        'Cache-Control': 'no-cache',
        'Text-Encoding': 'chunked',
        ...cfHeaders,
      },
    });
  } catch (error: any) {
    logger.error(error);
    await undoCharge(); // coverfo: 시작도 못 했으면 크레딧·무료 횟수 되돌림

    const errorResponse = {
      error: true,
      message: error.message || 'An unexpected error occurred',
      statusCode: error.statusCode || 500,
      isRetryable: error.isRetryable !== false, // Default to retryable unless explicitly false
      provider: error.provider || 'unknown',
    };

    if (error.message?.includes('API key')) {
      return new Response(
        JSON.stringify({
          ...errorResponse,
          message: 'Invalid or missing API key',
          statusCode: 401,
          isRetryable: false,
        }),
        {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
          statusText: 'Unauthorized',
        },
      );
    }

    return new Response(JSON.stringify(errorResponse), {
      status: errorResponse.statusCode,
      headers: { 'Content-Type': 'application/json' },
      statusText: 'Error',
    });
  }
}
