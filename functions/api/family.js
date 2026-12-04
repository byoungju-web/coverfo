// functions/api/family.js — v560 종료
// 👪 가족 챙김(약 이름·복용 기록을 서버에 저장)은 v560 에서 없앴다 (건강 정보를 서버에 저장하지 않기 위해).
// 저장돼 있던 표는 sql/cf_health_drop.sql 로 지운다.
export async function onRequest() {
  return new Response(JSON.stringify({ error: '가족 챙김 기능은 종료됐어요.', ended: true }), {
    status: 410, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
