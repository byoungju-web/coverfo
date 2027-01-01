/*
 * coverfo — 채팅 🌐 상자의 "검색어" 검색 (A 방식)
 *   POST /api/brave-search  {q, count?}  → {success, query, results:[{title,url,description,age}], text}
 *   로그인한 사용자만 (내 Brave 할당량을 남이 못 쓰게) — 엔진·렌즈와 같은 getUserId 로 확인
 *   v923 1번 0.2크레딧 (Cloudflare 변수 COST_SEARCH · 말로 하는 웹 검색과 같은 값) · 검색이 실패하면 돌려줌. 실행 비서(/run/)도 이 검색을 쓴다
 *   GET → { enabled, cost }
 */
import type { ActionFunctionArgs, LoaderFunctionArgs } from '@remix-run/cloudflare';
import { envOf, fail, getUserId, ok, readJson } from '~/lib/engine/server';
import { payTenths, priceOf } from '~/lib/engine/tenths';
import { braveSearch, formatBraveResults } from '~/lib/.server/brave';

export async function loader({ context }: LoaderFunctionArgs) {
  const env = envOf(context);

  return ok({ enabled: !!env.BRAVE_API_KEY, cost: priceOf(env, 'COST_SEARCH', 0.2) });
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

  const body = await readJson<{ q?: string; count?: number }>(request);
  const q = String(body.q || '').trim();

  if (!q) {
    return fail('검색어가 없습니다', 400);
  }

  const paid = await payTenths(env, user.id, priceOf(env, 'COST_SEARCH', 0.2), '웹 검색');

  if (!paid.ok) {
    return fail(paid.error, paid.status, { need: paid.need });
  }

  try {
    const results = await braveSearch(env, q, Math.min(Math.max(Number(body.count) || 8, 1), 20));

    return ok({ success: true, query: q, results, text: formatBraveResults(q, results), cost: paid.cost });
  } catch (e: any) {
    await paid.undo();

    return fail(String(e.message || e).slice(0, 300) + ' · 크레딧은 돌려드렸어요', 502);
  }
}
