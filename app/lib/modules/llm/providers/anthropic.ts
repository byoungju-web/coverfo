import { BaseProvider } from '~/lib/modules/llm/base-provider';
import type { ModelInfo } from '~/lib/modules/llm/types';
import type { LanguageModelV1 } from 'ai';
import type { IProviderSetting } from '~/types/model';
import { createAnthropic } from '@ai-sdk/anthropic';

/*
 * Supabase Edge Function relay.
 * Anthropic blocks requests from some Cloudflare locations, so calls go through this relay instead.
 * The x-region header pins the relay to a US region.
 */
const ANTHROPIC_GATEWAY_URL = 'https://pevmgpmpupenubrqwmyl.supabase.co/functions/v1/anthropic-relay';
const RELAY_REGION = 'us-east-1';

/*
 * v929: Claude 5 세대는 temperature · top_p · top_k 를 보내면 400 오류가 난다. 쓰는 도구(AI SDK)가 temperature 0 을 늘 붙이므로 보내기 전에 뺀다.
 * Sonnet 5.5 는 아무 말이 없으면 먼저 오래 생각하고(그 글도 요금) 답하므로, 생각 없이 바로 쓰게 한다 (between_tools).
 * 혹시 생각 칸이 오면 SDK 가 모르는 모양이라 걸러 낸다. 예전 모델은 그대로 지나간다.
 */
const NEW_CLAUDE = /^claude-(?:sonnet|opus|haiku|fable|mythos)-5/;

export async function claudeFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  let body: any = null;

  try {
    body = typeof init?.body === 'string' ? JSON.parse(init.body) : null;
  } catch {
    body = null;
  }

  if (!body || !NEW_CLAUDE.test(String(body.model || ''))) {
    return fetch(input, init);
  }

  delete body.temperature;
  delete body.top_p;
  delete body.top_k;

  if (body.model === 'claude-sonnet-5-5') {
    body.thinking = { type: 'between_tools' };
  }

  const headers = new Headers(init?.headers);
  headers.delete('anthropic-beta'); // 옛 모델의 긴 출력용 표시 — 새 모델에는 필요 없음
  headers.delete('content-length');

  const res = await fetch(input, { ...init, headers, body: JSON.stringify(body) });

  if (!res.ok || !res.body) {
    return res;
  }

  const out = new Headers(res.headers);
  out.delete('content-length');
  out.delete('content-encoding');

  const isThought = (b: any) => b && (b.type === 'thinking' || b.type === 'redacted_thinking');

  if (!body.stream) {
    const j: any = await res.json();

    if (Array.isArray(j.content)) {
      j.content = j.content.filter((b: any) => !isThought(b));
    }

    return new Response(JSON.stringify(j), { status: res.status, headers: out });
  }

  const dec = new TextDecoder();
  const enc = new TextEncoder();
  const hidden = new Set<number>();
  let buf = '';

  const pass = (ev: string) => {
    const line = ev.split('\n').find((l) => l.startsWith('data:'));
    let d: any = null;

    try {
      d = line ? JSON.parse(line.slice(5)) : null;
    } catch {
      return true;
    }

    if (d && d.type === 'content_block_start' && isThought(d.content_block)) {
      hidden.add(d.index);
    }

    return !(d && typeof d.index === 'number' && hidden.has(d.index));
  };

  const filtered = res.body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, c) {
        buf = (buf + dec.decode(chunk, { stream: true })).replace(/\r\n/g, '\n');

        let i = buf.indexOf('\n\n');

        while (i >= 0) {
          const ev = buf.slice(0, i + 2);
          buf = buf.slice(i + 2);

          if (pass(ev)) {
            c.enqueue(enc.encode(ev));
          }

          i = buf.indexOf('\n\n');
        }
      },
      flush(c) {
        buf += dec.decode();

        if (buf && pass(buf)) {
          c.enqueue(enc.encode(buf));
        }
      },
    }),
  );

  return new Response(filtered, { status: res.status, headers: out });
}

export default class AnthropicProvider extends BaseProvider {
  name = 'Anthropic';
  getApiKeyLink = 'https://console.anthropic.com/settings/keys';

  config = {
    apiTokenKey: 'ANTHROPIC_API_KEY',
  };

