/* Desenho do campo de batalha (canvas isométrico em hexágonos): geometria, terreno, miniaturas, realces e efeitos. Não contém regras. */
(function () {
  'use strict';
  const CC = window.CC, K = CC.K, DIRS = CC.DIRS;
  const cv = document.getElementById('tela'), cx = cv.getContext('2d');
  const $ = id => document.getElementById(id);
  const S = 34, KY = 0.58, SQ3 = Math.sqrt(3);

  const UI = window.UI = {
    b: null, sel: null, modo: 'mover', magia: null, trava: false, hover: null, vis: {}, pvVis: {}, flut: [], off: { x: 0, y: 0, k: 1 }, rx: {}, flash: {}, t0: performance.now()
  };

  /* ---------- geometria (isométrica: tabuleiro girado 45° e inclinado) ---------- */
  const R2 = Math.SQRT1_2;
  const raw = (q, r) => { const wx = S * SQ3 * (q + r / 2), wy = S * 1.5 * r; return { x: (wx + wy) * R2, y: (wy - wx) * R2 * KY }; };
  function cel2px(q, r) { const p = raw(q, r), o = UI.off; return { x: o.x + p.x * o.k, y: o.y + p.y * o.k }; }
  UI.cel2px = cel2px;
  const ALT_PEDRA = 34;   // altura desenhada da plataforma de 3 m, antes do zoom
  const sobreRocha = p => { const c = UI.b && UI.b.mapa.cel.get(K(p.q, p.r)); return !!(c && c.t === 'pedra' && !c.barreira); };
  const subida = p => sobreRocha(p) ? ALT_PEDRA * UI.off.k : 0;
  const elevada = u => !!(u.pos && UI.b.cels(u).every(sobreRocha));
  // Hexágono adjacente a `u` na direção do ponteiro: é onde o cone começa.
  const DIRS_CONE = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  function miraCone(u, p) {
    const o = UI.off, a = (p.x - o.x) / o.k, v = (p.y - o.y) / o.k / KY, c = raw(u.pos.q, u.pos.r);
    const wx = (a - v) * R2 - S * SQ3 * (u.pos.q + u.pos.r / 2), wy = (a + v) * R2 - S * 1.5 * u.pos.r;
    if (!wx && !wy) return null;
    let melhor = null, ms = -Infinity;
    for (const [dq, dr] of DIRS_CONE) { const x = SQ3 * (dq + dr / 2), y = 1.5 * dr, s = (x * wx + y * wy) / Math.hypot(x, y); if (s > ms) { ms = s; melhor = { q: u.pos.q + dq, r: u.pos.r + dr }; } }
    return melhor;
  }
  UI.miraCone = miraCone;
  function px2cel(x, y) {   // o topo das plataformas é desenhado acima do hexágono: ele tem prioridade no clique
    const t = px2chao(x, y + ALT_PEDRA * UI.off.k); if (sobreRocha(t)) return t;
    return px2chao(x, y);
  }
  function px2chao(x, y) {
    const o = UI.off, u = (x - o.x) / o.k, v = (y - o.y) / o.k / KY;
    const wx = (u - v) * R2, wy = (u + v) * R2;
    const r0 = wy / (1.5 * S), q0 = wx / (S * SQ3) - r0 / 2;
    let rx = Math.round(q0), rz = Math.round(r0), ry = Math.round(-q0 - r0);
    const dx = Math.abs(rx - q0), dy = Math.abs(ry + q0 + r0), dz = Math.abs(rz - r0);
    if (dx > dy && dx > dz) rx = -ry - rz; else if (dy > dz) ry = -rx - rz; else rz = -rx - ry;
    return { q: rx, r: rz };
  }
  // vértices do hexágono no mundo -> tela (relativo ao centro da célula)
  function cantos(c, raio) {
    const out = [];
    for (let k = 0; k < 6; k++) { const a = Math.PI / 180 * (60 * k - 30), wx = raio * Math.cos(a), wy = raio * Math.sin(a); out.push({ x: c.x + (wx + wy) * R2, y: c.y + (wy - wx) * R2 * KY }); }
    return out;
  }
  // No começo, a câmera se aproxima dos combatentes, sem perder nenhum deles de vista.
  function enquadrar(areaW, areaH) {
    const ps = UI.b.unidades.filter(u => u.pos && u.vivo && !u.fugiu && !UI.b.escondido(u)).map(u => raw(u.pos.q, u.pos.r)); if (!ps.length) return;
    const x0 = Math.min(...ps.map(p => p.x)) - S * 3.5, x1 = Math.max(...ps.map(p => p.x)) + S * 3.5, y0 = Math.min(...ps.map(p => p.y)) - S * 3, y1 = Math.max(...ps.map(p => p.y)) + S * 2;
    const k = Math.max(UI.fit.k, Math.min(1.55 * Math.min(1, areaH / 560), areaW / (x1 - x0), areaH / (y1 - y0)));
    UI.off = { k, x: 120 + areaW / 2 - (x0 + x1) / 2 * k, y: 30 + areaH / 2 - (y0 + y1) / 2 * k };
  }
  function ajustar() {
    const dpr = window.devicePixelRatio || 1, w = innerWidth, h = innerHeight;
    cv.width = w * dpr; cv.height = h * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!UI.b) return;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const c of UI.b.mapa.cel.values()) { const p = raw(c.q, c.r); x0 = Math.min(x0, p.x - S * 1.2); x1 = Math.max(x1, p.x + S * 1.2); y0 = Math.min(y0, p.y - S * .8 - 46); y1 = Math.max(y1, p.y + S * .8 + 26); }
    const areaW = w - 160, areaH = h - 215;
    const k = Math.min(areaW / (x1 - x0), areaH / (y1 - y0), 1.8);
    UI.fit = { k, x: 80 + 40 + (areaW - (x1 - x0) * k) / 2 - x0 * k, y: 40 + (areaH - (y1 - y0) * k) / 2 - y0 * k };
    UI.off = Object.assign({}, UI.fit);   // o botão ⌂ volta a este enquadramento do mapa inteiro
    enquadrar(areaW, areaH);
  }
  /* ---------- aparência provisória ---------- */
  const COR_MON = { sucubo: '#b0284f', cultista: '#4d3a73', mercenario: '#767a82', campones: '#9a8756', goblin: '#6b8e3a', orc: '#4a6b3a', ogro: '#a07a4a', lobo: '#777', esqueleto: '#d8d4c0', zumbi: '#6a7a5a', aranha_gigante: '#5b2a63', basilisco: '#2f8a76', wyvern: '#7a4a2a', homem_rato: '#6a5240', rato_gigante: '#8a8478', hobgoblin: '#8a5a3a', hobgoblin_lider: '#a83a22', bugbear: '#7a5a34', worg: '#4a4a52' };
  const SIGLA = { aranha_gigante: 'S', basilisco: 'B', sucubo: 'S', cultista: 'C', mercenario: 'M', campones: 'P', wyvern: 'W', homem_rato: 'H', rato_gigante: 'r' };
  function corDe(u) {
    if (u.pj) return u.cor || '#888';
    if (COR_MON[u.monstroId]) return COR_MON[u.monstroId];
    let h = 0; for (const ch of u.monstroId) h = (h * 31 + ch.charCodeAt(0)) % 360; return 'hsl(' + h + ',35%,42%)';
  }
  const inicial = u => (!u.pj && SIGLA[u.monstroId]) || u.nome[0].toUpperCase();
  const escalaU = u => ({ 'Minúsculo': .35, 'Pequeno': .6, 'Médio': 1, 'Grande': 1.5, 'Enorme': 2.6, 'Colossal': 3.4 }[u.tamanho] || 1);

  /* ---------- desenho ---------- */
  function poly(pts) { cx.beginPath(); pts.forEach((p, i) => i ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y)); cx.closePath(); }
  function hexPath(c, raio) { poly(cantos(c, raio)); }
  // prisma: topo na altura "alt" acima do centro c; lados descem "prof" pixels
  function prisma(c, raio, alt, prof, topo, lado) {
    const t = cantos({ x: c.x, y: c.y - alt }, raio);
    for (let i = 0; i < 6; i++) {
      const p1 = t[i], p2 = t[(i + 1) % 6], mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2;
      if (my - (c.y - alt) <= 0) continue;           // face de trás
      cx.fillStyle = mx < c.x - 1 ? shade(lado, 14) : mx > c.x + 1 ? shade(lado, -22) : lado;
      poly([p1, p2, { x: p2.x, y: p2.y + prof }, { x: p1.x, y: p1.y + prof }]); cx.fill();
      cx.strokeStyle = '#0008'; cx.lineWidth = 1; cx.stroke();
    }
    poly(t); cx.fillStyle = topo; cx.fill(); cx.strokeStyle = '#000a'; cx.lineWidth = 1; cx.stroke();
    return t;
  }
  /* ---------- terreno: ladrilhos pré-desenhados, plataformas, cenário em volta ---------- */
  const BIOMAS = {
    ruina:   { fundo: ['#2a211c', '#0c0807'], chao: ['#6d645c', '#635b54', '#706760', '#5d5650'], lado: '#2b2420', rocha: ['#8a827a', '#554f4a'], junta: '#2a231f', enfeite: 'entulho' },
    caverna: { fundo: ['#1c1a26', '#06050a'], chao: ['#575058', '#4f4952', '#5b535a', '#49434c'], lado: '#1f1b22', rocha: ['#726a74', '#453f49'], junta: '#1d1920', enfeite: 'estalagmite' },
    campo:   { fundo: ['#1d2416', '#0a0c07'], chao: ['#5f6b3c', '#566236', '#66703f', '#535e35'], lado: '#3a2a1c', rocha: ['#8a8378', '#56514a'], junta: '#3b4324', enfeite: 'mato' },
    floresta: { fundo: ['#15220f', '#050904'], chao: ['#4d5a2e', '#465228', '#545f31', '#414c25'], lado: '#2f2115', rocha: ['#76806a', '#45503a'], junta: '#2a3319', enfeite: 'arvore' },
    montanha: { fundo: ['#262d38', '#0b0d12'], chao: ['#6f6a66', '#67635f', '#76716c', '#605c59'], lado: '#2d2a2a', rocha: ['#9a9a9e', '#575860'], junta: '#34302e', enfeite: 'pico' },
    pantano: { fundo: ['#17231f', '#070c0a'], chao: ['#56573f', '#4e503a', '#5a5a41', '#494c37'], lado: '#2a261b', rocha: ['#6f7362', '#43463a'], junta: '#2b2e1f', enfeite: 'junco' },
    praia:   { fundo: ['#123240', '#050d12'], chao: ['#b59d6e', '#ab9364', '#bda675', '#a58d60'], lado: '#4a3a24', rocha: ['#8f8a80', '#55524c'], junta: '#8a744a', enfeite: 'entulho' },
    deserto: { fundo: ['#3a2a14', '#120c05'], chao: ['#c9ae76', '#c0a46c', '#d1b77f', '#b99d66'], lado: '#5a4526', rocha: ['#b09468', '#6e5838'], junta: '#9a7f4e', enfeite: 'entulho' },
    estepe:  { fundo: ['#2a2712', '#0d0c05'], chao: ['#8a8248', '#817a43', '#938a4e', '#79723f'], lado: '#43321d', rocha: ['#918776', '#5a5246'], junta: '#5f5830', enfeite: 'mato' },
    cemiterio: { fundo: ['#181c20', '#060708'], chao: ['#4f5248', '#484b42', '#55584d', '#43463e'], lado: '#24211c', rocha: ['#85878a', '#4b4d52'], junta: '#2a2c26', enfeite: 'estalagmite' },
    vulcao:  { fundo: ['#3a140c', '#0e0504'], chao: ['#3d3533', '#362f2e', '#453c39', '#312b2a'], lado: '#1c1412', rocha: ['#5c4c48', '#2f2422'], junta: '#a8481c', enfeite: 'pico' },
    neve:    { fundo: ['#2b3646', '#0c1018'], chao: ['#cfd6de', '#c5cdd7', '#d8dee5', '#bcc5d0'], lado: '#56616f', rocha: ['#aab3bf', '#6b7482'], junta: '#9aa6b4', enfeite: 'pico' },
    mar:     { fundo: ['#0f2b3a', '#040b10'], chao: ['#8a6236', '#815a31', '#93693b', '#79542d'], lado: '#3a2714', rocha: ['#a27c4c', '#5e4527'], junta: '#3b2813', enfeite: 'entulho' }
  };
  const semente = (a, b, c) => { let h = (a * 374761393 + b * 668265263 + (c || 0) * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const gerador = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  let cena = null;
  // Reconhece o tipo de lugar e monta o enfeite em volta do mapa; refeito só quando o mapa muda.
  function cenaDe(b) {
    if (cena && cena.mapa === b.mapa && cena.n === b.mapa.cel.size) return cena;
    const cels = [...b.mapa.cel.values()], n = cels.length, molhado = cels.filter(c => c.t === 'agua' || c.t === 'lama').length / n;
    const nome = ((UI.aventura && UI.aventura.nome) || '') + ' ' + (b.nome || '');
    const bioma = BIOMAS[b.mapa.bioma] ? b.mapa.bioma : b.mapa.tema === 'floresta' || b.mapa.tema === 'montanha' ? b.mapa.tema : b.mapa.luz === 'escuro' ? 'caverna' : molhado > .12 ? 'pantano' : /estrada|trilha|mata|floresta|lobo|encontro|acampamento|bandido/i.test(nome) ? 'campo' : 'ruina';
    const enfeites = [], tochas = [], fora = new Map();
    for (const c of cels) for (const [dq, dr] of DIRS) { const q = c.q + dq, r = c.r + dr; if (!b.mapa.cel.has(K(q, r))) fora.set(K(q, r), { q, r }); }
    for (const h of fora.values()) {
      const x = semente(h.q, h.r, 7);
      if (bioma === 'mar') continue;   // água aberta em volta
      if (/^(praia|deserto|estepe|cemiterio|vulcao|neve)$/.test(bioma)) { if (x > .72) enfeites.push({ q: h.q, r: h.r, s: Math.floor(x * 1e6) }); continue; }   // ao ar livre, sem tochas
      if (b.mapa.tema === 'floresta') { if (x > .3) enfeites.push({ q: h.q, r: h.r, s: Math.floor(x * 1e6) }); }   // mata fechada em volta, sem tochas
      else if (x < .09 && !tochas.some(t => CC.hd(t, h) < 5)) tochas.push(h);
      else if (x > .66) enfeites.push({ q: h.q, r: h.r, s: Math.floor(x * 1e6) });
    }
    return cena = { mapa: b.mapa, n, bioma, pal: BIOMAS[bioma], enfeites, tochas };
  }
  const SP = 96, PROF = 21;   // raio e espessura do ladrilho no desenho original
  const sprites = {};
  function ladrilho(bioma, t, v) {
    const chave = bioma + t + v; if (sprites[chave]) return sprites[chave];
    const P = BIOMAS[bioma], larg = SP * 2.6, alt = SP * 1.6 + PROF * 2, el = document.createElement('canvas'); el.width = larg; el.height = alt;
    // willReadFrequently guarda o ladrilho na memória comum, fora do alcance de uma falha da placa de vídeo
    const g = el.getContext('2d', { willReadFrequently: true }), o = { x: larg / 2, y: SP * .8 }, rnd = gerador(v * 977 + t.length * 31 + bioma.length);
    const topo = cantos(o, SP);
    const caminho = pts => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.closePath(); };
    for (let i = 0; i < 6; i++) {   // faces laterais
      const p1 = topo[i], p2 = topo[(i + 1) % 6], mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2;
      if (my <= o.y) continue;
      caminho([p1, p2, { x: p2.x, y: p2.y + PROF }, { x: p1.x, y: p1.y + PROF }]); g.fillStyle = shade(P.lado, mx < o.x - 1 ? 18 : mx > o.x + 1 ? -12 : 4); g.fill(); g.strokeStyle = '#0009'; g.lineWidth = 2; g.stroke();
    }
    const base = t === 'lama' ? ['#5a4930', '#52422b', '#5f4d33', '#4d3f2a'][v % 4] : t === 'agua' ? ['#1f4a57', '#1c4451', '#22505e', '#1b404c'][v % 4] : t === 'mar' ? ['#12384c', '#0f3244', '#153d52', '#0e2e40'][v % 4] : P.chao[v % 4];
    caminho(topo); g.fillStyle = base; g.fill();
    g.save(); caminho(topo); g.clip();
    const ponto = () => ({ x: o.x + (rnd() - .5) * SP * 2.4, y: o.y + (rnd() - .5) * SP * 1.3 });
    if (t !== 'agua' && t !== 'mar') for (let i = 0; i < 420; i++) { const p = ponto(), c = rnd(); g.fillStyle = c < .5 ? 'rgba(0,0,0,' + (.05 + rnd() * .16) + ')' : 'rgba(255,240,215,' + (.03 + rnd() * .09) + ')'; g.fillRect(p.x, p.y, 1.5 + rnd() * 3.5, 1.5 + rnd() * 2); }
    for (let i = 0; i < 5; i++) { const p = ponto(), R = 18 + rnd() * 40, gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, R), claro = rnd() < .45; gr.addColorStop(0, claro ? 'rgba(255,235,200,.10)' : 'rgba(0,0,0,.16)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(p.x - R, p.y - R, R * 2, R * 2); }
    if (t === 'chao' && (bioma === 'campo' || bioma === 'floresta')) {
      for (let i = 0; i < 26; i++) { const p = ponto(); g.strokeStyle = rnd() < .5 ? '#8b9a55' : '#3f4a27'; g.lineWidth = 2; for (let j = -1; j <= 1; j++) { g.beginPath(); g.moveTo(p.x + j * 3, p.y); g.lineTo(p.x + j * 7, p.y - 6 - rnd() * 7); g.stroke(); } }
    } else if (t === 'chao' && bioma === 'mar') {   // tábuas do convés
      g.strokeStyle = P.junta; g.lineWidth = 3;
      for (let y = o.y - SP; y < o.y + SP; y += 19) { g.beginPath(); g.moveTo(o.x - SP * 1.3, y); g.lineTo(o.x + SP * 1.3, y); g.stroke(); const x = o.x + (rnd() - .5) * SP * 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 19); g.stroke(); }
    } else if (t === 'chao' && /^(praia|deserto|neve)$/.test(bioma)) {   // ondulações de areia ou neve
      g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 2;
      for (let i = 0; i < 6; i++) { const p = ponto(), L = 14 + rnd() * 26; g.beginPath(); g.moveTo(p.x - L, p.y); g.quadraticCurveTo(p.x, p.y - 8, p.x + L, p.y); g.stroke(); }
    } else if (t === 'chao') {   // lajes: juntas e rachaduras
      const fenda = (larg_, passos, forte) => { let p = ponto(), a = rnd() * 6.3; g.beginPath(); g.moveTo(p.x, p.y); for (let i = 0; i < passos; i++) { a += (rnd() - .5) * 1.3; p = { x: p.x + Math.cos(a) * 17, y: p.y + Math.sin(a) * 10 }; g.lineTo(p.x, p.y); } g.strokeStyle = forte; g.lineWidth = larg_; g.stroke(); };
      if (v % 2) { const a = topo[v % 6], c = topo[(v + 3) % 6]; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(o.x + (rnd() - .5) * 20, o.y + (rnd() - .5) * 12); g.lineTo(c.x, c.y); g.strokeStyle = P.junta; g.lineWidth = 3; g.stroke(); }
      fenda(2, 4 + Math.floor(rnd() * 3), 'rgba(0,0,0,.45)'); if (rnd() < .5) fenda(1, 3, 'rgba(0,0,0,.35)');
      if (bioma === 'pantano') for (let i = 0; i < 4; i++) { const p = ponto(); g.fillStyle = 'rgba(110,140,60,.35)'; g.beginPath(); g.ellipse(p.x, p.y, 10 + rnd() * 18, 5 + rnd() * 8, rnd(), 0, 6.3); g.fill(); }
    } else if (t === 'lama') {
      for (let i = 0; i < 5; i++) { const p = ponto(), R = 12 + rnd() * 24; g.fillStyle = 'rgba(30,20,8,.55)'; g.beginPath(); g.ellipse(p.x, p.y, R, R * .45, 0, 0, 6.3); g.fill(); g.strokeStyle = 'rgba(190,160,110,.35)'; g.lineWidth = 2; g.beginPath(); g.ellipse(p.x, p.y, R, R * .45, 0, 3.5, 5.6); g.stroke(); }
    } else {
      const gr = g.createLinearGradient(o.x, o.y - SP * .7, o.x, o.y + SP * .7); gr.addColorStop(0, 'rgba(120,190,210,.20)'); gr.addColorStop(1, 'rgba(0,10,20,.35)'); g.fillStyle = gr; g.fillRect(0, 0, larg, alt);
      for (let i = 0; i < 7; i++) { const p = ponto(), L = 10 + rnd() * 22; g.strokeStyle = 'rgba(180,225,235,' + (.14 + rnd() * .2) + ')'; g.lineWidth = 2; g.beginPath(); g.moveTo(p.x - L, p.y); g.quadraticCurveTo(p.x, p.y - 5, p.x + L, p.y); g.stroke(); }
    }
    g.restore();
    // borda: luz em cima, sombra embaixo, para a grade ficar legível
    for (let i = 0; i < 6; i++) { const p1 = topo[i], p2 = topo[(i + 1) % 6], cima = (p1.y + p2.y) / 2 < o.y; g.beginPath(); g.moveTo(p1.x, p1.y); g.lineTo(p2.x, p2.y); g.strokeStyle = cima ? 'rgba(255,235,200,.20)' : 'rgba(0,0,0,.55)'; g.lineWidth = cima ? 3 : 4; g.stroke(); }
    return sprites[chave] = { el, g, ox: o.x, oy: o.y };
  }
  /* O navegador pode descartar o conteúdo de um canvas guardado. O ladrilho apagado é jogado fora e desenhado de novo. */
  let conferido = 0;
  function conferirLadrilhos() {
    const agora = performance.now(); if (agora - conferido < 1000) return; conferido = agora;
    for (const chave in sprites) { const s = sprites[chave]; if (!s.g.getImageData(s.ox, s.oy, 1, 1).data[3]) delete sprites[chave]; }
  }
  function marca(c, R, realce, k) {   // hexágono marcado, com brilho na borda
    hexPath(c, R * .92); cx.fillStyle = realce.f; cx.fill();
    cx.strokeStyle = realce.s; cx.globalAlpha = .3; cx.lineWidth = 6 * Math.max(.7, k); cx.stroke(); cx.globalAlpha = 1; cx.lineWidth = 1.8; cx.stroke();
    hexPath(c, R * .74); cx.globalAlpha = .35; cx.lineWidth = 1; cx.stroke(); cx.globalAlpha = 1;
  }
  function tile(q, r, t, realce) {
    const c = cel2px(q, r), k = UI.off.k, f = S * k / SP, v = Math.floor(semente(q, r, 3) * 8), sp = ladrilho(cena.bioma, t, v);
    cx.drawImage(sp.el, c.x - sp.ox * f, c.y - sp.oy * f, sp.el.width * f, sp.el.height * f);
    if (t === 'agua' || t === 'mar') { const tm = performance.now() / 900 + semente(q, r, 9) * 6.3, R = S * k; cx.strokeStyle = 'rgba(190,235,245,' + (.10 + .12 * (1 + Math.sin(tm)) / 2) + ')'; cx.lineWidth = 1.2; cx.beginPath(); cx.ellipse(c.x + Math.sin(tm * .7) * R * .15, c.y, R * (.18 + .12 * (tm % 6.3) / 6.3), R * .07, 0, 0, 6.3); cx.stroke(); }
    if (realce) marca(c, S * k, realce, k);
  }
  function pedra(q, r, realce) {
    const c = cel2px(q, r), k = UI.off.k, R = S * k, P = cena.pal, rnd = gerador((q * 92821) ^ (r * 68917));
    const t = prisma(c, R, ALT_PEDRA * k, (ALT_PEDRA + 15) * k, P.rocha[0], P.rocha[1]);
    cx.save(); poly(t); cx.clip();
    for (let i = 0; i < 26; i++) { const x = c.x + (rnd() - .5) * R * 2.2, y = c.y - ALT_PEDRA * k + (rnd() - .5) * R * 1.2; cx.fillStyle = rnd() < .5 ? 'rgba(0,0,0,.18)' : 'rgba(255,240,220,.13)'; cx.fillRect(x, y, (2 + rnd() * 6) * k, (1 + rnd() * 3) * k); }
    cx.restore();
    cx.fillStyle = '#ffffff18'; poly([t[4], t[5], t[0], { x: c.x, y: c.y - ALT_PEDRA * k }]); cx.fill();
    cx.strokeStyle = '#0006'; cx.lineWidth = 1.2;   // veios nas faces
    for (let i = 0; i < 3; i++) { const x = c.x + (rnd() - .5) * R * 1.6, y = c.y - ALT_PEDRA * k + R * (.45 + rnd() * .25); cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x + (rnd() - .5) * 7 * k, y + (6 + rnd() * 14) * k); cx.stroke(); }
    if (realce) marca({ x: c.x, y: c.y - ALT_PEDRA * k }, R, realce, k);
  }
  function enfeite(e) {
    const c = cel2px(e.q, e.r), k = UI.off.k, rnd = gerador(e.s), tipo = cena.pal.enfeite, n = 2 + Math.floor(rnd() * 3);
    if (tipo === 'arvore') {   // um pinheiro por hexágono
      const x = c.x + (rnd() - .5) * 16 * k, y = c.y + 6 * k, h = (42 + rnd() * 30) * k, w = (13 + rnd() * 7) * k, tom = ['#24401c', '#2d4a20', '#1c3318'][Math.floor(rnd() * 3)];
      cx.fillStyle = '#0007'; cx.beginPath(); cx.ellipse(x + 4 * k, y, w, w * .4, 0, 0, 6.3); cx.fill(); cx.fillStyle = '#3a2814'; cx.fillRect(x - 2.5 * k, y - h * .25, 5 * k, h * .25);
      for (let i = 0; i < 3; i++) { const by = y - h * (.2 + i * .24), bw = w * (1.15 - i * .25); cx.beginPath(); cx.moveTo(x - bw, by); cx.lineTo(x, by - h * .4); cx.lineTo(x + bw, by); cx.closePath(); cx.fillStyle = shade(tom, i * 10); cx.fill(); cx.strokeStyle = '#0009'; cx.lineWidth = 1; cx.stroke(); }
      return;
    }
    for (let i = 0; i < n; i++) {
      const x = c.x + (rnd() - .5) * 36 * k, y = c.y + (rnd() - .5) * 18 * k + 6 * k, h = (7 + rnd() * 15) * k, w = (4 + rnd() * 8) * k;
      cx.fillStyle = '#0006'; cx.beginPath(); cx.ellipse(x, y, w * 1.2, w * .45, 0, 0, 6.3); cx.fill();
      if (tipo === 'mato' || tipo === 'junco') {
        cx.strokeStyle = tipo === 'mato' ? (rnd() < .5 ? '#566a2e' : '#70823c') : (rnd() < .5 ? '#5f7048' : '#8a8a52'); cx.lineWidth = 1.6 * k;
        for (let j = -3; j <= 3; j++) { cx.beginPath(); cx.moveTo(x + j * 1.5 * k, y); cx.quadraticCurveTo(x + j * 3 * k, y - h * .7, x + j * 5 * k, y - h * (tipo === 'junco' ? 1.5 : .9) + Math.abs(j) * 2 * k); cx.stroke(); }
      } else {
        const pts = tipo === 'estalagmite' || tipo === 'pico' ? [[-w * (tipo === 'pico' ? 1.6 : .7), 0], [-w * .15, -h * (tipo === 'pico' ? 2.4 : 1.5)], [w * .15, -h * (tipo === 'pico' ? 1.6 : 1.1)], [w * (tipo === 'pico' ? 1.6 : .7), 0]] : [[-w, 0], [-w * .5, -h * .6], [w * .2, -h * .75], [w, -h * .2], [w * .8, 0]];
        cx.beginPath(); pts.forEach((p, j) => j ? cx.lineTo(x + p[0], y + p[1]) : cx.moveTo(x + p[0], y + p[1])); cx.closePath(); cx.fillStyle = shade(cena.pal.rocha[1], rnd() < .5 ? 6 : -10); cx.fill(); cx.strokeStyle = '#000a'; cx.lineWidth = 1; cx.stroke();
      }
    }
  }
  function tocha(h) {
    const c = cel2px(h.q, h.r), k = UI.off.k, t = performance.now() / 130 + h.q * 3 + h.r * 5, x = c.x, y = c.y - 30 * k;
    cx.save(); cx.globalCompositeOperation = 'lighter'; glow(x, y - 6 * k, (62 + 4 * Math.sin(t * .7)) * k, 'rgba(255,140,40,.55)', .42); cx.restore();
    cx.fillStyle = '#2a1d12'; cx.fillRect(x - 2.5 * k, y, 5 * k, 34 * k); cx.fillStyle = '#6a5026'; cx.fillRect(x - 6 * k, y - 3 * k, 12 * k, 6 * k);
    for (const [cor, e] of [['#e0601a', 1], ['#ffb030', .68], ['#fff0b0', .34]]) { const a = (13 + Math.sin(t) * 2.5) * k * e, w = 6 * k * e; cx.fillStyle = cor; cx.beginPath(); cx.moveTo(x - w, y - 3 * k); cx.quadraticCurveTo(x - w, y - a, x + Math.sin(t * 1.7) * 2.5 * k * e, y - a * 1.7); cx.quadraticCurveTo(x + w, y - a, x + w, y - 3 * k); cx.closePath(); cx.fill(); }
  }
  function fundo(b) {
    const P = cenaDe(b).pal, w = innerWidth, h = innerHeight;
    const g = cx.createRadialGradient(w / 2, h * .42, 60, w / 2, h / 2, Math.max(w, h) * .72);
    g.addColorStop(0, P.fundo[0]); g.addColorStop(1, P.fundo[1]); cx.fillStyle = g; cx.fillRect(0, 0, w, h);
  }
  function vinheta() {
    const w = innerWidth, h = innerHeight, g = cx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .42, w / 2, h / 2, Math.max(w, h) * .7);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.62)'); cx.fillStyle = g; cx.fillRect(0, 0, w, h);
  }

  function pos2(u) { // centro em pixels (com animação)
    const a = UI.rx[u.id]; if (a) return a;
    const c = UI.b.centro(u), p = cel2px(c.q, c.r);
    if (elevada(u)) p.y -= ALT_PEDRA * UI.off.k;
    if (u.pos && UI.b.cels(u).length === 1 && u.vivo) {   // criaturas que dividem o hexágono com uma maior ficam lado a lado
      const g = UI.b.unidades.filter(x => x.vivo && x.pos && x.pos.q === u.pos.q && x.pos.r === u.pos.r);
      if (g.length > 1) { const i = g.indexOf(u); p.x += (i - (g.length - 1) / 2) * S * UI.off.k * .5; p.y += (i % 2 ? .12 : -.06) * S * UI.off.k; }
    }
    return p;
  }
  /* ---------- miniaturas: base no chão, medalhão com o ícone, barra de PV e condições ---------- */
  const CONDS = [['emChamas', 'ui_chama', '#c2501c'], ['envenenado', 'ui_veneno', '#3f7a2a'], ['doente', 'ui_doente', '#6a7a2a'], ['petrificado', 'ui_pedra', '#666'], ['preso', 'ui_preso', '#6a5a4a'], ['oculto', 'ui_oculto', '#3a3a6a'], ['caido', 'ui_caido', '#7a4a2a'], ['lento', 'ui_lento', '#2a5a6a'], ['desviaOlhar', 'ui_olho', '#555'], ['defesaTotal', 'ui_escudo', '#2a4a8a'], ['bencaoBraco', 'ui_bencao', '#9a7a1a'], ['investida', 'a_investida', '#8a5a1a'], ['semCura', 'ui_sangue', '#7a1a1a'], ['sangrando', 'ui_sangue', '#9a1f1f'], ['apavorado', 'ui_medo', '#5a2a6a'], ['assustado', 'ui_medo', '#5a2a6a']];
  const tamanhoRad = e => 20 * (e < 1 ? .55 + .45 * e : e * .82 + .18);
  function disco(x, y, r, c1, c2) { const g = cx.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); g.addColorStop(0, c1); g.addColorStop(1, c2); cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r, 0, 6.3); cx.fill(); }
  function unidade(u) {
    const c = pos2(u), k = UI.off.k, e = escalaU(u), rad = tamanhoRad(e) * k, t = (performance.now() - UI.t0) / 1000;
    const f = UI.flash[u.id], morto = !u.vivo, caida = u.inconsciente, aliado = u.lado === 'a';
    const alpha = UI.vis[u.id] === 0 ? 0 : 1; if (!alpha) return;
    const aro = aliado ? ['#ffe39a', '#8a6420'] : ['#e8a090', '#5a130c'], luz = aliado ? '90,160,255' : '255,80,55';
    cx.save(); cx.globalAlpha = morto ? .55 : u.cond.oculto ? .55 : 1;
    if (UI.b.cels(u).length > 1 && !morto) for (const cc of UI.b.cels(u)) { const p = cel2px(cc.q, cc.r); if (elevada(u)) p.y -= ALT_PEDRA * k; marca(p, S * k, { f: 'rgba(' + luz + ',.13)', s: 'rgba(' + luz + ',.65)' }, k); }
    if (morto) {   // restos no chão
      cx.fillStyle = '#3a0a0888'; cx.beginPath(); cx.ellipse(c.x, c.y + 2 * k, rad * 1.1, rad * .5, 0, 0, 6.3); cx.fill();
      CC.desIcone(cx, 'ui_caveira', c.x, c.y - rad * .2, rad * 1.2, '#cfc4a8', '#000'); cx.restore(); return;
    }
    // base
    const bw = rad * 1.08, bh = bw * .46, by = c.y + 4 * k;
    cx.fillStyle = '#0008'; cx.beginPath(); cx.ellipse(c.x + 3 * k, by + 4 * k, bw * 1.12, bh * 1.12, 0, 0, 6.3); cx.fill();
    cx.fillStyle = aliado ? '#142a52' : '#43100c'; cx.beginPath(); cx.ellipse(c.x, by + 3 * k, bw, bh, 0, 0, 6.3); cx.fill();
    cx.fillStyle = aliado ? '#24488a' : '#7a1f16'; cx.beginPath(); cx.ellipse(c.x, by, bw, bh, 0, 0, 6.3); cx.fill();
    cx.strokeStyle = 'rgba(' + luz + ',.95)'; cx.lineWidth = 1.6 * Math.max(.8, k); cx.stroke();
    if (UI.sel === u.id) { const p = 1 + .06 * Math.sin(t * 5); cx.strokeStyle = '#ffd56b'; cx.lineWidth = 2.5; cx.shadowColor = '#ffd56b'; cx.shadowBlur = 14; cx.beginPath(); cx.ellipse(c.x, by, bw * 1.3 * p, bh * 1.3 * p, 0, 0, 6.3); cx.stroke(); cx.shadowBlur = 0; }
    // medalhão
    const bob = caida ? 0 : Math.sin(t * 2 + u.id.length * 1.7) * 1.1 * k;
    const alt = u.alto ? 22 * k : 0, my = caida ? c.y - rad * .35 : c.y - rad - 6 * k - alt + bob;
    if (caida) { cx.translate(c.x, my); cx.scale(1, .52); cx.translate(-c.x, -my); }
    else { cx.strokeStyle = aro[1]; cx.lineWidth = 4 * k; cx.beginPath(); cx.moveTo(c.x, by - 2 * k); cx.lineTo(c.x, my + rad * .8); cx.stroke(); }
    if (u.alto) asas(c.x, my, rad * 1.25);
    disco(c.x, my, rad + 2 * k, '#000', '#000');
    disco(c.x, my, rad, aro[0], aro[1]);
    const cor = u.cond.petrificado ? '#8d8d8d' : corDe(u);
    disco(c.x, my, rad * .84, shade(cor, 45), shade(cor, -55));
    CC.desIcone(cx, CC.iconeDe(u), c.x, my, rad * 1.34, f ? '#fff' : u.cond.petrificado ? '#d0d0d0' : '#f6ead0', 'rgba(0,0,0,.75)');
    if (f) { cx.globalAlpha = .6; disco(c.x, my, rad, '#fff', '#ffd0c0'); cx.globalAlpha = 1; }
    cx.restore();
    // número que distingue criaturas iguais
    const num = !u.pj && /(\d+)\s*$/.exec(u.nome);
    if (num) { const nx = c.x + rad * .72, ny = my + rad * .66, r = Math.max(7, 7.5 * k); disco(nx, ny, r, '#3a2a18', '#140d08'); cx.strokeStyle = aro[0]; cx.lineWidth = 1; cx.stroke(); cx.fillStyle = '#f6ead0'; cx.font = 'bold ' + Math.round(r * 1.35) + 'px "EB Garamond", Georgia'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(num[1], nx, ny + .5); }
    // barra de PV
    const largura = Math.max(34, 36 * k * Math.min(e, 1.7)), pv = UI.pvVis[u.id] !== undefined ? UI.pvVis[u.id] : u.pv, y = my - rad * (caida ? .55 : 1) - 12 * Math.max(.8, k);
    cx.fillStyle = '#000c'; cx.fillRect(c.x - largura / 2 - 2, y - 2, largura + 4, 9);
    cx.strokeStyle = '#c9a44c'; cx.lineWidth = 1; cx.strokeRect(c.x - largura / 2 - 1.5, y - 1.5, largura + 3, 8);
    const gv = cx.createLinearGradient(0, y, 0, y + 5); gv.addColorStop(0, aliado ? '#7ab8ff' : '#ff7a62'); gv.addColorStop(1, aliado ? '#1f4fa8' : '#8a1d12'); cx.fillStyle = gv; cx.fillRect(c.x - largura / 2, y, largura * Math.max(0, pv) / u.pvMax, 5);
    // condições
    const cs = CONDS.filter(x => u.cond && u.cond[x[0]]).map(x => [x[1], x[2]]);
    if (caida) cs.unshift(['ui_sono', '#2a2a5a']);
    if (cs.length) { const r = Math.max(7.5, 8 * k), passo = r * 2 + 2, x0 = c.x - (cs.length - 1) * passo / 2;
      cs.forEach(([ic, fc], i) => { const x = x0 + i * passo, yy = y - r - 4; disco(x, yy, r, fc, '#120a06'); cx.strokeStyle = '#d8b868'; cx.lineWidth = 1; cx.stroke(); CC.desIcone(cx, ic, x, yy, r * 1.45, '#fff'); }); }
  }
  // marcador de asa: duas asas abertas atrás do corpo
  function asas(x, y, L) {
    cx.save(); cx.fillStyle = '#ece8ff'; cx.strokeStyle = '#2a2450'; cx.lineWidth = 1.4;
    for (const d of [-1, 1]) { cx.beginPath(); cx.moveTo(x + d * L * .25, y); cx.quadraticCurveTo(x + d * L * 1.0, y - L * .95, x + d * L * 1.25, y - L * .35); cx.quadraticCurveTo(x + d * L * 1.0, y - L * .45, x + d * L * .95, y - L * .05); cx.quadraticCurveTo(x + d * L * .7, y - L * .3, x + d * L * .55, y + L * .1); cx.closePath(); cx.fill(); cx.stroke(); }
    cx.restore();
  }
  function shade(hex, n) { if (hex[0] !== '#') return hex; const v = parseInt(hex.slice(1), 16); const f = x => Math.max(0, Math.min(255, x + n)); return 'rgb(' + f(v >> 16) + ',' + f((v >> 8) & 255) + ',' + f(v & 255) + ')'; }

  /* realces de acordo com o modo */
  function realces() {
    const b = UI.b, m = new Map(), u = UI.sel && b.u(UI.sel);
    if (UI.pick) {
      const [pos, esc] = UI.pick.hexes();
      for (const c of pos) m.set(K(c.q, c.r), { f: 'rgba(190,120,255,.28)', s: 'rgba(205,160,255,.95)' });
      for (const c of esc) m.set(K(c.q, c.r), { f: 'rgba(255,210,70,.55)', s: 'rgba(255,235,140,1)' });
      return m;
    }
    if (!u || b.fase !== 'a' || UI.trava) return m;
    const add = (q, r, f, s) => m.set(K(q, r), { f, s });
    if (UI.modo === 'mover' && u.mov > 0) for (const [k, no] of b.alcance(u)) { if (no.custo > 0) add(no.pos.q, no.pos.r, 'rgba(70,130,255,.30)', 'rgba(110,170,255,.9)'); }
    if (UI.modo === 'atacar' || UI.modo === 'conc' || UI.modo === 'invest') {
      for (const x of b.inimigos(u)) if (UI.mostraAlvo(u, x)) for (const c of b.cels(x)) add(c.q, c.r, 'rgba(255,60,40,.35)', 'rgba(255,120,90,.95)');
      if (UI.modo === 'invest') for (const o of (UI.invOpts || [])) add(o.fim.q, o.fim.r, 'rgba(255,200,60,.35)', 'rgba(255,220,100,.95)');
    }
    if (UI.modo === 'manobra') for (const x of b.inimigos(u)) if (!b.podeManobra(u, x, UI.manTipo)) for (const c of b.cels(x)) add(c.q, c.r, 'rgba(255,170,40,.38)', 'rgba(255,200,90,.95)');
    if (UI.modo === 'magia' && UI.magia) {
      const mg = UI.magia === 'arremessar' ? { alvo: 'ponto', alc: 6 } : CC.MAGIAS[UI.magia];
      const cone = CC.CONES[UI.magia];
      if (cone) {   // mostra só o cone, na direção do ponteiro; em tom fraco, o que só é alcançado com mais sucessos
        const mira = UI.ponteiro && miraCone(u, UI.ponteiro); if (!mira) return m;
        const fixo = UI.perg && UI.perg.s ? cone(UI.perg.s) : null, menor = fixo || cone(1), maior = fixo || cone(3);
        for (const c of b.mapa.cel.values()) if (CC.noCone(u.pos, mira, c, maior) && b.linhaLivre(u.pos, c, b.nivel(u))) { const certo = CC.noCone(u.pos, mira, c, menor); add(c.q, c.r, certo ? 'rgba(255,120,40,.42)' : 'rgba(255,170,80,.16)', certo ? 'rgba(255,180,90,.95)' : 'rgba(255,190,110,.5)'); }
        return m;
      }
      if (mg.alvo === 'ponto') { for (const c of b.mapa.cel.values()) if (b.distPonto(u, c) <= mg.alc) add(c.q, c.r, 'rgba(190,120,255,.14)', 'rgba(190,140,255,.3)'); }
      else for (const x of b.unidades.filter(x => b.naMesa(x) && (mg.qualquer || ((mg.alvo === 'inimigo') ? x.lado !== u.lado : x.lado === u.lado)) && (x.lado === u.lado || b.visivelAoGrupo(x)))) {
        if (b.dist(u, x) <= mg.alc && (b.veAlvo(u, x) || mg.alc <= 1)) for (const c of b.cels(x)) add(c.q, c.r, mg.alvo === 'inimigo' ? 'rgba(255,60,40,.35)' : 'rgba(80,220,120,.35)', mg.alvo === 'inimigo' ? 'rgba(255,120,90,.95)' : 'rgba(120,255,160,.95)');
      }
      if (UI.magia === 'arremessar' && UI.hover && b.distPonto(u, UI.hover) <= 6) for (const c of b.areaFrasco(u, UI.hover)) add(c.q, c.r, 'rgba(255,190,80,.40)', 'rgba(255,220,120,.95)');
      else if (mg.alvo === 'ponto' && UI.hover) {
        const ar = CC.AREAS[UI.magia];
        if (ar) { const hexa = x => { const n = parseInt(x.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255].join(','); };
          for (const c of b.mapa.cel.values()) { if (!b.linhaLivre(UI.hover, c)) continue; const dh = CC.hd(c, UI.hover); let i = ar.raios.findIndex(r => dh <= r); if (i < 0) continue; const j = ar.raios.indexOf(ar.raios[i]); const cor = hexa(ar.cores[j === i ? i : (j < 0 ? i : j)]); add(c.q, c.r, 'rgba(' + cor + ',.38)', 'rgba(' + cor + ',.95)'); } }
        else { const raio = UI.raioMagia(); for (const c of b.mapa.cel.values()) if (CC.hd(c, UI.hover) <= raio && b.linhaLivre(UI.hover, c)) add(c.q, c.r, 'rgba(255,120,40,.35)', 'rgba(255,170,80,.8)'); }
      }
    }
    return m;
  }
  // Área que o inimigo sob o ponteiro alcança em corpo a corpo, do lugar onde está (tamanho e altura contam).
  function ameacaDe() {
    const b = UI.b, h = UI.hover; if (!b || !h || UI.trava || UI.modo === 'magia') return null;
    const x = b.quemOcupa(h.q, h.r); if (!x || x.pj || x.lado === 'a' || !b.ativo(x) || !b.visivelAoGrupo(x)) return null;
    const alc = b.alcanceCorpo(x); if (!alc) return null;
    const cs = b.cels(x), out = new Set();
    for (const c of b.mapa.cel.values()) {
      let d = 99; for (const y of cs) d = Math.min(d, CC.hd(c, y));
      if (d >= 1 && d <= alc && b.alturaOk(alc, b.nivel(x), sobreRocha(c) ? 2 : 0)) out.add(K(c.q, c.r));
    }
    return out;
  }
  const RAIOS = { sono: 3, piso_escorregadio: 4, silencio: 4, escuridao: 4, sopro_putrido: 0, mao_ardente: 0, raio_fulminante: 0, barreira: 0, passo_nebuloso: 0, teleporte: 0 };
  UI.raioMagia = () => CC.RAIO_AREA && CC.RAIO_AREA(UI.magia) ? CC.RAIO_AREA(UI.magia)(3) : RAIOS[UI.magia] !== undefined ? RAIOS[UI.magia] : 2;
  UI.mostraAlvo = (u, x) => {
    const b = UI.b; if (!b.ativo(x) && !(x.inconsciente && x.vivo)) return false; if (x.lado !== u.lado && !b.visivelAoGrupo(x)) return false;
    const aqs = b.ataquesDe(u), atq = aqs[UI.atqIdx || 0]; if (!atq) return false;
    return !b.podeAtacar(u, x, atq, { investida: UI.modo === 'invest' });
  };


  function desenhar() {
    const b = UI.b; if (!b) { requestAnimationFrame(desenhar); return; }
    cx.clearRect(0, 0, innerWidth, innerHeight);
    fundo(b);
    conferirLadrilhos();
    const R = realces();
    const am = ameacaDe(); if (am) for (const k of am) { const v = R.get(k); R.set(k, v ? { f: v.f, s: 'rgba(255,70,50,1)' } : { f: 'rgba(220,40,30,.20)', s: 'rgba(255,90,70,.75)' }); }
    const cels = [...b.mapa.cel.values()].sort((a, c) => a.r - c.r || a.q - c.q);
    for (const c of cels) tile(c.q, c.r, c.t === 'pedra' ? 'chao' : c.t, R.get(K(c.q, c.r)));
    for (const a of (b.armadilhas || [])) {   // só aparecem as armadilhas encontradas ou já acionadas
      if (!a.achada) continue;
      const morta = a.desarmada || a.disparada, k = UI.off.k;
      for (const h of a.hexes) { const p = cel2px(h.q, h.r); p.y -= subida(h); hexPath(p, S * k * .82); cx.fillStyle = morta ? 'rgba(120,120,120,.16)' : 'rgba(255,60,30,.20)'; cx.fill(); cx.setLineDash([5 * k, 4 * k]); cx.strokeStyle = morta ? 'rgba(170,170,170,.7)' : '#ff6a3a'; cx.lineWidth = 2; cx.stroke(); cx.setLineDash([]); }
      const h0 = a.hexes[Math.floor(a.hexes.length / 2)], p = cel2px(h0.q, h0.r); p.y -= subida(h0);
      cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = morta ? '#bbb' : '#ffd23a'; cx.font = Math.round(16 * k) + 'px sans-serif'; cx.fillText(a.desarmada ? '✓' : '⚠', p.x, p.y - 7 * k);
      cx.font = Math.round(10 * k) + 'px sans-serif'; cx.fillStyle = '#f4e4b6'; cx.fillText(CC.ARMADILHAS[a.tipo].nome, p.x, p.y + 8 * k);
    }
    for (const i of (b.chao || [])) { const p = cel2px(i.q, i.r), k = UI.off.k; CC.desIcone(cx, 'i_espada', p.x + 11 * k, p.y + 5 * k - subida(i), 20 * k, '#f4e4b6', '#000'); }
    if (b.mapa.luz === 'escuro') for (const c of cels) if (!b.celVista(c)) { hexPath(cel2px(c.q, c.r), S * UI.off.k * 1.0); cx.fillStyle = 'rgba(3,3,14,.68)'; cx.fill(); }
    // zonas mágicas
    for (const c of cels) {
      for (const [tipo, cor] of [['nevoa', 'rgba(210,215,225,.45)'], ['escuridao', 'rgba(10,0,25,.62)'], ['silencio', 'rgba(90,170,200,.20)'], ['campo', 'rgba(230,200,90,.20)'], ['teia', 'rgba(235,235,235,.28)'], ['piso', 'rgba(60,40,10,.30)']]) if (b.zonas && b.zonasEm(c, tipo).length) { hexPath(cel2px(c.q, c.r), S * UI.off.k * .92); cx.fillStyle = cor; cx.fill(); if (tipo === 'teia') { const p = cel2px(c.q, c.r), R = S * UI.off.k * .7; cx.strokeStyle = '#ffffff66'; cx.lineWidth = 1; cx.beginPath(); for (let a = 0; a < 3; a++) { const an = a * 1.047; cx.moveTo(p.x - Math.cos(an) * R, p.y - Math.sin(an) * R * .6); cx.lineTo(p.x + Math.cos(an) * R, p.y + Math.sin(an) * R * .6); } cx.stroke(); } }
    }
    // hover
    if (UI.hover && b.mapa.cel.has(K(UI.hover.q, UI.hover.r)) && !UI.trava) { const h = cel2px(UI.hover.q, UI.hover.r); h.y -= subida(UI.hover); hexPath(h, S * UI.off.k * .96); cx.strokeStyle = '#ffffffaa'; cx.lineWidth = 1.5; cx.stroke(); }
    // objetos ordenados por profundidade
    const itens = [];
    for (const e of cena.enfeites) itens.push({ y: cel2px(e.q, e.r).y, f: () => enfeite(e) });
    for (const h of cena.tochas) itens.push({ y: cel2px(h.q, h.r).y, f: () => tocha(h) });
    for (const c of cels) if (c.t === 'pedra') itens.push({ y: cel2px(c.q, c.r).y, f: () => { if (c.barreira) { cx.save(); cx.globalAlpha = .55; pedra(c.q, c.r); cx.restore(); } else pedra(c.q, c.r, R.get(K(c.q, c.r))); } });
    for (const u of b.unidades) { const visivel = UI.vis[u.id] !== undefined ? UI.vis[u.id] : (b.naMesa(u) || u.pos && !u.vivo && UI.vis[u.id] !== 0); if (!u.pos && !UI.rx[u.id]) continue; if (!(UI.vis[u.id] === 1 || b.naMesa(u) || (!u.vivo && u.pos))) continue; if (u.lado !== 'a' && u.vivo && !b.visivelAoGrupo(u)) continue; itens.push({ y: pos2(u).y + (elevada(u) ? ALT_PEDRA * UI.off.k + .5 : 0), u, f: () => unidade(u) }); }
    itens.sort((a, c) => a.y - c.y); itens.forEach(i => i.f());
    vinheta();
    if (UI.hover && sobreRocha(UI.hover) && !UI.trava) { const h = cel2px(UI.hover.q, UI.hover.r); h.y -= subida(UI.hover); hexPath(h, S * UI.off.k * .96); cx.strokeStyle = '#ffffffaa'; cx.lineWidth = 1.5; cx.stroke(); }
    // números flutuantes
    const now = performance.now();
    UI.flut = UI.flut.filter(f => now - f.t < 1100);
    for (const f of UI.flut) { const p = (now - f.t) / 1100; cx.globalAlpha = 1 - p * p; cx.font = 'bold ' + (f.crit ? 27 : 21) + 'px Cinzel, Georgia'; cx.textAlign = 'center'; cx.strokeStyle = '#000'; cx.lineWidth = 3; cx.strokeText(f.txt, f.x, f.y - p * 34); cx.fillStyle = f.cor; cx.fillText(f.txt, f.x, f.y - p * 34); cx.globalAlpha = 1; }
    for (const p of UI.proj || []) { const t = Math.min(1, (now - p.t) / p.dur); if (t >= 1) continue; const x = p.x0 + (p.x1 - p.x0) * t, y = p.y0 + (p.y1 - p.y0) * t - Math.sin(t * Math.PI) * 24; cx.fillStyle = p.cor; cx.beginPath(); cx.arc(x, y, 5, 0, 6.3); cx.fill(); cx.globalAlpha = .4; cx.beginPath(); cx.arc(x, y, 10, 0, 6.3); cx.fill(); cx.globalAlpha = 1; }
    desenharFx(now);
    requestAnimationFrame(desenhar);
  }

  /* ---------- efeitos visuais (projétil, raio, explosão, aura, onda, coluna) ---------- */
  function hexPx() { const a = cel2px(0, 0), b = cel2px(1, 0), c = cel2px(0, 1); return (Math.hypot(b.x - a.x, b.y - a.y) + Math.hypot(c.x - a.x, c.y - a.y)) / 2; }
  function fxAdd(f) { UI.fxs = UI.fxs || []; f.t = performance.now(); UI.fxs.push(f); return f; }
  function glow(x, y, r, cor, a) { const g = cx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, cor); g.addColorStop(1, 'rgba(0,0,0,0)'); cx.globalAlpha = a; cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r, 0, 6.3); cx.fill(); cx.globalAlpha = 1; }
  function coracao(x, y, tam, cor, a) { cx.globalAlpha = a; cx.font = 'bold ' + tam + 'px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = cor; cx.strokeStyle = '#000'; cx.lineWidth = 2; cx.strokeText('♥', x, y); cx.fillText('♥', x, y); cx.globalAlpha = 1; }
  function desenharFx(now) {
    UI.fxs = (UI.fxs || []).filter(f => now - f.t < f.dur);
    const k = UI.off.k;
    for (const f of UI.fxs) {
      const p = (now - f.t) / f.dur, q = 1 - p;
      cx.save();
      if (f.k === 'burst') {
        const R = (f.r || 34) * k;
        glow(f.x, f.y, R * (.5 + p), f.cor, .75 * q);
        cx.strokeStyle = f.cor; cx.lineWidth = 3 * k; cx.globalAlpha = q; cx.beginPath(); cx.arc(f.x, f.y, R * p * 1.1, 0, 6.3); cx.stroke();
        for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + f.t % 7, d = R * (.3 + 1.1 * p); if (f.forma === 'coracao') coracao(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d * .8, 13 * k, f.cor, q); else { cx.fillStyle = f.cor; cx.globalAlpha = q; cx.beginPath(); cx.arc(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d * .8, 3 * k * q + 1, 0, 6.3); cx.fill(); } }
      } else if (f.k === 'aura') {
        glow(f.x, f.y - 10 * k, 34 * k, f.cor, .55 * Math.sin(p * Math.PI));
        cx.strokeStyle = f.cor; cx.lineWidth = 2.5 * k; cx.globalAlpha = .9 * q; cx.beginPath(); cx.ellipse(f.x, f.y + 3 * k, (16 + 20 * p) * k, (7 + 8 * p) * k, 0, 0, 6.3); cx.stroke();
        for (let i = 0; i < 7; i++) { const a = i * 0.9 + f.t % 5, x = f.x + Math.cos(a) * 17 * k, y = f.y + 2 * k - p * 52 * k - (i % 3) * 7 * k; cx.fillStyle = f.cor; cx.globalAlpha = Math.max(0, q * .95); cx.beginPath(); cx.arc(x, y, 2.6 * k, 0, 6.3); cx.fill(); }
      } else if (f.k === 'onda') {
        const R = f.raio * hexPx() * (f.choque ? 1.25 : 1.15), rr = R * (.25 + .75 * Math.min(1, p * 1.6));
        cx.translate(f.x, f.y); cx.scale(1, .58);
        if (f.faixas && f.faixas.length) {   // uma cor por nível de sucesso: do anel de fora para o de dentro
          const ex = Math.min(1, p * 1.6), mx = f.faixas[f.faixas.length - 1].r;
          for (let i = f.faixas.length - 1; i >= 0; i--) { const fa = f.faixas[i], r2 = fa.r / mx * rr, r1 = i ? f.faixas[i - 1].r / mx * rr : 0; cx.globalAlpha = .55 * q; cx.fillStyle = fa.cor; cx.beginPath(); cx.arc(0, 0, r2, 0, 6.3); if (r1 > 0) { cx.moveTo(r1, 0); cx.arc(0, 0, r1, 0, 6.3, true); } cx.fill('evenodd'); cx.strokeStyle = fa.cor; cx.lineWidth = 4 * k; cx.globalAlpha = q; cx.beginPath(); cx.arc(0, 0, r2, 0, 6.3); cx.stroke(); }
          cx.setTransform(1, 0, 0, 1, 0, 0); cx.restore(); continue;
        }
        const g = cx.createRadialGradient(0, 0, 0, 0, 0, rr); g.addColorStop(0, f.cor); g.addColorStop(1, 'rgba(0,0,0,0)'); cx.globalAlpha = .6 * q; cx.fillStyle = g; cx.beginPath(); cx.arc(0, 0, rr, 0, 6.3); cx.fill();
        cx.strokeStyle = f.cor; cx.lineWidth = 4 * k; cx.globalAlpha = q; cx.beginPath(); cx.arc(0, 0, rr, 0, 6.3); cx.stroke();
        if (f.choque) { cx.beginPath(); cx.arc(0, 0, rr * .6, 0, 6.3); cx.stroke(); }
        cx.setTransform(1, 0, 0, 1, 0, 0);
        if (f.zzz) { cx.font = 'bold ' + 18 * k + 'px Georgia'; cx.fillStyle = '#dfe8ff'; cx.textAlign = 'center'; cx.globalAlpha = q; cx.fillText('z', f.x - 14 * k, f.y - p * 40 * k); cx.fillText('Z', f.x + 12 * k, f.y - 10 * k - p * 52 * k); }
      } else if (f.k === 'coluna') {
        const R = Math.max(.6, f.raio || 1) * hexPx(), h = 120 * k * Math.min(1, p * 3);
        if (f.faixas) for (let i = f.faixas.length - 1; i >= 0; i--) { const fa = f.faixas[i], r2 = fa.r * hexPx() * 1.1; cx.save(); cx.translate(f.x, f.y); cx.scale(1, .58); const r1 = i ? f.faixas[i - 1].r * hexPx() * 1.1 : 0; cx.globalAlpha = .5 * q; cx.fillStyle = fa.cor; cx.beginPath(); cx.arc(0, 0, r2, 0, 6.3); if (r1 > 0) { cx.moveTo(r1, 0); cx.arc(0, 0, r1, 0, 6.3, true); } cx.fill('evenodd'); cx.beginPath(); cx.arc(0, 0, r2, 0, 6.3); cx.strokeStyle = fa.cor; cx.lineWidth = 4 * k; cx.globalAlpha = q; cx.stroke(); cx.restore(); }
        glow(f.x, f.y, R, f.cor, .5 * q);
        const g = cx.createLinearGradient(0, f.y - h, 0, f.y); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.6, f.cor); g.addColorStop(1, f.cor);
        cx.globalAlpha = .75 * q; cx.fillStyle = g; cx.beginPath(); cx.moveTo(f.x - R * .35, f.y); cx.lineTo(f.x - R * .22, f.y - h); cx.lineTo(f.x + R * .22, f.y - h); cx.lineTo(f.x + R * .35, f.y); cx.closePath(); cx.fill();
      } else if (f.k === 'raio') {
        const n = 7; cx.strokeStyle = f.cor; cx.lineCap = 'round';
        for (const [w, a] of [[6 * k, .35], [2.2 * k, 1]]) { cx.lineWidth = w; cx.globalAlpha = a * q; cx.beginPath(); cx.moveTo(f.x0, f.y0); for (let i = 1; i < n; i++) { const tt = i / n, jx = (Math.sin(f.t * .01 + i * 12.9) * 9) * k, jy = (Math.cos(f.t * .013 + i * 7.1) * 9) * k; cx.lineTo(f.x0 + (f.x1 - f.x0) * tt + jx, f.y0 + (f.y1 - f.y0) * tt + jy); } cx.lineTo(f.x1, f.y1); cx.stroke(); }
      } else if (f.k === 'proj') {
        const x = f.x0 + (f.x1 - f.x0) * p, y = f.y0 + (f.y1 - f.y0) * p - Math.sin(p * Math.PI) * 26 * k;
        for (let i = 1; i <= 4; i++) { const pp = Math.max(0, p - i * .04), tx = f.x0 + (f.x1 - f.x0) * pp, ty = f.y0 + (f.y1 - f.y0) * pp - Math.sin(pp * Math.PI) * 26 * k; glow(tx, ty, 9 * k, f.cor, .5 - i * .1); }
        if (f.forma === 'coracao') coracao(x, y, 20 * k, f.cor, 1); else { glow(x, y, 15 * k, f.cor, .9); cx.fillStyle = '#fff'; cx.globalAlpha = .9; cx.beginPath(); cx.arc(x, y, 3.5 * k, 0, 6.3); cx.fill(); }
      }
      cx.restore();
    }
  }

  window.R = { cv, cx, S, raw, cel2px, px2cel, cantos, ajustar, miraCone, ALT_PEDRA, sobreRocha, elevada, pos2, corDe, shade, inicial, escalaU, fxAdd, hexPx, desenhar };
})();
