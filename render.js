/* Desenho do campo de batalha (canvas isométrico em hexágonos): geometria, terreno, miniaturas, realces e efeitos. Não contém regras. */
(function () {
  'use strict';
  const CC = window.CC, K = CC.K, DIRS = CC.DIRS;
  const cv = document.getElementById('tela'), cx = cv.getContext('2d');
  const $ = id => document.getElementById(id);
  const S = 34, KY = 0.58, SQ3 = Math.sqrt(3), VIS = CC.VIS;

  const UI = window.UI = {
    b: null, sel: null, modo: 'mover', magia: null, trava: false, hover: null, vis: {}, pvVis: {}, flut: [], off: { x: 0, y: 0, k: 1 }, rx: {}, flash: {}, anim: {}, face: {}, t0: performance.now()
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
    const vis = UI.b.unidades.filter(u => u.pos && u.vivo && !u.fugiu && !UI.b.escondido(u)), ps = vis.map(u => raw(u.pos.q, u.pos.r)), cab = vis.map(u => raw(u.pos.q, u.pos.r).y - S * ({ Grande: 4.2, Enorme: 6.4, Colossal: 9 }[u.tamanho] || 3)); if (!ps.length) return;
    const x0 = Math.min(...ps.map(p => p.x)) - S * 3.5, x1 = Math.max(...ps.map(p => p.x)) + S * 3.5, y0 = Math.min(...cab), y1 = Math.max(...ps.map(p => p.y)) + S * 2;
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
  let cena = null, chaoPronto = null;
  // O nome da batalha escolhe a pintura quando o lugar é fechado ou diferente do resto da região. Não muda as regras do terreno.
  const LUGAR = [[/porta|p[aá]tio/i, null], [/cripta|altar|por[aã]o dos|corredor|c[aâ]mara das|rei sem coroa|guarda jurada|as sombras/i, 'cripta'], [/cemit[eé]rio|anel de pedras/i, 'cemiterio'], [/capela|sala do|vest[ií]bulo|guardi[aã]o|posto na ru[ií]na|debaixo do sino|^.*: o templo/i, 'ruina'], [/minas|covil do drag[aã]o$|galeria|terra oca|formigueiro|foles|bigorna/i, 'caverna'], [/estrada|clareira/i, 'campo']];
  function pinturaDe(bioma, b, nome) {
    if (b.mapa.pintura) return b.mapa.pintura;   // combate na rua ou na praça de um povoado
    const h = (LUGAR.find(x => x[0].test(nome)) || [])[1];
    if (h && bioma !== 'mar' && bioma !== 'vulcao' && !(h === 'campo' && bioma !== 'ruina' && bioma !== 'campo')) return h;
    if (bioma === 'ruina' && !b.mapa.bioma && b.mapa.luz !== 'escuro') return 'campo';
    return bioma === 'ruina' && (b.mapa.luz === 'escuro') ? 'cripta' : bioma;
  }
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
    chaoPronto = null;
    return cena = { mapa: b.mapa, n, bioma, pintura: pinturaDe(bioma, b, (UI.aventura && UI.aventura.nome) || b.nome || ''), pal: BIOMAS[bioma], enfeites, tochas };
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
  function ondinha(c) { const p = cel2px(c.q, c.r), k = UI.off.k, tm = performance.now() / 900 + semente(c.q, c.r, 9) * 6.3, R = S * k; cx.strokeStyle = 'rgba(205,238,250,' + (.06 + .14 * (1 + Math.sin(tm)) / 2) + ')'; cx.lineWidth = 1.2; cx.beginPath(); cx.ellipse(p.x + Math.sin(tm * .7) * R * .2, p.y + Math.cos(tm * .5) * R * .1, R * (.16 + .14 * (tm % 6.3) / 6.3), R * .06, 0, 0, 6.3); cx.stroke(); }
  function pedra(q, r, realce) {
    const c = cel2px(q, r), k = UI.off.k, R = S * k, P = cena.pal, rnd = gerador((q * 92821) ^ (r * 68917));
    const G = VIS.A.pedra, im = G && VIS.img('arte/cenas/ped_' + cena.pintura + '.webp');
    if (im && im.pronta) {
      const v = Math.floor(semente(q, r, 5) * 3), e = R / G.px * 1.01;
      cx.drawImage(im, v * G.w, 0, G.w, G.h, c.x - G.ax * e, c.y - G.ay * e, G.w * e, G.h * e);
      if (realce) marca({ x: c.x, y: c.y - ALT_PEDRA * k }, R, realce, k);
      return;
    }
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
  /* ---------- chão pintado: quadro do bioma, água, lama, convés e a grade, montados uma vez por mapa ---------- */
  const QUADRO = { x0: -210, y0: -860, w: 2000, h: 1420, e: 1.3 };
  const TELAS = {};
  function lona(n, w, h) { const c = TELAS[n] || (TELAS[n] = document.createElement('canvas')); c.width = w; c.height = h; return c.getContext('2d'); }
  function hexNoChao(g, q, r, raio) {
    const c = raw(q, r), e = QUADRO.e, p = cantos({ x: 0, y: 0 }, raio);
    p.forEach((v, i) => { const x = (c.x - QUADRO.x0 + v.x) * e, y = (c.y - QUADRO.y0 + v.y) * e; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath();
  }
  function chaoPintado(b) {
    const im = VIS.img('arte/cenas/bat_' + cena.pintura + '.webp'); if (!im.pronta) return null;
    const assinatura = [...b.mapa.cel.values()].reduce((s, c) => (s * 31 + c.t.length * 7 + c.t.charCodeAt(0)) | 0, 7);
    if (chaoPronto && chaoPronto.assinatura === assinatura) return chaoPronto;
    const W = im.width, H = im.height, g = lona('chao', W, H); QUADRO.e = W / QUADRO.w;
    const claro = { floresta: 1.32, campo: 1.18, ruina: 1.08, cripta: 1.1, pantano: 1.5, neve: .84, cemiterio: 1.55 }[cena.pintura]; if (claro) g.filter = 'brightness(' + claro + ')'; g.drawImage(im, 0, 0); g.filter = 'none';
    const cels = [...b.mapa.cel.values()], rnd = gerador(assinatura);
    const mancha = (lista, pintar, borda, raio, som) => {   // região de contorno macio, com a textura dada
      if (!lista.length) return;
      const m = lona('mascara', W, H); m.filter = 'blur(' + borda + 'px)'; m.fillStyle = '#000'; m.beginPath(); lista.forEach(c => hexNoChao(m, c.q, c.r, S * raio)); m.fill(); m.filter = 'none';
      g.save(); g.globalAlpha = som; g.filter = 'blur(5px)'; g.drawImage(TELAS.mascara, 0, 3); g.restore();
      const t = lona('textura', W, H); pintar(t); t.globalCompositeOperation = 'destination-in'; t.drawImage(TELAS.mascara, 0, 0); t.globalCompositeOperation = 'source-over';
      g.drawImage(TELAS.textura, 0, 0);
    };
    const caixaDe = l => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const c of l) { const p = raw(c.q, c.r), x = (p.x - QUADRO.x0) * QUADRO.e, y = (p.y - QUADRO.y0) * QUADRO.e; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return [x0 - 70, y0 - 60, x1 - x0 + 140, y1 - y0 + 120]; };
    const agua = cels.filter(c => c.t === 'agua'), lama = cels.filter(c => c.t === 'lama');
    const COR = { pantano: ['#33482f', '#1a2a20', '180,200,120'], neve: ['#6f9cba', '#3d6486', '235,248,255'], vulcao: ['#4a2a20', '#1c0f0c', '255,150,70'], cripta: ['#1c2c48', '#0c1428', '140,170,230'], caverna: ['#1e3450', '#0d182c', '140,180,235'] }[cena.pintura] || ['#235a70', '#103244', '190,230,240'];
    mancha(lama, t => {
      const [x, y, w, h] = caixaDe(lama); t.fillStyle = { praia: '#8f6c40', deserto: '#96683a', estepe: '#5e4526', neve: '#5f5248', vulcao: '#33241e' }[cena.pintura] || '#4a3722'; t.fillRect(x, y, w, h);
      for (let i = 0; i < w * h / 420; i++) { const px = x + rnd() * w, py = y + rnd() * h, R = 4 + rnd() * 16; t.fillStyle = rnd() < .5 ? 'rgba(24,14,6,.34)' : 'rgba(150,112,68,.16)'; t.beginPath(); t.ellipse(px, py, R, R * .42, 0, 0, 6.3); t.fill(); }
      for (let i = 0; i < w * h / 2600; i++) { const px = x + rnd() * w, py = y + rnd() * h, R = 6 + rnd() * 12; t.strokeStyle = 'rgba(215,180,130,.38)'; t.lineWidth = 1.5; t.beginPath(); t.ellipse(px, py, R, R * .4, 0, 3.4, 5.4); t.stroke(); }
    }, 7, 1.0, /praia|deserto|neve/.test(cena.pintura) ? .3 : .5);
    mancha(agua, t => {
      const [x, y, w, h] = caixaDe(agua), gr = t.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, COR[0]); gr.addColorStop(1, COR[1]); t.fillStyle = gr; t.fillRect(x, y, w, h);
      for (let i = 0; i < w * h / 900; i++) { const px = x + rnd() * w, py = y + rnd() * h, L = 6 + rnd() * 22; t.strokeStyle = 'rgba(' + COR[2] + ',' + (.08 + rnd() * .25) + ')'; t.lineWidth = 1 + rnd() * 1.6; t.beginPath(); t.moveTo(px - L, py); t.quadraticCurveTo(px, py - 4 - rnd() * 4, px + L, py); t.stroke(); }
      for (let i = 0; i < w * h / 1500; i++) { const px = x + rnd() * w, py = y + rnd() * h, L = 8 + rnd() * 20; t.fillStyle = 'rgba(0,6,16,.16)'; t.beginPath(); t.ellipse(px, py, L, L * .3, 0, 0, 6.3); t.fill(); }
    }, 5, 1.0, .8);
    if (cena.bioma === 'mar') {   // convés: tábuas no sentido do casco
      const conves = cels.filter(c => c.t !== 'mar');
      if (conves.length) {
        g.save(); g.fillStyle = '#1c0f07'; for (const dy of [26, 20, 14, 8]) { g.beginPath(); conves.forEach(c => { g.save(); g.translate(0, dy); hexNoChao(g, c.q, c.r, S * 1.05); g.restore(); }); g.fillStyle = dy > 20 ? '#0b0603' : dy > 12 ? '#2c190c' : '#4a2c14'; g.fill(); } g.restore();
        mancha(conves, t => {
          const e = QUADRO.e; t.save(); t.setTransform(R2 * e, -R2 * KY * e, R2 * e, R2 * KY * e, -QUADRO.x0 * e, -QUADRO.y0 * e);
          for (let y = -60; y < 1100; y += 9.5) { const v = 105 + rnd() * 34; t.fillStyle = 'rgb(' + v + ',' + v * .66 + ',' + v * .38 + ')'; t.fillRect(-80, y, 1400, 9.5); t.fillStyle = 'rgba(20,10,4,.85)'; t.fillRect(-80, y, 1400, 1.3); for (let x = -80 + rnd() * 150; x < 1320; x += 120 + rnd() * 120) { t.fillRect(x, y, 1.6, 9.5); t.fillRect(x + 5, y + 4, 1.4, 1.4); } for (let i = 0; i < 22; i++) { t.fillStyle = 'rgba(30,14,4,.22)'; t.fillRect(-80 + rnd() * 1400, y + 2 + rnd() * 6, 16 + rnd() * 50, .9); } }
          t.restore();
        }, 1, 1.04, .7);
      }
    }
    // grade discreta
    g.lineJoin = 'round';
    g.beginPath(); cels.forEach(c => { if (c.t !== 'mar') hexNoChao(g, c.q, c.r, S * .965); }); g.strokeStyle = 'rgba(255,236,205,.21)'; g.lineWidth = 1.1; g.stroke();
    g.beginPath(); cels.forEach(c => { if (c.t !== 'mar') hexNoChao(g, c.q, c.r, S); }); g.strokeStyle = 'rgba(6,4,10,.50)'; g.lineWidth = 1.5; g.stroke();
    // o que fica fora da área de combate recua para a sombra
    const f = lona('mascara', W, H); f.fillStyle = cena.pintura === 'neve' || cena.pintura === 'praia' || cena.pintura === 'deserto' ? 'rgba(10,8,14,.22)' : 'rgba(5,4,10,.26)'; f.fillRect(0, 0, W, H); f.globalCompositeOperation = 'destination-out'; f.filter = 'blur(26px)'; f.fillStyle = '#000'; f.beginPath(); cels.forEach(c => hexNoChao(f, c.q, c.r, S * 1.9)); f.fill(); f.filter = 'none'; f.globalCompositeOperation = 'source-over';
    g.drawImage(TELAS.mascara, 0, 0);
    return chaoPronto = { assinatura, el: TELAS.chao };
  }
  UI.chaoPronto = () => !!chaoPronto;
  // O navegador pode descartar canvas guardados (falha da placa de vídeo, aba em segundo plano): na volta, tudo é montado de novo.
  UI.refazerImagens = () => { chaoPronto = null; for (const k in TELAS) if (k.startsWith('halo')) delete TELAS[k]; VIS.limpar(); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) UI.refazerImagens(); }); addEventListener('focus', () => UI.refazerImagens()); cv.addEventListener('contextrestored', () => { ajustar(); UI.refazerImagens(); });
  // Escuridão: os hexágonos não vistos recebem uma sombra de borda macia
  function escuro(b, cels) {
    const w = Math.ceil(innerWidth / 5), h = Math.ceil(innerHeight / 5), g = lona('escuro', w, h); g.setTransform(.2, 0, 0, .2, 0, 0); g.fillStyle = 'rgb(4,4,16)'; g.beginPath();
    let n = 0; for (const c of cels) if (!b.celVista(c)) { n++; cantos(cel2px(c.q, c.r), S * UI.off.k * 1.06).forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.closePath(); }
    if (!n) return; g.fill(); cx.save(); cx.globalAlpha = .74; cx.imageSmoothingQuality = 'high'; cx.filter = 'blur(' + Math.round(9 * UI.off.k) + 'px)'; cx.drawImage(TELAS.escuro, 0, 0, w * 5, h * 5); cx.restore();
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
  /* ---------- criaturas ---------- */
  const PPM = 45;   // pixels por metro, com zoom 1
  function rumo(u, dx, dy) { if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return; const f = UI.face[u.id] || (UI.face[u.id] = { dir: 1 }); if (Math.abs(dx) >= 1) f.dir = dx < 0 ? -1 : 1; f.costas = dy < -2 && Math.abs(dy) > Math.abs(dx) * .18; }
  UI.rumo = rumo;
  UI.olhar = (u, p) => { const a = pos2(u); rumo(u, p.x - a.x, p.y - a.y); };
  function faceDe(u) {
    if (UI.face[u.id]) return UI.face[u.id];
    const eu = UI.b.centro(u), a = raw(eu.q, eu.r); let m = null, md = 1e9;
    for (const x of UI.b.unidades) if (x.lado !== u.lado && x.pos) { const c = UI.b.centro(x), p = raw(c.q, c.r), d = Math.hypot(p.x - a.x, p.y - a.y); if (d < md) { md = d; m = p; } }
    if (m) rumo(u, m.x - a.x, m.y - a.y);
    return UI.face[u.id] || (UI.face[u.id] = { dir: u.lado === 'a' ? 1 : -1 });
  }
  UI.animar = (id, an, dur, laco) => { UI.anim[id] = { an, t: performance.now(), dur, laco }; };
  const QTD = { p: 4, a: 6, g: 4, c: 3, f: 1, m: 1 };
  function brilho(cor) {   // halo pronto, reaproveitado nos efeitos
    const k = 'halo' + cor; if (TELAS[k]) return TELAS[k];
    const g = lona(k, 128, 128), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, cor); r.addColorStop(.35, corAlfa(cor, .45)); r.addColorStop(1, corAlfa(cor, 0)); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return TELAS[k];
  }
  function corAlfa(c, a) { if (c[0] === '#') { const v = parseInt(c.length === 4 ? c.slice(1).replace(/./g, '$&$&') : c.slice(1, 7), 16); return 'rgba(' + (v >> 16) + ',' + ((v >> 8) & 255) + ',' + (v & 255) + ',' + a + ')'; } const m = /rgba?\(([^)]+)\)/.exec(c); return m ? 'rgba(' + m[1].split(',').slice(0, 3).join(',') + ',' + a + ')' : c; }
  function halo(x, y, r, cor, a) { cx.save(); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = Math.max(0, Math.min(1, a)); cx.drawImage(brilho(cor), x - r, y - r, r * 2, r * 2); cx.restore(); }
  // Onde ficam os pés: no centro, e um pouco à frente dele nas criaturas Enormes e Colossais, para que o corpo assente nos hexágonos que ocupa.
  function base(u) { const p = pos2(u), n = UI.b.cels(u).length; return { x: p.x, y: p.y + (n > 12 ? 1.15 : n > 3 ? .55 : 0) * S * KY * UI.off.k }; }
  function unidade(u) {
    const k = UI.off.k, c = base(u), e = escalaU(u), agora = performance.now(), t = (agora - UI.t0) / 1000;
    if (UI.vis[u.id] === 0) return;
    const f = UI.flash[u.id], morto = !u.vivo && !(UI.pvVis[u.id] > 0), caida = u.inconsciente && !(UI.pvVis[u.id] > 0), aliado = u.lado === 'a', luz = aliado ? '80,150,255' : '255,70,48';
    const [mod, filtro] = VIS.modeloDe(u), face = faceDe(u);
    // hexágonos ocupados, na cor do lado
    if (!morto && !UI.rx[u.id]) for (const cc of UI.b.cels(u)) {
      const p = cel2px(cc.q, cc.r); if (elevada(u)) p.y -= ALT_PEDRA * k;
      const sel = UI.sel === u.id, pulso = sel ? .5 + .5 * Math.sin(t * 4.5) : 0;
      hexPath(p, S * k * .93); cx.fillStyle = sel ? 'rgba(255,205,90,' + (.16 + .10 * pulso) + ')' : 'rgba(' + luz + ',.15)'; cx.fill();
      cx.strokeStyle = sel ? '#ffd56b' : 'rgb(' + luz + ')'; cx.globalAlpha = .28; cx.lineWidth = 6 * Math.max(.7, k); cx.stroke(); cx.globalAlpha = sel ? 1 : .85; cx.lineWidth = sel ? 2.4 : 1.7; cx.stroke(); cx.globalAlpha = 1;
    }
    const an = UI.anim[u.id]; let quadroN = 'p', fr = Math.floor((t + u.id.length * .37 + (u.id.charCodeAt(u.id.length - 1) % 7) * .2) / .27) % 4;
    if (an) { const p = (agora - an.t) / an.dur; if (p >= 1 && !an.laco) delete UI.anim[u.id]; else { quadroN = an.an; const n = (VIS.A.spr[mod] && VIS.A.spr[mod][an.an] || []).length || QTD[an.an] || 1; fr = an.laco ? Math.floor(p * n) % n : Math.min(n - 1, Math.floor(p * n)); } }
    if (morto || caida) { quadroN = 'm'; fr = 0; } else if (u.cond.caido && !an) { quadroN = 'f'; fr = 0; }
    if (u.cond.petrificado) { quadroN = 'p'; fr = 0; }
    const tapete = u.cond.tapete && !morto && !u.alto, voa = u.alto ? (34 + 3 * Math.sin(t * 2.2)) * k : tapete ? (13 + 1.5 * Math.sin(t * 2.2)) * k : 0, bate = f ? Math.sin(agora / 16) * 2.2 * k : 0;
    cx.save(); if (morto) cx.globalAlpha = .82; else if (u.cond.oculto) cx.globalAlpha = .5;
    const bw = (morto || caida ? 26 : 19) * Math.min(3.2, .55 + e * .55) * k;
    cx.fillStyle = 'rgba(0,0,0,' + (voa ? .32 : .5) + ')'; cx.beginPath(); cx.ellipse(c.x + 2 * k, c.y + 3 * k, bw, bw * .46, 0, 0, 6.3); cx.fill();
    if (morto) { cx.fillStyle = 'rgba(70,6,6,.5)'; cx.beginPath(); cx.ellipse(c.x + 6 * k, c.y + 5 * k, bw * .95, bw * .4, 0, 0, 6.3); cx.fill(); }
    if (tapete) {   // Tapete Flutuante, sob os pés
      const y = c.y + 3 * k - voa, w = 27 * k, h = 9 * k, o = q => Math.sin(t * 3 + q) * 1.6 * k, faixa = (f, cor) => { cx.fillStyle = cor; cx.beginPath(); cx.moveTo(c.x - w * f, y - h * f + o(0)); cx.lineTo(c.x + w * f * .72, y - h * f + o(1)); cx.lineTo(c.x + w * f, y + h * f + o(2)); cx.lineTo(c.x - w * f * .72, y + h * f + o(3)); cx.closePath(); cx.fill(); };
      faixa(1, '#d8b04a'); faixa(.9, '#7a1d22'); faixa(.62, '#d8b04a'); faixa(.54, '#24466e');
    }
    if (u.cond.bencaoBraco || u.cond.furia) halo(c.x, c.y - 28 * k, 52 * k, u.cond.furia ? '#ff4a2a' : '#ffd86b', .32 + .1 * Math.sin(t * 6));
    if (u.luz) halo(c.x, c.y - 20 * k, 190 * k, '#ff9a3c', .30 + .03 * Math.sin(t * 9 + u.id.length));
    const pose = { an: quadroN, f: fr, dir: face.dir, costas: face.costas && !morto && !caida, clarao: f, pedra: u.cond.petrificado };
    let alt = mod ? VIS.quadro(cx, mod, filtro, u.tamanho, c.x + bate, c.y + 3 * k - voa, PPM * k, pose) : -1;
    if (mod && alt > 0) desenhados.push({ u, mod, filtro, pose, x: c.x + bate, y: c.y + 3 * k - voa, morto, cx: VIS.caixa(mod, u.tamanho, c.x + bate, c.y + 3 * k - voa, PPM * k, pose) });
    if (alt === -1) { // sem imagem: medalhão com o ícone
      const rad = tamanhoRad(e) * k, my = c.y - rad - 6 * k - voa, cor = corDe(u); disco(c.x, my, rad + 2 * k, '#000', '#000'); disco(c.x, my, rad, aliado ? '#ffe39a' : '#e8a090', aliado ? '#8a6420' : '#5a130c'); disco(c.x, my, rad * .84, shade(cor, 45), shade(cor, -55)); CC.desIcone(cx, CC.iconeDe(u), c.x, my, rad * 1.34, f ? '#fff' : '#f6ead0', 'rgba(0,0,0,.75)'); alt = rad * 2 + 8 * k;
    }
    if (u.cond.emChamas && !morto) for (let i = 0; i < 5; i++) { const pp = (t * 1.6 + i * .21) % 1; halo(c.x + Math.sin(i * 2.4 + t * 3) * 11 * k, c.y - pp * 52 * k, (15 - 9 * pp) * k, i % 2 ? '#ff7a1a' : '#ffc040', .8 * (1 - pp)); }
    if (u.cond.envenenado && !morto) for (let i = 0; i < 3; i++) { const pp = (t * .7 + i * .33) % 1; halo(c.x + Math.sin(i * 2.1) * 10 * k, c.y - 14 * k - pp * 40 * k, 6 * k, '#6aff4a', .6 * (1 - pp)); }
    cx.restore();
    UI.alt = UI.alt || {}; if (alt > 0 && !morto && !caida) UI.alt[u.id] = alt / k + (u.alto ? 34 : 0);
    if (!morto) placa(u, c, k, e, t, caida, aliado);
  }
  // barra de PV, número e condições sobre a cabeça
  function placa(u, c, k, e, t, caida, aliado) {
    const topo = c.y - (caida ? 26 * k : (UI.alt[u.id] || 70) * k) - 9 * Math.max(.8, k);
    const largura = Math.max(34, 38 * k * Math.min(Math.max(e, .8), 1.8)), pv = UI.pvVis[u.id] !== undefined ? UI.pvVis[u.id] : u.pv, hb = Math.max(4, 4.5 * k);
    cx.fillStyle = '#0a0605'; cx.fillRect(c.x - largura / 2 - 2, topo - 2, largura + 4, hb + 4); cx.strokeStyle = '#b8924a'; cx.lineWidth = 1; cx.strokeRect(c.x - largura / 2 - 1.5, topo - 1.5, largura + 3, hb + 3);
    const gv = cx.createLinearGradient(0, topo, 0, topo + hb); gv.addColorStop(0, aliado ? '#8cc6ff' : '#ff7a5e'); gv.addColorStop(1, aliado ? '#2560c8' : '#a01c10'); cx.fillStyle = gv; cx.fillRect(c.x - largura / 2, topo, largura * Math.max(0, pv) / u.pvMax, hb);
    const num = !u.pj && /(\d+)\s*$/.exec(u.nome);
    if (num) { cx.font = 'bold ' + Math.round(Math.max(11, 11 * k)) + 'px "EB Garamond", Georgia'; cx.textAlign = 'left'; cx.textBaseline = 'middle'; cx.lineWidth = 3; cx.strokeStyle = '#000'; cx.strokeText(num[1], c.x + largura / 2 + 5, topo + hb / 2 + .5); cx.fillStyle = '#f6ead0'; cx.fillText(num[1], c.x + largura / 2 + 5, topo + hb / 2 + .5); }
    const cs = CONDS.filter(x => u.cond && u.cond[x[0]]).map(x => [x[1], x[2]]);
    if (caida) cs.unshift(['ui_sono', '#2a2a5a']);
    if (cs.length) { const r = Math.max(7.5, 7.5 * k), passo = r * 2 + 2, x0 = c.x - (cs.length - 1) * passo / 2; cs.forEach(([ic, fc], i) => { const x = x0 + i * passo, yy = topo - r - 4; disco(x, yy, r, fc, '#120a06'); cx.strokeStyle = '#d8b868'; cx.lineWidth = 1; cx.stroke(); CC.desIcone(cx, ic, x, yy, r * 1.45, '#fff'); }); }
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
      if (mg.alvo === 'ponto') { for (const c of b.mapa.cel.values()) if (b.distPonto(u, c) <= mg.alc && b.miraAltura(u, UI.magia, c)) add(c.q, c.r, 'rgba(190,120,255,.14)', 'rgba(190,140,255,.3)'); }
      else if (mg.alvo === 'corpo') { for (const x of b.unidades) if (!b.impedeErguer(u, x) && b.dist(u, x) <= mg.alc) for (const c of b.cels(x)) add(c.q, c.r, 'rgba(170,120,230,.35)', 'rgba(205,160,255,.95)'); }
      else for (const x of b.unidades.filter(x => b.naMesa(x) && (mg.qualquer || ((mg.alvo === 'inimigo') ? x.lado !== u.lado : x.lado === u.lado)) && (x.lado === u.lado || b.visivelAoGrupo(x)))) {
        if (b.dist(u, x) <= mg.alc && (b.veAlvo(u, x) || mg.alc <= 1)) for (const c of b.cels(x)) add(c.q, c.r, mg.alvo === 'inimigo' ? 'rgba(255,60,40,.35)' : 'rgba(80,220,120,.35)', mg.alvo === 'inimigo' ? 'rgba(255,120,90,.95)' : 'rgba(120,255,160,.95)');
      }
      if (UI.magia === 'arremessar' && UI.hover && b.distPonto(u, UI.hover) <= 6) for (const c of b.areaFrasco(u, UI.hover)) add(c.q, c.r, 'rgba(255,190,80,.40)', 'rgba(255,220,120,.95)');
      else if (mg.alvo === 'ponto' && UI.hover && b.miraAltura(u, UI.magia, UI.hover)) {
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


  /* ---------- quem está encoberto ----------
     Quem fica atrás de uma rocha ou de uma criatura muito maior é redesenhado por cima dela, translúcido, com o anel e a barra de PV.
     UI.encob guarda essas figuras: o ponteiro sobre uma delas vale pelo hexágono dela (celDe). */
  const desenhados = [], ATRAS_DE_ROCHA = [[0, 1], [-1, 1], [-1, 0], [-1, 2], [-2, 1]];
  const area = c => (c.x1 - c.x0) * (c.y1 - c.y0);
  const corpo = c => { const w = c.x1 - c.x0, h = c.y1 - c.y0; return { x0: c.x0 + w * .14, x1: c.x1 - w * .14, y0: c.y0 + h * .10, y1: c.y1 }; };   // a caixa sem as sobras das pontas
  const cobre = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0)) / area(b);
  function encobertos(itens, R) {
    const k = UI.off.k, L = []; UI.encob = L;
    // hexágonos realçados que uma criatura enorme esconde
    const vultos = desenhados.filter(v => !v.morto && UI.b.cels(v.u).length > 3).map(v => corpo(v.cx));
    if (vultos.length) for (const [ch, v] of R) { const [q, r] = ch.split(',').map(Number), p = cel2px(q, r); if (!v.s || !vultos.some(c => p.x > c.x0 && p.x < c.x1 && p.y > c.y0 && p.y < c.y1)) continue; p.y -= subida({ q, r }); hexPath(p, S * k * .9); cx.save(); cx.globalAlpha = .55; cx.strokeStyle = v.s; cx.lineWidth = 1.6; cx.stroke(); cx.restore(); }
    desenhados.forEach((d, i) => {
      const u = d.u; if (d.morto || !u.vivo || !u.pos) return;
      const b = corpo(d.cx), por = desenhados.slice(i + 1).filter(v => area(v.cx) > area(d.cx) * 1.6 && cobre(corpo(v.cx), b) > .3).map(v => v.u.id);
      const rocha = !UI.rx[u.id] && !elevada(u) && ATRAS_DE_ROCHA.some(([q, r]) => sobreRocha({ q: u.pos.q + q, r: u.pos.r + r }));
      if (por.length || rocha) L.push({ d, id: u.id, por, rocha, c: b });
    });
    const t = (performance.now() - UI.t0) / 1000, h = UI.ponteiro && !UI.trava ? encobertoEm(UI.ponteiro.x, UI.ponteiro.y) : null;
    for (const f of L) {
      const { d } = f, u = d.u, foco = h && h.id === f.id || UI.sel === f.id, aliado = u.lado === 'a';
      cx.save();
      if (f.por.length && !UI.rx[u.id]) for (const cc of UI.b.cels(u)) { const p = cel2px(cc.q, cc.r); if (elevada(u)) p.y -= ALT_PEDRA * k; hexPath(p, S * k * .93); cx.globalAlpha = foco ? .95 : .6; cx.strokeStyle = UI.sel === u.id ? '#ffd56b' : aliado ? 'rgb(80,150,255)' : 'rgb(255,70,48)'; cx.lineWidth = foco ? 2.6 : 1.8; cx.stroke(); }
      cx.globalAlpha = (foco ? .78 : .52) * (u.cond.oculto ? .6 : 1); VIS.quadro(cx, d.mod, d.filtro, u.tamanho, d.x, d.y, PPM * k, d.pose);
      cx.restore();
      if (f.por.length) placa(u, base(u), k, escalaU(u), t, u.inconsciente && !(UI.pvVis[u.id] > 0), aliado);
    }
  }
  // A figura translúcida sob o ponteiro. Cede a vez a outra criatura que ocupe o hexágono apontado; sobre a rocha, só fora do movimento, em que o clique é subir.
  function encobertoEm(x, y) {
    if (!UI.b || !UI.encob) return null;
    const p = px2cel(x, y), o = UI.b.quemOcupa(p.q, p.r);
    const alvo = /^(atacar|conc|manobra|invest)$/.test(UI.modo), sel = UI.sel && UI.b.u(UI.sel), L = UI.encob.filter(f => x > f.c.x0 && x < f.c.x1 && y > f.c.y0 && y < f.c.y1 && (o ? f.por.includes(o.id) : f.por.length || f.rocha && sobreRocha(p) && UI.modo !== 'mover')).reverse();
    return alvo && sel && L.find(f => UI.b.u(f.id).lado !== sel.lado) || L[0] || null;   // escolhendo um alvo, os inimigos vêm primeiro
  }
  function celDe(x, y) { const f = encobertoEm(x, y), u = f && UI.b.u(f.id); return u && u.pos ? { q: u.pos.q, r: u.pos.r } : px2cel(x, y); }
  function desenhar() {
    const b = UI.b; if (!b || UI.telaAtual() !== 'batalha') { requestAnimationFrame(desenhar); return; }   // fora do combate, o campo não é desenhado
    cx.clearRect(0, 0, innerWidth, innerHeight);
    fundo(b);
    const pintado = chaoPintado(b), tr = UI.tremor && performance.now() - UI.tremor.t < UI.tremor.dur ? UI.tremor : null;
    cx.save(); if (tr) { const p = 1 - (performance.now() - tr.t) / tr.dur; cx.translate(Math.sin(performance.now() / 14) * tr.f * p, Math.cos(performance.now() / 11) * tr.f * p); }
    if (pintado) { const o = UI.off; cx.imageSmoothingQuality = 'high'; cx.drawImage(pintado.el, o.x + QUADRO.x0 * o.k, o.y + QUADRO.y0 * o.k, QUADRO.w * o.k, QUADRO.h * o.k); } else conferirLadrilhos();
    const R = realces();
    const am = ameacaDe(); if (am) for (const k of am) { const v = R.get(k); R.set(k, v ? { f: v.f, s: 'rgba(255,70,50,1)' } : { f: 'rgba(220,40,30,.20)', s: 'rgba(255,90,70,.75)' }); }
    const cels = [...b.mapa.cel.values()].sort((a, c) => a.r - c.r || a.q - c.q);
    if (pintado) { for (const c of cels) { const v = R.get(K(c.q, c.r)); if (v && !(c.t === 'pedra' && !c.barreira)) marca(cel2px(c.q, c.r), S * UI.off.k, v, UI.off.k); if (c.t === 'agua' || c.t === 'mar') ondinha(c); } }
    else for (const c of cels) tile(c.q, c.r, c.t === 'pedra' ? 'chao' : c.t, R.get(K(c.q, c.r)));
    for (const a of (b.armadilhas || [])) {   // só aparecem as armadilhas encontradas ou já acionadas
      if (!a.achada) continue;
      const morta = a.desarmada || a.disparada, k = UI.off.k;
      for (const h of a.hexes) { const p = cel2px(h.q, h.r); p.y -= subida(h); hexPath(p, S * k * .82); cx.fillStyle = morta ? 'rgba(120,120,120,.16)' : 'rgba(255,60,30,.20)'; cx.fill(); cx.setLineDash([5 * k, 4 * k]); cx.strokeStyle = morta ? 'rgba(170,170,170,.7)' : '#ff6a3a'; cx.lineWidth = 2; cx.stroke(); cx.setLineDash([]); }
      const h0 = a.hexes[Math.floor(a.hexes.length / 2)], p = cel2px(h0.q, h0.r); p.y -= subida(h0);
      cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = morta ? '#bbb' : '#ffd23a'; cx.font = Math.round(16 * k) + 'px sans-serif'; cx.fillText(a.desarmada ? '✓' : '⚠', p.x, p.y - 7 * k);
      cx.font = Math.round(10 * k) + 'px sans-serif'; cx.fillStyle = '#f4e4b6'; cx.fillText(CC.ARMADILHAS[a.tipo].nome, p.x, p.y + 8 * k);
    }
    for (const i of (b.chao || [])) { const p = cel2px(i.q, i.r), k = UI.off.k; CC.desIcone(cx, 'i_espada', p.x + 11 * k, p.y + 5 * k - subida(i), 20 * k, '#f4e4b6', '#000'); }
    if (b.mapa.luz === 'escuro') escuro(b, cels);
    // zonas mágicas
    for (const c of cels) {
      for (const [tipo, cor] of [['nevoa', 'rgba(210,215,225,.45)'], ['escuridao', 'rgba(10,0,25,.62)'], ['silencio', 'rgba(90,170,200,.20)'], ['campo', 'rgba(230,200,90,.20)'], ['teia', 'rgba(235,235,235,.28)'], ['piso', 'rgba(60,40,10,.30)']]) if (b.zonas && b.zonasEm(c, tipo).length) { hexPath(cel2px(c.q, c.r), S * UI.off.k * .92); cx.fillStyle = cor; cx.fill(); if (tipo === 'teia') { const p = cel2px(c.q, c.r), R = S * UI.off.k * .7; cx.strokeStyle = '#ffffff66'; cx.lineWidth = 1; cx.beginPath(); for (let a = 0; a < 3; a++) { const an = a * 1.047; cx.moveTo(p.x - Math.cos(an) * R, p.y - Math.sin(an) * R * .6); cx.lineTo(p.x + Math.cos(an) * R, p.y + Math.sin(an) * R * .6); } cx.stroke(); } }
    }
    // hover
    if (UI.hover && b.mapa.cel.has(K(UI.hover.q, UI.hover.r)) && !UI.trava) { const h = cel2px(UI.hover.q, UI.hover.r); h.y -= subida(UI.hover); hexPath(h, S * UI.off.k * .96); cx.strokeStyle = '#ffffffaa'; cx.lineWidth = 1.5; cx.stroke(); }
    // objetos ordenados por profundidade
    const itens = [];
    if (!pintado) for (const e of cena.enfeites) itens.push({ y: cel2px(e.q, e.r).y, f: () => enfeite(e) });
    if (!pintado) for (const h of cena.tochas) itens.push({ y: cel2px(h.q, h.r).y, f: () => tocha(h) });
    for (const c of cels) if (c.t === 'pedra') itens.push({ y: cel2px(c.q, c.r).y, f: () => { if (c.barreira) { cx.save(); cx.globalAlpha = .55; pedra(c.q, c.r); cx.restore(); } else pedra(c.q, c.r, R.get(K(c.q, c.r))); } });
    for (const u of b.unidades) { const visivel = UI.vis[u.id] !== undefined ? UI.vis[u.id] : (b.naMesa(u) || u.pos && !u.vivo && UI.vis[u.id] !== 0); if (!u.pos && !UI.rx[u.id]) continue; if (!(UI.vis[u.id] === 1 || b.naMesa(u) || (!u.vivo && u.pos))) continue; if (u.lado !== 'a' && u.vivo && !b.visivelAoGrupo(u)) continue; itens.push({ y: pos2(u).y + (elevada(u) ? ALT_PEDRA * UI.off.k + .5 : 0), u, f: () => unidade(u) }); }
    itens.sort((a, c) => a.y - c.y); desenhados.length = 0; itens.forEach(i => i.f());
    encobertos(itens, R);
    vinheta();
    if (UI.hover && sobreRocha(UI.hover) && !UI.trava) { const h = cel2px(UI.hover.q, UI.hover.r); h.y -= subida(UI.hover); hexPath(h, S * UI.off.k * .96); cx.strokeStyle = '#ffffffaa'; cx.lineWidth = 1.5; cx.stroke(); }
    // números flutuantes
    const now = performance.now();
    UI.flut = UI.flut.filter(f => now - f.t < 1100);
    for (const f of UI.flut) { const p = (now - f.t) / 1100; cx.globalAlpha = 1 - p * p; cx.font = 'bold ' + (f.crit ? 27 : 21) + 'px Cinzel, Georgia'; cx.textAlign = 'center'; cx.strokeStyle = '#000'; cx.lineWidth = 3; cx.strokeText(f.txt, f.x, f.y - p * 34); cx.fillStyle = f.cor; cx.fillText(f.txt, f.x, f.y - p * 34); cx.globalAlpha = 1; }
    for (const p of UI.proj || []) {
      const t = Math.min(1, (now - p.t) / p.dur); if (t >= 1 || t < 0) continue;
      const arco = (p.reto ? 12 : 34) * UI.off.k, em = q => [p.x0 + (p.x1 - p.x0) * q, p.y0 + (p.y1 - p.y0) * q - Math.sin(q * Math.PI) * arco], [x, y] = em(t), [x2, y2] = em(Math.min(1, t + .04)), a = Math.atan2(y2 - y, x2 - x), k = UI.off.k;
      cx.save(); cx.translate(x, y); cx.rotate(p.gira ? now / 40 : a);
      if (p.tipo === 'pedra') { cx.fillStyle = '#b9b2a4'; cx.strokeStyle = '#000'; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(0, 0, 4 * k, 0, 6.3); cx.fill(); cx.stroke(); }
      else if (p.tipo === 'frasco') { halo(0, 0, 16 * k, '#ff9a3c', .7); cx.fillStyle = '#ffb040'; cx.strokeStyle = '#000'; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(0, 0, 5 * k, 0, 6.3); cx.fill(); cx.stroke(); }
      else { const L = (p.tipo === 'lanca' ? 34 : 24) * k; cx.lineCap = 'round'; cx.strokeStyle = 'rgba(255,245,220,.25)'; cx.lineWidth = 2 * k; cx.beginPath(); cx.moveTo(-L * 2.2, 0); cx.lineTo(-L, 0); cx.stroke(); cx.strokeStyle = '#000'; cx.lineWidth = 4 * k; cx.beginPath(); cx.moveTo(-L, 0); cx.lineTo(0, 0); cx.stroke(); cx.strokeStyle = '#9a6a38'; cx.lineWidth = 2.2 * k; cx.stroke(); cx.fillStyle = '#e8ecf2'; cx.strokeStyle = '#000'; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(6 * k, 0); cx.lineTo(-3 * k, -3.4 * k); cx.lineTo(-3 * k, 3.4 * k); cx.closePath(); cx.fill(); cx.stroke(); if (p.tipo !== 'lanca') { cx.fillStyle = '#d8d0c0'; cx.beginPath(); cx.moveTo(-L, 0); cx.lineTo(-L - 5 * k, -3.4 * k); cx.lineTo(-L + 5 * k, 0); cx.lineTo(-L - 5 * k, 3.4 * k); cx.closePath(); cx.fill(); } }
      cx.restore();
    }
    UI.proj = (UI.proj || []).filter(p => now - p.t < p.dur);
    desenharFx(now);
    cx.restore();
    if (UI.clarao && now - UI.clarao.t < 260) { cx.globalAlpha = .35 * (1 - (now - UI.clarao.t) / 260); cx.fillStyle = UI.clarao.cor; cx.fillRect(0, 0, innerWidth, innerHeight); cx.globalAlpha = 1; }
    requestAnimationFrame(desenhar);
  }

  /* ---------- efeitos visuais (projétil, raio, explosão, aura, onda, coluna) ---------- */
  function hexPx() { const a = cel2px(0, 0), b = cel2px(1, 0), c = cel2px(0, 1); return (Math.hypot(b.x - a.x, b.y - a.y) + Math.hypot(c.x - a.x, c.y - a.y)) / 2; }
  function fxAdd(f) { UI.fxs = UI.fxs || []; f.t = performance.now(); UI.fxs.push(f); return f; }
  function glow(x, y, r, cor, a) { const g = cx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, cor); g.addColorStop(1, 'rgba(0,0,0,0)'); cx.globalAlpha = a; cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r, 0, 6.3); cx.fill(); cx.globalAlpha = 1; }
  function coracao(x, y, tam, cor, a) { cx.globalAlpha = a; cx.font = 'bold ' + tam + 'px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = cor; cx.strokeStyle = '#000'; cx.lineWidth = 2; cx.strokeText('♥', x, y); cx.fillText('♥', x, y); cx.globalAlpha = 1; }
  const faisca = (i, s) => semente(i * 13 + 1, Math.floor(s) % 9973, i);   // número fixo por partícula e efeito
  function circuloRunico(x, y, r, cor, a, giro) {
    cx.save(); cx.translate(x, y); cx.scale(1, KY); cx.rotate(giro); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = a; cx.strokeStyle = cor; cx.lineWidth = 2.4;
    for (const q of [1, .86, .5]) { cx.beginPath(); cx.arc(0, 0, r * q, 0, 6.3); cx.stroke(); }
    cx.lineWidth = 1.6; cx.beginPath(); for (let i = 0; i < 8; i++) { const p = i * 3 * Math.PI / 4; i ? cx.lineTo(Math.cos(p) * r * .86, Math.sin(p) * r * .86) : cx.moveTo(r * .86, 0); } cx.closePath(); cx.stroke();
    for (let i = 0; i < 12; i++) { const p = i * Math.PI / 6; cx.beginPath(); cx.moveTo(Math.cos(p) * r * .88, Math.sin(p) * r * .88); cx.lineTo(Math.cos(p + .1) * r * .98, Math.sin(p + .1) * r * .98); cx.stroke(); }
    cx.restore();
  }
  function relampago(x0, y0, x1, y1, cor, a, s, n, amp) {
    const pts = [[x0, y0]]; for (let i = 1; i < n; i++) { const q = i / n; pts.push([x0 + (x1 - x0) * q + (faisca(i, s) - .5) * amp, y0 + (y1 - y0) * q + (faisca(i + 40, s) - .5) * amp]); } pts.push([x1, y1]);
    cx.lineCap = cx.lineJoin = 'round'; cx.globalCompositeOperation = 'lighter';
    for (const [w, al, c] of [[11, .25, cor], [4.5, .7, cor], [1.7, 1, '#ffffff']]) { cx.lineWidth = w * UI.off.k; cx.globalAlpha = a * al; cx.strokeStyle = c; cx.beginPath(); pts.forEach((p, i) => i ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1])); cx.stroke(); }
    return pts;
  }
  // Efeito desenhado: folha de 8 quadros sobre fundo preto (arte/fx), somada à cena. Sem a folha pronta, vale o desenho feito em código.
  const TOM = {};
  function fxTom(n, cor) {   // folhas em cinza recebem a cor da magia
    const V = CC.VIS; if (!V || !(V.A.fx || {})[n]) return null; const i = V.img('arte/fx/' + n + '.webp'); if (!i.pronta) return null;
    if (V.A.fx[n] !== 'cinza') return i;
    const h = n + cor; if (TOM[h]) return TOM[h];
    const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const g = c.getContext('2d'); g.drawImage(i, 0, 0);
    g.globalCompositeOperation = 'multiply'; g.fillStyle = cor; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .35; g.drawImage(i, 0, 0);
    return TOM[h] = c;
  }
  function fxTipo(f) {
    const c = f.cor || '#ffffff', r = parseInt(c.slice(1, 3), 16), g = parseInt(c.slice(3, 5), 16), b = parseInt(c.slice(5, 7), 16), fogo = r > 220 && g > 60 && g < 190 && b < 90;
    if (f.forma === 'coracao' || f.zzz) return null;
    if (f.k === 'proj') return fogo ? 'fx_bola_de_fogo' : 'fx_projetil';
    if (f.k === 'burst') return fogo ? 'fx_explosao_fogo' : b > 240 && g > 220 && r < 225 ? 'fx_gelo' : r > g * 1.5 && b > g * 1.3 ? 'fx_trevas' : 'fx_impacto';
    if (f.k === 'onda') return fogo ? 'fx_explosao_fogo' : f.faixas && f.faixas.length > 1 ? null : 'fx_onda';
    return { raio: 'fx_raio', golpe: 'fx_golpe', aura: g > r * 1.4 && g > b * 1.2 ? 'fx_cura' : 'fx_aura', coluna: fogo ? 'fx_coluna_chamas' : null }[f.k] || null;
  }
  function fxFolha(f, p, k) {
    const n = f.tp !== undefined ? f.tp : f.tp = fxTipo(f), I = n && fxTom(n, f.cor || '#ffffff'); if (!I) return false;
    const W = (I.naturalWidth || I.width) / 4, i = f.k === 'proj' ? [1, 2, 3, 3, 4, 3, 4, 3][Math.min(7, Math.floor(p * 8))] : Math.min(7, Math.floor(p * 8)), put = (x, y, w, h) => cx.drawImage(I, i % 4 * W, (i >> 2) * W, W, W, x, y, w, h);
    cx.globalCompositeOperation = 'lighter'; cx.imageSmoothingQuality = 'high';
    if (f.k === 'proj') {
      const em = z => [f.x0 + (f.x1 - f.x0) * z, f.y0 + (f.y1 - f.y0) * z - Math.sin(z * Math.PI) * 26 * k], [x, y] = em(p), [u, v] = em(Math.min(1, p + .03)), t = 76 * k;
      cx.translate(x, y); cx.rotate(p < .97 ? Math.atan2(v - y, u - x) : Math.atan2(f.y1 - f.y0, f.x1 - f.x0)); put(-t * .7, -t / 2, t, t);
    } else if (f.k === 'raio') { const L = Math.hypot(f.x1 - f.x0, f.y1 - f.y0), h = Math.min(130 * k, Math.max(60 * k, L * .45)); cx.translate(f.x0, f.y0); cx.rotate(Math.atan2(f.y1 - f.y0, f.x1 - f.x0)); put(0, -h / 2, L, h); }
    else if (f.k === 'golpe') { const t = 92 * k; cx.translate(f.x, f.y); cx.scale(f.dir || 1, 1); if (!f.acertou) cx.globalAlpha = .55; put(-t / 2, -t / 2, t, t); }
    else if (f.k === 'burst') { const t = (f.r || 34) * 3.4 * k; put(f.x - t / 2, f.y - t / 2, t, t); }
    else if (f.k === 'aura') { const t = 128 * k; put(f.x - t / 2, f.y - t * .84, t, t); }
    else if (f.k === 'onda') { const t = Math.max(.8, f.raio || 1) * hexPx() * 2.5; if (n === 'fx_onda') put(f.x - t / 2, f.y - t / 2, t, t); else put(f.x - t / 2, f.y - t * .66, t, t); }
    else if (f.k === 'coluna') { const t = Math.max(1, f.raio || 1) * hexPx() * 2.2, h = Math.max(t, 260 * k); put(f.x - t / 2, f.y - h * .92, t, h); }
    cx.globalCompositeOperation = 'source-over';
    if (f.k === 'coluna') for (const z of f.faixas || []) { const r2 = z.r * hexPx() * 1.1; cx.save(); cx.translate(f.x, f.y); cx.scale(1, KY); cx.globalCompositeOperation = 'lighter'; cx.strokeStyle = z.cor; cx.lineWidth = 4 * k; cx.globalAlpha = 1 - p; cx.beginPath(); cx.arc(0, 0, r2, 0, 6.3); cx.stroke(); cx.restore(); }
    return !(f.k === 'onda' && f.faixas && f.faixas.length > 1);   // os anéis de alcance continuam por cima da explosão
  }
  function desenharFx(now) {
    UI.fxs = (UI.fxs || []).filter(f => now - f.t < f.dur);
    const k = UI.off.k;
    for (const f of UI.fxs) {
      const p = (now - f.t) / f.dur, q = 1 - p; if (p < 0) continue;
      cx.save();
      if (fxFolha(f, p, k)) { cx.restore(); continue; }
      if (f.k === 'burst') {
        const R = (f.r || 34) * k;
        halo(f.x, f.y, R * (1 + 1.1 * p), f.cor, 1.1 * q); halo(f.x, f.y, R * .7, '#ffffff', q * q);
        cx.globalCompositeOperation = 'lighter'; cx.strokeStyle = f.cor; cx.lineWidth = 3.5 * k * q; cx.globalAlpha = q; cx.beginPath(); cx.ellipse(f.x, f.y + 16 * k, R * 1.5 * p, R * 1.5 * p * KY, 0, 0, 6.3); cx.stroke();
        cx.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 18; i++) { const a = faisca(i, f.t) * 6.283, v = .5 + faisca(i + 50, f.t), d = R * (.2 + 1.5 * v * (1 - q * q)), x = f.x + Math.cos(a) * d, y = f.y + Math.sin(a) * d * .8 + 26 * k * p * p; if (f.forma === 'coracao') coracao(x, y, 13 * k, f.cor, q); else halo(x, y, (3 + 5 * v) * k * q + 1, i % 3 ? f.cor : '#ffffff', q); }
      } else if (f.k === 'aura') {
        const s = Math.sin(p * Math.PI);
        circuloRunico(f.x, f.y + 2 * k, 34 * k * (.7 + .3 * Math.min(1, p * 4)), f.cor, s, now / 900);
        halo(f.x, f.y - 24 * k, 58 * k, f.cor, .55 * s);
        for (let i = 0; i < 16; i++) { const a = faisca(i, f.t) * 6.283, v = faisca(i + 30, f.t), pp = (p * 1.4 + v) % 1; halo(f.x + Math.cos(a + p * 3) * 24 * k, f.y + Math.sin(a + p * 3) * 12 * k - pp * 74 * k, (2 + 4 * v) * k, i % 4 ? f.cor : '#ffffff', s * (1 - pp)); }
      } else if (f.k === 'onda') {
        const R = f.raio * hexPx() * (f.choque ? 1.25 : 1.15), ex = Math.min(1, p * 1.7), rr = R * (.2 + .8 * ex), F = f.faixas && f.faixas.length ? f.faixas : [{ r: 1, cor: f.cor }], mx = F[F.length - 1].r;
        for (let i = F.length - 1; i >= 0; i--) { const r2 = F[i].r / mx * rr; cx.save(); cx.translate(f.x, f.y); cx.scale(1, KY); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = .62 * q; cx.drawImage(brilho(F[i].cor), -r2 * 1.25, -r2 * 1.25, r2 * 2.5, r2 * 2.5); cx.strokeStyle = F[i].cor; cx.lineWidth = 5 * k; cx.globalAlpha = q; cx.beginPath(); cx.arc(0, 0, r2, 0, 6.3); cx.stroke(); cx.lineWidth = 1.6 * k; cx.strokeStyle = '#fff'; cx.stroke(); cx.restore(); }
        circuloRunico(f.x, f.y, rr * .8, F[0].cor, .7 * q, now / 700);
        const n = Math.min(70, 16 + Math.round(R / 5)); for (let i = 0; i < n; i++) { const a = faisca(i, f.t) * 6.283, v = faisca(i + 90, f.t), d = rr * Math.sqrt(faisca(i + 200, f.t)), al = (30 + 60 * v) * k * p; halo(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d * KY - al, (4 + 9 * v) * k * q, F[i % F.length].cor, q); }
        if (f.zzz) { cx.font = 'bold ' + 18 * k + 'px Georgia'; cx.fillStyle = '#dfe8ff'; cx.textAlign = 'center'; cx.globalAlpha = q; cx.fillText('z', f.x - 14 * k, f.y - p * 40 * k); cx.fillText('Z', f.x + 12 * k, f.y - 10 * k - p * 52 * k); }
      } else if (f.k === 'coluna') {
        const R = Math.max(.6, f.raio || 1) * hexPx(), h = 260 * k * Math.min(1, p * 3.2), F = f.faixas || [];
        for (let i = F.length - 1; i >= 0; i--) { const r2 = F[i].r * hexPx() * 1.1; cx.save(); cx.translate(f.x, f.y); cx.scale(1, KY); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = .55 * q; cx.drawImage(brilho(F[i].cor), -r2 * 1.2, -r2 * 1.2, r2 * 2.4, r2 * 2.4); cx.strokeStyle = F[i].cor; cx.lineWidth = 4 * k; cx.globalAlpha = q; cx.beginPath(); cx.arc(0, 0, r2, 0, 6.3); cx.stroke(); cx.restore(); }
        circuloRunico(f.x, f.y, R * .9, f.cor, q, now / 600);
        for (const [w, c, al] of [[.75, f.cor, .5], [.45, f.cor, .8], [.18, '#ffffff', .9]]) { const g = cx.createLinearGradient(0, f.y - h, 0, f.y); g.addColorStop(0, corAlfa(c, 0)); g.addColorStop(.5, corAlfa(c, .8)); g.addColorStop(1, corAlfa(c, 1)); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = al * q; cx.fillStyle = g; cx.beginPath(); cx.moveTo(f.x - R * w * .8, f.y); cx.lineTo(f.x - R * w * .6, f.y - h); cx.lineTo(f.x + R * w * .6, f.y - h); cx.lineTo(f.x + R * w * .8, f.y); cx.ellipse(f.x, f.y, R * w * .8, R * w * .8 * KY, 0, 0, Math.PI); cx.fill(); }
        cx.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 26; i++) { const a = faisca(i, f.t) * 6.283, v = faisca(i + 60, f.t), pp = (p * 1.8 + v) % 1; halo(f.x + Math.cos(a) * R * .7, f.y + Math.sin(a) * R * .7 * KY - pp * 150 * k, (4 + 8 * v) * k, i % 3 ? f.cor : '#ffffff', q * (1 - pp)); }
      } else if (f.k === 'raio') {
        const s = f.t + Math.floor(p * 6) * 77, amp = 30 * k, pts = relampago(f.x0, f.y0, f.x1, f.y1, f.cor, q, s, 9, amp);
        for (const i of [3, 6]) relampago(pts[i][0], pts[i][1], pts[i][0] + (faisca(i, s) - .5) * 90 * k, pts[i][1] + (faisca(i + 9, s) - .2) * 60 * k, f.cor, q * .6, s + i, 4, 18 * k);
        cx.globalCompositeOperation = 'source-over'; halo(f.x1, f.y1, 40 * k, f.cor, q);
      } else if (f.k === 'proj') {
        const em = z => [f.x0 + (f.x1 - f.x0) * z, f.y0 + (f.y1 - f.y0) * z - Math.sin(z * Math.PI) * 26 * k], [x, y] = em(p);
        for (let i = 1; i <= 10; i++) { const [tx, ty] = em(Math.max(0, p - i * .028)); halo(tx + (faisca(i, now) - .5) * 5 * k, ty + (faisca(i + 20, now) - .5) * 5 * k, (15 - i) * k, f.cor, .75 - i * .065); }
        if (f.forma === 'coracao') coracao(x, y, 20 * k, f.cor, 1); else { halo(x, y, 24 * k, f.cor, 1); halo(x, y, 9 * k, '#ffffff', 1); }
      } else if (f.k === 'golpe') {   // rastro da arma e faíscas no ponto do impacto
        cx.translate(f.x, f.y); cx.scale(f.dir || 1, 1); cx.rotate(-.5); cx.globalCompositeOperation = 'lighter';
        const a0 = -1.9 + 2.6 * Math.min(1, p * 2.2); for (let i = 0; i < 9; i++) { cx.globalAlpha = q * (1 - i / 9) * .8; cx.strokeStyle = i ? '#ffe6b8' : '#ffffff'; cx.lineWidth = (8 - i * .7) * k; cx.beginPath(); cx.arc(-8 * k, 4 * k, 27 * k, a0 - i * .16, a0 - i * .16 + .18); cx.stroke(); }
        cx.setTransform(1, 0, 0, 1, 0, 0); cx.restore(); cx.save();
        if (f.acertou) for (let i = 0; i < 10; i++) { const a = faisca(i, f.t) * 6.283, d = (6 + 38 * faisca(i + 8, f.t) * (1 - q * q)) * k; halo(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d + 20 * k * p * p, 5 * k * q + 1, i % 2 ? (f.cor || '#ff5a3a') : '#ffd8a0', q); }
      }
      cx.restore();
    }
  }

  window.R = { cv, cx, S, raw, cel2px, px2cel, celDe, cantos, ajustar, miraCone, ALT_PEDRA, sobreRocha, elevada, pos2, corDe, shade, inicial, escalaU, fxAdd, hexPx, desenhar, cenaDe };
})();
