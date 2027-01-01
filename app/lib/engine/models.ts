/*
 * coverfo 7단계 엔진 — 사용하는 모델 ID (바꾸고 싶으면 이 파일만 수정)
 *
 * 1) Fable 5.1  : claude-fable-5-1
 * 2) Astra 6    : gpt-6-astra (OpenAI 공식 문서 확인 — Chat Completions 지원, reasoning_effort 는 'low' 이상만)
 * 3) Gemini 3 Flash Image : gemini-3.1-flash-image (Google 문서 기준 현행 이미지 모델)
 * 4) GPT Image 2.6 Flare : gpt-image-2.6-flare (v932 · OpenAI 가 gpt-image-2 를 2027-02-10 에 종료) (quality 는 low/medium/high 만 허용, 결과는 항상 b64_json)
 * 5) 영상      : gemini-omni-1.1-flash — 스튜디오와 같은 모델 (v449: 구글이 2026-10-22 Veo 3.1 Preview 종료 → 대체 모델), Interactions API + 상태 폴링
 * 6) Meshy 3D   : meshy-7.1 (Image to 3D → GLB). MESHY_API_KEY 가 없으면 자동 건너뜀. https://docs.meshy.ai/en/api/image-to-3d
 * 7) Opus 5.6   : claude-opus-5-6 (v932 · Opus 4.5 는 2027-01-22 종료 예정) — 만든 앱 수정 · 에셋으로 앱 만들기는 Sonnet 5.5 (받는 크레딧에 맞게)
 */
export const ENGINE_MODELS = {
  stage1: 'claude-fable-5-1',
  stage2: 'gpt-6-astra',
  stage3: 'gemini-3.1-flash-image',
  stage4: 'gpt-image-2.6-flare',
  stage5: 'gemini-omni-1.1-flash',
  stage6: 'meshy-7.1',
  stage7: 'claude-opus-5-6',
  stage7edit: 'claude-sonnet-5-5',
} as const;

/*
 * v2 Relay 에서 쓰는 모델 — API 파일(tts.js, stt.js, relay-ai.js, research.js)에서 참조
 * 새 API 키 없이 기존 키(OpenAI · Anthropic · Google)만 씁니다
 */
export const RELAY_MODELS = {
  tts: 'gemini-3.8-flash-lite-tts', // v931 구글 TTS (functions/api/tts-google.js) — OpenAI tts 모델은 2027-01-06 종료
  stt: 'whisper-1',             // OpenAI Whisper — 자동 언어 감지
  ai: 'claude-haiku-5-5',       // 요약·번역·리라이트 — 빠르고 경제적
  research: 'claude-sonnet-5-5', // 리서치 리포트 작성 — 품질 우선
  search: 'gemini-2.5-flash',   // Google 검색 그라운딩 — 실시간 정보 수집
} as const;

export const ENGINE_VERSION = 'v2 Coverfo Relay';