  staticModels: ModelInfo[] = [
    // v929 채팅 앱 생성용 (chat-gate.ts forceBuildModel)
    {
      name: 'claude-sonnet-5-5',
      label: 'Claude Sonnet 5.5',
      provider: 'Anthropic',
      maxTokenAllowed: 200000,
      maxCompletionTokens: 32000,
    },

    /*
     * Essential fallback models - only the most stable/reliable ones
     * Claude Sonnet 4.6: default model, kept here so it is available even if the models API call fails
     */
    {
      name: 'claude-sonnet-4-6',
      label: 'Claude Sonnet 4.6 (128k context)',
      provider: 'Anthropic',
      maxTokenAllowed: 200000,
      maxCompletionTokens: 128000,
    },

    // Claude 3.5 Sonnet: 200k context, excellent for complex reasoning and coding
    {
      name: 'claude-3-5-sonnet-20241022',
      label: 'Claude 3.5 Sonnet',
      provider: 'Anthropic',
      maxTokenAllowed: 200000,
      maxCompletionTokens: 128000,
    },

    // Claude 3 Haiku: 200k context, fastest and most cost-effective
    {
      name: 'claude-3-haiku-20240307',
      label: 'Claude 3 Haiku',
      provider: 'Anthropic',
      maxTokenAllowed: 200000,
      maxCompletionTokens: 128000,
    },

    // Claude Opus 4: 200k context, 32k output limit (latest flagship model)
    {
      name: 'claude-opus-4-20250514',
      label: 'Claude 4 Opus',
      provider: 'Anthropic',
      maxTokenAllowed: 200000,
      maxCompletionTokens: 32000,
    },
  ];

  async getDynamicModels(
    apiKeys?: Record<string, string>,
    settings?: IProviderSetting,
    serverEnv?: Record<string, string>,
  ): Promise<ModelInfo[]> {
    const { apiKey } = this.getProviderBaseUrlAndKey({
      apiKeys,
      providerSettings: settings,
      serverEnv: serverEnv as any,
      defaultBaseUrlKey: '',
      defaultApiTokenKey: 'ANTHROPIC_API_KEY',
    });

    if (!apiKey) {
      throw `Missing Api Key configuration for ${this.name} provider`;
    }

    const response = await fetch(`${ANTHROPIC_GATEWAY_URL}/v1/models`, {
      headers: {
        'x-api-key': `${apiKey}`,
        'anthropic-version': '2023-06-01',
        'x-region': RELAY_REGION,
      },
    });

    const res = (await response.json()) as any;

    if (!response.ok || !res?.data) {
      throw new Error(`Anthropic models API ${response.status}: ${JSON.stringify(res).slice(0, 300)}`);
    }

    const staticModelIds = this.staticModels.map((m) => m.name);

    const data = res.data.filter((model: any) => model.type === 'model' && !staticModelIds.includes(model.id));

    return data.map((m: any) => {
      // Get accurate context window from Anthropic API
      let contextWindow = 32000; // default fallback

      // Anthropic provides max_tokens in their API response
      if (m.max_tokens) {
        contextWindow = m.max_tokens;
      } else if (m.id?.includes('claude-3-5-sonnet')) {
        contextWindow = 200000; // Claude 3.5 Sonnet has 200k context
      } else if (m.id?.includes('claude-3-haiku')) {
        contextWindow = 200000; // Claude 3 Haiku has 200k context
      } else if (m.id?.includes('claude-3-opus')) {
        contextWindow = 200000; // Claude 3 Opus has 200k context
      } else if (m.id?.includes('claude-3-sonnet')) {
        contextWindow = 200000; // Claude 3 Sonnet has 200k context
      }

      // Determine completion token limits based on specific model
      let maxCompletionTokens = 128000; // default for older Claude 3 models

      if (m.id?.includes('claude-opus-4')) {
        maxCompletionTokens = 32000; // Claude 4 Opus: 32K output limit
      } else if (m.id?.includes('claude-sonnet-4')) {
        maxCompletionTokens = 64000; // Claude 4 Sonnet: 64K output limit
      } else if (m.id?.includes('claude-4')) {
        maxCompletionTokens = 32000; // Other Claude 4 models: conservative 32K limit
      }

      return {
        name: m.id,
        label: `${m.display_name} (${Math.floor(contextWindow / 1000)}k context)`,
        provider: this.name,
        maxTokenAllowed: contextWindow,
        maxCompletionTokens,
      };
    });
  }

  getModelInstance: (options: {
    model: string;
    serverEnv: Env;
    apiKeys?: Record<string, string>;
    providerSettings?: Record<string, IProviderSetting>;
  }) => LanguageModelV1 = (options) => {
    const { apiKeys, providerSettings, serverEnv, model } = options;
    const { apiKey } = this.getProviderBaseUrlAndKey({
      apiKeys,
      providerSettings,
      serverEnv: serverEnv as any,
      defaultBaseUrlKey: '',
      defaultApiTokenKey: 'ANTHROPIC_API_KEY',
    });
    const anthropic = createAnthropic({
      apiKey,
      baseURL: `${ANTHROPIC_GATEWAY_URL}/v1`,
      headers: { 'anthropic-beta': 'output-128k-2025-02-19', 'x-region': RELAY_REGION },
      fetch: claudeFetch as any,
    });

    return anthropic(model);
  };
}
