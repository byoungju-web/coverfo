/*
 * coverfo — 앱 만들기의 '틀 고르기' (새 앱을 처음 만들 때 어떤 시작 틀이 맞는지 한 번 고름)
 *   POST /api/llmcall { message }  → { text: "<selection>…</selection>" }
 *   · v923: 값은 앱 만들기 8크레딧에 포함 → 여기서는 따로 빼지 않는다
 *   · v923: 예전에는 화면이 보낸 모델·지시문(system)을 그대로 써서, 로그인만 하면 아무 모델이나 크레딧 없이 부를 수 있었음.
 *     이제 지시문과 모델(Claude Haiku 5.5 · 변수 SMALL_MODEL)을 서버가 정하고, 답에서 틀 이름과 제목만 돌려준다 → 다른 용도로 쓸 수 없음
 *   · 앱 만들기 크레딧이 모자라거나 10분에 20번을 넘으면 AI 를 부르지 않고 '빈 틀'로 답한다 (앱 만들기는 그대로 이어짐 — 크레딧 안내는 /api/chat 이 함)
 */
import type { ActionFunctionArgs } from '@remix-run/cloudflare';
import { anthropicText, envOf, fail, getUserId, ok, readJson } from '~/lib/engine/server';
import { creditsOf, smallModel } from '~/lib/engine/tenths';
import { starterTemplateSelectionPrompt, templates } from '~/utils/selectStarterTemplate';

const answer = (name: string, title: string) =>
  ok({ text: `<selection>\n  <templateName>${name}</templateName>\n  <title>${title}</title>\n</selection>` });

/** 10분에 20번까지 (Cloudflare 캐시에 횟수만 잠깐) */
async function tooMany(user: string) {
  try {
    const cache: any = (globalThis as any).caches?.default;

    if (!cache) {
      return false;
    }

    const key = new Request(`https://coverfo-pick.cache/${encodeURIComponent(user)}/${Math.floor(Date.now() / 6e5)}`);
    const hit = await cache.match(key);
    const n = Number(hit ? await hit.text() : 0) + 1;
    await cache.put(key, new Response(String(n), { headers: { 'Cache-Control': 'max-age=600' } }));

    return n > 20;
  } catch {
    return false;
  }
}

export async function action({ request, context }: ActionFunctionArgs) {
  if (request.method !== 'POST') {
    return fail('POST only', 405);
  }

  const env = envOf(context);
  const user = await getUserId(request, env);

  if (!user) {
    return fail('로그인이 필요합니다', 401);
  }

  const body = await readJson<{ message?: string }>(request);
  const message = String(body.message || '')
    .trim()
    .slice(0, 3000);
  const build = Number.parseInt(String(env.COST_CHAT_BUILD ?? ''), 10);
  const left = message ? await creditsOf(env, user.id) : 0;

  if (!message || (left !== null && left < (Number.isFinite(build) && build >= 0 ? build : 8)) || (await tooMany(user.id))) {
    return answer('blank', '');
  }

  try {
    const r = await anthropicText(env, smallModel(env), `${starterTemplateSelectionPrompt(templates)}\n\nUser: ${message}\nResponse:`, 300);
    const name = (r.text.match(/<templateName>(.*?)<\/templateName>/)?.[1] || '').trim();
    const title = (r.text.match(/<title>(.*?)<\/title>/)?.[1] || '').replace(/[<>"]/g, '').trim().slice(0, 80);

    return templates.some((t) => t.name === name) ? answer(name, title) : answer('blank', title);
  } catch {
    return answer('blank', '');
  }
}
