/* Caos & Conquistas Tático — interface de combate (canvas isométrico em hexágonos). */
(function () {
  'use strict';
  const CC = window.CC, K = CC.K, DIRS = CC.DIRS, UI = window.UI;
  const $ = id => document.getElementById(id);
  const { cv, S, raw, cel2px, px2cel, celDe, ajustar, ALT_PEDRA, sobreRocha, pos2, corDe, shade, inicial, fxAdd, desenhar } = window.R;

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

  // Efeito do motor sobre unidades ou pontos: converte o evento 'fx' em animação
  async function tocarFx(e, b) {
    const U = id => { const u = b.u(id); return u && !b.escondido(u) ? pos2(u) : null; };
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
  function flut(u, txt, cor, crit) { if (UI.b.escondido(u)) return; const p = pos2(u); UI.flut.push({ x: p.x, y: p.y - ((UI.alt && UI.alt[u.id]) || 60) * UI.off.k * .8, txt, cor, t: performance.now(), crit }); }
  async function tween(u, de, para, ms, vira) {
    if (vira !== false) UI.rumo(u, para.x - de.x, para.y - de.y);
    const t0 = performance.now();
    return new Promise(res => { (function f() { const t = Math.min(1, (performance.now() - t0) / ms); UI.rx[u.id] = { x: de.x + (para.x - de.x) * t, y: de.y + (para.y - de.y) * t }; if (t < 1) requestAnimationFrame(f); else res(); })(); });
  }
  const som = n => UI.som && UI.som(n);
  async function tocar() {
    const b = UI.b;
    while (b.eventos.length) {
      const e = b.eventos.shift();
      if (e.tipo === 'log') { addLog(e.txt, e.cls); continue; }
      if (e.tipo === 'mover') {
        const u = b.u(e.id); const pts = e.caminho.map(p => cel2px(p.q, p.r));
        const off = (b.cels(u).length > 1) ? (() => { const c = b.cels(u), cen = b.centro(u); return { dq: cen.q - u.pos.q, dr: cen.r - u.pos.r }; })() : { dq: 0, dr: 0 };
        const P = e.caminho.map(p => { const x = cel2px(p.q + off.dq, p.r + off.dr); if (b.cels(u, p).every(sobreRocha)) x.y -= ALT_PEDRA * UI.off.k; return x; });
        UI.animar(u.id, 'a', 480, true);
        for (let i = 1; i < P.length; i++) { if (!b.escondido(u)) som('passo'); await tween(u, P[i - 1], P[i], 150); }
        delete UI.rx[u.id]; delete UI.anim[u.id]; continue;
      }
      if (e.tipo === 'fx') { await tocarFx(e, b); continue; }
      if (e.tipo === 'texto') { const tu = b.u(e.id); if (tu && tu.pos) { flut(tu, e.txt, e.cor, true); await esp(700); } continue; }
      if (e.tipo === 'ataque') {
        const a = b.u(e.de), t = b.u(e.para), pa = pos2(a), pt = pos2(t);
        const K1 = UI.off.k, dir = pt.x < pa.x ? -1 : 1, aV = !b.escondido(a), nomeAtq = (e.atq && e.atq.nome || e.nome || '') + ''; UI.olhar(a, pt); UI.animar(a.id, 'g', 460);
        if (e.modo !== 'corpo') { await esp(210); som('flecha'); const am = (a.pj && !a.forma && a.equip && a.equip.arma) || (/gigante|ettin|ciclope|ogro/.test(a.monstroId || '') ? 'pedra' : /manticora/.test(a.monstroId || '') ? 'lanca' : nomeAtq); UI.proj = UI.proj || []; const dur = 170 + Math.min(260, Math.hypot(pt.x - pa.x, pt.y - pa.y) * .5); UI.proj.push({ x0: pa.x + dir * 12 * K1, y0: pa.y - 40 * K1, x1: pt.x, y1: pt.y - 32 * K1, t: performance.now(), dur, reto: /besta/i.test(am), tipo: /funda|pedra|rocha/i.test(am) ? 'pedra' : /azagaia|lan|pique|tridente/i.test(am) ? 'lanca' : 'flecha', gira: /machad|martelo|adaga|funda/i.test(am) }); await esp(dur); }
        else { const L = Math.hypot(pt.x - pa.x, pt.y - pa.y) || 1, av = Math.min(L * .4, 26 * K1), m = { x: pa.x + (pt.x - pa.x) / L * av, y: pa.y + (pt.y - pa.y) / L * av }; som('golpe'); await tween(a, pa, m, 170, false); fxAdd({ k: 'golpe', dur: 300, x: pt.x - dir * 6 * K1, y: pt.y - 32 * K1, dir, acertou: e.acertou && !e.imune }); await esp(70); tween(a, m, pa, 170, false).then(() => { delete UI.rx[a.id]; }); }
        som(e.acertou ? (e.crit ? 'critico' : 'acerto') : 'erro');
        if (e.acertou) { if (t.pos) UI.animar(t.id, 'f', 260); if (e.crit) { UI.tremor = { t: performance.now(), dur: 280, f: 7 }; } }
        else if (e.modo === 'corpo' || true) { if (!t.inconsciente) { const d = { x: pt.x + dir * 9 * K1, y: pt.y }; tween(t, pt, d, 80, false).then(() => tween(t, d, pt, 120, false)).then(() => { delete UI.rx[t.id]; }); } }
        if (e.acertou) { UI.flash[t.id] = 1; setTimeout(() => delete UI.flash[t.id], 120); } else flut(t, e.espelho ? 'cópia!' : e.imune ? 'imune!' : 'errou', e.espelho ? '#d0b8ff' : e.imune ? '#9fb4d8' : '#c8c0aa');
        await esp(150); delete UI.rx[a.id]; continue;
      }
      if (e.tipo === 'magia') {
        const a = b.u(e.de), pa = pos2(a); let pt;
        if (b.escondido(a)) continue;
        if (typeof e.alvo === 'string') pt = b.escondido(b.u(e.alvo)) ? pa : pos2(b.u(e.alvo)); else pt = cel2px(e.alvo.q, e.alvo.r);
        const mg = CC.MAGIAS[e.magia], fm = FXM[e.magia] || {}, cor = fm.proj || fm.raio || fm.aura || (mg.tipo === 'divina' ? '#ffe9a0' : '#c59aff');
        const eu = typeof e.alvo === 'string' && e.alvo === e.de;
        if (e.falha) {   // a magia se desfaz na mão do conjurador: som próprio, sem brilho nem projétil
          UI.animar(a.id, 'c', 500); som('falha'); fxAdd({ k: 'burst', dur: 420, x: pa.x, y: pa.y - 26, cor: '#6b6474' }); flut(a, 'A magia falhou', '#b9a9c4'); await esp(620); continue;
        }
        if (!eu) UI.olhar(a, pt); UI.animar(a.id, 'c', 900); som(/fogo|chama|ardente|sopro/.test(e.magia) ? 'fogo' : /raio|faisca|relamp/.test(e.magia) ? 'raio' : mg.tipo === 'divina' ? 'divina' : 'magia');
        fxAdd({ k: 'aura', dur: 900, x: pa.x, y: pa.y, cor }); await esp(340);   // o conjurador brilha
        if (!eu) {
          if (fm.raio) fxAdd({ k: 'raio', dur: 340, x0: pa.x, y0: pa.y - 30, x1: pt.x, y1: pt.y - 24, cor: fm.raio });
          else fxAdd({ k: 'proj', dur: 380, x0: pa.x, y0: pa.y - 30, x1: pt.x, y1: pt.y - 24, cor });
          await esp(360);
        } else await esp(250);
        if (fm.burst) fxAdd({ k: 'burst', dur: 520, x: pt.x, y: pt.y - 22, cor: fm.burst });
        if (fm.aura && !eu) fxAdd({ k: 'aura', dur: 800, x: pt.x, y: pt.y, cor: fm.aura });
        await esp(120); continue;
      }
      if (e.tipo === 'dano') { const u = b.u(e.id); UI.pvVis[u.id] = Math.max(0, (UI.pvVis[u.id] !== undefined ? UI.pvVis[u.id] : u.pv + e.n) - e.n); flut(u, '-' + e.n, '#ff6a5a', e.n >= 10); UI.flash[u.id] = 1; setTimeout(() => delete UI.flash[u.id], 120); if (u.pos) UI.animar(u.id, 'f', 280); if (e.n >= 12) UI.tremor = { t: performance.now(), dur: 260, f: Math.min(9, 3 + e.n / 6) }; await esp(190); continue; }
      if (e.tipo === 'cura') { som('cura'); const u = b.u(e.id); UI.pvVis[u.id] = Math.min(u.pvMax, (UI.pvVis[u.id] !== undefined ? UI.pvVis[u.id] : u.pv - e.n) + e.n); flut(u, '+' + e.n, '#7aeaa0'); await esp(160); continue; }
      if (e.tipo === 'morte' || e.tipo === 'fuga') { if (e.tipo === 'morte') som('morte'); UI.vis[e.id] = e.tipo === 'fuga' ? 0 : 1; await esp(260); if (e.tipo === 'fuga') UI.vis[e.id] = 0; continue; }
    }
  }
  function sincronizar() { UI.pvVis = {}; UI.vis = {}; UI.rx = {}; UI.anim = {}; }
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
    const armar = () => { if (mg.alc === 0 || mg.imediato) { executar(() => { if (!b.conjurar(u, m, u, null, { palavra: UI.palavra })) dica('Não foi possível conjurar.'); }).then(() => proximoOuFim()); return; } UI.modo = 'magia'; UI.magia = m; UI.perg = null; dica(mg.nome + ': ' + (mg.alvo === 'ponto' ? 'escolha o hexágono' : mg.alvo === 'corpo' ? 'escolha o corpo' : 'escolha o alvo') + ' (alcance ' + String(mg.alc * 1.5).replace('.', ',') + ' m).'); atualizar(); };
    UI.palavra = null;
    if (m === 'ordem') { UI.modo = 'magia'; UI.magia = m; UI.perg = null; escolherPalavra(m, w => { dica('Ordem "' + w + '": clique num inimigo a até 9 m.'); atualizar(); }); atualizar(); return; }
    if (mg.opcoes) { escolher(mg.nome + ': escolha', mg.opcoes, w => { UI.palavra = w; armar(); }); return; }
    armar();
  }
  function botaoMagia(u, m) {
    const mg = CC.MAGIAS[m], mot = motivoMagia(u, m);
    const e = btn(nomeMagia(m), mot || (mg.ni ? 'efeito não implementado' : mg.livre ? 'usa a reação · ' + u.dados + 'd6' : u.dados + 'd6'), () => usarMagia(u, m), { on: UI.modo === 'magia' && UI.magia === m && !UI.perg, off: !!mot });
    e.dataset.dica = CC.textoMagia(m); return e;
  }
  function abrirGrimorio(u, lista) {
    escolher('Grimório de ' + u.nome + ' (' + u.dados + 'd6)', lista.map(m => { const mot = motivoMagia(u, m), mg = CC.MAGIAS[m]; return [mot ? '' : m, nomeMagia(m) + (mot ? ' (' + mot + ')' : mg.ni ? ' (efeito não implementado)' : ''), mg.desc]; }), m => { if (!m) { abrirGrimorio(u, lista); return; } usarMagia(u, m); });
  }

  /* ---------- painéis ---------- */
  // O registro não cita inimigo Oculto: nem o movimento, nem o que o atinge.
  const citaEscondido = txt => !!UI.b && UI.b.unidades.some(u => UI.b.escondido(u) && new RegExp(u.nome.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?!\\s*\\d)').test(txt));
  function addLog(txt, cls) {
    if (citaEscondido(txt)) return;
    const el = $('diarioL'), d = document.createElement('div'); d.className = cls || ''; d.textContent = cls === 'rodada' ? txt.replace(/^—\s*|\s*—$/g, '') : txt; el.appendChild(d); el.scrollTop = el.scrollHeight;
  }
  $('diarioX').onclick = () => { const g = $('diario').classList.toggle('grande'); $('diarioX').textContent = g ? 'Recolher' : 'Ampliar'; $('diarioL').scrollTop = $('diarioL').scrollHeight; };
  function dica(t) { const e = $('dica'); if (!t) { e.style.opacity = 0; return; } e.textContent = t; e.style.opacity = 1; }
  const retratoDe = u => '<div class="face" style="--c1:' + shade(corDe(u), 45) + ';--c2:' + shade(corDe(u), -60) + '">' + CC.VIS.retratoU(u) + '</div>';
  // Ordem de ação: os heróis em cima, os inimigos à vista embaixo.
  function ordemPainel() {
    const b = UI.b, el = $('ordem'); el.innerHTML = '';
    const lista = b.unidades.filter(u => u.vivo && !u.fugiu && (u.lado === 'a' || b.visivelAoGrupo(u))).sort((a, c) => (a.lado === 'a' ? 0 : 1) - (c.lado === 'a' ? 0 : 1));
    for (const u of lista) {
      const c = document.createElement('div'), num = !u.pj && /(\d+)\s*$/.exec(u.nome);
      c.className = 'retrato ' + u.lado + (UI.sel === u.id ? ' sel' : '') + ((u.inconsciente || u.cond.petrificado) ? ' off' : '') + (u.pj && b.fase === 'a' && !u.acao && u.mov === 0 && !u.inconsciente ? ' feito' : '');
      c.title = u.nome + ' — ' + u.pv + '/' + u.pvMax + ' PV';
      c.innerHTML = retratoDe(u) + (num ? '<em>' + num[1] + '</em>' : '') + '<small><i style="width:' + Math.round(100 * Math.max(0, u.pv) / u.pvMax) + '%"></i></small>';
      c.onclick = () => { if (u.pj && !UI.trava) selecionar(u.id); };
      el.appendChild(c);
    }
    el.classList.toggle('duplo', lista.length > Math.floor((innerHeight - 190) / 60));
  }
  function fichaPainel() {
    const b = UI.b, u = UI.sel && b.u(UI.sel); const r = $('retrato'), dd = $('dados');
    if (!u) { r.className = ''; r.innerHTML = ''; dd.innerHTML = '<div class="cl">Selecione um herói.</div>'; return; }
    r.className = u.lado; r.innerHTML = retratoDe(u);
    const aq = b.ataquesDe(u)[UI.atqIdx || 0] || b.ataquesDe(u)[0];
    const bonus = aq ? (aq.bonus >= 0 ? '+' : '') + aq.bonus : '—';
    const dn = aq ? aq.dano.n + 'd' + aq.dano.f + (((aq.dano.bonus || 0) + (aq.bonusDano || 0)) ? (((aq.dano.bonus || 0) + (aq.bonusDano || 0)) > 0 ? '+' : '') + ((aq.dano.bonus || 0) + (aq.bonusDano || 0)) : '') : '—';
    const lin = (n, v) => '<div class="linha"><span>' + n + '</span><span>' + v + '</span></div>';
    const barra = (cls, pct, txt) => '<div class="barra ' + cls + '"><i style="width:' + pct + '%"></i><span>' + txt + '</span></div>';
    dd.innerHTML = '<div class="quem"><h2>' + u.nome + '</h2><div class="cl">' + (u.tipoTxt || '') + (u.pj ? ' · Nível ' + u.nivel : '') + '</div>' +
      barra('pv', Math.round(100 * Math.max(0, u.pv) / u.pvMax), 'PV ' + u.pv + ' / ' + u.pvMax) +
      (u.dados ? barra('mg', 100, 'Conjuração ' + u.dados + 'd6') : '') +
      (u.pj ? '<div class="selos"><span class="' + (u.acao ? 'on' : '') + '">Ação</span><span class="' + (u.mov > 0 ? 'on' : '') + '">Movimento</span><span class="' + (b.temReacao(u) ? 'on' : '') + '">Reação</span></div>' : '') +
      (u.pj && u.classe === 'halfling' && u.usosMax && u.usosMax.sorte ? '<div class="cl">Sorte ' + u.usos.sorte + ' / ' + u.usosMax.sorte + '</div>' : '') +
      (u.pj && u.classe === 'anao' ? '<div class="cl">Duro de Matar: ' + (u.usos.duroDeMatar > 0 ? 'disponível' : 'já usado') + '</div>' : '') + '</div>' +
      '<div class="nums">' + lin('CA', b.ca(u)) + lin('Ataque', bonus) + lin('Dano', dn) + lin('Mov', u.mov + ' / ' + b.deslHex(u)) + '</div>';
  }
  /* Cada ação vira um botão com ícone. O detalhe (e o motivo de estar bloqueada) aparece ao passar o ponteiro. */
  const ACOES = [   // [texto do botão, ícone, grupo: 1 atacar, 2 mover, 3 magias e itens, 4 táticas]
    [/^Mover/, 'a_mover', 2], [/^Atacar/, 'a_atacar', 1], [/^Investida/, 'a_investida', 1], [/^Atq\. concentrado/, 'a_concentrado', 1], [/^Manobra/, 'a_manobra', 1], [/^Fugir/, 'a_fugir', 4], [/^Correr/, 'a_correr', 2], [/^Esconder/, 'a_esconder', 2], [/^(Subir|Descer)/, 'a_subir', 2],
    [/^Livrar/, 'a_livrar', 4], [/^Soltar/, 'a_soltar', 4], [/^Apanhar/, 'a_apanhar', 4], [/^Recarregar/, 'a_recarregar', 1], [/^(Escapar|Arrancar)/, 'a_escapar', 4], [/^(Encarar|Desviar o olhar)/, 'a_olhar', 4], [/^Defesa/, 'a_defesa', 4], [/^Estancar/, 'a_estancar', 4], [/^Rolar ao chão/, 'a_fogo', 4],
    [/^Grimório/, 'a_grimorio', 3], [/Poder (Divino|Arcano)|^Desistir do poder/, 'a_poder', 3], [/Fúria/, 'a_furia', 3], [/^Cura pelas/, 'a_cura', 3], [/^(Metamorfose|Forma normal)/, 'a_forma', 3], [/^(Beber|Dar poção)/, 'a_beber', 3], [/^Ler/, 'a_ler', 3], [/^Arremessar/, 'a_arremessar', 1], [/^Soprar/, 'a_sopro', 3],
    [/^(Apagar luz|Acender)/, 'a_luz', 4], [/^Procurar/, 'a_procurar', 4], [/^Desarmar/, 'a_desarmar', 4], [/^Equipamento/, 'a_equip', 4], [/^Empunhar/, 'a_empunhar', 4], [/Dado de Osvald/, 'a_dado', 4], [/Estrela de Sigrun/, 'a_estrela', 4],
    [/^Terminar vez/, 'a_fim', 9], [/^Encerrar rodada/, 'a_rodada', 9], [/^Role a iniciativa/, 'a_dado', 9], [/^Turno dos inimigos/, 'a_rodada', 9]
  ];
  function btn(txt, sub, fn, o) {
    const e = document.createElement('button'), limpo = String(txt).replace(/<[^>]+>/g, ''), r = ACOES.find(a => a[0].test(limpo));
    let icone = r ? r[1] : 'a_magia', rotulo = txt, selo = '';
    const uso = /(\d+) uso\(s\)/.exec(sub || '') || /×(\d+)/.exec(sub || '');
    if (uso) selo = uso[1];
    const item = String(sub || '').split(' · ')[0].replace(/ ×\d+$/, '');
    if (/^Atacar/.test(limpo) && item) rotulo = item;   // o botão de ataque leva o nome da arma
    else if (/^(Beber|Ler|Dar poção)/.test(limpo) && item) rotulo = limpo.split(' ')[0] + ' ' + item.replace(/^(Poção|Pergaminho)( de|:)? /, '');
    if (/^Atacar/.test(limpo) && /arco|besta|funda|azagaia|dardo/i.test(item)) icone = 'a_distancia';
    if (rotulo === 'Equipamento') rotulo = 'Equipar';
    else if (rotulo !== txt) rotulo = rotulo.charAt(0).toUpperCase() + rotulo.slice(1);
    e.className = 'btn g' + (r ? r[2] : 3) + (o && o.on ? ' on' : '') + (o && o.cls ? ' ' + o.cls : '');
    e.innerHTML = CC.svg(icone) + '<span class="rot">' + rotulo + '</span>' + (selo ? '<b class="selo">' + selo + '</b>' : '');
    e.disabled = !!(o && o.off) || UI.trava; e.onclick = fn;
    e.dataset.tit = txt; e.dataset.sub = sub || '';
    return e;
  }
  // Legenda do botão sob o ponteiro (funciona também nos botões bloqueados)
  addEventListener('mousemove', ev => {
    const caixa = $('bdica'), alvo = telaAtual === 'batalha' && document.elementFromPoint(ev.clientX, ev.clientY), e = alvo && alvo.closest && alvo.closest('#acoes .btn');
    if (!e) { caixa.style.display = 'none'; return; }
    caixa.innerHTML = '<b>' + e.dataset.tit + '</b>' + (e.dataset.sub ? '<span class="' + (e.disabled ? 'nao' : '') + '">' + e.dataset.sub + '</span>' : '') + (e.dataset.dica ? '<p>' + e.dataset.dica + '</p>' : '');
    caixa.style.display = 'block';
    const q = e.getBoundingClientRect(); caixa.style.left = Math.max(8, Math.min(innerWidth - caixa.offsetWidth - 8, q.left + q.width / 2 - caixa.offsetWidth / 2)) + 'px'; caixa.style.top = (q.top - caixa.offsetHeight - 8) + 'px';
  });
  // Desviar o olhar: heróis e ajudantes, diante de qualquer criatura com poder no olhar. Quem já desviou sempre pode voltar a encarar.
  const temOlhar = h => !!h && !!(h.olhar || h.olharMortal || h.olharParalisante || h.olharBeleza);
  function botaoOlhar(b, u, el) {
    const on = !!u.cond.desviaOlhar;
    if (!on && !b.unidades.some(x => x.lado !== u.lado && temOlhar(x.hab) && b.naMesa(x) && !b.escondido(x))) return;
    el.appendChild(btn(on ? 'Encarar' : 'Desviar o olhar', on ? 'volta a ver o inimigo' : 'imune ao olhar; ataca c/ desv.', () => executar(() => b.desviarOlhar(u, !on)), { on }));
  }
  function acoesPainel() {
    const b = UI.b, el = $('acoes'); el.innerHTML = '';
    const u = UI.sel && b.u(UI.sel);
    if (!b.fase) { el.appendChild(btn('Role a iniciativa', '', () => { }, { off: 1, cls: 'aviso' })); return; }
    if (b.fase !== 'a') { el.appendChild(btn('Turno dos inimigos…', '', () => { }, { off: 1, cls: 'aviso' })); return; }
    if (u && u.cond.polimorfo && !u.inconsciente && !u.cond.petrificado) {   // ovelha: só anda
      el.appendChild(btn('Mover', u.mov + ' hex', () => { UI.modo = 'mover'; atualizar(); }, { on: UI.modo === 'mover', off: u.mov <= 0 }));
      el.appendChild(btn('Terminar vez', '', () => passarVez(u), { cls: 'fim' }));
    } else if (u && u.ajudante && !u.inconsciente && !u.cond.petrificado) {
      const tem = u.acao;
      el.appendChild(btn('Mover', u.mov + ' hex', () => { UI.modo = 'mover'; atualizar(); }, { on: UI.modo === 'mover', off: u.mov <= 0 }));
      el.appendChild(btn('Atacar', u.atqAj.nome, () => { UI.modo = 'atacar'; UI.atqIdx = 0; dica('Clique num inimigo marcado em vermelho.'); atualizar(); }, { on: UI.modo === 'atacar', off: !tem }));
      el.appendChild(btn('Defesa total', 'ataques c/ desvantagem', () => executar(() => b.defesaTotal(u)), { off: !tem }));
      el.appendChild(btn('Correr', b.motivoNaoCorrer(u) || 'troca a ação por +' + b.deslHex(u) + ' hex', () => executar(() => b.correr(u)).then(() => { UI.modo = 'mover'; atualizar(); }), { off: !!b.motivoNaoCorrer(u) }));
      botaoOlhar(b, u, el);
      if (u.cond.preso) el.appendChild(btn('Escapar', u.cond.preso.res ? 'repete o teste de Fortitude' : 'Atletismo ou Acrobacia CD ' + (u.cond.preso.cd || 12), () => executar(() => b.escapar(u)).then(() => proximoOuFim()), { off: !tem }));
      if (u.hab && u.hab.voo) el.appendChild(u.alto ? btn('Descer', 'pousa; gasta todo o movimento', () => executar(() => b.descer(u)), { off: u.mov <= 0 }) : btn('Subir', 'só voadores o atingem em corpo a corpo; gasta todo o movimento', () => executar(() => b.subir(u)), { off: u.mov <= 0 }));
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
      if (u.cond.preso) el.appendChild(btn('Escapar', u.cond.preso.res ? 'repete o teste de Fortitude' : 'Atletismo ou Acrobacia CD ' + (u.cond.preso.cd || 12), () => executar(() => b.escapar(u)).then(() => proximoOuFim()), { off: !tem }));
      botaoOlhar(b, u, el);
      el.appendChild(btn('Defesa total', 'ataques c/ desvantagem', () => executar(() => b.defesaTotal(u)), { off: !tem }));
      el.appendChild(btn('Correr', b.motivoNaoCorrer(u) || 'troca a ação por +' + b.deslHex(u) + ' hex', () => executar(() => b.correr(u)).then(() => { UI.modo = 'mover'; atualizar(); }), { off: !!b.motivoNaoCorrer(u) }));
      if (u.cond.sandalias || u.hab && u.hab.voo && !(u.hab.sucubo && u.aparencia === 'humana')) el.appendChild(u.alto ? btn('Descer', 'pousa; gasta todo o movimento', () => executar(() => b.descer(u)), { off: u.mov <= 0 }) : btn('Subir', 'só voadores o atingem em corpo a corpo; gasta todo o movimento', () => executar(() => b.subir(u)), { off: u.mov <= 0 }));
      if (u.pj && !u.forma && b.unidades.some(x => x.vivo && x.lado === u.lado && x.cond.sangrando && (x === u || b.dist(u, x) <= 1))) el.appendChild(btn('Estancar', 'Medicina CD 12 · você ou adjacente', () => { UI.modo = 'magia'; UI.magia = 'estancar'; UI.perg = null; dica('Estancar o sangramento: uma ação, Medicina CD 12 (sem maleta, com Desvantagem).'); atualizar(); }, { on: UI.modo === 'magia' && UI.magia === 'estancar', off: !tem }));
      if (u.cond.lento && u.cond.lento.lanca) el.appendChild(btn('Arrancar a lança', 'deixa de estar Lento', () => executar(() => b.arrancarLanca(u)).then(() => { UI.modo = 'mover'; atualizar(); }), { off: !tem }));
      if (u.cond.emChamas) el.appendChild(btn('Rolar ao chão', 'apaga o fogo', () => executar(() => b.rolarAoChao(u)), { off: !tem }));
      if (CC.CLASSES[u.classe].conj) {
        const lista = u.magias.filter(m => CC.MAGIAS[m] && !CC.MAGIAS[m].longa && !CC.SO_ANTES.includes(m));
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
        else for (const k of b.fontesDe(u)) el.appendChild(btn('Acender ' + CC.FONTES_LUZ[k].nome.toLowerCase(), 'ilumina ' + (CC.FONTES_LUZ[k].raio * 1.5) + ' m · usa a ação · exige um Kit de sobrevivência no grupo', () => executar(() => b.acenderLuz(u, k)).then(() => proximoOuFim()), { off: !tem || !b.temFogo() }));
      }
      for (const k of b.armasParaVeneno(u)) el.appendChild(btn('Envenenar arma', CC.ARMAS[k].nome + ' · ' + CC.cargaRestante(u.elenco, 'veneno') + ' uso(s)', () => executar(() => b.aplicarVeneno(u, k)).then(() => proximoOuFim()), {}));
      for (const x of b.alvosDasErvas(u)) el.appendChild(btn('Ervas soporíferas', x.nome, () => executar(() => b.aplicarErvas(u, x)).then(() => proximoOuFim()), {}));
      poderesPainel(b, u, el);
      if (b.armadilhas) {
        el.appendChild(btn('Procurar armadilhas', 'Investigação · área de 6 m', () => executar(() => b.procurarArmadilhas(u)).then(() => proximoOuFim()), { off: !u.acao }));
        for (const a of b.desarmaveis(u)) { const pode = CC.treinada(u, 'Ladinagem'); el.appendChild(btn('Desarmar ' + CC.ARMADILHAS[a.tipo].nome.toLowerCase(), pode ? 'Ladinagem CD ' + a.cd : 'só treinado em Ladinagem', () => executar(() => b.desarmarArmadilha(u, a.id)).then(() => proximoOuFim()), { off: !u.acao || !pode })); }
      }
      if (u.pj && u.elenco) el.appendChild(btn('Equipamento', u.sacou ? 'escudo ou outra arma: gasta a ação' : 'sacar uma arma: sem ação · escudo: gasta a ação', () => abrirEquip(u), {}));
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
        e.dataset.dica = CC.textoMagia(P.m); el.appendChild(e);
      } else if (P.tipo === 'ativo') el.appendChild(btn(P.a.nome, P.bloqueio || P.x.nome + ' · ' + P.resta + ' uso(s)', () => executar(() => b.usarPoder(u, P.x.k, P.a.id)).then(() => proximoOuFim()), { off: !tem || P.resta <= 0 || !!P.bloqueio }));
      else el.appendChild(btn('Soprar fogo', P.resta + ' uso(s) · cone de 4,5 m', () => { UI.modo = 'halito'; dica('Clique na direção do sopro.'); atualizar(); }, { on: UI.modo === 'halito', off: !tem }));
    }
    if (CC.emUso(u).some(x => x.dado) && !(u.usos.it_osvald >= 1)) el.appendChild(btn(u.cond.osvald ? 'Dado de Osvald: armado' : 'Usar o Dado de Osvald', 'rola de novo o próximo ataque ou teste de perícia que falhar', () => { u.cond.osvald = !u.cond.osvald; atualizar(); }, { on: !!u.cond.osvald }));
    if (CC.emUso(u).some(x => x.refaz) && !u.usos.it_sigrun) el.appendChild(btn(u.cond.sigrun === false ? 'Estrela de Sigrun: guardada' : 'Estrela de Sigrun: pronta', 'refaz o próximo teste que falhar', () => { u.cond.sigrun = u.cond.sigrun === false; atualizar(); }, { on: u.cond.sigrun !== false }));
    if (CC.emUso(u).some(x => x.k === 'manto_aster') && (u.usos.it_manto_aster_r || 0) < 3) el.appendChild(btn(u.cond.manto === false ? 'Manto de Aster: guardado' : 'Manto de Aster: pronto', (3 - (u.usos.it_manto_aster_r || 0)) + ' uso(s) · reduz à metade o próximo dano que não venha de um ataque; nos ataques, o jogo pergunta', () => { u.cond.manto = u.cond.manto === false; atualizar(); }, { on: u.cond.manto !== false }));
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
    UI.b.recolherArmas();
    const b = UI.b, v = b.fim === 'vitoria', fuga = b.fim === 'fuga';
    som(v ? 'vitoria' : 'derrota'); $('fimT').textContent = v ? 'Vitória' : b.retorno ? 'Retorno' : fuga ? 'Fuga' : 'Derrota';
    const pjs = b.unidades.filter(u => u.pj && !u.ajudante), vivos = pjs.filter(u => u.vivo);
    if (v) {
      const xp = b.xpGanho(), n = Math.max(1, vivos.filter(x => x.elenco).length), ponto = UI.ponto, et = UI.etapa;
      b.rec = CC.recompensaDe(ponto, et, xp); const ultima = b.rec.ultima, meio = b.rec.guardado !== undefined;
      const t = b.rec.tesouro, nome = id => CC.itemInfo(id).d.nome;
      let s = meio ? 'Inimigos derrotados: ' + xp + ' XP. A aventura já soma ' + b.rec.guardado + ' XP' + (b.rec.tabelas.length ? ' e um tesouro' : '') + ', que o grupo recebe se chegar ao fim dela.'
        : (CC.deUmaVez(ponto) && b.rec.xp !== xp ? 'Inimigos derrotados: ' + xp + ' XP nesta batalha e ' + b.rec.xp + ' XP em toda a aventura, ' : 'Inimigos derrotados: ' + xp + ' XP no total, ') + Math.floor(b.rec.xp / n) + ' XP para cada um dos ' + n + ' sobreviventes.';
      if (ponto && !ponto.livre) { const k = (CC.progresso[ponto.id] || 0) + 1; s += ponto.semMapa ? '' : '<br>' + (ultima ? '<b>Aventura concluída.</b>' : (et === (CC.progresso[ponto.id] || 0) ? 'Batalha ' + k + ' de ' + ponto.batalhas.length + ' vencida. A aventura segue sem descanso longo: sair daqui ou acampar conta como desistir.' : '')); }
      if (t) {
        s += '<br><br><b>' + 'Tesouro (tabela' + (b.rec.tabelas.length > 1 ? 's ' : ' ') + b.rec.tabelas.join(' e ') + ', d% ' + t.d100 + ')' + '</b><br>Moedas: ' + t.moedas + ' mo.<br>Gemas e obras de arte: ' + (t.partes || [t]).filter(x => x.nGemas).map(x => x.nGemas + ' de ' + x.valorGema + ' mo').join(', ') + ' (' + t.valorGemas + ' mo, vendidas na hora).';
        if (t.pergaminhos.length) s += '<br>Pergaminhos: ' + t.pergaminhos.map(nome).join(', ') + '.';
        if (t.pocoes.length) s += '<br>Poções: ' + t.pocoes.map(nome).join(', ') + '.';
        if (t.objetos && t.objetos.length) s += '<br><b style="color:#d9b8ff">Objetos encantados:</b> ' + t.objetos.map(nome).join(', ') + '.';
        s += '<br>Total: ' + t.total + ' mo e ' + t.total + ' XP. Cada um recebe ' + Math.floor(t.total / n) + ' mo e ' + Math.floor(t.total / n) + ' XP' + (t.total % n ? ' (as ' + (t.total % n) + ' mo que sobram ficam com o primeiro do grupo)' : '') + '.';
        const itens = t.pergaminhos.concat(t.pocoes, t.objetos || []), opcoes = vivos.filter(x => x.elenco).map(x => '<option value="' + x.elenco.id + '">' + x.nome + '</option>').join('');
        if (itens.length) s += '<br><br><b>Distribua os objetos:</b>' + itens.map((id, i) => '<div style="display:flex;gap:10px;align-items:center;margin-top:4px"><span style="flex:1">' + nome(id) + '</span><select class="distObj" data-i="' + i + '">' + opcoes + '</select></div>').join('');
      }
      const sobe = vivos.filter(x => x.elenco).map(x => { const e = x.elenco, xn = (e.xp || 0) + Math.floor((b.rec.xp + (t ? t.total : 0)) / n), niv = CC.nivelPorXp(xn); return niv > e.nivel ? e.nome + ' alcança o nível ' + niv : null; }).filter(Boolean);
      if (sobe.length) s += '<br><br><b>' + sobe.join('<br>') + '.</b> Escolha o avanço na Ficha.';
      $('fimX').innerHTML = s + '<br><br>' + pjs.map(u => u.nome + ': ' + (u.vivo ? u.pv + '/' + u.pvMax + ' PV' + (u.inconsciente ? ' (inconsciente)' : '') : 'morto')).join('<br>');
    }
    else if (fuga) $('fimX').innerHTML = (b.retorno ? 'A Palavra de Retorno levou o grupo a ' + CC.CIDADES[b.retorno].nome + '.' : 'O grupo fugiu.') + ' Não há XP nem tesouro' + (UI.ponto && CC.deUmaVez(UI.ponto) && !(UI.aventura && UI.aventura.teste) ? '. ' + (CC.emAventura ? 'Os ' + CC.emAventura.xp + ' XP das batalhas anteriores também se perdem. ' : '') + 'A aventura recomeça da primeira batalha.' : ', e a batalha continua por vencer.') + '<br><br>' + pjs.map(u => u.nome + ': ' + (u.vivo ? u.pv + '/' + u.pvMax + ' PV' + (u.inconsciente ? ' (inconsciente)' : '') : 'morto')).join('<br>');
    else $('fimX').innerHTML = b.log.slice(-1)[0] ? b.log.slice(-1)[0].txt : 'O grupo caiu.';
    // Derrota fora do teste do Bestiário é Game Over: carregar o último salvamento ou começar um jogo novo.
    if (b.defesa && !v) $('fimX').innerHTML = b.defesa.comGrupo ? 'O grupo e os defensores caíram.' : 'Os defensores caíram e o domínio está perdido.';
    if (b.defesa && v && !vivos.some(x => x.elenco)) $('fimX').innerHTML = 'Os ajudantes e a guarnição defenderam o domínio. Nenhum aventureiro lutou, e o XP não é distribuído.';
    const gameOver = !v && !fuga && !(UI.aventura && UI.aventura.teste) && !(b.defesa && !b.defesa.comGrupo);
    $('fimB').style.display = UI.aventura && UI.aventura.teste ? '' : 'none';   // só o teste do Bestiário se repete: na campanha, vale o que aconteceu
    if (b.retorno) $('fimB').style.display = 'none';   // o grupo já não está no lugar da batalha
    $('fimM').textContent = 'Voltar ao mapa'; $('fimN').style.display = gameOver ? '' : 'none';
    if (gameOver) {
      const s = CC.lerSalvo(), h = s && (s.elenco.find(e => e.principal) || s.elenco[0]);
      $('fimT').textContent = 'Game Over'; $('fimM').textContent = 'Carregar último salvamento'; $('fimM').style.display = s ? '' : 'none';
      $('fimX').innerHTML += '<br><br>Nenhum aventureiro ficou de pé.<br>' + (s ? 'Último salvamento: ' + h.nome + ', ' + NOMES_CL[h.classe] + ' de nível ' + h.nivel + ', dia ' + s.dia + '.' : 'Este navegador não tem jogo salvo.');
    } else $('fimM').style.display = '';
    UI.gameOver = gameOver;
    UI.novoPrincipal = null; $('fimM').disabled = false;
    const pr = pjs.find(u => u.principal);
    if ((v || fuga) && pr && !pr.vivo) {
      $('fimM').disabled = true;
      $('fimX').innerHTML += '<br><br><b>' + pr.nome + ', o personagem principal, morreu.</b> Escolha o novo personagem principal entre os sobreviventes:<div id="fimEsc" style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap"></div>';
      const ativos = vivos.filter(u => u.elenco && !u.elenco.aposentado);   // um aposentado só volta se não sobrou mais ninguém
      (ativos.length ? ativos : vivos.filter(u => u.elenco)).forEach(u => { const bt = document.createElement('button'); bt.className = 'btn'; bt.style.minWidth = '120px'; bt.textContent = u.nome + ' (' + NOMES_CL[u.classe] + ')';
        bt.onclick = () => { UI.novoPrincipal = u.elenco.id; $('fimM').disabled = false; $('fimEsc').querySelectorAll('button').forEach(x => x.style.outline = ''); bt.style.outline = '2px solid #ffd56b'; }; $('fimEsc').appendChild(bt); });
    }
    if (!$('fimRostos')) $('fimT').insertAdjacentHTML('afterend', '<div id="fimRostos"></div>');
    $('fimRostos').innerHTML = pjs.map(u => '<div class="' + (u.vivo ? '' : 'm') + '" title="' + u.nome + '">' + CC.VIS.retratoU(u) + '</div>').join('');
    $('fim').style.display = 'flex';
  }
  // Consequências da vitória: os mortos saem do grupo e, se o principal morreu, o jogador escolhe o novo.
  function aplicarResultado() {
    const b = UI.b; if (b && b.defesa && b.fim === 'derrota' && !b.aplicado) { b.aplicado = true; return CC.fimDaDefesa(b); }
    if (!b || (b.fim !== 'vitoria' && b.fim !== 'fuga') || b.aplicado) return; b.aplicado = true;
    CC.guardarAjudantes(b);
    if (b.fim === 'vitoria') { // XP das criaturas e, na última batalha da aventura, o tesouro rolado (moedas e gemas valem ouro e XP); tudo dividido em partes iguais entre os sobreviventes
      const vivos = b.unidades.filter(u => u.pj && u.vivo && u.elenco).map(u => u.elenco), rec = b.rec || { xp: b.xpGanho(), tesouro: null };
      if (UI.ponto && !UI.ponto.livre) CC.registrarVitoria(UI.ponto, UI.etapa, rec);
      const dist = [...document.querySelectorAll('#fimX select.distObj')].sort((a, b2) => a.dataset.i - b2.dataset.i).map(x => x.value);
      UI.relatorio = CC.aplicarRecompensa(vivos, rec.xp, rec.tesouro, dist);
    }
    if (b.fim === 'fuga' && !(UI.aventura && UI.aventura.teste)) CC.desistir();
    b.gastarLuzes();
    b.unidades.filter(u => u.pj && u.vivo && u.elenco).forEach(u => CC.guardarEstado(u));
    b.unidades.filter(u => u.pj && !u.vivo && u.elenco).forEach(u => { const era = !!u.elenco.principal; u.elenco.mortoDias = 0; u.elenco.perdido = !!u.corpoUsado; u.elenco.morto = true;   /* corpo erguido como servo não volta */  u.elenco.principal = false; CC.registrarMorte(u.elenco, era); CC.grupoIds = CC.grupoIds.filter(id => id !== u.elenco.id); });
    if (UI.novoPrincipal) {
      CC.ELENCO.forEach(e => { e.principal = false; });
      const n = CC.ELENCO.find(e => e.id === UI.novoPrincipal); n.principal = true; delete n.aposentado;
      CC.grupoIds = [n.id].concat(CC.grupoIds.filter(id => id !== n.id)); tvSel = null; fgSel = n.id;
    }
    if (b.defesa) CC.fimDaDefesa(b);
    if (b.retorno && !(UI.aventura && UI.aventura.teste)) { CC.retornar(); UI.pendente = null; }
    if (b.fim === 'vitoria' && CC.recrutasLiberados) { CC.gerarRecrutas(4); if (CC.renovarOfertas) CC.renovarOfertas(); }   // depois da primeira aventura concluída, a cada volta de batalha quatro aventureiros novos aparecem na Taverna, e mudam os que procuram serviço nos domínios
  }
  UI.fimBatalha = fimBatalha;   // gancho para testes
  // Espera a pintura do campo e as criaturas antes de mostrar o combate; se algo falhar, o jogo segue com os desenhos simples.
  function carregarCampo(b) {
    const V = CC.VIS, c = window.R.cenaDe(b), l = ['arte/cenas/bat_' + c.pintura + '.webp', 'arte/cenas/ped_' + c.pintura + '.webp'], el = $('carregando');
    for (const u of b.unidades) { const m = V.modeloDe(u)[0]; if (m) { l.push('arte/spr/' + m + '.webp'); l.push('arte/ret/' + m + '.webp'); } }
    const u = [...new Set(l)]; if (u.every(x => V.img(x).pronta || V.img(x).falhou)) return; let n = 0;
    V.adiantar([]); el.style.display = 'flex'; el.querySelector('b').style.width = '0';
    const some = () => { el.style.display = 'none'; }, lim = setTimeout(some, 9000);
    Promise.all(u.map(x => V.carregar(x).then(() => { el.querySelector('b').style.width = Math.round(100 * ++n / u.length) + '%'; }))).then(() => { clearTimeout(lim); setTimeout(some, 120); });
  }
  function novaBatalha() {
    $('fim').style.display = 'none'; $('diarioL').innerHTML = '';
    CC.ELENCO.forEach(e => { e.trabalhou = false; });   // novo combate: o Trabalho volta a ficar disponível
    UI.b = (UI.aventura || CC.AVENTURAS[0]).nova(); UI.b.escolheDardos = true; UI.b.escolheLinha = true; UI.b.escolheAlvos = true; UI.sel = null; UI.modo = 'mover'; UI.rx = {}; UI.vis = {}; UI.pvVis = {}; UI.anim = {}; UI.face = {}; UI.alt = {}; UI.proj = [];
    UI.b.porAjudantes(); UI.b.eventos.length = 0; $('fimB').style.display = UI.aventura && UI.aventura.encontro ? 'none' : '';
    UI.refazerImagens(); ajustar(); carregarCampo(UI.b);
    const b = UI.b; selecionar(b.unidades[0].id);
    b.luzInicial(); for (const e of b.eventos.splice(0)) if (e.tipo === 'log') addLog(e.txt, e.cls);
    const o = $('ini'); o.style.display = 'flex'; $('iniT').textContent = ''; $('iniB').style.display = '';
    addLog('Os heróis tomam posição. Role a iniciativa para começar.', 'info');
  }
  async function rolarIni() {
    const b = UI.b; if (b.fase || UI.trava) return;
    $('iniB').style.display = 'none'; som('dado');
    const r = b.rolarIniciativa();
    $('iniT').innerHTML = 'Heróis <b>' + r.a + '</b> &nbsp;×&nbsp; Inimigos <b>' + r.i + '</b><br>' + (b.ordem[0] === 'a' ? 'Os heróis agem primeiro.' : 'Os inimigos agem primeiro.');
    for (const e of b.eventos.splice(0)) if (e.tipo === 'log') addLog(e.txt, e.cls);
    await esp(1700);
    $('ini').style.display = 'none';
    b.novaRodada(); if (b.emboscadas) b.emboscadas(); for (const e of b.eventos.splice(0)) if (e.tipo === 'log') addLog(e.txt, e.cls);
    atualizar();
    if (b.fase === 'i') faseInimiga(); else { const s = b.u(UI.sel), p = (s && s.pj && b.ativo(s)) ? s : b.unidades.find(x => x.pj && b.ativo(x)); if (p) selecionar(p.id); }
  }
  $('iniB').onclick = rolarIni;

  /* ---------- entrada ---------- */
  function pos(e) { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function unidadeEm(c) { const o = UI.b.quemOcupa(c.q, c.r); return (o && !UI.b.escondido(o) ? o : null) || UI.b.unidades.find(u => u.pos && !u.vivo && !u.corpoUsado && UI.b.cels(u).some(x => x.q === c.q && x.r === c.r)); }
  cv.addEventListener('mousemove', e => {
    const p = pos(e), c = celDe(p.x, p.y); UI.hover = c; UI.ponteiro = p;
    const t = $('tip'); let u = UI.b && UI.b.quemOcupa(c.q, c.r); if (u && !u.pj && u.lado !== 'a' && !UI.b.visivelAoGrupo(u)) u = null;
    const terr = UI.b && (UI.b.mapa.cel.get(K(c.q, c.r)) || {}).barreira ? null : UI.b && UI.b.tipoCel(c.q, c.r), TERR = { lama: '<b>Terreno difícil (lama)</b><br>Sair deste hexágono custa o dobro do movimento. Não há Investida através dele. Quem voa não é afetado.', agua: '<b>Água (terreno difícil)</b><br>Sair deste hexágono custa o dobro do movimento, e não há Investida através dele. Quem entra fica <b>Encharcado</b>: sofre o dobro de dano Frio e Elétrico e não pode ficar Em Chamas (a água apaga o fogo). Nadadores e o Druida do 2º nível em diante não pagam o dobro, mas se molham. Quem voa ou anda sobre as águas não é afetado.', pedra: '<b>Plataforma de rocha (3 m)</b><br>Subir: 3 hexágonos de movimento e teste de Atletismo CD 10 (falhando, perde o resto do movimento); descer: 3 hexágonos. Corpo a corpo entre alturas exige alcance de 4,5 m. Atacar de cima dá +2 e de baixo, −2. Bloqueia a visão de quem está no chão. Quem voa passa por cima.' };
    const sel = UI.sel && UI.b && UI.b.u(UI.sel);
    const tx = terr === 'pedra' && sel && !u && UI.modo === 'mover' && !sel.alto && UI.b.nivel(sel) === 0 ? (UI.b.sobeSemTeste(sel) ? sel.nome + ' sobe sem teste.' : 'Chance de ' + sel.nome + ' subir: <b>' + Math.round(UI.b.chanceSubir(sel) * 100) + '%</b>') : '';
    if (u || TERR[terr] || tx) { t.style.display = 'block'; t.style.left = Math.min(innerWidth - 270, p.x + 16) + 'px'; t.style.top = (p.y + 12) + 'px'; t.innerHTML = (u ? tipDe(u) : '') + (u && (TERR[terr] || tx) ? '<hr style="border:0;border-top:1px solid #6a5a3a;margin:5px 0">' : '') + (TERR[terr] || '') + (tx ? '<br>' + tx : ''); } else t.style.display = 'none';
  });
  cv.addEventListener('mouseleave', () => { $('tip').style.display = 'none'; UI.hover = null; UI.ponteiro = null; });
  function chanceAcerto(u, x, atq, o) {
    const b = UI.b, v = b.vantagens(u, x, atq), alt = b.modAltura(u, x); const bonus = atq.bonus + (atq.modo === 'corpo' && b.flanqueado(u, x) ? 2 : 0) + alt + b.modRelacao(u);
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
    { const m = b.modRelacao(u); if (m > 0) add('', 'Lado a lado', '+1 no ataque e +5% nas resistências enquanto o par estiver a até 3 m.'); if (m < 0) add('', 'Luto', '−2 no ataque e −10% nas resistências pela morte do par.'); }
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
    if (c.preso) add('🕸', 'Preso', 'deslocamento zero, só usa armas de uma mão, ataca com Desvantagem e os ataques contra ele têm Vantagem. Gasta a ação para escapar' + (c.preso.teia ? ' ou se solta no fim da vez, se passar em Fortitude.' : '.'));
    if (c.agarrado) add('', 'Agarrado', 'efeitos de Preso; só se livra com a ação Livrar-se.');
    if (c.petrificado) add('🗿', 'Petrificado', 'virou pedra: não age nem se move.');
    if (c.paralisado) add('', 'Paralisado', 'não age nem se move; ataques corpo a corpo contra ele acertam e são críticos.');
    if (c.lento) add('🐌', 'Lento', 'deslocamento pela metade e não pode correr' + (c.lento.rodadas ? ' (' + c.lento.rodadas + ' rodada(s))' : '') + '. Um novo olhar do basilisco o petrifica.');
    if (c.caido) add('⤓', 'Caído', 'ataca com Desvantagem; ataques corpo a corpo contra ele têm Vantagem e à distância, Desvantagem. Levantar-se custa metade do deslocamento.');
    if (c.cego) add('', 'Cego', 'ataca com Desvantagem, os ataques contra ele têm Vantagem e o deslocamento cai pela metade.' + (c.cego.perm ? ' Só a Restauração cura esta cegueira.' : ''));
    if (c.surdo) add('', 'Surdo', 'Desvantagem em testes de Percepção' + (c.surdo.rodadas ? ' por mais ' + c.surdo.rodadas + ' rodada(s)' : '') + '.');
    if (c.assustado) add('', 'Assustado', 'ataca com Desvantagem enquanto vir a fonte do medo e não pode se aproximar dela.');
    if (c.apavorado) add('', 'Apavorado', 'deve se afastar da fonte do medo e não pode atacar nem conjurar.');
    if (c.ordem) add('', 'Sob ordem', 'cumprirá a palavra "' + c.ordem + '" na próxima vez dele.');
    if (c.santuario) add('', 'Santuário', 'quem tenta atacá-lo faz Vontade e, falhando, perde a ação. Acaba se ele atacar ou conjurar magia ofensiva.');
    if (c.protecao) add('', 'Proteção', '+2 de CA contra mortos-vivos e criaturas malignas' + (c.protecao.res ? ', +10 nas resistências contra eles' : '') + (c.protecao.imune ? ', imune a enfeitiçar e possessão por eles' : '') + '.');
    if (c.escudoArc) add('', 'Escudo Arcano', '+' + c.escudoArc.bonus + ' de CA' + (c.escudoArc.ate === 'vez' ? ' contra todos os ataques até o início da próxima vez dele.' : ' contra este ataque.'));
    if (c.sangrando) add('', 'Sangrando', 'perde ' + (+c.sangrando || 1) + ' PV no fim de cada vez dele. Estancar exige uma ação e Medicina CD 12; qualquer cura mágica encerra.');
    if (c.fatigado) add('😓', 'Fatigado', 'valor de Fortitude 10 pontos menor e Desvantagem nos testes de perícia de Força e de Destreza. Passa ao fim da batalha.');
    if (c.encharcado) add('💧', 'Encharcado', 'vulnerável a dano Frio e Elétrico (o dobro); não pode ficar Em Chamas. Seca num descanso longo ou numa viagem.');
    if (c.emChamas) add('🔥', 'Em chamas', 'sofre 1d6 de fogo a cada rodada. Gasta a ação para rolar no chão e apagar o fogo (fica Caído).');
    if (c.semCura) add('', 'Sem cura', 'não recupera PV por ora.');
    if (c.enfeiticado) { const q = b.unidades.find(x => x.id === c.enfeiticado.por); add('💗', 'Enfeitiçado' + (q ? ' por ' + q.nome : ''), 'não pode atacar nem prejudicar quem o enfeitiçou.'); }
    if (c.desviaOlhar) add('🙈', 'Desvia o olhar', 'ataca com Desvantagem, mas não é afetado por poderes de olhar.');
    if (c.defesaTotal) add('🛡', 'Defesa total', 'os ataques contra ele têm Desvantagem até a próxima vez dele.');
    if (c.investida) add('', 'Investida', 'CA −2 até a próxima vez dele.');
    if (c.furia) add('', 'Fúria', 'soma um dado extra ao dano corpo a corpo e a CA cai 2. Termina em ' + (u.furiaRod || 6) + ' rodada(s).');
    if (c.bencaoBraco) add('✦', 'Bênção do Braço', '+' + c.bencaoBraco.valor + ' nos ataques (' + c.bencaoBraco.rodadas + ' rodada(s)).');
    if (c.bencaoFort) add('', 'Bênção da Fortaleza', '+' + c.bencaoFort.valor + ' de CA (' + c.bencaoFort.rodadas + ' rodada(s)).');
    if (c.peleDura) add('', 'Pele Dura', '+' + c.peleDura + ' de CA.');
    if (c.espelho) add('', 'Espelho Falso', c.espelho + ' cópia(s): cada acerto contra ele destrói uma cópia em vez de feri-lo.');
    if (c.atordoado) add('', 'Atordoado', 'não age nem usa reações, e o Deslocamento cai pela metade.');
    if (c.fedor) add('', 'Nauseado', 'ataca com Desvantagem por causa do fedor.');
    if (c.engolido) add('', 'Engolido', 'está dentro da criatura e sofre dano a cada rodada; só ataca quem o engoliu.');
    if (c.esporos) add('', 'Esporos', 'sofre os efeitos dos esporos.');
    if (c.fraqueza) add('', 'Enfraquecido', 'perdeu força e causa menos dano.');
    if (c.fascinado) add('💫', 'Fascinado', 'não age. Sofrer dano encerra a condição.');
    if (c.confuso) add('💫', 'Confuso', 'no começo da vez, rola 1d6 para saber se fica parado, anda ao acaso ou ataca a criatura mais próxima.');
    if (c.sugestao) add('', 'Sugestão', 'segue a sugestão recebida e não luta.');
    if (c.marionete) add('', 'Marionete', 'o conjurador controla o corpo dele.');
    if (c.polimorfo) add('', 'Polimorfo', 'transformado numa ovelha. Mantém só os PV, a CA e as perícias mentais: não ataca, não conjura, não usa habilidades e se move 3 m.');
    if (c.vantPer) add('', 'Vantagem', 'em testes de ' + Object.keys(c.vantPer).join(' e ') + ': rola 4d6 e descarta o menor.');
    if (c.tapete) add('', 'Sobre o tapete', 'flutua a 1 m do chão, move-se 9 m por rodada e passa sobre lama, água e armadilhas de chão. Luta em corpo a corpo normalmente.');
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
    const p = pos(e), c = celDe(p.x, p.y), alvoU = unidadeEm(c);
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
      const a = b.ataquesDe(u)[0], esc = ops.sort((x, y) => (y.dist - x.dist) || x.custo - y.custo)[0];   // com arma de 3 m, para a 3 m do alvo
      executar(() => b.investir(u, alvoU, a, esc)).then(() => { UI.modo = 'mover'; proximoOuFim(); }); return;
    }
    if (UI.modo === 'halito') { const mira = miraCone(u, p); if (mira) executar(() => b.soprarHalito(u, mira)).then(() => { UI.modo = 'mover'; proximoOuFim(); }); return; }
    if (UI.modo === 'magia') {
      const mg = UI.magia === 'arremessar' ? { alvo: 'ponto' } : CC.MAGIAS[UI.magia]; let alvo = null;
      if (UI.magia === 'arremessar') { const fid = UI.frasco; executar(() => { if (!b.arremessarFrasco(u, fid, c)) dica('Não foi possível arremessar (alcance de 9 m, hexágono livre e linha reta).'); }).then(() => { UI.modo = 'mover'; UI.magia = null; proximoOuFim(); }); return; }
      if (mg.alvo === 'corpo') {
        const x = b.corpoEm(c), imp = b.impedeErguer(u, x); if (imp) { dica(imp); return; }
        const erguer = () => { dica(''); return executar(() => { if (!b.conjurar(u, 'erguer_o_servo', x)) dica('Não foi possível conjurar (o corpo precisa estar adjacente e na mesma altura).'); }).then(() => { UI.modo = 'mover'; UI.magia = null; UI.perg = null; proximoOuFim(); }); };
        if (!x.elenco) return erguer();
        return escolher('Erguer o corpo de ' + x.nome + '?', [['sim', 'Erguer o corpo', x.nome + ' luta como zumbi nesta batalha e nunca mais poderá ser ressuscitado.'], ['nao', 'Deixar o corpo em paz', 'A ação não é gasta.']], r => { if (r === 'sim') erguer(); });
      }
      if (CC.CONES[UI.magia]) alvo = miraCone(u, p); else if (mg.alvo === 'ponto') alvo = c; else if (alvoU && (mg.qualquer || (mg.alvo === 'inimigo') === (alvoU.lado !== u.lado)) && alvoU.vivo && (alvoU.lado === u.lado || b.visivelAoGrupo(alvoU))) alvo = alvoU;
      if (!alvo) return;
      const m = UI.magia;
      if (!b.miraAltura(u, m, alvo)) { dica(CC.TXT_MIRA_ALTA); return; }   // a magia continua armada
      executar(() => { if (m === 'cura_maos' ? !b.curaMaos(u, alvo) : m === 'estancar' ? !b.estancar(u, alvo) : m === 'usar_pocao' ? !b.beber(u, UI.pocao, alvo) : !b.conjurar(u, m, alvo, UI.perg, { palavra: UI.palavra })) { dica('Não foi possível conjurar (alcance, visão ou mãos).'); } }).then(() => { UI.modo = 'mover'; UI.magia = null; UI.perg = null; proximoOuFim(); });
    }
  });
  cv.addEventListener('contextmenu', e => { e.preventDefault(); UI.modo = 'mover'; UI.magia = null; dica(''); atualizar(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') { UI.modo = 'mover'; UI.magia = null; dica(''); atualizar(); } if (e.key === 'Enter' && !UI.trava) encerrar(); });

  const MANOBRAS = [['empurrar', 'Empurrar', 'O alvo recua 3 m (2 hexágonos), na direção oposta à sua.'], ['derrubar', 'Derrubar', 'O alvo fica Caído.'], ['agarrar', 'Agarrar', 'O alvo fica Agarrado (Deslocamento zero) e você pode arrastá-lo. Exige uma mão livre.'], ['desarmar', 'Desarmar', 'A arma do alvo cai no espaço dele. Apanhá-la custa metade do Deslocamento.']];
  function abrirFuga() {
    const P = UI.ponto && !(UI.aventura && UI.aventura.teste) && CC.deUmaVez(UI.ponto), c = CC.emAventura;
    $('fugP').textContent = P ? 'A aventura recomeça da primeira batalha' + (c ? ', e o grupo perde os ' + c.xp + ' XP e o tesouro das batalhas já vencidas.' : '.') : '';
    $('fug').style.display = 'flex';
  }
  $('fugN').onclick = () => { $('fug').style.display = 'none'; };
  $('fugS').onclick = () => { $('fug').style.display = 'none'; executar(() => UI.b.fugir()); };
  function abrirManobra(u) {
    const b = UI.b;
    $('manL').innerHTML = MANOBRAS.map(m => { const pode = b.unidades.some(x => x.lado !== u.lado && b.naMesa(x) && !b.escondido(x) && !b.podeManobra(u, x, m[0])); return '<div class="f' + (pode ? '' : ' off') + '" data-t="' + m[0] + '"><span><b>' + m[1] + '</b><br><small>' + m[2] + '</small></span><span><small>' + (pode ? 'há alvo ao alcance' : 'sem alvo possível') + '</small></span></div>'; }).join('');
    $('manL').querySelectorAll('.f').forEach(f => f.onclick = () => { if (f.classList.contains('off')) return; $('man').style.display = 'none'; UI.modo = 'manobra'; UI.manTipo = f.dataset.t; dica('Escolha o inimigo adjacente marcado em laranja. Ataque contra ataque: se vencer, o efeito acontece; empate vale para o alvo. Vantagem, Desvantagem e flanco contam.'); atualizar(); });
    $('man').style.display = 'flex';
  }
  $('manX').onclick = () => { $('man').style.display = 'none'; };
  function abrirMeta(u) {
    $('metaL').innerHTML = CC.formasDruida(u.nivel).filter(m => !CC.soNaAgua(m.id) || /^(agua|mar)$/.test(UI.b.tipoCel(u.pos.q, u.pos.r))).map(m => '<div class="f" data-id="' + m.id + '"><span>' + m.nome + ' <small>' + m.tamanho + ' · ' + m.desl_m + ' m</small></span><span><small>CA ' + m.ca + ' · ' + (m.ataques.length ? '' : 'não ataca') + m.ataques.map(a => a.nome + ' ' + (a.n > 1 ? '(' + a.n + ') ' : '') + (a.bonus >= 0 ? '+' : '') + a.bonus + ' ' + a.dano).join('; ') + '</small></span></div>').join('');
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
    h += '<div style="margin:10px 0 4px;color:#bda97f">Mochila (' + (u.sacou ? 'já sacou uma arma nesta rodada: a próxima gasta a ação' : 'sacar uma arma é livre, uma vez por rodada; o escudo gasta a ação') + (u.acao ? '' : '; sem ação disponível') + ')</div>';
    const itens = e.inv.map((id, i) => ({ id, i, it: CC.itemInfo(id) })).filter(x => x.it.tipo === 'arma' || x.it.tipo === 'escudo');
    h += itens.length ? itens.map(x => {
      const er = CC.podeUsar(u.classe, x.id), off = (!(u.acao || b.saqueLivre(u, x.id)) || er || u.guardado) ? ' disabled title="' + (er || (u.guardado ? 'Empunhe de novo antes' : 'Sem ação')) + '"' : '', d = x.it.d;
      const info = x.it.oculto ? '' : x.it.tipo === 'arma' ? CC.danoTexto(d) + (d.mao === 2 ? ' · 2 mãos' : '') : x.it.k === 'espelho' ? 'barra olhares' : '+' + d.ca + ' CA';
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
    telaAtual = t; document.body.dataset.tela = t;
    NOMES_TELA.forEach(id => { $(id).style.display = 'none'; });
    $('fim').style.display = 'none'; $('ini').style.display = 'none'; $('fichaG').style.display = 'none';
    if (t !== 'batalha') $(t).style.display = (t === 'mundo' || t === 'titulo' || t === 'selecao') ? 'flex' : 'block';
    $('camera').style.display = t === 'batalha' ? 'flex' : 'none';
    document.body.classList.toggle('emcombate', t === 'batalha');
    $('btnFicha').style.display = (t === 'titulo' || t === 'selecao') ? 'none' : 'block';
    marcarNivel();
    if (CC.ICO && t !== 'batalha' && t !== 'mundo' && t !== 'ferraria') t !== 'cidade' && CC.porCena($(t), t === 'selecao' ? 'salao' : t);
    if (UI.aoMostrar) UI.aoMostrar(t);
  }

  /* ---------- mapa de Edrath ---------- */
  const mundo = $('mundo'); let pontoSel = null;
  function desenharPinos() {
    const alc = CC.alcance();
    $('pinos').innerHTML = (UI.trilhas ? UI.trilhas() : '') + CC.PONTOS.filter(p => CC.descoberta(p.id)).map(p => { const dom = CC.dominioDe(p.id), feito = !!(CC.concluidas || {})[p.id], fech = !alc.has(p.id), nv = String(p.nivel || '').split(' ')[0];
      return '<g class="pino av' + (pontoSel === p ? ' sel' : '') + (dom ? ' feito dom' : feito ? ' feito' : fech ? ' fech' : '') + '" data-id="' + p.id + '" transform="translate(' + p.x + ' ' + p.y + ')"><title>' + (dom ? 'Domínio: ' + dom.nome : p.nome) + (!dom && p.nivel ? ' — nível ' + p.nivel : '') + (dom ? '' : feito ? ' (concluída)' : fech ? ' (fechada)' : '') + '</title><g class="esc"><path class="sombraP" d="M-9 2a9 3.5 0 0 0 18 0a9 3.5 0 0 0 -18 0z"/><path class="escd" d="M-13 -34h26v15q0 13 -13 19q-13 -6 -13 -19z"/><path class="fil" d="M-10 -31h20v12q0 10 -10 15.4q-10 -5.4 -10 -15.4z"/>' + (dom ? UI.torrePino(dom) : '<text class="nv" x="0" y="-15">' + (feito ? '✓' : nv) + '</text>') + '<text class="nom" x="17" y="-13">' + (dom ? dom.nome : p.nome) + '</text></g></g>'; }).join('');
    if (UI.mapa) UI.mapa.atualizar();
    botaoViajar();
  }
  // Um clique em qualquer ponto do mapa (cidade, aventura conhecida ou parada da trilha) escolhe o destino. O ouvinte fica no mapa, que não se refaz.
  function escolherDestino(id) {
    UI.destino = id; pontoSel = CC.PONTOS.find(p => p.id === id && CC.descoberta(id)) || null; UI.ponto = pontoSel; UI.aventura = null; UI.etapa = null; UI.relato = '';
    desenharPinos(); listaAventuras();
  }
  $('mapaSvg').addEventListener('click', ev => {
    let g = ev.target.closest('.pino'); if (!g || UI.andando) return;
    // áreas de toque sobrepostas: vale a parada mais próxima do clique
    if (g.classList.contains('parada') && ev.clientX) { let m = 1e9; for (const x of $('pinos').querySelectorAll('.pino.parada')) { const c = x.querySelector('.pt').getBoundingClientRect(), z = Math.hypot(c.left + c.width / 2 - ev.clientX, c.top + c.height / 2 - ev.clientY); if (z < m) { m = z; g = x; } } }
    escolherDestino(g.dataset.id);
  });
  // VIAJAR leva ao destino escolhido. Se o grupo já está nele, o botão entra na cidade ou na batalha escolhida.
  function botaoViajar() {
    const b = $('viajar'), id = UI.destino, aqui = id === CC.local, cidade = CC.CIDADES[id];
    b.textContent = aqui && (cidade || pontoSel && !CC.dominioDe(id)) ? 'ENTRAR' : 'VIAJAR';
    b.disabled = !id || (aqui ? !(cidade || UI.aventura) : !!CC.bloqueioDeViagem(id));
  }
  const rostos = {};
  function rostosDe(a) {   // retratos dos inimigos da batalha
    if (rostos[a.id]) return rostos[a.id]; const c = {};
    try { for (const u of a.nova().unidades) if (!u.pj && u.lado !== 'a') { const k = u.monstroId; (c[k] = c[k] || { u, n: 0 }).n++; } } catch (e) { return ''; }
    return rostos[a.id] = '<div class="rostos">' + Object.values(c).slice(0, 5).map(x => '<div title="' + CC.mon(x.u.monstroId).nome + '">' + CC.VIS.retratoU(x.u) + (x.n > 1 ? '<em>' + x.n + '</em>' : '') + '</div>').join('') + '</div>';
  }
  function listaAventuras() {
    $('avens').innerHTML = ''; botaoViajar();
    const outro = !pontoSel && UI.destino && CC.ponto(UI.destino);
    if (outro) {   // cidade, parada ou lugar ainda não visitado: os dois últimos aparecem iguais
      const c = CC.CIDADES[UI.destino], n = CC.diasAte(UI.destino), ter = c ? '' : CC.terrenoVisto(UI.destino);
      $('listaT').textContent = c ? c.nome : ter === 'mar' ? 'Mar aberto' : 'Trilha';
      $('listaSub').textContent = (UI.destino === CC.local ? 'O grupo está aqui. ' : n === null ? CC.bloqueioDeViagem(UI.destino) + ' ' : 'A ' + n + ' dia(s) de trilha daqui. ') + (c ? c.desc || '' : ter === 'mar' ? '' : 'Terreno: ' + ter + '.');
      if (UI.relato && UI.destino === CC.local) $('avens').innerHTML = '<div class="relato">' + UI.relato + '</div>';
      return;
    }
    $('listaT').textContent = pontoSel ? pontoSel.nome : 'Edrath';
    $('listaSub').textContent = pontoSel ? (pontoSel.nivel ? 'Para o nível ' + pontoSel.nivel + '. ' : '') + (CC.bloqueioDeViagem(pontoSel.id) ? CC.bloqueioDeViagem(pontoSel.id) + ' ' : CC.diasAte(pontoSel.id) ? 'A ' + CC.diasAte(pontoSel.id) + ' dia(s) de trilha daqui. ' : '') + pontoSel.resumo : 'Escolha no mapa a cidade ou o ponto da trilha aonde ir.';
    if (!pontoSel) return;
    if (UI.painelDominio(pontoSel, $('avens'), $('listaT'), $('listaSub'))) return;
    { const c = CC.emAventura, fp = CC.fechadaPor(pontoSel.id), d = document.createElement('div'); d.className = 'relato'; d.style.marginBottom = '8px';
      d.innerHTML = fp ? 'Esta parte só se abre depois de <b>' + CC.ponto(fp).nome + '</b>.' + (CC.descoberta(fp) ? '' : ' O começo desta história está em outro ponto da trilha.')
        : c && c.id === pontoSel.id ? '<b>Em andamento.</b> Vencidas ' + CC.progresso[c.id] + ' de ' + pontoSel.batalhas.length + '. O grupo já soma ' + c.xp + ' XP' + (c.tabelas.length ? ' e um tesouro' : '') + ', que recebe no fim. Fugir, sair daqui ou acampar conta como desistir.'
          : 'As ' + pontoSel.batalhas.length + ' batalhas se enfrentam sem descanso longo. XP e tesouro só são entregues no fim, entre os sobreviventes.';
      $('avens').appendChild(d); }
    pontoSel.batalhas.forEach((a, i) => {
      const lib = CC.batalhaLiberada(pontoSel, i), venc = CC.batalhaVencida(pontoSel, i);
      const d = document.createElement('div'); d.className = 'aven' + (UI.aventura === a ? ' sel' : '') + (lib ? '' : ' trav');
      d.innerHTML = '<b>' + a.nome + (venc ? ' ✔' : lib ? '' : ' 🔒') + '</b><span>' + a.resumo + (venc ? ' (vencida)' : lib ? '' : ' (vença a batalha anterior)') + '</span>' + rostosDe(a);
      if (lib) d.onclick = () => { UI.aventura = a; UI.etapa = i; listaAventuras(); };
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
  function voltarMapa() { escolherDestino(pontoSel || UI.destino && UI.destino !== CC.local && !CC.CIDADES[UI.destino] ? UI.destino : CC.local); mostrar('mundo'); }
  // Depois do Game Over a página recomeça limpa e segue direto para o que o jogador escolheu (ver ui_mundo.js).
  const recomecar = para => { try { sessionStorage.setItem('cc_apos_fim', para); } catch (e) { } location.reload(); };
  $('fimN').onclick = () => recomecar('novo');
  $('fimM').onclick = () => {
    if (UI.gameOver) return recomecar('continuar');
    const p = UI.ponto, ultimo = CC.ponto('covil'), antes = !!(CC.concluidas || {})[ultimo.id];
    aplicarResultado(); voltarMapa();
    if (p === ultimo && !antes && (CC.concluidas || {})[ultimo.id]) desfecho();
  };
  // Conclusão da última aventura do leste. A partida continua depois dela.
  function desfecho() {
    const g = CC.grupoIds.map(elenco).filter(Boolean), feitas = CC.PONTOS.filter(p => (CC.concluidas || {})[p.id]).length, mortos = CC.ELENCO.filter(e => e.morto).length;
    let d = $('desfecho'); if (!d) { d = document.createElement('div'); d.id = 'desfecho'; document.body.appendChild(d); }
    d.innerHTML = '<h1>O inverno acabou</h1><p>O grupo venceu a última aventura do leste de Edrath.</p><div class="gr">' + g.map(e => '<div><div class="q">' + CC.VIS.retratoE(e) + '</div><b>' + e.nome + '</b><small>' + NOMES_CL[e.classe] + ' · nível ' + e.nivel + '</small></div>').join('') + '</div><p>Dia ' + CC.dia + ' · ' + feitas + ' de ' + CC.PONTOS.length + ' aventuras concluídas · ' + mortos + ' companheiro(s) perdido(s)</p><button class="bt verm">Continuar jogando</button>';
    d.style.display = 'flex'; d.querySelector('button').onclick = () => { d.style.display = 'none'; }; if (UI.som) UI.som('vitoria');
  }
  UI.desfecho = desfecho;
  $('fimB').textContent = 'Repetir batalha'; $('fimB').onclick = () => { novaBatalha(); };

  /* ---------- Taverna ---------- */
  const NOMES_ATR = CC.NOMES_ATR;
  const NOMES_CL = { guerreiro: 'Guerreiro', clerigo: 'Clérigo', mago: 'Mago', ladrao: 'Ladrão', anao: 'Anão', elfo: 'Elfo', halfling: 'Halfling', gnomo: 'Gnomo', paladino: 'Paladino', druida: 'Druida', meioelfo: 'Meio-Elfo', meioorc: 'Meio-Orc' };
  // Resumo do que o aventureiro tem no nível dele: habilidades de classe e magias conhecidas. Vale para a taverna, os domínios e a criação.
  const nomeMg = m => CC.MAGIAS[m].nome;
  const resumoHab = e => CC.habilidadesDe(e.classe, e.nivel || 1).map(([n, t]) => '<b>' + n + '.</b> ' + t).join(' ') + ((e.magias || []).length ? '<br><b>Magias (' + e.magias.length + '):</b> ' + e.magias.filter(m => CC.MAGIAS[m]).map(nomeMg).join(', ') + '.' : '');
  UI.resumoHab = resumoHab;
  let tvSel = null;
  const POS = [[35, 64], [44, 47], [55, 70], [66, 52], [77, 72], [87, 55], [50, 58]];
  const modTxt = v => { const m = CC.mod(v); return (m >= 0 ? '+' : '') + m; };
  const retrato = (e, cls) => '<div class="retr" style="background:radial-gradient(circle at 50% 35%,' + shade(e.cor, 35) + ',' + shade(e.cor, -55) + ')">' + CC.VIS.retratoE(e) + '</div>';
  const elenco = id => CC.ELENCO.find(x => x.id === id);
  function taverna() {
    if (CC.garantirRecrutas) CC.garantirRecrutas();
    $('tvTit').querySelector('.faixa').textContent = predios().find(b => b.id === 'taverna').nome;
    const g = CC.grupoIds, el = elenco, cands = CC.ELENCO.filter(x => !x.principal && !x.morto && (CC.naTaverna ? CC.naTaverna(x) : true));
    if (!tvSel || !el(tvSel) || !(cands.some(x => x.id === tvSel) || g.includes(tvSel))) tvSel = (cands[0] || el(g[0]) || CC.ELENCO[0]).id;
    $('tvSub').textContent = 'Contrate aventureiros para o seu grupo (' + g.length + '/4)';
    let sl = '';
    for (let i = 0; i < 4; i++) {
      const e = g[i] && el(g[i]);
      sl += e ? '<div class="slot' + (tvSel === e.id ? ' sel' : '') + '" data-id="' + e.id + '">' + retrato(e) + (i === 0 ? '<span class="prin">principal</span>' : '') + '<span class="nm">' + e.nome + '</span></div>' : '<div class="slot vazio">+</div>';
    }
    $('tvSlots').innerHTML = sl;
    $('tvSlots').querySelectorAll('.slot[data-id]').forEach(s => s.onclick = () => { tvSel = s.dataset.id; taverna(); });
    // os aventureiros ficam de pé no salão, em até três fileiras; quem está atrás aparece menor
    const cxC = $('tvCands'), n = cands.length, fil = n <= 5 ? 1 : n <= 13 ? 2 : 3, ALT = fil === 1 ? [.40] : fil === 2 ? [.235, .30] : [.19, .225, .27], CHAO = fil === 1 ? [90] : fil === 2 ? [63, 98.5] : [55, 76, 98.5]; cxC.innerHTML = '';
    const porF = fil === 1 ? [n] : fil === 2 ? [Math.ceil(n * .54)] : [Math.ceil(n * .38), Math.ceil(n * .34)]; porF.push(n - porF.reduce((a, b) => a + b, 0)); if (fil === 1) porF.length = 1;
    let ix = 0; porF.forEach((q, f) => { for (let j = 0; j < q; j++) {
      const c1 = cands[ix++], d = document.createElement('div'), m = CC.VIS.heroiE(c1), esq = Math.max(24, 330 / innerWidth * 100), larg = (f === fil - 1 ? 87 : 97) - esq; d.className = 'cand' + (tvSel === c1.id ? ' sel' : '') + (g.includes(c1.id) ? ' contratado' : ''); d.dataset.id = c1.id;
      d.style.cssText = 'left:' + (esq + larg * (j + .5 + (f % 2 ? 0 : .12)) / (q + .12)) + '%;top:' + CHAO[f] + '%;z-index:' + (f + 1);
      d.appendChild(CC.VIS.figura(m, innerHeight * ALT[f] * Math.min(1.12, CC.VIS.alturaM(m) / 1.85), { dir: j % 2 ? -1 : 1 }));
      d.insertAdjacentHTML('beforeend', '<div class="sombra"></div><div class="nome">' + c1.nome + '<small>' + NOMES_CL[c1.classe] + ' · Nív. ' + c1.nivel + (c1.recruta ? ' · novo' : '') + '</small></div>');
      d.onclick = () => { tvSel = c1.id; taverna(); }; cxC.appendChild(d);
    } });
    const e = el(tvSel), p = CC.criarDoElenco(e.id, 0), dentro = g.includes(e.id);
    const A = [['FOR', 'for'], ['DES', 'des'], ['CON', 'con'], ['INT', 'int'], ['SAB', 'sab'], ['CAR', 'car']];
    const b0 = CC.ARMAS[p.equip.arma], atq = CC.bonusAtaque(p, b0, b0.cat === 'disparo' ? 'disparo' : 'corpo');
    $('tvFicha').innerHTML = '<div class="cab"><div class="ret">' + retrato(e) + '</div><div><h2>' + e.nome + '</h2><div class="cl">' + NOMES_CL[e.classe] + ' · ' + (e.sexo === 'F' ? 'Feminino' : 'Masculino') + ' · Nível ' + e.nivel + (e.principal ? '<br>personagem principal' : '') + '</div></div></div>' +
      '<table>' + A.map(([n, k]) => '<tr><td>' + n + '</td><td>' + p.attr[k] + '</td><td>(' + modTxt(p.attr[k]) + ')</td></tr>').join('') + '</table>' +
      '<div class="der"><span>PV</span><span>' + p.pv + '/' + p.pvMax + '</span></div><div class="der"><span>Ouro</span><span>' + (e.ouro || 0) + ' mo</span></div>' + (e.cego ? '<div class="der"><span>Cego</span><span>até a Restauração</span></div>' : '') + (e.doente ? '<div class="der"><span>Doente</span><span>' + e.doente.nome + '</span></div>' : '') + (e.licantropia ? '<div class="der"><span>Maldição</span><span>Licantropia</span></div>' : '') + '<div class="der"><span>CA</span><span>' + p.caBase + '</span></div><div class="der"><span>Ataque</span><span>' + (atq >= 0 ? '+' : '') + atq + ' · ' + b0.nome + ' ' + b0.dano + '</span></div><div class="der"><span>Deslocamento</span><span>' + (p.deslM) + ' m</span></div>' +
      '<div class="hab">' + resumoHab(e) + '</div>' +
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
    $('esT').textContent = predios().find(b => b.id === 'estalagem').nome;
    const g = CC.grupoIds.map(elenco).filter(e => e && !e.morto);
    $('esL').innerHTML = g.map(e => {
      const p = CC.criarDoElenco(e.id, 0), pl = esPlano[e.id] === undefined ? Math.min(1, (e.ouro || 0) >= 1 ? 1 : 0) : esPlano[e.id], falta = p.pvMax - p.pv;
      const tags = (e.doente ? '<span class="tag">Doente: ' + e.doente.nome + '</span>' : '') + (e.licantropia ? '<span class="tag">Licantropia</span>' : '') + (e.cego ? '<span class="tag">Cego</span>' : '');
      return '<div class="pc"><div class="rosto">' + CC.VIS.retratoE(e) + '</div><h4>' + e.nome + '</h4><small>' + NOMES_CL[e.classe] + ' · Nível ' + e.nivel + ' · ' + (e.ouro || 0) + ' mo</small><div class="pvb"><i style="width:' + Math.round(100 * p.pv / p.pvMax) + '%"></i></div>PV ' + p.pv + '/' + p.pvMax + (p.vidaExtra ? ' · +' + p.vidaExtra + ' de Vida Extra' : '') + tags +
        '<div class="mo" data-id="' + e.id + '">' + [0, 1, 2, 3].map(m => '<button data-m="' + m + '"' + (pl === m ? ' class="on"' : '') + ((e.ouro || 0) < m ? ' disabled' : '') + '>' + (m ? m + ' mo · +' + Math.min(falta, m * e.nivel) + ' PV' : 'Não descansa') + '</button>').join('') + (e.sexo === 'M' && CC.local === 'vila' ? '<button data-m="merey"' + (pl === 'merey' ? ' class="on"' : '') + ((e.ouro || 0) < CC.PRECO_MEREY ? ' disabled' : '') + '>Visitar Casa de Merey · ' + CC.PRECO_MEREY + ' mo · todos os PV</button>' : '') + '</div>' + (CC.podeVisitar(e.id) ? '<button class="srv visitar" data-id="' + e.id + '">' + UI.rotuloVisita(e.id) + '</button>' : '') + prece(e) + trabalhoHtml(e) + '</div>';
    }).join('') || '<div class="pc">Nenhum aventureiro no grupo.</div>';
    $('esL').querySelectorAll('.visitar').forEach(b => b.onclick = () => UI.telaVisita(b.dataset.id));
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
  $('esSair').onclick = () => { mostrar('cidade'); cidade(); };
  /* ---------- Templo ---------- */
  let tmQuem = null;
  function templo() {
    const g = CC.grupoIds.map(elenco).filter(e => e && !e.morto), mortos = CC.ELENCO.filter(e => e.morto && (!e.tumulo || e.tumulo === CC.local));
    const pagam = g;
    if (!tmQuem || !pagam.includes(elenco(tmQuem))) tmQuem = pagam[0] && pagam[0].id;
    let h = '';
    h += g.map(e => {
      const p = CC.criarDoElenco(e.id, 0);
      return '<div class="pc"><div class="rosto">' + CC.VIS.retratoE(e) + '</div><h4>' + e.nome + '</h4><small>' + NOMES_CL[e.classe] + ' · Nível ' + e.nivel + '</small><div class="pvb"><i style="width:' + Math.round(100 * p.pv / p.pvMax) + '%"></i></div>PV ' + p.pv + '/' + p.pvMax +
        (e.doente ? '<span class="tag">Doente: ' + e.doente.nome + '</span><button class="srv" data-t="doenca" data-id="' + e.id + '">Curar doença · ' + CC.custoTemplo('doenca', e) + ' mo</button>' : '') +
        (e.licantropia ? '<span class="tag">Licantropia</span><button class="srv" data-t="maldicao" data-id="' + e.id + '">Quebrar a maldição · ' + CC.custoTemplo('maldicao', e) + ' mo</button>' : '') +
        (CC.pontosDrenados(e) ? '<span class="tag">Drenado: ' + CC.txtDrenos(e) + '</span>' + (!CC.temRestauracao() ? '<small>A Restauração só é oferecida no templo de uma cidade.</small>' : CC.esperaRestauracao(e) ? '<small>Restauração: uma por mês. Faltam ' + CC.esperaRestauracao(e) + ' dia(s).</small>' : '<button class="srv" data-t="restauracao" data-id="' + e.id + '">Restauração · ' + CC.custoTemplo('restauracao', e) + ' mo</button>') : '') +
        (e.cego ? '<span class="tag">Cego</span>' + (!CC.temRestauracao() ? '<small>A Restauração só é oferecida no templo de uma cidade.</small>' : CC.esperaRestauracao(e) ? '<small>Restauração: uma por mês. Faltam ' + CC.esperaRestauracao(e) + ' dia(s).</small>' : '<button class="srv" data-t="cegueira" data-id="' + e.id + '">Curar a cegueira (Restauração) · ' + CC.custoTemplo('cegueira', e) + ' mo</button>') : '') +
        (!e.doente && !e.licantropia && !e.cego && !CC.pontosDrenados(e) ? '<small>Sem doença nem maldição.</small>' : '') + '</div>';
    }).join('');
    h += mortos.map(e => {
      const pode = !e.perdido && (e.mortoDias || 0) <= 2, rest = 3 - (e.mortoDias || 0);
      return '<div class="pc morto"><div class="rosto">' + CC.VIS.retratoE(e) + '</div><h4>' + e.nome + '</h4><small>' + NOMES_CL[e.classe] + ' · Nível ' + e.nivel + '</small>' + (pode ? 'Morto há ' + (e.mortoDias || 0) + ' descanso(s) longo(s). Pode ser ressuscitado até o fim do 2º.' + '<button class="srv" data-t="ressurreicao" data-id="' + e.id + '">Pagar · 1000 mo</button><button class="srv" data-t="ressurreicao" data-div="1" data-id="' + e.id + '">Dividir pagamento</button>' : '<span class="tag">Morto definitivamente</span>') + '</div>';
    }).join('');
    $('tmL').innerHTML = h;
    const ps = document.querySelector('#templo .psub'); if (ps) ps.textContent = 'Doença 30 mo · maldição 100 mo por sucesso (licantropia: 200 mo)' + (CC.temRestauracao() ? ' · Restauração 100 mo por ponto drenado, até 300; cegueira, 200' : '') + ' · ressurreição 1000 mo, até o 2º descanso longo depois da morte.';
    $('tmMochilas').innerHTML = pagam.map(e => '<div class="moc' + (e.id === tmQuem ? ' sel' : '') + '" data-id="' + e.id + '"><div class="mi">' + CC.VIS.retratoE(e) + '</div><b>' + e.nome + '</b><small>' + NOMES_CL[e.classe] + '</small><div class="ou">' + (e.ouro || 0) + ' mo</div></div>').join('');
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
  function crNovo() { cr.vals = []; cr.atr = {}; cr.sel = null; cr.per = []; cr.mag = []; cr.ap2 = false; }
  function crFalta() {
    if (!clSel) return 'Escolha a classe.';
    if (cr.vals.length < 6) return 'Role os atributos.';
    if (!crPronto()) return 'Atribua os seis resultados aos atributos.';
    const pc = CC.PER_CLASSE[clSel]; if (cr.per.length !== pc.n) return 'Escolha ' + pc.n + ' perícia(s): faltam ' + (pc.n - cr.per.length) + '.';
    const nm = CC.limiteMagias(clSel, 1); if (nm && cr.mag.length !== nm) return 'Escolha ' + nm + ' magia(s): faltam ' + (nm - cr.mag.length) + '.';
    return '';
  }
  function selecao() {
    $('clGrade').innerHTML = DOZE.map(([k, n, ok, d]) => '<div class="clc' + (ok ? '' : ' off') + (clSel === k ? ' sel' : '') + '" data-k="' + k + '"><div class="fg">' + CC.VIS.ret(CC.VIS.heroi(k, sxSel), '', 'c_' + k) + '</div><b>' + n + '</b><span>' + d + '</span></div>').join('');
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
      $('crResumo').innerHTML = '<div class="gr">' + CC.VIS.ret(CC.VIS.heroi(clSel, sxSel) + (cr.ap2 ? '2' : ''), '', 'c_' + clSel) + '<button id="crApar" title="Troca o cabelo, a pele e a cor da roupa">Outra aparência</button></div><div class="tx"><b>' + cl.nome + '</b> · dado de vida d' + cl.dado + ' · deslocamento ' + cl.desl + ' m<br>Atributos recomendados: ' + RECOM[clSel].map(k => NOMES_ATR[k]).join(' e ') + '<br>Armaduras: ' + arm + '<br>Escudos: ' + esc + (lin.dados !== undefined ? '<br>Magia ' + (cl.conj === 'divina' ? 'divina' : 'arcana') + ' (' + NOMES_ATR[cl.atrConj] + ')' : '') + '<br>' + resumoHab({ classe: clSel, nivel: 1 }) + '</div>';
      $('crApar').onclick = () => { cr.ap2 = !cr.ap2; selecao(); };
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
  $('tiCred').onclick = () => { $('creditos').style.display = 'flex'; };
  $('credX').onclick = () => { $('creditos').style.display = 'none'; };
  $('selOk').onclick = () => {
    if (crFalta()) return;
    const attrs = {}; ATRS.forEach(([k]) => { attrs[k] = cr.vals[cr.atr[k]]; });
    const pc = CC.PER_CLASSE[clSel];
    const p = CC.novoJogoCriado({ nome: $('selNome').value.trim() || nomePadrao(), sexo: sxSel, classe: clSel, attrs, per: { treinadas: pc.fixas.concat(cr.per), espec: [] }, magias: cr.mag.slice() });
    const eu = CC.ELENCO.find(x => x.id === p.id); if (eu) eu.aparencia2 = !!cr.ap2;
    tvSel = null; fgSel = p.id; mostrar('cidade'); cidade();
  };

  /* ---------- cidade ---------- */
  const PREDIOS = [
    { id: 'taverna', nome: 'Taverna do Cervo Imperial', placa: 'Taverna Cervo Imperial', desc: 'Contrate aventureiros para o grupo.', x: 14, y: 32, w: 270, h: 190, cor: '#8a5a32', tela: abrirTaverna },
    { id: 'emporio', nome: 'Poções da Enell', placa: 'Poções da Enell', desc: 'Poções, pergaminhos e substâncias de alquimista. O Gnomo fabrica poções pela metade do preço.', x: 43, y: 50, w: 230, h: 150, cor: '#4f4a72', tela: () => abrirLoja('emporio') },
    { id: 'estalagem', nome: 'Estalagem do Cervo Imperial', placa: 'Estalagem Cervo Imperial', desc: 'Descanso longo: recupera PV (1 a 3 por nível, de 1 a 3 mo), magias e usos diários.', x: 70, y: 62, w: 230, h: 140, cor: '#6a4a32', tela: () => abrirEstalagem() },
    { id: 'templo', nome: 'Templo da Cidade de Prata', placa: 'Cidade de Prata', desc: 'Cura doenças, quebra maldições e ressuscita os mortos recentes.', x: 25, y: 61, w: 220, h: 150, cor: '#6a6a7a', tela: () => abrirTemplo() },
    { id: 'guilda', nome: 'Guilda de Mercenários', placa: 'Guilda de Mercenários', desc: 'Ajudantes à procura de trabalho: carregadores, guias e soldados. Cada um serve a um só personagem e não ocupa lugar no grupo.', x: 53, y: 76, w: 240, h: 120, cor: '#6e4444', tela: () => UI.abrirGuilda() },
    { id: 'mercado', nome: 'Mercado da Praça', placa: 'Mercado da Praça', desc: 'Objetos de uso comum e objetos especializados.', x: 38, y: 14, w: 250, h: 130, cor: '#4f6a4a', tela: () => abrirLoja('mercado') },
    { id: 'ferraria', nome: 'Ferraria de Joseph', placa: 'Ferraria de Joseph', desc: 'Compre e venda armas, armaduras e escudos.', x: 58, y: 34, w: 250, h: 180, cor: '#5d5a58', tela: () => abrirFerraria() },
    { id: 'banco', nome: 'Banco de Allfrendfell', placa: 'Banco', desc: 'Guarde o dinheiro de cada aventureiro. Taxa de 1% no depósito; o saque é livre. A conta só vale neste povoado.', x: 78, y: 27, w: 220, h: 150, cor: '#5c6258', tela: () => UI.abrirBanco() }
  ];
  let predSel = null;
  /* Nomes próprios dos estabelecimentos. Quais existem em cada povoado vem de CC.prediosDe (leste.js), pelo porte. */
  const POVOADOS = {
    oldtown: { taverna: ['Taverna do Poço', 'Poço'], estalagem: ['Estalagem da Praça', 'Praça'], mercado: ['Barracas dos Colonos', 'Barracas'], ferraria: ['Forja de Oldtown', 'Forja'], banco: ['Cofre de Oldtown', 'Cofre'] },
    porto: { taverna: ['Taverna da Âncora', 'A Âncora'], estalagem: ['Pousada do Farol', 'O Farol'], mercado: ['Mercado do Cais', 'Cais'], ferraria: ['Ferreiro do Porto', 'Ferreiro'], templo: ['Capela dos Afogados', 'Capela'], banco: ['Banco de Porto Alvar', 'Banco'] },
    colmeal: { taverna: ['Taverna da Colmeia', 'A Colmeia'], estalagem: ['Hospedaria do Pomar', 'O Pomar'], mercado: ['Venda da Aldeia', 'Venda'], banco: ['Cofre de Colmeal', 'Cofre'] },
    varden: { taverna: ['Taverna do Dique', 'O Dique'], estalagem: ['Estalagem de Berto', 'Berto'], mercado: ['Feira da Aldeia', 'Feira'], banco: ['Cofre de Várden', 'Cofre'] },
    ostren: { taverna: ['Taverna do Corvo Manso', 'Corvo Manso'], estalagem: ['Estalagem da Boa Noite', 'Boa Noite'], mercado: ['Feira de Ostren', 'Feira'], ferraria: ['Ferraria Holt', 'Holt'], templo: ['Templo da Cidade de Prata', 'Cidade de Prata'], emporio: ['Botica de Ilse', 'Botica de Ilse'], guilda: ['Guilda de Mercenários de Ostren', 'Guilda'], banco: ['Banco de Ostren', 'Banco'] }
  };
  const localCidade = () => CC.cidadeAtual ? (CC.cidadeAtual() || CC.VILA) : CC.VILA;
  const porte = () => localCidade().porte || 'cidade';
  function predios() {
    const c = localCidade(), p = POVOADOS[c.id] || {}, tem = CC.prediosDe(c.id);
    if (c.id === 'vila') return PREDIOS;
    const TIPO = { taverna: 'Taverna', estalagem: 'Estalagem', mercado: 'Mercado', ferraria: 'Ferraria', templo: 'Templo', banco: 'Banco', emporio: 'Empório', guilda: 'Guilda' };
    return PREDIOS.filter(b => tem.includes(b.id)).map(b => Object.assign({}, b, p[b.id] ? { nome: p[b.id][0], placa: p[b.id][1] } : { nome: TIPO[b.id] + ' de ' + c.nome, placa: TIPO[b.id] }, b.id === 'mercado' ? { desc: porte() === 'aldeia' ? 'Provisões e coisas simples. Não há armas à venda.' : 'Objetos de uso comum.' } : {}));
  }
  CC.prediosDaqui = predios;
  // Cada prédio é uma área da pintura: passar o ponteiro mostra o que há nele, clicar entra.
  function realcar(id) {
    predSel = id; const b = predios().find(x => x.id === id);
    $('cidPred').querySelectorAll('[data-id]').forEach(x => x.classList.toggle('on', x.dataset.id === id));
    $('cidN').textContent = b ? b.nome : localCidade().nome; $('cidD').textContent = b ? b.desc : (localCidade().desc || 'Escolha um local para visitar.'); $('cidEnt').disabled = !b;
  }
  function cidade() {
    const lista = predios(), P = CC.VIS.A.pred[localCidade().id] || {}, cx = $('cidPred'); predSel = null;
    CC.porCena($('cidade'), 'cid_' + localCidade().id);
    $('cidT').textContent = localCidade().nome; cx.className = 'palco';
    const area = b => (P[b.id] || []).map(pg => '<polygon class="area" data-id="' + b.id + '" points="' + pg.map(p => (p[0] * 1000).toFixed(1) + ',' + (p[1] * 562.5).toFixed(1)).join(' ') + '"/>').join('');
    const rot = (b, i) => {
      const pg = (P[b.id] || []).reduce((m, x) => !m || x.length > m.length ? x : m, null), xs = pg ? pg.map(p => p[0]) : [.1 + .1 * i], ys = pg ? pg.map(p => p[1]) : [.8], y0 = Math.min(...ys), y1 = Math.max(...ys);
      return '<div class="rotulo" data-id="' + b.id + '" style="left:' + 100 * Math.max(.085, Math.min(.915, (Math.min(...xs) + Math.max(...xs)) / 2)) + '%;top:' + 100 * (b.id === 'mercado' ? y1 + .02 : y0 + (y1 - y0) * (/guilda|banco/.test(b.id) ? .12 : .27)) + '%">' + CC.svg('l_' + (b.id === 'emporio' ? 'pocoes' : b.id)) + '<span>' + (b.placa || b.nome) + '</span></div>';
    };
    cx.innerHTML = '<svg class="areas" viewBox="0 0 1000 562.5" preserveAspectRatio="none">' + lista.map(area).join('') + '</svg>' + lista.map(rot).join('');
    cx.querySelectorAll('[data-id]').forEach(d => { d.onmouseenter = () => realcar(d.dataset.id); d.onmouseleave = () => realcar(null); d.onclick = () => predios().find(b => b.id === d.dataset.id).tela(); });
    realcar(null);
    // adianta o interior dos prédios e as figuras de quem está neles, para a porta abrir sem espera
    const CENAS = { taverna: ['taverna'], estalagem: ['estalagem'], guilda: ['guilda'], mercado: ['mercado'], ferraria: ['ferraria'], banco: ['banco'], templo: ['templo', 'salao'], emporio: ['emporio'] };
    const gente = CC.ELENCO.filter(x => !x.principal && !x.morto && (!CC.naTaverna || CC.naTaverna(x))).map(x => CC.VIS.heroiE(x)).concat((CC.candidatos || []).filter(c => c && c.tipo).map(c => CC.VIS.ajudante(c.tipo, c.nome)[0]));
    CC.VIS.adiantar(lista.flatMap(b => CENAS[b.id] || []).map(n => 'arte/cenas/' + n + '.webp').concat(gente.map(m => 'arte/ret/' + m + '.webp'), gente.map(m => 'arte/fig/' + m + '.webp')));
  }
  $('cidEnt').onclick = () => { const b = predios().find(x => x.id === predSel); if (b) b.tela(); };
  $('cidMapa').onclick = voltarMapa;
  $('btnTav').onclick = () => { mostrar('cidade'); cidade(); };
  $('tvSair').onclick = () => { mostrar('cidade'); cidade(); };

  /* ---------- lojas: ferraria e empório ---------- */
  let loja = 'ferraria', frAba = 'A', frSel = null, frQuem = null, frMsg = '', frSelI = -1, frMat = '';
  const LOJAS = {
    ferraria: { titulo: 'Ferraria de Joseph', abas: [['A', 'Armas'], ['R', 'Armaduras'], ['E', 'Escudos'], ['V', 'Vender']], tipos: 'ARE' },
    mercado: { titulo: 'Mercado da Praça', abas: [['C', 'Uso comum'], ['X', 'Especializados'], ['V', 'Vender']], tipos: 'OE' },
    emporio: { titulo: 'Poções da Enell', abas: [['P', 'Poções'], ['S', 'Pergaminhos'], ['Q', 'Alquimia'], ['I', 'Identificar'], ['V', 'Vender']], tipos: 'PSOM' },
    templo: { titulo: 'Loja do Templo da Cidade de Prata', abas: [['T', 'Objetos sagrados'], ['V', 'Vender']], tipos: 'O' }
  };
  // ícone do item conforme o tipo e o nome
  function iconeItem(id) {
    const n = nomeItem(id).toLowerCase(), t = id[0];
    if (t === 'P') return 'i_pocao'; if (t === 'S' || t === 'W') return 'i_pergaminho'; if (t === 'R') return 'i_armadura'; if (t === 'E') return 'i_escudo';
    const r = [[/^mapa/, 'i_pergaminho'], [/kit de escalada/, 'i_corda'], [/kit de sobreviv/, 'i_barraca'], [/corda/, 'i_corda'], [/tocha|vela/, 'i_tocha'], [/lampi|lanterna/, 'i_lampiao'], [/barraca/, 'i_barraca'], [/saco de dormir/, 'i_saco'], [/odre|cantil/, 'i_odre'], [/p[eé] de cabra|arp|p[aá] |picareta|estaca/, 'i_ferramenta'], [/gazua|ladino|ladr[aã]o/, 'i_gazua'], [/corrente|algema/, 'i_corrente'], [/livro|grim|pergaminho/, 'i_livro'], [/machad/, 'i_machado'], [/arco/, 'i_arco'], [/besta/, 'i_besta'], [/funda/, 'i_funda'], [/adaga|faca|punhal/, 'i_adaga'], [/ma[cç]a|clava|mangual/, 'i_maca'], [/lan[cç]a|azagaia|tridente|alabarda|dardo/, 'i_lanca'], [/bord[aã]o|cajado/, 'i_bordao'], [/martelo/, 'i_martelo'], [/anel/, 'i_anel'], [/varinha|bast[aã]o/, 'i_varinha'], [/ra[cç][aã]o|ra[cç][oõ]es/, 'i_racao'], [/mochila|saco|bolsa/, 'i_mochila'], [/frasco|[oó]leo|[aá]gua|[aá]cido|ant[ií]doto/, 'i_frasco']];
    const a = r.find(x => x[0].test(n)); if (a) return a[1];
    return t === 'A' ? 'i_espada' : 'i_item';
  }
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
    if (aba === 'S') { const l = (q.classe === 'mago' ? (CC.ELENCO.find(x => x.id === q.id).magias || []).filter(m => !CC.SO_ANTES.includes(m)).map(m => 'W:' + m) : []); CC.ARC_PERG.forEach(m => [1, 2, 3].filter(n => n >= (CC.MAGIAS[m].min || 1)).forEach(n => l.push('S:' + m + ':' + n))); return l; }
    const daLoja = (cat, lj) => Object.keys(CC.OBJETOS).filter(k => CC.OBJETOS[k].cat === cat && CC.lojaDoObjeto(k) === lj).map(k => 'O:' + k);
    if (aba === 'C') return daLoja('comum', 'mercado');
    if (aba === 'X') return daLoja('espec', 'mercado').concat('E:espelho');
    if (aba === 'Q') return daLoja('espec', 'emporio');
    if (aba === 'T') return daLoja('espec', 'templo');
    return CC.todosItens().filter(i => i[0] === aba);
  }
  const aVenda = (q, aba) => itensLoja(q, aba).filter(id => !CC.vendeAqui || CC.vendeAqui(id));
  function detalhes(id) {
    const it = CC.itemInfo(id), d = it.d, l = [];
    if (it.tipo === 'arma') {
      l.push(['Dano', CC.danoTexto(d)], ['Tipo', d.tipo], ['Mãos', d.mao === 2 ? 'Duas' : d.dano2 ? 'Uma ou duas' : 'Uma']);
      if (d.cat === 'disparo') l.push(['Alcance', d.alc + ' m']); else if (d.alc === 3) l.push(['Alcance', '3 m']);
      if (d.arr) l.push(['Arremesso', d.arr + ' m']);
      if (d.recarga) l.push(['Recarga', 'uma ação para recarregar']);
    } else if (it.tipo === 'armadura') l.push(['CA', d.ca + (d.leve ? ' + mod. DES' : '')], ['Categoria', d.leve ? 'Leve' : 'Pesada']);
    else if (it.tipo === 'escudo') l.push(it.k === 'espelho' ? ['Uso', d.desc] : ['Bônus de CA', '+' + d.ca], ['Ocupa', 'uma mão']);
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
  const FALAS = {
    ferraria: ['Aço bom não se compra duas vezes. Pode olhar.', 'Mostre o que trouxe. Pago metade.', ''], emporio: ['Cada frasco faz o que promete. Leia o rótulo antes de beber.', 'Vejo o que serve. Pago metade.', 'Coloque aqui na mesa. Vou descobrir o que é.'],
    mercado: ['Corda, tocha, comida. Quem esquece uma das três não volta.', 'Compro sim, pela metade.', ''], templo: ['Leve apenas o que pretende usar com respeito.', 'O templo aceita, pela metade do valor.', '']
  };
  // Mercadorias: na parede da ferraria, nas prateleiras das outras lojas e numa bandeja quando saem da mochila.
  function pintarLoja(itens, idx, q, rotulo, espDe, L) {
    $('ferraria').dataset.aba = frAba; const cx = $('frLista'), PR = (CC.VIS.A.proj || {})[loja], bandeja = 'VIS'.includes(frAba) || loja === 'templo' || !PR, mesmo = (a, b) => a === b || (frAba === 'S' && a && b && a[0] === 'S' && a.split(':')[1] === b.split(':')[1]);
    const prod = (id, i, est, cls) => { const vend = frAba === 'V', cu = frAba === 'I' ? CC.precoIdentificar(id) : vend ? 0 : fabrica(q, id) ? custoFabricar(id) : CC.precoItem(id);
      return '<button class="prod ' + cls + (mesmo(frSel, id) && (frAba !== 'V' || frSelI === i) ? ' sel' : '') + (CC.podeUsar(q.classe, id) ? ' nao' : '') + (q.ouro < cu ? ' caro' : '') + (CC.itemSemEfeito(id) ? ' semef' : '') + '" data-i="' + i + '" title="' + nomeItem(id).replace(/"/g, '') + (CC.podeUsar(q.classe, id) ? ' — ' + CC.podeUsar(q.classe, id) : '') + (espDe(i) ? ' (equipado)' : '') + '" style="' + est + '">' + CC.VIS.itemHTML(id) + '<span class="nm">' + nomeItem(id).replace(/^Pergaminho: /, '').replace(/ \(\d+ suc.*$/, '') + '</span><span class="et">' + (id[0] === 'W' ? '✎ ' : id[0] === 'S' && frAba === 'V' ? CC.itemInfo(id).n + ' suc. · ' : '') + rotulo(id).replace('escrever ', '').replace('fabricar ', '⚒ ') + '</span></button>'; };
    let atras = '';   // com a bandeja no balcão, o estoque continua exposto atrás do vendedor
    if ('VI'.includes(frAba) && PR && loja !== 'templo') {
      const est = aVenda(q, L.abas[0][0]).concat(loja === 'emporio' ? ['P:gota', 'P:fenix', 'P:sombra', 'P:nectar', 'O:livros', 'O:jarro', 'P:relampago', 'P:brio', 'O:veneno', 'O:ervas_sopor'] : []), pend = loja === 'ferraria', [a, b] = PR.painel, F = pend ? [[a[1] + (b[1] - a[1]) * .25, a[0], b[0]], [a[1] + (b[1] - a[1]) * .72, a[0], .40], [a[1] + (b[1] - a[1]) * .72, .60, b[0]]] : [[PR.prat[1][0][1], .19, .81], [PR.prat[2][0][1], .19, .43], [PR.prat[2][0][1], .57, .81]];
      let k = 0; for (const [y, x0, x1] of F) { const c = Math.round((x1 - x0) / .068); for (let i = 0; i < c && est.length; i++, k++) atras += '<div class="enfeite' + (pend ? ' pend' : '') + '" style="left:' + 100 * (x0 + (x1 - x0) * (i + .5) / c) + '%;top:' + 100 * y + '%;height:' + (pend ? 13 : 9) + '%;width:' + (pend ? 13 : 9) * 9 / 16 + '%">' + CC.VIS.itemHTML(est[k % est.length]) + '</div>'; }
    }
    if (bandeja) { cx.innerHTML = atras + '<div class="tabuleiro' + (loja === 'templo' ? ' sacro' : '') + (frAba === 'S' ? ' rolos' : 'VI'.includes(frAba) ? ' mesa' : '') + '">' + (idx.length ? idx.map(({ id, i }) => prod(id, i, '', '')).join('') : '<div class="vazio">' + (frAba === 'I' ? 'Nenhum objeto por identificar na mochila de ' : 'Nada para vender na mochila de ') + q.nome + '.</div>') + '</div>'; return; }
    const n = idx.length, pend = loja === 'ferraria'; let fil;   // cada fileira: [y, trechos livres]; o vendedor ocupa o meio das de baixo
    if (pend) { const [a, b] = PR.painel, h = b[1] - a[1], x0 = a[0] + .012, x1 = b[0] - .012; fil = [[a[1] + h * .17, [[x0, x1]]], [a[1] + h * .50, [[x0, .425], [.575, x1]]], [a[1] + h * .82, [[x0, .395], [.605, x1]]]]; if (n <= 8) fil.length = 2; }
    else { const p = PR.prat, f = k => [p[k][0][1] - .004, k < 2 ? [[p[k][0][0], p[k][1][0]]] : [[p[k][0][0], k === 2 ? .45 : .42], [k === 2 ? .555 : .585, p[k][1][0]]]]; fil = (n <= 11 ? [1, 2] : n <= 30 ? [1, 2, 3] : [0, 1, 2, 3]).map(f); }
    const larg = fil.map(f => f[1].reduce((a, t) => a + t[1] - t[0], 0)), tot = larg.reduce((a, b) => a + b, 0), lado = Math.min(pend ? .125 : .108, tot / n * 16 / 9 * .97);   // lado em fração da altura
    let k = 0, h = '';
    const trechos = fil.flatMap(f => f[1].map(tr => [f[0], tr[0], tr[1]])); let resta = tot, falta = n;
    for (const [y, a, b] of trechos) { const w = b - a, c = Math.min(falta, Math.round(falta * w / resta) || 0); resta -= w; falta -= c; for (let j = 0; j < c && k < n; j++, k++) { const { id, i } = idx[k]; h += prod(id, i, 'left:' + (100 * (a + w * (j + .5) / c)).toFixed(2) + '%;top:' + (100 * y).toFixed(2) + '%;height:' + (100 * lado).toFixed(2) + '%;width:' + (100 * lado * 9 / 16).toFixed(2) + '%', pend ? 'pend' : ''); } }
    if (!pend && n < 23) {   // estoque de fundo, só de enfeite, nas prateleiras sem mercadoria
      const D = loja === 'emporio' ? ['O_livros', 'O_jarro', 'P_sombra', 'pergaminho', 'O_ervas_sopor', 'P_gota', 'O_ingredientes', 'P_fenix', 'livro', 'P_veneno', 'P_nectar'] : ['O_jarro', 'mochila0', 'O_racoes', 'O_livros', 'mochila1', 'O_kit_escalada', 'O_ingredientes', 'O_oleo', 'O_manto_la', 'O_jarro'], p = PR.prat; let j = n;
      for (const [r, a, b] of [[0, p[0][0][0], p[0][1][0]]].concat(n <= 11 ? [[3, p[3][0][0], .40], [3, .60, p[3][1][0]]] : [])) { const c = Math.round((b - a) / .062); for (let i = 0; i < c; i++, j++) { const nm = D[(j * 7 + i) % D.length].replace('P_veneno', 'O_veneno'), t = 7.2 + (j * 5 % 3); h += '<div class="enfeite" style="left:' + 100 * (a + (b - a) * (i + .5) / c) + '%;top:' + 100 * p[r][0][1] + '%;height:' + t + '%;width:' + t * 9 / 16 + '%"><img class="it-img" alt="" src="' + CC.VIS.U('arte/itens/' + nm + '.webp') + '"></div>'; } }
    }
    cx.innerHTML = h;
  }
  const efId = () => !frSel ? null : (frAba !== 'V' && 'ARE'.indexOf(frSel[0]) >= 0 ? frSel + frMat : frSel);   // item com o material escolhido
  const pesoTxt = e => { const p = CC.pesoCarregado(e), x = CC.cargaExtra(e), b = CC.cargaDe(e.attrs.for), c = b + x, f = CC.faixaCarga(Math.max(0, p - x), b); return '<small style="color:' + (f ? '#ff8a6a' : '#bda97f') + '">' + kgTxt(p) + ' / ' + kgTxt(c) + '</small>'; };
  function ferraria() {
    const g = CC.grupoIds; if (!frQuem || !g.includes(frQuem)) frQuem = g[0];
    const q = elenco(frQuem), L = LOJAS[loja];
    const pr0 = predios().find(b => b.id === loja);
    $('frT').textContent = localCidade().id === 'vila' || !pr0 ? L.titulo : pr0.nome;
    if (porte() !== 'cidade') frMat = '';
    const abas = L.abas.concat(porte() === 'aldeia' && loja === 'mercado' ? [['R', 'Armaduras']] : []).filter(([k]) => 'VI'.includes(k) || aVenda(q, k).length);
    if (!abas.some(([k]) => k === frAba)) frAba = abas[0][0];
    $('frAbas').innerHTML = abas.map(([k, n]) => '<button data-k="' + k + '" class="' + (frAba === k ? 'on' : '') + '">' + n + '</button>').join('');
    $('frAbas').querySelectorAll('button').forEach(b => b.onclick = () => { frAba = b.dataset.k; frSel = null; frMat = ''; frMsg = ''; ferraria(); });
    const eqs = [];
    if (loja === 'ferraria') {
      if (q.equip.arm !== 'nenhuma') eqs.push(['R:' + q.equip.arm, 'arm']); if (q.equip.arma !== 'desarmado') eqs.push(['A:' + q.equip.arma, 'D']);
      if (q.equip.arma2) eqs.push(['A:' + q.equip.arma2, 'E']); else if (q.equip.esc !== 'nenhum') eqs.push(['E:' + q.equip.esc, 'E']);
    }
    const doTipo = x => x === 'E:espelho' ? loja === 'mercado' : L.tipos.includes(x[0]) && (x[0] !== 'O' || CC.lojaDoObjeto(x.slice(2)) === loja) && !(loja === 'mercado' && x[0] === 'E');
    const inv = q.inv.filter(x => doTipo(x) && !CC.itemInfo(x).oculto);   // objeto não identificado não se vende
    const itens = frAba === 'I' ? q.inv.filter(x => CC.itemInfo(x).oculto) : frAba === 'V' ? inv.concat(eqs.map(x => x[0])) : aVenda(q, frAba);
    const espDe = i => (frAba === 'V' && i >= inv.length) ? eqs[i - inv.length][1] : null;
    if (frSel && !itens.includes(frSel)) frSel = null;
    fgSel = frQuem;
    const magiaDe = id => id && id[0] === 'S' && frAba === 'S' ? id.split(':').slice(0, 2).join(':') : id;   // o mesmo pergaminho, com 1, 2 ou 3 sucessos
    const idx = itens.map((id, i) => ({ id, i })).filter(({ id }) => !(frAba === 'S' && id[0] === 'S') || CC.itemInfo(id).n === (CC.MAGIAS[CC.itemInfo(id).k].min || 1));
    const rotulo = id => frAba === 'I' ? CC.precoIdentificar(id) + ' mo' : id[0] === 'W' ? 'escrever 100 mo' : frAba === 'V' ? venda(id) + ' mo' : (fabrica(q, id) ? 'fabricar ' + custoFabricar(id) + ' mo' : CC.precoItem(id) + ' mo');
    pintarLoja(itens, idx, q, rotulo, espDe, L);
    if (0) $('frLista').innerHTML = idx.length ? idx.map(({ id, i }) => '<div class="frI' + (frSel === id && (frAba !== 'V' || frSelI === i) ? ' sel' : '') + (CC.podeUsar(q.classe, id) ? ' nao' : '') + '" data-i="' + i + '"><span' + (CC.itemSemEfeito(id) ? ' style="color:#ff5a4a"' : '') + '>' + CC.svg(iconeItem(id), 'it') + nomeItem(id) + (espDe(i) ? ' <small>(equipado)</small>' : '') + '</span><span>' + rotulo(id) + ' <small style="color:#a89468">· ' + kgTxt(CC.kgItem(id)) + '</small></span></div>').join('') + (itens.some(CC.itemSemEfeito) ? '<div style="font-size:12.5px;padding:6px;color:#ff8a7a">Em vermelho: itens que ainda não têm efeito no jogo.</div>' : '') : '<div class="frI">' + (frAba === 'I' ? 'Nenhum objeto por identificar na mochila de ' : 'Nada para vender na mochila de ') + q.nome + '.</div>';
    $('frLista').querySelectorAll('.prod[data-i]').forEach(d => d.onclick = () => { frSelI = +d.dataset.i; frSel = itens[frSelI]; frMsg = ''; ferraria(); });
    let pv = '<h3>' + q.nome + '</h3><p style="text-align:center;color:#d8c493;margin:4px 0">' + (frAba === 'V' ? 'Escolha na mochila o que vender. A loja paga metade do preço.' : frAba === 'I' ? 'Escolha o objeto que Enell vai identificar.' : 'Escolha uma mercadoria para ver os detalhes e o preço.') + '</p>', fab = false, bloqueio = '';
    if (frSel && frAba === 'I') {
      const c = CC.precoIdentificar(frSel);
      pv = '<h3>' + nomeItem(frSel) + '</h3><div class="lin"><span>Identificação por Enell</span><span>' + c + ' mo</span></div><div class="lin"><span>Raridade</span><span>' + CC.encDe(frSel).rar.replace('lendario', 'lendário') + '</span></div>' +
        '<button class="bt verm" id="frAcao"' + (q.ouro < c ? ' disabled' : '') + '>Identificar</button>';
    }
    else if (frSel) {
      const ef = efId(), err = CC.podeUsar(q.classe, ef), pr = frAba === 'V' ? venda(frSel) : CC.precoItem(ef);
      fab = frAba !== 'V' && fabrica(q, ef); const esc = frSel[0] === 'W';
      if (esc && q.nivel < CC.NIVEL_ESCRITA) bloqueio = 'A Escrita de Pergaminhos exige o nível ' + CC.NIVEL_ESCRITA + '.';
      else if (esc && !CC.temObjeto(q, 'papel_tinta')) bloqueio = 'Escrever exige Papel, pena e tinta na mochila (Mercado).';
      const custo = fab ? custoFabricar(ef) : pr;
      if (fab && frSel[0] === 'P' && q.nivel < CC.POCOES[frSel.slice(2)].nivel) bloqueio = 'Exige o nível ' + CC.POCOES[frSel.slice(2)].nivel + ' para fabricar.';
      const mats = (porte() === 'cidade' && frAba !== 'V' && frSel !== 'E:espelho' && 'ARE'.indexOf(frSel[0]) >= 0) ? '<div class="mats">' + CC.MATERIAIS.map(([sf, nm, m]) => '<button class="bt mini' + (frMat === sf ? ' on' : '') + '" data-m="' + sf + '">' + nm + ' <small>×' + m + ' · ' + CC.precoItem(frSel + sf) + ' mo</small></button>').join('') + '</div>' : '';
      const graus = frAba === 'S' && frSel[0] === 'S' ? '<div class="mats">' + [1, 2, 3].filter(n => n >= (CC.MAGIAS[frSel.split(':')[1]].min || 1)).map(n => { const k = magiaDe(frSel) + ':' + n; return '<button class="bt mini' + (k === frSel ? ' on' : '') + '" data-grau="' + k + '">' + n + ' sucesso' + (n > 1 ? 's' : '') + ' <small>' + CC.precoItem(k) + ' mo</small></button>'; }).join('') + '</div>' : '';
      pv = '<h3>' + nomeItem(ef) + '</h3>' + graus + mats + detalhes(ef).map(([a, b]) => '<div class="lin"><span>' + a + '</span><span style="text-align:right;max-width:65%">' + b + '</span></div>').join('') +
        (frAba === 'V' ? '<div class="lin"><span>Valor de venda (metade)</span><span>' + pr + ' mo</span></div>' : '') +
        (fab ? '<div class="lin"><span>Custo de fabricação (metade; perdido se falhar)</span><span>' + custo + ' mo</span></div>' : '') +
        (CC.itemSemEfeito(ef) ? '<div class="av" style="color:#ff5a4a">Ainda sem efeito no jogo.</div>' : '') +
        (err ? '<div class="av">' + q.nome + ': ' + err + '</div>' : '') + (bloqueio ? '<div class="av">' + bloqueio + '</div>' : '') +
        '<button class="bt verm" id="frAcao"' + (frAba !== 'V' && (q.ouro < custo || bloqueio) ? ' disabled' : '') + '>' + (frAba === 'V' ? 'Vender' : fab ? 'Fabricar' : esc ? 'Escrever' : 'Comprar') + '</button>';
    }
    if (frSel) pv = '<div class="grande">' + CC.VIS.itemHTML(efId() || frSel) + '</div>' + pv;
    $('frPrev').innerHTML = pv;
    if (!frSel) {   // sem mercadoria escolhida, o painel mostra quem está comprando
      const eu = CC.ELENCO.find(x => x.id === q.id) || q, m = CC.VIS.heroiE(eu), d = document.createElement('div'); d.className = 'comprador';
      d.appendChild(CC.VIS.figura(m, Math.min(innerHeight * .42, innerWidth * .19) * Math.min(1.08, CC.VIS.alturaM(m) / 1.85))); $('frPrev').appendChild(d);
      const eq = q.equip || {}, no = (t, k) => t[k] && k !== 'nenhuma' && k !== 'nenhum' ? t[k].nome : '—';
      $('frPrev').insertAdjacentHTML('beforeend', '<p style="text-align:center;margin:10px 0 0;color:#d8c493;line-height:1.35">Arma: ' + no(CC.ARMAS, eq.arma) + '<br>Armadura: ' + no(CC.ARMADURAS, eq.arm) + '<br>Escudo: ' + no(CC.ESCUDOS, eq.esc) + '</p>');
    }
    $('frFala').textContent = frMsg || FALAS[loja][Math.min(2, 'VI'.includes(frAba) ? (frAba === 'I' ? 2 : 1) : 0)];
    $('frPrev').querySelectorAll('[data-grau]').forEach(b => b.onclick = () => { frSel = b.dataset.grau; frMsg = ''; ferraria(); });
    $('frPrev').querySelectorAll('[data-m]').forEach(b => b.onclick = () => { frMat = b.dataset.m; frMsg = ''; ferraria(); });
    if ($('frAcao')) $('frAcao').onclick = () => {
      if (frAba === 'I') { frMsg = CC.identificarPago(q, frSel); frSel = null; }
      else if (frAba === 'V') { const ep = espDe(frSelI); if (ep) CC.desequipar(q, ep); const k = q.inv.lastIndexOf(frSel); if (k < 0) return; const v = venda(frSel); q.inv.splice(k, 1); q.ouro += v; som('moeda'); frMsg = nomeItem(frSel) + ' vendido por ' + v + ' mo.'; frSel = null; }
      else if (frSel[0] === 'W') {
        if (q.ouro < 100 || bloqueio) return; q.ouro -= 100; CC.gastarCarga(q, 'papel_tinta');
        const p = CC.criarDoElenco(q.id, 0), c = CC.conjuracao(p.dados), m = frSel.slice(2); som(c.sucessos > 0 ? 'magia' : 'falha');
        if (c.sucessos >= (CC.MAGIAS[m].min || 1)) { q.inv.push('S:' + m + ':' + c.sucessos); frMsg = q.nome + ' rola ' + p.dados + 'd6 (' + c.rolls.join(', ') + '): ' + c.sucessos + ' sucesso(s). Pergaminho de ' + CC.MAGIAS[m].nome + ' escrito, com ' + c.sucessos + ' sucesso(s) gravado(s).'; }
        else frMsg = q.nome + ' rola ' + p.dados + 'd6 (' + c.rolls.join(', ') + '): nenhum sucesso. A tinta e o pergaminho se perdem (−100 mo).';
      }
      else if (fab) {
        const ef = efId(), c = custoFabricar(ef); if (q.ouro < c || bloqueio) return; q.ouro -= c;
        const dd = [0, 0, 0].map(() => 1 + Math.floor(Math.random() * 6)), mi = CC.mod(q.attrs.int) + 1, tot = dd.reduce((a, b) => a + b, 0) + mi, por = q.classe === 'anao' ? 'Inteligência e Conhecimento da Pedra' : 'Inteligência e Olho de Artífice';
        if (tot >= 10) { q.inv.push(ef); frMsg = 'Manufatura: 3d6 (' + dd.join(', ') + ') ' + (mi >= 0 ? '+' : '') + mi + ' (' + por + ') = ' + tot + ' contra CD 10. ' + q.nome + ' fabrica ' + nomeItem(ef) + ' (−' + c + ' mo).'; }
        else frMsg = 'Manufatura: 3d6 (' + dd.join(', ') + ') ' + (mi >= 0 ? '+' : '') + mi + ' (' + por + ') = ' + tot + ' contra CD 10. A fabricação falha; os materiais (' + c + ' mo) se perdem.';
      }
      else { const ef = efId(), pr = CC.precoItem(ef); if (q.ouro < pr) return; q.ouro -= pr; q.inv.push(ef); som('moeda'); frMsg = nomeItem(ef) + ' comprado por ' + pr + ' mo (vai para a mochila de ' + q.nome + ').'; }
      ferraria();
    };
    $('frMochilas').innerHTML = g.map(id => { const e = elenco(id); return '<div class="moc' + (id === frQuem ? ' sel' : '') + '" data-id="' + id + '"><div class="mi">' + CC.VIS.retratoE(e) + '</div><b>' + e.nome + '</b><small>' + NOMES_CL[e.classe] + '</small><div class="ou">' + e.ouro + ' mo</div><small>' + e.inv.length + ' item(ns)</small>' + pesoTxt(e) + '</div>'; }).join('');
    $('frMochilas').querySelectorAll('.moc').forEach(m => m.onclick = () => { frQuem = m.dataset.id; frSel = null; frMsg = ''; ferraria(); });
  }
  function abrirLoja(l) { loja = l; frMsg = ''; frAba = LOJAS[l].abas[0][0]; mostrar('ferraria'); CC.porCena($('ferraria'), l); frSel = null; frMsg = ''; ferraria(); }
  function abrirFerraria() { abrirLoja('ferraria'); }
  $('frSair').onclick = () => { mostrar('cidade'); cidade(); };

  /* ---------- ficha do personagem (versão reduzida) ---------- */
  /* ---------- subir de nível ---------- */
  function abrirNivel(e, volta) {   // volta: tela que se abre depois; sem ela, a ficha do grupo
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
      $('lvlNao').onclick = () => { $('lvl').style.display = 'none'; if (volta) volta(''); else fichaG(); };
      $('lvlOk').onclick = () => {
        const r = CC.subirNivel(e, esc);
        if (!r.ok) { msg = r.txt; render(); return; }
        $('lvl').style.display = 'none'; if (volta) { marcarNivel(); volta(r.txt); return; } fgMsg = r.txt; marcarNivel(); fichaG();
      };
    };
    render(); $('lvl').style.display = 'flex';
  }
  UI.abrirNivel = abrirNivel;
  let fgSel = null, fgMsg = ''; const fgAbertas = new Set();   // magias com o texto aberto na ficha
  const emBatalha = () => telaAtual === 'batalha';
  function fichaG() {
    const g = CC.grupoIds; if (!fgSel || !g.includes(fgSel)) fgSel = g[0];
    const e = elenco(fgSel), p = CC.criarDoElenco(e.id, g.indexOf(e.id)), q = e.equip, cl = CC.CLASSES[e.classe];
    $('fgAbas').innerHTML = g.map(id => '<button data-id="' + id + '" class="' + (id === fgSel ? 'on' : '') + '">' + elenco(id).nome + '</button>').join('');
    $('fgAbas').querySelectorAll('button').forEach(b => b.onclick = () => { fgSel = b.dataset.id; fgMsg = ''; fichaG(); });
    const A = [['FOR', 'for'], ['DES', 'des'], ['CON', 'con'], ['INT', 'int'], ['SAB', 'sab'], ['CAR', 'car']];
    const a0 = CC.ARMAS[q.arma], atq = CC.bonusAtaque(p, a0, a0.cat === 'disparo' ? 'disparo' : 'corpo'), sg = x => (x >= 0 ? '+' : '') + x;
    const rel = CC.txtRelacao(e), par = g.find(x => CC.podeTrocar(e.id, x));
    $('fgE').innerHTML = '<div class="rosto">' + CC.VIS.retratoE(e) + '</div><h2>' + e.nome + '</h2><div style="color:#bda97f">' + cl.nome + ' · Nível ' + e.nivel + (e.principal ? ' · principal' : '') + '</div>' + (rel ? '<div style="font-size:13.5px;line-height:1.35;color:' + (CC.emLuto(e) ? '#ff8a6a' : '#f0b8b0') + '">' + rel + '</div>' : '') + '<div style="color:#bda97f;font-size:14px">XP ' + p.xp + (e.nivel < 10 ? ' / ' + CC.XP_NIVEL[e.nivel] : ' (nível máximo)') + '</div>' + (CC.nivelPendente(e) > 0 ? '<button class="bt verm" id="fgLvl" style="margin-top:8px;padding:8px 14px;font-size:17px"' + (emBatalha() ? ' disabled' : '') + '>Subir para o nível ' + (e.nivel + 1) + '</button>' : '') +
      '<h4>Atributos</h4><table>' + A.map(([n, k]) => '<tr><td>' + n + '</td><td>' + p.attr[k] + '</td><td>' + modTxt(p.attr[k]) + '</td></tr>').join('') + '</table>' + (CC.pontosDrenados(e) ? '<div style="font-size:13px;color:#ff8a6a">Drenado: ' + CC.txtDrenos(e) + '. Só a Restauração devolve.' + (CC.semAtributo(p) ? ' Está Inconsciente até recuperar 1 ponto.' : '') + '</div>' : '') +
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
      '<div class="esp"><span class="rot">Mão direita</span>' + (maoDir ? '<span class="nome">' + CC.ARMAS[maoDir].nome + ' <small>' + (CC.duasMaos({ equip: q }) ? CC.ARMAS[maoDir].dano2 + ' · nas duas mãos' : CC.ARMAS[maoDir].dano) + (dois ? ' · duas mãos' : '') + '</small></span><button class="mini" data-r="D"' + livre + '>Remover</button>' : '<span class="nome" style="color:#7a6a52">desarmado (1d3)</span>') + '</div>' +
      '<div class="esp' + (dois ? ' bloq' : '') + '"><span class="rot">Mão esquerda</span>' + E + '</div>' +
      (q.mag || []).map(k => { const x = CC.ENC[k]; return '<div class="esp"><span class="rot">' + (x.tipo === 'anel' ? 'Anel' : x.tipo === 'varinha' ? 'Varinha' : 'Item') + '</span><span class="nome" title="' + x.desc + '">' + x.nome + ((q.maldito || []).includes(k) ? ' <small style="color:#ff8a6a">amaldiçoado</small>' : '') + '</span><button class="mini" data-r="M:' + k + '"' + livre + '>Remover</button></div>'; }).join('') +
      CC.emUso(p).map(x => '<div style="font-size:12.5px;color:#c9b4ef;padding:2px 6px"><b>' + x.nome + '.</b> ' + (x.desc || (CC.POCOES[x.k] || {}).desc || '') + (x.ni ? ' <span style="color:#ff8a6a">Sem efeito no jogo.</span>' : '') + '</div>').join('');
    const outros = g.filter(x => x !== e.id && !elenco(x).morto);
    const destinos = id => CC.podeEnviar(id) ? outros : outros.filter(x => x === par);
    const enviar = (id, i) => emBatalha() || !destinos(id).length ? '' :
      '<div class="env">Enviar para ' + destinos(id).map(x => '<button class="mini" data-env="' + i + '" data-para="' + x + '">' + elenco(x).nome + '</button>').join('') + '</div>';
    const mochila = e.inv.length ? e.inv.map((id, i) => {
      const it = CC.itemInfo(id), d = it.d, er = CC.podeUsar(e.classe, id), info = it.tipo === 'arma' ? CC.danoTexto(d) + (d.mao === 2 ? ' · 2 mãos' : '') : it.tipo === 'armadura' ? 'CA ' + d.ca : it.tipo === 'escudo' ? '+' + d.ca + ' CA' : d.desc;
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
    $('fgM').innerHTML = slots + '<h4>Mochila · ' + e.ouro + ' mo · ' + kgTxt(p.peso) + ' carregados</h4><div style="font-size:12.5px;color:#a89468;padding:0 6px 4px">A mochila pesa ' + kgTxt(CC.KG_MOCHILA) + ' e cada 100 moedas pesam 0,35 kg.</div>' + (par && !emBatalha() ? '<div class="env">Passar dinheiro a ' + elenco(par).nome + ' <input id="fgMo" type="number" min="1" step="1" style="width:80px"> mo <button class="mini" id="fgMoB">Passar</button></div>' : '') + mochila;
    if ($('fgMoB')) $('fgMoB').onclick = () => { fgMsg = CC.enviarOuro(e.id, par, $('fgMo').value); fichaG(); };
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
    const mags = (e.magias || []).filter(m => CC.MAGIAS[m]), viva = emBatalha() && UI.b && UI.b.unidades.find(x => x.elenco && x.elenco.id === e.id), presa = m => viva ? viva.bloqueadas.has(m) : (e.bloqueadas || []).includes(m), faltam = e.magiasPerdidas > 0 ? e.magiasPerdidas : 0;
    const pers = CC.listaPericias(p).filter(x => x.treinada);
    $('fgD').innerHTML = '<h4>Habilidades · nível ' + e.nivel + '</h4>' + CC.habilidadesDe(e.classe, e.nivel).map(([n, t]) => '<div class="fhab"><b>' + n + '.</b> ' + t + '</div>').join('') +
      (mags.length || faltam ? '<h4>Magias conhecidas · ' + mags.length + '</h4><div class="fnota">' + p.dados + 'd6 de conjuração. Toque numa magia para ler o texto.' + (faltam ? ' Falta escolher ' + faltam + '.' : '') + '</div>' +
        mags.map(m => { const [cab, ...resto] = CC.textoMagia(m).split('\n'); return '<details class="fmag" data-m="' + m + '"' + (fgAbertas.has(m) ? ' open' : '') + '><summary><b>' + nomeMg(m) + '</b>' + (presa(m) ? ' <i>bloqueada</i>' : '') + '</summary><small>' + cab + '</small>' + resto.map(x => '<div>' + x + '</div>').join('') + '</details>'; }).join('') : '') +
      '<h4>Perícias treinadas</h4><table class="fper">' + pers.map(x => '<tr><td>' + x.nome + ((p.per.espec || []).includes(x.nome) ? ' <small>especialização</small>' : '') + '</td><td>' + sg(x.bonus) + '</td></tr>').join('') + '</table>' +
      '<h4>Ataque com duas armas</h4><div style="font-size:14px;line-height:1.4;color:' + (ok2 ? '#8fd18f' : '#bda97f') + '">' + (ok2 ? 'Disponível: uma arma de uma mão em cada mão. Dois ataques com a mesma ação, −2 em cada jogada; a segunda arma causa apenas o dado de dano da arma.' : 'Exige uma arma corpo a corpo de uma mão em cada mão, sem escudo.') + '</div>' +
      '<h4>Pode usar</h4><div style="font-size:13.5px;line-height:1.4;color:#bda97f">Armaduras: ' + cl.arm.filter(k => k !== 'nenhuma').map(k => CC.ARMADURAS[k].nome).join(', ') + '.<br>Escudos: ' + (cl.esc.filter(k => k !== 'nenhum').map(k => CC.ESCUDOS[k].nome).join(', ') || 'nenhum') + '.</div>';
    $('fgD').querySelectorAll('.fmag').forEach(d => d.ontoggle = () => { if (d.open) fgAbertas.add(d.dataset.m); else fgAbertas.delete(d.dataset.m); });
    $('fgMsg').textContent = fgMsg || (emBatalha() ? 'Não é possível trocar equipamento durante o combate.' : '');
  }
  $('btnFicha').onclick = () => { $('fichaG').style.display = 'flex'; fichaG(); };
  $('fgFechar').onclick = () => { $('fichaG').style.display = 'none'; if (telaAtual === 'taverna') taverna(); else if (telaAtual === 'ferraria') ferraria(); else if (telaAtual === 'estalagem') estalagem(); else if (telaAtual === 'templo') templo(); };

  Object.assign(UI, { atualizarEstalagem: () => estalagem(), mostrar, cidade, voltarMapa, escolherDestino, desenharPinos, listaAventuras, novaBatalha, escolher, nomesClasse: NOMES_CL, telaAtual: () => telaAtual,
    continuar: () => { if (CC.carregar()) { tvSel = null; fgSel = (CC.ELENCO.find(e => e.principal) || CC.ELENCO[0]).id; mostrar(CC.cidadeAtual() ? 'cidade' : 'mundo'); if (CC.cidadeAtual()) cidade(); else voltarMapa(); } } });
  desenharPinos(); listaAventuras(); ajustar(); UI.b = null; requestAnimationFrame(desenhar);
  mostrar('titulo');
})();
