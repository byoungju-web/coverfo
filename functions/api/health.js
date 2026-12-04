// functions/api/health.js — v560 종료
// 🩺 AI 건강비서의 보호자 공유·댓글·AI 조언은 v560 에서 없앴다 (건강 정보를 서버로 보내거나 저장하지 않기 위해).
// 남은 기능(🆘 SOS · 🪪 건강 카드 · 📇 보호자 연락처)은 모두 이용자 폰에만 저장되고 이 서버를 쓰지 않는다.
// 저장돼 있던 표는 sql/cf_health_drop.sql 로 지운다.
export async function onRequest() {
  return new Response(JSON.stringify({ error: '이 기능은 종료됐어요. 건강 정보는 이제 폰에만 저장돼요.', ended: true }), {
    status: 410, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
