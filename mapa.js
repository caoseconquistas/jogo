/* Mapa de Edrath: Carta Regional em escala, aproximação, arrasto, barra de escala e detalhe local de Allfrendfell. */
(function () {
  'use strict';
  const UI = window.UI, $ = id => document.getElementById(id);
  const KM = 4;                         // km por unidade da carta
  const MIN = 36, CARTA = { w: 900, h: 680 };
  const CIDADES = [['Ordel', 309, 315], ['Darsen', 229, 208], ['Malver', 191, 420], ['Sardevan', 193, 486], ['Kheldur', 675, 266], ['Castelmare', 651, 639], ['Velkovar', 651, 559], ['Oldtown', 659, 364, 1]];
  const mundo = $('mundo'), svg = mundo.querySelector('svg');
  const vista = { x: 600, y: 342, w: 80 };

  /* Detalhe que a carta regional não desenha: o riacho, as colinas, os bosques e o brejo em volta de Allfrendfell.
     Só aparece de perto. Os desenhos têm cerca de 4 km. */
  function local() {
    let semente = 7; const az = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
    const V = CC.VILA, perto = (x, y) => CC.PONTOS.concat([V]).some(p => Math.hypot(p.x - x, p.y - y) < 1.7);
    const bloco = (cx, cy, rx, ry, n, fn) => { let s = ''; for (let i = 0; i < n; i++) { const a = az() * 6.2832, r = Math.sqrt(az()), x = cx + Math.cos(a) * rx * r, y = cy + Math.sin(a) * ry * r; if (!perto(x, y)) s += fn(+x.toFixed(2), +y.toFixed(2)); } return s; };
    const arvore = (x, y) => '<path d="M' + x + ' ' + (y + .45) + 'v-.35m0 0c-.5 0-.55-.75 0-.85c.55.1.5.85 0 .85" fill="#8b8a4c" stroke="#4a4a24"/>';
    const colina = (x, y) => '<path d="M' + (x - .9) + ' ' + y + 'q.9-1.2 1.8 0" fill="#d3b980" stroke="#6b4e2a"/>';
    const monte = (x, y) => '<path d="M' + (x - 1) + ' ' + y + 'l1-1.7 1.1 1.7m-1.1-1.7l.25 1.2" fill="#e0ca96" stroke="#6b4e2a"/>';
    const junco = (x, y) => '<path d="M' + x + ' ' + y + 'v-.5m-.2.5l-.25-.35m.65.35l.25-.35m-.9.4h1.3" fill="none" stroke="#3f5f55"/>';
    return '<path d="M612 340C609 343 608 345 ' + V.x + ' ' + V.y + 'S601 346 598 345S591 346 588 340S584 334 580 333" fill="none" stroke="#3f5f7a" stroke-width="1.6"/>' +
      bloco(614, 353, 9, 7, 90, monte) + bloco(607, 340, 7, 4, 45, colina) + bloco(598, 327, 8, 4, 40, colina) +
      bloco(595, 345, 6, 4, 55, arvore) + bloco(605, 355, 7, 4, 60, arvore) + bloco(588, 355, 6, 4, 40, arvore) + bloco(598, 328, 5, 4, 45, junco);
  }

  svg.removeAttribute('preserveAspectRatio');
  svg.innerHTML = '<g id="carta">' + window.CARTA_SVG + '</g><g id="local"></g><g id="cidades">' +
    CIDADES.map(c => '<g transform="translate(' + c[1] + ' ' + c[2] + ')"><g class="esc"><circle r="4.5" fill="' + (c[3] ? '#e0ca96' : '#2b1c0e') + '" stroke="' + (c[3] ? '#2b1c0e' : '#e8d7a8') + '" stroke-width="1.6"/><text class="cid" y="-9">' + c[0] + '</text></g></g>').join('') +
    '</g><g id="pinos"></g>';
  const estilo = document.createElement('style');
  estilo.textContent = `
  #mundo { background:#b7a273; } #mundoT { z-index:2; } #mundo svg { cursor:grab; touch-action:none; user-select:none; } #mundo svg.arr { cursor:grabbing; }
  #carta path, #local path, #pinos path.trilha { vector-effect:non-scaling-stroke; }
  #carta text { font-family:Georgia,serif; pointer-events:none; }
  .cid { font:13px Georgia,serif; fill:#2b1c0e; text-anchor:middle; paint-order:stroke; stroke:#e8d7a8; stroke-width:3px; }
  #mapaZoom { position:absolute; right:14px; top:180px; z-index:3; display:flex; flex-direction:column; gap:6px; width:150px; }
  #mapaZoom button { font:700 15px Georgia,serif; color:#f2dfae; background:linear-gradient(#4a3010,#2a1a08); border:2px solid #c9a44c; border-radius:4px; padding:8px; cursor:pointer; }
  #mapaEscala { position:absolute; left:360px; bottom:18px; z-index:3; pointer-events:none; font:13px Georgia,serif; color:#2b1c0e; text-align:center; text-shadow:0 0 3px #e8d7a8,0 0 3px #e8d7a8; }
  #mapaEscala div { height:9px; border:2px solid #2b1c0e; border-top:none; }`;
  document.head.appendChild(estilo);
  mundo.insertAdjacentHTML('beforeend', '<div id="mapaZoom"><button data-z="mais">Aproximar +</button><button data-z="menos">Afastar −</button><button data-z="regiao">Ver a região</button><button data-z="tudo">Ver Edrath</button></div><div id="mapaEscala"><span></span><div></div></div>');

  const tam = () => ({ w: svg.clientWidth || window.innerWidth, h: svg.clientHeight || window.innerHeight });
  const maxW = () => { const t = tam(); return Math.max(CARTA.w, CARTA.h * t.w / t.h) * 1.04; };
  function aplicar() {
    const t = tam(), max = maxW();
    vista.w = Math.min(max, Math.max(MIN, vista.w));
    vista.x = Math.min(CARTA.w, Math.max(0, vista.x)); vista.y = Math.min(CARTA.h, Math.max(0, vista.y));
    const h = vista.w * t.h / t.w, k = vista.w / t.w;   // k: unidades da carta por pixel
    svg.setAttribute('viewBox', (vista.x - vista.w / 2) + ' ' + (vista.y - h / 2) + ' ' + vista.w + ' ' + h);
    svg.querySelectorAll('.esc').forEach(g => g.setAttribute('transform', 'scale(' + k + ')'));
    // de longe valem os desenhos e nomes da carta; de perto, o detalhe local
    const longe = Math.min(1, Math.max(0, (vista.w - 130) / 200));
    svg.querySelectorAll('#carta .gl').forEach(e => { e.style.opacity = longe; });
    svg.querySelectorAll('#carta .rot').forEach(e => { e.style.opacity = longe; });
    const on = svg.querySelector('#carta .ondas'); if (on) on.style.display = vista.w > 450 ? '' : 'none';
    $('local').style.opacity = 1 - Math.min(1, Math.max(0, (vista.w - 110) / 150));
    mundo.classList.toggle('longe', vista.w > 260);
    // barra de escala com um número redondo de km
    const alvo = 160 * k * KM, passos = [10, 20, 30, 60, 90, 150, 300, 600, 900, 1500];
    const km = passos.reduce((m, p) => Math.abs(p - alvo) < Math.abs(m - alvo) ? p : m);
    const el = $('mapaEscala'); el.style.width = (km / KM / k) + 'px';
    el.firstChild.textContent = km + ' km' + (km >= 30 && km <= 300 ? ' · ' + (km / 30).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' dia(s) a pé' : '');
  }
  estilo.textContent += ' #mundo.longe .pino text { display:none; } #mundo.longe .pino.vila text { display:block; text-anchor:end; transform:translateX(-36px); } #mundo.longe .pino:not(.vila) .esc > circle { r:3px; stroke-width:1px; } #mundo.longe .pino.vila rect, #mundo.longe .pino.vila path { transform:scale(.6); }';

  // aproxima mantendo parado o ponto da tela (px, py)
  function zoom(f, px, py) {
    const t = tam(); if (px === undefined) { px = t.w / 2; py = t.h / 2; }
    const k = vista.w / t.w, mx = vista.x + (px - t.w / 2) * k, my = vista.y + (py - t.h / 2) * k;
    vista.w = Math.min(maxW(), Math.max(MIN, vista.w / f));
    const k2 = vista.w / t.w; vista.x = mx - (px - t.w / 2) * k2; vista.y = my - (py - t.h / 2) * k2; aplicar();
  }
  // enquadra a cidade e as aventuras na área livre, à direita da lista
  function regiao() {
    const t = tam(), P = CC.PONTOS.concat([CC.VILA]);
    const x0 = Math.min(...P.map(p => p.x)), x1 = Math.max(...P.map(p => p.x)), y0 = Math.min(...P.map(p => p.y)), y1 = Math.max(...P.map(p => p.y));
    const esq = 360, dir = 260, topo = 90, base = 80;
    const k = Math.max((x1 - x0) / Math.max(200, t.w - esq - dir), (y1 - y0) / Math.max(200, t.h - topo - base), MIN / t.w);
    vista.w = k * t.w; vista.x = (x0 + x1) / 2 - (esq - dir) / 2 * k; vista.y = (y0 + y1) / 2 - (topo - base) / 2 * k; aplicar();
  }
  const tudo = () => { vista.w = maxW(); vista.x = CARTA.w / 2; vista.y = CARTA.h / 2; aplicar(); };
  UI.mapa = { vista, zoom, regiao, tudo, atualizar: aplicar };

  $('mapaZoom').querySelectorAll('button').forEach(b => { b.onclick = () => ({ mais: () => zoom(1.6), menos: () => zoom(1 / 1.6), regiao, tudo }[b.dataset.z])(); });
  svg.addEventListener('wheel', e => { e.preventDefault(); const r = svg.getBoundingClientRect(); zoom(e.deltaY < 0 ? 1.25 : 1 / 1.25, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  let arr = null, arrastou = false;
  svg.addEventListener('pointerdown', e => { if (e.button !== 0) return; arr = { x: e.clientX, y: e.clientY }; arrastou = false; });
  window.addEventListener('pointermove', e => {
    if (!arr) return; const dx = e.clientX - arr.x, dy = e.clientY - arr.y;
    if (!arrastou && Math.hypot(dx, dy) < 5) return;
    arrastou = true; svg.classList.add('arr'); const k = vista.w / tam().w; vista.x -= dx * k; vista.y -= dy * k; arr = { x: e.clientX, y: e.clientY }; aplicar();
  });
  window.addEventListener('pointerup', () => { arr = null; svg.classList.remove('arr'); });
  svg.addEventListener('click', e => { if (arrastou) { e.stopPropagation(); arrastou = false; } }, true);
  window.addEventListener('keydown', e => {
    if (UI.telaAtual() !== 'mundo') return;
    if (e.key === '+' || e.key === '=') zoom(1.4); else if (e.key === '-') zoom(1 / 1.4); else if (e.key === '0') regiao();
  });
  window.addEventListener('resize', () => { if (UI.telaAtual() === 'mundo') aplicar(); });

  let pronto = false;
  const antes = UI.aoMostrar;
  UI.aoMostrar = t => {
    if (antes) antes(t);
    if (t !== 'mundo') return;
    if (!pronto) { pronto = true; $('local').innerHTML = local(); regiao(); } else aplicar();
  };
})();
