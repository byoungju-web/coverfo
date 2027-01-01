// functions/api/brief-voice.js — coverfo ☀️ 아침 브리핑 목소리 (v933) · hub.js 의 briefMake 가 씀 (주소로는 열리지 않음)
//   OpenAI 가 gpt-4o-mini-tts · tts-1-hd 를 2027-01-06 에 종료 → 구글 Gemini TTS (tts-google.js · 릴레이·팟캐스트와 같은 것)
//   · 같은 사람이 잇달아 말하는 줄은 한 덩이로 묶어 읽는다 (줄마다 목소리·말투가 달라지지 않게 · 요청 수도 줄게)
//   · 만든 소리는 R2(MEDIA) relay/brief-<계정 앞 8자>-<날짜>-<무작위>.wav 에 넣고 그 이름을 돌려준다
//   · 이름 모양을 바꾸면 30일 자동 삭제 규칙도 같이 바꿔야 한다 (sql/v933_brief_wav_trash.sql · ticket.js TRASH_KEY)
//   · 실패하면 운영자에게 알리고 오류를 던진다 → hub.js 가 크레딧을 돌려주고 기록에 이유를 남긴다 (크레딧·결제는 여기서 다루지 않음)
import { speak } from './tts-google.js';
import { tellOps } from './ai-models.js';
const HOST = {
  A: 'You are the warm, upbeat host of a short Korean morning briefing. Clear, friendly, natural pace, like a radio morning show. Speak naturally in Korean.',
  B: 'You are the calm co-host of a short Korean morning briefing. Clear and kind, adding short helpful comments. Speak naturally in Korean.',
};
export async function briefVoice(env, uid, day, lines, voice) {
  const parts = [];
  for (const ln of lines) {
    const p = parts[parts.length - 1];
    if (p && p.s === ln.s) p.text += '\n' + ln.t;
    else parts.push({ s: ln.s, text: ln.t, voice: voice[ln.s], style: HOST[ln.s] || HOST.A, gap: 0.2 });
  }
  try {
    const a = await speak(env, parts);
    const name = 'relay/brief-' + uid.slice(0, 8) + '-' + day + '-' + Math.random().toString(36).slice(2, 8) + '.wav';
    await env.MEDIA.put(name, a.body(), { httpMetadata: { contentType: 'audio/wav' } });
    return name;
  } catch (e) {
    await tellOps(env, 'brief', '아침 브리핑 음성을 만들지 못했어요', String((e && e.message) || e) + '\n크레딧은 돌려드렸어요. 이 알림을 Claude 에게 보여 주세요.');
    throw e;
  }
}
