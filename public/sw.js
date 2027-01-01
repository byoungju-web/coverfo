// coverfo Service Worker — 캐시 버전을 올려야 변경사항이 반영됩니다
const CACHE_VERSION = 'coverfo-v932';

// v658 화면(페이지) 주소는 미리 담아 두지 않음 — 옛 화면이 다시 나오지 않게
// v910 📱 로컬 화면만 미리 담음 — 인터넷이 없어도 열리게 (열 때는 늘 서버에서 새로 받고, 끊겼을 때만 이것을 씀)
const PRECACHE_URLS = ['/local/', '/cf-local.js?v=910', '/api/country?js=1&v=910', '/cf-ui-lang.js?v=910', '/cf-quick-lang.js?v=910', '/cf-quick.js?v=910', '/cf-local-ui.js?v=910'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => {
      return cache.addAll(PRECACHE_URLS);
    }).then(() => {
      return self.skipWaiting();
    }).catch(() => {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_VERSION)
          .map((name) => caches.delete(name))
      );
    }).then(() => {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  // v447: 영상·결과 파일(/media/…)과 구간(Range) 요청은 서비스워커를 거치지 않고 브라우저가 직접 받음
  //       (영상 재생은 조각(206)으로 받는데, 캐시는 조각 응답을 저장할 수 없음 · 큰 영상까지 캐시에 쌓이지 않게)
  if (url.pathname.indexOf('/media/') === 0 || event.request.headers.has('range')) return;
  // v658 화면 열기·새로고침(페이지 이동)은 늘 서버에서 새로 받음 — 저장해 둔 옛 화면(예전 홈)을 대신 보여 주지 않음
  // v907 🆘 긴급번호 두 화면만: 늘 서버에서 새로 받고, 인터넷이 끊겼을 때만 저장해 둔 화면을 보여 줌
  if (event.request.mode === 'navigate' && (url.pathname === '/world/help/' || url.pathname === '/health/' || url.pathname === '/local/')) {
    event.respondWith(fetch(event.request).then((r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE_VERSION).then((k) => k.put(url.pathname, c)); } return r; }).catch(() => caches.match(url.pathname).then((r) => r || Response.error())));
    return;
  }
  if (event.request.mode === 'navigate') return;
  // v903 🔐 운영자 자료(회원·결제 내역 · 나라 현황)는 폰에 저장하지 않음
  if (url.pathname === '/api/admin' || url.pathname === '/api/guard' || url.searchParams.has('registry')) return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok) {
          const clone = response.clone();
          caches.open(CACHE_VERSION).then((cache) => {
            cache.put(event.request, clone);
          });
        }
        return response;
      })
      .catch(() => {
        return caches.match(event.request);
      })
  );
});

// v526 홈 '나의 AI 비서' 일정 알림(화면을 내려 둔 사이 띄운 알림)을 누르면 coverfo 창으로
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) { if ('focus' in c) return c.focus(); }
    return self.clients.openWindow ? self.clients.openWindow(url) : undefined;
  }));
});
