/* coverfo 한 화면 덮개 — public/cf-page.js (v410 · v673)
   · 홈의 📝 장소·후기 처럼 따로 된 화면(/place/)을 홈을 떠나지 않고 홈 위에 전체 화면으로 띄운다.
   · 예전에는 같은 탭에서 /place/ 로 이동했다가 [닫기]로 홈에 돌아오면 홈을 처음부터 다시 그려서
     소리 아이콘 그림이 잠깐 보였다 사라졌다. 이제 닫으면 덮개만 걷혀 홈은 그대로 있다.
   · 축제·가볼 곳 창(2147482994) 위 · 소리 단추(2147482999) 아래.
   · 띄운 화면(같은 coverfo 주소)의 [닫기]는 parent.cfPageClose() 를 부른다. 폰 뒤로가기도 닫기.
   · v673: 덮개 안에서 다른 화면으로 넘어간 뒤(예: 🪜 단계 비서 → ⏳ 웨이팅 비서)의 [✕]는 홈으로 닫지 않고 전 화면으로 돌아간다
     (폰 뒤로가기와 같게). 덮개 안에서 연 화면을 주소(경로)로 기억해 두고, 처음 연 화면에서 누를 때만 덮개를 닫는다.
     55개 화면의 [✕]가 모두 parent.cfPageClose() 를 부르므로 이 파일 한 곳만 고친다. */
(function () {
  if (window.cfPageOpen) return;
  var css = document.createElement('style'); css.id = 'cf-page-css';
  css.textContent =
    '#cfpg{position:fixed;inset:0;z-index:2147482996;background:#fff;display:none}#cfpg.on{display:block}' +
    '#cfpg iframe{width:100%;height:100%;border:0;display:block;background:#fff}' +
    'body.cfpg-lock{overflow:hidden}';
  document.head.appendChild(css);
  var ov = document.createElement('div'); ov.id = 'cfpg'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
  function mount() { if (!ov.parentNode && document.body) document.body.appendChild(ov); }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);

  var trail = [];   /* v673 덮개 안에서 지나온 화면의 경로 (처음 연 화면이 [0]) */
  function pathOf(w) { try { return w.location.pathname; } catch (e) { return ''; } }
  function onLoad(f) {
    var p = pathOf(f.contentWindow); if (!p) return;
    var n = trail.length;
    if (n && trail[n - 1] === p) return;               /* 같은 화면 (새로고침·주소 뒤 ?q 만 바뀜) */
    if (n > 1 && trail[n - 2] === p) { trail.pop(); return; }   /* 전 화면으로 돌아옴 ([✕] 또는 폰 뒤로가기) */
    trail.push(p);                                     /* 새 화면으로 넘어감 */
  }
  function close(fromPop) {
    if (!ov.classList.contains('on')) return;
    trail = [];
    ov.classList.remove('on'); document.body.classList.remove('cfpg-lock');
    ov.innerHTML = '';
    if (fromPop !== true) { try { if (history.state && history.state.cfpg) history.back(); } catch (e) {} }
  }
  window.addEventListener('popstate', function () { if (ov.classList.contains('on')) close(true); });

  window.cfPageOpen = function (url) {
    var u = String(url || '');
    if (!/^\/[A-Za-z0-9_\-\/?=&%.]*$/.test(u)) return false;   // coverfo 안 주소만
    mount();
    ov.innerHTML = '<iframe title="coverfo" allow="geolocation; clipboard-write" src="' + u.replace(/"/g, '') + '"></iframe>';
    trail = []; var f = ov.querySelector('iframe'); if (f) f.addEventListener('load', function () { onLoad(f); });
    ov.classList.add('on'); document.body.classList.add('cfpg-lock');
    try { if (!(history.state && history.state.cfpg)) history.pushState({ cfpg: 1 }, ''); } catch (e) {}
    return true;
  };
  /* v673 [✕]: 덮개 안에서 넘어온 화면이면 전 화면으로 · 처음 연 화면이면 덮개를 닫는다 */
  window.cfPageClose = function () {
    var f = ov.querySelector('iframe');
    if (f && trail.length > 1) { try { f.contentWindow.history.back(); return; } catch (e) {} }
    close();
  };
})();
