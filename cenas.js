/* Cenários desenhados em SVG para as telas fora de combate. É arte provisória: cada cena pode ser trocada por uma imagem depois. Não contém regras. */
(function () {
  'use strict';
  const CC = window.CC;
  let semente = 7; const az = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
  const n = v => Math.round(v * 10) / 10;
  const rect = (x, y, w, h, f, extra) => '<rect x="' + n(x) + '" y="' + n(y) + '" width="' + n(w) + '" height="' + n(h) + '" fill="' + f + '"' + (extra || '') + '/>';
  const path = (d, f, extra) => '<path d="' + d + '" fill="' + f + '"' + (extra || '') + '/>';
  const circ = (x, y, r, f, extra) => '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + n(r) + '" fill="' + f + '"' + (extra || '') + '/>';
  const grad = (id, cores, radial) => (radial ? '<radialGradient id="' + id + '">' : '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1">') + cores.map(c => '<stop offset="' + c[0] + '" stop-color="' + c[1] + '"' + (c[2] !== undefined ? ' stop-opacity="' + c[2] + '"' : '') + '/>').join('') + (radial ? '</radialGradient>' : '</linearGradient>');
  const luz = (x, y, r, id) => circ(x, y, r, 'url(#' + id + ')', ' style="mix-blend-mode:screen"');
  const LUZ = id => grad(id, [[0, '#ffb24a', .55], [.4, '#c2641c', .22], [1, '#000', 0]], true);
  const tocha = (x, y) => luz(x, y - 10, 150, 'lz') + rect(x - 5, y, 10, 46, '#2a1a0c') + path('M' + (x - 14) + ' ' + y + 'h28l-6 12h-16z', '#3c2a14') + '<g class="chama">' + path('M' + x + ' ' + (y - 40) + 'q18 22 10 36q-10 10 -20 0q-8 -14 10 -36z', '#f08a20') + path('M' + x + ' ' + (y - 24) + 'q9 12 5 20q-5 5 -10 0q-4 -8 5 -20z', '#ffe27a') + '</g>';
  const montes = (base, alt, passo, cor) => { let d = 'M0 ' + base; for (let x = 0; x <= 1600; x += passo) d += ' L' + n(x + passo / 2) + ' ' + n(base - alt * (.45 + az() * .55)) + ' L' + n(x + passo) + ' ' + n(base - alt * az() * .3); return path(d + ' L1760 900 L0 900Z', cor); };
  const pedras = (x0, y0, w, h, bw, bh, cores) => { let s = rect(x0, y0, w, h, '#0d0a08'); for (let j = 0, y = y0; y < y0 + h; y += bh, j++) for (let x = x0 - (j % 2) * bw / 2; x < x0 + w; x += bw) s += rect(x + 2, y + 2, bw - 4, bh - 4, cores[Math.floor(az() * cores.length)], ' rx="5"'); return s; };
  const tabuas = (x0, y0, w, h, p, cores) => { let s = ''; for (let x = x0; x < x0 + w; x += p) s += rect(x, y0, p - 3, h, cores[Math.floor(az() * cores.length)]); return s; };
  const piso = (y0, cor1, cor2) => { let s = rect(0, y0, 1600, 900 - y0, cor1); for (let i = -12; i <= 12; i++) s += path('M' + (800 + i * 60) + ' ' + y0 + ' L' + (800 + i * 190) + ' 900', 'none', ' stroke="' + cor2 + '" stroke-width="3"'); return s + rect(0, y0, 1600, 8, cor2); };
  const garrafa = (x, y, cor, t) => path('M' + (x - 4 * t) + ' ' + (y - 34 * t) + 'h' + 8 * t + 'v' + 10 * t + 'q' + 10 * t + ' ' + 6 * t + ' ' + 9 * t + ' ' + 18 * t + 'q0 ' + 6 * t + ' ' + -7 * t + ' ' + 6 * t + 'h' + -12 * t + 'q' + -7 * t + ' 0 ' + -7 * t + ' ' + -6 * t + 'q' + -1 * t + ' ' + -12 * t + ' ' + 9 * t + ' ' + -18 * t + 'z', cor, ' stroke="#000" stroke-width="2" opacity=".85"');
  const barril = (x, y, r) => path('M' + (x - r) + ' ' + y + 'q' + -r * .3 + ' ' + r * 1.3 + ' 0 ' + r * 2.6 + 'h' + 2 * r + 'q' + r * .3 + ' ' + -r * 1.3 + ' 0 ' + -r * 2.6 + 'z', '#5a3a1c', ' stroke="#1a0f06" stroke-width="4"') + rect(x - r * 1.15, y + r * .5, r * 2.3, 8, '#2b2622') + rect(x - r * 1.15, y + r * 1.9, r * 2.3, 8, '#2b2622') + '<ellipse cx="' + x + '" cy="' + y + '" rx="' + r + '" ry="' + r * .28 + '" fill="#6e4a26" stroke="#1a0f06" stroke-width="3"/>';
  const vela = (x, y) => luz(x, y - 14, 60, 'lz') + rect(x - 4, y - 8, 8, 24, '#d8cba8') + '<g class="chama">' + path('M' + x + ' ' + (y - 24) + 'q7 9 3 14q-3 3 -6 0q-3 -5 3 -14z', '#ffc24a') + '</g>';
  const flam = (x, y, cor, ic) => path('M' + x + ' ' + y + 'h90v190l-45 -30l-45 30z', cor, ' stroke="#c9a44c" stroke-width="4"') + rect(x - 8, y - 8, 106, 10, '#3c2a14') + '<g transform="translate(' + (x + 17) + ' ' + (y + 40) + ') scale(.11)"><path fill="#e8cf8a" d="' + CC.ICO[ic] + '"/></g>';

  const CENAS = {
    // abertura: pôr do sol, castelo, ruínas, estandarte e escudo
    titulo() {
      let s = '<defs>' + grad('ceu', [[0, '#141027'], [.35, '#4a2440'], [.62, '#b4522c'], [.78, '#f0a84a']]) + grad('sol', [[0, '#ffe9a0', 1], [.25, '#ffc861', .8], [1, '#ff8a3a', 0]], true) + LUZ('lz') + '</defs>' + rect(0, 0, 1600, 900, 'url(#ceu)') + circ(820, 640, 300, 'url(#sol)');
      for (let i = 0; i < 70; i++) s += circ(az() * 1600, az() * 250, az() * 1.4 + .3, '#f6e7bd', ' opacity="' + n(.25 + az() * .5) + '"');
      s += montes(660, 210, 230, '#6a2c33') + montes(720, 150, 180, '#43202b');
      let c = 'M1080 700V520h30v-20h18v20h26v-20h18v20h30v-110h-14v-24h16v14h18v-14h18v14h18v-14h16v24h-14v80h40v-150l-20 0l50 -74l50 74h-20v150h36v-70h-12v-22h14v12h16v-12h16v12h16v-12h14v22h-12v100h34v-20h18v20h26v-20h18v20h30v180z';
      s += path(c, '#1d1019'); [[1168, 440], [1305, 400], [1305, 470], [1390, 490], [1200, 560], [1420, 580]].forEach(p => { s += rect(p[0], p[1], 9, 18, '#ffc861', ' rx="4"'); });
      s += path('M0 900V690q120 -30 240 -12q150 -50 320 14q180 46 380 30q200 -46 340 -12q180 -40 320 0V900z', '#170d12');
      s += path('M150 700V430l26 -12l10 30l22 -40l8 46v246z M250 700V520l40 -8v188z M95 700v-150l30 16v134z', '#120a10') + path('M150 432q70 -80 140 20l-22 4q-48 -62 -100 -8z', '#120a10');
      s += rect(330, 330, 10, 400, '#2a1a10') + path('M338 340q70 26 140 -6v150q-70 40 -140 4z', '#7a1d18', ' stroke="#c9a44c" stroke-width="5"') + '<g transform="translate(370 372) scale(.16)"><path fill="#e8cf8a" d="' + CC.ICO.m_dragao + '"/></g>';
      s += path('M330 660h130q0 100 -65 140q-65 -40 -65 -140z', '#5a1a16', ' stroke="#c9a44c" stroke-width="7"') + '<g transform="translate(360 678) scale(.135)"><path fill="#e8cf8a" d="' + CC.ICO.i_espada + '"/></g>';
      return s + tocha(520, 770) + tocha(1100, 790);
    },
    // cidade: céu, serras, muralha e calçamento
    cidade() {
      let s = '<defs>' + grad('ceu', [[0, '#4a6890'], [.3, '#8fa8c0'], [.45, '#e8cfa0']]) + grad('chao', [[0, '#6e5a40'], [1, '#33271a']]) + '</defs>' + rect(0, 0, 1600, 900, 'url(#ceu)');
      for (let i = 0; i < 7; i++) { const x = az() * 1600, y = 50 + az() * 150; for (let k = 0; k < 4; k++) s += '<ellipse cx="' + n(x + k * 36) + '" cy="' + n(y - (k % 2) * 10) + '" rx="46" ry="15" fill="#fff" opacity=".35"/>'; }
      s += montes(360, 190, 260, '#6b7690') + montes(380, 110, 170, '#53603f') + rect(0, 345, 1600, 40, '#6a6258');
      for (let x = 0; x < 1600; x += 44) s += rect(x, 330, 24, 18, '#6a6258');
      s += rect(0, 383, 1600, 517, 'url(#chao)');
      for (let j = 0, y = 392; y < 900; j++) { const h = 10 + j * 2.6, w = h * 2.3; for (let x = -(j % 2) * w / 2; x < 1600; x += w) s += '<ellipse cx="' + n(x + w / 2 + az() * 4) + '" cy="' + n(y + h / 2) + '" rx="' + n(w * .44) + '" ry="' + n(h * .4) + '" fill="' + ['#77664c', '#6a5a43', '#5d4f3b'][Math.floor(az() * 3)] + '" opacity=".75"/>'; y += h; }
      return s;
    },
    taverna() {
      let s = '<defs>' + LUZ('lz') + '</defs>' + tabuas(0, 0, 1600, 400, 62, ['#3b2414', '#432a18', '#362011']) + rect(0, 0, 1600, 26, '#22140a');
      [0, 392, 1190, 1560].forEach(x => { s += rect(x, 0, 40, 400, '#241509'); }); s += rect(0, 120, 1600, 24, '#2a190c');
      s += piso(400, '#4a3122', '#2a1a10');
      s += pedras(1270, 130, 250, 270, 62, 32, ['#5a514a', '#4c453f', '#655b52']) + path('M1320 400V290q75 -76 150 0v110z', '#140c08') + luz(1395, 370, 270, 'lz') + '<g class="chama">' + path('M1345 396q-6 -50 26 -66q-4 30 14 36q2 -46 30 -68q-4 40 22 56q8 18 8 42z', '#e8701a') + path('M1368 396q0 -30 20 -42q0 24 14 26q8 -18 18 -20q-4 26 6 36z', '#ffd45a') + '</g>';
      [200, 300].forEach(y => { s += rect(470, y, 420, 12, '#5a3a1c'); for (let x = 488; x < 880; x += 26 + az() * 22) s += garrafa(x, y, ['#5a7a3a', '#7a3a2a', '#3a5a7a', '#8a6a2a'][Math.floor(az() * 4)], .9 + az() * .4); });
      s += rect(440, 362, 480, 26, '#6b4423') + rect(456, 388, 448, 110, '#4a2e16', ' stroke="#1b0f07" stroke-width="5"'); for (let x = 500; x < 900; x += 80) s += rect(x, 402, 56, 82, '#3a2310', ' rx="4"');
      s += barril(80, 250, 52) + barril(190, 290, 42) + tocha(1070, 220) + tocha(120, 130) + vela(520, 362) + vela(850, 362) + flam(980, 90, '#5a1a16', 'm_lobo');
      return s;
    },
    estalagem() {
      let s = '<defs>' + LUZ('lz') + grad('noite', [[0, '#101830'], [1, '#2c3a62']]) + '</defs>' + tabuas(0, 0, 1600, 520, 70, ['#4a3320', '#52381f', '#43301d']) + rect(0, 0, 1600, 30, '#24160b');
      s += path('M180 420V170q120 -110 240 0v250z', 'url(#noite)', ' stroke="#2a1a0c" stroke-width="14"') + rect(294, 100, 12, 320, '#2a1a0c') + rect(180, 270, 240, 12, '#2a1a0c') + circ(362, 190, 30, '#e8e2c4');
      s += piso(520, '#3e2a1c', '#241710');
      const cama = x => rect(x, 560, 300, 120, '#d8c8a8', ' rx="10"') + rect(x + 90, 555, 214, 132, '#7a2a24', ' rx="10"') + rect(x + 90, 560, 30, 122, '#c9a44c') + rect(x + 14, 575, 60, 90, '#efe6cc', ' rx="16"') + rect(x - 18, 510, 24, 200, '#3c2410') + rect(x + 300, 570, 22, 140, '#3c2410');
      return s + cama(90) + cama(1180) + pedras(690, 130, 220, 390, 56, 32, ['#5c534b', '#4e4740']) + path('M740 520V410q60 -60 120 0v110z', '#140c08') + luz(800, 500, 260, 'lz') + '<g class="chama">' + path('M765 516q-4 -44 24 -56q-4 26 12 30q2 -38 24 -56q-4 34 16 46q10 16 10 36z', '#e8701a') + '</g>' + vela(600, 430) + rect(560, 446, 80, 12, '#5a3a1c') + vela(1010, 430) + rect(970, 446, 80, 12, '#5a3a1c');
    },
    templo() {
      let s = '<defs>' + LUZ('lz') + grad('vit', [[0, '#ffe9a0'], [.5, '#d0703a'], [1, '#4a3a8a']]) + '</defs>' + pedras(0, 0, 1600, 900, 128, 60, ['#4a4856', '#413f4c', '#52505e']);
      [[250, .8], [800, 1.15], [1350, .8]].forEach(p => { const x = p[0], k = p[1], w = 90 * k; s += path('M' + (x - w) + ' 520V' + (260 - 40 * k) + 'q' + w + ' ' + -150 * k + ' ' + 2 * w + ' 0V520z', 'url(#vit)', ' stroke="#1a1822" stroke-width="16" opacity=".8"'); for (let i = -1; i <= 1; i++) s += path('M' + (x + i * w / 2) + ' ' + (150 - 20 * k) + 'V520', 'none', ' stroke="#1a1822" stroke-width="6"'); for (let y = 290; y < 520; y += 70) s += path('M' + (x - w) + ' ' + y + 'h' + 2 * w, 'none', ' stroke="#1a1822" stroke-width="6"'); });
      [60, 500, 1100, 1540].forEach(x => { s += rect(x - 34, 0, 68, 700, '#5c5a68') + rect(x - 34, 0, 16, 700, '#74727f') + rect(x - 48, 660, 96, 40, '#46444f'); });
      s += piso(700, '#33313d', '#1e1c26') + path('M680 900L740 700h120l60 200z', '#5a1a20', ' stroke="#c9a44c" stroke-width="5"');
      return s + vela(580, 660) + vela(620, 675) + vela(980, 675) + vela(1020, 660) + tocha(160, 420) + tocha(1440, 420);
    },
    ferraria() {
      let s = '<defs>' + LUZ('lz') + '</defs>' + pedras(0, 0, 1600, 900, 110, 56, ['#3c342e', '#453b33', '#342d28']) + rect(0, 0, 1600, 22, '#1e140c');
      ['i_espada', 'i_machado', 'i_lanca', 'i_maca', 'i_arco', 'i_martelo', 'i_escudo', 'i_adaga', 'i_besta', 'i_armadura'].forEach((k, i) => { s += '<g transform="translate(' + (90 + i * 150) + ' 40) scale(.13)" opacity=".22"><path fill="#b8b4aa" d="' + CC.ICO[k] + '"/></g>'; });
      return s + luz(1500, 860, 420, 'lz') + luz(90, 860, 300, 'lz') + tocha(34, 420) + tocha(1566, 420);
    },
    loja(cor) {
      let s = '<defs>' + LUZ('lz') + '</defs>' + tabuas(0, 0, 1600, 900, 74, ['#33210f', '#3a2613', '#2e1d0d']) + rect(0, 0, 1600, 100, '#000', ' opacity=".25"');
      [110, 820].forEach(y => { s += rect(0, y, 1600, 14, '#5a3a1c'); for (let x = 30; x < 1580; x += 34 + az() * 46) s += garrafa(x, y, cor[Math.floor(az() * cor.length)], .9 + az() * .6); });
      return s + tocha(34, 420) + tocha(1566, 420);
    }
  };
  const feitos = {};
  CC.cena = function (nome) {
    if (feitos[nome]) return feitos[nome];
    semente = 7 + nome.length * 977;
    const c = nome === 'mercado' ? CENAS.loja(['#7a5a2a', '#5a6a3a', '#6a3a2a']) : nome === 'emporio' ? CENAS.loja(['#4a8a5a', '#8a3a6a', '#3a6a9a', '#a87a2a']) : CENAS[nome]();
    const u = c.replace(/(id="|url\(#)(\w+)/g, '$1$2-' + nome);   // cada cena com identificadores próprios
    return feitos[nome] = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">' + u + '</svg>';
  };
  // põe (ou troca) o cenário atrás do conteúdo de uma tela
  const PINTURA = { titulo: 'abertura' };
  CC.porCena = function (el, nome) {   // cenário pintado; se o arquivo faltar, entra o desenho antigo
    const velho = el.querySelector(':scope > .cena'), arq = PINTURA[nome] || nome;
    if (velho && velho.dataset.arq === arq) return; if (velho) velho.remove();
    const d = document.createElement('div'); d.className = 'cena palco'; d.dataset.arq = arq; d.innerHTML = '<img class="pintura" alt="" draggable="false" src="arte/cenas/' + arq + '.webp">';
    d.firstChild.onerror = () => { d.remove(); desenhada(el, nome.replace(/^cid_.*/, 'cidade').replace('salao', 'templo')); };
    el.insertBefore(d, el.firstChild);
  };
  const desenhada = function (el, nome) {
    let d = el.querySelector(':scope > .cena');
    if (!d) { d = document.createElement('div'); d.className = 'cena'; el.insertBefore(d, el.firstChild); }
    if (d.dataset.c !== nome) { d.dataset.c = nome; d.innerHTML = CC.cena(nome); }
  };

  // prédio da cidade: paredes, telhado, janelas acesas e porta; a placa com ícone vai por cima, no HTML
  CC.predio = function (id, w, h, cor) {
    const T = 70, H = h + T;
    const ESTILO = { templo: 'torre', ferraria: 'pedra', mercado: 'toldo', guilda: 'pedra', banco: 'pedra' }[id] || 'enxaimel';
    semente = 31 + id.length * 577 + w;
    let s = '';
    const corpo = rect(8, T, w - 16, h, cor, ' stroke="#1b0f07" stroke-width="4"');
    if (ESTILO === 'torre') s += rect(w / 2 - 34, 14, 68, T + 20, '#7d7b88', ' stroke="#1b0f07" stroke-width="4"') + path('M' + (w / 2 - 44) + ' 18L' + w / 2 + ' -26L' + (w / 2 + 44) + ' 18z', '#3a4a72', ' stroke="#1b0f07" stroke-width="4"') + circ(w / 2, 44, 13, '#ffd77a', ' stroke="#1b0f07" stroke-width="4"');
    else s += rect(w - 64, 16, 24, 50, '#6a5a50', ' stroke="#1b0f07" stroke-width="3"') + '<g class="fumo">' + circ(w - 50, 6, 9, '#ddd', ' opacity=".5"') + circ(w - 40, -10, 12, '#ddd', ' opacity=".35"') + '</g>';
    s += corpo + rect(8, T, w - 16, h, '#000', ' opacity=".12"') + rect(8, T, (w - 16) * .55, h, '#fff', ' opacity=".05"');
    if (ESTILO === 'pedra' || ESTILO === 'torre') for (let y = T + 10; y < H - 14; y += 18) for (let x = 14; x < w - 40; x += 34) { if (az() < .35) s += rect(x + az() * 8, y, 28, 13, az() < .5 ? '#000' : '#fff', ' opacity=".1" rx="3"'); }
    else { [12, w / 2 - 4, w - 20].forEach(x => { s += rect(x, T, 8, h, '#2d190b'); }); s += rect(8, T + h * .44, w - 16, 8, '#2d190b') + path('M16 ' + (T + h * .44) + 'L' + (w / 2 - 6) + ' ' + (T + 4) + 'M' + (w - 16) + ' ' + (T + h * .44) + 'L' + (w / 2 + 6) + ' ' + (T + 4), 'none', ' stroke="#2d190b" stroke-width="6"'); }
    const telha = { taverna: '#8a3a22', estalagem: '#6a4a2a', emporio: '#4a5a8a', templo: '#3a4a72', ferraria: '#4a4440', mercado: '#7a5a22', guilda: '#6a2a26', banco: '#34483c' }[id] || '#7b3a20';
    s += path('M-6 ' + (T + 6) + 'L22 ' + (T - 44) + 'H' + (w - 22) + 'L' + (w + 6) + ' ' + (T + 6) + 'z', telha, ' stroke="#1b0f07" stroke-width="4"');
    for (let j = 1; j < 4; j++) s += path('M' + (22 - 7 * j) + ' ' + (T - 44 + j * 12.5) + 'H' + (w - 22 + 7 * j), 'none', ' stroke="#000" stroke-width="2" opacity=".35"');
    if (ESTILO === 'toldo') { const q = (w - 16) / 9; for (let i = 0; i < 9; i++) s += path('M' + (8 + i * q) + ' ' + (T + h * .42) + 'h' + q + 'v22q' + -q / 2 + ' 14 ' + -q + ' 0z', i % 2 ? '#e8dcc0' : '#a83a28', ' stroke="#1b0f07" stroke-width="1.5"'); }
    const jan = (x, y) => rect(x - 3, y - 3, 34, 40, '#2d190b', ' rx="3"') + rect(x, y, 28, 34, '#ffcf6a') + path('M' + (x + 14) + ' ' + y + 'v34M' + x + ' ' + (y + 17) + 'h28', 'none', ' stroke="#2d190b" stroke-width="3"');
    if (h > 100) s += jan(30, H - 74) + jan(w - 58, H - 74);
    const pw = id === 'guilda' || id === 'ferraria' || id === 'banco' ? 56 : 40, ph = Math.min(66, h * .46);
    s += path('M' + (w / 2 - pw / 2) + ' ' + H + 'v' + (-ph + pw / 2) + 'a' + pw / 2 + ' ' + pw / 2 + ' 0 0 1 ' + pw + ' 0V' + H + 'z', id === 'ferraria' ? '#1a0c06' : '#3a2210', ' stroke="#120a04" stroke-width="4"');
    if (id === 'banco') { for (let x = -18; x <= 18; x += 9) s += path('M' + (w / 2 + x) + ' ' + (H - ph + 14) + 'V' + H, 'none', ' stroke="#8a8478" stroke-width="3"'); s += circ(w / 2, H - ph * .45, 9, '#d9b15a', ' stroke="#120a04" stroke-width="2"'); }
    else if (id === 'ferraria') s += circ(w / 2, H - 14, 17, '#f08a20', ' opacity=".8"'); else s += circ(w / 2 + pw / 4, H - ph / 2.4, 3, '#d9b15a');
    s += rect(-2, H - 4, w + 4, 10, '#4a3c2c', ' rx="3"');
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + (H + 8) + '" viewBox="0 -2 ' + w + ' ' + (H + 8) + '" style="overflow:visible">' + s + '</svg>';
  };

  CC.porCena(document.getElementById('titulo'), 'titulo');
})();
