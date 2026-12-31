/* Região centro-leste de Edrath: três povoados, o mar, o chefe Paragon e vinte aventuras.
   A história de cada aventura está na ordem das batalhas. Os valores de encontro seguem o Dado de Vida efetivo do Livro do Mestre. */
(function (root) {
  'use strict';
  const CC = root.CC, B = CC.Batalha.prototype;
  const d = n => CC.d(n), K = CC.K;

  /* ================= povoados ================= */
  CC.VILA.porte = 'cidade';
  CC.CIDADES = {
    vila: CC.VILA,
    oldtown: { id: 'oldtown', nome: 'Oldtown', x: 659, y: 364, porte: 'vila', desc: 'Vila de colonos que se reergue em volta do poço da praça, no alto de um platô.' },
    colmeal: { id: 'colmeal', nome: 'Colmeal', x: 700, y: 340, porte: 'aldeia', desc: 'Aldeia halfling de tocas, pomares e colmeias. Ninguém vende armas aqui.' },
    porto: { id: 'porto', nome: 'Porto Alvar', x: 668, y: 408, porte: 'vila', extra: ['templo'], desc: 'Vila de pescadores na costa norte do Mar de Thessa.' }
  };
  CC.cidadeAtual = () => CC.CIDADES[CC.local] || null;
  /* Estabelecimentos pelo tamanho do lugar. Taverna e estalagem existem em todo povoado; os outros dependem do porte.
     Um povoado pode ter algum a mais, em `extra` (a capela de Porto Alvar). Quem criar um povoado novo só escolhe o porte. */
  CC.PREDIOS_SEMPRE = ['taverna', 'estalagem'];
  CC.PREDIOS_PORTE = { aldeia: ['mercado', 'banco'], vila: ['mercado', 'ferraria', 'banco'], cidade: ['mercado', 'ferraria', 'banco', 'templo', 'emporio', 'guilda'] };
  CC.prediosDe = id => { const c = CC.CIDADES[id]; return c ? [...new Set(CC.PREDIOS_SEMPRE.concat(CC.PREDIOS_PORTE[c.porte] || [], c.extra || []))] : []; };
  CC.temTemplo = id => CC.prediosDe(id).includes('templo');
  const pontoB = CC.ponto;
  CC.ponto = id => CC.CIDADES[id] || pontoB(id);
  CC.concluida = id => !!CC.CIDADES[id] || !!CC.concluidas[id];

  /* ---- taverna: os doze iniciais ficam em Allfrendfell; cada povoado novo tem os seus aventureiros ---- */
  CC.naTaverna = e => !CC.CIDADES[CC.local] || (e.cidade || 'vila') === CC.local;
  const QUANTOS = CC.RECRUTAS_POR_POVOADO = { oldtown: 3, porto: 3, colmeal: 2 };   // aventureiros por descanso longo
  const sortearAqui = () => { CC.gerarRecrutas(QUANTOS[CC.local], CC.local); CC.concluidas['rec_' + CC.local] = true; };
  CC.garantirRecrutas = () => { if (QUANTOS[CC.local] && !CC.concluidas['rec_' + CC.local]) { sortearAqui(); CC.salvar(); } };
  const descansarB = CC.descansar;
  CC.descansar = function (planos) {
    const rel = descansarB.apply(this, arguments);
    if (QUANTOS[CC.local] && rel.some(r => r.pagou)) { sortearAqui(); CC.salvar(); }
    return rel;
  };

  /* ---- mercado pelo tamanho do lugar (Livro do Mestre, Mercadoria por tamanho do lugar) ---- */
  const ALDEIA_OBJ = ['tochas', 'lampiao', 'oleo', 'velas', 'racoes', 'manto_la', 'kit_escalada', 'kit_sobrevivencia', 'pe_cabra'];
  const VILA_OBJ = ['ferramentas', 'maleta', 'simbolo', 'ingredientes', 'papel_tinta'];
  CC.vendeAqui = function (id) {
    const c = CC.cidadeAtual(), porte = c ? c.porte : 'cidade';
    if (porte === 'cidade') return true;
    const t = id[0], k = id.slice(2), vila = porte === 'vila';
    if (t === 'A') { if (!vila) return false; const a = CC.ARMAS[k]; return !!a && (a.cat === 'corpo' || k === 'funda' || k === 'arco_curto'); }   // em Colmeal ninguém vende armas
    if (t === 'R') return k === 'gibao' || k === 'couro' || (vila && k === 'camisao');
    if (t === 'E') return vila;
    if (t === 'O') { const o = CC.OBJETOS[k]; if (CC.lojaDoObjeto(k) === 'templo') return vila; return o.cat === 'comum' ? vila || ALDEIA_OBJ.includes(k) : vila && VILA_OBJ.includes(k); }
    return false;
  };

  /* Nas viagens de barco não há encontros de terra. */
  const sorteioB = CC.sortearEncontro, noMar = id => id === 'mar' || id === 'ilha';
  let porMar = false;
  CC.sortearEncontro = function () { return porMar || noMar(CC.local) ? null : sorteioB.apply(this, arguments); };
  const viajarB = CC.viajar;
  CC.viajar = function (destino) { porMar = noMar(destino) || noMar(CC.local); try { return viajarB.apply(this, arguments); } finally { porMar = false; } };

  /* ================= o mar ================= */
  // Hexágono 'mar': água funda. No começo da vez, quem está nele testa Atletismo (Nadar). Falhando, afunda e perde o movimento.
  // Depois de três rodadas sem respirar, há teste de Fortitude ao fim de cada vez, com dano crescente (Livro do Jogador, Quedas e Afogamento).
  const naoRespira = u => /morto-vivo|constructo/i.test(u.tipoTxt || '');
  B.dispensaNado = function (u) { return !!(u.alto || (u.hab && u.hab.nada) || (u.cond && (u.cond.respiraAgua || u.cond.sobreAguas || u.cond.tapete)) || naoRespira(u)); };
  B.noMar = function (u) { return !!u.pos && this.cels(u).every(c => this.tipoCel(c.q, c.r) === 'mar'); };
  const FOLEGO = 3;   // rodadas sem ar antes de começar a se afogar (o livro dá seis)
  const emerge = u => { u.submerso = false; u.semAr = 0; u.falhasAr = 0; if (u.cond) delete u.cond.submerso; };
  B.testarNado = function (u) {
    if (!u.vivo || u.fugiu || !this.noMar(u) || this.dispensaNado(u)) return emerge(u);
    const cd = this.mar || 10, bonus = u.pj ? this.bonusSubir(u, true) : ((u.ataques && u.ataques[0] && u.ataques[0].bonus) || 0);
    let ok = false, t = 0;
    if (!u.inconsciente && !u.cond.paralisado && !u.cond.petrificado) { const md = u.pj ? this.modoPericia(u, 'Atletismo') : ''; t = this.osvald(u, this.rolar3d6(md) + bonus, cd, md, bonus); ok = t >= cd; }
    if (ok) { if (u.submerso) this.msg(u.nome + ' volta à tona e respira. [Atletismo ' + t + ' vs CD ' + cd + ']', 'info'); else this.msg(u.nome + ' nada. [Atletismo ' + t + ' vs CD ' + cd + ']', 'info'); return emerge(u); }
    u.submerso = true; u.cond.submerso = true; u.semAr = (u.semAr || 0) + 1; u.mov = 0;
    this.msg(u.nome + ' afunda e prende a respiração (' + u.semAr + 'ª rodada sem ar; aguenta ' + FOLEGO + ').' + (t ? ' [Atletismo ' + t + ' vs CD ' + cd + ']' : ''), 'erro');
    this.flutuar && this.flutuar(u, '🌊 Submerso', '#8fd0ff'); this.ev({ tipo: 'estado', id: u.id });
  };
  const faseB = B.comecarFase;
  B.comecarFase = function () {
    faseB.apply(this, arguments);
    if (!this.mar || this.fim) return;
    for (const u of this.unidades) if (u.lado === this.fase && this.naMesa(u)) this.testarNado(u);
  };
  const fimVezB = B.fimVez;
  B.fimVez = function (u) {
    fimVezB.apply(this, arguments);
    if (!this.mar || !u.submerso || !u.vivo || !this.noMar(u)) return;
    if (u.semAr <= FOLEGO) return;
    const t = this.salvar(u, 'fort', 0);
    if (t.ok) { this.msg(u.nome + ' resiste à falta de ar. [Fort ' + t.r + ' ≤ ' + t.v + ']', 'info'); return; }
    u.falhasAr = (u.falhasAr || 0) + 1;
    let n = 0; for (let i = 0; i < u.falhasAr; i++) n += d(4);
    this.msg(u.nome + ' se afoga: ' + n + ' de dano (' + u.falhasAr + 'd4). [Fort ' + t.r + ' > ' + t.v + ']', 'erro'); this.dano(u, n, '', null);
  };
  const podeConjB = B.podeConjurar0;
  if (podeConjB) B.podeConjurar0 = function (u) { return !u.submerso && podeConjB.apply(this, arguments); };   // toda magia exige a voz

  /* ================= Paragon (Livro do Mestre) ================= */
  // Vários conjuntos de PV. Cada conjunto restante dá uma vez completa por rodada; quando um se esgota, as condições terminam.
  const morrerB = B.morrer;
  B.morrer = function (u) {
    if (!u.pj && u.paragon && u.paragon.restam > 1) {
      u.paragon.restam--; u.pv = u.pvMax; u.vivo = true; u.inconsciente = false; u.dormindo = false;
      for (const k of Object.keys(u.cond)) delete u.cond[k];
      this.msg('O corpo de ' + u.nome + ' se refaz e as condições sobre ele terminam. Restam ' + u.paragon.restam + ' conjunto(s) de PV; ele muda de postura.', 'erro');
      this.fx('burst', u, null, '#ff4a3a'); this.flutuar && this.flutuar(u, '✦ ' + u.paragon.restam + ' conjunto(s)', '#ff8a6a'); this.ev({ tipo: 'estado', id: u.id });
      return;
    }
    return morrerB.apply(this, arguments);
  };
  const turnoB = B.turnoInimigoG;
  B.turnoInimigoG = function* (u) {
    yield* turnoB.call(this, u);
    if (!u.paragon || u.cond.polimorfo) return;
    for (let i = 1; i < u.paragon.restam && !this.fim && this.ativo(u); i++) {
      this.fimVez(u); if (this.fim || !this.ativo(u)) return;
      u.mov = this.deslHex(u); u.acao = !u.cond.paralisado && !u.cond.petrificado && !u.cond.atordoado; u.reacao = !u.cond.paralisado;
      u.moveu = false; u.corrida = false; u.furtivoUsado = false; u.cadeiaUsada = false; u.golpes = {};
      if (u.cond.caido) { delete u.cond.caido; u.mov = Math.floor(u.mov / 2); }
      this.msg(u.nome + ' age de novo (Paragon).', 'erro');
      yield* turnoB.call(this, u);
    }
  };

  /* ================= montagem das batalhas ================= */
  const hex = (c, r) => ({ q: c - Math.floor(r / 2), r });
  const sorteio = s => () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const HEROIS = [[2, 5], [1, 6], [1, 4], [2, 7], [1, 8], [2, 3], [1, 2]];
  // Lê 'goblin*4 ^worg:Nome'. '^' põe a criatura no flanco (cerco); '~' põe na água, nas cenas de mar.
  const lerGrupo = txt => txt.split(' ').flatMap(p => {
    const m = /^([\^~]?)([a-z_]+)(?:\*(\d+))?(?::(.+))?$/.exec(p); if (!m) throw new Error('grupo inválido: ' + p);
    return Array.from({ length: +m[3] || 1 }, () => ({ id: m[2], nome: m[4] ? m[4].replace(/_/g, ' ') : null, onde: m[1] }));
  });
  CC.lerGrupo = lerGrupo;
  const livre = (b, m, p) => b.cels(m, p).every(x => { const t = b.tipoCel(x.q, x.r); return t && t !== 'pedra' && !b.quemOcupa(x.q, x.r); }) && CC.lugarServe(b, m, p);

  function criar(cena) {
    const rnd = sorteio(cena.semente), mar = cena.bioma === 'mar';
    const herois = CC.grupoDemo();
    let b;
    if (mar) {
      const mapa = CC.criarMapa(20, 20, {}); mapa.luz = 'plena'; mapa.tema = 'mar';
      for (const c of mapa.cel.values()) c.t = 'mar';
      // o barco no meio do mapa: convés em forma de casco, com mastro e carga
      const casco = cena.casco || { 7: [6, 12], 8: [5, 13], 9: [4, 14], 10: [4, 15], 11: [5, 13], 12: [6, 12] };
      const pinta = (c, r, t) => { const p = hex(c, r), x = mapa.cel.get(K(p.q, p.r)); if (x) x.t = t; };
      for (const r in casco) for (let c = casco[r][0]; c <= casco[r][1]; c++) pinta(c, +r, 'chao');
      for (const [c, r] of cena.carga || [[9, 9], [12, 11]]) pinta(c, r, 'pedra');
      for (const [c, r] of cena.rochedos || []) pinta(c, r, 'pedra');
      b = new CC.Batalha(mapa, []); b.mar = cena.mar || 10;
      const pos = [[7, 9], [6, 10], [6, 8], [7, 11], [5, 9], [7, 7], [5, 11]];
      herois.forEach((u, i) => { u.pos = hex(pos[i % 7][0], pos[i % 7][1]); b.unidades.push(u); });
    } else {
      const tipos = {}, put = (t, n, c0, c1) => { for (let i = 0; i < n; i++) { let c = c0 + Math.floor(rnd() * (c1 - c0)), r = 1 + Math.floor(rnd() * 11); for (let j = 1 + Math.floor(rnd() * 3); j > 0; j--) { const p = hex(c, r); tipos[K(p.q, p.r)] = t; if (rnd() < .5) c++; else r++; } } };
      const R = cena.terreno || { pedra: 5, lama: 3, agua: 0 };
      put('pedra', R.pedra || 0, 5, 12); put('lama', R.lama || 0, 4, 13); put('agua', R.agua || 0, 4, 13);
      for (const [c, r] of HEROIS) { const p = hex(c, r); delete tipos[K(p.q, p.r)]; }
      const mapa = CC.criarMapa(18, 13, tipos); mapa.luz = 'plena';
      b = new CC.Batalha(mapa, []);
      herois.forEach((u, i) => { u.pos = hex(HEROIS[i % 7][0], HEROIS[i % 7][1]); b.unidades.push(u); });
    }
    for (const u of b.unidades) { u.mov = 0; u.acao = false; u.furtivoUsado = false; u.cadeiaUsada = false; }
    const lista = lerGrupo(cena.grupo), cont = {}, tot = {}; lista.forEach(g => { tot[g.id] = (tot[g.id] || 0) + 1; });
    let flanco = 0, naAgua = 0;
    lista.forEach((g, i) => {
      const def = CC.mon(g.id); if (!def) throw new Error('criatura inexistente: ' + g.id);
      const m = CC.criarMonstro(def, 'm' + (i + 1), hex(12, 1));
      cont[g.id] = (cont[g.id] || 0) + 1;
      if (g.nome) m.nome = g.nome; else if (tot[g.id] > 1) m.nome = def.nome + ' ' + cont[g.id];
      let alvos = [];
      if (mar) {
        const agua = g.onde === '~' || (m.hab && m.hab.nada);
        const base = agua ? [[16, 9], [10, 5], [10, 14], [15, 13], [15, 6], [3, 13], [3, 5], [17, 11], [13, 4], [7, 15], [16, 3], [18, 8]] : [[13, 9], [12, 8], [13, 11], [11, 10], [14, 10], [12, 7], [11, 12], [10, 10], [11, 8], [13, 10]];
        const k = agua ? naAgua++ : i; alvos = base.slice(k % base.length).concat(base.slice(0, k % base.length));
      } else if (g.onde === '^') { alvos = flanco++ % 2 ? [[7, 11], [8, 11], [6, 11], [9, 11]] : [[7, 1], [8, 1], [6, 1], [9, 1]]; }
      else alvos = [];
      let posto = null;
      for (const [c, r] of alvos) { const p = hex(c, r); if (livre(b, m, p)) { posto = p; break; } }
      if (!posto) {   // lado direito do mapa, a partir de uma linha sorteada
        const cands = [];
        for (let c = mar ? 3 : 10; c <= (mar ? 17 : 15); c++) for (let r = 1; r <= (mar ? 17 : 11); r++) cands.push({ p: hex(c, r), v: Math.abs(c - 12) * .5 + rnd() * 6 });
        cands.sort((x, y) => x.v - y.v);
        const perto = p => b.unidades.some(u => u.pj && CC.hd(u.pos, p) < 5);
        const e = cands.find(x => livre(b, m, x.p) && !perto(x.p)) || cands.find(x => livre(b, m, x.p));
        if (!e && CC.soNaAgua(g.id)) throw new Error(def.nome + ' só vive na água, e esta batalha não tem água que lhe baste');
        if (!e) return; posto = e.p;
      }
      m.pos = posto;
      if (cena.moral && m.moral !== null && m.moral !== undefined) m.moral += cena.moral;
      if (cena.paragon && g.id === cena.paragon[0]) { m.paragon = { restam: cena.paragon[1] }; m.moral = null; }
      m.mov = 0; m.acao = false; m.furtivoUsado = false; m.cadeiaUsada = false;
      b.unidades.push(m);
      b.tamGrupo[m.grupo] = (b.tamGrupo[m.grupo] || 0) + 1;
    });
    if (!mar) {
      CC.ampliarMapa(b, cena.semente, cena.bioma);
      CC.abrirCaminho(b);
    }
    b.mapa.bioma = cena.bioma;
    if (cena.arm) CC.porArmadilhas(b, cena.arm);
    b.msg(cena.msg, 'info');
    if (mar) b.msg('Água funda em volta do barco (CD ' + b.mar + ' para nadar). Quem começa a vez nela testa Atletismo; falhando, afunda, perde o movimento e não conjura. Depois de ' + FOLEGO + ' rodadas seguidas sem ar, começa a se afogar.', 'info');
    if (cena.paragon) b.msg('O chefe é um Paragon com ' + cena.paragon[1] + ' conjuntos de PV. Ele age uma vez por conjunto restante, em cada rodada.', 'erro');
    return b;
  }

  /* ================= as vinte aventuras ================= */
  CC.LESTE = [];
  let semente = 3100;
  // aventura: [id, nome, x, y, nível, tesouro, bioma, resumo, batalhas]; batalha: [título, resumo, grupo, mensagem, opções]
  CC.novaAventura = function ([id, nome, x, y, nivel, tesouro, bioma, resumo, batalhas], proxima) {
    const pref = id.slice(0, 3);
    const p = { id, nome, x, y, nivel, tesouro, bioma, resumo, batalhas: batalhas.map((q, i) => {
      const cena = Object.assign({ bioma, grupo: q[2], msg: q[3], semente: proxima() }, q[4] || {});
      const fim = i === batalhas.length - 1;
      const t = { id: id + (i + 1), nome: 'Batalha ' + (i + 1) + ': ' + q[0], resumo: q[1], cena, nova: () => criar(cena) };
      if (fim) t.tesouro = tesouro; else if (cena.tesouro) t.tesouro = cena.tesouro;
      if (bioma === 'mar' || cena.paragon) t.semSorteio = true;
      return t;
    }) };
    CC.PONTOS.push(p); return p;
  };
  // Uma batalha avulsa no mesmo molde, para completar uma aventura: [id, bioma, título, resumo, grupo, mensagem, opções]
  CC.batalhaAvulsa = ([id, bioma, titulo, resumo, grupo, msg, op], semente) => { const cena = Object.assign({ bioma, grupo, msg, semente }, op || {}); return { id, nome: titulo, resumo, cena, nova: () => criar(cena) }; };
  const aventura = (...a) => { CC.LESTE.push(CC.novaAventura(a, () => ++semente)); };
  const caverna = { pedra: 9, lama: 3 }, aberto = { pedra: 2, lama: 2 }, mata = { pedra: 7, lama: 3 }, brejo = { pedra: 2, lama: 7, agua: 7 };
  const T = (terreno, x) => Object.assign({ terreno }, x || {});

  /* ---- Durnakh: de Allfrendfell para Oldtown ---- */
  aventura('minas', 'As galerias caladas', 630, 339, '6', 'B', 'caverna',
    'Uma mina anã sob o Durnakh deixou de mandar minério e notícias. A boca da galeria está aberta.', [
    ['A boca da mina', 'Três centopeias gigantes e dois pescadores das cavernas.', 'centopeia_gigante*3 pescador_das_cavernas*2', 'Os trilhos entram no escuro. Uma vagoneta carregada está parada no meio da galeria.', T(caverna)],
    ['Os alojamentos', 'Oito trogloditas entre os catres.', 'troglodita*8', 'Os catres dos mineiros estão virados. Sobre a mesa há tigelas cheias e secas.', T(caverna)],
    ['A galeria funda', 'Seis grimlocks que caçam pelo cheiro.', 'grimlock*6', 'Os trogloditas fugiam de alguma coisa. Daqui para baixo não há mais lampiões nos ganchos.', T(caverna)],
    ['O acampamento de baixo', 'Sete quaggoths, feridos e furiosos.', 'quaggoth*7', 'Há correntes presas à rocha e marcas de picareta feitas por mãos sem ferramenta de anão.', T(caverna, { arm: ['fosso', 'pedra'] })],
    ['A câmara rompida', 'Um roper e dois pescadores das cavernas.', 'roper pescador_das_cavernas*2', 'A parede do fundo foi aberta para uma caverna natural. Os elmos dos mineiros estão empilhados sob uma coluna de pedra.', T(caverna)]
  ]);
  aventura('agulhas', 'As Agulhas', 643, 356, '5', 'B', 'montanha',
    'A trilha para Oldtown passa entre pilares de pedra onde nada deveria fazer ninho tão baixo.', [
    ['Os ninhos baixos', 'Três águias gigantes defendem os ninhos.', 'aguia_gigante*3', 'Há ovos quebrados nas saliências, ao alcance da mão.', T(aberto)],
    ['O desfiladeiro das penas', 'Cinco harpias.', 'harpia*5', 'Mochilas e arreios de mula pendem das rochas.', T(mata)],
    ['O pilar mais alto', 'Dois grifos e uma águia gigante que eles escravizaram.', 'grifo*2 aguia_gigante', 'No alto do maior pilar, os grifos vigiam para leste, na direção da fumaça de Oldtown.', T(mata)]
  ]);

  /* ---- Oldtown ---- */
  aventura('cinzas', 'As cinzas de Oldtown', 670, 355, '3', 'B', 'ruina',
    'Os colonos limpam um bairro por vez. O bairro do mercado velho ainda não é deles.', [
    ['A rua do mercado', 'Seis kobolds saqueiam as casas queimadas.', 'kobold*6', 'Cinza até os tornozelos. Pegadas pequenas vão e vêm entre as casas.', T(mata)],
    ['Os cães das cinzas', 'Quatro hienas.', 'hiena*4', 'Os kobolds levavam comida para alguém. As hienas seguiam o mesmo cheiro.', T(mata)],
    ['O porão dos mortos', 'Dois carniçais e três esqueletos.', 'carnical*2 esqueleto*3', 'O porão guarda os que se esconderam do incêndio.', T(caverna)],
    ['O jardim de pedra', 'Duas cocatrizes e quatro kobolds.', 'cocatriz*2 kobold*4', 'No jardim há estátuas de kobolds em posição de fuga.', T(mata, { arm: ['alarme'] })],
    ['A torre caída', 'Um dragão verde filhote e quatro kobolds.', 'dragao_verde_filhote:Filhote_de_Veninspira kobold*4', 'Na base da torre há cascas de um ovo grande. Os kobolds se põem entre vocês e o que nasceu dele.', T(mata, { moral: 10 })]
  ]);
  aventura('forte', 'O forte do leste', 678, 373, '4', 'B', 'ruina',
    'O forte que vigiava Oldtown voltou a ter luz à noite, e não foi a vila que o ocupou.', [
    ['A estrada do forte', 'Quatro salteadores e um caçador.', 'salteador*4 cacador', 'Um cobrador de pedágio improvisado fecha a estrada com uma carroça.', T(aberto)],
    ['O pátio', 'Quatro mercenários.', 'mercenario*4', 'Os homens do pátio usam as mesmas cores dos guardas que a vila contratou na primavera.', T(mata, { arm: ['estacas'] })],
    ['A sala do capitão', 'Um mercenário veterano, dois mercenários e um mago errante.', 'mercenario_veterano:O_capitão mercenario*2 mago_errante', 'Sobre a mesa há um mapa de Oldtown com o poço da praça marcado.', T(mata, { moral: 10 })]
  ]);

  /* ---- a costa ---- */
  aventura('enseada', 'A enseada dos contrabandistas', 651, 394, '3', 'B', 'praia',
    'Entre Oldtown e Porto Alvar há uma enseada onde barcos encostam sem lanterna.', [
    ['A trilha do penhasco', 'Cinco estirges.', 'estirge*5', 'A trilha desce por fendas onde o vento não entra.', T(mata)],
    ['Os vigias', 'Quatro salteadores e um ladrão de guilda.', 'salteador*4 ladrao_de_guilda', 'Caixas empilhadas na areia, todas com o selo raspado.', T(aberto)],
    ['O desembarque', 'Três piratas e um escravagista.', 'pirata*3 escravagista:O_contramestre', 'Um bote está meio puxado para a areia. Dentro há grilhões sem uso.', T(aberto, { moral: 10 })]
  ]);
  aventura('caranguejos', 'A praia das carapaças', 691, 405, '4', 'B', 'praia',
    'Os pescadores de Porto Alvar não estendem mais as redes a leste da vila.', [
    ['As redes rasgadas', 'Três caranguejos gigantes.', 'caranguejo_gigante*3', 'Redes rasgadas e um barco virado na areia.', T(aberto)],
    ['Os homens de carapaça', 'Três homens-caranguejo.', 'homem_caranguejo*3', 'Algo os empurrou para terra. Eles cavam como quem pretende ficar.', T(brejo)],
    ['A maré cheia', 'Três sahuagin e um homem-caranguejo.', 'sahuagin*3 homem_caranguejo', 'Da água saem vultos com tridentes. Os homens-caranguejo lutam de costas para eles.', T(brejo)]
  ]);
  aventura('mar', 'O sino afogado', 689, 439, '7', 'C', 'mar',
    'Um sino toca ao largo quando não há vento. Porto Alvar empresta um barco a quem for ver.', [
    ['A travessia', 'Seis sahuagin sobem pelo costado.', '~sahuagin*6', 'O barco range sozinho. O sino toca três vezes e para.', { mar: 10 }],
    ['O cardume', 'Três tubarões e dois sahuagin.', 'tubarao*3 ~sahuagin*2', 'Há sangue na água antes que alguém se fira.', { mar: 10 }],
    ['O barco parado', 'Cinco piratas tomam o convés.', 'pirata*4 escravagista:O_imediato', 'Um navio sem vela encosta no vosso. Os homens dele olham para a água e não para vocês.', { mar: 14, casco: { 6: [7, 11], 7: [6, 12], 8: [5, 13], 9: [4, 14], 10: [4, 15], 11: [5, 13], 12: [6, 12], 13: [7, 11] } }],
    ['A tempestade', 'Quatro merrows.', '~merrow*4', 'O céu fecha. As ondas varrem o convés.', { mar: 16 }],
    ['Debaixo do sino', 'A serpente marinha gigante.', '~serpente_marinha_gigante', 'O sino está preso no alto de um mastro que sai da água. Alguma coisa enorme dá voltas em torno dele.', { mar: 16 }]
  ]);
  aventura('ilha', 'A ilha das estátuas', 797, 456, '8', 'C', 'praia',
    'Para lá do sino há uma ilha que as cartas dos pescadores deixam em branco.', [
    ['A areia', 'Seis esqueletos e dois ghasts entre os destroços.', 'esqueleto*6 ghast*2', 'Cascos de barcos de várias épocas apodrecem na praia.', T(mata)],
    ['O pomar de pedra', 'Três basiliscos.', 'basilisco*3', 'Marinheiros de pedra erguem os braços entre as árvores.', T(mata)],
    ['O templo', 'Uma medusa, duas gárgulas e um minotauro.', 'medusa:A_senhora_da_ilha gargula*2 minotauro', 'No fundo do templo há um espelho quebrado em muitos pedaços e um assento de pedra ocupado.', T(mata, { moral: 10 })]
  ]);
  aventura('ponte', 'A ponte sobre o estuário', 716, 407, '6', 'B', 'pantano',
    'A única ponte para as dunas cobra um preço que ninguém combinou.', [
    ['O vau dos lagartos', 'Cinco homens-lagarto e um crocodilo.', 'homem_lagarto*5 crocodilo', 'A estrada some debaixo da maré. Estacas com crânios marcam o fundo firme.', T(brejo)],
    ['O pedágio', 'Três ogros.', 'ogro*3', 'Três ogros dormem encostados nos pilares, cercados de carroças vazias.', T(brejo)],
    ['O dono da ponte', 'Um troll marinho e um troll.', 'scrag:O_dono_da_ponte troll', 'Os ogros pagavam a alguém. A água ferve ao pé do pilar central.', T(brejo, { moral: 10 })]
  ]);
  aventura('dunas', 'As Dunas Brancas', 776, 379, '7', 'C', 'deserto',
    'Caravanas entram nas dunas com guia e saem sem carga, quando saem.', [
    ['A caravana vazia', 'Seis hienas e dois gnolls.', 'hiena*6 gnoll*2', 'Camelos mortos, fardos abertos, nenhuma pessoa.', T(aberto)],
    ['Os homens de véu', 'Cinco nômades do deserto.', 'nomade_do_deserto*5', 'Os nômades não pedem a vossa bolsa. Pedem que volteis.', T(aberto)],
    ['O ninho sob a areia', 'Quatro escorpiões gigantes.', 'escorpiao_gigante*4', 'A areia afunda em funis. No fundo de um deles há um guizo de guia.', T(mata)],
    ['O poço', 'Quatro leões e dois escravagistas.', 'leao*4 escravagista*2', 'Ao redor do único poço, leões soltos e homens que não os temem.', T(aberto, { arm: ['fosso', 'rede'] })],
    ['A tenda de seda', 'Uma lâmia, três nômades enfeitiçados e dois leões.', 'lamia:A_dona_das_dunas nomade_do_deserto*3 leao*2', 'Há música dentro de uma tenda de seda. Os guias desaparecidos servem o vinho.', T(aberto, { moral: 10 })]
  ]);

  /* ---- em volta de Colmeal ---- */
  aventura('celeiros', 'Os celeiros de Colmeal', 712, 333, '2', 'A', 'campo',
    'Os halflings pedem ajuda com os celeiros. Eles falam em ratos.', [
    ['O primeiro celeiro', 'Oito ratos gigantes.', 'rato_gigante*8', 'O trigo se mexe.', T(mata)],
    ['O pomar', 'Três formigas gigantes e dois besouros.', 'formiga_gigante*3 besouro_gigante*2', 'Os ratos não voltaram para os buracos. O chão do pomar está furado em toda parte.', T(mata)],
    ['O formigueiro', 'Duas formigas gigantes e um ankheg.', 'formiga_gigante*2 ankheg:O_que_escava', 'Um monte de terra da altura de um homem. Alguma coisa maior cava por baixo dele.', T(mata)]
  ]);
  aventura('lua', 'A lua sobre as colinas', 691, 320, '5', 'B', 'campo',
    'Os pastores recolhem o rebanho antes do sol baixar.', [
    ['O redil', 'Quatro lobos atrozes.', 'lobo_atroz*4', 'O redil foi aberto por fora, pela tranca.', T(mata)],
    ['A cabana do lenhador', 'Três homens-javali.', 'homem_javali*3', 'A cabana tem a mesa posta para três.', T(mata)],
    ['O círculo na colina', 'Um lobisomem, três lobos atrozes.', 'lobisomem:O_pastor lobo_atroz*3', 'No alto da colina há um cajado de pastor e roupas dobradas.', T(mata, { moral: 10 })]
  ]);
  aventura('fadas', 'A mata que fecha', 729, 318, '4', 'B', 'floresta',
    'A trilha das colmeias agora dá voltas e devolve quem entra ao mesmo lugar.', [
    ['As risadas', 'Seis pixies e sprites.', 'pixie*3 sprite*3', 'As árvores riem. Os vossos cordões amanhecem amarrados uns aos outros.', T(mata)],
    ['A festa', 'Dois sátiros e três grigs.', 'satiro*2 grig*3', 'Uma mesa de banquete numa clareira, com comida que não esfria.', T(mata)],
    ['Os cascos', 'Três centauros.', 'centauro*3', 'Flechas cravadas no chão formam uma linha. Os centauros esperam do outro lado.', T(mata)],
    ['Os tocos', 'Quatro lenhadores, dois bárbaros e um mago errante.', 'lenhador*4 barbaro*2 mago_errante', 'Uma faixa inteira da mata foi derrubada e marcada com estacas novas.', T(aberto)],
    ['O carvalho ferido', 'Uma árvore ambulante e duas dríades.', 'arvore_ambulante:O_Velho_Carvalho driade*2', 'O maior carvalho tem um machado enterrado no tronco e não distingue quem o pôs ali.', T(mata, { moral: 10 })]
  ]);
  aventura('tumulos', 'O outeiro dos reis', 743, 347, '7', 'C', 'cemiterio',
    'Um arado abriu uma pedra com um anel entalhado. Desde então o gado não volta do outeiro.', [
    ['O campo lavrado', 'Oito zumbis e três carniçais.', 'zumbi*8 carnical*3', 'O arado continua no sulco, com os bois mortos atrelados.', T(aberto)],
    ['O anel de pedras', 'Seis esqueletos e dois wights.', 'esqueleto*6 wight*2', 'Um círculo de pedras guarda a entrada. Uma delas foi arrancada.', T(mata)],
    ['O corredor', 'Três wights e um ghast.', 'wight*3 ghast', 'O corredor desce entre escudos apodrecidos.', T(caverna, { arm: ['lamina', 'dardos'] })],
    ['As sombras', 'Cinco sombras.', 'sombra*5', 'As vossas sombras são mais do que vocês.', T(caverna)],
    ['A guarda jurada', 'Duas múmias.', 'mumia*2', 'Duas figuras enfaixadas cruzam lanças diante de uma porta selada.', T(caverna, { arm: ['glifo'] })],
    ['A câmara das oferendas', 'Duas aparições, um poltergeist e quatro esqueletos.', 'aparicao*2 poltergeist esqueleto*4', 'As oferendas voam das prateleiras antes que alguém as toque.', T(caverna)],
    ['O rei sem coroa', 'Um vampiro e dois wights.', 'vampiro:O_rei_sob_o_outeiro wight*2', 'O sarcófago está aberto por dentro. Aos pés dele há um anel de pedra igual ao do campo.', T(caverna, { moral: 10 })]
  ]);

  /* ---- Rauth, Serra de Mord e Vezhar ---- */
  aventura('torres', 'As torres de vigia', 722, 296, '5', 'B', 'campo',
    'As fazendas de Rauth amanhecem com um círculo e três riscos pintados nas porteiras.', [
    ['A porteira marcada', 'Oito goblins.', 'goblin*8', 'A tinta na porteira ainda está fresca.', T(aberto)],
    ['A primeira torre', 'Quatro goblins e dois hobgoblins.', 'goblin*4 hobgoblin*2', 'Uma torre de madeira com um tambor no alto.', T(mata, { arm: ['alarme'] })],
    ['A fazenda queimada', 'Três hobgoblins e dois worgs.', 'hobgoblin*3 worg*2 ^goblin*2', 'A casa queimou há poucas horas. Os rastros levam gente a pé para leste.', T(mata)],
    ['A segunda torre', 'Três bugbears e quatro goblins.', 'bugbear*3 goblin*4', 'O tambor desta torre responde ao de outra, mais a leste.', T(mata, { arm: ['rede'] })],
    ['O chefe das torres', 'Um hobgoblin líder, três hobgoblins e dois bugbears.', 'hobgoblin_lider:O_chefe_das_torres hobgoblin*3 bugbear*2', 'O chefe guarda um bastão talhado com o mesmo círculo e uma contagem de cabeças.', T(mata, { moral: 10 })]
  ]);
  aventura('cativos', 'A trilha das correntes', 746, 281, '7', 'C', 'estepe',
    'Há gente levada de Rauth. A trilha deles segue para leste antes das primeiras neves.', [
    ['Os batedores', 'Quatro gnolls e quatro hienas.', 'gnoll*4 hiena*4', 'Um sapato de criança no meio da trilha.', T(aberto)],
    ['A retaguarda', 'Quatro hobgoblins e dois worgs.', 'hobgoblin*4 worg*2', 'A retaguarda monta barreira com os carros dos próprios cativos.', T(mata)],
    ['Os feitores', 'Quatro escravagistas e um assassino.', 'escravagista*4 assassino', 'Os feitores são gente. Trazem moedas de Rauth e o bastão talhado.', T(mata, { arm: ['estacas'] })],
    ['O acampamento', 'Dois ogros e quatro orcs.', 'ogro*2 orc*4', 'Fogueiras para muitos e correntes para mais ainda.', T(aberto)],
    ['O carcereiro', 'Um ettin e dois escravagistas.', 'ettin:O_carcereiro escravagista*2', 'O carcereiro tem duas cabeças e uma delas conta os presos.', T(mata, { moral: 10 })]
  ]);
  aventura('porta', 'A porta de bronze', 689, 297, '7', 'C', 'montanha',
    'Na Serra de Mord há uma mina selada por uma porta de bronze que hoje está entreaberta.', [
    ['A escadaria', 'Quatro armaduras animadas.', 'armadura_animada*4', 'Armaduras ladeiam a escada. Há mais suportes do que armaduras.', T(caverna, { arm: ['pedra'] })],
    ['O vestíbulo', 'Três gárgulas e um monstro da ferrugem.', 'gargula*3 monstro_da_ferrugem', 'O bronze da porta está roído pelo lado de dentro.', T(caverna, { arm: ['glifo'] })],
    ['O guardião', 'Um golem de argila e duas armaduras animadas.', 'golem_de_argila:O_guardião armadura_animada*2', 'No centro da sala, um colosso de argila se volta para a porta, e não para a escada.', T(caverna)]
  ]);
  aventura('estepe', 'Os poços de Vezhar', 784, 263, '8', 'C', 'estepe',
    'Os poços marcam os caminhos da estepe. Um deles está entupido e os outros têm dono.', [
    ['O poço seco', 'Seis gnolls e quatro hienas.', 'gnoll*6 hiena*4', 'O poço foi enchido com pedras.', T(aberto)],
    ['Os cavaleiros', 'Quatro centauros.', 'centauro*4', 'Os centauros disparam primeiro e perguntam pelo poço depois.', T(aberto)],
    ['Os lobos da estepe', 'Seis worgs.', 'worg*3 ^worg*3', 'O capim se abre dos dois lados ao mesmo tempo.', T(aberto)],
    ['A terra oca', 'Quatro ankhegs.', 'ankheg*4', 'O chão soa oco em volta do segundo poço.', T(mata)],
    ['O terceiro poço', 'Um bulette e um ankheg.', 'bulette:O_que_fecha_os_poços ankheg*2', 'Há um sulco na terra da largura de uma carroça. Ele passa por baixo dos três poços.', T(aberto)]
  ]);
  aventura('forja', 'A forja no basalto', 757, 243, '9', 'D', 'vulcao',
    'Fumaça sobe das escarpas. Alguém forja ali ferro em tamanho grande demais para homens.', [
    ['A encosta quente', 'Três cães infernais.', 'cao_infernal*3', 'A rocha racha e solta vapor. Há pegadas de cão com as bordas vitrificadas.', T(caverna)],
    ['Os foles', 'Dois lagartos de fogo.', 'lagarto_de_fogo*2', 'Os foles da forja são do tamanho de uma casa.', T(caverna)],
    ['A bigorna', 'Um gigante do fogo e um cão infernal.', 'gigante_do_fogo:O_ferreiro cao_infernal', 'Sobre a bigorna há elos de corrente. Ao lado deles, o bastão com o círculo e os três riscos.', T(caverna, { moral: 10 })]
  ]);
  aventura('covil', 'O inverno do Ogro-mago', 813, 301, '9 a 10', 'D', 'neve',
    'No extremo leste, quem os bandos temem guarda a lenha, a comida e os cativos de todo o inverno.', [
    ['A torre do último tambor', 'Dois hobgoblins líderes, quatro hobgoblins e quatro worgs.', 'hobgoblin_lider*2 hobgoblin*4 worg*4', 'O último tambor. Depois dele a neve não tem rastro de volta.', T(mata, { arm: ['alarme'] })],
    ['O passo gelado', 'Três lobos do inverno e dois yetis.', 'lobo_do_inverno*3 yeti*2', 'Carroças abandonadas sob a neve, com as correntes ainda presas.', T(mata)],
    ['A paliçada', 'Quatro ogros e dois worgs.', 'ogro*4 worg*2', 'Uma paliçada de troncos inteiros. Do outro lado há fumaça de muitas cozinhas.', T(mata, { arm: ['fosso', 'estacas'] })],
    ['Os currais', 'Três escravagistas, um ettin e um troll.', 'escravagista*3 ettin troll', 'Os currais têm gente viva. Ela não levanta a cabeça.', T(mata)],
    ['O conselho da primavera', 'Um gigante da colina, um hobgoblin líder, dois bugbears e um ogro.', 'gigante_da_colina hobgoblin_lider bugbear*2 ogro', 'Os chefes dos bandos se sentam em volta de um fogo com um lugar vazio à cabeceira.', T(mata)],
    ['A guarda do salão', 'Um gigante do gelo e dois lobos do inverno.', 'gigante_do_gelo lobo_do_inverno*2', 'Uma coluna do salão se levanta, e dois lobos se erguem junto dela.', T(mata, { arm: ['pedra'] })],
    ['O senhor do inverno', 'O Ogro-mago, dois ogros e um lobo do inverno.', 'ogro_mago:O_senhor_do_inverno ogro*2 lobo_do_inverno', 'Sobre o trono de peles está pintado um círculo com três riscos. Quem o pintou olha para vocês e desaparece.', T(mata, { paragon: ['ogro_mago', 3], moral: 10 })]
  ]);

  /* ================= trilhas ================= */
  const trilha = (a, b, dias) => { const p = CC.ponto(a), q = CC.ponto(b); CC.CAMINHOS.push([a, b, dias || Math.max(1, Math.round(Math.hypot(p.x - q.x, p.y - q.y) * 4 / 30))]); };
  [['alto', 'minas'], ['alto', 'agulhas'], ['minas', 'agulhas'], ['agulhas', 'oldtown'], ['oldtown', 'cinzas'], ['oldtown', 'forte'], ['oldtown', 'enseada'], ['enseada', 'porto'], ['forte', 'porto'],
    ['porto', 'caranguejos'], ['caranguejos', 'ponte'], ['ponte', 'dunas'], ['oldtown', 'colmeal'], ['colmeal', 'celeiros'], ['colmeal', 'lua'], ['lua', 'porta'], ['colmeal', 'fadas'], ['colmeal', 'tumulos'],
    ['tumulos', 'dunas'], ['fadas', 'torres'], ['torres', 'cativos'], ['cativos', 'forja'], ['cativos', 'estepe'], ['estepe', 'covil']].forEach(([a, b]) => trilha(a, b));
  trilha('porto', 'mar', 1); trilha('mar', 'ilha', 3);   // de barco
  CC.TRECHOS_MAR = ['porto|mar', 'mar|ilha'];
})(typeof window !== 'undefined' ? window : globalThis);
