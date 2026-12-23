/* Caos & Conquistas Tático — interface de combate (canvas isométrico em hexágonos). */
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
  function ajustar() {
    const dpr = window.devicePixelRatio || 1, w = innerWidth, h = innerHeight;
    cv.width = w * dpr; cv.height = h * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!UI.b) return;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const c of UI.b.mapa.cel.values()) { const p = raw(c.q, c.r); x0 = Math.min(x0, p.x - S * 1.2); x1 = Math.max(x1, p.x + S * 1.2); y0 = Math.min(y0, p.y - S * .8 - 46); y1 = Math.max(y1, p.y + S * .8 + 26); }
    const areaW = w - 160, areaH = h - 215;
    const k = Math.min(areaW / (x1 - x0), areaH / (y1 - y0), 1.8);
    UI.fit = { k, x: 80 + 40 + (areaW - (x1 - x0) * k) / 2 - x0 * k, y: 40 + (areaH - (y1 - y0) * k) / 2 - y0 * k };
    UI.off = Object.assign({}, UI.fit);   // câmera: zoom e deslocamento partem do enquadramento inicial
  }
  /* ---------- câmera: zoom (roda, + e −) e deslocamento (arrastar, setas, WASD); o ângulo não muda ---------- */
  function zoom(f, mx, my) {
    const o = UI.off, f0 = UI.fit; if (!o || !f0) return;
    const nk = Math.max(f0.k * .45, Math.min(f0.k * 4, o.k * f));
    if (mx === undefined) { mx = innerWidth / 2; my = innerHeight / 2; }
    o.x = mx - (mx - o.x) * (nk / o.k); o.y = my - (my - o.y) * (nk / o.k); o.k = nk;
  }
  function panCam(dx, dy) { if (UI.off) { UI.off.x += dx; UI.off.y += dy; } }
  function centrarCam() { if (UI.fit) UI.off = Object.assign({}, UI.fit); }
  let arr = null;
  cv.addEventListener('wheel', e => { if (telaAtual !== 'batalha') return; e.preventDefault(); const p = pos(e); zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, p.x, p.y); }, { passive: false });
  cv.addEventListener('mousedown', e => { arr = { x: e.clientX, y: e.clientY, mov: false }; UI.arrastou = false; });
  addEventListener('mousemove', e => { if (!arr || !(e.buttons & 1 || e.buttons & 4)) { arr = null; return; } const dx = e.clientX - arr.x, dy = e.clientY - arr.y; if (!arr.mov && Math.hypot(dx, dy) < 6) return; arr.mov = true; UI.arrastou = true; arr.x = e.clientX; arr.y = e.clientY; panCam(dx, dy); $('tip').style.display = 'none'; });
  addEventListener('mouseup', () => { arr = null; });
  $('zmMais').onclick = () => zoom(1.25); $('zmMenos').onclick = () => zoom(1 / 1.25); $('zmCentro').onclick = centrarCam;
  addEventListener('keydown', e => {
    if (telaAtual !== 'batalha' || !UI.off || /INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) return;
    const P = 70, k = e.key.toLowerCase();
    if (k === 'arrowleft' || k === 'a') panCam(P, 0); else if (k === 'arrowright' || k === 'd') panCam(-P, 0);
    else if (k === 'arrowup' || k === 'w') panCam(0, P); else if (k === 'arrowdown' || k === 's') panCam(0, -P);
    else if (k === '+' || k === '=') zoom(1.2); else if (k === '-' || k === '_') zoom(1 / 1.2); else if (k === '0' || k === 'home') centrarCam(); else return;
    e.preventDefault();
  });
  addEventListener('resize', ajustar);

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
  function tile(q, r, t, realce) {
    const c = cel2px(q, r), k = UI.off.k, R = S * k, par = (q + r) & 1;
    const cor = { chao: ['#4b4341', '#3b3432', '#2d2523'], lama: ['#4d4128', '#3c331f', '#2b2417'], agua: ['#2a4a52', '#223e46', '#162a30'] }[t];
    prisma(c, R, 0, 15 * k, par ? cor[0] : cor[1], cor[2]);
    if (t === 'lama') { cx.strokeStyle = '#8a7a4a99'; cx.lineWidth = 1; cx.beginPath(); cx.ellipse(c.x - R * .2, c.y, R * .32, R * .1, 0, 0, 6.3); cx.stroke(); cx.beginPath(); cx.ellipse(c.x + R * .22, c.y + R * .08, R * .22, R * .07, 0, 0, 6.3); cx.stroke(); }
    if (t === 'agua') { cx.strokeStyle = '#8fc4d066'; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(c.x - R * .5, c.y - R * .05); cx.quadraticCurveTo(c.x - R * .25, c.y - R * .25, c.x, c.y - R * .05); cx.quadraticCurveTo(c.x + R * .25, c.y + R * .15, c.x + R * .5, c.y - R * .05); cx.stroke(); }
    if (realce) { hexPath(c, R * .94); cx.fillStyle = realce.f; cx.fill(); cx.strokeStyle = realce.s; cx.lineWidth = 2; cx.stroke(); }
  }
  function pedra(q, r, realce) {
    const c = cel2px(q, r), k = UI.off.k, R = S * k;
    prisma(c, R, 34 * k, 49 * k, '#76706a', '#4c4743');
    const t = cantos({ x: c.x, y: c.y - 34 * k }, R);
    cx.fillStyle = '#ffffff14'; poly([t[4], t[5], t[0], c]); cx.fill();
    if (realce) { hexPath({ x: c.x, y: c.y - ALT_PEDRA * k }, R * .94); cx.fillStyle = realce.f; cx.fill(); cx.strokeStyle = realce.s; cx.lineWidth = 2; cx.stroke(); }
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
  function unidade(u) {
    const c = pos2(u), k = UI.off.k, e = escalaU(u), h = 40 * k * (e > 1 ? e * .85 : e), w = 20 * k * e;
    const f = UI.flash[u.id], t = (performance.now() - UI.t0) / 1000;
    const dormindo = u.inconsciente, morto = !u.vivo;
    const alpha = UI.vis[u.id] === 0 ? 0 : 1;
    cx.save(); cx.globalAlpha = alpha * (morto ? .45 : u.cond.oculto ? .5 : 1);
    // área ocupada por criaturas grandes
    if (UI.b.cels(u).length > 1 && !morto && alpha) { for (const cc of UI.b.cels(u)) { const p = cel2px(cc.q, cc.r); if (elevada(u)) p.y -= ALT_PEDRA * k; poly(cantos(p, S * k * .96)); cx.fillStyle = u.pj ? 'rgba(80,130,255,.12)' : 'rgba(200,60,40,.16)'; cx.fill(); cx.strokeStyle = u.pj ? 'rgba(110,160,255,.5)' : 'rgba(230,90,70,.6)'; cx.lineWidth = 1.5; cx.stroke(); } }
    // sombra
    cx.fillStyle = '#0007'; cx.beginPath(); cx.ellipse(c.x, c.y + 4 * k, w * 1.15, w * .45, 0, 0, 6.3); cx.fill();
    if (UI.sel === u.id) { cx.strokeStyle = '#ffd56b'; cx.lineWidth = 2.5; cx.beginPath(); cx.ellipse(c.x, c.y + 4 * k, w * 1.4, w * .62, 0, 0, 6.3); cx.stroke(); }
    const cor = f ? '#ffffff' : u.cond.petrificado ? '#8d8d8d' : corDe(u);
    cx.translate(c.x, c.y - (u.alto ? 20 * k : 0));
    if (dormindo || morto) cx.rotate(-Math.PI / 2.4), cx.translate(0, -h * .15);
    const bob = (!dormindo && !morto) ? Math.sin(t * 2 + u.id.length * 1.7) * 1.2 * k : 0;
    cx.translate(0, bob);
    // corpo
    cx.fillStyle = cor; cx.strokeStyle = '#000'; cx.lineWidth = 1.5;
    cx.beginPath(); cx.moveTo(-w * .75, 0); cx.lineTo(-w * .55, -h * .62); cx.lineTo(w * .55, -h * .62); cx.lineTo(w * .75, 0); cx.closePath(); cx.fill(); cx.stroke();
    // cabeça
    cx.fillStyle = u.pj ? '#e2c19a' : shade(cor, 12); cx.beginPath(); cx.arc(0, -h * .8, w * .48, 0, 6.3); cx.fill(); cx.stroke();
    if (u.pj) { cx.fillStyle = '#0006'; cx.fillRect(-w * .5, -h * .66, w, 3 * k); }
    // símbolo
    cx.fillStyle = '#fff'; cx.font = 'bold ' + Math.max(9, 13 * k * Math.min(e, 1.5)) + 'px Georgia'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.strokeStyle = '#000'; cx.lineWidth = 2.5; cx.strokeText(inicial(u), 0, -h * .32); cx.fillText(inicial(u), 0, -h * .32);
    if (u.alto && !morto) asas(0, -h * .5, w * 1.5);
    // arma
    if (!dormindo && !morto) { cx.strokeStyle = '#d8d8d8'; cx.lineWidth = 2.5 * k; cx.beginPath(); cx.moveTo(w * .8, -h * .25); cx.lineTo(w * 1.35, -h * .75); cx.stroke(); }
    cx.restore();
    // barra de PV
    if (!morto && alpha) {
      const bw = Math.max(34 * k, 30) * Math.min(e, 1.6), pv = UI.pvVis[u.id] !== undefined ? UI.pvVis[u.id] : u.pv, y = c.y - h - 14 * k - (u.alto ? 20 * k : 0);
      cx.fillStyle = '#000b'; cx.fillRect(c.x - bw / 2 - 1, y - 1, bw + 2, 7);
      cx.fillStyle = u.pj ? '#3b78d8' : '#c0392b'; cx.fillRect(c.x - bw / 2, y, bw * Math.max(0, pv) / u.pvMax, 5);
      const cs = Object.keys(u.cond || {}).filter(x => ['emChamas', 'lento', 'defesaTotal', 'investida', 'caido', 'bencaoBraco', 'semCura'].includes(x));
      let tx = ''; if (u.inconsciente) tx += '💤'; if (u.cond.oculto) tx += '👁'; if (u.cond.preso) tx += '🕸'; if (u.cond.envenenado) tx += '☠'; if (u.cond.doente) tx += '🤢'; if (u.cond.petrificado) tx += '🗿'; if (u.cond.desviaOlhar) tx += '🙈'; if (u.cond.emChamas) tx += '🔥'; if (u.cond.lento) tx += '🐌'; if (u.cond.defesaTotal) tx += '🛡'; if (u.cond.bencaoBraco) tx += '✦'; if (u.cond.caido) tx += '⤓'; if (u.cond.enfeiticado) tx += '💗'; if (u.cond.fascinado || u.cond.confuso || u.cond.atordoado) tx += '💫'; if (u.voa) tx += '🦇';
      if (tx) { cx.font = (11 * Math.max(.9, k)) + 'px sans-serif'; cx.textAlign = 'center'; cx.fillStyle = '#fff'; cx.fillText(tx, c.x, y - 8); }
    }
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
    const g = cx.createRadialGradient(innerWidth / 2, innerHeight / 2, 80, innerWidth / 2, innerHeight / 2, innerWidth * .7);
    g.addColorStop(0, '#201a17'); g.addColorStop(1, '#080605'); cx.fillStyle = g; cx.fillRect(0, 0, innerWidth, innerHeight);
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
    for (const i of (b.chao || [])) { const p = cel2px(i.q, i.r); cx.font = Math.round(18 * UI.off.k) + 'px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = '#f4e4b6'; cx.fillText('🗡', p.x + 10 * UI.off.k, p.y + 6 * UI.off.k); }
    if (b.mapa.luz === 'escuro') for (const c of cels) if (!b.celVista(c)) { hexPath(cel2px(c.q, c.r), S * UI.off.k * 1.0); cx.fillStyle = 'rgba(3,3,14,.68)'; cx.fill(); }
    // zonas mágicas
    for (const c of cels) {
      for (const [tipo, cor] of [['nevoa', 'rgba(210,215,225,.45)'], ['escuridao', 'rgba(10,0,25,.62)'], ['silencio', 'rgba(90,170,200,.20)'], ['campo', 'rgba(230,200,90,.20)'], ['teia', 'rgba(235,235,235,.28)'], ['piso', 'rgba(60,40,10,.30)']]) if (b.zonas && b.zonasEm(c, tipo).length) { hexPath(cel2px(c.q, c.r), S * UI.off.k * .92); cx.fillStyle = cor; cx.fill(); if (tipo === 'teia') { const p = cel2px(c.q, c.r), R = S * UI.off.k * .7; cx.strokeStyle = '#ffffff66'; cx.lineWidth = 1; cx.beginPath(); for (let a = 0; a < 3; a++) { const an = a * 1.047; cx.moveTo(p.x - Math.cos(an) * R, p.y - Math.sin(an) * R * .6); cx.lineTo(p.x + Math.cos(an) * R, p.y + Math.sin(an) * R * .6); } cx.stroke(); } }
    }
    // hover
    if (UI.hover && b.mapa.cel.has(K(UI.hover.q, UI.hover.r)) && !UI.trava) { const h = cel2px(UI.hover.q, UI.hover.r); h.y -= subida(UI.hover); hexPath(h, S * UI.off.k * .96); cx.strokeStyle = '#ffffffaa'; cx.lineWidth = 1.5; cx.stroke(); }
    // objetos ordenados por profundidade
    const itens = [];
    for (const c of cels) if (c.t === 'pedra') itens.push({ y: cel2px(c.q, c.r).y, f: () => { if (c.barreira) { cx.save(); cx.globalAlpha = .55; pedra(c.q, c.r); cx.restore(); } else pedra(c.q, c.r, R.get(K(c.q, c.r))); } });
    for (const u of b.unidades) { const visivel = UI.vis[u.id] !== undefined ? UI.vis[u.id] : (b.naMesa(u) || u.pos && !u.vivo && UI.vis[u.id] !== 0); if (!u.pos && !UI.rx[u.id]) continue; if (!(UI.vis[u.id] === 1 || b.naMesa(u) || (!u.vivo && u.pos))) continue; if (u.lado !== 'a' && u.vivo && !b.visivelAoGrupo(u)) continue; itens.push({ y: pos2(u).y + (elevada(u) ? ALT_PEDRA * UI.off.k + .5 : 0), u, f: () => unidade(u) }); }
    itens.sort((a, c) => a.y - c.y); itens.forEach(i => i.f());
    if (UI.hover && sobreRocha(UI.hover) && !UI.trava) { const h = cel2px(UI.hover.q, UI.hover.r); h.y -= subida(UI.hover); hexPath(h, S * UI.off.k * .96); cx.strokeStyle = '#ffffffaa'; cx.lineWidth = 1.5; cx.stroke(); }
    // números flutuantes
    const now = performance.now();
    UI.flut = UI.flut.filter(f => now - f.t < 1100);
    for (const f of UI.flut) { const p = (now - f.t) / 1100; cx.globalAlpha = 1 - p * p; cx.font = 'bold ' + (f.crit ? 24 : 18) + 'px Georgia'; cx.textAlign = 'center'; cx.strokeStyle = '#000'; cx.lineWidth = 3; cx.strokeText(f.txt, f.x, f.y - p * 34); cx.fillStyle = f.cor; cx.fillText(f.txt, f.x, f.y - p * 34); cx.globalAlpha = 1; }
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
  // Efeito do motor sobre unidades ou pontos: converte o evento 'fx' em animação
  async function tocarFx(e, b) {
    const U = id => { const u = b.u(id); return u ? pos2(u) : null; };
    const pt = e.ponto ? cel2px(e.ponto.q, e.ponto.r) : null;
    const de = e.de !== undefined && e.de !== null ? U(e.de) : null, para = e.para !== undefined && e.para !== null ? U(e.para) : null;
    const alvoPos = para || pt || de;
    if (e.fx === 'proj') { if (de && para) { fxAdd({ k: 'proj', dur: 380, x0: de.x, y0: de.y - 30, x1: para.x, y1: para.y - 26, cor: e.cor, forma: e.forma }); await esp(360); } }
    else if (e.fx === 'raio') { if (de && para) { fxAdd({ k: 'raio', dur: 320, x0: de.x, y0: de.y - 26, x1: para.x, y1: para.y - 24, cor: e.cor }); await esp(220); } }
    else if (e.fx === 'burst') { const q = alvoPos; if (q) { fxAdd({ k: 'burst', dur: 520, x: q.x, y: q.y - 22, cor: e.cor, forma: e.forma }); await esp(200); } }
    else if (e.fx === 'aura') { const q = alvoPos; if (q) { fxAdd({ k: 'aura', dur: 800, x: q.x, y: q.y, cor: e.cor }); await esp(160); } }
    else if (e.fx === 'onda') { if (pt) { fxAdd({ k: 'onda', dur: 650, x: pt.x, y: pt.y, raio: e.raio, cor: e.cor, choque: e.choque, zzz: e.zzz, faixas: e.faixas }); await esp(300); } }
    else if (e.fx === 'coluna') { if (pt) { fxAdd({ k: 'coluna', dur: 750, x: pt.x, y: pt.y, raio: e.raio || 1, cor: e.cor, faixas: e.faixas }); await esp(300); } }
  }
  // Cada magia tem o seu efeito: projétil ou raio até o alvo e, no alvo, uma explosão ou aura
  const FXM = {
    dardo_arcano: { proj: '#b48cff', burst: '#d6c0ff' }, faisca: { raio: '#bfe8ff', burst: '#e8f6ff' }, bola_de_fogo: { proj: '#ff8a3c' }, sono: { proj: '#8ab4ff' },
    lanca_de_gelo: { proj: '#9fe3ff', burst: '#d8f6ff' }, imposicao_maos: { aura: '#ffe9a0' }, oracao_cura: { proj: '#7aeaa0' }, bencao_braco: { aura: '#ffd86b' },
    castigo: { proj: '#fff0a0', burst: '#ffe070' }, bencao_fortaleza: { aura: '#a8c8ff' }, neutralizar_veneno: { aura: '#7aeaa0' }, coluna_chamas: { proj: '#ffb040' },
    estrondo: { proj: '#d8d8ff' }, cegar: { proj: '#f0f0ff', burst: '#ffffff' }, chuva_laminas: { proj: '#c8d0e0' }, ordem: { proj: '#ffe9a0' }, arma_espiritual: { aura: '#fff0a0' }, infligir_ferimentos: { proj: '#7a3a8a', burst: '#b060d0' }, espelho_falso: {}, escudo_arcano: { aura: '#9fc4ff' }, toque_gelido: { burst: '#bfe8ff' }, santuario: { aura: '#fff3b0' }, protecao: { aura: '#ffeaa0' }, invisibilidade: { proj: '#b0b0e0' }
  };
  /* ---------- animações ---------- */
  const esp = ms => new Promise(r => setTimeout(r, ms));
  function flut(u, txt, cor, crit) { const p = pos2(u); UI.flut.push({ x: p.x, y: p.y - 56 * UI.off.k, txt, cor, t: performance.now(), crit }); }
  async function tween(u, de, para, ms) {
    const t0 = performance.now();
    return new Promise(res => { (function f() { const t = Math.min(1, (performance.now() - t0) / ms); UI.rx[u.id] = { x: de.x + (para.x - de.x) * t, y: de.y + (para.y - de.y) * t }; if (t < 1) requestAnimationFrame(f); else res(); })(); });
  }
  async function tocar() {
    const b = UI.b;
    while (b.eventos.length) {
      const e = b.eventos.shift();
      if (e.tipo === 'log') { addLog(e.txt, e.cls); continue; }
      if (e.tipo === 'mover') {
        const u = b.u(e.id); const pts = e.caminho.map(p => cel2px(p.q, p.r));
        const off = (b.cels(u).length > 1) ? (() => { const c = b.cels(u), cen = b.centro(u); return { dq: cen.q - u.pos.q, dr: cen.r - u.pos.r }; })() : { dq: 0, dr: 0 };
        const P = e.caminho.map(p => { const x = cel2px(p.q + off.dq, p.r + off.dr); if (b.cels(u, p).every(sobreRocha)) x.y -= ALT_PEDRA * UI.off.k; return x; });
        for (let i = 1; i < P.length; i++) await tween(u, P[i - 1], P[i], 110);
        delete UI.rx[u.id]; continue;
      }
      if (e.tipo === 'fx') { await tocarFx(e, b); continue; }
      if (e.tipo === 'texto') { const tu = b.u(e.id); if (tu && tu.pos) { flut(tu, e.txt, e.cor, true); await esp(700); } continue; }
      if (e.tipo === 'ataque') {
        const a = b.u(e.de), t = b.u(e.para), pa = pos2(a), pt = pos2(t);
        if (e.modo !== 'corpo') { UI.proj = UI.proj || []; UI.proj.push({ x0: pa.x, y0: pa.y - 28, x1: pt.x, y1: pt.y - 28, t: performance.now(), dur: 260, cor: '#e8e0c0' }); await esp(260); }
        else { const m = { x: pa.x + (pt.x - pa.x) * .45, y: pa.y + (pt.y - pa.y) * .45 }; await tween(a, pa, m, 80); await tween(a, m, pa, 90); delete UI.rx[a.id]; }
        if (e.acertou) { UI.flash[t.id] = 1; setTimeout(() => delete UI.flash[t.id], 120); } else flut(t, e.espelho ? 'cópia!' : e.imune ? 'só prata!' : 'errou', e.espelho ? '#d0b8ff' : e.imune ? '#9fb4d8' : '#c8c0aa');
        continue;
      }
      if (e.tipo === 'magia') {
        const a = b.u(e.de), pa = pos2(a); let pt;
        if (typeof e.alvo === 'string') pt = pos2(b.u(e.alvo)); else pt = cel2px(e.alvo.q, e.alvo.r);
        const mg = CC.MAGIAS[e.magia], fm = FXM[e.magia] || {}, cor = fm.proj || fm.raio || fm.aura || (mg.tipo === 'divina' ? '#ffe9a0' : '#c59aff');
        const eu = typeof e.alvo === 'string' && e.alvo === e.de;
        fxAdd({ k: 'aura', dur: 650, x: pa.x, y: pa.y, cor });   // o conjurador brilha
        if (!eu) {
          if (fm.raio) fxAdd({ k: 'raio', dur: 340, x0: pa.x, y0: pa.y - 30, x1: pt.x, y1: pt.y - 24, cor: fm.raio });
          else fxAdd({ k: 'proj', dur: 380, x0: pa.x, y0: pa.y - 30, x1: pt.x, y1: pt.y - 24, cor });
          await esp(360);
        } else await esp(250);
        if (fm.burst) fxAdd({ k: 'burst', dur: 520, x: pt.x, y: pt.y - 22, cor: fm.burst });
        if (fm.aura && !eu) fxAdd({ k: 'aura', dur: 800, x: pt.x, y: pt.y, cor: fm.aura });
        await esp(120); continue;
      }
      if (e.tipo === 'dano') { const u = b.u(e.id); UI.pvVis[u.id] = Math.max(0, (UI.pvVis[u.id] !== undefined ? UI.pvVis[u.id] : u.pv + e.n) - e.n); flut(u, '-' + e.n, '#ff6a5a', e.n >= 10); UI.flash[u.id] = 1; setTimeout(() => delete UI.flash[u.id], 110); await esp(160); continue; }
      if (e.tipo === 'cura') { const u = b.u(e.id); UI.pvVis[u.id] = Math.min(u.pvMax, (UI.pvVis[u.id] !== undefined ? UI.pvVis[u.id] : u.pv - e.n) + e.n); flut(u, '+' + e.n, '#7aeaa0'); await esp(160); continue; }
      if (e.tipo === 'morte' || e.tipo === 'fuga') { UI.vis[e.id] = e.tipo === 'fuga' ? 0 : 1; await esp(260); if (e.tipo === 'fuga') UI.vis[e.id] = 0; continue; }
    }
  }
  function sincronizar() { UI.pvVis = {}; UI.vis = {}; UI.rx = {}; }
  /* ---------- escolhas no mapa: alvos, hexágonos, destino, variante ---------- */
  function fazerEscolha(req) {
    const b = UI.b;
    if (req.tipo === 'opcao') return new Promise(res => escolher(req.titulo, req.opcoes, res, true));
    return new Promise(res => {
      const P = UI.pick = { req, sel: [] };
      const fim = v => { UI.pick = null; $('pick').style.display = 'none'; res(v); };
      const conexos = l => { if (l.length < 2) return true; const v = new Set([0]), f = [0]; while (f.length) { const i = f.pop(); l.forEach((c, j) => { if (!v.has(j) && CC.hd(c, l[i]) === 1) { v.add(j); f.push(j); } }); } return v.size === l.length; };
      const pinta = () => {
        const multi = req.tipo === 'alvos' || req.tipo === 'hexes';
        const nomes = req.tipo === 'alvos' ? req.fixos.concat(P.sel).map(id => b.u(id).nome).join(', ') : '';
        $('pickT').textContent = req.titulo + (req.tipo === 'hexes' ? ' · ' + P.sel.length + ' de ' + req.max : '') + (nomes ? ' · ' + nomes : '');
        $('pickOk').style.display = multi ? '' : 'none'; $('pickOk').disabled = req.tipo === 'hexes' && !P.sel.length;
        $('pickNao').style.display = req.nenhum ? '' : 'none';
      };
      P.hexes = () => {   // hexágonos marcados: [possíveis, escolhidos]
        const pos = [], esc = [], un = id => b.cels(b.u(id));
        if (req.tipo === 'destino') pos.push(...req.cels);
        else if (req.tipo === 'hexes') { esc.push(...P.sel); if (P.sel.length < req.max) for (const c of b.mapa.cel.values()) if (!P.sel.some(k => k.q === c.q && k.r === c.r) && req.pode(c, P.sel)) pos.push(c); }
        else for (const id of req.ids) (P.sel.includes(id) ? esc : pos).push(...un(id));
        if (req.fixos) for (const id of req.fixos) esc.push(...un(id));
        return [pos, esc];
      };
      P.clique = c => {
        const igual = k => k.q === c.q && k.r === c.r;
        if (req.tipo === 'destino') { if (req.cels.some(igual)) fim({ q: c.q, r: c.r }); return; }
        if (req.tipo === 'hexes') {
          const i = P.sel.findIndex(igual);
          if (i >= 0) { const l = P.sel.filter((_, j) => j !== i); if (conexos(l)) P.sel = l; else dica('Tire primeiro um hexágono de uma ponta: a parede precisa continuar contígua.'); }
          else if (P.sel.length < req.max && req.pode(c, P.sel)) P.sel.push({ q: c.q, r: c.r });
          return pinta();
        }
        const x = req.ids.map(id => b.u(id)).find(x => b.cels(x).some(igual)); if (!x) return;
        if (req.tipo === 'um') return fim(x.id);
        const i = P.sel.indexOf(x.id); if (i >= 0) P.sel.splice(i, 1); else if (P.sel.length < req.max) P.sel.push(x.id); else dica('Limite de alvos atingido: tire um para escolher outro.');
        pinta();
      };
      $('pickOk').onclick = () => { dica(''); fim(P.sel); }; $('pickNao').onclick = () => { dica(''); fim(''); };
      pinta(); $('pick').style.display = 'flex';
    });
  }
  async function resolverEscolhas() { const b = UI.b; while (b.escolhas && b.escolhas.length) { atualizar(); const r = await fazerEscolha(b.escolhas[0]); b.resolverEscolha(r); await tocar(); } }
  UI.fazerEscolha = fazerEscolha;
  // Dardo Arcano: o jogador distribui os dardos entre os alvos possíveis
  function escolherDardos(p) {
    return new Promise(res => {
      const b = UI.b, dist = {}; p.cand.forEach(id => dist[id] = id === p.principal.id ? p.n : 0);
      const L = $('dardL'), tot = () => Object.values(dist).reduce((a, x) => a + x, 0);
      const pinta = () => {
        L.innerHTML = p.cand.map(id => { const x = b.u(id); return '<div class="f" style="display:flex;align-items:center;gap:10px;cursor:default"><span style="flex:1"><b>' + x.nome + '</b><br><small>PV ' + x.pv + '/' + x.pvMax + ' · ' + b.dist(p.u, x) + ' hex</small></span><button class="bt" data-m="' + id + '">−</button><b style="min-width:24px;text-align:center">' + dist[id] + '</b><button class="bt" data-p="' + id + '">+</button></div>'; }).join('');
        $('dardQ').textContent = p.n + ' dardo(s) de 1d4+1 (Energético, sempre acertam). Distribuídos: ' + tot() + ' de ' + p.n + '.';
        $('dardOk').disabled = tot() !== p.n;
        L.querySelectorAll('[data-m]').forEach(e => e.onclick = () => { if (dist[e.dataset.m] > 0) { dist[e.dataset.m]--; pinta(); } });
        L.querySelectorAll('[data-p]').forEach(e => e.onclick = () => { if (tot() < p.n) { dist[e.dataset.p]++; pinta(); } });
      };
      pinta(); $('dard').style.display = 'flex';
      $('dardOk').onclick = () => { $('dard').style.display = 'none'; res(dist); };
    });
  }
  async function executar(fn) {
    if (UI.trava) return; UI.trava = true;
    const b = UI.b; sincronizar();
    for (const u of b.unidades) { UI.pvVis[u.id] = u.pv; UI.vis[u.id] = (b.naMesa(u) || (!u.vivo && u.pos)) ? 1 : 0; }
    try { fn(); await tocar(); await resolverEscolhas(); while (b.pendDardos) { const dist = await escolherDardos(b.pendDardos); b.resolverDardos(dist); await tocar(); }
      while (b.pendLinha) { const p = b.pendLinha; const n = await new Promise(res => escolher(CC.MAGIAS[p.id].nome + ': qual linha usar?', p.rotulos.map((r, k) => [k + 1, 'Linha ' + (k + 1) + ' · ' + r, (CC.DADOS_MAGIA[p.id].linhas[String(k + 1)] || '') + ' Aliados atingidos: ' + (p.aliados[k].join(', ') || 'nenhum') + '.']), res, true)); b.resolverLinha(n); await tocar(); await resolverEscolhas(); }
      if (b.fase === 'a') for (const x of b.unidades) if (x.pj && x.acaoExtra && !x.acao && b.ativo(x)) { x.acao = true; x.acaoExtra = 0; addLog(x.nome + ' ainda tem a ação adicional do Passo Rápido.', 'info'); }
    } finally { sincronizar(); UI.trava = false; }
    atualizar();
    if (b.fim) fimBatalha();
  }

  // Turnos de inimigos: o motor é um gerador e pausa quando um herói pode usar uma reação
  async function executarG(mk) {
    if (UI.trava) return; UI.trava = true;
    const b = UI.b; sincronizar();
    for (const u of b.unidades) { UI.pvVis[u.id] = u.pv; UI.vis[u.id] = (b.naMesa(u) || (!u.vivo && u.pos)) ? 1 : 0; }
    try {
      const g = mk(); let r = g.next();
      while (!r.done) { await tocar(); atualizar(); const i = r.value.tipo === 'escolha' ? await fazerEscolha(r.value.req) : await perguntarReacao(r.value); r = g.next(i); }
      await tocar();
    } finally { sincronizar(); UI.trava = false; }
    atualizar();
    if (b.fim) fimBatalha();
  }
  UI.executarG = executarG; UI.executar = executar;
  function perguntarReacao(rq) {
    return new Promise(res => {
      const a = rq.alvo, i = rq.atacante, atq = rq.atq && rq.atq.nome ? rq.atq.nome : 'um ataque';
      $('reacT').textContent = 'Reação de ' + a.nome;
      $('reacQ').textContent = rq.quando === 'queda' ? (rq.caindo === a ? a.nome + ' está começando a cair. ' + a.nome + ' usa a reação?' : rq.caindo.nome + ' está começando a cair. ' + a.nome + ' usa a reação?')
        : rq.quando === 'guarda' ? i.nome + ' acertou ' + rq.protegido.nome + ' com ' + atq + ' (' + rq.dano + ' de dano, antes da Guarda). ' + a.nome + ' usa a reação?'
        : rq.quando === 'contramagia' ? i.nome + ' está conjurando ' + CC.MAGIAS[rq.magia].nome + ' com ' + rq.sucessos + ' sucesso(s). Para anular, a Contramagia precisa de mais sucessos.'
        : rq.quando === 'refletir' ? i.nome + ' conjurou ' + CC.MAGIAS[rq.magia].nome + ' em ' + a.nome + ' com ' + rq.sucessos + ' sucesso(s). Para refletir, são necessários mais sucessos.'
        : rq.quando === 'antes'
        ? i.nome + ' vai atacar ' + a.nome + ' com ' + atq + '. A rolagem ainda não foi feita. ' + a.nome + ' usa a reação?'
        : i.nome + ' atacou ' + a.nome + ' com ' + atq + ' e ' + (rq.resultado && rq.resultado.acertou ? (rq.resultado.dano ? 'acertou (' + rq.resultado.dano + ' de dano)' : 'acertou') : 'errou') + '. ' + a.nome + ' usa a reação?';
      $('reacL').innerHTML = rq.opcoes.map((o, k) => '<div class="f" data-k="' + k + '"><span><b>' + o.nome + '</b>' + (o.perg ? '' : ' <small>(' + o.dados + 'd6)</small>') + '<br><small>' + o.desc + '</small></span></div>').join('');
      const fim = v => { $('reac').style.display = 'none'; res(v); };
      $('reacL').querySelectorAll('.f').forEach(f => f.onclick = () => fim(+f.dataset.k));
      $('reacN').onclick = () => fim(null);
      $('reac').style.display = 'flex';
    });
  }
  // Ordem: o jogador escolhe a palavra antes de escolher os alvos
  function escolherPalavra(m, retorno) {
    const P = [['pare', 'Pare', 'o alvo não se move nem age na próxima vez dele.'], ['largue', 'Largue', 'o alvo solta o que empunha e só ataca com o corpo.'], ['fuja', 'Fuja', 'o alvo corre para longe de vocês e não ataca.'], ['venha', 'Venha', 'o alvo corre até o conjurador e não ataca.'], ['caia', 'Caia', 'o alvo cai no chão e não consegue se levantar na próxima vez dele.']];
    escolher('Ordem: escolha a palavra', P, w => { UI.palavra = w; retorno(w); });
  }
  function escolher(titulo, lista, retorno, semCancelar) {
    $('ordT').textContent = titulo;
    $('ordL').innerHTML = lista.map((x, k) => '<div class="f" data-k="' + k + '" data-p="' + x[0] + '"><span><b>' + x[1] + '</b>' + (x[2] ? '<br><small>' + x[2] + '</small>' : '') + '</span></div>').join('');
    $('ordL').querySelectorAll('.f').forEach(f => f.onclick = () => { $('ord').style.display = 'none'; retorno(lista[+f.dataset.k][0]); });
    $('ordX').style.display = semCancelar ? 'none' : '';
    $('ordX').onclick = () => { $('ord').style.display = 'none'; UI.modo = 'mover'; UI.magia = null; dica(''); atualizar(); };
    $('ord').style.display = 'flex';
  }
  // nome de magia: em vermelho quando ela ainda não tem efeito no jogo
  const nomeMagia = m => CC.magiaSemEfeito(m) ? '<span class="semef">' + CC.MAGIAS[m].nome + '</span>' : CC.MAGIAS[m].nome;
  const AVISO_SEM = '<div class="semef" style="font-size:12.5px;width:100%;margin-top:4px">Em vermelho: magias que ainda não têm efeito no jogo.</div>';
  // Magias em combate
  function motivoMagia(u, m) {
    const b = UI.b, mg = CC.MAGIAS[m];
    if (u.bloqueadas.has(m)) return 'bloqueada';
    if (mg.reacao && !mg.livre) return 'só como reação';
    if (mg.livre) return !b.temReacao(u) ? 'reação já usada' : !b.podeConjurar0(u) ? 'não pode conjurar' : '';
    if (!b.podeConjurar(u)) return !u.acao ? 'sem ação' : (u.classe === 'clerigo' && !CC.temObjeto(u.elenco || u, 'simbolo') && !(u.elenco && u.elenco.sagrado) ? 'exige o símbolo sagrado' : 'exige uma mão livre e condições de conjurar');
    return '';
  }
  function usarMagia(u, m) {
    const b = UI.b, mg = CC.MAGIAS[m];
    const armar = () => { if (mg.alc === 0 || mg.imediato) { executar(() => { if (!b.conjurar(u, m, u, null, { palavra: UI.palavra })) dica('Não foi possível conjurar.'); }).then(() => proximoOuFim()); return; } UI.modo = 'magia'; UI.magia = m; UI.perg = null; dica(mg.nome + ': ' + (mg.alvo === 'ponto' ? 'escolha o hexágono' : 'escolha o alvo') + ' (alcance ' + (mg.alc * 1.5) + ' m).'); atualizar(); };
    UI.palavra = null;
    if (m === 'ordem') { UI.modo = 'magia'; UI.magia = m; UI.perg = null; escolherPalavra(m, w => { dica('Ordem "' + w + '": clique num inimigo a até 9 m.'); atualizar(); }); atualizar(); return; }
    if (mg.opcoes) { escolher(mg.nome + ': escolha', mg.opcoes, w => { UI.palavra = w; armar(); }); return; }
    armar();
  }
  function botaoMagia(u, m) {
    const mg = CC.MAGIAS[m], mot = motivoMagia(u, m);
    const e = btn(nomeMagia(m), mot || (mg.ni ? 'efeito não implementado' : mg.livre ? 'usa a reação · ' + u.dados + 'd6' : u.dados + 'd6'), () => usarMagia(u, m), { on: UI.modo === 'magia' && UI.magia === m && !UI.perg, off: !!mot });
    e.title = CC.textoMagia(m); return e;
  }
  function abrirGrimorio(u, lista) {
    escolher('Grimório de ' + u.nome + ' (' + u.dados + 'd6)', lista.map(m => { const mot = motivoMagia(u, m), mg = CC.MAGIAS[m]; return [mot ? '' : m, nomeMagia(m) + (mot ? ' (' + mot + ')' : mg.ni ? ' (efeito não implementado)' : ''), mg.desc]; }), m => { if (!m) { abrirGrimorio(u, lista); return; } usarMagia(u, m); });
  }

  /* ---------- painéis ---------- */
  function addLog(txt, cls) { const el = $('diario'), d = document.createElement('div'); d.className = cls || ''; d.textContent = txt; el.appendChild(d); el.scrollTop = el.scrollHeight; }
  function dica(t) { const e = $('dica'); if (!t) { e.style.opacity = 0; return; } e.textContent = t; e.style.opacity = 1; }
  function ordemPainel() {
    const b = UI.b, el = $('ordem'); el.innerHTML = '';
    for (const u of b.unidades) {
      if (!u.vivo || u.fugiu) continue;
      const c = document.createElement('div'); c.className = 'chip ' + u.lado + (UI.sel === u.id ? ' sel' : '') + ((u.inconsciente || u.cond.petrificado) ? ' off' : '') + (u.pj && b.fase === 'a' && !u.acao && u.mov === 0 && !u.inconsciente ? ' feito' : '');
      c.style.background = corDe(u); c.textContent = inicial(u);
      c.title = u.nome + ' — ' + u.pv + '/' + u.pvMax + ' PV';
      const bar = document.createElement('small'); bar.innerHTML = '<i style="width:' + Math.round(100 * u.pv / u.pvMax) + '%"></i>'; c.appendChild(bar);
      c.onclick = () => { if (u.pj && !UI.trava) selecionar(u.id); };
      el.appendChild(c);
    }
  }
  function fichaPainel() {
    const b = UI.b, u = UI.sel && b.u(UI.sel); const r = $('retrato'), dd = $('dados');
    if (!u) { r.style.background = '#2a2018'; r.textContent = ''; dd.innerHTML = '<div class="cl">Selecione um herói.</div>'; return; }
    r.style.background = 'radial-gradient(circle at 50% 35%,' + shade(corDe(u), 30) + ',' + shade(corDe(u), -40) + ')'; r.textContent = inicial(u);
    const aq = b.ataquesDe(u)[UI.atqIdx || 0] || b.ataquesDe(u)[0];
    const bonus = aq ? (aq.bonus >= 0 ? '+' : '') + aq.bonus : '—';
    const dn = aq ? aq.dano.n + 'd' + aq.dano.f + (((aq.dano.bonus || 0) + (aq.bonusDano || 0)) ? (((aq.dano.bonus || 0) + (aq.bonusDano || 0)) > 0 ? '+' : '') + ((aq.dano.bonus || 0) + (aq.bonusDano || 0)) : '') : '—';
    dd.innerHTML = '<h2>' + u.nome + '</h2><div class="cl">' + (u.tipoTxt || '') + (u.pj ? ' · Nível ' + u.nivel : '') + (u.principal ? ' · protagonista' : '') + '</div>' +
      '<div class="barra"><i style="width:' + Math.round(100 * u.pv / u.pvMax) + '%"></i><span>PV ' + u.pv + ' / ' + u.pvMax + '</span></div>' +
      '<div class="linha"><span>CA</span><span>' + b.ca(u) + '</span></div><div class="linha"><span>Ataque</span><span>' + bonus + '</span></div><div class="linha"><span>Dano</span><span>' + dn + '</span></div>' +
      '<div class="linha"><span>Mov</span><span>' + u.mov + ' / ' + b.deslHex(u) + ' hex</span></div>' + (u.pj && u.classe === 'halfling' && u.usosMax && u.usosMax.sorte ? '<div class="linha"><span>Sorte</span><span>' + u.usos.sorte + ' / ' + u.usosMax.sorte + '</span></div>' : '') + (u.pj && u.classe === 'anao' ? '<div class="linha"><span>Duro de Matar</span><span>' + (u.usos.duroDeMatar > 0 ? 'disponível' : 'já usado') + '</span></div>' : '') + (u.pj ? '<div class="linha"><span>Reação</span><span>' + (b.temReacao(u) ? 'disponível' : 'já usada') + '</span></div>' : '') + (u.dados ? '<div class="linha"><span>Dados de conj.</span><span>' + u.dados + 'd6</span></div>' : '');
  }
  function btn(txt, sub, fn, o) { const e = document.createElement('button'); e.className = 'btn' + (o && o.on ? ' on' : '') + (o && o.cls ? ' ' + o.cls : ''); e.innerHTML = txt + (sub ? '<small>' + sub + '</small>' : ''); e.disabled = !!(o && o.off) || UI.trava; e.onclick = fn; return e; }
  function acoesPainel() {
    const b = UI.b, el = $('acoes'); el.innerHTML = '';
    const u = UI.sel && b.u(UI.sel);
    if (!b.fase) { el.appendChild(btn('Role a iniciativa', '', () => { }, { off: 1 })); return; }
    if (b.fase !== 'a') { el.appendChild(btn('Turno dos inimigos…', '', () => { }, { off: 1 })); return; }
    if (u && u.ajudante && !u.inconsciente && !u.cond.petrificado) {
      const tem = u.acao;
      el.appendChild(btn('Mover', u.mov + ' hex', () => { UI.modo = 'mover'; atualizar(); }, { on: UI.modo === 'mover', off: u.mov <= 0 }));
      el.appendChild(btn('Atacar', u.atqAj.nome, () => { UI.modo = 'atacar'; UI.atqIdx = 0; dica('Clique num inimigo marcado em vermelho.'); atualizar(); }, { on: UI.modo === 'atacar', off: !tem }));
      el.appendChild(btn('Defesa total', 'ataques c/ desvantagem', () => executar(() => b.defesaTotal(u)), { off: !tem }));
      el.appendChild(btn('Correr', b.motivoNaoCorrer(u) || 'troca a ação por +' + b.deslHex(u) + ' hex', () => executar(() => b.correr(u)).then(() => { UI.modo = 'mover'; atualizar(); }), { off: !!b.motivoNaoCorrer(u) }));
      if (u.cond.preso) el.appendChild(btn('Escapar', 'CD 12', () => executar(() => b.escapar(u)).then(() => proximoOuFim()), { off: !tem }));
      el.appendChild(btn('Terminar vez', '', () => passarVez(u), { cls: 'fim' }));
    } else if (u && u.pj && !u.inconsciente && !u.cond.petrificado) {
      const aqs = b.ataquesDe(u), tem = u.acao;
      el.appendChild(btn('Mover', u.mov + ' hex', () => { UI.modo = 'mover'; dica('Clique num hexágono azul para mover.'); atualizar(); }, { on: UI.modo === 'mover', off: u.mov <= 0 }));
      aqs.forEach((a, i) => el.appendChild(btn('Atacar', a.nome, () => { UI.modo = 'atacar'; UI.atqIdx = i; dica('Clique num inimigo marcado em vermelho.'); atualizar(); }, { on: UI.modo === 'atacar' && (UI.atqIdx || 0) === i, off: !tem })));
      if (aqs[0] && aqs[0].modo === 'corpo') el.appendChild(btn('Investida', '+2 dano, CA −2', () => { UI.atqIdx = 0; UI.invOpts = []; UI.modo = 'invest'; dica('Escolha o alvo. Exige 4 hexágonos em linha reta.'); atualizar(); }, { on: UI.modo === 'invest', off: !tem || u.moveu }));
      { const nf = b.podeFugir(); el.appendChild(btn('Fugir', nf ? nf : 'sem XP nem tesouro', () => abrirFuga(), { off: !!nf })); }
      el.appendChild(btn('Manobra', 'empurrar, derrubar, agarrar, desarmar', () => abrirManobra(u), { on: UI.modo === 'manobra', off: !tem }));
      if (u.cond.agarrado) el.appendChild(btn('Livrar-se', 'ataque contra ataque', () => executar(() => b.livrarSe(u)).then(() => proximoOuFim()), { off: !tem }));
      if (u.agarrando) el.appendChild(btn('Soltar', 'sem gastar ação', () => executar(() => b.soltar(u))));
      b.armaNoChao(u).filter(i => i.id).forEach(i => el.appendChild(btn('Apanhar arma', i.nome + ' · metade do Deslocamento', () => executar(() => b.apanharArma(u, i)), { off: u.mov < Math.ceil(b.deslHex(u) / 2) || u.equip.arma !== 'desarmado' || (CC.ARMAS[i.id].mao === 2 && u.equip.esc !== 'nenhum') || !!u.cond.agarrado })));
      el.appendChild(btn('Atq. concentrado', 'crítico 18–20', () => { UI.atqIdx = 0; UI.modo = 'conc'; dica('Sem mover. Escolha o alvo.'); atualizar(); }, { on: UI.modo === 'conc', off: !tem || u.moveu }));
      { const pode = b.podeEsconder(u); el.appendChild(btn('Esconder-se', u.cond.oculto ? 'Oculto' : (pode ? 'Furtividade vs Percepção' : b.motivoNaoEsconder(u)), () => executar(() => b.esconder(u)).then(() => proximoOuFim()), { off: !pode })); }
      if (u.recarregando) el.appendChild(btn('Recarregar', 'a besta', () => executar(() => b.recarregar(u)).then(() => proximoOuFim()), { off: !tem }));
      if (u.cond.preso) el.appendChild(btn('Escapar', 'CD 12', () => executar(() => b.escapar(u)).then(() => proximoOuFim()), { off: !tem }));
      if (b.unidades.some(x => x.lado !== u.lado && x.hab && x.hab.olhar && b.naMesa(x))) el.appendChild(btn(u.cond.desviaOlhar ? 'Encarar' : 'Desviar o olhar', u.cond.desviaOlhar ? 'volta a ver o inimigo' : 'imune ao olhar; ataca c/ desv.', () => executar(() => b.desviarOlhar(u, !u.cond.desviaOlhar)), { on: !!u.cond.desviaOlhar }));
      el.appendChild(btn('Defesa total', 'ataques c/ desvantagem', () => executar(() => b.defesaTotal(u)), { off: !tem }));
      el.appendChild(btn('Correr', b.motivoNaoCorrer(u) || 'troca a ação por +' + b.deslHex(u) + ' hex', () => executar(() => b.correr(u)).then(() => { UI.modo = 'mover'; atualizar(); }), { off: !!b.motivoNaoCorrer(u) }));
      if (u.hab && u.hab.voo && !(u.hab.sucubo && u.aparencia === 'humana')) el.appendChild(u.alto ? btn('Descer', 'pousa; gasta todo o movimento', () => executar(() => b.descer(u)), { off: u.mov <= 0 }) : btn('Subir', 'só voadores o atingem em corpo a corpo; gasta todo o movimento', () => executar(() => b.subir(u)), { off: u.mov <= 0 }));
      if (u.pj && !u.forma && b.unidades.some(x => x.vivo && x.lado === u.lado && x.cond.sangrando && (x === u || b.dist(u, x) <= 1))) el.appendChild(btn('Estancar', 'Medicina CD 12 · você ou adjacente', () => { UI.modo = 'magia'; UI.magia = 'estancar'; UI.perg = null; dica('Estancar o sangramento: uma ação, Medicina CD 12 (sem maleta, com Desvantagem).'); atualizar(); }, { on: UI.modo === 'magia' && UI.magia === 'estancar', off: !tem }));
      if (u.cond.emChamas) el.appendChild(btn('Rolar ao chão', 'apaga o fogo', () => executar(() => b.rolarAoChao(u)), { off: !tem }));
      if (CC.CLASSES[u.classe].conj) {
        const lista = u.magias.filter(m => CC.MAGIAS[m] && !CC.MAGIAS[m].longa);
        if (lista.length <= 4) for (const m of lista) el.appendChild(botaoMagia(u, m));
        else {
          el.appendChild(btn('Grimório', lista.length + ' magias · ' + u.dados + 'd6', () => abrirGrimorio(u, lista), {}));
          if (UI.modo === 'magia' && !UI.perg && lista.includes(UI.magia)) el.appendChild(botaoMagia(u, UI.magia));
        }
      }
      if (u.pj && ['clerigo', 'mago'].includes(u.classe) && u.nivel >= 10) el.appendChild(btn(u.poderAtivo ? 'Desistir do poder' : (u.classe === 'clerigo' ? 'Poder Divino' : 'Poder Arcano'), u.usos.poder + ' uso(s); sucesso com 4, 5 ou 6', () => executar(() => b.poder(u)), { on: !!u.poderAtivo, off: !u.poderAtivo && !(u.usos.poder > 0) }));
      if (u.pj && u.classe === 'meioorc') el.appendChild(btn(u.cond.furia ? 'Encerrar Fúria' : 'Fúria', u.cond.furia ? 'sem gastar ação' : u.usos.furia + ' uso(s); sem gastar ação', () => executar(() => u.cond.furia ? b.encerrarFuria(u) : b.furia(u)), { off: !u.cond.furia && !(u.usos.furia > 0) }));
      if (u.pj && u.classe === 'paladino') el.appendChild(btn('Cura pelas Mãos', u.usos.curaMaos + ' uso(s)', () => { UI.modo = 'magia'; UI.magia = 'cura_maos'; UI.perg = null; dica(CC.MAGIAS.cura_maos.desc); atualizar(); }, { on: UI.modo === 'magia' && UI.magia === 'cura_maos', off: !tem || !(u.usos.curaMaos > 0) }));
      if (u.pj && u.classe === 'druida') el.appendChild(u.forma ? btn('Forma normal', 'deixa ' + u.forma.nome + '; sem gastar ação', () => executar(() => b.voltarForma(u))) : btn('Metamorfose', u.usos.metamorfose + ' uso(s)', () => abrirMeta(u), { off: !tem || !(u.usos.metamorfose > 0) }));
      if (u.elenco) {
        const cont = {}; u.elenco.inv.forEach(id => { if (id[0] === 'P' || id[0] === 'S') cont[id] = (cont[id] || 0) + 1; });
        for (const id in cont) {
          const it = CC.itemInfo(id);
          if (it.tipo === 'pocao') el.appendChild(u.classe === 'gnomo'
            ? btn('Dar poção', it.d.nome + (cont[id] > 1 ? ' ×' + cont[id] : '') + ' · ele ou aliado adjacente', () => { UI.modo = 'magia'; UI.magia = 'usar_pocao'; UI.perg = null; UI.pocao = id; dica(it.d.desc); atualizar(); }, { on: UI.modo === 'magia' && UI.magia === 'usar_pocao' && UI.pocao === id, off: !tem })
            : btn('Beber', it.d.nome + (cont[id] > 1 ? ' ×' + cont[id] : ''), () => executar(() => b.beber(u, id)).then(() => proximoOuFim()), { off: !tem }));
          else el.appendChild(btn('Ler', it.d.nome.replace('Pergaminho: ', '') + (cont[id] > 1 ? ' ×' + cont[id] : '') + (b.podeLer(u) && !b.maosLivres(u) ? ' · guarda o que empunha' : ''), () => { UI.modo = 'magia'; UI.magia = it.k; UI.perg = { id, s: it.n }; dica(it.d.desc); atualizar(); }, { on: UI.modo === 'magia' && UI.perg && UI.perg.id === id, off: !b.podeLer(u) || !!CC.MAGIAS[it.k].reacao }));
        }
      }
      if (u.pj && u.elenco) for (const k of Object.keys(CC.FRASCOS)) { const n = u.elenco.inv.filter(i => i === 'O:' + k).length; if (n) el.appendChild(btn('Arremessar ' + (k === 'jarro' ? 'jarro de água' : CC.OBJETOS[k].nome.toLowerCase()), (n > 1 ? '×' + n + ' · ' : '') + 'até 9 m · atinge 3 hexágonos · Reflexos anula', () => { UI.modo = 'magia'; UI.magia = 'arremessar'; UI.frasco = 'O:' + k; UI.perg = null; dica(CC.OBJETOS[k].desc + ' Escolha o hexágono; aliados na área também são atingidos.'); atualizar(); }, { on: UI.modo === 'magia' && UI.magia === 'arremessar' && UI.frasco === 'O:' + k, off: !tem })); }
      if (u.pj && b.mapa.luz === 'escuro' && (u.luz || b.fontesDe(u).length)) {
        if (u.luz) el.appendChild(btn('Apagar luz', CC.FONTES_LUZ[u.luz.chave].nome + ' acesa · sem gastar ação', () => executar(() => b.apagarLuz(u)), {}));
        else for (const k of b.fontesDe(u)) el.appendChild(btn('Acender ' + CC.FONTES_LUZ[k].nome.toLowerCase(), 'ilumina ' + (CC.FONTES_LUZ[k].raio * 1.5) + ' m · usa a ação · exige pederneira', () => executar(() => b.acenderLuz(u, k)).then(() => proximoOuFim()), { off: !tem || !CC.temObjeto(u.elenco, 'pederneira') }));
      }
      poderesPainel(b, u, el);
      if (b.armadilhas) {
        el.appendChild(btn('Procurar armadilhas', 'Investigação · área de 6 m', () => executar(() => b.procurarArmadilhas(u)).then(() => proximoOuFim()), { off: !u.acao }));
        for (const a of b.desarmaveis(u)) { const pode = CC.treinada(u, 'Ladinagem'); el.appendChild(btn('Desarmar ' + CC.ARMADILHAS[a.tipo].nome.toLowerCase(), pode ? 'Ladinagem CD ' + a.cd : 'só treinado em Ladinagem', () => executar(() => b.desarmarArmadilha(u, a.id)).then(() => proximoOuFim()), { off: !u.acao || !pode })); }
      }
      if (u.pj && u.elenco) el.appendChild(btn('Equipamento', 'guardar: sem ação · empunhar: gasta a ação', () => abrirEquip(u), {}));
      if (u.guardado && b.maosLivres(u)) el.appendChild(btn('Empunhar', 'volta às armas e ao escudo; sem gastar ação', () => executar(() => b.empunhar(u)), {}));
      el.appendChild(btn('Terminar vez', '', () => passarVez(u), { cls: 'fim' }));
    }
    el.appendChild(btn('Encerrar rodada ▶', 'passa a vez aos inimigos', () => encerrar(), { cls: 'fim', off: false }));
  }
  function poderesPainel(b, u, el) {
    const tem = u.acao;
    for (const P of b.poderesDe(u)) {
      if (P.tipo === 'magia') {
        const mg = CC.MAGIAS[P.m], perg = { poder: P.x.k, i: P.i, s: P.s || undefined };
        if (mg.reacao && !mg.livre && mg.reacao !== 'antes') continue;   // Guarda e Contramagia são perguntadas quando cabem
        const e = btn(mg.nome, P.x.nome + (P.n < 99 ? ' · ' + P.resta + ' uso(s)' : ''), () => {
          UI.palavra = null;
          const armar = () => { if (mg.alc === 0 || mg.imediato || mg.reacao === 'antes' && P.m === 'escudo_arcano') { executar(() => { if (!b.conjurar(u, P.m, u, perg, { palavra: UI.palavra })) dica('Não foi possível usar o item.'); }).then(() => proximoOuFim()); return; } UI.modo = 'magia'; UI.magia = P.m; UI.perg = perg; dica(mg.nome + ': escolha o alvo.'); atualizar(); };
          if (mg.opcoes) escolher(mg.nome + ': escolha', mg.opcoes, w => { UI.palavra = w; armar(); }); else armar();
        }, { on: UI.modo === 'magia' && UI.perg && UI.perg.poder === P.x.k && UI.magia === P.m, off: !tem || P.resta <= 0 || (mg.reacao === 'antes' && P.m === 'escudo_arcano') });
        e.title = CC.textoMagia(P.m); el.appendChild(e);
      } else if (P.tipo === 'ativo') el.appendChild(btn(P.a.nome, P.bloqueio || P.x.nome + ' · ' + P.resta + ' uso(s)', () => executar(() => b.usarPoder(u, P.x.k, P.a.id)).then(() => proximoOuFim()), { off: !tem || P.resta <= 0 || !!P.bloqueio }));
      else el.appendChild(btn('Soprar fogo', P.resta + ' uso(s) · cone de 4,5 m', () => { UI.modo = 'halito'; dica('Clique na direção do sopro.'); atualizar(); }, { on: UI.modo === 'halito', off: !tem }));
    }
    if (CC.emUso(u).some(x => x.dado) && !(u.usos.it_osvald >= 1)) el.appendChild(btn(u.cond.osvald ? 'Dado de Osvald: armado' : 'Usar o Dado de Osvald', 'rola de novo o próximo ataque que errar', () => { u.cond.osvald = !u.cond.osvald; atualizar(); }, { on: !!u.cond.osvald }));
    if (CC.emUso(u).some(x => x.refaz) && !u.usos.it_sigrun) el.appendChild(btn(u.cond.sigrun === false ? 'Estrela de Sigrun: guardada' : 'Estrela de Sigrun: pronta', 'refaz o próximo teste que falhar', () => { u.cond.sigrun = u.cond.sigrun === false; atualizar(); }, { on: u.cond.sigrun !== false }));
    if (u.acaoExtra && !u.acao) el.appendChild(btn('Ação adicional', 'Relâmpago Líquido', () => executar(() => b.acaoAdicional(u))));
  }
  function rodadaPainel() { const b = UI.b; $('rodada').innerHTML = b.fase ? '<b>Rodada ' + b.rodada + '</b><div>' + (b.fase === 'a' ? 'Sua vez' : 'Vez dos inimigos') + '</div>' : '<b>Preparação</b><div>Iniciativa pendente</div>'; }
  function atualizar() { rodadaPainel(); ordemPainel(); fichaPainel(); acoesPainel(); }

  /* ---------- fluxo ---------- */
  UI.atualizar = () => atualizar();
  function focar(u, k) { const o = UI.off; if (!u || !o) return; if (k) o.k = k; const c = UI.b.centro(u), p = raw(c.q, c.r); o.x = innerWidth / 2 - p.x * o.k; o.y = (innerHeight - 215) / 2 + 40 - p.y * o.k; }
  function selecionar(id) { UI.sel = id; UI.modo = 'mover'; UI.magia = null; UI.atqIdx = 0; dica(''); atualizar(); }
  function proximoOuFim() {
    const b = UI.b, pend = b.unidades.filter(u => u.pj && b.ativo(u) && (u.acao || u.mov > 0));
    if (!pend.length) { encerrar(); return; }
    const u = b.u(UI.sel); if (!u || !u.pj || !b.ativo(u)) selecionar(pend[0].id); else { UI.modo = 'mover'; UI.magia = null; atualizar(); }   // o personagem escolhido continua selecionado até o jogador escolher outro
  }
  // Terminar vez: passa a seleção ao próximo herói que ainda pode agir; sem nenhum, encerra a rodada.
  function passarVez(u) {
    if (UI.trava) return;
    u.acao = false; u.mov = 0;
    const b = UI.b, i = b.unidades.indexOf(u), fila = b.unidades.slice(i + 1).concat(b.unidades.slice(0, i));
    const prox = fila.find(x => x.pj && b.ativo(x) && (x.acao || x.mov > 0));
    if (prox) selecionar(prox.id); else encerrar();
  }
  async function encerrar() {
    const b = UI.b; if (UI.trava || b.fase !== 'a' || b.fim) return;
    for (const u of b.unidades) {
      if (!u.pj || !u.armaEsp || !b.ativo(u)) continue;
      const l = b.inimigos(u).filter(x => b.ativo(x) && b.dist(u, x) <= 10 && b.veAlvo(u, x)); if (l.length < 2) continue;
      UI.trava = true; atualizar();
      u.armaAlvo = await fazerEscolha({ tipo: 'um', u, titulo: 'Arma Espiritual de ' + u.nome + ': quem ela ataca?', ids: l.map(x => x.id) });
      UI.trava = false;
    }
    await executar(() => b.fimFase());
    await faseInimiga();
  }
  async function faseInimiga() {
    const b = UI.b;
    while (!b.fim && b.fase === 'i') {
      for (const u of b.ordemInimigos('i')) { if (b.fim) break; if (!b.ativo(u)) continue; await executarG(() => b.turnoInimigoG(u)); await esp(120); }
      if (b.fim) break;
      await executar(() => b.fimFase());
    }
    if (!b.fim && b.fase === 'a') { const s = b.u(UI.sel), p = (s && s.pj && b.ativo(s)) ? s : b.unidades.find(u => u.pj && b.ativo(u)); if (p) selecionar(p.id); }
    atualizar();
  }
  function fimBatalha() {
    const b = UI.b, v = b.fim === 'vitoria', fuga = b.fim === 'fuga';
    $('fimT').textContent = v ? 'Vitória' : fuga ? 'Fuga' : 'Derrota';
    const pjs = b.unidades.filter(u => u.pj && !u.ajudante), vivos = pjs.filter(u => u.vivo);
    if (v) {
      const xp = b.xpGanho(), n = Math.max(1, vivos.filter(x => x.elenco).length), ponto = UI.ponto, et = UI.etapa;
      const ultima = !!ponto && !ponto.livre && ponto.tesouro && et === (CC.progresso[ponto.id] || 0) && et === ponto.batalhas.length - 1;
      const bt = ponto && ponto.batalhas ? ponto.batalhas[et] : null, tab = (!!ponto && !ponto.livre && et === (CC.progresso[ponto.id] || 0) && bt) ? (bt.tesouro || (ultima ? ponto.tesouro : null)) : null;   // a tabela de tesouro vale na batalha que a define e na última
      b.rec = { xp, ultima, tesouro: tab ? CC.rolarTesouro(tab) : null };
      const t = b.rec.tesouro, nome = id => CC.itemInfo(id).d.nome;
      let s = 'Inimigos derrotados: ' + xp + ' XP no total, ' + Math.floor(xp / n) + ' XP para cada um dos ' + n + ' sobreviventes.';
      if (ponto && !ponto.livre) { const k = (CC.progresso[ponto.id] || 0) + 1; s += '<br>' + (ultima ? '<b>Aventura concluída.</b>' : (et === (CC.progresso[ponto.id] || 0) ? 'Batalha ' + k + ' de ' + ponto.batalhas.length + ' vencida. A próxima fica liberada no mapa.' : '')); }
      if (t) {
        s += '<br><br><b>' + 'Tesouro (tabela ' + (bt.tesouro || ponto.tesouro) + ', d% ' + t.d100 + ')' + '</b><br>Moedas: ' + t.moedas + ' mo.<br>Gemas e obras de arte: ' + t.nGemas + ' de ' + t.valorGema + ' mo (' + t.valorGemas + ' mo, vendidas na hora).';
        if (t.pergaminhos.length) s += '<br>Pergaminhos: ' + t.pergaminhos.map(nome).join(', ') + '.';
        if (t.pocoes.length) s += '<br>Poções: ' + t.pocoes.map(nome).join(', ') + '.';
        if (t.objetos && t.objetos.length) s += '<br><b style="color:#d9b8ff">Objetos encantados:</b> ' + t.objetos.map(nome).join(', ') + '.';
        s += '<br>Total: ' + t.total + ' mo e ' + t.total + ' XP. Cada um recebe ' + Math.floor(t.total / n) + ' mo e ' + Math.floor(t.total / n) + ' XP' + (t.total % n ? ' (as ' + (t.total % n) + ' mo que sobram ficam com o primeiro do grupo)' : '') + '.';
        const itens = t.pergaminhos.concat(t.pocoes, t.objetos || []), opcoes = vivos.filter(x => x.elenco).map(x => '<option value="' + x.elenco.id + '">' + x.nome + '</option>').join('');
        if (itens.length) s += '<br><br><b>Distribua os objetos:</b>' + itens.map((id, i) => '<div style="display:flex;gap:10px;align-items:center;margin-top:4px"><span style="flex:1">' + nome(id) + '</span><select class="distObj" data-i="' + i + '">' + opcoes + '</select></div>').join('');
      }
      const sobe = vivos.filter(x => x.elenco).map(x => { const e = x.elenco, xn = (e.xp || 0) + Math.floor((xp + (t ? t.total : 0)) / n), niv = CC.nivelPorXp(xn); return niv > e.nivel ? e.nome + ' alcança o nível ' + niv : null; }).filter(Boolean);
      if (sobe.length) s += '<br><br><b>' + sobe.join('<br>') + '.</b> Escolha o avanço na Ficha.';
      $('fimX').innerHTML = s + '<br><br>' + pjs.map(u => u.nome + ': ' + (u.vivo ? u.pv + '/' + u.pvMax + ' PV' + (u.inconsciente ? ' (inconsciente)' : '') : 'morto')).join('<br>');
    }
    else if (fuga) $('fimX').innerHTML = 'O grupo fugiu. Não há XP nem tesouro, e a batalha continua por vencer.<br><br>' + pjs.map(u => u.nome + ': ' + (u.vivo ? u.pv + '/' + u.pvMax + ' PV' + (u.inconsciente ? ' (inconsciente)' : '') : 'morto')).join('<br>');
    else $('fimX').innerHTML = b.log.slice(-1)[0] ? b.log.slice(-1)[0].txt : 'O grupo caiu.';
    // Derrota fora do teste do Bestiário é Game Over: o jogo salvo é apagado e só resta voltar ao título.
    const gameOver = !v && !fuga && !(UI.aventura && UI.aventura.teste);
    $('fimB').style.display = gameOver ? 'none' : '';
    $('fimM').textContent = gameOver ? 'Voltar ao título' : 'Voltar ao mapa';
    if (gameOver) { CC.apagarSalvo(); $('fimT').textContent = 'Game Over'; $('fimX').innerHTML += '<br><br>Nenhum aventureiro ficou de pé. O jogo salvo foi apagado.'; }
    UI.gameOver = gameOver;
    UI.novoPrincipal = null; $('fimM').disabled = false;
    const pr = pjs.find(u => u.principal);
    if ((v || fuga) && pr && !pr.vivo) {
      $('fimM').disabled = true;
      $('fimX').innerHTML += '<br><br><b>' + pr.nome + ', o personagem principal, morreu.</b> Escolha o novo personagem principal entre os sobreviventes:<div id="fimEsc" style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap"></div>';
      vivos.forEach(u => { const bt = document.createElement('button'); bt.className = 'btn'; bt.style.minWidth = '120px'; bt.textContent = u.nome + ' (' + NOMES_CL[u.classe] + ')';
        bt.onclick = () => { UI.novoPrincipal = u.elenco.id; $('fimM').disabled = false; $('fimEsc').querySelectorAll('button').forEach(x => x.style.outline = ''); bt.style.outline = '2px solid #ffd56b'; }; $('fimEsc').appendChild(bt); });
    }
    $('fim').style.display = 'flex';
  }
  // Consequências da vitória: os mortos saem do grupo e, se o principal morreu, o jogador escolhe o novo.
  function aplicarResultado() {
    const b = UI.b; if (!b || (b.fim !== 'vitoria' && b.fim !== 'fuga') || b.aplicado) return; b.aplicado = true;
    CC.guardarAjudantes(b);
    if (b.fim === 'vitoria') { // XP das criaturas e, na última batalha da aventura, o tesouro rolado (moedas e gemas valem ouro e XP); tudo dividido em partes iguais entre os sobreviventes
      const vivos = b.unidades.filter(u => u.pj && u.vivo && u.elenco).map(u => u.elenco), rec = b.rec || { xp: b.xpGanho(), tesouro: null };
      if (UI.ponto && !UI.ponto.livre) CC.registrarVitoria(UI.ponto, UI.etapa);
      const dist = [...document.querySelectorAll('#fimX select.distObj')].sort((a, b2) => a.dataset.i - b2.dataset.i).map(x => x.value);
      UI.relatorio = CC.aplicarRecompensa(vivos, rec.xp, rec.tesouro, dist);
    }
    b.gastarLuzes();
    b.unidades.filter(u => u.pj && u.vivo && u.elenco).forEach(u => CC.guardarEstado(u));
    b.unidades.filter(u => u.pj && !u.vivo && u.elenco).forEach(u => { u.elenco.mortoDias = 0; u.elenco.perdido = false; u.elenco.morto = true; u.elenco.principal = false; CC.grupoIds = CC.grupoIds.filter(id => id !== u.elenco.id); });
    if (UI.novoPrincipal) {
      CC.ELENCO.forEach(e => { e.principal = false; });
      const n = CC.ELENCO.find(e => e.id === UI.novoPrincipal); n.principal = true;
      CC.grupoIds = [n.id].concat(CC.grupoIds.filter(id => id !== n.id)); tvSel = null; fgSel = n.id;
    }
    if (b.fim === 'vitoria' && CC.recrutasLiberados) CC.gerarRecrutas(4);   // depois da primeira aventura concluída, a cada volta de batalha quatro aventureiros novos aparecem na Taverna
  }
  UI.fimBatalha = fimBatalha;   // gancho para testes
  function novaBatalha() {
    $('fim').style.display = 'none'; $('diario').innerHTML = '';
    CC.ELENCO.forEach(e => { e.trabalhou = false; });   // novo combate: o Trabalho volta a ficar disponível
    UI.b = (UI.aventura || CC.AVENTURAS[0]).nova(); UI.b.escolheDardos = true; UI.b.escolheLinha = true; UI.b.escolheAlvos = true; UI.sel = null; UI.modo = 'mover'; UI.rx = {}; UI.vis = {}; UI.pvVis = {};
    UI.b.porAjudantes(); UI.b.eventos.length = 0; $('fimB').style.display = UI.aventura && UI.aventura.encontro ? 'none' : '';
    ajustar();
    const b = UI.b; selecionar(b.unidades[0].id);
    b.luzInicial(); for (const e of b.eventos.splice(0)) if (e.tipo === 'log') addLog(e.txt, e.cls);
    const o = $('ini'); o.style.display = 'flex'; $('iniT').textContent = ''; $('iniB').style.display = '';
    addLog('Os heróis tomam posição. Role a iniciativa para começar.', 'info');
  }
  async function rolarIni() {
    const b = UI.b; if (b.fase || UI.trava) return;
    $('iniB').style.display = 'none';
    const r = b.rolarIniciativa();
    $('iniT').innerHTML = 'Heróis <b>' + r.a + '</b> &nbsp;×&nbsp; Inimigos <b>' + r.i + '</b><br>' + (b.ordem[0] === 'a' ? 'Os heróis agem primeiro.' : 'Os inimigos agem primeiro.');
    for (const e of b.eventos.splice(0)) if (e.tipo === 'log') addLog(e.txt, e.cls);
    await esp(1700);
    $('ini').style.display = 'none';
    b.novaRodada(); for (const e of b.eventos.splice(0)) if (e.tipo === 'log') addLog(e.txt, e.cls);
    atualizar();
    if (b.fase === 'i') faseInimiga(); else { const s = b.u(UI.sel), p = (s && s.pj && b.ativo(s)) ? s : b.unidades.find(x => x.pj && b.ativo(x)); if (p) selecionar(p.id); }
  }
  $('iniB').onclick = rolarIni;

  /* ---------- entrada ---------- */
  function pos(e) { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function unidadeEm(c) { return (UI.b.quemOcupa(c.q, c.r)) || UI.b.unidades.find(u => u.pos && !u.vivo && UI.b.cels(u).some(x => x.q === c.q && x.r === c.r)); }
  cv.addEventListener('mousemove', e => {
    const p = pos(e), c = px2cel(p.x, p.y); UI.hover = c; UI.ponteiro = p;
    const t = $('tip'); let u = UI.b && UI.b.quemOcupa(c.q, c.r); if (u && !u.pj && u.lado !== 'a' && !UI.b.visivelAoGrupo(u)) u = null;
    const terr = UI.b && (UI.b.mapa.cel.get(K(c.q, c.r)) || {}).barreira ? null : UI.b && UI.b.tipoCel(c.q, c.r), TERR = { lama: '<b>Terreno difícil (lama)</b><br>Sair deste hexágono custa o dobro do movimento. Não há Investida através dele. Quem voa não é afetado.', agua: '<b>Água (terreno difícil)</b><br>Sair deste hexágono custa o dobro do movimento, e não há Investida através dele. Quem entra fica <b>Encharcado</b>: sofre o dobro de dano Frio e Elétrico e não pode ficar Em Chamas (a água apaga o fogo). Nadadores e o Druida do 2º nível em diante não pagam o dobro, mas se molham. Quem voa ou anda sobre as águas não é afetado.', pedra: '<b>Plataforma de rocha (3 m)</b><br>Subir: 3 hexágonos de movimento e teste de Atletismo CD 10 (falhando, perde o resto do movimento); descer: 3 hexágonos. Corpo a corpo entre alturas exige alcance de 4,5 m. Atacar de cima dá +2 e de baixo, −2. Bloqueia a visão de quem está no chão. Quem voa passa por cima.' };
    const sel = UI.sel && UI.b && UI.b.u(UI.sel);
    const tx = terr === 'pedra' && sel && !u && UI.modo === 'mover' && !sel.alto && UI.b.nivel(sel) === 0 ? (UI.b.sobeSemTeste(sel) ? sel.nome + ' sobe sem teste.' : 'Chance de ' + sel.nome + ' subir: <b>' + Math.round(UI.b.chanceSubir(sel) * 100) + '%</b>') : '';
    if (u || TERR[terr] || tx) { t.style.display = 'block'; t.style.left = Math.min(innerWidth - 270, p.x + 16) + 'px'; t.style.top = (p.y + 12) + 'px'; t.innerHTML = (u ? tipDe(u) : '') + (u && (TERR[terr] || tx) ? '<hr style="border:0;border-top:1px solid #6a5a3a;margin:5px 0">' : '') + (TERR[terr] || '') + (tx ? '<br>' + tx : ''); } else t.style.display = 'none';
  });
  cv.addEventListener('mouseleave', () => { $('tip').style.display = 'none'; UI.hover = null; UI.ponteiro = null; });
  function chanceAcerto(u, x, atq, o) {
    const b = UI.b, v = b.vantagens(u, x, atq), alt = b.modAltura(u, x); const bonus = atq.bonus + (atq.modo === 'corpo' && b.flanqueado(u, x) ? 2 : 0) + alt;
    const need = b.ca(x, u) - bonus; let p = Math.min(1, Math.max(.05, (21 - need) / 20));
    const adv = v.adv.length && !v.dis.length, dis = v.dis.length && !v.adv.length;
    if (adv) p = 1 - (1 - p) * (1 - p); if (dis) p = p * p;
    if (x.inconsciente && atq.modo === 'corpo') p = 1;
    return { p, adv, dis, alt };
  }
  /* Todas as condições que afetam a criatura, escritas por extenso (o marcador sobre a cabeça aparece entre parênteses). */
  function condicoes(u) {
    const c = u.cond || {}, b = UI.b, L = [], add = (mk, nome, ef) => L.push((mk ? mk + ' ' : '') + '<b>' + nome + '</b>: ' + ef);
    if (u.inconsciente) add('💤', 'Inconsciente', 'com 0 PV, não age. Novo dano exige teste de Fortitude para não morrer.');
    if (u.alto) add('', 'No ar', 'só criaturas que também voam o atingem em corpo a corpo, e ele só ataca em corpo a corpo quem está à mesma altura.');
    if (c.invisivel) add('👁', 'Invisível', 'os inimigos não o veem. A invisibilidade termina quando ele ataca, conjura ou fala' + (c.invisivel.s >= 3 ? ' (com 3 ou mais sucessos, só até o fim da vez dele).' : '.'));
    else if (c.oculto) add('👁', 'Oculto', 'os inimigos não o veem. Deixa de estar oculto ao atacar ou ao ser descoberto. No começo da vez dos inimigos, quem estiver à vista deles e fora da cobertura é visto, e quem estiver em cobertura passa por um teste de Percepção; ataca com Vantagem enquanto oculto.');
    if (c.repelido) add('↔', 'Repelido', 'no começo da vez, usa todo o movimento para se afastar do dragão; a ação continua disponível.');
    if (c.sonoGas) add('💤', 'Sono', 'Inconsciente até o fim do efeito ou até sofrer dano.');
    if (c.envenenado) add('☠', 'Envenenado', 'ataca e faz testes de perícia com Desvantagem. Um antídoto ou a magia Neutralizar Veneno encerram a condição.');
    if (c.doente) add('🤢', 'Doente (' + c.doente.nome + ')', 'Fortitude −10, testes de perícia com Desvantagem, só recupera PV por magia ou poção. ' + c.doente.efeito + ' Dura ' + c.doente.dias + ' dia(s); um teste de Medicina (CD 12) ou um antídoto o encerra.');
    if (u.licantropia) add('', 'Licantropia (' + u.licantropia.tipo + ')', 'infectado pela mordida; não sente nada até a primeira lua cheia. Só Quebrar a Maldição ou acônito com Medicina (CD 14), na primeira hora, curam.');
    if (u.aspecto) add('', 'Forma ' + ({ humana: 'humana', hibrida: 'híbrida', rato: 'de rato' }[u.aspecto]), 'Mudança de forma é uma ação. A Mordida só existe nas formas híbrida e de rato; a arma, nas três.');
    if (u.convocando) add('', 'Convocando', u.convocando.n + ' ratos chegam no início da próxima vez dele, a até 9 m.');
    else if (u.hab && u.hab.convocacao) add('', 'Convocação', u.usosConv > 0 ? '1 uso por dia disponível.' : 'o uso do dia já foi gasto.');
    if (c.preso) add('🕸', 'Preso', 'deslocamento zero, ataca com Desvantagem e os ataques contra ele têm Vantagem. Tenta se soltar no início da vez (Fortitude) ou gasta a ação para escapar.');
    if (c.agarrado) add('', 'Agarrado', 'efeitos de Preso; só se livra com a ação Livrar-se.');
    if (c.petrificado) add('🗿', 'Petrificado', 'virou pedra: não age nem se move.');
    if (c.paralisado) add('', 'Paralisado', 'não age nem se move; ataques corpo a corpo contra ele acertam e são críticos.');
    if (c.lento) add('🐌', 'Lento', 'deslocamento pela metade e não pode correr' + (c.lento.rodadas ? ' (' + c.lento.rodadas + ' rodada(s))' : '') + '. Um novo olhar do basilisco o petrifica.');
    if (c.caido) add('⤓', 'Caído', 'ataca com Desvantagem; ataques corpo a corpo contra ele têm Vantagem e à distância, Desvantagem. Levantar-se custa metade do deslocamento.');
    if (c.cego) add('', 'Cego', 'ataca com Desvantagem, os ataques contra ele têm Vantagem e o deslocamento cai pela metade.');
    if (c.surdo) add('', 'Surdo', 'não ouve nada' + '.');
    if (c.assustado) add('', 'Assustado', 'ataca com Desvantagem enquanto vir a fonte do medo e não pode se aproximar dela.');
    if (c.apavorado) add('', 'Apavorado', 'deve se afastar da fonte do medo e não pode atacar nem conjurar.');
    if (c.ordem) add('', 'Sob ordem', 'cumprirá a palavra "' + c.ordem + '" na próxima vez dele.');
    if (c.santuario) add('', 'Santuário', 'quem tenta atacá-lo faz Vontade e, falhando, perde a ação. Acaba se ele atacar ou conjurar magia ofensiva.');
    if (c.protecao) add('', 'Proteção', '+2 de CA contra mortos-vivos e criaturas malignas' + (c.protecao.res ? ', +10 nas resistências contra eles' : '') + (c.protecao.imune ? ', imune a enfeitiçar e possessão por eles' : '') + '.');
    if (c.escudoArc) add('', 'Escudo Arcano', '+' + c.escudoArc.bonus + ' de CA' + (c.escudoArc.ate === 'vez' ? ' contra todos os ataques até o início da próxima vez dele.' : ' contra este ataque.'));
    if (c.sangrando) add('', 'Sangrando', 'perde ' + (+c.sangrando || 1) + ' PV no fim de cada vez dele. Estancar exige uma ação e Medicina CD 12; qualquer cura mágica encerra.');
    if (c.encharcado) add('💧', 'Encharcado', 'vulnerável a dano Frio e Elétrico (o dobro); não pode ficar Em Chamas. Seca num descanso longo ou numa viagem.');
    if (c.emChamas) add('🔥', 'Em chamas', 'sofre 1d6 de fogo a cada rodada. Gasta a ação para rolar no chão e apagar o fogo (fica Caído).');
    if (c.semCura) add('', 'Sem cura', 'não recupera PV por ora.');
    if (c.enfeiticado) { const q = b.unidades.find(x => x.id === c.enfeiticado.por); add('💗', 'Enfeitiçado' + (q ? ' por ' + q.nome : ''), 'não pode atacar nem prejudicar quem o enfeitiçou.'); }
    if (c.desviaOlhar) add('🙈', 'Desvia o olhar', 'ataca com Desvantagem, mas não é afetado pelo Olhar petrificante.');
    if (c.defesaTotal) add('🛡', 'Defesa total', 'os ataques contra ele têm Desvantagem até a próxima vez dele.');
    if (c.investida) add('', 'Investida', 'CA −2 até a próxima vez dele.');
    if (c.furia) add('', 'Fúria', 'soma um dado extra ao dano corpo a corpo e a CA cai 2.');
    if (c.bencaoBraco) add('✦', 'Bênção do Braço', '+' + c.bencaoBraco.valor + ' nos ataques (' + c.bencaoBraco.rodadas + ' rodada(s)).');
    if (c.bencaoFort) add('', 'Bênção da Fortaleza', '+' + c.bencaoFort.valor + ' de CA (' + c.bencaoFort.rodadas + ' rodada(s)).');
    if (c.peleDura) add('', 'Pele Dura', '+' + c.peleDura + ' de CA.');
    if (c.espelho) add('', 'Espelho Falso', c.espelho + ' cópia(s): cada acerto contra ele destrói uma cópia em vez de feri-lo.');
    if (c.atordoado) add('', 'Atordoado', 'não age nem usa reações.');
    if (c.fedor) add('', 'Nauseado', 'ataca com Desvantagem por causa do fedor.');
    if (c.engolido) add('', 'Engolido', 'está dentro da criatura e sofre dano a cada rodada; só ataca quem o engoliu.');
    if (c.esporos) add('', 'Esporos', 'sofre os efeitos dos esporos.');
    if (c.fraqueza) add('', 'Enfraquecido', 'perdeu força e causa menos dano.');
    if (c.fascinado) add('💫', 'Fascinado', 'não age. Sofrer dano encerra a condição.');
    if (c.confuso) add('💫', 'Confuso', 'no começo da vez, rola 1d6 para saber se fica parado, anda ao acaso ou ataca a criatura mais próxima.');
    if (c.sugestao) add('', 'Sugestão', 'segue a sugestão recebida e não luta.');
    if (c.marionete) add('', 'Marionete', 'o conjurador controla o corpo dele.');
    if (c.polimorfo) add('', 'Polimorfo', 'transformado em um animal inofensivo: não ataca nem conjura.');
    if (c.levita) add('', 'Levitando', 'está no ar por magia.');
    if (c.escalando) add('', 'Atravessa rochas', 'move-se sobre pedra sem teste.');
    if (c.passoRapido) add('', 'Passo Rápido', 'deslocamento dobrado e ignora terreno difícil.');
    if (c.pelePedra) add('', 'Pele de Pedra', 'sofre metade do dano de Contusão, Cortante e Perfurante.');
    if (c.resisteTipo) add('', 'Resistência', 'sofre metade do dano de ' + c.resisteTipo.tipo + '.');
    if (c.tempera) add('', 'Têmpera', 'sofre metade do dano de Fogo e Frio.');
    if (c.aumentado) add('', 'Aumentado', 'uma categoria de tamanho acima.');
    if (c.reduzido) add('', 'Reduzido', 'uma categoria de tamanho abaixo.');
    if (c.vestes) add('', 'Vestes de Chamas', 'quem o atinge corpo a corpo sofre fogo.');
    if (c.chama) add('', 'Chama Perpétua', 'arma envolta em chamas.');
    if (c.consagrada) add('', 'Arma Consagrada', 'a arma conta como mágica.');
    if (c.menteLivre) add('', 'Mente Livre', 'imune a medo e encantamento.');
    if (u.vidaExtra > 0) add('', 'Vida Extra', u.vidaExtra + ' PV temporários.');
    if (u.resguardo) add('', 'Resguardo', 'absorve ' + u.resguardo.pv + ' de dano de ' + u.resguardo.tipo + '.');
    if (u.sust) add('', 'Sustentando', (CC.MAGIAS[u.sust.tipo] || {}).nome || u.sust.tipo);
    if (u.forma) add('', 'Metamorfose', 'está na forma de ' + u.forma.nome + '.');
    return L;
  }
  function tipDe(u) {
    const b = UI.b; let h = '<b>' + u.nome + '</b> — ' + (u.tipoTxt || '') + '<br>PV ' + u.pv + '/' + u.pvMax + ' · CA ' + b.ca(u) + (u.inconsciente ? '<br><i>Inconsciente</i>' : '');
    const alc = b.alcanceCorpo(u); if (alc) h += '<br>' + (u.tamanho || 'Médio') + ' · alcance corpo a corpo ' + String(alc * 1.5).replace('.', ',') + ' m (' + alc + ' hex)';
    if (b.nivel(u) === 2) h += '<br>Sobre a plataforma (3 m de altura)';
    const s = UI.sel && b.u(UI.sel);
    if (s && s.lado !== u.lado && b.fase === 'a' && (UI.modo === 'atacar' || UI.modo === 'conc' || UI.modo === 'invest')) {
      const a = b.ataquesDe(s)[UI.atqIdx || 0]; if (a) { const r = chanceAcerto(s, u, a); h += '<br>Chance de acerto: <b>' + Math.round(r.p * 100) + '%</b>' + (r.adv ? ' (vantagem)' : r.dis ? ' (desvantagem)' : '') + (r.alt ? ' · altura ' + (r.alt > 0 ? '+2' : '−2') : ''); }
    }
    if (s && s.lado !== u.lado && b.fase === 'a' && UI.modo === 'manobra' && !b.podeManobra(s, u, UI.manTipo)) h += '<br>Chance de vencer a disputa: <b>' + Math.round(b.chanceDisputa(s, u) * 100) + '%</b>';
    const cds = condicoes(u); if (cds.length) h += '<div style="margin-top:5px;padding-top:4px;border-top:1px solid #6a5a3a"><b>Condições</b>' + cds.map(x => '<br>' + x).join('') + '</div>';
    if (/Amaldiçoad/.test(u.tipoTxt || '')) h += '<br><i>Amaldiçoado: imune a dano Contusão, Cortante e Perfurante, salvo de armas de prata</i>';
    if (u.hab && u.hab.sucubo) h += '<br><i>' + (u.aparencia === 'humana' ? 'Forma humana (sem asas nem garras)' : 'Forma verdadeira (voa)') + '</i>';
    if (!u.pj && u.habilidades && u.habilidades !== 'Nenhuma.') h += '<br><small>' + u.habilidades + '</small>';
    return h;
  }
  cv.addEventListener('click', e => {
    if (UI.arrastou) { UI.arrastou = false; return; }
    if (UI.pick) { const q = pos(e), k = px2cel(q.x, q.y); if (k) UI.pick.clique(k); return; }
    const b = UI.b; if (!b || UI.trava || b.fim || b.fase !== 'a') return;
    const p = pos(e), c = px2cel(p.x, p.y), alvoU = unidadeEm(c);
    const u = UI.sel && b.u(UI.sel);
    // selecionar herói
    if (alvoU && alvoU.pj && alvoU.id !== UI.sel && !alvoU.inconsciente && UI.modo !== 'magia') return selecionar(alvoU.id);
    if (!u || !u.pj || u.inconsciente) return;
    if (UI.modo === 'mover') { const no = b.alcance(u).get(K(c.q, c.r)); if (no && no.custo > 0) executar(() => b.mover(u, no.pos)).then(() => { UI.modo = 'mover'; atualizar(); }); return; }
    if (UI.modo === 'atacar' || UI.modo === 'conc') {
      if (!alvoU || alvoU.lado === u.lado) return;
      const a = b.ataquesDe(u)[UI.atqIdx || 0]; if (b.podeAtacar(u, alvoU, a)) { dica('Alvo fora de alcance ou sem visão.'); return; }
      executar(() => { if (UI.modo === 'conc') u.mov = 0; b.atacar(u, alvoU, a, { concentrado: UI.modo === 'conc' }); }).then(() => { UI.modo = 'mover'; proximoOuFim(); }); return;
    }
    if (UI.modo === 'manobra') {
      if (!alvoU || alvoU.lado === u.lado) return;
      const er = b.podeManobra(u, alvoU, UI.manTipo); if (er) { dica('Manobra impossível: ' + er + '.'); return; }
      executar(() => b.manobra(u, alvoU, UI.manTipo)).then(() => { UI.modo = 'mover'; proximoOuFim(); }); return;
    }
    if (UI.modo === 'invest') {
      if (!alvoU || alvoU.lado === u.lado) return;
      const ops = b.investidaPara(u, alvoU); if (!ops.length) { dica('Sem trajeto reto de 4 hexágonos até esse alvo.'); return; }
      const a = b.ataquesDe(u)[0], esc = ops.sort((x, y) => x.custo - y.custo)[0];
      executar(() => b.investir(u, alvoU, a, esc)).then(() => { UI.modo = 'mover'; proximoOuFim(); }); return;
    }
    if (UI.modo === 'halito') { const mira = miraCone(u, p); if (mira) executar(() => b.soprarHalito(u, mira)).then(() => { UI.modo = 'mover'; proximoOuFim(); }); return; }
    if (UI.modo === 'magia') {
      const mg = UI.magia === 'arremessar' ? { alvo: 'ponto' } : CC.MAGIAS[UI.magia]; let alvo = null;
      if (UI.magia === 'arremessar') { const fid = UI.frasco; executar(() => { if (!b.arremessarFrasco(u, fid, c)) dica('Não foi possível arremessar (alcance de 9 m, hexágono livre e linha reta).'); }).then(() => { UI.modo = 'mover'; UI.magia = null; proximoOuFim(); }); return; }
      if (CC.CONES[UI.magia]) alvo = miraCone(u, p); else if (mg.alvo === 'ponto') alvo = c; else if (alvoU && (mg.qualquer || (mg.alvo === 'inimigo') === (alvoU.lado !== u.lado)) && alvoU.vivo && (alvoU.lado === u.lado || b.visivelAoGrupo(alvoU))) alvo = alvoU;
      if (!alvo) return;
      const m = UI.magia;
      executar(() => { if (m === 'cura_maos' ? !b.curaMaos(u, alvo) : m === 'estancar' ? !b.estancar(u, alvo) : m === 'usar_pocao' ? !b.beber(u, UI.pocao, alvo) : !b.conjurar(u, m, alvo, UI.perg, { palavra: UI.palavra })) { dica('Não foi possível conjurar (alcance, visão ou mãos).'); } }).then(() => { UI.modo = 'mover'; UI.magia = null; UI.perg = null; proximoOuFim(); });
    }
  });
  cv.addEventListener('contextmenu', e => { e.preventDefault(); UI.modo = 'mover'; UI.magia = null; dica(''); atualizar(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') { UI.modo = 'mover'; UI.magia = null; dica(''); atualizar(); } if (e.key === 'Enter' && !UI.trava) encerrar(); });

  const MANOBRAS = [['empurrar', 'Empurrar', 'O alvo recua 3 m, na direção oposta à sua.'], ['derrubar', 'Derrubar', 'O alvo fica Caído.'], ['agarrar', 'Agarrar', 'O alvo fica Agarrado (Deslocamento zero) e você pode arrastá-lo. Exige uma mão livre.'], ['desarmar', 'Desarmar', 'A arma do alvo cai no espaço dele. Apanhá-la custa metade do Deslocamento.']];
  function abrirFuga() {
    $('fug').style.display = 'flex';
  }
  $('fugN').onclick = () => { $('fug').style.display = 'none'; };
  $('fugS').onclick = () => { $('fug').style.display = 'none'; executar(() => UI.b.fugir()); };
  function abrirManobra(u) {
    const b = UI.b;
    $('manL').innerHTML = MANOBRAS.map(m => { const pode = b.unidades.some(x => x.lado !== u.lado && b.naMesa(x) && !b.podeManobra(u, x, m[0])); return '<div class="f' + (pode ? '' : ' off') + '" data-t="' + m[0] + '"><span><b>' + m[1] + '</b><br><small>' + m[2] + '</small></span><span><small>' + (pode ? 'há alvo ao alcance' : 'sem alvo possível') + '</small></span></div>'; }).join('');
    $('manL').querySelectorAll('.f').forEach(f => f.onclick = () => { if (f.classList.contains('off')) return; $('man').style.display = 'none'; UI.modo = 'manobra'; UI.manTipo = f.dataset.t; dica('Escolha o inimigo adjacente marcado em laranja. Ataque contra ataque: se vencer, o efeito acontece; empate vale para o alvo.'); atualizar(); });
    $('man').style.display = 'flex';
  }
  $('manX').onclick = () => { $('man').style.display = 'none'; };
  function abrirMeta(u) {
    $('metaL').innerHTML = CC.formasDruida(u.nivel).map(m => '<div class="f" data-id="' + m.id + '"><span>' + m.nome + ' <small>' + m.tamanho + ' · ' + m.desl_m + ' m</small></span><span><small>CA ' + m.ca + ' · ' + (m.ataques.length ? '' : 'não ataca') + m.ataques.map(a => a.nome + ' ' + (a.n > 1 ? '(' + a.n + ') ' : '') + (a.bonus >= 0 ? '+' : '') + a.bonus + ' ' + a.dano).join('; ') + '</small></span></div>').join('');
    $('metaL').querySelectorAll('.f').forEach(f => f.onclick = () => { $('meta').style.display = 'none'; executar(() => UI.b.metamorfose(u, f.dataset.id)); });
    $('meta').style.display = 'flex';
  }
  $('metaX').onclick = () => { $('meta').style.display = 'none'; };
  function abrirEquip(u) {
    const b = UI.b, e = u.elenco, q = u.equip, esp = [];
    const dois = q.arma !== 'desarmado' && CC.ARMAS[q.arma].mao === 2;
    const slot = (rot, txt, espaco, tem) => '<div class="f"><span>' + rot + ': ' + txt + '</span>' + (tem ? '<button class="bt mini" data-g="' + espaco + '"' + (u.guardado ? ' disabled' : '') + '>Guardar (sem ação)</button>' : '') + '</div>';
    let h = slot('Mão direita', q.arma === 'desarmado' ? 'desarmado' : CC.ARMAS[q.arma].nome + (dois ? ' (duas mãos)' : ''), 'D', q.arma !== 'desarmado');
    h += slot('Mão esquerda', dois ? 'ocupada' : q.arma2 ? CC.ARMAS[q.arma2].nome : q.esc !== 'nenhum' ? CC.ESCUDOS[q.esc].nome : 'livre', 'E', !dois && (q.arma2 || q.esc !== 'nenhum'));
    h += '<div style="margin:10px 0 4px;color:#bda97f">Mochila (empunhar gasta a ação' + (u.acao ? '' : '; sem ação disponível') + ')</div>';
    const itens = e.inv.map((id, i) => ({ id, i, it: CC.itemInfo(id) })).filter(x => x.it.tipo === 'arma' || x.it.tipo === 'escudo');
    h += itens.length ? itens.map(x => {
      const er = CC.podeUsar(u.classe, x.id), off = (!u.acao || er || u.guardado) ? ' disabled title="' + (er || (u.guardado ? 'Empunhe de novo antes' : 'Sem ação')) + '"' : '', d = x.it.d;
      const info = x.it.oculto ? '' : x.it.tipo === 'arma' ? d.dano + (d.mao === 2 ? ' · 2 mãos' : '') : '+' + d.ca + ' CA';
      const bts = x.it.tipo === 'arma' && d.mao === 1 ? '<button class="bt mini" data-e="' + x.id + '" data-l="D"' + off + '>Mão D</button><button class="bt mini" data-e="' + x.id + '" data-l="E"' + off + '>Mão E</button>' : '<button class="bt mini" data-e="' + x.id + '"' + off + '>Empunhar</button>';
      return '<div class="f"><span>' + d.nome + ' <small>' + info + (er ? ' · classe não usa' : '') + '</small></span><span>' + bts + '</span></div>';
    }).join('') : '<div style="color:#7a6a52;padding:6px">Nenhuma arma ou escudo na mochila.</div>';
    $('equipL').innerHTML = h;
    $('equipL').querySelectorAll('[data-g]').forEach(x => x.onclick = () => executar(() => b.guardarItem(u, x.dataset.g)).then(() => { atualizar(); abrirEquip(u); }));
    $('equipL').querySelectorAll('[data-e]').forEach(x => x.onclick = () => { $('equip').style.display = 'none'; executar(() => b.equiparItem(u, x.dataset.e, x.dataset.l)).then(() => { UI.modo = 'mover'; proximoOuFim(); }); });
    $('equip').style.display = 'flex';
  }
  $('equipX').onclick = () => { $('equip').style.display = 'none'; };

  /* ---------- navegação entre telas ---------- */
  const NOMES_TELA = ['titulo', 'selecao', 'cidade', 'taverna', 'ferraria', 'estalagem', 'templo', 'mundo'];
  let telaAtual = 'titulo';
  function marcarNivel() { const p = CC.grupoIds.some(id => { const e = CC.ELENCO.find(x => x.id === id); return e && !e.morto && CC.nivelPendente(e) > 0; }); $('btnFicha').textContent = p ? 'Ficha ●' : 'Ficha'; }
  function mostrar(t) {
    telaAtual = t;
    NOMES_TELA.forEach(id => { $(id).style.display = 'none'; });
    $('fim').style.display = 'none'; $('ini').style.display = 'none'; $('fichaG').style.display = 'none';
    if (t !== 'batalha') $(t).style.display = (t === 'mundo' || t === 'titulo' || t === 'selecao') ? 'flex' : 'block';
    $('camera').style.display = t === 'batalha' ? 'flex' : 'none';
    $('btnFicha').style.display = (t === 'titulo' || t === 'selecao') ? 'none' : 'block';
    marcarNivel();
    if (UI.aoMostrar) UI.aoMostrar(t);
  }

  /* ---------- mapa de Edrath ---------- */
  const mundo = $('mundo'); let pontoSel = null;
  function desenharPinos() {
    $('pinos').innerHTML = (UI.trilhas ? UI.trilhas() : '') + CC.PONTOS.map(p => '<g class="pino' + (pontoSel === p ? ' sel' : '') + '" data-id="' + p.id + '" transform="translate(' + p.x + ' ' + p.y + ')"><g class="esc"><circle class="o" r="11"/><circle r="4" fill="#f2dfae"/><text x="17" y="5">' + p.nome + '</text></g></g>').join('');
    if (UI.mapa) UI.mapa.atualizar();
    $('pinos').querySelectorAll('.pino[data-id]').forEach(g => g.onclick = () => { pontoSel = CC.PONTOS.find(p => p.id === g.dataset.id); UI.ponto = pontoSel; UI.aventura = null; UI.etapa = null; $('viajar').disabled = true; desenharPinos(); listaAventuras(); });
  }
  function listaAventuras() {
    $('avens').innerHTML = ''; $('listaT').textContent = pontoSel ? pontoSel.nome : 'Aventuras Disponíveis';
    $('listaSub').textContent = pontoSel ? (pontoSel.nivel ? 'Para o nível ' + pontoSel.nivel + '. ' : '') + (CC.diasAte(pontoSel.id) ? 'A ' + CC.diasAte(pontoSel.id) + ' dia(s) de trilha daqui. ' : '') + pontoSel.resumo : 'Selecione um ponto no mapa.';
    if (!pontoSel) return;
    pontoSel.batalhas.forEach((a, i) => {
      const lib = CC.batalhaLiberada(pontoSel, i), venc = CC.batalhaVencida(pontoSel, i);
      const d = document.createElement('div'); d.className = 'aven' + (UI.aventura === a ? ' sel' : '') + (lib ? '' : ' trav');
      d.innerHTML = '<b>' + a.nome + (venc ? ' ✔' : lib ? '' : ' 🔒') + '</b><span>' + a.resumo + (venc ? ' (vencida)' : lib ? '' : ' (vença a batalha anterior)') + '</span>';
      if (lib) d.onclick = () => { UI.aventura = a; UI.etapa = i; listaAventuras(); $('viajar').disabled = false; };
      $('avens').appendChild(d);
    });
  }
  $('viajar').onclick = () => {
    if (!UI.aventura) return;
    const bl = CC.bloqueiosDoGrupo(), entrar = () => { mostrar('batalha'); novaBatalha(); };
    if (!bl.length) return entrar();
    $('avbL').innerHTML = bl.map(x => '<div class="f" style="cursor:default"><b>' + x.nome + '</b><br><small>' + x.itens.join('<br>') + '</small></div>').join('');
    $('avb').style.display = 'flex';
    $('avbSim').onclick = () => { $('avb').style.display = 'none'; entrar(); };
    $('avbNao').onclick = () => { $('avb').style.display = 'none'; };
  };
  function voltarMapa() { UI.aventura = null; UI.etapa = null; $('viajar').disabled = true; desenharPinos(); listaAventuras(); mostrar('mundo'); }
  $('fimM').onclick = () => { if (UI.gameOver) { location.reload(); return; } aplicarResultado(); voltarMapa(); };
  $('fimB').textContent = 'Repetir batalha'; $('fimB').onclick = () => { novaBatalha(); };

  /* ---------- Taverna ---------- */
  const NOMES_ATR = CC.NOMES_ATR;
  const NOMES_CL = { guerreiro: 'Guerreiro', clerigo: 'Clérigo', mago: 'Mago', ladrao: 'Ladrão', anao: 'Anão', elfo: 'Elfo', halfling: 'Halfling', gnomo: 'Gnomo', paladino: 'Paladino', druida: 'Druida', meioelfo: 'Meio-Elfo', meioorc: 'Meio-Orc' };
  const HAB = {
    guerreiro: 'Golpe Firme, +1 CA no nível 3. Usa qualquer arma e armadura.',
    clerigo: 'Magia divina: cura, bênção, castigo, ordem, arma espiritual. Usa armadura pesada e maça.',
    mago: 'Magia arcana: Dardo, Faísca, Sono, Cegar, Chuva de Lâminas, Bola de Fogo, Lança de Gelo. Frágil.',
    ladrao: 'Ataque Furtivo com Vantagem; Esconder-se (Furtividade).',
    anao: 'Visão no Escuro; Duro de Matar (1×/dia); Mão de Anão com machados e martelos.',
    elfo: 'Visão no Escuro; Magia Arcana com armadura leve; Treino Élfico com espadas e arcos.',
    halfling: 'Difícil de Acertar (+2 CA contra criaturas grandes); Sorte do Halfling; Furtividade Natural (+1) e Esconder-se; Arremesso Certeiro (+1 no ataque com arremesso e funda; +2 no 3º nível; +3 no 6º). Começa com a funda.',
    paladino: 'Cura pelas Mãos; Golpe Divino contra Malignos (automático); magia divina (Bênção do Braço, Bênção da Fortaleza); Armadura Sagrada. Só armas corpo a corpo.',
    druida: 'Magia divina (Coluna de Chamas, Estrondo, Neutralizar Veneno); Metamorfose em animal Pequeno ou Médio (1×/dia). Gibão e couro, bordão, funda e azagaia.',
    meioelfo: 'Visão no Escuro; magia arcana (2 magias); conjura com armadura se tiver uma mão livre; lê pergaminhos (3º nível), mas não os escreve.',
    meioorc: 'Visão no Escuro; Fúria (+1d4 de dano corpo a corpo, CA −2, 1×/dia, sem gastar ação); Golpe Brutal; Pele Dura. Armadura leve, sem escudo.',
    gnomo: 'Difícil de Acertar; besta e adaga; Experimentos: fabrica poções (Incomuns no nível 3, Raros no 6) pela metade do preço nas Poções da Enell. No combate, conjura Espelho Falso e Invisibilidade.'
  };
  let tvSel = null;
  const POS = [[35, 64], [44, 47], [55, 70], [66, 52], [77, 72], [87, 55], [50, 58]];
  const modTxt = v => { const m = CC.mod(v); return (m >= 0 ? '+' : '') + m; };
  const retrato = (e, cls) => '<div class="retr" style="background:radial-gradient(circle at 50% 35%,' + shade(e.cor, 35) + ',' + shade(e.cor, -45) + ')">' + e.nome[0] + '</div>';
  const elenco = id => CC.ELENCO.find(x => x.id === id);
  function taverna() {
    const g = CC.grupoIds, el = elenco, cands = CC.ELENCO.filter(x => !x.principal && !x.morto);
    if (!tvSel || !el(tvSel)) tvSel = (cands[0] || CC.ELENCO[0]).id;
    $('tvSub').textContent = 'Contrate aventureiros para o seu grupo (' + g.length + '/4)';
    let sl = '';
    for (let i = 0; i < 4; i++) {
      const e = g[i] && el(g[i]);
      sl += e ? '<div class="slot' + (tvSel === e.id ? ' sel' : '') + '" data-id="' + e.id + '">' + retrato(e) + (i === 0 ? '<span class="prin">principal</span>' : '') + '<span class="nm">' + e.nome + '</span></div>' : '<div class="slot vazio">+</div>';
    }
    $('tvSlots').innerHTML = sl;
    $('tvSlots').querySelectorAll('.slot[data-id]').forEach(s => s.onclick = () => { tvSel = s.dataset.id; taverna(); });
    let cs = '';
    cands.forEach((e, i) => {
      cs += '<div class="cand' + (tvSel === e.id ? ' sel' : '') + (g.includes(e.id) ? ' contratado' : '') + '" data-id="' + e.id + '" style="zoom:' + (cands.length > 12 ? .74 : 1) + ';left:' + (cands.length > 12 ? 26.5 + (i % 8) * 9.1 : 30 + (i % 6) * 12.5) + '%;top:' + (cands.length > 12 ? 40 + Math.floor(i / 8) * 22 + (i % 2) * 3 : 50 + Math.floor(i / 6) * 24 + (i % 2) * 5) + '%"><div class="fig" style="background:' + e.cor + '">' + e.nome[0] + '</div><div class="nome">' + e.nome + '<small>' + NOMES_CL[e.classe] + ' · Nív. ' + e.nivel + (e.recruta ? ' · novo' : '') + '</small></div></div>';
    });
    $('tvCands').innerHTML = cs;
    $('tvCands').querySelectorAll('.cand').forEach(c => c.onclick = () => { tvSel = c.dataset.id; taverna(); });
    const e = el(tvSel), p = CC.criarDoElenco(e.id, 0), dentro = g.includes(e.id);
    const A = [['FOR', 'for'], ['DES', 'des'], ['CON', 'con'], ['INT', 'int'], ['SAB', 'sab'], ['CAR', 'car']];
    const b0 = CC.ARMAS[p.equip.arma], atq = CC.bonusAtaque(p, b0, b0.cat === 'disparo' ? 'disparo' : 'corpo');
    $('tvFicha').innerHTML = '<div class="cab"><div class="ret">' + retrato(e) + '</div><div><h2>' + e.nome + '</h2><div class="cl">' + NOMES_CL[e.classe] + ' · ' + (e.sexo === 'F' ? 'Feminino' : 'Masculino') + ' · Nível ' + e.nivel + (e.principal ? '<br>personagem principal' : '') + '</div></div></div>' +
      '<table>' + A.map(([n, k]) => '<tr><td>' + n + '</td><td>' + p.attr[k] + '</td><td>(' + modTxt(p.attr[k]) + ')</td></tr>').join('') + '</table>' +
      '<div class="der"><span>PV</span><span>' + p.pv + '/' + p.pvMax + '</span></div><div class="der"><span>Ouro</span><span>' + (e.ouro || 0) + ' mo</span></div>' + (e.doente ? '<div class="der"><span>Doente</span><span>' + e.doente.nome + '</span></div>' : '') + (e.licantropia ? '<div class="der"><span>Maldição</span><span>Licantropia</span></div>' : '') + '<div class="der"><span>CA</span><span>' + p.caBase + '</span></div><div class="der"><span>Ataque</span><span>' + (atq >= 0 ? '+' : '') + atq + ' · ' + b0.nome + ' ' + b0.dano + '</span></div><div class="der"><span>Deslocamento</span><span>' + (p.deslM) + ' m</span></div>' +
      '<div class="hab">' + HAB[e.classe] + '</div>' +
      '<button id="tvBtn">' + (e.principal ? 'Personagem principal' : dentro ? 'Dispensar' : 'Contratar' + (CC.custoContratacao(e) ? ' (' + CC.custoContratacao(e) + ' mo)' : ' (grátis)')) + '</button>';
    const bt = $('tvBtn'); bt.disabled = !!e.principal || (!dentro && g.length >= 4);
    bt.onclick = () => { if (dentro) CC.grupoIds = g.filter(x => x !== e.id); else { const r = CC.contratar(e.id); if (!r.ok) { bt.textContent = r.txt; return; } } taverna(); };
  }
  /* ---------- Estalagem ---------- */
  let esPlano = {};
  function prece(e) {   // Prece Diária do Clérigo
    if (e.classe !== 'clerigo') return '';
    if (e.precePronta === false) return '<div class="prece"><small>Prece Diária já usada; volta depois do próximo descanso longo.</small></div>';
    const op = l => l.map(m => '<option value="' + m + '"' + (CC.magiaSemEfeito(m) ? ' style="color:#ff5a4a"' : '') + '>' + CC.MAGIAS[m].nome + (CC.magiaSemEfeito(m) ? ' (sem efeito)' : '') + '</option>').join('');
    return '<div class="prece"><small>Prece Diária: trocar</small> <select class="pv">' + op(e.magias || []) + '</select> <small>por</small> <select class="pn">' + op(CC.divinasTodas().filter(m => !(e.magias || []).includes(m))) + '</select> <button data-id="' + e.id + '">Trocar</button></div>';
  }
  function trabalhoHtml(e) {   // Trabalho entre combates: uma vez por personagem, só com perícia treinada
    const ops = CC.opcoesTrabalho(e.id);
    if (e.trabalhou) return '<div class="trab"><small>Já trabalhou desde o último combate.</small></div>';
    if (!ops.length) return '<div class="trab"><small>Sem perícia treinada que sirva para o Trabalho.</small></div>';
    return '<div class="trab" data-id="' + e.id + '"><small>Trabalho (CD 10; falhando, metade do ganho)</small><div class="mo">' + ops.map(o => '<button data-p="' + o.per + '"' + (o.falta ? ' disabled title="Exige ' + o.falta + '"' : '') + '>' + o.per + ' · ' + o.ofi + ' · ' + o.mo + ' mo<br><small>' + o.tipo + (o.falta ? ' · exige ' + o.falta.toLowerCase() : '') + '</small></button>').join('') + '</div></div>';
  }
  function estalagem() {
    const g = CC.grupoIds.map(elenco).filter(e => e && !e.morto);
    $('esL').innerHTML = g.map(e => {
      const p = CC.criarDoElenco(e.id, 0), pl = esPlano[e.id] === undefined ? Math.min(1, (e.ouro || 0) >= 1 ? 1 : 0) : esPlano[e.id], falta = p.pvMax - p.pv;
      const tags = (e.doente ? '<span class="tag">Doente: ' + e.doente.nome + '</span>' : '') + (e.licantropia ? '<span class="tag">Licantropia</span>' : '');
      return '<div class="pc"><h4>' + e.nome + '</h4><small>' + NOMES_CL[e.classe] + ' · Nível ' + e.nivel + ' · ' + (e.ouro || 0) + ' mo</small><div class="pvb"><i style="width:' + Math.round(100 * p.pv / p.pvMax) + '%"></i></div>PV ' + p.pv + '/' + p.pvMax + (p.vidaExtra ? ' · +' + p.vidaExtra + ' de Vida Extra' : '') + tags +
        '<div class="mo" data-id="' + e.id + '">' + [0, 1, 2, 3].map(m => '<button data-m="' + m + '"' + (pl === m ? ' class="on"' : '') + ((e.ouro || 0) < m ? ' disabled' : '') + '>' + (m ? m + ' mo · +' + Math.min(falta, m * e.nivel) + ' PV' : 'Não descansa') + '</button>').join('') + (e.sexo === 'M' ? '<button data-m="merey"' + (pl === 'merey' ? ' class="on"' : '') + ((e.ouro || 0) < CC.PRECO_MEREY ? ' disabled' : '') + '>Visitar Casa de Merey · ' + CC.PRECO_MEREY + ' mo · todos os PV</button>' : '') + '</div>' + (CC.podeVisitar(e.id) ? '<button class="srv visitar" data-id="' + e.id + '">Visitar</button>' : '') + prece(e) + trabalhoHtml(e) + '</div>';
    }).join('') || '<div class="pc">Nenhum aventureiro no grupo.</div>';
    $('esL').querySelectorAll('.visitar').forEach(b => b.onclick = () => { $('visitaT').textContent = CC.visitar(b.dataset.id); $('visita').style.display = 'flex'; });
    $('esL').querySelectorAll('.prece button').forEach(b => b.onclick = () => { const w = b.parentNode, r = CC.trocarMagia(b.dataset.id, w.querySelector('.pv').value, w.querySelector('.pn').value); $('esMsg').textContent = r.txt; estalagem(); });
    $('esL').querySelectorAll('.trab button').forEach(b => b.onclick = () => { const r = CC.trabalhar(b.closest('.trab').dataset.id, b.dataset.p); $('esMsg').textContent = r.txt; estalagem(); });
    $('esL').querySelectorAll('.mo[data-id]').forEach(d => d.querySelectorAll('button').forEach(b => b.onclick = () => { esPlano[d.dataset.id] = b.dataset.m === 'merey' ? 'merey' : +b.dataset.m; estalagem(); }));
  }
  function abrirEstalagem() { esPlano = {}; $('esMsg').innerHTML = ''; mostrar('estalagem'); estalagem(); }
  $('esDormir').onclick = () => {
    const g = CC.grupoIds.map(elenco).filter(e => e && !e.morto);
    const rel = CC.descansar(g.map(e => ({ id: e.id, mo: esPlano[e.id] === undefined ? ((e.ouro || 0) >= 1 ? 1 : 0) : esPlano[e.id], merey: esPlano[e.id] === 'merey' })));
    $('esMsg').innerHTML = rel.length ? rel.map(r => '<b>' + r.nome + '</b>' + (r.pagou ? ' (' + r.pagou + ' mo)' : '') + ': ' + r.txt).join('<br>') : 'Ninguém descansou.';
    esPlano = {}; estalagem();
  };
  $('visitaSair').onclick = () => { $('visita').style.display = 'none'; estalagem(); };
  $('esSair').onclick = () => { mostrar('cidade'); cidade(); };
  /* ---------- Templo ---------- */
  let tmQuem = null;
  function templo() {
    const g = CC.grupoIds.map(elenco).filter(e => e && !e.morto), mortos = CC.ELENCO.filter(e => e.morto);
    const pagam = g;
    if (!tmQuem || !pagam.includes(elenco(tmQuem))) tmQuem = pagam[0] && pagam[0].id;
    let h = '';
    h += g.map(e => {
      const p = CC.criarDoElenco(e.id, 0);
      return '<div class="pc"><h4>' + e.nome + '</h4><small>' + NOMES_CL[e.classe] + ' · Nível ' + e.nivel + '</small><div class="pvb"><i style="width:' + Math.round(100 * p.pv / p.pvMax) + '%"></i></div>PV ' + p.pv + '/' + p.pvMax +
        (e.doente ? '<span class="tag">Doente: ' + e.doente.nome + '</span><button class="srv" data-t="doenca" data-id="' + e.id + '">Curar doença · ' + CC.custoTemplo('doenca', e) + ' mo</button>' : '') +
        (e.licantropia ? '<span class="tag">Licantropia</span><button class="srv" data-t="maldicao" data-id="' + e.id + '">Quebrar a maldição · ' + CC.custoTemplo('maldicao', e) + ' mo</button>' : '') +
        (!e.doente && !e.licantropia ? '<small>Sem doença nem maldição.</small>' : '') + '</div>';
    }).join('');
    h += mortos.map(e => {
      const pode = !e.perdido && (e.mortoDias || 0) <= 2, rest = 3 - (e.mortoDias || 0);
      return '<div class="pc morto"><h4>' + e.nome + '</h4><small>' + NOMES_CL[e.classe] + ' · Nível ' + e.nivel + '</small>' + (pode ? 'Morto há ' + (e.mortoDias || 0) + ' descanso(s) longo(s). Pode ser ressuscitado até o fim do 2º.' + '<button class="srv" data-t="ressurreicao" data-id="' + e.id + '">Pagar · 1000 mo</button><button class="srv" data-t="ressurreicao" data-div="1" data-id="' + e.id + '">Dividir pagamento</button>' : '<span class="tag">Morto definitivamente</span>') + '</div>';
    }).join('');
    $('tmL').innerHTML = h;
    $('tmMochilas').innerHTML = pagam.map(e => '<div class="moc' + (e.id === tmQuem ? ' sel' : '') + '" data-id="' + e.id + '"><div class="mi">🎒</div><b>' + e.nome + '</b><small>' + NOMES_CL[e.classe] + '</small><div class="ou">' + (e.ouro || 0) + ' mo</div></div>').join('');
    $('tmMochilas').querySelectorAll('.moc').forEach(m => m.onclick = () => { tmQuem = m.dataset.id; templo(); });
    $('tmL').querySelectorAll('.srv').forEach(b => b.onclick = () => { const r = CC.servicoTemplo(b.dataset.t, b.dataset.id, tmQuem, !!b.dataset.div); $('tmMsg').textContent = r.txt; templo(); });
  }
  function abrirTemplo() { $('tmMsg').textContent = ''; mostrar('templo'); templo(); }
  $('tmSair').onclick = () => { mostrar('cidade'); cidade(); };
  $('tmLoja').onclick = () => abrirLoja('templo');
  function abrirTaverna() { mostrar('taverna'); taverna(); }
  UI.abrirTaverna = abrirTaverna;   // gancho para testes
  $('tvSair').onclick = () => mostrar('cidade');

  /* ---------- título e seleção do personagem principal ---------- */
  const DOZE = [
    ['guerreiro', 'Guerreiro', 1, 'Combate corpo a corpo; usa qualquer arma e armadura.'], ['clerigo', 'Clérigo', 1, 'Magia divina; cura e protege o grupo.'],
    ['elfo', 'Elfo', 1, 'Espada, arco e magia arcana; Visão no Escuro.'], ['mago', 'Mago', 1, 'Magia arcana poderosa, mas frágil.'],
    ['paladino', 'Paladino', 1, 'Guerreiro sagrado: cura pelas mãos e golpe divino.'], ['druida', 'Druida', 1, 'Magia da natureza e Metamorfose.'],
    ['anao', 'Anão', 1, 'Resistente; Visão no Escuro; machados e martelos.'], ['halfling', 'Halfling', 1, 'Pequeno e sortudo; ataca de longe.'],
    ['ladrao', 'Ladrão', 1, 'Furtividade e Ataque Furtivo.'], ['meioelfo', 'Meio-Elfo', 1, 'Magia arcana, qualquer armadura, pergaminhos.'],
    ['meioorc', 'Meio-Orc', 1, 'Fúria e força bruta.'], ['gnomo', 'Gnomo', 1, 'Frágil; fabrica poções; ilusões e besta.']
  ];
  const CORES_CL = { guerreiro: '#b8863b', clerigo: '#e6e0c8', mago: '#4a64b8', ladrao: '#4a4a52', anao: '#a8602a', elfo: '#4f9a5a', halfling: '#b07a9a', gnomo: '#3fa3a8', paladino: '#d8cfa0', druida: '#6b8f3a', meioelfo: '#7a9ec2', meioorc: '#7c8a52' };
  let clSel = null, sxSel = 'M';
  const nomePadrao = () => clSel ? CC.NOMES_CLASSE[clSel][sxSel] : '';
  // Criação do personagem (Livro do Jogador, Personagens): 4d6 seis vezes, atribuição, classe, perícias e magias. PV e dinheiro são rolados ao começar.
  const cr = { vals: [], atr: {}, sel: null, per: [], mag: [] };
  const ATRS = [['for', 'Força'], ['des', 'Destreza'], ['con', 'Constituição'], ['int', 'Inteligência'], ['sab', 'Sabedoria'], ['car', 'Carisma']];
  const RECOM = { guerreiro: ['for', 'con'], clerigo: ['sab', 'con'], mago: ['int', 'des'], ladrao: ['des', 'int'], anao: ['for', 'con'], elfo: ['des', 'int'], halfling: ['des', 'con'], gnomo: ['int', 'des'], paladino: ['for', 'car'], druida: ['sab', 'con'], meioelfo: ['car', 'int'], meioorc: ['for', 'con'] };
  const crUsado = i => ATRS.some(([k]) => cr.atr[k] === i);
  const crPronto = () => cr.vals.length === 6 && ATRS.every(([k]) => cr.atr[k] !== undefined && cr.atr[k] !== null);
  function crNovo() { cr.vals = []; cr.atr = {}; cr.sel = null; cr.per = []; cr.mag = []; }
  function crFalta() {
    if (!clSel) return 'Escolha a classe.';
    if (cr.vals.length < 6) return 'Role os atributos.';
    if (!crPronto()) return 'Atribua os seis resultados aos atributos.';
    const pc = CC.PER_CLASSE[clSel]; if (cr.per.length !== pc.n) return 'Escolha ' + pc.n + ' perícia(s): faltam ' + (pc.n - cr.per.length) + '.';
    const nm = CC.limiteMagias(clSel, 1); if (nm && cr.mag.length !== nm) return 'Escolha ' + nm + ' magia(s): faltam ' + (nm - cr.mag.length) + '.';
    return '';
  }
  function selecao() {
    $('clGrade').innerHTML = DOZE.map(([k, n, ok, d]) => '<div class="clc' + (ok ? '' : ' off') + (clSel === k ? ' sel' : '') + '" data-k="' + k + '"><div class="fg" style="background:' + (CORES_CL[k] || '#555') + '">' + n[0] + '</div><b>' + n + '</b><span>' + d + '</span></div>').join('');
    $('clGrade').querySelectorAll('.clc:not(.off)').forEach(c => c.onclick = () => { if (clSel !== c.dataset.k) { clSel = c.dataset.k; cr.per = []; cr.mag = []; } selecao(); });
    $('selNome').placeholder = clSel ? 'Nome (padrão: ' + nomePadrao() + ')' : 'Nome (opcional)';
    $('selSexo').querySelectorAll('button').forEach(b => { b.className = b.dataset.s === sxSel ? 'sx on' : 'sx'; b.onclick = () => { sxSel = b.dataset.s; selecao(); }; });
    // atributos
    $('crRolar').disabled = cr.vals.length > 0; $('crAuto').disabled = !(cr.vals.length && clSel);
    $('crChips').innerHTML = cr.vals.map((v, i) => '<button class="chip' + (crUsado(i) ? ' usado' : '') + (cr.sel === i ? ' sel' : '') + '" data-i="' + i + '">' + v + '</button>').join('');
    $('crChips').querySelectorAll('.chip:not(.usado)').forEach(b => b.onclick = () => { cr.sel = cr.sel === +b.dataset.i ? null : +b.dataset.i; selecao(); });
    const rc = RECOM[clSel] || [];
    $('crAtr').innerHTML = ATRS.map(([k, n]) => { const i = cr.atr[k], v = (i === undefined || i === null) ? null : cr.vals[i]; return '<div class="arow" data-k="' + k + '"><span class="an">' + n + (rc.includes(k) ? '<span class="rec">recomendado</span>' : '') + '</span><span class="av">' + (v === null ? '—' : v) + '</span><span class="am">' + (v === null ? '' : modTxt(v)) + '</span></div>'; }).join('');
    $('crAtr').querySelectorAll('.arow').forEach(r => r.onclick = () => {
      const k = r.dataset.k;
      if (cr.sel !== null) { cr.atr[k] = cr.sel; cr.sel = null; }   // se o atributo já tinha um resultado, ele volta para a lista
      else cr.atr[k] = null;
      selecao();
    });
    // classe
    const cl = clSel ? CC.CLASSES[clSel] : null;
    if (cl) {
      const arm = cl.arm.filter(k => k !== 'nenhuma').map(k => CC.ARMADURAS[k].nome).join(', ') || 'nenhuma', esc = cl.esc.filter(k => k !== 'nenhum').map(k => CC.ESCUDOS[k].nome).join(', ') || 'nenhum';
      const lin = CC.linhaClasse(clSel, 1);
      $('crResumo').innerHTML = '<b>' + cl.nome + '</b> · dado de vida d' + cl.dado + ' · deslocamento ' + cl.desl + ' m<br>Atributos recomendados: ' + RECOM[clSel].map(k => NOMES_ATR[k]).join(' e ') + '<br>Armaduras: ' + arm + '<br>Escudos: ' + esc + (lin.dados !== undefined ? '<br>Magia ' + (cl.conj === 'divina' ? 'divina' : 'arcana') + ' (' + NOMES_ATR[cl.atrConj] + ')' : '') + '<br>' + (HAB[clSel] || '');
    } else $('crResumo').innerHTML = '<span style="color:#a89574">Escolha a classe para ver o resumo dela.</span>';
    // perícias
    if (cl) {
      const pc = CC.PER_CLASSE[clSel];
      $('crPerT').textContent = '3. Perícias (' + cr.per.length + '/' + pc.n + ')';
      $('crPer').innerHTML = pc.fixas.map(x => '<div class="opc fixa"><input type="checkbox" checked disabled>' + x + ' <small>(da classe)</small></div>').join('') + pc.lista.filter(x => !pc.fixas.includes(x)).map(x => '<label class="opc"><input type="checkbox" data-p="' + x + '"' + (cr.per.includes(x) ? ' checked' : '') + (!cr.per.includes(x) && cr.per.length >= pc.n ? ' disabled' : '') + '>' + x + ' <small style="color:#a89574">' + NOMES_ATR[CC.PERICIAS[x]].slice(0, 3).toUpperCase() + '</small></label>').join('');
      $('crPer').querySelectorAll('input[data-p]').forEach(c => c.onchange = () => { const x = c.dataset.p; cr.per = c.checked ? cr.per.concat([x]) : cr.per.filter(y => y !== x); selecao(); });
      const nm = CC.limiteMagias(clSel, 1), pool = CC.POOL_MAGIA[clSel] ? CC.POOL_MAGIA[clSel]() : [];
      $('crMagT').style.display = nm ? '' : 'none'; $('crMag').style.display = nm ? '' : 'none';
      $('crMagT').textContent = '4. Magias (' + cr.mag.length + '/' + nm + ')';
      $('crMag').innerHTML = pool.map(m => '<label class="opc" title="' + CC.MAGIAS[m].desc.replace(/"/g, '') + '"><input type="checkbox" data-m="' + m + '"' + (cr.mag.includes(m) ? ' checked' : '') + (!cr.mag.includes(m) && cr.mag.length >= nm ? ' disabled' : '') + '>' + nomeMagia(m) + '</label>').join('') + (pool.some(CC.magiaSemEfeito) ? AVISO_SEM : '');
      $('crMag').querySelectorAll('input[data-m]').forEach(c => c.onchange = () => { const x = c.dataset.m; cr.mag = c.checked ? cr.mag.concat([x]) : cr.mag.filter(y => y !== x); selecao(); });
    } else { $('crPerT').textContent = '3. Perícias'; $('crPer').innerHTML = '<span style="color:#a89574;font-size:13px">Escolha a classe primeiro.</span>'; $('crMagT').style.display = 'none'; $('crMag').style.display = 'none'; }
    const f = crFalta(); $('selOk').disabled = !!f; $('crFalta').textContent = f;
  }
  $('crRolar').onclick = () => { if (cr.vals.length) return; cr.vals = CC.rolarSeisAtributos(); cr.atr = {}; cr.sel = null; selecao(); };
  $('crAuto').onclick = () => {   // maiores resultados para os atributos recomendados e para os que a classe usa
    if (!cr.vals.length || !clSel) return;
    const ordem = RECOM[clSel].concat(['con', 'des', 'for', 'sab', 'int', 'car']).filter((k, i, l) => l.indexOf(k) === i);
    const idx = cr.vals.map((v, i) => i).sort((a, b) => cr.vals[b] - cr.vals[a]); cr.atr = {}; ordem.forEach((k, n) => { cr.atr[k] = idx[n]; }); cr.sel = null; selecao();
  };
  $('tiIni').onclick = () => { clSel = null; sxSel = 'M'; crNovo(); $('selOk').disabled = true; $('selNome').value = ''; selecao(); mostrar('selecao'); };
  $('selOk').onclick = () => {
    if (crFalta()) return;
    const attrs = {}; ATRS.forEach(([k]) => { attrs[k] = cr.vals[cr.atr[k]]; });
    const pc = CC.PER_CLASSE[clSel];
    const p = CC.novoJogoCriado({ nome: $('selNome').value.trim() || nomePadrao(), sexo: sxSel, classe: clSel, attrs, per: { treinadas: pc.fixas.concat(cr.per), espec: [] }, magias: cr.mag.slice() });
    tvSel = null; fgSel = p.id; mostrar('cidade'); cidade();
  };

  /* ---------- cidade ---------- */
  const PREDIOS = [
    { id: 'taverna', nome: 'Taverna do Cervo Imperial', placa: 'Taverna Cervo Imperial', desc: 'Contrate aventureiros para o grupo.', x: 14, y: 32, w: 270, h: 190, cor: '#8a5a32', tela: abrirTaverna },
    { id: 'emporio', nome: 'Poções da Enell', placa: 'Poções da Enell', desc: 'Poções, pergaminhos e substâncias de alquimista. O Gnomo fabrica poções pela metade do preço.', x: 37, y: 52, w: 230, h: 150, cor: '#4f4a72', tela: () => abrirLoja('emporio') },
    { id: 'estalagem', nome: 'Estalagem do Cervo Imperial', placa: 'Estalagem Cervo Imperial', desc: 'Descanso longo: recupera PV (1 a 3 por nível, de 1 a 3 mo), magias e usos diários.', x: 70, y: 62, w: 230, h: 140, cor: '#6a4a32', tela: () => abrirEstalagem() },
    { id: 'templo', nome: 'Templo da Cidade de Prata', placa: 'Cidade de Prata', desc: 'Cura doenças, quebra maldições e ressuscita os mortos recentes.', x: 14, y: 66, w: 220, h: 150, cor: '#6a6a7a', tela: () => abrirTemplo() },
    { id: 'guilda', nome: 'Guilda de Mercenários', placa: 'Guilda de Mercenários', desc: 'Ajudantes à procura de trabalho: carregadores, guias e soldados. Cada um serve a um só personagem e não ocupa lugar no grupo.', x: 41, y: 76, w: 240, h: 120, cor: '#6e4444', tela: () => UI.abrirGuilda() },
    { id: 'mercado', nome: 'Mercado da Praça', placa: 'Mercado da Praça', desc: 'Objetos de uso comum e objetos especializados.', x: 38, y: 14, w: 250, h: 130, cor: '#4f6a4a', tela: () => abrirLoja('mercado') },
    { id: 'ferraria', nome: 'Ferraria de Joseph', placa: 'Ferraria de Joseph', desc: 'Compre e venda armas, armaduras e escudos.', x: 58, y: 34, w: 250, h: 180, cor: '#5d5a58', tela: () => abrirFerraria() }
  ];
  let predSel = null;
  function cidade() {
    $('cidPred').innerHTML = PREDIOS.map(b => '<div class="pred' + (predSel === b.id ? ' sel' : '') + '" data-id="' + b.id + '" style="left:' + b.x + '%;top:' + b.y + '%;width:' + b.w + 'px"><div class="corpo" style="height:' + b.h + 'px;background:' + b.cor + '"><div class="teto"></div><div class="placa">' + (b.placa || b.nome)+ '</div><div class="porta"></div></div></div>').join('');
    $('cidPred').querySelectorAll('.pred').forEach(d => { d.onclick = () => { predSel = d.dataset.id; cidade(); }; d.ondblclick = () => PREDIOS.find(b => b.id === predSel).tela(); });
    const b = PREDIOS.find(x => x.id === predSel);
    $('cidN').textContent = b ? b.nome : 'Allfrendfell'; $('cidD').textContent = b ? b.desc : 'Escolha um local para visitar.'; $('cidEnt').disabled = !b;
  }
  $('cidEnt').onclick = () => { const b = PREDIOS.find(x => x.id === predSel); if (b) b.tela(); };
  $('cidMapa').onclick = voltarMapa;
  $('btnTav').onclick = () => { mostrar('cidade'); cidade(); };
  $('tvSair').onclick = () => { mostrar('cidade'); cidade(); };

  /* ---------- lojas: ferraria e empório ---------- */
  let loja = 'ferraria', frAba = 'A', frSel = null, frQuem = null, frMsg = '', frSelI = -1, frMat = '';
  const LOJAS = {
    ferraria: { titulo: 'Ferraria de Joseph', abas: [['A', 'Armas'], ['R', 'Armaduras'], ['E', 'Escudos'], ['V', 'Vender']], tipos: 'ARE' },
    mercado: { titulo: 'Mercado da Praça', abas: [['C', 'Uso comum'], ['X', 'Especializados'], ['V', 'Vender']], tipos: 'O' },
    emporio: { titulo: 'Poções da Enell', abas: [['P', 'Poções'], ['S', 'Pergaminhos'], ['Q', 'Alquimia'], ['I', 'Identificar'], ['V', 'Vender']], tipos: 'PSOM' },
    templo: { titulo: 'Loja do Templo da Cidade de Prata', abas: [['T', 'Objetos sagrados'], ['V', 'Vender']], tipos: 'O' }
  };
  const RARIDADE = { comum: 'Comum', incomum: 'Incomum', raro: 'Raro', lendario: 'Lendário' };
  const kgTxt = k => String(Math.round(k * 100) / 100).replace('.', ',') + ' kg';
  const venda = id => Math.floor(CC.precoItem(id) / 2);
  const nomeItem = id => CC.itemInfo(id).d.nome;
  const gnomoPode = (q, id) => q.classe === 'gnomo' && id[0] === 'P' && CC.POCOES[id.slice(2)].rar !== 'lendario';
  const anaoPode = (q, id) => q.classe === 'anao' && 'ARE'.indexOf(id[0]) >= 0;   // o Anão fabrica armas, armaduras e escudos
  const fabrica = (q, id) => gnomoPode(q, id) || anaoPode(q, id);
  const custoFabricar = id => Math.floor(CC.precoItem(id) / 2);
  function itensLoja(q, aba) {
    if (aba === 'P') return Object.keys(CC.POCOES).filter(k => { const r = CC.POCOES[k].rar; return r === 'comum' || (q.classe === 'gnomo' && r !== 'lendario'); }).map(k => 'P:' + k);
    if (aba === 'S') { const l = (q.classe === 'mago' ? (CC.ELENCO.find(x => x.id === q.id).magias || []).map(m => 'W:' + m) : []); CC.ARC_PERG.forEach(m => [1, 2, 3].forEach(n => l.push('S:' + m + ':' + n))); return l; }
    const daLoja = (cat, lj) => Object.keys(CC.OBJETOS).filter(k => CC.OBJETOS[k].cat === cat && CC.lojaDoObjeto(k) === lj).map(k => 'O:' + k);
    if (aba === 'C') return daLoja('comum', 'mercado');
    if (aba === 'X') return daLoja('espec', 'mercado');
    if (aba === 'Q') return daLoja('espec', 'emporio');
    if (aba === 'T') return daLoja('espec', 'templo');
    return CC.todosItens().filter(i => i[0] === aba);
  }
  function detalhes(id) {
    const it = CC.itemInfo(id), d = it.d, l = [];
    if (it.tipo === 'arma') {
      l.push(['Dano', d.dano], ['Tipo', d.tipo], ['Mãos', d.mao === 2 ? 'Duas' : 'Uma']);
      if (d.cat === 'disparo') l.push(['Alcance', d.alc + ' m']); else if (d.alc === 3) l.push(['Alcance', '3 m']);
      if (d.arr) l.push(['Arremesso', d.arr + ' m']);
      if (d.recarga) l.push(['Recarga', 'uma ação para recarregar']);
    } else if (it.tipo === 'armadura') l.push(['CA', d.ca + (d.leve ? ' + mod. DES' : '')], ['Categoria', d.leve ? 'Leve' : 'Pesada']);
    else if (it.tipo === 'escudo') l.push(['Bônus de CA', '+' + d.ca], ['Ocupa', 'uma mão']);
    else if (it.tipo === 'pocao') l.push(['Raridade', RARIDADE[d.rar]], ['Efeito', d.desc], ['Uso', 'uma ação']);
    else if (it.tipo === 'escrita') l.push(['Magia', nomeMagia(it.k)], ['Como funciona', 'Você paga 100 mo e rola os dados de conjuração agora. Os sucessos ficam gravados no pergaminho. Com 0 sucessos, o dinheiro se perde.'], ['Exige', 'Mago, nível ' + CC.NIVEL_ESCRITA + ' ou mais']);
    else if (it.tipo === 'objeto') l.push(['Uso', d.desc]);
    else l.push(['Magia', nomeMagia(it.k)], ['Sucessos', it.n], ['Efeito', d.desc], ['Quem lê', 'Mago, 2º nível ou mais; duas mãos livres']);
    if (d.kg !== undefined) l.push(['Peso', kgTxt(d.kg)]);
    if (d.enc) l.push(['Poder', d.desc]);
    if (d.sup) l.push(['Qualidade superior', it.tipo === 'arma' ? '+1 nos ataques' : '+1 na CA (já somado)']);
    if (d.prata) l.push(['Prata', 'fere criaturas Amaldiçoadas; pesa 25% menos']);
    l.push(['Preço de referência', d.preco + ' mo']);
    return l;
  }
  const efId = () => !frSel ? null : (frAba !== 'V' && 'ARE'.indexOf(frSel[0]) >= 0 ? frSel + frMat : frSel);   // item com o material escolhido
  const pesoTxt = e => { const p = CC.pesoCarregado(e), x = CC.cargaExtra(e), b = CC.cargaDe(e.attrs.for), c = b + x, f = CC.faixaCarga(Math.max(0, p - x), b); return '<small style="color:' + (f ? '#ff8a6a' : '#bda97f') + '">' + kgTxt(p) + ' / ' + kgTxt(c) + '</small>'; };
  function ferraria() {
    const g = CC.grupoIds; if (!frQuem || !g.includes(frQuem)) frQuem = g[0];
    const q = elenco(frQuem), L = LOJAS[loja];
    $('frT').textContent = L.titulo;
    $('frAbas').innerHTML = L.abas.map(([k, n]) => '<button data-k="' + k + '" class="' + (frAba === k ? 'on' : '') + '">' + n + '</button>').join('');
    $('frAbas').querySelectorAll('button').forEach(b => b.onclick = () => { frAba = b.dataset.k; frSel = null; frMat = ''; frMsg = ''; ferraria(); });
    const eqs = [];
    if (loja === 'ferraria') {
      if (q.equip.arm !== 'nenhuma') eqs.push(['R:' + q.equip.arm, 'arm']); if (q.equip.arma !== 'desarmado') eqs.push(['A:' + q.equip.arma, 'D']);
      if (q.equip.arma2) eqs.push(['A:' + q.equip.arma2, 'E']); else if (q.equip.esc !== 'nenhum') eqs.push(['E:' + q.equip.esc, 'E']);
    }
    const doTipo = x => L.tipos.includes(x[0]) && (x[0] !== 'O' || CC.lojaDoObjeto(x.slice(2)) === loja);
    const inv = q.inv.filter(x => doTipo(x) && !CC.itemInfo(x).oculto);   // objeto não identificado não se vende
    const itens = frAba === 'I' ? q.inv.filter(x => CC.itemInfo(x).oculto) : frAba === 'V' ? inv.concat(eqs.map(x => x[0])) : itensLoja(q, frAba);
    const espDe = i => (frAba === 'V' && i >= inv.length) ? eqs[i - inv.length][1] : null;
    if (frSel && !itens.includes(frSel)) frSel = null;
    fgSel = frQuem;
    const idx = itens.map((id, i) => ({ id, i }));
    const rotulo = id => frAba === 'I' ? CC.precoIdentificar(id) + ' mo' : id[0] === 'W' ? 'escrever 100 mo' : frAba === 'V' ? venda(id) + ' mo' : (fabrica(q, id) ? 'fabricar ' + custoFabricar(id) + ' mo' : CC.precoItem(id) + ' mo');
    $('frLista').innerHTML = idx.length ? idx.map(({ id, i }) => '<div class="frI' + (frSel === id && (frAba !== 'V' || frSelI === i) ? ' sel' : '') + (CC.podeUsar(q.classe, id) ? ' nao' : '') + '" data-i="' + i + '"><span' + (CC.itemSemEfeito(id) ? ' style="color:#ff5a4a"' : '') + '>' + nomeItem(id) + (espDe(i) ? ' <small>(equipado)</small>' : '') + '</span><span>' + rotulo(id) + ' <small style="color:#a89468">· ' + kgTxt(CC.kgItem(id)) + '</small></span></div>').join('') + (itens.some(CC.itemSemEfeito) ? '<div style="font-size:12.5px;padding:6px;color:#ff8a7a">Em vermelho: itens que ainda não têm efeito no jogo.</div>' : '') : '<div class="frI">' + (frAba === 'I' ? 'Nenhum objeto por identificar na mochila de ' : 'Nada para vender na mochila de ') + q.nome + '.</div>';
    $('frLista').querySelectorAll('.frI[data-i]').forEach(d => d.onclick = () => { frSelI = +d.dataset.i; frSel = itens[frSelI]; frMsg = ''; ferraria(); });
    let pv = '<h3>Selecione um item</h3>', fab = false, bloqueio = '';
    if (frSel && frAba === 'I') {
      const c = CC.precoIdentificar(frSel);
      pv = '<h3>' + nomeItem(frSel) + '</h3><div class="lin"><span>Identificação por Enell</span><span>' + c + ' mo</span></div><div class="lin"><span>Raridade</span><span>' + CC.encDe(frSel).rar.replace('lendario', 'lendário') + '</span></div>' +
        '<button class="bt verm" id="frAcao"' + (q.ouro < c ? ' disabled' : '') + '>Identificar</button>';
    }
    else if (frSel) {
      const ef = efId(), err = CC.podeUsar(q.classe, ef), pr = frAba === 'V' ? venda(frSel) : CC.precoItem(ef);
      fab = frAba !== 'V' && fabrica(q, ef); const esc = frSel[0] === 'W';
      if (esc && q.nivel < CC.NIVEL_ESCRITA) bloqueio = 'A Escrita de Pergaminhos exige o nível ' + CC.NIVEL_ESCRITA + '.';
      const custo = fab ? custoFabricar(ef) : pr;
      if (fab && frSel[0] === 'P' && q.nivel < CC.POCOES[frSel.slice(2)].nivel) bloqueio = 'Exige o nível ' + CC.POCOES[frSel.slice(2)].nivel + ' para fabricar.';
      const mats = (frAba !== 'V' && 'ARE'.indexOf(frSel[0]) >= 0) ? '<div class="mats">' + CC.MATERIAIS.map(([sf, nm, m]) => '<button class="bt mini' + (frMat === sf ? ' on' : '') + '" data-m="' + sf + '">' + nm + ' <small>×' + m + ' · ' + CC.precoItem(frSel + sf) + ' mo</small></button>').join('') + '</div>' : '';
      pv = '<h3>' + nomeItem(ef) + '</h3>' + mats + detalhes(ef).map(([a, b]) => '<div class="lin"><span>' + a + '</span><span style="text-align:right;max-width:65%">' + b + '</span></div>').join('') +
        (frAba === 'V' ? '<div class="lin"><span>Valor de venda (metade)</span><span>' + pr + ' mo</span></div>' : '') +
        (fab ? '<div class="lin"><span>Custo de fabricação (metade; perdido se falhar)</span><span>' + custo + ' mo</span></div>' : '') +
        (CC.itemSemEfeito(ef) ? '<div class="av" style="color:#ff5a4a">Ainda sem efeito no jogo.</div>' : '') +
        (err ? '<div class="av">' + q.nome + ': ' + err + '</div>' : '') + (bloqueio ? '<div class="av">' + bloqueio + '</div>' : '') +
        '<button class="bt verm" id="frAcao"' + (frAba !== 'V' && (q.ouro < custo || bloqueio) ? ' disabled' : '') + '>' + (frAba === 'V' ? 'Vender' : fab ? 'Fabricar' : esc ? 'Escrever' : 'Comprar') + '</button>';
    }
    $('frPrev').innerHTML = pv + '<div class="av" style="color:#e8d4a0">' + frMsg + '</div>';
    $('frPrev').querySelectorAll('[data-m]').forEach(b => b.onclick = () => { frMat = b.dataset.m; frMsg = ''; ferraria(); });
    if ($('frAcao')) $('frAcao').onclick = () => {
      if (frAba === 'I') { frMsg = CC.identificarPago(q, frSel); frSel = null; }
      else if (frAba === 'V') { const ep = espDe(frSelI); if (ep) CC.desequipar(q, ep); const k = q.inv.lastIndexOf(frSel); if (k < 0) return; const v = venda(frSel); q.inv.splice(k, 1); q.ouro += v; frMsg = nomeItem(frSel) + ' vendido por ' + v + ' mo.'; frSel = null; }
      else if (frSel[0] === 'W') {
        if (q.ouro < 100 || bloqueio) return; q.ouro -= 100;
        const p = CC.criarDoElenco(q.id, 0), c = CC.conjuracao(p.dados), m = frSel.slice(2);
        if (c.sucessos > 0) { q.inv.push('S:' + m + ':' + c.sucessos); frMsg = q.nome + ' rola ' + p.dados + 'd6 (' + c.rolls.join(', ') + '): ' + c.sucessos + ' sucesso(s). Pergaminho de ' + CC.MAGIAS[m].nome + ' escrito, com ' + c.sucessos + ' sucesso(s) gravado(s).'; }
        else frMsg = q.nome + ' rola ' + p.dados + 'd6 (' + c.rolls.join(', ') + '): nenhum sucesso. A tinta e o pergaminho se perdem (−100 mo).';
      }
      else if (fab) {
        const ef = efId(), c = custoFabricar(ef); if (q.ouro < c || bloqueio) return; q.ouro -= c;
        const dd = [0, 0, 0].map(() => 1 + Math.floor(Math.random() * 6)), mi = CC.mod(q.attrs.int) + 1, tot = dd.reduce((a, b) => a + b, 0) + mi, por = q.classe === 'anao' ? 'Inteligência e Conhecimento da Pedra' : 'Inteligência e Olho de Artífice';
        if (tot >= 10) { q.inv.push(ef); frMsg = 'Manufatura: 3d6 (' + dd.join(', ') + ') ' + (mi >= 0 ? '+' : '') + mi + ' (' + por + ') = ' + tot + ' contra CD 10. ' + q.nome + ' fabrica ' + nomeItem(ef) + ' (−' + c + ' mo).'; }
        else frMsg = 'Manufatura: 3d6 (' + dd.join(', ') + ') ' + (mi >= 0 ? '+' : '') + mi + ' (' + por + ') = ' + tot + ' contra CD 10. A fabricação falha; os materiais (' + c + ' mo) se perdem.';
      }
      else { const ef = efId(), pr = CC.precoItem(ef); if (q.ouro < pr) return; q.ouro -= pr; q.inv.push(ef); frMsg = nomeItem(ef) + ' comprado por ' + pr + ' mo (vai para a mochila de ' + q.nome + ').'; }
      ferraria();
    };
    $('frMochilas').innerHTML = g.map(id => { const e = elenco(id); return '<div class="moc' + (id === frQuem ? ' sel' : '') + '" data-id="' + id + '"><div class="mi">🎒</div><b>' + e.nome + '</b><small>' + NOMES_CL[e.classe] + '</small><div class="ou">' + e.ouro + ' mo</div><small>' + e.inv.length + ' item(ns)</small>' + pesoTxt(e) + '</div>'; }).join('');
    $('frMochilas').querySelectorAll('.moc').forEach(m => m.onclick = () => { frQuem = m.dataset.id; frSel = null; frMsg = ''; ferraria(); });
  }
  function abrirLoja(l) { loja = l; frAba = LOJAS[l].abas[0][0]; mostrar('ferraria'); frSel = null; frMsg = ''; ferraria(); }
  function abrirFerraria() { abrirLoja('ferraria'); }
  $('frSair').onclick = () => { mostrar('cidade'); cidade(); };

  /* ---------- ficha do personagem (versão reduzida) ---------- */
  /* ---------- subir de nível ---------- */
  function abrirNivel(e) {
    const p = CC.passoNivel(e), cl = CC.CLASSES[e.classe], esc = { attrs: {}, per: null, espec: null, magias: [] };
    let msg = '';
    const render = () => {
      const usados = Object.values(esc.attrs).reduce((s, x) => s + x, 0);
      let s = '<h2>' + e.nome + ' sobe para o nível ' + p.nivel + '</h2><div style="color:#bda97f">' + cl.nome + ' · XP ' + e.xp + ' · dado de vida d' + cl.dado + ' (rolado ao confirmar)</div>';
      if (p.pontos) {
        s += '<h4>Pontos de atributo (' + (p.pontos - usados) + ' restantes; máximo 18)</h4>' + ATRS.map(([k, n]) => '<div class="lrow"><span class="n">' + n + '</span><button data-a="' + k + '" data-d="-1"' + (!(esc.attrs[k] > 0) ? ' disabled' : '') + '>−</button><span class="v">' + (e.attrs[k] + (esc.attrs[k] || 0)) + ' (' + modTxt(e.attrs[k] + (esc.attrs[k] || 0)) + ')</span><button data-a="' + k + '" data-d="1"' + (usados >= p.pontos || e.attrs[k] + (esc.attrs[k] || 0) >= 18 ? ' disabled' : '') + '>+</button></div>').join('');
      }
      if (p.pericia) s += '<h4>Nova perícia</h4>' + CC.periciasEscolhiveis(e.classe, e.per.treinadas).map(x => '<label class="opc"><input type="radio" name="lp" data-p="' + x + '"' + (esc.per === x ? ' checked' : '') + '>' + x + '</label>').join('');
      if (p.espec) s += '<h4>Especialização (+2 na perícia)</h4>' + e.per.treinadas.filter(x => (e.per.espec || []).indexOf(x) < 0).map(x => '<label class="opc"><input type="radio" name="le" data-e="' + x + '"' + (esc.espec === x ? ' checked' : '') + '>' + x + '</label>').join('');
      if (p.magias) s += '<h4>Magias novas (' + esc.magias.length + '/' + p.magias + ')</h4>' + p.pool.map(m => '<label class="opc" title="' + CC.MAGIAS[m].desc.replace(/"/g, '') + '"><input type="checkbox" data-m="' + m + '"' + (esc.magias.includes(m) ? ' checked' : '') + (!esc.magias.includes(m) && esc.magias.length >= p.magias ? ' disabled' : '') + '>' + nomeMagia(m) + '</label>').join('') + (p.pool.some(CC.magiaSemEfeito) ? AVISO_SEM : '');
      if (!p.pontos && !p.pericia && !p.espec && !p.magias) s += '<div style="margin:12px 0;color:#bda97f">Neste nível não há escolhas: os valores da tabela da classe mudam sozinhos.</div>';
      s += '<div id="lvlMsg">' + msg + '</div><button class="bt verm" id="lvlOk">Confirmar</button> <button class="bt" id="lvlNao" style="margin-left:8px">Depois</button>';
      $('lvlCx').innerHTML = s;
      $('lvlCx').querySelectorAll('[data-a]').forEach(b => b.onclick = () => { const k = b.dataset.a; esc.attrs[k] = Math.max(0, (esc.attrs[k] || 0) + (+b.dataset.d)); if (!esc.attrs[k]) delete esc.attrs[k]; msg = ''; render(); });
      $('lvlCx').querySelectorAll('[data-p]').forEach(b => b.onchange = () => { esc.per = b.dataset.p; });
      $('lvlCx').querySelectorAll('[data-e]').forEach(b => b.onchange = () => { esc.espec = b.dataset.e; });
      $('lvlCx').querySelectorAll('[data-m]').forEach(b => b.onchange = () => { const x = b.dataset.m; esc.magias = b.checked ? esc.magias.concat([x]) : esc.magias.filter(y => y !== x); render(); });
      $('lvlNao').onclick = () => { $('lvl').style.display = 'none'; fichaG(); };
      $('lvlOk').onclick = () => {
        const r = CC.subirNivel(e, esc);
        if (!r.ok) { msg = r.txt; render(); return; }
        $('lvl').style.display = 'none'; fgMsg = r.txt; marcarNivel(); fichaG();
      };
    };
    render(); $('lvl').style.display = 'flex';
  }
  let fgSel = null, fgMsg = '';
  const emBatalha = () => telaAtual === 'batalha';
  function fichaG() {
    const g = CC.grupoIds; if (!fgSel || !g.includes(fgSel)) fgSel = g[0];
    const e = elenco(fgSel), p = CC.criarDoElenco(e.id, g.indexOf(e.id)), q = e.equip, cl = CC.CLASSES[e.classe];
    $('fgAbas').innerHTML = g.map(id => '<button data-id="' + id + '" class="' + (id === fgSel ? 'on' : '') + '">' + elenco(id).nome + '</button>').join('');
    $('fgAbas').querySelectorAll('button').forEach(b => b.onclick = () => { fgSel = b.dataset.id; fgMsg = ''; fichaG(); });
    const A = [['FOR', 'for'], ['DES', 'des'], ['CON', 'con'], ['INT', 'int'], ['SAB', 'sab'], ['CAR', 'car']];
    const a0 = CC.ARMAS[q.arma], atq = CC.bonusAtaque(p, a0, a0.cat === 'disparo' ? 'disparo' : 'corpo'), sg = x => (x >= 0 ? '+' : '') + x;
    $('fgE').innerHTML = '<h2>' + e.nome + '</h2><div style="color:#bda97f">' + cl.nome + ' · Nível ' + e.nivel + (e.principal ? ' · principal' : '') + '</div><div style="color:#bda97f;font-size:14px">XP ' + p.xp + (e.nivel < 10 ? ' / ' + CC.XP_NIVEL[e.nivel] : ' (nível máximo)') + '</div>' + (CC.nivelPendente(e) > 0 ? '<button class="bt verm" id="fgLvl" style="margin-top:8px;padding:8px 14px;font-size:17px"' + (emBatalha() ? ' disabled' : '') + '>Subir para o nível ' + (e.nivel + 1) + '</button>' : '') +
      '<h4>Atributos</h4><table>' + A.map(([n, k]) => '<tr><td>' + n + '</td><td>' + p.attr[k] + '</td><td>' + modTxt(p.attr[k]) + '</td></tr>').join('') + '</table>' +
      '<h4>Combate</h4><table><tr><td>PV</td><td>' + p.pv + '/' + p.pvMax + (p.vidaExtra ? ' (+' + p.vidaExtra + ' VE)' : '') + '</td></tr><tr><td>CA</td><td>' + p.caBase + '</td></tr><tr><td>Ataque</td><td>' + sg(atq) + '</td></tr><tr><td>Deslocamento</td><td>' + p.deslM + ' m</td></tr><tr><td>Carga</td><td style="color:' + (p.faixaCarga ? '#ff8a6a' : 'inherit') + '">' + kgTxt(p.peso) + ' / ' + kgTxt(p.carga) + '</td></tr></table>' + (p.faixaCarga ? '<div style="font-size:13px;color:#ff8a6a">' + (p.faixaCarga === 3 ? 'Carga excessiva: não consegue andar.' : 'Sobrecarregado: deslocamento reduzido.') + '</div>' : '') +
      '<h4>Resistências</h4><table><tr><td>Fortitude</td><td>' + p.res.fort + '%</td></tr><tr><td>Reflexos</td><td>' + p.res.ref + '%</td></tr><tr><td>Vontade</td><td>' + p.res.von + '%</td></tr></table>';
    const maoDir = q.arma === 'desarmado' ? null : q.arma, dois = maoDir && CC.ARMAS[maoDir].mao === 2;
    const livre = emBatalha() ? ' disabled' : '';
    let E = '';
    if (dois) E = '<span class="nome" style="color:#bda97f">ocupada (' + CC.ARMAS[q.arma].nome + ' usa duas mãos)</span>';
    else if (q.arma2) E = '<span class="nome">' + CC.ARMAS[q.arma2].nome + ' <small>' + CC.ARMAS[q.arma2].dano + '</small></span><button class="mini" data-r="E"' + livre + '>Remover</button>';
    else if (q.esc !== 'nenhum') E = '<span class="nome">' + CC.ESCUDOS[q.esc].nome + ' <small>+' + CC.ESCUDOS[q.esc].ca + ' CA</small></span><button class="mini" data-r="E"' + livre + '>Remover</button>';
    else E = '<span class="nome" style="color:#7a6a52">livre</span>';
    const slots = '<h4>Equipamento</h4>' +
      '<div class="esp"><span class="rot">Armadura</span>' + (q.arm !== 'nenhuma' ? '<span class="nome">' + CC.ARMADURAS[q.arm].nome + ' <small>CA ' + CC.ARMADURAS[q.arm].ca + '</small></span><button class="mini" data-r="arm"' + livre + '>Remover</button>' : '<span class="nome" style="color:#7a6a52">nenhuma</span>') + '</div>' +
      '<div class="esp"><span class="rot">Mão direita</span>' + (maoDir ? '<span class="nome">' + CC.ARMAS[maoDir].nome + ' <small>' + CC.ARMAS[maoDir].dano + (dois ? ' · duas mãos' : '') + '</small></span><button class="mini" data-r="D"' + livre + '>Remover</button>' : '<span class="nome" style="color:#7a6a52">desarmado (1d3)</span>') + '</div>' +
      '<div class="esp' + (dois ? ' bloq' : '') + '"><span class="rot">Mão esquerda</span>' + E + '</div>' +
      (q.mag || []).map(k => { const x = CC.ENC[k]; return '<div class="esp"><span class="rot">' + (x.tipo === 'anel' ? 'Anel' : x.tipo === 'varinha' ? 'Varinha' : 'Item') + '</span><span class="nome" title="' + x.desc + '">' + x.nome + ((q.maldito || []).includes(k) ? ' <small style="color:#ff8a6a">amaldiçoado</small>' : '') + '</span><button class="mini" data-r="M:' + k + '"' + livre + '>Remover</button></div>'; }).join('') +
      CC.emUso(p).map(x => '<div style="font-size:12.5px;color:#c9b4ef;padding:2px 6px"><b>' + x.nome + '.</b> ' + (x.desc || (CC.POCOES[x.k] || {}).desc || '') + (x.ni ? ' <span style="color:#ff8a6a">Sem efeito no jogo.</span>' : '') + '</div>').join('');
    const outros = g.filter(x => x !== e.id && !elenco(x).morto);
    const enviar = (id, i) => !CC.podeEnviar(id) || emBatalha() || !outros.length ? '' :
      '<div class="env">Enviar para ' + outros.map(x => '<button class="mini" data-env="' + i + '" data-para="' + x + '">' + elenco(x).nome + '</button>').join('') + '</div>';
    const mochila = e.inv.length ? e.inv.map((id, i) => {
      const it = CC.itemInfo(id), d = it.d, er = CC.podeUsar(e.classe, id), info = it.tipo === 'arma' ? d.dano + (d.mao === 2 ? ' · 2 mãos' : '') : it.tipo === 'armadura' ? 'CA ' + d.ca : it.tipo === 'escudo' ? '+' + d.ca + ' CA' : d.desc;
      const off = (emBatalha() || er) ? ' disabled title="' + (er || 'Sem trocas durante o combate') + '"' : '';
      let bts;
      if (it.oculto) return emBatalha() ? '<div class="mi2"><span class="n">' + d.nome + ' <small>' + kgTxt(d.kg || 0) + '</small></span></div>' : '<div class="mi2"><span class="n">' + d.nome + ' <small>' + kgTxt(d.kg || 0) + (er ? ' · classe não usa' : '') + '</small></span><button class="mini" data-i="' + i + '">Identificar</button>' + (er ? '' : '<button class="mini" data-e="' + i + '">Usar sem identificar</button>') + '</div>' + enviar(id, i);
      if (it.tipo === 'magico') bts = '<button class="mini" data-e="' + i + '"' + off + '>Usar</button>';
      else if (it.tipo === 'objeto') { const uso = CC.USO_OBJETO[it.k]; bts = '<span style="color:' + (uso ? '#c9b98a' : '#7a6a52') + ';font-size:12px">' + (uso ? uso : 'sem uso em combate') + (CC.CARGAS[it.k] ? ' · ' + CC.cargaRestante(e, it.k) + ' uso(s)' : '') + '</span>'; }
      else if (it.tipo === 'pocao' || it.tipo === 'pergaminho') {
        const alvos = emBatalha() ? null : it.tipo === 'pocao' ? CC.alvosDaPocao(e.id, id) : CC.alvosDoPergaminho(e.id, id);
        if (alvos && alvos.length) bts = alvos.map(a => '<button class="mini" data-u="' + i + '" data-a="' + (a ? a.id : '') + '">' + (it.tipo === 'pergaminho' ? 'Ler' + (a ? ' em ' + a.nome : '') : a === e ? 'Beber' : 'Dar a ' + a.nome) + '</button>').join('');
        else bts = '<span style="color:#7a6a52;font-size:12px">' + (emBatalha() ? 'usar pelas ações da batalha' : it.tipo === 'pocao' && d.cura ? 'PV no máximo' : 'sem efeito fora de combate agora') + '</span>';
      }
      else if (it.tipo === 'arma' && d.mao === 1) bts = '<button class="mini" data-e="' + i + '" data-l="D"' + off + '>Mão D</button><button class="mini" data-e="' + i + '" data-l="E"' + off + '>Mão E</button>';
      else bts = '<button class="mini" data-e="' + i + '"' + off + '>Equipar</button>';
      return '<div class="mi2' + (er ? ' nao' : '') + '" title="' + (d.enc ? d.desc : '') + '"><span class="n">' + d.nome + ' <small>' + (info || '') + ' · ' + kgTxt(d.kg || 0) + (er ? ' · classe não usa' : '') + '</small></span>' + bts + '</div>' + enviar(id, i);
    }).join('') : '<div style="color:#7a6a52;padding:6px">Mochila vazia.</div>';
    $('fgM').innerHTML = slots + '<h4>Mochila · ' + e.ouro + ' mo · ' + kgTxt(p.peso) + ' carregados</h4><div style="font-size:12.5px;color:#a89468;padding:0 6px 4px">A mochila pesa ' + kgTxt(CC.KG_MOCHILA) + ' e cada 100 moedas pesam 0,35 kg.</div>' + mochila;
    $('fgM').querySelectorAll('[data-r]').forEach(b => b.onclick = () => { fgMsg = CC.desequipar(e, b.dataset.r) === false ? 'Item amaldiçoado: ' + e.nome + ' não consegue largá-lo. Só Quebrar a Maldição encerra.' : ''; fichaG(); });
    $('fgM').querySelectorAll('[data-u]').forEach(b => b.onclick = () => {
      const item = e.inv[+b.dataset.u], r = item[0] === 'P' ? CC.usarPocaoFora(e.id, item, b.dataset.a) : CC.usarPergaminhoFora(e.id, item, b.dataset.a || null);
      fgMsg = r.txt; fichaG();
    });
    $('fgM').querySelectorAll('[data-e]').forEach(b => b.onclick = () => { CC.avisoItem = ''; fgMsg = CC.equipar(e, e.inv[+b.dataset.e], b.dataset.l) || CC.avisoItem || ''; fichaG(); });
    $('fgM').querySelectorAll('[data-i]').forEach(b => b.onclick = () => { fgMsg = CC.identificar(e, e.inv[+b.dataset.i]).txt; fichaG(); });
    $('fgM').querySelectorAll('[data-env]').forEach(b => b.onclick = () => { fgMsg = CC.enviarItem(e, b.dataset.para, e.inv[+b.dataset.env]); fichaG(); });
    if ($('fgLvl')) $('fgLvl').onclick = () => abrirNivel(e);
    const ok2 = CC.duasArmasOk(p);
    $('fgD').innerHTML = '<h4>Habilidades</h4><div style="font-size:14px;line-height:1.4;color:#d8c8a0">' + HAB[e.classe] + '</div>' +
      '<h4>Ataque com duas armas</h4><div style="font-size:14px;line-height:1.4;color:' + (ok2 ? '#8fd18f' : '#bda97f') + '">' + (ok2 ? 'Disponível: uma arma de uma mão em cada mão. Dois ataques com a mesma ação, −2 em cada jogada; a segunda arma causa apenas o dado de dano da arma.' : 'Exige uma arma corpo a corpo de uma mão em cada mão, sem escudo.') + '</div>' +
      '<h4>Pode usar</h4><div style="font-size:13.5px;line-height:1.4;color:#bda97f">Armaduras: ' + cl.arm.filter(k => k !== 'nenhuma').map(k => CC.ARMADURAS[k].nome).join(', ') + '.<br>Escudos: ' + (cl.esc.filter(k => k !== 'nenhum').map(k => CC.ESCUDOS[k].nome).join(', ') || 'nenhum') + '.</div>';
    $('fgMsg').textContent = fgMsg || (emBatalha() ? 'Não é possível trocar equipamento durante o combate.' : '');
  }
  $('btnFicha').onclick = () => { $('fichaG').style.display = 'flex'; fichaG(); };
  $('fgFechar').onclick = () => { $('fichaG').style.display = 'none'; if (telaAtual === 'taverna') taverna(); else if (telaAtual === 'ferraria') ferraria(); else if (telaAtual === 'estalagem') estalagem(); else if (telaAtual === 'templo') templo(); };

  Object.assign(UI, { mostrar, cidade, voltarMapa, desenharPinos, listaAventuras, novaBatalha, escolher, nomesClasse: NOMES_CL, telaAtual: () => telaAtual,
    continuar: () => { if (CC.carregar()) { tvSel = null; fgSel = (CC.ELENCO.find(e => e.principal) || CC.ELENCO[0]).id; mostrar(CC.local === 'vila' ? 'cidade' : 'mundo'); if (CC.local === 'vila') cidade(); else voltarMapa(); } } });
  desenharPinos(); listaAventuras(); ajustar(); UI.b = null; requestAnimationFrame(desenhar);
  mostrar('titulo');
})();
