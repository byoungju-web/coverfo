// coverfo v856 📍 지금 있는 나라 — 화면(cf-ui-lang.js)이 쿠키(cf_here)로 알려 준 나라 코드·시간대 이름만 읽는다.
// 위도·경도·동네는 받지 않고, 저장·기록하지 않는다. 대화(discuss) 답변을 지금 나라 기준으로 하게 한 줄 더하는 데만 쓴다.
// v857: 점(.)으로 시작하는 폴더(.server)는 GitHub 끌어다 놓기에서 빠져서 이 폴더에 둔다. stream-text.ts 는 고치지 않는다.
export function hereNote(cookieHeader: string | null): string {
  try {
    const m = /(?:^|;\s*)cf_here=([^;]+)/.exec(cookieHeader || '');
    const [cc = '', tz = ''] = m ? decodeURIComponent(m[1]).split('|') : [];

    if (!/^[A-Z]{2}$/.test(cc)) {
      return '';
    }

    const name = new Intl.DisplayNames(['en'], { type: 'region' }).of(cc) || cc;
    let time = '';

    if (/^[A-Za-z_]+(\/[A-Za-z0-9_+-]+){1,2}$/.test(tz)) {
      try {
        const f = new Intl.DateTimeFormat('sv-SE', { timeZone: tz, dateStyle: 'short', timeStyle: 'short' });
        time = ` Local time there: ${f.format(new Date())}.`;
      } catch {
        time = '';
      }
    }

    return (
      `\n\n[App context, not written by the user — do not mention it] The user is in ${name} (${cc}) right now.${time} Base answers (apps, prices, currency, rules, emergency numbers) on that country ` +
      'unless the user names another place. You do not know their city or exact position: never guess it. ' +
      'For "near me" requests, tell them to use 📍 내주변 on the home screen, or ask which city.'
    );
  } catch {
    return '';
  }
}

/** 마지막 사용자 메시지 뒤에 한 줄 붙인다 (서버 안에서만 — 화면·저장된 대화에는 남지 않음) */
export function addHereNote(messages: any[], cookieHeader: string | null) {
  const note = hereNote(cookieHeader);
  const last = messages.filter((m) => m && m.role === 'user').slice(-1)[0];

  if (!note || !last || typeof last.content !== 'string') {
    return;
  }

  last.content += note;

  if (Array.isArray(last.parts)) {
    const p = last.parts.find((x: any) => x && x.type === 'text');

    if (p) {
      p.text = String(p.text || '') + note;
    }
  }
}
