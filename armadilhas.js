/* Armadilhas: Livro do Jogador (Explorar: encontrar, desarmar, acionar) e Livro do Mestre (Armadilhas: CD, efeito, dano). */
(function (root) {
  'use strict';
  const CC = root.CC, B = CC.Batalha.prototype, d = CC.d;
  const rol = (n, f) => CC.rolarTxt(n, f);
  const hd = (a, b) => CC.hd(a, b);

  /* CD: Simples 10, Comum 12, Engenhosa 14, Mestra 16. Dano: o mínimo de cada faixa do livro, porque as aventuras do jogo são de níveis 1 a 3.
     forma e tam: o livro não informa o espaço; valores adotados. 'ponto' = 1 hexágono; 'linha' = tam hexágonos em fila; 'raio' = área de raio tam. */
  const ARM = CC.ARMADILHAS = {
    fosso: { nome: 'Fosso', cd: 10, forma: 'ponto', sinal: 'O chão coberto de folhas cede sob o peso.', queda: 1, save: 'ref', dano: null },
    estacas: { nome: 'Fosso com estacas', cd: 12, forma: 'ponto', sinal: 'Há um fosso com estacas no fundo.', queda: 1, save: 'ref', dano: [1, 6, 'Perfurante'] },
    dardos: { nome: 'Dardos', cd: 12, forma: 'linha', tam: 2, sinal: 'Uma placa de pressão dispara dardos da parede.', save: 'ref', dano: [1, 6, 'Perfurante'] },
    lamina: { nome: 'Lâmina oscilante', cd: 14, forma: 'linha', tam: 3, sinal: 'Uma lâmina desce do alto e varre a passagem.', save: 'ref', dano: [2, 6, 'Cortante'] },
    pedra: { nome: 'Pedra rolante', cd: 12, forma: 'linha', tam: 6, sinal: 'Uma pedra se solta e desce pela passagem.', save: 'ref', dano: [3, 6, 'Contusão'], derruba: true },
    teto: { nome: 'Teto que desce', cd: 14, forma: 'raio', tam: 1, sinal: 'O teto começa a descer.', save: 'ref', dano: [4, 6, 'Contusão'], esmaga: 2 },
    rede: { nome: 'Rede', cd: 10, forma: 'ponto', sinal: 'Um laço fecha e ergue uma rede.', save: 'ref', preso: 12 },
    gas: { nome: 'Gás venenoso', cd: 14, forma: 'raio', tam: 2, sinal: 'Um vapor esverdeado sai das frestas.', save: 'fort', veneno: { pen: -10, dados: [2, 4] } },
    inundacao: { nome: 'Inundação', cd: 14, forma: 'raio', tam: 3, sinal: 'A água jorra e cobre o chão.', agua: true },
    alarme: { nome: 'Alarme', cd: 10, forma: 'ponto', sinal: 'Um sino soa.', alarme: true },
    glifo: { nome: 'Glifo mágico', cd: 16, forma: 'raio', tam: 1, sinal: 'Um símbolo gravado no chão se acende.', save: 'ref', dano: [3, 6, 'Fogo'] }
  };
  CC.DIST_NOTAR = 3;      // hexágonos (4,5 m): distância em que o grupo testa Percepção ao passar
  CC.DIST_PROCURAR = 4;   // hexágonos (6 m): área coberta pela ação Procurar

  const K = (q, r) => q + ',' + r;
  const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  const viva = a => !a.desarmada && !a.disparada;
  const voa = u => !!(u.alto || (u.cond && (u.cond.levitando || u.cond.nevoa || u.cond.voando || u.cond.tapete)));

  // Coloca as armadilhas em hexágonos livres, longe de onde os heróis começam e dentro do caminho até os inimigos.
  CC.porArmadilhas = function (b, tipos) {
    b.armadilhas = b.armadilhas || [];
    const her = b.unidades.filter(u => u.pj), ini = b.unidades.filter(u => !u.pj);
    const usado = new Set(b.armadilhas.flatMap(a => a.hexes.map(c => K(c.q, c.r))));
    const livre = c => { const x = b.mapa.cel.get(K(c.q, c.r)); return !!x && x.t !== 'pedra' && x.t !== 'agua' && x.t !== 'mar' && !usado.has(K(c.q, c.r)) && !b.quemOcupa(c.q, c.r) && her.every(h => b.distPonto(h, c) >= 3); };
    const cels = [...b.mapa.cel.values()].filter(livre);
    const peso = c => { const h = Math.min(...her.map(x => b.distPonto(x, c))), i = Math.min(99, ...ini.map(x => b.distPonto(x, c))); return Math.abs(h - i) + Math.random() * 4; };
    // nenhuma armadilha pode fechar o único caminho entre os heróis e os inimigos
    const passa = novas => {
      const fora = new Set(usado); novas.forEach(x => fora.add(K(x.q, x.r)));
      const vis = new Set(), fila = her.filter(h => h.pos).slice(0, 1).map(h => h.pos);
      while (fila.length) { const c = fila.pop(); for (const [dq, dr] of DIRS) { const q = c.q + dq, r = c.r + dr, k = K(q, r), x = b.mapa.cel.get(k); if (!x || x.t === 'pedra' || vis.has(k) || fora.has(k)) continue; vis.add(k); fila.push({ q, r }); } }
      return ini.every(i => !i.pos || DIRS.some(([dq, dr]) => vis.has(K(i.pos.q + dq, i.pos.r + dr))) || vis.has(K(i.pos.q, i.pos.r)));
    };
    for (const tipo of tipos) {
      const t = ARM[tipo]; if (!t) continue;
      const ordem = cels.filter(livre).map(c => ({ c, p: peso(c) })).sort((x, y) => x.p - y.p);
      let hexes = null;
      for (const { c } of ordem) {
        if (t.forma === 'linha') {
          for (const [dq, dr] of DIRS.slice().sort(() => Math.random() - .5)) {
            const l = []; for (let i = 0; i < t.tam; i++) { const n = { q: c.q + dq * i, r: c.r + dr * i }; if (!livre(n)) break; l.push(n); }
            if (l.length === t.tam) { hexes = l; break; }
          }
        } else if (t.forma === 'raio') hexes = [...b.mapa.cel.values()].filter(x => hd(x, c) <= t.tam && livre(x)).map(x => ({ q: x.q, r: x.r }));
        else hexes = [{ q: c.q, r: c.r }];
        if (hexes && passa(hexes)) break;
        hexes = null;
      }
      if (!hexes || !passa(hexes)) continue;
      hexes.forEach(x => usado.add(K(x.q, x.r)));
      b.armadilhas.push({ id: 'arm' + b.armadilhas.length, tipo, hexes, cd: t.cd, achada: false, desarmada: false, disparada: false, testada: false });
    }
    return b.armadilhas;
  };
  B.armadilhaEm = function (q, r) { return (this.armadilhas || []).find(a => viva(a) && a.hexes.some(c => c.q === q && c.r === r)) || null; };
  // Quem conhece uma armadilha não pisa nela: os inimigos conhecem as do seu lado; os heróis, as que encontraram.
  B.evitaArmadilha = function (u, pos) {
    if (!this.armadilhas || !this.armadilhas.length || voa(u)) return false;
    return this.cels(u, pos).some(c => { const a = this.armadilhaEm(c.q, c.r); return !!a && (u.pj ? a.achada : true); });
  };

  const bonus = (u, per) => CC.bonusPericia(u, per);
  const teste = (b, m, modo) => b.rolar3d6(modo) + m;
  const distArm = (b, u, a, pos) => Math.min(...a.hexes.map(c => pos ? hd(pos, c) : b.distPonto(u, c)));
  // Percepção do grupo ao passar: um teste por armadilha, rolado por quem tem o maior bônus.
  B.notarArmadilhas = function (u, pos) {
    const achou = [];
    for (const a of (this.armadilhas || [])) {
      if (!viva(a) || a.achada || a.testada || distArm(this, u, a, pos) > CC.DIST_NOTAR) continue;
      const g = this.unidades.filter(x => x.pj && !x.ajudante && this.ativo(x) && !x.cond.cego);
      if (!g.length) continue;
      const nota = x => { const md = this.modoPericia(x, 'Percepção', u.corrida); return bonus(x, 'Percepção') + (md === 'vant' ? 1.7 : md === 'desv' ? -1.7 : 0); };   // rola quem tem mais chance
      const quem = g.reduce((m, x) => nota(x) > nota(m) ? x : m, g[0]);
      a.testada = true;
      const bn = bonus(quem, 'Percepção') + (quem.classe === 'anao' ? 1 : 0), t = teste(this, bn, this.modoPericia(quem, 'Percepção', u.corrida));
      if (t >= a.cd) { a.achada = true; achou.push(a); this.msg(quem.nome + ' percebe uma armadilha: ' + ARM[a.tipo].nome + '. [Percepção ' + t + ' vs CD ' + a.cd + ']', 'acerto'); }
    }
    return achou;
  };
  // Caminho do herói: para antes da armadilha que acaba de ser notada, ou na armadilha que não foi notada.
  B.armadilhaNoCaminho = function (u, caminho) {
    if (!this.armadilhas || !this.armadilhas.length || !u.pj || voa(u)) return caminho;
    for (let i = 1; i < caminho.length; i++) {
      const achou = this.notarArmadilhas(u, caminho[i - 1]);
      const a = this.cels(u, caminho[i]).map(c => this.armadilhaEm(c.q, c.r)).find(Boolean);
      if (!a) continue;
      if (achou.includes(a) || a.achada) return caminho.slice(0, i);
      return caminho.slice(0, i + 1);
    }
    return caminho;
  };
  const moverB = B.mover;
  B.mover = function (u, pos) {
    const ok = moverB.call(this, u, pos);
    if (ok) { if (u.pj) this.notarArmadilhas(u, u.pos); this.conferirArmadilhas(); }
    return ok;
  };
  // Quem está sobre uma armadilha a aciona: andando, empurrado ou teleportado. Quem voa não aciona.
  B.conferirArmadilhas = function () {
    if (!this.armadilhas || this.acionando) return;
    for (const u of this.unidades.slice()) {
      if (!this.naMesa(u) || !u.vivo || voa(u)) continue;
      const a = this.cels(u).map(c => this.armadilhaEm(c.q, c.r)).find(Boolean);
      if (a) this.disparar(a, u);
    }
  };
  B.disparar = function (a, quem, extra) {
    if (!viva(a)) return;
    const t = ARM[a.tipo]; a.disparada = true; a.achada = true; this.acionando = true;
    try {
      this.msg((quem ? quem.nome + ' aciona uma armadilha' : 'Uma armadilha dispara') + ': ' + t.nome + '. ' + t.sinal, 'erro');
      const alvos = this.unidades.filter(x => this.naMesa(x) && x.vivo && !voa(x) && this.cels(x).some(c => a.hexes.some(h => h.q === c.q && h.r === c.r)));
      if (extra && !alvos.includes(extra)) alvos.push(extra);
      if (quem && quem.pj) quem.mov = 0;
      for (const c of a.hexes) this.fx('burst', null, null, t.agua ? '#5aa0ff' : t.veneno ? '#7ad06a' : '#ff8a4a', { ponto: c });
      if (t.alarme) {
        for (const x of this.unidades) if (x.pj && x.cond.oculto) { delete x.cond.oculto; this.msg(x.nome + ' deixa de estar Oculto.', 'info'); }
        for (const x of this.unidades) if (!x.pj && x.dormindo) { x.dormindo = false; x.inconsciente = false; delete x.cond.sonoGas; this.msg(x.nome + ' acorda com o sino.', 'info'); }
      }
      if (t.agua) {
        for (const c of a.hexes) { const x = this.mapa.cel.get(K(c.q, c.r)); if (x && x.t !== 'pedra') x.t = 'agua'; }
        for (const x of alvos) this.molhar(x, x.pos);
        return;
      }
      for (const x of alvos) {
        const r = t.save ? this.salvar(x, t.save, t.veneno ? t.veneno.pen : 0) : { ok: false };
        const res = t.save === 'ref' ? 'Reflexos' : 'Fortitude';
        const info = t.save ? ' [' + res + ' ' + r.r + (r.ok ? ' ≤ ' : ' > ') + r.v + ']' : '';
        if (t.esmaga) {
          if (r.ok) this.msg('  ' + x.nome + ' escapa do esmagamento.' + info, 'info');
          else { x.cond.preso = { cd: 14 }; this.msg('  ' + x.nome + ' fica Preso sob o teto (escapar: CD 14).' + info, 'erro'); (this.tetos = this.tetos || []).push({ id: x.id, a: a.id, rodadas: t.esmaga }); }
          continue;
        }
        if (t.preso) {
          if (r.ok) this.msg('  ' + x.nome + ' evita a rede.' + info, 'info');
          else { x.cond.preso = { cd: t.preso }; x.mov = 0; this.msg('  ' + x.nome + ' fica Preso (escapar: CD ' + t.preso + ').' + info, 'erro'); }
        }
        if (t.veneno && x.imuneVeneno) this.msg('  ' + x.nome + ' ignora o veneno (Neutralizar Veneno).', 'info');
        else if (t.veneno) {
          const n = rol(t.veneno.dados[0], t.veneno.dados[1]), v = r.ok ? Math.floor(n / 2) : n;
          if (!r.ok) x.cond.envenenado = x.cond.envenenado || true;
          this.msg('  ' + x.nome + (r.ok ? ' resiste e sofre ' : ' fica Envenenado e sofre ') + v + ' de veneno.' + info, r.ok ? 'info' : 'erro'); this.dano(x, v, 'Veneno', null);
        }
        if (t.queda) {
          if (r.ok) { this.msg('  ' + x.nome + ' salta para a borda.' + info, 'info'); continue; }
          let n = rol(t.queda, 6); if (t.dano) n += rol(t.dano[0], t.dano[1]);
          this.msg('  ' + x.nome + ' cai 3 m no fosso: ' + n + ' de dano e fica Caído.' + info, 'erro'); x.cond.caido = true; x.mov = 0; this.dano(x, n, t.dano ? t.dano[2] : 'Contusão', null);
          continue;
        }
        if (t.dano) {
          const n = rol(t.dano[0], t.dano[1]), v = t.save === 'ref' ? this.metadeRef(x, n, r.ok) : r.ok ? Math.floor(n / 2) : n;
          this.msg('  ' + x.nome + ' sofre ' + v + ' de dano de ' + t.dano[2].toLowerCase() + '.' + info, r.ok ? 'info' : 'erro');
          if (t.derruba && !r.ok) { x.cond.caido = true; x.mov = 0; }
          if (v) this.dano(x, v, t.dano[2], null);
        }
        this.ev({ tipo: 'estado', id: x.id });
      }
    } finally { this.acionando = false; this.checarFim(); }
  };
  // O teto esmaga, duas rodadas depois, quem continua Preso sob ele.
  const rodadaB = B.novaRodada;
  B.novaRodada = function () {
    rodadaB.apply(this, arguments);
    for (const t of (this.tetos || []).slice()) {
      if (--t.rodadas > 0) continue;
      this.tetos.splice(this.tetos.indexOf(t), 1);
      const x = this.u(t.id), a = this.armadilhas.find(y => y.id === t.a);
      if (!x || !x.vivo || !x.cond.preso || !a.hexes.some(h => h.q === x.pos.q && h.r === x.pos.r)) continue;
      const n = rol(4, 6); this.msg('O teto esmaga ' + x.nome + ': ' + n + ' de dano.', 'erro'); this.dano(x, n, 'Contusão', null); this.checarFim();
    }
  };
  const fimVezB = B.fimVez;
  B.fimVez = function (u) { const r = fimVezB.apply(this, arguments); this.conferirArmadilhas(); return r; };
  const checarB = B.checarFim;
  B.checarFim = function () { const r = checarB.apply(this, arguments); if (!this.acionando && !this.conferindo) { this.conferindo = true; try { this.conferirArmadilhas(); } finally { this.conferindo = false; } } return r; };

  /* ---------- ações ---------- */
  // Procurar: Investigação (Vasculhar); em combate, o turno de exploração custa uma ação.
  B.procurarArmadilhas = function (u) {
    if (!u.acao || !u.pj) return false;
    u.acao = false;
    const m = bonus(u, 'Investigação') + (u.classe === 'anao' ? 1 : 0), t = teste(this, m, this.modoPericia(u, 'Investigação'));
    const l = (this.armadilhas || []).filter(a => viva(a) && !a.achada && distArm(this, u, a) <= CC.DIST_PROCURAR);
    const achou = l.filter(a => t >= a.cd); achou.forEach(a => { a.achada = true; });
    this.msg(u.nome + ' procura armadilhas a até 6 m. [Investigação ' + t + '] ' + (achou.length ? 'Encontra: ' + achou.map(a => ARM[a.tipo].nome).join(', ') + '.' : 'Não encontra nada.'), achou.length ? 'acerto' : 'info');
    this.ev({ tipo: 'estado', id: u.id }); return true;
  };
  B.desarmaveis = function (u) {
    return (this.armadilhas || []).filter(a => viva(a) && a.achada && distArm(this, u, a) <= 1);
  };
  // Desarmar: Ladinagem, só treinado. Falhando por 4 ou mais, a armadilha dispara.
  B.desarmarArmadilha = function (u, id) {
    const a = this.desarmaveis(u).find(x => x.id === id);
    if (!a || !u.acao || !u.pj || !CC.treinada(u, 'Ladinagem')) return false;
    u.acao = false;
    const m = bonus(u, 'Ladinagem'), t = teste(this, m, this.modoPericia(u, 'Ladinagem')), info = ' [Ladinagem ' + t + ' vs CD ' + a.cd + ']';
    if (t >= a.cd) { a.desarmada = true; this.msg(u.nome + ' desarma a armadilha: ' + ARM[a.tipo].nome + '.' + info, 'acerto'); }
    else if (t <= a.cd - 4) { this.msg(u.nome + ' erra feio e a armadilha dispara.' + info, 'erro'); this.disparar(a, null, u); }
    else this.msg(u.nome + ' não consegue desarmar a armadilha.' + info, 'erro');
    this.ev({ tipo: 'estado', id: u.id }); return true;
  };

  /* ---------- onde há armadilhas ---------- */
  CC.ARMADILHAS_DE = {
    ba2: ['dardos'], ba3: ['alarme', 'fosso'],
    gb1: ['rede'], gb3: ['pedra'], gb5: ['fosso', 'rede'], gb7: ['alarme', 'estacas'],
    nt3: ['lamina'], nt4: ['dardos', 'teto', 'gas'], nt5: ['glifo', 'glifo'],
    pa2: ['estacas', 'rede'], pa5: ['inundacao', 'gas'],
    mo1: ['fosso', 'rede'], mo5: ['pedra'],
    al1: ['alarme'], al4: ['estacas', 'pedra']
  };
  for (const av of CC.PONTOS || []) for (const bt of av.batalhas || []) {
    const l = CC.ARMADILHAS_DE[bt.id]; if (!l) continue;
    const nova = bt.nova;
    bt.nova = function () { const b = nova.apply(this, arguments); CC.porArmadilhas(b, l); return b; };
  }
})(typeof window !== 'undefined' ? window : globalThis);
