/* A jornada: terreno de cada dia de trilha, encontros de viagem, clima das batalhas a céu aberto e obstáculos na entrada das construções. */
(function (root) {
  'use strict';
  const CC = root.CC, B = CC.Batalha.prototype;
  const d = n => CC.d(n), K = CC.K;
  const um = l => l[Math.floor(Math.random() * l.length)];
  const grupo = () => CC.grupoIds.map(id => CC.ELENCO.find(e => e.id === id)).filter(e => e && !e.morto);
  const E = CC.efeitosDia;
  // objeto encantado na mochila ou vestido
  const usa = (e, k) => (e.inv || []).some(i => i.split(':')[1] === k) || JSON.stringify(e.equip || {}).includes('"' + k + '"');
  CC.usaEncantado = usa;

  /* ================= terreno ================= */
  // cd: Sobrevivência para viver da terra. pedra, lama, agua: parte do mapa coberta. bichos: quem vive no terreno.
  CC.TERRENOS = {
    planicie: { nome: 'campo aberto', cd: 12, pedra: .06, lama: .08, agua: 0, bichos: 'lobo hiena javali touro goblin hobgoblin orc gnoll worg centauro ankheg bulette salteador mercenario escravagista grifo hipogrifo' },
    floresta: { nome: 'floresta', cd: 10, pedra: .14, lama: .08, agua: .02, bichos: 'lobo lobo_atroz urso javali tigre aranha_gigante aranha_de_emboscada goblin bugbear gnoll satiro urso_coruja estirge serpente_constritora troll arvore_ambulante lobisomem homem_javali salteador cacador barbaro' },
    montanha: { nome: 'montanha', cd: 14, pedra: .20, lama: .02, agua: 0, bichos: 'kobold goblin orc ogro gigante_da_colina gigante_da_pedra harpia aguia_gigante grifo wyvern manticora quimera urso leao troglodita salteador' },
    pantano: { nome: 'pântano', cd: 14, pedra: .03, lama: .16, agua: .14, bichos: 'crocodilo sapo_gigante serpente_venenosa sanguessuga_gigante homem_lagarto troll bruxa_verde hidra enxame_de_insetos estirge zumbi' },
    litoral: { nome: 'litoral', cd: 10, pedra: .07, lama: .08, agua: .12, bichos: 'caranguejo_gigante homem_caranguejo sahuagin pirata harpia crocodilo salteador bruxa_do_mar merrow' },
    deserto: { nome: 'deserto', cd: 16, pedra: .07, lama: 0, agua: 0, bichos: 'escorpiao_gigante formiga_gigante hiena leao serpente_cuspidora lagarto_gigante gnoll nomade_do_deserto troll_do_deserto mumia manticora besouro_gigante' },
    estepe: { nome: 'estepe', cd: 14, pedra: .07, lama: .05, agua: 0, bichos: 'lobo lobo_atroz worg orc gnoll hiena centauro ogro barbaro ankheg leao' },
    neve: { nome: 'terras geladas', cd: 16, pedra: .12, lama: .08, agua: 0, bichos: 'lobo lobo_atroz lobo_do_inverno urso orc barbaro yeti ogro worg gigante_do_gelo dragao_branco_filhote' },
    vulcao: { nome: 'basalto quente', cd: 16, pedra: .18, lama: 0, agua: 0, bichos: 'lagarto_de_fogo salamandra_gigante cao_infernal gigante_do_fogo orc kobold dragao_vermelho_filhote' }
  };
  CC.LOCAIS = {
    estrada: 'salteador ladrao_de_guilda mercenario',
    rio: 'crocodilo sanguessuga_gigante merrow naga_d_agua sapo_gigante',
    ruina: 'esqueleto zumbi carnical sombra wight armadura_animada rato_gigante gargula',
    povoado: 'salteador ladrao_de_guilda cultista rato_gigante',
    ermos: ''
  };
  const NOMES_LOCAL = { estrada: 'na trilha', rio: 'à beira da água', ruina: 'entre ruínas', povoado: 'nos campos de um povoado', ermos: 'nos ermos' };
  // Um registro por dia de cada trilha, na ordem do primeiro lugar para o segundo: terreno e, depois do ponto, o local.
  const P = 'planicie', F = 'floresta', M = 'montanha', PA = 'pantano', L = 'litoral', D = 'deserto', ES = 'estepe', N = 'neve', V = 'vulcao';
  const trechos = {
    'vila-bandidos': 'planicie.povoado', 'bandidos-trilhagob': 'floresta', 'trilhagob-goblinoides': 'floresta', 'vila-terror': 'planicie.povoado planicie', 'vila-pantano': 'planicie.povoado pantano pantano.rio',
    'bandidos-terror': 'planicie floresta', 'bandidos-pantano': 'planicie pantano', 'terror-trilhagob': 'floresta floresta.ruina floresta', 'goblinoides-pantano': 'pantano',
    'terror-floresta': 'floresta', 'vila-montanhas': 'montanha.povoado', 'floresta-montanhas': 'floresta', 'montanhas-alto': 'montanha',
    'alto-minas': 'montanha montanha.ruina', 'alto-agulhas': 'montanha.ruina montanha montanha', 'minas-agulhas': 'montanha montanha.rio montanha', 'agulhas-oldtown': 'montanha planicie.povoado',
    'oldtown-cinzas': 'planicie.povoado planicie.ruina', 'oldtown-forte': 'planicie.povoado planicie', 'oldtown-enseada': 'planicie planicie litoral', 'enseada-porto': 'litoral litoral.povoado',
    'forte-porto': 'planicie planicie.ruina litoral', 'porto-caranguejos': 'litoral.povoado litoral', 'caranguejos-ponte': 'litoral pantano', 'ponte-dunas': 'pantano.rio pantano planicie planicie deserto deserto deserto.ruina deserto deserto',
    'oldtown-colmeal': 'planicie', 'colmeal-celeiros': 'planicie.povoado', 'colmeal-lua': 'planicie.povoado planicie', 'lua-porta': 'planicie montanha.ruina',
    'colmeal-fadas': 'floresta floresta', 'colmeal-outeiro': 'planicie planicie floresta.rio planicie planicie', 'outeiro-tumulos': 'planicie.ruina', 'tumulos-dunas': 'planicie planicie deserto deserto', 'fadas-torres': 'floresta planicie',
    'torres-cativos': 'estepe estepe.ruina', 'cativos-forja': 'estepe vulcao vulcao', 'cativos-estepe': 'estepe estepe estepe', 'estepe-tambor': 'neve', 'tambor-covil': 'neve',
    'porto-mar': 'mar', 'mar-ilha': 'mar mar mar',
    'terror-moinho': 'planicie planicie.rio', 'trilhagob-tributos': 'floresta planicie', 'moinho-varden': 'planicie.rio planicie.povoado', 'tributos-varden': 'planicie planicie.povoado', 'varden-sino': 'planicie.povoado',
    'terror-asteran': 'planicie montanha montanha.ruina', 'asteran-encosta': 'montanha montanha', 'varden-torre': 'planicie.povoado planicie.rio planicie', 'torre-barcas': 'planicie planicie.povoado planicie planicie.rio',
    'barcas-ithren': 'planicie.rio floresta floresta.ruina', 'torre-brejo': 'planicie.rio planicie pantano', 'barcas-brejo': 'planicie.rio planicie pantano', 'torre-ostren': 'planicie.rio planicie planicie planicie.povoado',
    'brejo-ostren': 'pantano planicie planicie.povoado', 'ostren-oficina': 'planicie.povoado planicie planicie.ruina'
  };
  const ler = s => { const [t, l] = s.split('.'); return { t, l: l || 'estrada' }; };
  // Terreno de um trecho: n dias entre p e q. Sem registro, campo aberto.
  CC.terrenoDaTrilha = function (p, q, n) {
    const direto = trechos[p + '-' + q], inverso = trechos[q + '-' + p];
    let l = (direto || inverso || 'planicie').split(' ').map(ler);
    if (!direto && inverso) l = l.reverse();
    return Array.from({ length: n }, (_, i) => l[Math.floor(i * l.length / n)]);
  };
  CC.TRECHOS = trechos;
  // região de um dia de viagem, para o clima: frio nas neves e no extremo norte, calor no deserto e junto ao fogo
  const FRIO = /(covil|tambor|estepe)/, CALOR = /(alto|forja)/;
  CC.terrenosDaViagem = function (destino) {
    const l = [];
    for (const t of CC.rota(destino) || []) l.push(lugarDo(t.p, t.q));
    const n = CC.diasAte(destino);
    return Array.from({ length: n }, (_, i) => l[Math.floor(i * l.length / n)] || { t: 'planicie', l: 'estrada' });
  };

  /* ================= paradas da trilha ================= */
  // Cada dia de viagem termina num ponto do mapa. As trilhas longas são divididas em trechos de um dia, com uma parada entre eles.
  CC.TRILHAS = CC.CAMINHOS; CC.PARADAS = {};
  const TRECHO = {};   // 'p|q' de um dia: trilha de origem, número do dia e terreno
  CC.CAMINHOS = [];
  // quanto cada trilha se curva, para as paradas de trilhas vizinhas não se encostarem
  const CURVA = { 'vila-terror': .15, 'vila-pantano': -.3, 'bandidos-terror': .1, 'terror-trilhagob': .1, 'oldtown-cinzas': .2, 'oldtown-colmeal': -.1, 'colmeal-celeiros': -.2, 'colmeal-fadas': .15, 'colmeal-outeiro': -.05 };
  // ponto da curva da trilha, de 0 (primeiro lugar) a 1 (segundo)
  const naCurva = (a, b, t) => {
    const c = CURVA[a + '-' + b] || .05, p = CC.ponto(a), q = CC.ponto(b), mx = (p.x + q.x) / 2 + (q.y - p.y) * c, my = (p.y + q.y) / 2 - (q.x - p.x) * c, u = 1 - t;
    return { x: u * u * p.x + 2 * u * t * mx + t * t * q.x, y: u * u * p.y + 2 * u * t * my + t * t * q.y };
  };
  for (const [a, b, n] of CC.TRILHAS) {
    const ter = CC.terrenoDaTrilha(a, b, n), nos = [a];
    for (let i = 1; i < n; i++) {
      const id = a + '~' + b + '~' + i, z = naCurva(a, b, i / n), l = ter[i - 1];
      CC.PARADAS[id] = { id, nome: l.t === 'mar' ? 'Mar aberto' : 'Trilha', parada: true, terreno: l, x: z.x, y: z.y }; nos.push(id);
    }
    nos.push(b);
    for (let i = 0; i < n; i++) { CC.CAMINHOS.push([nos[i], nos[i + 1], 1]); TRECHO[nos[i] + '|' + nos[i + 1]] = { a, b, i, n, l: ter[i] }; }
  }
  const pontoP = CC.ponto, concluidaP = CC.concluida;
  CC.ponto = id => CC.PARADAS[id] || pontoP(id);
  CC.concluida = id => !!CC.PARADAS[id] || concluidaP(id);
  const trechoDe = (p, q) => { const r = TRECHO[p + '|' + q]; if (r) return { t: r, inv: false }; const s = TRECHO[q + '|' + p]; return s ? { t: s, inv: true } : null; };
  // lugar no mapa entre dois pontos vizinhos, de 0 a 1
  CC.entrePontos = (p, q, f) => { const { t, inv } = trechoDe(p, q); return naCurva(t.a, t.b, (t.i + (inv ? 1 - f : f)) / t.n); };
  const lugarDo = (p, q) => { const { t, inv } = trechoDe(p, q); return Object.assign(inv ? { p: t.b, q: t.a } : { p: t.a, q: t.b }, t.l); };
  // o que se vê do terreno de um ponto do mapa, sem dizer se ali há uma aventura
  CC.terrenoVisto = id => { const c = CC.CAMINHOS.find(c => c[1] === id || c[0] === id), l = CC.PARADAS[id] ? CC.PARADAS[id].terreno : lugarDo(c[0], c[1]); return l.t === 'mar' ? 'mar' : CC.TERRENOS[l.t].nome; };
  // os trechos andados até o fim do dia i, numa viagem de n dias e t trechos (o Passo do Peregrino anda mais de um por dia)
  const ateODia = (i, n, t) => Math.ceil(i * t / n);
  CC.diasDaViagem = function (destino) {
    const rota = CC.rota(destino) || [], n = CC.diasAte(destino), alto = /^(montanhas|alto|minas|agulhas|porta|forja|asteran|encosta)$/;
    return Array.from({ length: n || 0 }, (_, i) => { const t = rota[Math.floor(i * rota.length / n)], o = lugarDo(t.p, t.q); return { montanha: alto.test(o.p) || alto.test(o.q), daVila: CC.diasEntre('vila', t.q) }; });
  };

  // terreno em volta de um lugar do mapa (acampamento)
  const DE_BIOMA = { caverna: M, montanha: M, ruina: P, praia: L, mar: L, pantano: PA, deserto: D, campo: P, floresta: F, cemiterio: P, estepe: ES, vulcao: V, neve: N };
  const DE_PONTO = { floresta: F, alto: M, montanhas: M, bandidos: P, trilhagob: F, goblinoides: F, terror: P, pantano: PA };
  CC.terrenoDe = function (id) {
    if (CC.PARADAS[id]) return Object.assign({ p: id, q: id }, CC.PARADAS[id].terreno);
    const p = CC.ponto(id), t = DE_PONTO[id] || DE_BIOMA[p && p.bioma] || P;
    return { t, l: p && p.bioma === 'ruina' ? 'ruina' : 'ermos', p: id, q: id };
  };
  const regiao = x => x.t === 'neve' || FRIO.test(x.p + '-' + x.q) && x.t !== 'estepe' ? 'frio' : x.t === 'deserto' || x.t === 'vulcao' || CALOR.test(x.q) ? 'calor' : '';

  /* ================= encontros de viagem ================= */
  // Criaturas do terreno e do local, com XP compatível com o grupo. Retorna null ou {def, n, terreno}.
  const sorteioB = CC.sortearEncontro;
  CC.sortearEncontro = function (lugar) {
    if (!lugar) return sorteioB.apply(this, arguments);
    const T = CC.TERRENOS[lugar.t]; if (!T) return null;
    const g = grupo(), teto = g.reduce((s, e) => s + e.nivel, 0) * 160 + 120;
    const ids = (T.bichos + ' ' + (CC.LOCAIS[lugar.l] || '')).split(' ').filter(Boolean);
    const cands = ids.map(id => CC.mon(id)).filter(m => m && m.xp > 0 && m.xp <= teto && !CC.soNaAgua(m.id));
    if (!cands.length) return null;
    const def = um(cands);
    const faixa = /^(\d+)(?:–(\d+))?\./.exec(def.encontro || ''), max = faixa ? +(faixa[2] || faixa[1]) : 4;
    const n = Math.max(1, Math.min(max, 6, Math.floor(teto / def.xp)));
    return { def, n, terreno: lugar };
  };

  /* Uma rolagem de 1d6 por dia. Num 1 há um encontro; nos ermos, um terço dos encontros é uma situação, sem combate de início. */
  CC.rolarDia = function (lugar) {
    if (lugar.t === 'mar' || E.semRastro > 0 || d(6) !== 1) return null;
    if (E.oculto > 0 && d(6) <= 3) return null;
    if (d(3) === 1 && CC.sortearEvento) { const ev = CC.sortearEvento('ermos', lugar); if (ev) return { evento: ev.id, terreno: lugar }; }
    const enc = CC.sortearEncontro(lugar);
    return enc ? { enc, terreno: lugar } : null;
  };

  /* ---------- a viagem, um dia por vez ---------- */
  // viajar() para no dia do encontro. seguirViagem() continua de onde parou. O grupo termina cada dia num ponto da trilha.
  // Numa aventura ainda não encontrada, a viagem acaba: `descoberta` traz o id do lugar.
  let curso = null;
  CC.viagemEmCurso = () => curso;
  CC.viajar = function (destino, modo, quem) {
    const imp = CC.impedeViajar(destino, modo); if (imp) return { ok: false, txt: imp };
    CC.desistir();   // sair do lugar é desistir da aventura em andamento
    CC.destinoRetorno();   // anota o templo do lugar de onde o grupo sai
    if (!CC.PARADAS[CC.local] && !CC.CIDADES[CC.local]) CC.descobertas[CC.local] = true;
    curso = { destino, modo, quem, i: 0, n: CC.diasAte(destino), dias: CC.diasDaViagem(destino), terrenos: CC.terrenosDaViagem(destino), nos: [CC.local].concat(CC.rota(destino).map(t => t.q)), no: 0 };
    return CC.seguirViagem();
  };
  CC.seguirViagem = function () {
    const c = curso; if (!c) return { ok: false, txt: 'Não há viagem em curso.' };
    const rel = [], de = c.no; let achado = null, descoberta = null;
    while (c.i < c.n && !achado) {
      const i = ++c.i, lugar = c.terrenos[i - 1], mar = lugar.t === 'mar';
      if (c.modo === 'terra' && !mar) {
        const bt = CC.batedor(c.quem, c.destino), itens = CC.itensDeViagem(bt.e, c.dias[i - 1]), r = B.rolarPericia(bt.e, 'Sobrevivência'), tot = r + bt.bonus + itens.length, cd = CC.TERRENOS[lugar.t].cd;
        if (itens.length) rel.push('Dia ' + i + ': ' + bt.e.nome + ' soma +' + itens.length + ' (' + itens.join(' e ') + ').');
        if (tot >= cd) rel.push('Dia ' + i + ': em ' + CC.TERRENOS[lugar.t].nome + ', ' + bt.e.nome + ' acha comida e água (Sobrevivência ' + tot + ' contra CD ' + cd + ').');
        else {
          const sem = CC.comerRacoes(), dia = 'Dia ' + i + ': nada se acha em ' + CC.TERRENOS[lugar.t].nome + ' (' + tot + ' contra CD ' + cd + ')';
          if (!sem.length) rel.push(dia + ' e o grupo come das rações.');
          else { const p = d(4), nomes = CC.ferirGrupo(p, sem); rel.push(dia + ' e as rações não bastam. Sem comida, ' + juntar(nomes) + (nomes.length > 1 ? ' perdem ' : ' perde ') + p + ' PV.'); }
        }
      } else { CC.comerRacoes(); rel.push('Dia ' + i + ': o grupo come as rações que levou.'); }
      rel.push(...CC.pagarSalarios(1));
      CC.dia++;
      if (!mar) achado = CC.rolarDia(lugar);
      // o grupo avança pela trilha e para se achar uma aventura
      const alvo = ateODia(i, c.n, c.nos.length - 1);
      while (c.no < alvo) { const id = c.nos[++c.no]; CC.veioDe = c.nos[c.no - 1]; const nova = !CC.descoberta(id) && !CC.concluida(id); CC.local = id; if (nova) { CC.descobertas[id] = true; descoberta = id; c.n = i; break; } }
      CC.passarDia();
    }
    secar();
    const res = { ok: true, txt: rel.join(' '), dias: c.n, dia: c.i, encontro: achado && achado.enc, evento: achado && achado.evento, terreno: achado && achado.terreno, chegou: false, descoberta, caminho: c.nos.slice(de, c.no + 1) };
    if (c.i >= c.n) {
      res.chegou = true;
      if (!achado) curso = null;
    }
    return res;
  };
  CC.fimDaViagem = () => { curso = null; };

  /* ---------- Palavra de Retorno ---------- */
  // A última cidade visitada que tem templo. O jogo começa em Allfrendfell, que tem um.
  let ultimoTemplo = 'vila';
  CC.destinoRetorno = () => { if (CC.temTemplo(CC.local)) ultimoTemplo = CC.local; return ultimoTemplo; };
  // Leva o grupo até lá: não passa dia, não gasta rações e encerra a viagem em curso.
  CC.retornar = function () { CC.desistir(); const id = CC.destinoRetorno(); CC.local = id; CC.veioDe = null; CC.fimDaViagem(); return id; };
  CC.EF_CIDADE.palavra_de_retorno = () => { const a = CC.emAventura ? ' A aventura ficou para trás e recomeça da primeira batalha, sem XP nem tesouro.' : ''; return 'O grupo desaparece e reaparece em ' + CC.CIDADES[CC.retornar()].nome + '.' + a; };
  const extraR = CC.estadoExtra, restR = CC.restaurarExtra;
  CC.estadoExtra = () => Object.assign(extraR ? extraR() : {}, { ultimoTemplo: CC.destinoRetorno(), descobertas: CC.descobertas });
  CC.restaurarExtra = x => { if (restR) restR(x); ultimoTemplo = CC.temTemplo(x.ultimoTemplo) ? x.ultimoTemplo : 'vila';
    CC.descobertas = Object.assign({}, x.descobertas);
    // jogo salvo antes das paradas: o grupo veio de um lugar que hoje fica a mais de um dia
    if (CC.veioDe && !trechoDe(CC.veioDe, CC.local)) {
      const v = CC.veioDe, t = CC.TRILHAS.find(([a, b]) => a === v && b === CC.local || b === v && a === CC.local);
      if (!CC.PARADAS[v] && !CC.CIDADES[v]) CC.descobertas[v] = true;
      CC.veioDe = t ? t[0] + '~' + t[1] + '~' + (t[1] === CC.local ? t[2] - 1 : 1) : null;
    }
  };
  const juntar = l => l.length > 2 ? l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1] : l.join(' e ');
  const secar = () => { for (const e of CC.ELENCO) e.encharcado = false; };

  /* ---------- mapa do encontro, conforme o terreno ---------- */
  const hex = (c, r) => ({ q: c - Math.floor(r / 2), r });
  const sorteio = s => () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const BIOMA = { planicie: 'campo', floresta: 'floresta', montanha: 'montanha', pantano: 'pantano', litoral: 'praia', deserto: 'deserto', estepe: 'estepe', neve: 'neve', vulcao: 'vulcao' };
  const HEROIS = [[2, 5], [1, 6], [1, 4], [2, 7], [1, 8], [2, 3], [1, 2]];
  // grupoTxt: 'goblin*4 ^worg:Nome'. opts: {terreno, noite, msg, planta: linhas de obstáculos}
  CC.montarEncontro = function (grupoTxt, opts) {
    const o = opts || {}, T = o.planta ? null : CC.TERRENOS[o.terreno] || CC.TERRENOS.planicie, W = 18, H = 13;
    const rnd = sorteio(o.semente || Math.floor(Math.random() * 1e9)), tipos = {};
    const por = (c, r, t) => { const p = hex(c, r); if (c >= 0 && c < W && r >= 0 && r < H) tipos[K(p.q, p.r)] = t; };
    if (o.planta) for (const [c, r, t] of o.planta) por(c, r, t || 'pedra');
    else for (const [t, frac] of [['pedra', T.pedra], ['lama', T.lama], ['agua', T.agua]]) {
      for (let n = Math.round(frac * 70); n > 0;) { let c = 4 + Math.floor(rnd() * 10), r = 1 + Math.floor(rnd() * 11); for (let j = 1 + Math.floor(rnd() * 3); j > 0; j--, n--) { por(c, r, t); if (rnd() < .5) c++; else r++; } }
    }
    if (o.nascente) for (const [c, r] of [[9, 5], [10, 5], [9, 6], [10, 6], [11, 6], [9, 7], [10, 7], [10, 8], [11, 9]]) por(c, r, 'agua');
    for (const [c, r] of HEROIS) { const p = hex(c, r); delete tipos[K(p.q, p.r)]; }
    const mapa = CC.criarMapa(W, H, tipos); mapa.luz = o.noite ? 'escuro' : 'plena';
    const b = new CC.Batalha(mapa, []);
    CC.grupoDemo().forEach((u, i) => { u.pos = hex(HEROIS[i % 7][0], HEROIS[i % 7][1]); u.mov = 0; u.acao = false; u.furtivoUsado = false; u.cadeiaUsada = false; b.unidades.push(u); });
    CC.juntarInimigos(b, grupoTxt, [10, 15]);
    if (!o.planta) CC.ampliarMapa(b, Math.floor(rnd() * 1e9), BIOMA[o.terreno]);
    CC.abrirCaminho(b);
    b.mapa.bioma = o.planta ? 'ruina' : BIOMA[o.terreno] || 'campo';
    if (o.msg) b.msg(o.msg, 'info');
    return b;
  };
  // Acrescenta criaturas a uma batalha já montada, em lugares livres longe dos aventureiros.
  CC.juntarInimigos = function (b, grupoTxt, faixaCol, longe) {
    const novos = [], livre = (m, p) => b.cels(m, p).every(x => { const t = b.tipoCel(x.q, x.r); return t && t !== 'pedra' && (t !== 'mar' || CC.soNaAgua(m.monstroId)) && !b.quemOcupa(x.q, x.r); }) && CC.lugarServe(b, m, p);
    const herois = () => b.unidades.filter(u => u.pj && u.pos);
    for (const g of CC.lerGrupo(grupoTxt)) {
      const def = CC.mon(g.id); if (!def) throw new Error('criatura inexistente: ' + g.id);
      const iguais = b.unidades.filter(u => !u.pj && (u.monstroId === g.id)).length;
      const m = CC.criarMonstro(def, 'r' + b.unidades.length, hex(0, 0));
      m.nome = g.nome || (iguais ? def.nome + ' ' + (iguais + 1) : def.nome);
      // lugares: os inimigos já postos dão o lado do mapa; reforços chegam junto deles
      const aliados = b.unidades.filter(u => !u.pj && u.pos), cels = [...b.mapa.cel.values()];
      const nota = c => {
        const p = { q: c.q, r: c.r }, dh = Math.min(99, ...herois().map(h => CC.hd(h.pos, p)));
        const col = c.q + Math.floor(c.r / 2);
        const alvo = aliados.length ? Math.min(...aliados.map(a => CC.hd(a.pos, p))) : faixaCol ? Math.abs(col - (faixaCol[0] + faixaCol[1]) / 2) : 0;
        return (dh < (longe || 6) ? 100 : 0) + alvo + Math.random() * 3;
      };
      const posto = cels.map(c => ({ c, v: nota(c) })).sort((x, y) => x.v - y.v).find(x => livre(m, { q: x.c.q, r: x.c.r }));
      if (!posto) { if (CC.soNaAgua(g.id)) throw new Error(def.nome + ' só vive na água, e esta batalha não tem água que lhe baste'); continue; }
      m.pos = { q: posto.c.q, r: posto.c.r }; m.mov = 0; m.acao = false; m.furtivoUsado = false; m.cadeiaUsada = false;
      b.unidades.push(m); b.tamGrupo[m.grupo] = (b.tamGrupo[m.grupo] || 0) + 1; novos.push(m);
    }
    return novos;
  };
  CC.batalhaEncontroB = CC.batalhaEncontro;
  CC.batalhaEncontro = function (enc, noite) {
    if (!enc.terreno) return CC.batalhaEncontroB.apply(this, arguments);
    const l = enc.terreno, T = CC.TERRENOS[l.t];
    return CC.montarEncontro(enc.def.id + (enc.n > 1 ? '*' + enc.n : ''), { terreno: l.t, noite, msg: (noite ? 'O acampamento é atacado durante a noite: ' : 'Encontro ' + NOMES_LOCAL[l.l] + ', em ' + T.nome + ': ') + enc.n + ' × ' + enc.def.nome + '.' });
  };

  /* ---------- descanso longo nos ermos ---------- */
  CC.acampar = function (opts) {
    const imp = CC.impedeAcampar(); if (imp) return { ok: false, txt: imp };
    CC.desistir();   // o descanso longo também
    const sino = E.sino;   // Sino de Vigília: nada acontece durante a noite
    if (!(opts && opts.semRolagem) && !sino) {
      const a = CC.rolarDia(CC.terrenoDe(CC.local));
      if (a) {
        if (a.evento) return { ok: true, evento: a.evento, terreno: a.terreno, txt: '' };   // a situação se resolve antes do descanso
        return { ok: true, interrompido: true, encontro: a.enc, txt: 'O descanso é interrompido por um combate e não dá benefício. As rações não são gastas; o grupo pode recomeçar o descanso depois.' };
      }
    }
    delete E.sino;
    const quem = CC.quemAcampa(); CC.comerRacoes(); const rel = [];
    for (const e of grupo()) {
      if (!quem.includes(e)) { rel.push(e.nome + ': sem abrigo, passa a noite em claro e não descansa.'); continue; }
      const u = CC.criarDoElenco(e.id, 0), l = [];
      if (e.doente) l.push('Doente: o descanso não devolve PV', ...CC.diaDoente(e)); else { const g = Math.min(u.pvMax - u.pv, u.nivel); e.pvAtual = u.pv + g; l.push('recupera ' + g + ' PV'); }
      e.usos = null; e.bloqueadas = []; e.precePronta = true; delete e.tempera; delete e.vidaExtra; l.push('magias e usos diários renovados');
      rel.push(e.nome + ': ' + l.join(', ') + '.');
    }
    delete E.lar; secar();
    CC.contarMortos().forEach(x => rel.push(x.nome + ' ' + x.txt));
    rel.push(...CC.pagarSalarios(1)); CC.dia++; CC.passarDia();
    CC.salvar();
    return { ok: true, txt: (sino ? 'O sino vigia, e a noite passa sem encontros. ' : '') + rel.join(' ') };
  };

  /* ================= onde a batalha acontece ================= */
  // Batalhas sob teto. As demais são a céu aberto e recebem clima.
  const COBERTAS = 'al5 mo1 nt4 nt5 minas1 minas2 minas3 minas4 minas5 cinzas3 forte3 ilha3 tumulos3 tumulos4 tumulos5 tumulos6 tumulos7 porta1 porta2 porta3 forja2 forja3 covil6 covil7 moinho2 moinho3 moinho4 moinho5 sino2 sino3 asteran2 asteran3 asteran4 asteran5 encosta2 encosta3 encosta4 torre2 torre4 ithren4 oficina3 oficina4'.split(' ');
  CC.aCeuAberto = id => !COBERTAS.includes(id);

  /* ================= clima ================= */
  CC.CLIMAS = {
    bom: { nome: 'Tempo bom', icone: '☀', txt: '' },
    chuva: { nome: 'Chuva forte', icone: '🌧', txt: 'Todos ficam Encharcados (vulneráveis a Frio e Elétrico; não pegam fogo). Ataques com arco e besta têm Desvantagem.' },
    vento: { nome: 'Vento forte', icone: '💨', txt: 'Armas de disparo e de arremesso só alcançam a distância padrão.' },
    nevoa: { nome: 'Névoa', icone: '🌫', txt: 'A visão alcança 9 m (6 hexágonos). Atacar além disso é com Desvantagem.' },
    tempestade: { nome: 'Tempestade', icone: '⛈', txt: 'Chuva e vento juntos: todos Encharcados; arco e besta com Desvantagem; armas de disparo e de arremesso só alcançam a distância padrão.' },
    frio: { nome: 'Frio extremo', icone: '❄', txt: 'Cada aventureiro testa Fortitude antes da batalha (+10 com manto pesado de lã). Falhando, começa Fatigado.' },
    calor: { nome: 'Calor extremo', icone: '🔥', txt: 'Cada aventureiro testa Fortitude antes da batalha (−10 com armadura pesada). Falhando, começa Fatigado.' }
  };
  // reg: 'frio', 'calor' ou ''. O tempo bom predomina.
  CC.sortearClima = function (reg, terreno) {
    const r = d(20); let c = r <= 12 ? 'bom' : r <= 14 ? 'chuva' : r === 15 ? 'nevoa' : r === 16 ? 'vento' : r === 17 ? 'tempestade' : reg || 'bom';
    const seco = terreno === 'deserto' || terreno === 'vulcao' || terreno === 'neve';
    if (seco && c === 'chuva') c = 'bom';
    if (seco && c === 'tempestade') c = 'vento';
    if (seco && c === 'nevoa' && terreno !== 'neve') c = 'bom';
    return c;
  };
  CC.climaDaBatalha = function (ponto, bat) {
    if (!bat || !CC.aCeuAberto(bat.id) || (bat.cena && bat.cena.bioma === 'mar' && bat.id === 'mar4')) return bat && bat.id === 'mar4' ? 'tempestade' : 'bom';
    const x = CC.terrenoDe(ponto.id);
    const reg = ['covil', 'tambor', 'estepe', 'porta'].includes(ponto.id) && x.t !== 'estepe' ? 'frio' : ['alto', 'forja', 'dunas'].includes(ponto.id) ? 'calor' : regiao(x);
    return CC.sortearClima(reg, x.t);
  };
  const baseArm = a => (CC.ARMADURAS[a] || {}).base || a || '';   // uma armadura encantada conta como a comum
  const PESADAS = /cota|brunea|placas|peitoral|talas|brigantina|completa/;
  // aplicado quando a batalha começa, com os ajudantes já no mapa
  const rodadaB = B.novaRodada;   // a primeira rodada é o começo da batalha, na tela e fora dela
  B.novaRodada = function () {
    const c = this.clima;
    if (c && c !== 'bom' && !this.climaPosto) {
      this.climaPosto = true;
      this.msg(CC.CLIMAS[c].nome + '. ' + CC.CLIMAS[c].txt, 'info');
      for (const u of this.unidades) {
        const manto = u.elenco && usa(u.elenco, 'manto_vaelorn');
        if ((c === 'chuva' || c === 'tempestade') && !manto) { u.cond.encharcado = true; delete u.cond.emChamas; }
        if ((c === 'frio' || c === 'calor') && u.pj && !manto && u.elenco && u.elenco.tempera) { this.msg('  ' + u.nome + ' está sob Têmpera e passa automaticamente.', 'info'); continue; }
        if ((c === 'frio' || c === 'calor') && u.pj && !manto) {
          const arm = u.equip && u.equip.arm, pesada = c === 'calor' && PESADAS.test(baseArm(arm)), la = c === 'frio' && u.elenco && CC.temObjeto(u.elenco, 'manto_la');
          const vardem = c === 'frio' && arm === 'm~vardem', t = this.salvar(u, 'fort', (la ? 10 : 0) + (vardem ? 10 : 0) + (pesada ? -10 : 0));
          if (!t.ok) u.cond.fatigado = true;
          this.msg('  ' + u.nome + (t.ok ? ' resiste ao ' : ' não resiste ao ') + (c === 'frio' ? 'frio' : 'calor') + (t.ok ? '.' : ' e começa Fatigado.') + ' [Fort ' + t.r + (t.ok ? ' ≤ ' : ' > ') + t.v + ']', t.ok ? 'info' : 'erro');
        }
      }
    }
    return rodadaB.apply(this, arguments);
  };
  const vantB = B.vantagens;
  B.vantagens = function (u, alvo, atq) {
    const r = vantB.apply(this, arguments), c = this.clima;
    if (!c || !atq) return r;
    if (atq.modo !== 'corpo') {
      const nome = (atq.nome || '') + ' ' + (atq.arma || '') + ' ' + (atq.id || '');
      if ((c === 'chuva' || c === 'tempestade') && /arco|besta/i.test(nome)) r.dis.push('chuva');
    }
    if (c === 'nevoa' && this.dist(u, alvo) > 6) r.dis.push('névoa');
    return r;
  };
  // Vento: sem a faixa com Desvantagem além do alcance normal.
  const podeB = B.podeAtacar;
  B.podeAtacar = function (u, alvo, atq) {
    if ((this.clima === 'vento' || this.clima === 'tempestade') && atq && atq.modo !== 'corpo' && this.dist(u, alvo) > atq.alcHex) return 'vento forte: só dentro do alcance normal';
    return podeB.apply(this, arguments);
  };
  // Fatigado (Livro do Jogador): −10 na Fortitude e Desvantagem nos testes de perícia de Força e de Destreza.
  const salvarB = B.salvar;
  B.salvar = function (alvo, tipo, mod, medo) { return salvarB.call(this, alvo, tipo, (mod || 0) - (tipo === 'fort' && alvo.cond && alvo.cond.fatigado ? 10 : 0), medo); };
  const furtB = B.furtividade;
  if (furtB) B.furtividade = function (u) { const f = furtB.apply(this, arguments); if (u.cond && u.cond.fatigado) f.desv = true; return f; };

  /* ================= portas ================= */
  // Só em batalhas dentro de construções. mais: reforço se o arrombamento der certo; muitos: se falhar. O reforço é coerente com quem está lá.
  const porta = (tipo, txt, mais, muitos) => ({ tipo, txt, mais, muitos });
  CC.PORTAS = {
    ba2: porta('porta', 'A porta do posto foi reforçada com tábuas e está trancada por dentro.', 'salteador', 'salteador*3'),
    mo1: porta('grade', 'Uma grade de ferro fecha a boca da velha mina. O cadeado é novo.', 'kobold*2', 'kobold*4'),
    nt3: porta('porta', 'As portas da capela estão trancadas. Atrás delas, vozes repetem a mesma frase.', 'cultista', 'cultista*2 zumbi'),
    nt4: porta('laje', 'Uma grade enferrujada fecha a descida para a cripta.', 'esqueleto*2', 'esqueleto*3 zumbi'),
    nt5: porta('porta', 'A porta do santuário está trancada com duas voltas de chave.', 'cultista', 'cultista*2 esqueleto'),
    gb7: porta('portao', 'A paliçada do acampamento tem um portão fechado por tranca e corrente.', 'goblin*2', 'goblin*2 hobgoblin'),
    minas4: porta('grade', 'Uma grade anã, arrancada de outro lugar e posta aqui, fecha a passagem.', 'quaggoth', 'quaggoth*2'),
    cinzas3: porta('porta', 'O alçapão do porão está trancado e coberto de cinza.', 'esqueleto', 'esqueleto*3'),
    forte2: porta('portao', 'O portão do pátio está fechado, com a fechadura azeitada há pouco.', 'mercenario', 'mercenario*2 salteador'),
    forte3: porta('porta', 'A porta da sala do capitão é de carvalho e está trancada.', 'mercenario', 'mercenario*2'),
    ilha3: porta('porta', 'Duas folhas de pedra fecham o templo. Há um buraco de chave no meio delas.', 'gargula', 'gargula*2'),
    tumulos3: porta('laje', 'Uma porta de pedra fecha o corredor. A fechadura é um furo cercado de runas gastas.', 'esqueleto*2', 'esqueleto*2 wight'),
    tumulos5: porta('porta', 'A antecâmara está fechada por uma porta de bronze esverdeado.', 'zumbi', 'zumbi*2'),
    tumulos7: porta('porta', 'O selo da câmara real é uma porta sem puxador, com uma fechadura de três pinos.', 'esqueleto*2', 'wight esqueleto*2'),
    torres2: porta('portao', 'A base da torre de madeira tem um portão trancado.', 'goblin*2', 'goblin*3'),
    torres5: porta('porta', 'O chefe se fecha num barracão com a porta trancada.', 'goblin*2', 'hobgoblin goblin*2'),
    porta2: porta('porta', 'O vestíbulo se fecha com uma porta de bronze menor que a principal.', 'armadura_animada', 'armadura_animada*2'),
    porta3: porta('porta', 'A sala do guardião está trancada por um mecanismo de engrenagens.', 'armadura_animada', 'armadura_animada*2'),
    forja2: porta('portao', 'Um portão de ferro negro fecha a oficina dos foles. A tranca está quente.', 'cao_infernal', 'cao_infernal*2'),
    covil3: porta('portao', 'O portão da paliçada está fechado por uma trave e um cadeado do tamanho de uma cabeça.', 'worg*2', 'worg*2 ogro'),
    covil4: porta('grade', 'Os currais ficam atrás de uma cerca alta com um portão trancado.', 'escravagista', 'escravagista*3'),
    covil6: porta('porta', 'As portas do salão estão fechadas. Há gelo nas dobradiças.', 'lobo_do_inverno', 'lobo_do_inverno*2'),
    moinho4: porta('grade', 'Uma grade de bronze fecha a sala das caldeiras. A tranca está morna.', 'esqueleto', 'esqueleto*3'),
    sino2: porta('porta', 'A porta da cripta foi arrombada e depois escorada pelo lado de dentro.', 'esqueleto', 'esqueleto*3'),
    torre2: porta('porta', 'A cozinha da torre está trancada, e lá dentro três pessoas riem do mesmo jeito.', 'guarda', 'guarda*3'),
    torre4: porta('porta', 'O quarto do barão está trancado. Uma voz gentil pede que voltem amanhã.', 'guarda*2', 'guarda*3 sargento_guarda'),
    asteran5: porta('laje', 'Uma laje fecha a última galeria. Os sinetes pendurados nela ainda balançam.', 'esqueleto*2', 'esqueleto*2 wight'),
    oficina3: porta('portao', 'O portão da oficina tem uma fechadura feita para dedos muito pequenos.', 'armadura_animada', 'armadura_animada*2')
  };
  CC.CD_PORTA = 14;
  const nomeArrombar = { porta: 'a porta', grade: 'a grade', portao: 'o portão', laje: 'a passagem' };
  CC.nomePorta = p => nomeArrombar[p.tipo] || 'a porta';
  CC.ladinos = () => grupo().filter(e => { const u = CC.criarDoElenco(e.id, 0); return CC.treinada(u, 'Ladinagem') && (CC.temObjeto(e, 'gazuas') || usa(e, 'dedo_seda')); });
  CC.testarPorta = function (quem, pericia) {
    const e = CC.ELENCO.find(x => x.id === quem), u = CC.criarDoElenco(quem, 0);
    let bonus = CC.bonusPericia(u, pericia); const extra = [];
    if (pericia === 'Atletismo' && CC.temObjeto(e, 'pe_cabra')) { bonus += 2; extra.push('pé de cabra +2'); }
    if (pericia === 'Ladinagem' && usa(e, 'dedo_seda')) { bonus += 2; extra.push('Dedo-de-Seda +2'); }
    const desv = !!e.doente && pericia !== 'Persuasão';
    let t = B.rolar3d6(desv) + bonus;
    if (t < CC.CD_PORTA && CC.usarOsvald(e)) { const n = B.rolar3d6(desv) + bonus; extra.push('Dado de Osvald: ' + t + ' → ' + n); t = Math.max(t, n); }
    return { ok: t >= CC.CD_PORTA, total: t, extra };
  };

  /* ================= preparo de uma batalha de aventura ================= */
  // prep: {clima, reforco, abertura}. A mesma preparação vale para "Repetir batalha".
  CC.prepararBatalha = function (bat, prep) {
    return Object.assign({}, bat, { nova: () => {
      const b = bat.nova(); b.clima = prep.clima || 'bom';
      if (prep.abertura) b.msg(prep.abertura, 'info');
      if (prep.reforco) { const n = CC.juntarInimigos(b, prep.reforco, null, 6); if (n.length) b.msg('O barulho atrai reforço: ' + n.map(u => u.nome).join(', ') + '.', 'erro'); }
      return b;
    } });
  };
})(typeof window !== 'undefined' ? window : globalThis);
