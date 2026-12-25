/* Toque: um dedo arrasta o campo de batalha, dois dedos aproximam e afastam. */
(function () {
  'use strict';
  const UI = window.UI, cv = document.getElementById('tela'); let a = null;
  const p = t => ({ x: (t[0].clientX + t[t.length - 1].clientX) / 2, y: (t[0].clientY + t[t.length - 1].clientY) / 2, d: t.length > 1 ? Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY) : 0, n: t.length });
  cv.addEventListener('touchstart', e => { a = p(e.touches); a.mov = false; UI.arrastou = false; }, { passive: true });
  cv.addEventListener('touchmove', e => {
    if (!a || !UI.off) return; e.preventDefault(); const q = p(e.touches), o = UI.off; if (q.n !== a.n) { q.mov = true; a = q; return; }
    if (!a.mov && Math.hypot(q.x - a.x, q.y - a.y) < 10 && Math.abs(q.d - a.d) < 8) return;
    if (a.d && q.d) { const k = Math.max(UI.fit.k * .45, Math.min(UI.fit.k * 4, o.k * q.d / a.d)), f = k / o.k; o.x = q.x - (a.x - o.x) * f; o.y = q.y - (a.y - o.y) * f; o.k = k; } else { o.x += q.x - a.x; o.y += q.y - a.y; }
    q.mov = true; a = q;
  }, { passive: false });
  cv.addEventListener('touchend', e => { if (a && a.mov && e.cancelable) e.preventDefault(); if (!e.touches.length) a = null; else { a = p(e.touches); a.mov = true; } }, { passive: false });
})();
