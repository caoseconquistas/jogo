/* Sons e música, gerados pelo navegador (Web Audio), sem arquivos. O botão alterna: tudo, só efeitos, mudo. */
(function () {
  'use strict';
  const UI = window.UI, AC = window.AudioContext || window.webkitAudioContext;
  let modo = 0; try { modo = +(localStorage.getItem('cc_som') || 0); } catch (e) { }
  let ac = null, geral, gFx, gMus, eco, ruidoB;
  const MODOS = [['ui_som', 'Som e música ligados'], ['ui_fx', 'Só os efeitos'], ['ui_mudo', 'Sem som']];
  function iniciar() {
    if (ac || !AC) return; try { ac = new AC(); } catch (e) { return; }
    const lim = ac.createDynamicsCompressor(); lim.connect(ac.destination);
    geral = ac.createGain(); geral.connect(lim); gFx = ac.createGain(); gFx.connect(geral); gMus = ac.createGain(); gMus.connect(geral);
    const n = ac.sampleRate * 2, b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
    eco = ac.createConvolver(); eco.buffer = b; const ge = ac.createGain(); ge.gain.value = .35; eco.connect(ge); ge.connect(geral);
    ruidoB = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const r = ruidoB.getChannelData(0); for (let i = 0; i < r.length; i++) r[i] = Math.random() * 2 - 1;
    aplicar(); setInterval(compor, 120);
  }
  function aplicar() { if (!ac) return; geral.gain.value = modo === 2 ? 0 : .8; gFx.gain.value = .55; gMus.gain.setTargetAtTime(modo === 0 ? .30 : 0, ac.currentTime, .2); }
  const env = (t, a, pico, d, s) => { const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(pico, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); g.connect(s || gFx); return g; };
  function tom(tipo, f0, f1, d, v, o) { o = o || {}; const t = ac.currentTime + (o.em || 0), x = ac.createOscillator(); x.type = tipo; x.frequency.setValueAtTime(f0, t); x.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); const g = env(t, o.a || .004, v, d); x.connect(g); if (o.eco) g.connect(eco); x.start(t); x.stop(t + d + .1); }
  function sopro(filtro, f0, f1, d, v, o) { o = o || {}; const t = ac.currentTime + (o.em || 0), x = ac.createBufferSource(); x.buffer = ruidoB; x.loop = true; const q = ac.createBiquadFilter(); q.type = filtro; q.Q.value = o.q || 1; q.frequency.setValueAtTime(f0, t); q.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + d); const g = env(t, o.a || .004, v, d); x.connect(q); q.connect(g); if (o.eco) g.connect(eco); x.start(t, Math.random() * .5); x.stop(t + d + .1); }
  const FX = {
    clique: () => tom('triangle', 620, 380, .05, .12), passo: () => sopro('lowpass', 420, 160, .07, .22),
    golpe: () => sopro('bandpass', 700, 2600, .16, .30, { q: 1.6, a: .03 }),
    acerto: () => { sopro('lowpass', 1800, 200, .14, .65); tom('sine', 170, 55, .16, .6); tom('square', 1900, 900, .05, .06, { eco: 1 }); tom('triangle', 2700, 2300, .22, .06, { eco: 1 }); },
    critico: () => { FX.acerto(); tom('sine', 90, 34, .45, .8, { eco: 1 }); sopro('lowpass', 900, 90, .4, .5, { eco: 1 }); },
    erro: () => sopro('bandpass', 1800, 500, .2, .16, { q: 1.2, a: .03 }), flecha: () => { tom('triangle', 240, 90, .09, .3); sopro('bandpass', 2600, 900, .26, .2, { q: 3, a: .02 }); },
    magia: () => { [0, 4, 7, 11, 14].forEach((n, i) => tom('sine', 440 * Math.pow(2, n / 12), 445 * Math.pow(2, n / 12), .5, .10, { em: i * .05, eco: 1 })); sopro('bandpass', 700, 4200, .5, .08, { q: 4, a: .2, eco: 1 }); },
    divina: () => [0, 7, 12, 16, 19].forEach((n, i) => tom('sine', 392 * Math.pow(2, n / 12), 392 * Math.pow(2, n / 12), .9, .09, { em: i * .06, a: .05, eco: 1 })),
    fogo: () => { sopro('lowpass', 300, 1600, .22, .5, { a: .08 }); sopro('lowpass', 1500, 80, .8, .7, { em: .2, eco: 1 }); tom('sine', 110, 32, .6, .7, { em: .2 }); },
    raio: () => { sopro('highpass', 1200, 4200, .10, .55); sopro('bandpass', 3200, 240, .5, .45, { em: .05, eco: 1 }); tom('sawtooth', 140, 45, .3, .18); },
    // magia que não acontece: a melodia começa a subir, desafina e cai
    falha: () => { tom('triangle', 440, 466, .12, .10); tom('triangle', 554, 392, .26, .10, { em: .10 }); tom('sawtooth', 311, 104, .55, .09, { em: .24, eco: 1 }); tom('sine', 330, 98, .55, .10, { em: .24 }); sopro('bandpass', 2400, 260, .5, .22, { em: .22, q: 1.4 }); },
    cura: () => [0, 4, 7, 12].forEach((n, i) => tom('sine', 523 * Math.pow(2, n / 12), 523 * Math.pow(2, n / 12), .6, .10, { em: i * .09, a: .03, eco: 1 })),
    morte: () => { tom('sawtooth', 190, 50, .55, .16, { eco: 1 }); sopro('lowpass', 700, 90, .5, .45, { em: .18 }); tom('sine', 90, 38, .3, .5, { em: .25 }); },
    moeda: () => [0, .06, .13].forEach((e, i) => { tom('triangle', 2100 + i * 420, 2050 + i * 420, .18, .10, { em: e, eco: 1 }); }),
    dado: () => { for (let i = 0; i < 7; i++) sopro('bandpass', 1500 + Math.random() * 1500, 700, .04, .3, { em: i * .06 + Math.random() * .03, q: 3 }); },
    vitoria: () => [[0, 0], [0, .16], [0, .32], [5, .48], [9, .78], [12, 1.08]].forEach(([n, e]) => { tom('sawtooth', 294 * Math.pow(2, n / 12), 294 * Math.pow(2, n / 12), .42, .10, { em: e, a: .02, eco: 1 }); tom('square', 147 * Math.pow(2, n / 12), 147 * Math.pow(2, n / 12), .42, .06, { em: e, a: .02 }); }),
    derrota: () => [[0, 0], [-2, .5], [-4, 1.0], [-7, 1.5]].forEach(([n, e]) => tom('sawtooth', 220 * Math.pow(2, n / 12), 218 * Math.pow(2, n / 12), .9, .10, { em: e, a: .06, eco: 1 })),
    porta: () => { tom('sawtooth', 90, 130, .35, .05, { a: .1 }); sopro('lowpass', 500, 120, .16, .5, { em: .32, eco: 1 }); }
  };
  let ult = {};
  UI.som = n => { if (!ac || modo === 2 || !FX[n]) return; const t = performance.now(); if (t - (ult[n] || 0) < 45) return; ult[n] = t; try { FX[n](); } catch (e) { } };

  /* magias conjuradas fora do combate: o mesmo som de sucesso ou de falha */
  const CC = window.CC, foraB = CC.conjurarFora;
  CC.conjurarFora = function (id, m) { const x = foraB.apply(this, arguments); if (x.ok) UI.som(x.falhou ? 'falha' : (CC.MAGIAS[m] || {}).tipo === 'divina' ? 'divina' : 'magia'); return x; };

  /* ---------- música: alaúde, cordas, flauta e tambor sobre um modo menor ---------- */
  const cordas = {};
  function alaude(f) {   // corda pulsada (Karplus-Strong), guardada por nota
    const k = Math.round(f * 10); if (cordas[k]) return cordas[k];
    const sr = ac.sampleRate, n = Math.floor(sr * 1.6), N = Math.round(sr / f), b = ac.createBuffer(1, n, sr), d = b.getChannelData(0), l = new Float32Array(N); let u = 0;
    for (let i = 0; i < N; i++) { u = .55 * u + .45 * (Math.random() * 2 - 1); l[i] = u; } for (let i = 0; i < n; i++) { const j = i % N, v = l[j]; d[i] = v * Math.min(1, (n - i) / 3000); l[j] = .996 * .5 * (v + l[(j + 1) % N]); }
    return cordas[k] = b;
  }
  const nota = g => 146.83 * Math.pow(2, g / 12);   // ré
  function toca(t, g, v) { const s = ac.createBufferSource(), a = ac.createGain(); s.buffer = alaude(nota(g)); a.gain.value = v * 1.5; s.connect(a); a.connect(gMus); a.connect(eco); s.start(t); }
  function corda(t, g, d, v) { for (const c of [-6, 6]) { const o = ac.createOscillator(), q = ac.createBiquadFilter(), a = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = nota(g); o.detune.value = c; q.type = 'lowpass'; q.frequency.value = 620; a.gain.setValueAtTime(.0001, t); a.gain.linearRampToValueAtTime(v, t + d * .3); a.gain.linearRampToValueAtTime(.0001, t + d); o.connect(q); q.connect(a); a.connect(gMus); a.connect(eco); o.start(t); o.stop(t + d + .05); } }
  function flauta(t, g, d, v) { const o = ac.createOscillator(), m = ac.createOscillator(), mg = ac.createGain(), a = ac.createGain(); o.type = 'triangle'; o.frequency.value = nota(g); m.frequency.value = 5.2; mg.gain.value = nota(g) * .008; m.connect(mg); mg.connect(o.frequency); a.gain.setValueAtTime(.0001, t); a.gain.linearRampToValueAtTime(v, t + .06); a.gain.setValueAtTime(v, t + d * .7); a.gain.linearRampToValueAtTime(.0001, t + d); o.connect(a); a.connect(gMus); a.connect(eco); o.start(t); m.start(t); o.stop(t + d + .05); m.stop(t + d + .05); }
  function tambor(t, v, agudo) { const o = ac.createOscillator(), a = ac.createGain(); o.frequency.setValueAtTime(agudo ? 190 : 105, t); o.frequency.exponentialRampToValueAtTime(agudo ? 95 : 44, t + .14); a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(.0001, t + .26); o.connect(a); a.connect(gMus); a.connect(eco); o.start(t); o.stop(t + .3); }
  // acordes como graus sobre ré; melodia em frases de 16 tempos que se repetem no esquema A A B A
  const TEMAS = {
    calmo: { bpm: 76, ac: [[0, 3, 7], [-2, 2, 5], [-4, 0, 3], [-5, -2, 2]], mel: [[12, 3], [15, 1], [14, 2], [10, 2], [12, 4], [null, 4]], melB: [[19, 3], [17, 1], [15, 2], [14, 2], [12, 2], [10, 2], [7, 4]] },
    cidade: { bpm: 104, ac: [[0, 3, 7], [5, 9, 12], [3, 7, 10], [-2, 2, 5]], mel: [[12, 2], [14, 1], [15, 1], [17, 2], [15, 1], [14, 1], [12, 2], [9, 2], [10, 2], [12, 2]], melB: [[19, 2], [17, 1], [15, 1], [17, 2], [14, 2], [15, 2], [12, 2], [14, 2], [10, 2]] },
    batalha: { bpm: 126, ac: [[0, 3, 7], [0, 3, 7], [-4, 0, 3], [-2, 2, 5]], mel: [[12, 3], [15, 1], [19, 2], [18, 2], [15, 3], [14, 1], [12, 4]], melB: [[20, 3], [19, 1], [15, 2], [17, 2], [14, 2], [15, 2], [12, 4]] }
  };
  let tema = null, prox = 0, passo = 0;
  const temaDe = () => { const t = UI.telaAtual(); return t === 'batalha' ? 'batalha' : t === 'titulo' || t === 'mundo' || t === 'selecao' || t === 'templo' ? 'calmo' : 'cidade'; };
  function compor() {
    if (!ac || modo !== 0 || document.hidden) { prox = 0; return; }
    const q = temaDe(); if (q !== tema) { tema = q; passo = 0; prox = ac.currentTime + .5; } if (!prox || prox < ac.currentTime) prox = ac.currentTime + .1;
    const T = TEMAS[tema], s = 60 / T.bpm / 2;   // colcheia
    while (prox < ac.currentTime + .5) {
      const c = Math.floor(passo / 8) % 4, A = T.ac[c], i = passo % 8, volta = Math.floor(passo / 32) % 4, t = prox;
      if (tema === 'batalha') {
        tambor(t, i % 4 === 0 ? .8 : .0001); if (i === 3 || i === 6) tambor(t, .45); if (i === 2 || i === 6 || i === 7) tambor(t, .22, true);
        toca(t, A[0] - 12 + (i === 3 ? 3 : i === 6 ? 7 : 0), i % 2 ? .14 : .24); if (i === 0) { corda(t, A[0] - 12, s * 8, .10); corda(t, A[2] - 12, s * 8, .06); }
      } else {
        const arp = [0, 2, 1, 2, 0, 2, 1, 2][i]; if (!(tema === 'calmo' && i % 2 && volta === 0)) toca(t, A[arp] + (i === 4 ? 12 : 0) - (i === 0 ? 12 : 0), i ? .15 : .24);
        if (i === 0) corda(t, A[0] - 12, s * 8.4, tema === 'calmo' ? .075 : .04); if (tema === 'cidade' && (i === 0 || i === 3 || i === 4 || i === 6)) tambor(t, i ? .10 : .22, i !== 0);
      }
      if (volta > 0 || tema === 'batalha') { let p = passo % 32; const m = volta === 2 ? T.melB : T.mel, tot = 16; const pp = p % tot; let ac0 = 0; for (const [g, d] of m) { if (ac0 === pp && g !== null) (tema === 'batalha' ? corda : flauta)(t, g, s * d * .96, tema === 'batalha' ? .075 : .085); ac0 += d; } }
      prox += s; passo++;
    }
  }

  /* ---------- botão ---------- */
  const DES = ['<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 8.5q3 3.5 0 7M18.5 6q5 6 0 12" fill="none" stroke="currentColor" stroke-width="2"/>', '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 8.5q3 3.5 0 7" fill="none" stroke="currentColor" stroke-width="2"/>', '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" stroke-width="2"/>'];
  const b = document.createElement('button'), a = document.createElement('button'); b.id = 'btnSom'; a.id = 'btnAjuda'; a.textContent = '?'; a.title = 'Como jogar'; document.body.append(b, a);
  const pinta = () => { b.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor">' + DES[modo] + '</svg>'; b.title = MODOS[modo][1]; };
  b.onclick = () => { iniciar(); modo = (modo + 1) % 3; try { localStorage.setItem('cc_som', modo); } catch (e) { } aplicar(); pinta(); }; pinta();
  addEventListener('pointerdown', () => { iniciar(); if (ac && ac.state === 'suspended') ac.resume(); }, true);
  addEventListener('click', e => { if (e.target.closest && e.target.closest('button,.rotulo,.area,.cand,.moc,.clc,.aven,.pino')) UI.som('clique'); }, true);

  /* ---------- como jogar ---------- */
  a.onclick = () => UI.ajuda();
  UI.ajuda = () => UI.modal.aviso('Como jogar', '<h4>O povoado</h4>Passe o ponteiro sobre um prédio para saber o que há nele e clique para entrar. Contrate aventureiros na Taverna, compre equipamento nas lojas e equipe cada um na Ficha. Itens comprados vão para a mochila e só valem depois de equipados.' +
    '<h4>O mapa</h4>Cada escudo é uma aventura, com o nível recomendado. Os vermelhos estão abertos, os cinzentos dependem de outra aventura e os verdes foram concluídos. Escolha a aventura, escolha a batalha e clique em Viajar. A viagem gasta rações e pode ter encontros.' +
    '<h4>A batalha</h4>Clique em Iniciativa. Na sua vez, clique num hexágono azul para mover e num inimigo marcado de vermelho para atacar. Cada personagem tem um movimento e uma ação por rodada. O detalhe de cada botão aparece quando o ponteiro passa sobre ele. Clique em Encerrar rodada quando terminar.<br>A roda do mouse aproxima, arrastar move o campo, e as teclas WASD e as setas também movem.' +
    '<h4>A aventura</h4>As batalhas de uma aventura se enfrentam de uma vez, sem descanso longo. O XP e o tesouro de todas elas são divididos no fim, entre os sobreviventes. Fugir, sair do lugar ou acampar conta como desistir: o grupo não recebe nada, e a aventura recomeça da primeira batalha.<h4>Depois da aventura</h4>A Ficha avisa quando alguém pode subir de nível. O jogo é salvo no descanso da Estalagem ou no acampamento. Se todos caírem, você escolhe entre carregar o último salvamento e iniciar um novo jogo.');
  const m = document.getElementById('tiCred'); if (m) { const c = document.createElement('button'); c.className = 'bt'; c.textContent = 'Como jogar'; c.onclick = UI.ajuda; m.parentNode.insertBefore(c, m); }
})();
