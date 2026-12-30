/* Caos & Conquistas Tático — motor de batalha em hexágonos (sem interface). */
(function (root) {
  'use strict';
  const CC = root.CC;
  const d = CC.d;
  const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  const K = (q, r) => q + ',' + r;
  const hd = (a, b) => { const dq = a.q - b.q, dr = a.r - b.r; return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2; };
  CC.hd = hd; CC.DIRS = DIRS; CC.K = K;
  const ARMA_RX = CC.ARMA_RX = /espada|lança|machado|maça|clava|arco|besta|adaga|azagaia|funda|martelo|porrete|cimitarra|tridente|bastão|cajado|punhal|foice|alabarda|pique|gládio|lâmina/i;   // nomes de ataque que são armas empunhadas

  const FORMAS = {
    'Minúsculo': [[0, 0]], 'Pequeno': [[0, 0]], 'Médio': [[0, 0]],
    'Grande': [[0, 0], [1, 0], [0, 1]],
    'Enorme': [[0, 0], ...DIRS],
    'Colossal': (() => { const o = []; for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) if (hd({ q: 0, r: 0 }, { q, r }) <= 2) o.push([q, r]); return o; })()
  };

  /* ---------- mapa ---------- */
  CC.criarMapa = function (largura, altura, tipos) {
    const cel = new Map();
    for (let r = 0; r < altura; r++) for (let c = 0; c < largura; c++) { const q = c - Math.floor(r / 2); cel.set(K(q, r), { q, r, t: 'chao' }); }
    for (const [k, t] of Object.entries(tipos || {})) if (cel.has(k)) cel.get(k).t = t;
    return { largura, altura, cel };
  };

  /* ---------- monstros ---------- */
  CC.VENENOS = { 'peçonha forte': { nome: 'Peçonha forte', fort: -10, dano: '2d4' }, 'veneno de mesa': { nome: 'Veneno de mesa', fort: -10, dano: '3d4' }, 'mortal': { nome: 'Veneno mortal', fort: -20, dano: '5d4' } };
  CC.DOENCAS = {   // Livro do Mestre, tabela de Doenças
    'febre do pântano': { nome: 'Febre do pântano', fort: 0, dur: '1d6', efeito: 'Fatigado enquanto durar.', cond: 'fatigado' },
    'ferida podre': { nome: 'Ferida podre', fort: 0, dur: '1d4', efeito: 'Perde 1 PV por dia.' },
    'tosse cinzenta': { nome: 'Tosse cinzenta', fort: -10, dur: '2d6', efeito: 'Contagia quem convive com o doente.' },
    'mofo das tumbas': { nome: 'Mofo das tumbas', fort: -10, dur: '2d6', efeito: 'Lento enquanto durar.', cond: 'lento' },
    'febre vermelha': { nome: 'Febre vermelha', fort: -20, dur: '1d6', efeito: 'Perde 1 ponto de Constituição por dia.' }
  };
  CC.lerHabilidades = function (txt) {
    const h = {}, t = txt.toLowerCase();
    const mv = t.match(/veneno \(([^;)]+)(?:;\s*([^)]+))?/); if (mv && CC.VENENOS[mv[1].trim()]) h.veneno = Object.assign({}, CC.VENENOS[mv[1].trim()], mv[2] ? { ataque: mv[2].trim() } : {});   // o segundo termo diz qual ataque envenena
    if (/\bteia\b/.test(t)) h.teia = true;
    if (/olhar petrificante/.test(t)) h.olhar = true;
    if (/emboscador/.test(t)) h.emboscador = true;
    if (/resistência à magia/.test(t)) h.resMagia = true;
    if (/\bvoo\b/.test(t)) h.voo = true;
    if (/mudança de forma/.test(t)) h.mudaForma = true;
    if (/enfeitiçar/.test(t)) h.enfeiticar = true;
    const mdo = t.match(/doença \(([^;)]+)(?:;\s*([^)]+))?/); if (mdo && CC.DOENCAS[mdo[1].trim()]) h.doenca = Object.assign({}, CC.DOENCAS[mdo[1].trim()], mdo[2] ? { ataque: mdo[2].trim() } : {});
    if (/licantropia/.test(t)) h.licantropia = true;
    if (/aura de medo/.test(t)) h.medo = true;   // início da vez da criatura: quem estiver a até 6 m testa Vontade ou fica Assustado
    const mi = t.match(/impor condição \((\w+); ([^)]+)\)/); if (mi) h.impor = { cond: mi[1], ataque: mi[2].trim() };
    if (/conjura magia divina/.test(t)) h.conjura = { tipo: 'divina', dados: 4, magias: 4 };
    const mgas = t.match(/sopro de gás \(([^)]+)\)/); if (mgas) h.soproGas = { efeito: mgas[1].trim() };   // cone de gás, Fortitude, sem dano; divide a recarga com o Sopro
    const msopro = t.match(/sopro \(([^)]+)\)/); if (msopro) h.sopro = { tipo: msopro[1].trim().charAt(0).toUpperCase() + msopro[1].trim().slice(1) };   // cone de 6 m (18 m se Enorme ou maior), metade dos DV no dado dos PV, Reflexos para metade, a cada 1d4 rodadas
    if (/\bsalto\b/.test(t)) h.salto = true;
    if (/\blíngua\b/.test(t)) h.lingua = true;
    const mseg = t.match(/constrição \(([^)]+)\)/); if (mseg) h.segura = { ataque: mseg[1].toLowerCase(), nat20: false };
    if (/\btenaz\b/.test(t)) h.segura = { ataque: 'mordida', nat20: true };
    if (/drenagem(?! de atributo)/.test(t)) h.drenaPV = true;   // o dano do ataque cura a criatura em PV iguais
    const mi2 = t.match(/magia inata \((\d+) magias?; (\d+) por dia\)/); if (mi2) h.inata = { n: +mi2[1], usos: +mi2[2] };
    if (/lento para agir/.test(t)) h.lentoAgir = true;   // age depois de todas as outras criaturas da rodada
    const mc = t.match(/convocação \((\d+) por dia\)/); if (mc) h.convocacao = { usos: +mc[1] };
    const md = t.match(/drenagem de atributo \(([^,]+), (\d+), ([^,;)]+)(?:, [^;)]+)?; ([^)]+)\)/);
    if (md) h.drenagem = { attr: { 'constituição': 'con', 'força': 'for', 'destreza': 'des', 'sabedoria': 'sab', 'inteligência': 'int', 'carisma': 'car' }[md[1]], nome: md[1], n: +md[2], res: { fortitude: 'fort', vontade: 'von', reflexos: 'ref' }[md[3].trim()], ataque: md[4] };
    return h;
  };
  /* Criaturas que só vivem na água. Nunca entram numa batalha em terra firme: não saem nos sorteios de encontro, não invadem domínios
     e só podem ser postas em hexágonos de água. As que também andam em terra (crocodilo, tartaruga gigante, sahuagin, merrow, selkie…) ficam fora desta lista. */
  CC.SO_NA_AGUA = ['tubarao', 'baleia', 'polvo_gigante', 'lula_gigante', 'cardume_de_piranhas', 'elasmos_sauro', 'serpente_marinha_gigante', 'kraken', 'hipocampo', 'ixitxachitl', 'merman', 'tritao'];
  CC.soNaAgua = id => CC.SO_NA_AGUA.includes(id);
  CC.lugarServe = (b, m, p) => !CC.soNaAgua(m.monstroId) || b.cels(m, p).every(x => /^(agua|mar)$/.test(b.tipoCel(x.q, x.r) || ''));
  const NADA = ['crocodilo', 'sanguessuga_gigante', 'homem_lagarto', 'salamandra_gigante', 'serpente_marinha_gigante', 'tartaruga_gigante', 'sahuagin', 'merrow', 'tubarao', 'bruxa_do_mar', 'kelpie', 'scrag', 'merman', 'tritao', 'selkie', 'caranguejo_gigante', 'homem_caranguejo', 'polvo_gigante', 'lula_gigante', 'piranhas', 'hipocampo', 'naga_d_agua', 'nixie', 'baleia'];   // Natação na ficha: ignoram o terreno difícil da água
  CC.criarMonstro = function (def, id, pos) {
    const semDano = (def.ataques || []).find(a => /sem dano/i.test(a.dano || ''));
    const atq = (def.ataques || []).filter(a => a.bonus !== undefined && !/sem dano/i.test(a.dano || '')).map(a => ({
      nome: a.nome, n: a.n || 1, bonus: a.bonus, dano: CC.lerDano(a.dano), alcM: a.alc_m || 1.5
    }));
    const m = {
      id, nome: def.nome, lado: 'i', pj: false, monstroId: def.id, tipoTxt: def.tipo, grupo: def.id,
      pvMax: def.pv, pv: def.pv, caBase: def.ca, res: { fort: def.res.for || 45, ref: def.res.ref || 45, von: def.res.von || 45 },
      moral: def.moral, tamanho: def.tamanho, deslM: def.desl_m, xp: def.xp || 0, ataques: atq, habilidades: def.habilidades || '',
      cond: {}, vivo: true, inconsciente: false, fugiu: false, pos: pos || null, imunidades: def.imunidades || '', dvFicha: def.dv, dadoPV: def.dado,
      visaoEscuro: /vis[ãa]o no escuro/i.test(def.habilidades || ''),
      hab: CC.lerHabilidades(def.habilidades || '')
    };
    if (semDano) m.hab.beijo = semDano.bonus;
    const VOO = { sucubo: 15, wyvern: 18 };   // criaturas cuja ficha traz um deslocamento de voo próprio
    if (def.id === 'wyvern') m.hab.todos = true;   // morde e ferroa na mesma ação
    if (VOO[def.id] || def.voo_m) { m.hab.voo = true; m.deslVoo = def.voo_m || VOO[def.id]; }
    else if (m.hab.voo) m.deslVoo = m.deslVoo || m.deslM;
    if (m.hab.voo) m.alto = false;
    if (NADA.indexOf(def.id) >= 0 || CC.soNaAgua(def.id)) m.hab.nada = true;
    if (['aranha_gigante', 'aranha_colossal', 'aranha_de_fase', 'pescador_das_cavernas'].indexOf(def.id) >= 0) m.hab.escala = true;   // Deslocamento de escalada na ficha
    if (m.hab.inata) { m.magias = (def.magias || []).slice(); m.usosInatos = {}; m.magias.forEach(x => { m.usosInatos[x] = m.hab.inata.usos; }); }
    if (m.hab.conjura) { m.dados = m.hab.conjura.dados; m.bloqueadas = new Set(); m.magias = (def.magias || []).slice(); m.usos = {}; }
    if (m.hab.convocacao) { m.usosConv = m.hab.convocacao.usos; m.convocaId = def.id === 'homem_rato' ? 'rato_gigante' : null; }
    if (def.id === 'homem_rato') {   // Mudança de forma: humana, híbrida ou rato; a Mordida só existe nas formas animais, a arma, nas três
      m.aspecto = 'hibrida';
      m.ataques.forEach(a => { if (a.nome === 'Mordida') a.so = 'animal'; });
      m.ataques.push({ nome: 'Adaga', n: 1, bonus: 3, dano: CC.lerDano('1d4 Perfurante'), alcM: 1.5 });
    }
    if (def.id === 'sucubo') { m.hab.sucubo = true; m.aparencia = 'humana'; m.nome = def.nome; }
    return m;
  };

  /* ---------- batalha ---------- */
  CC.Batalha = function (mapa, unidades) {
    const b = this;
    b.mapa = mapa; b.unidades = unidades; b.log = []; b.eventos = []; b.rodada = 0; b.fase = null; b.fim = null;
    b.baixas = {}; b.tamGrupo = {}; b.testouMoral = {};
    for (const u of unidades) if (!u.pj) b.tamGrupo[u.grupo] = (b.tamGrupo[u.grupo] || 0) + 1;
    unidades.forEach(u => { u.mov = 0; u.acao = false; u.furtivoUsado = false; u.cadeiaUsada = false; });
  };
  const B = CC.Batalha.prototype;

  B.msg = function (txt, cls) { this.log.push({ txt, cls: cls || '' }); this.eventos.push({ tipo: 'log', txt, cls }); };
  B.ev = function (e) {
    if (e.tipo === 'mover' && e.caminho) { const u = this.u(e.id); if (u) for (const p of e.caminho) this.molhar(u, p); }
    this.eventos.push(e);
  };
  /* Encharcado (Livro do Jogador): imersão em água, chuva forte (this.chuva) ou jarro d'água. Quem voa ou anda sobre as águas não toca a água. */
  B.molhar = function (u, pos) {
    if (!u || !u.vivo || u.fugiu || !pos) return;
    const chuva = !!this.chuva;
    if (!chuva && (u.alto || (u.cond && (u.cond.sobreAguas || u.cond.tapete)) || !this.cels(u, pos).some(c => /^(agua|mar)$/.test(this.tipoCel(c.q, c.r))))) return;
    const ardia = !!u.cond.emChamas; delete u.cond.emChamas;
    if (u.cond.encharcado) { if (ardia) this.msg(u.nome + ' apaga o fogo na água.', 'info'); return; }
    u.cond.encharcado = true;
    this.msg(u.nome + (chuva ? ' está sob a chuva' : ' entra na água') + ' e fica Encharcado' + (ardia ? '; o fogo se apaga' : '') + '.', 'info');
  };
  // Efeitos visuais: proj (projétil), raio, burst (explosão), aura, onda e coluna (área); cor em hexadecimal
  B.fx = function (fx, de, para, cor, extra) { this.ev(Object.assign({ tipo: 'fx', fx, de: de && de.id !== undefined ? de.id : de, para: para && para.id !== undefined ? para.id : para, cor }, extra || {})); };
  // Texto flutuante sobre a unidade (habilidades que o jogador precisa notar)
  B.flutuar = function (u, txt, cor) { this.ev({ tipo: 'texto', id: u.id, txt, cor: cor || '#ffd86b' }); };
  B.u = function (id) { return this.unidades.find(x => x.id === id); };
  B.ativo = u => u.vivo && !u.fugiu && !u.inconsciente && !(u.cond && u.cond.petrificado) && u.pos;
  B.naMesa = u => u.vivo && !u.fugiu && u.pos;
  B.aliados = function (u) { return this.unidades.filter(x => x.lado === u.lado && this.naMesa(x)); };
  B.inimigos = function (u) { return this.unidades.filter(x => x.lado !== u.lado && this.naMesa(x) && !x.cond.oculto); };

  B.cels = function (u, pos) {
    pos = pos || u.pos;
    return FORMAS[u.tamanho || 'Médio'].map(([q, r]) => ({ q: pos.q + q, r: pos.r + r }));
  };
  B.centro = function (u) {
    const c = this.cels(u); return { q: c.reduce((s, x) => s + x.q, 0) / c.length, r: c.reduce((s, x) => s + x.r, 0) / c.length };
  };
  B.dist = function (a, b) {
    let m = 99; if (!a.pos || !b.pos) return m;   /* quem já saiu do mapa está longe de tudo */
    for (const x of this.cels(a)) for (const y of this.cels(b)) m = Math.min(m, hd(x, y)); return m;
  };
  B.distPonto = function (a, p) { let m = 99; for (const x of this.cels(a)) m = Math.min(m, hd(x, p)); return m; };
  B.tipoCel = function (q, r) { const c = this.mapa.cel.get(K(q, r)); return c ? c.t : null; };
  /* Tamanho relativo (regra da casa, simplificada): com 3 categorias ou mais de diferença uma criatura passa pelo espaço da outra e pode parar nele
     (até 4 menores no espaço da maior); com menos, o espaço de um inimigo bloqueia. Só quem é treinado em Acrobacia tenta atravessar um inimigo (Passar pelo inimigo). */
  const TAMS = ['Minúsculo', 'Pequeno', 'Médio', 'Grande', 'Enorme', 'Colossal'];
  B.tamIdx = u => Math.max(0, TAMS.indexOf(u.tamanho || 'Médio'));
  B.ocupantes = function (q, r, ignorar) { return this.unidades.filter(u => u !== ignorar && this.naMesa(u) && this.cels(u).some(c => c.q === q && c.r === r)); };
  B.podeEntrar = function (u, o) {   // atravessar o espaço de o
    if (o.lado === u.lado) return true;
    return Math.abs(this.tamIdx(o) - this.tamIdx(u)) >= 3;
  };
  B.podeTerminar = function (u, occ) {   // terminar o movimento em espaço já ocupado
    if (!occ.length) return true;
    const host = occ.reduce((a, b) => this.tamIdx(b) > this.tamIdx(a) ? b : a), dif = this.tamIdx(host) - this.tamIdx(u);
    if (dif < 3) return false;
    return occ.filter(x => x !== host).length < 4;
  };
  B.treinadoAcrobacia = u => !!(u.pj && CC.treinada(u, 'Acrobacia'));
  B.bloqueiaInimigo = function (u, c) { return this.ocupantes(c.q, c.r, u).filter(o => o.lado !== u.lado && !this.podeEntrar(u, o)); };
  B.quemOcupa = function (q, r, ignorar) {
    for (const u of this.unidades) { if (u === ignorar || !this.naMesa(u)) continue; if (this.cels(u).some(c => c.q === q && c.r === r)) return u; }
    return null;
  };

  /* ---- alturas ----
     Níveis em hexágonos de 1,5 m: chão 0, plataforma de rocha 2 (3 m), criatura voando 6 (9 m). */
  const CD_SUBIR = 10;
  CC.CD_SUBIR = CD_SUBIR;
  B.altCel = function (q, r) { const c = this.mapa.cel.get(K(q, r)); return c && c.t === 'pedra' ? (c.barreira ? 99 : 2) : 0; };
  // Nível de quem estivesse em pos: 2 com o espaço inteiro sobre rocha, 0 sem rocha nenhuma, null se o espaço fica metade em cada (ou sobre a Barreira mágica).
  B.nivelPos = function (u, pos) {
    let pedra = 0; const cs = this.cels(u, pos);
    for (const c of cs) { if (this.tipoCel(c.q, c.r) !== 'pedra') continue; if (this.mapa.cel.get(K(c.q, c.r)).barreira) return null; pedra++; }
    return pedra === 0 ? 0 : pedra === cs.length ? 2 : null;
  };
  B.nivel = function (u) { if (u.alto) return 6; return u.pos && this.nivelPos(u, u.pos) === 2 ? 2 : 0; };
  // Corpo a corpo: mesma altura, ou alcance de 4,5 m (3 hexágonos) com até 3 m de diferença.
  B.alturaOk = function (alc, a, b) { return a === b || (alc >= 3 && Math.abs(a - b) <= 2); };
  // +2 atacando de cima e −2 atacando de baixo; quem está embaixo e é de categoria de tamanho maior anula os dois.
  B.modAltura = function (u, alvo) {
    const d = this.nivel(u) - this.nivel(alvo);
    if (d > 0) return this.tamIdx(alvo) > this.tamIdx(u) ? 0 : 2;
    if (d < 0) return this.tamIdx(u) > this.tamIdx(alvo) ? 0 : -2;
    return 0;
  };
  B.alcanceCorpo = function (u) { return Math.max(0, ...this.ataquesDe(u).filter(a => a.modo === 'corpo').map(a => a.alcHex)); };
  B.ameaca = function (x, u) { return this.dist(x, u) <= 1 && this.alturaOk(Math.max(1, this.alcanceCorpo(x)), this.nivel(x), this.nivel(u)); };   // inimigo colado que de fato alcança u
  B.sobeSemTeste = u => !!((u.hab && u.hab.escala) || (u.cond && u.cond.escalando));
  B.bonusSubir = function (u) { return u.pj && !u.ajudante && !u.forma ? CC.bonusPericia(u, 'Atletismo') + (CC.temObjeto(u.elenco, 'kit_escalada') ? 1 : 0) : 0; };
  B.chanceSubir = function (u) {
    const m = this.bonusSubir(u), modo = u.pj ? this.modoPericia(u, 'Atletismo') : ''; let n = 0;
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) for (let c = 1; c <= 6; c++) for (let e = 1; e <= 6; e++) { const s = a + b + c + (modo ? e - (modo === 'vant' ? Math.min(a, b, c, e) : Math.max(a, b, c, e)) : 0); if (s + m >= CD_SUBIR) n++; }
    return n / 1296;
  };
  // Queda de quem foi empurrado ou puxado para fora de uma plataforma: 1d6 por 3 m e Caído.
  // Amortecer queda (Acrobacia, só treinado) é testado sozinho; Queda Suave é uma reação, perguntada no momento em que a queda começa.
  const CD_AMORTECER = 12;
  CC.CD_AMORTECER = CD_AMORTECER;
  B.queda = function (x, antes) {
    if (x.alto || antes !== 2 || this.nivel(x) !== 0 || !x.vivo) return;
    if (this.agressor && x.pj && this.reatoresQueda(x).length) (this.quedas = this.quedas || []).push(x);   // espera a resposta do jogador
    else this.aterrissar(x);
  };
  B.reatoresQueda = function (x) {
    if (!this.opcoesContra) return [];
    return this.unidades.filter(h => h.pj && h.lado === x.lado && this.opcoesContra(h, 'queda_suave').length && this.dist(h, x) <= CC.MAGIAS.queda_suave.alc && (h === x || this.veAlvo(h, x)));
  };
  B.aterrissar = function (x) {
    let n = d(6), amorteceu = false;
    if (x.pj && !x.ajudante && !x.forma && !x.inconsciente && !x.cond.paralisado && !x.cond.atordoado && this.treinadoAcrobacia(x)) {
      const bonus = CC.bonusPericia(x, 'Acrobacia'), r = this.rolar3d6(this.modoPericia(x, 'Acrobacia')); amorteceu = r + bonus >= CD_AMORTECER;
      this.msg('  ' + x.nome + ' tenta Amortecer a queda: ' + (r + bonus) + ' contra CD ' + CD_AMORTECER + (amorteceu ? '. Sucesso: metade do dano e continua de pé.' : '. Falha.'), amorteceu ? 'cura' : 'erro');
    }
    if (amorteceu) n = Math.floor(n / 2); else x.cond.caido = true;
    this.msg('  ' + x.nome + ' cai da plataforma de 3 m: ' + n + ' de dano' + (amorteceu ? '.' : ' e fica Caído.'), x.pj ? 'erro' : 'acerto');
    this.ev({ tipo: 'estado', id: x.id }); if (n) this.dano(x, n, 'Contusão', null);
  };
  B.resolverQuedasG = function* () {
    while (this.quedas && this.quedas.length) {
      const x = this.quedas.shift(); let suave = false;
      for (const h of this.reatoresQueda(x)) {
        const opcoes = this.opcoesContra(h, 'queda_suave');
        const i = yield { tipo: 'reacao', quando: 'queda', alvo: h, caindo: x, opcoes };
        const op = (i === null || i === undefined) ? null : opcoes[i]; if (!op) continue;
        this.msg(h.nome + ' usa a reação: Queda Suave.', 'magia');
        const s = this.sucessosReacao(h, op); if (!s) continue;
        const todos = [x].concat(s >= 3 ? this.quedas.splice(0).filter(y => { const perto = this.dist(h, y) <= CC.MAGIAS.queda_suave.alc; if (!perto) this.aterrissar(y); return perto; }) : []);
        for (const y of todos) { this.fx('aura', y, null, '#cfe8ff'); this.msg('  ' + y.nome + ' desce devagar e pousa de pé, sem dano.', 'cura'); }
        suave = true; break;
      }
      if (!suave) this.aterrissar(x);
    }
    this.checarFim();
  };

  /* ---- linha de visão ---- */
  // Os olhos ficam 1,5 m acima do nível de quem olha e de quem é olhado; a rocha bloqueia se o topo dela passa da reta entre os dois.
  B.linhaLivre = function (p1, p2, h1, h2) {
    const n = hd(p1, p2); if (n <= 1) return true;
    const chao = p => { const h = this.altCel(p.q, p.r); return h > 2 ? 0 : h; };
    if (h1 === undefined) h1 = chao(p1); if (h2 === undefined) h2 = chao(p2);
    const cu = p => ({ x: p.q, z: p.r, y: -p.q - p.r });
    const a = cu(p1), c = cu(p2);
    for (let i = 1; i < n; i++) {
      const t = i / n, x = a.x + (c.x - a.x) * t + 1e-6, y = a.y + (c.y - a.y) * t + 2e-6, z = a.z + (c.z - a.z) * t - 3e-6;
      let rx = Math.round(x), ry = Math.round(y), rz = Math.round(z);
      const dx = Math.abs(rx - x), dy = Math.abs(ry - y), dz = Math.abs(rz - z);
      if (dx > dy && dx > dz) rx = -ry - rz; else if (dy > dz) ry = -rx - rz; else rz = -rx - ry;
      if (this.altCel(rx, rz) > h1 + 1 + (h2 - h1) * t) return false;
    }
    return true;
  };
  // Área que parte de um ponto: a rocha protege o que está atrás dela.
  B.naExplosao = function (x, ponto, raio) { return this.cels(x).some(c => hd(c, ponto) <= raio && this.linhaLivre(ponto, c, undefined, this.nivel(x))); };
  // Magia de área: quem está no chão só centra a área em hexágonos do chão. De cima de uma rocha ou voando, qualquer hexágono serve.
  const AREA_PONTO = ['bola_de_fogo', 'chuva_laminas', 'coluna_chamas', 'estrondo', 'sono', 'teia', 'nevoa', 'silencio', 'escuridao', 'piso_escorregadio'];
  CC.TXT_MIRA_ALTA = 'Do chão, a magia de área não pode ser centrada em terreno elevado. Mire em um hexágono do chão ou suba.';
  B.miraAltura = function (u, magiaId, p) { return p.q === undefined || !AREA_PONTO.includes(magiaId) || this.nivel(u) > 0 || this.altCel(p.q, p.r) === 0; };
  B.distEf = function (u, alvo) { return this.dist(u, alvo); };   // distância que a criatura percorre (a masmorra a sobrescreve: paredes contam)
  B.veAlvo = function (u, alvo) { return this.linhaLivre(this.centro(u), this.centro(alvo), this.nivel(u), this.nivel(alvo)); };

  /* ---- movimento ---- */
  B.deslHex = function (u) {
    const c = u.cond || {}; let m = (u.alto && u.deslVoo) ? u.deslVoo : c.tapete ? Math.max(9, u.deslM) : u.deslM;
    let h = Math.floor(m / 1.5);
    if (c.lento || c.exausto) h = Math.floor(h / 2);
    if (c.atordoado) h = Math.floor(h / 2);
    if (u.agarrando) { const t = this.u(u.agarrando); if (t && !(t.cond.agarrado || {}).filamento && this.tamIdx(t) === this.tamIdx(u)) h = Math.floor(h / 2); }   // leva o agarrado do mesmo tamanho com metade do Deslocamento
    if (c.cego) h = Math.floor(h / 2);
    if (c.preso || c.agarrado || c.petrificado) h = 0;
    return h;
  };
  // Alcançáveis: Map chave -> {pos, custo, ant}
  // Em escuridão total, quem não enxerga no escuro e não leva luz fica Cego. Anão e Elfo têm Visão no Escuro; os demais heróis levam tocha.
  /* Luz (Livro do Jogador, Luz): tocha e lampião iluminam 9 m (6 hexágonos); vela, 3 m (2 hexágonos). Quem leva a luz acesa é visto de longe
     e a luz o torna alvo fácil: o inimigo que o enxerga ataca sem Desvantagem. Quem não tem Visão no Escuro só enxerga o que está iluminado. */
  CC.FONTES_LUZ = { lampiao: { nome: 'Lampião', raio: 6, exige: 'oleo' }, tochas: { nome: 'Tocha', raio: 6 }, velas: { nome: 'Vela', raio: 2 } };
  B.fontesDe = function (u) {   // fontes de luz que o personagem leva na mochila, da melhor para a pior
    const e = u.elenco; if (!e || !e.inv) return [];
    return Object.keys(CC.FONTES_LUZ).filter(k => CC.temObjeto(e, k) && (!CC.FONTES_LUZ[k].exige || CC.temObjeto(e, CC.FONTES_LUZ[k].exige)));
  };
  B.temFogo = function () { return this.unidades.some(x => x.pj && CC.temObjeto(x.elenco, 'kit_sobrevivencia')); };
  // Espelho empunhado: luta-se pelo reflexo, a salvo do Olhar petrificante e do Olhar mortal. O escudo encantado Espelho de Aço fica voltado para o inimigo e não serve para isso.
  B.temEspelho = u => !!(u.equip && u.equip.esc === 'espelho');
  /* Veneno de víbora: uma ação para untar a arma de uma das mãos; o efeito sai no próximo acerto com ela. */
  B.armasParaVeneno = function (u) {
    if (!u.pj || !u.acao || u.forma || u.lamina || !CC.temObjeto(u.elenco, 'veneno')) return [];
    return [u.equip.arma, u.equip.arma2].filter((k, i, l) => k && k !== 'desarmado' && CC.ARMAS[k] && l.indexOf(k) === i);
  };
  B.aplicarVeneno = function (u, arma) {
    if (!this.armasParaVeneno(u).includes(arma)) return false;
    u.acao = false; CC.gastarCarga(u.elenco, 'veneno'); u.lamina = arma;
    const n = CC.cargaRestante(u.elenco, 'veneno');
    this.msg(u.nome + ' passa Veneno de víbora em ' + CC.ARMAS[arma].nome + '. Restam ' + n + ' uso(s).', 'info'); this.ev({ tipo: 'estado', id: u.id }); return true;
  };
  B.venenoNoAcerto = function (u, alvo, atq) {
    if (!u.lamina || atq.arma !== CC.ARMAS[u.lamina]) return;
    delete u.lamina;
    if (!alvo.vivo) return;
    if (alvo.imuneVeneno || this.imune(alvo, 'Veneno') || (alvo.imu && alvo.imu.cond.has('envenenado'))) { this.msg('  ' + alvo.nome + ' é imune ao veneno.', 'info'); return; }
    const t = this.salvar(alvo, 'fort', 0);
    if (t.ok) { this.msg('  ' + alvo.nome + ' resiste ao veneno. [Fort ' + t.r + ' ≤ ' + t.v + ']', 'info'); return; }
    const n = CC.rolarTxt(2, 6); alvo.cond.envenenado = true;
    this.msg('  ' + alvo.nome + ' fica Envenenado e sofre ' + n + ' de veneno. [Fort ' + t.r + ' > ' + t.v + ']', 'acerto'); this.dano(alvo, n, 'Veneno', u);
  };
  /* Ervas soporíferas: uma ação sobre um inimigo adjacente que esteja Agarrado ou Preso. */
  B.alvosDasErvas = function (u) {
    if (!u.pj || !u.acao || u.forma || !CC.temObjeto(u.elenco, 'ervas_sopor')) return [];
    return this.unidades.filter(x => x.lado !== u.lado && this.ativo(x) && (x.cond.agarrado || x.cond.preso) && this.dist(u, x) <= 1 && this.nivel(x) === this.nivel(u));
  };
  B.aplicarErvas = function (u, alvo) {
    if (!this.alvosDasErvas(u).includes(alvo)) return false;
    u.acao = false; u.elenco.inv.splice(u.elenco.inv.indexOf('O:ervas_sopor'), 1);
    this.msg(u.nome + ' aplica as Ervas soporíferas em ' + alvo.nome + '.', 'info');
    if (this.imune(alvo, 'Veneno') || (alvo.imu && alvo.imu.cond.has('dormindo'))) this.msg('  ' + alvo.nome + ' não é afetado.', 'info');
    else {
      const t = this.salvar(alvo, 'fort', 0);
      if (t.ok) this.msg('  ' + alvo.nome + ' resiste. [Fort ' + t.r + ' ≤ ' + t.v + ']', 'info');
      else { alvo.inconsciente = true; this.msg('  ' + alvo.nome + ' cai Inconsciente. [Fort ' + t.r + ' > ' + t.v + ']', 'acerto'); }
    }
    this.ev({ tipo: 'estado', id: alvo.id }); this.ev({ tipo: 'estado', id: u.id }); this.checarFim(); return true;
  };
  B.luzes = function () { return this.unidades.filter(x => x.luz && this.naMesa(x)); };
  B.iluminadaPor = function (s, pos) { return this.distPonto(s, pos) <= s.luz.raio; };
  B.iluminada = function (pos) { return this.mapa.luz !== 'escuro' || this.luzes().some(s => this.iluminadaPor(s, pos)); };
  B.enxergaNoEscuro = function (x) { return !!x.visaoEscuro; };
  // obs enxerga o alvo? Na luz plena, sempre (salvo Cego). No escuro, se o alvo está iluminado ou se obs tem Visão no Escuro e o alvo está no alcance dela.
  B.ve = function (obs, alvo) {
    if (obs.cond.cego) return false;
    if (this.mapa.luz !== 'escuro') return true;
    if (this.cels(alvo).some(c => this.iluminada(c))) return true;
    const vd = obs.visaoEscuro; if (!vd) return false;
    return vd === true || this.dist(obs, alvo) * 1.5 <= vd;
  };
  B.celVista = function (c) { return this.iluminada(c) || this.unidades.some(x => x.pj && this.naMesa(x) && x.visaoEscuro && this.distPonto(x, c) * 1.5 <= x.visaoEscuro); };
  // Inimigo Oculto: o jogador não o vê, não o mira e não lê o nome dele no registro até ser descoberto.
  B.escondido = u => !!(u && !u.pj && u.lado !== 'a' && u.vivo && !u.inconsciente && u.cond && u.cond.oculto);
  B.visivelAoGrupo = function (alvo) { if (this.escondido(alvo)) return false; return this.mapa.luz !== 'escuro' || this.unidades.some(x => x.pj && this.naMesa(x) && this.ve(x, alvo)); };
  B.acenderLuz = function (u, chave, inicial) {
    const f = CC.FONTES_LUZ[chave]; if (!f || !u.pj || !u.elenco || u.forma) return false;
    if (!inicial && (!u.acao || u.luz)) return false;
    if (this.fontesDe(u).indexOf(chave) < 0) return false;
    if (!inicial && !this.temFogo()) { this.msg('O grupo não tem um Kit de sobrevivência para acender ' + f.nome.toLowerCase() + '.', 'info'); return false; }
    if (!inicial) u.acao = false;
    u.luz = { chave, raio: f.raio };
    this.msg(u.nome + (inicial ? ' leva ' : ' acende ') + (chave === 'tochas' ? 'uma tocha' : chave === 'velas' ? 'uma vela' : 'o lampião') + (inicial ? ' acesa' : ' (usar um objeto: gasta a ação)') + '. Ilumina ' + (f.raio * 1.5) + ' m.', 'info');
    this.fx('aura', u, null, '#ffcf6a'); this.ev({ tipo: 'estado', id: u.id }); return true;
  };
  B.apagarLuz = function (u) {
    if (!u.luz) return false; const f = CC.FONTES_LUZ[u.luz.chave]; u.luz = null;
    this.msg(u.nome + ' apaga a luz (sem gastar ação). Só volta a acender com uma ação e o Kit de sobrevivência do grupo.', 'info'); this.ev({ tipo: 'estado', id: u.id }); return true;
  };
  B.luzInicial = function () {   // no escuro, quem tem luz começa com ela acesa (o grupo entra no local já iluminado)
    if (this.mapa.luz !== 'escuro') return;
    for (const u of this.unidades) if (u.pj && !u.luz) { const f = this.fontesDe(u)[0]; if (f && !u.visaoEscuro) this.acenderLuz(u, f, true); }
  };
  B.gastarLuzes = function () {   // fim da batalha: cada luz acesa gasta uma hora do objeto (uma tocha, uma vela ou 1/6 do frasco de óleo do lampião)
    for (const u of this.unidades) if (u.pj && u.luz && u.elenco) { CC.gastarCarga(u.elenco, u.luz.chave === 'lampiao' ? 'oleo' : u.luz.chave); u.luz = null; }
  };
  B.alcance = function (u, orcamento) {
    const orc = orcamento === undefined ? u.mov : orcamento;
    const ini = { q: u.pos.q, r: u.pos.r }, out = new Map(), fila = [{ pos: ini, custo: 0, ant: null }];
    out.set(K(ini.q, ini.r), fila[0]);
    const fm = u.cond && (u.cond.assustado || u.cond.apavorado), medoDe = fm && !u.ordemAtual ? this.u(fm.fonte) : null, medoD0 = medoDe && this.naMesa(medoDe) ? this.dist(u, medoDe) : 0;
    const acro = this.treinadoAcrobacia(u) && this.cels(u).length === 1 && !u.alto;   // Passar pelo inimigo: segue por um hexágono livre depois dele
    const atravessa = !!(u.cond && u.cond.escalando && u.cond.escalando.expulsa);   // Atravessar Rochas
    const porAltura = !u.alto && !atravessa;
    const livreP = (pos, trans) => this.cels(u, pos).every(c => { const t = this.tipoCel(c.q, c.r); if (!t) return false; return this.ocupantes(c.q, c.r, u).every(o => this.podeEntrar(u, o) || (trans && o.lado !== u.lado)); }) && (!porAltura || this.nivelPos(u, pos) !== null);
    // Criaturas de vários hexágonos não sobem passo a passo (o espaço ficaria metade em cada altura): passam para um espaço encostado no atual.
    const grande = this.cels(u).length > 1;
    const saltos = [];
    if (grande && porAltura) for (let q = -3; q <= 3; q++) for (let r = -3; r <= 3; r++) { const n = hd({ q: 0, r: 0 }, { q, r }); if (n >= 2 && n <= 3) saltos.push([q, r]); }
    const encosta = (a, b) => { const x = this.cels(u, a), y = this.cels(u, b); let m = 99; for (const i of x) for (const j of y) m = Math.min(m, hd(i, j)); return m === 1; };
    while (fila.length) {
      fila.sort((a, b) => a.custo - b.custo);
      const cur = fila.shift();
      if (out.get(K(cur.pos.q, cur.pos.r)) !== cur) continue;
      const h0 = porAltura ? this.nivelPos(u, cur.pos) : 0;
      for (const [dq, dr] of (saltos.length ? DIRS.concat(saltos) : DIRS)) {
        const np = { q: cur.pos.q + dq, r: cur.pos.r + dr };
        const muda = porAltura && this.nivelPos(u, np) !== h0;
        if (Math.max(Math.abs(dq), Math.abs(dr), Math.abs(dq + dr)) > 1 && (!muda || !livreP(np) || !encosta(cur.pos, np))) continue;
        const trans = acro && !cur.trans && !livreP(np) && livreP(np, true);   // hexágono de inimigo que só se atravessa com Acrobacia
        if (!trans && !livreP(np)) continue;
        if (this.evitaArmadilha && this.evitaArmadilha(u, np)) continue;
        if (cur.trans && !livreP(np)) continue;
        if (medoDe && this.distPonto2(u, np, medoDe) < medoD0) continue;   // Assustado: não se aproxima voluntariamente da fonte do medo
        const novasK = new Set(this.cels(u, np).map(c => K(c.q, c.r)));
        const dif = !u.alto && !(u.cond && (u.cond.ignoraTerreno || u.cond.tapete)) && this.cels(u, cur.pos).some(c => !novasK.has(K(c.q, c.r)) && (this.tipoCel(c.q, c.r) === 'lama' || (/^(agua|mar)$/.test(this.tipoCel(c.q, c.r)) && !(u.hab && u.hab.nada)))) && !(u.pj && u.classe === 'druida' && u.nivel >= 2);   // terreno difícil (o Druida do 2º nível em diante ignora: Passo Silvestre): sair dele custa o dobro (entrar custa o normal)
        const custo = cur.custo + (muda ? 3 : 1) + (dif ? 1 : 0);   // subir ou descer: 3 hexágonos (1 na vertical e 2 na horizontal)
        if (custo > orc) continue;
        const k = K(np.q, np.r), ex = out.get(k);
        if (!ex || custo < ex.custo) { const nn = { pos: np, custo, ant: cur, trans }; out.set(k, nn); fila.push(nn); }
      }
    }
    // só pode terminar em espaço sem outra unidade
    for (const [k, v] of [...out]) if (this.cels(u, v.pos).some(c => !this.podeTerminar(u, this.ocupantes(c.q, c.r, u)))) out.delete(k);
    return out;
  };
  B.caminho = function (no) { const p = []; for (let n = no; n; n = n.ant) p.unshift(n.pos); return p; };
  B.mover = function (u, pos) {
    const a = this.alcance(u), no = a.get(K(pos.q, pos.r));
    if (!no || no.custo === 0) return false;
    u.mov -= no.custo;
    let caminho = this.caminho(no), falhou = null;
    if (this.treinadoAcrobacia(u)) {   // Passar pelo inimigo: 3d6 + Destreza contra a CD do tamanho; falhando, o movimento termina antes do inimigo
      for (let i = 1; i < caminho.length && !falhou; i++) {
        const bl = this.bloqueiaInimigo(u, caminho[i]); if (!bl.length) continue;
        const inim = bl[0], dif = this.tamIdx(inim) - this.tamIdx(u), cd = { '0': 12, '-1': 10, '-2': 8, '1': 14, '2': 16 }[dif];
        const m = CC.bonusPericia(u, 'Acrobacia'), desv = this.modoPericia(u, 'Acrobacia', !!ARM_FURT[(CC.ARMADURAS[u.equip.arm] || {}).base || u.equip.arm] && !(CC.ARMADURAS[u.equip.arm] || {}).silenciosa);
        const t = this.osvald(u, this.rolar3d6(desv) + m, cd, desv, m);
        if (t >= cd) this.msg(u.nome + ' passa por ' + inim.nome + ' com Acrobacia. [' + t + ' vs CD ' + cd + ']', 'info');
        else { falhou = inim; caminho = caminho.slice(0, i); this.msg(u.nome + ' tenta passar por ' + inim.nome + ', falha e para ao lado dele, perdendo o resto do movimento. [Acrobacia ' + t + ' vs CD ' + cd + ']', 'erro'); }
      }
    }
    if (!u.alto && !this.sobeSemTeste(u)) for (let i = 1; i < caminho.length; i++) {   // subir: Atletismo CD 10; falhando, perde o resto do movimento
      if (!(this.nivelPos(u, caminho[i]) === 2 && this.nivelPos(u, caminho[i - 1]) === 0)) continue;
      const m = this.bonusSubir(u), ds = this.modoPericia(u, 'Atletismo'), t = this.osvald(u, this.rolar3d6(ds) + m, CD_SUBIR, ds, m);
      if (t >= CD_SUBIR) { this.msg(u.nome + ' sobe na plataforma. [Atletismo ' + t + ' vs CD ' + CD_SUBIR + ']', 'info'); continue; }
      falhou = true; caminho = caminho.slice(0, i);
      while (caminho.length > 1 && !this.cels(u, caminho[caminho.length - 1]).every(c => this.podeTerminar(u, this.ocupantes(c.q, c.r, u)))) caminho.pop();
      this.msg(u.nome + ' não consegue subir na plataforma e perde o resto do movimento. [Atletismo ' + t + ' vs CD ' + CD_SUBIR + ']', 'erro');
      break;
    }
    if (falhou) u.mov = 0;
    if (this.armadilhaNoCaminho) { const c2 = this.armadilhaNoCaminho(u, caminho); if (c2.length < caminho.length) { u.mov += Math.max(0, no.custo - (a.get(K(c2[c2.length - 1].q, c2[c2.length - 1].r)) || no).custo); caminho = c2; } }
    pos = caminho[caminho.length - 1];
    if (caminho.length > 1) this.ev({ tipo: 'mover', id: u.id, caminho });
    u.pos = { q: pos.q, r: pos.r };
    u.moveu = true;
    if (u.agarrando) {   // arrasta o agarrado (só criaturas de um hexágono e não maiores que quem arrasta); senão, se afastar o solta
      const t = this.u(u.agarrando), vaga = caminho.length > 1 ? caminho[caminho.length - 2] : null;
      if (t && this.cels(t).length === 1 && this.tamIdx(t) <= this.tamIdx(u) && vaga && !this.quemOcupa(vaga.q, vaga.r)) { const ant = { q: t.pos.q, r: t.pos.r }; t.pos = { q: vaga.q, r: vaga.r }; this.ev({ tipo: 'mover', id: t.id, caminho: [ant, t.pos] }); }
      else if (t) this.soltar(u);
    }
    this.verificarAgarrar();
    this.revisarOcultos(u.lado === 'a' ? 'i' : 'a');
    return true;
  };

  /* ---- ataque ---- */
  B.ataquesDe = function (u) {
    if (u.hab && u.hab.sucubo && u.aparencia === 'humana') return [];
    if (!u.pj || u.forma) {
      const l = (u.forma ? u.forma.ataques : u.ataques).filter(a => !(a.so === 'animal' && u.aspecto === 'humana')).map(a => ({ nome: a.nome, n: a.n, bonus: a.bonus, dano: a.dano, modo: a.alcM > 6 ? 'disparo' : 'corpo', alcHex: Math.floor(a.alcM / 1.5), mon: true }));
      if (!u.forma || l.length < 2) return l;
      // Metamorfose: como todo animal, o Druida faz os ataques da ficha com uma só ação
      return [Object.assign({}, l[0], { nome: l.map(a => a.nome + (a.n > 1 ? ' (' + a.n + ')' : '')).join(' + '), combo: l })];
    }
    const out = [], arma = CC.ARMAS[u.equip.arma];
    const mk = (modo) => {
      const duas = modo === 'corpo' && CC.duasMaos(u), dn = CC.lerDano(duas ? arma.dano2 : modo === 'corpo' && arma.arr && arma.base === 'azagaia' && !arma.magica ? '1d4' : arma.dano); dn.tipo = arma.tipo;   // a azagaia causa 1d6 arremessada e 1d4 na mão
      let alc = modo === 'corpo' ? (arma.alc === 3 ? 2 : 1) : Math.floor((modo === 'arremesso' ? arma.arr : arma.alc) / 1.5);
      return { nome: arma.nome + (modo === 'arremesso' ? ' (arremesso)' : duas ? ' (duas mãos)' : ''), n: 1, bonus: CC.bonusAtaque(u, arma, modo), dano: dn, bonusDano: CC.bonusDano(u, arma, modo), modo, alcHex: alc, arma, armaId: modo === 'arremesso' ? u.equip.arma : undefined };
    };
    if (arma.cat === 'corpo') out.push(mk('corpo'));
    if (arma.cat === 'disparo') out.push(mk('disparo'));
    if (arma.arr && u.classe !== 'paladino') out.push(mk('arremesso'));
    const a2 = u.equip.arma2 && CC.ARMAS[u.equip.arma2];
    if (a2 && CC.duasArmasOk(u)) {
      const p = mk('corpo'), dn2 = CC.lerDano(a2.dano); dn2.tipo = a2.tipo;
      out.push({ nome: 'Duas armas (' + arma.nome + ' + ' + a2.nome + ')', n: 1, bonus: p.bonus - 2, dano: p.dano, bonusDano: p.bonusDano, modo: 'corpo', alcHex: 1, arma, duas: true,
        seg: { nome: a2.nome, n: 1, bonus: CC.bonusAtaque(u, a2, 'corpo') - 2, dano: dn2, bonusDano: 0, modo: 'corpo', alcHex: 1, arma: a2 } });
    }
    return out;
  };
  const ORDEM_TAM = { 'Minúsculo': 0, 'Pequeno': 1, 'Médio': 2, 'Grande': 3, 'Enorme': 4, 'Colossal': 5 };
  B.ca = function (u, atac) {
    let ca = u.caBase;
    if (atac && ((u.pj && (u.classe === 'halfling' || u.classe === 'gnomo')) || (u.hab && u.hab.dificil)) && ORDEM_TAM[atac.tamanho] > 2) ca += 2;   // Difícil de Acertar
    if (u.cond.investida) ca -= 2;
    if (u.cond.furia) ca -= 2;
    if (u.cond.bencaoFort) ca += u.cond.bencaoFort.valor;
    if (u.cond.peleDura) ca += u.cond.peleDura;
    if (u.cond.escudoArc) ca += u.cond.escudoArc.bonus;
    if (atac && u.cond.protecao && /Morto-vivo|Maligno/.test(atac.tipoTxt || '')) ca += 2;   // Proteção: contra mortos-vivos e criaturas malignas
    return ca;
  };
  B.flanqueado = function (u, alvo) {
    return this.nivel(u) === this.nivel(alvo) && this.flancoDe(u, u.pos, alvo);
  };
  // Lados opostos: uma linha reta que sai de u, atravessa o espaço do alvo e chega a um aliado. Vale para criaturas de qualquer tamanho.
  B.flancoDe = function (u, pos, alvo) {
    const at = new Set(this.cels(alvo).map(c => K(c.q, c.r)));
    for (const c of this.cels(u, pos)) for (const [dq, dr] of DIRS) {
      let q = c.q + dq, r = c.r + dr; if (!at.has(K(q, r))) continue;
      while (at.has(K(q, r))) { q += dq; r += dr; }
      const x = this.quemOcupa(q, r, u);
      if (x && x.lado === u.lado && this.ativo(x) && !x.ilusao && this.nivel(x) === this.nivel(alvo)) return true;
    }
    return false;
  };
  B.vantagens = function (u, alvo, atq, extra) {
    const adv = [], dis = [], c = alvo.cond, e = u.cond;
    if (alvo.cond.cego) adv.push('alvo Cego');
    if (u.cond.cego) dis.push('atacante Cego');
    if (this.mapa.luz === 'escuro') { if (!u.cond.cego && !this.ve(u, alvo)) dis.push('não enxerga o alvo no escuro'); if (!alvo.cond.cego && !this.ve(alvo, u)) adv.push('o alvo não enxerga o atacante no escuro'); }
    if (c.defesaTotal) dis.push('Defesa total');
    if (c.caido) { if (atq.modo === 'corpo') adv.push('alvo Caído'); else dis.push('alvo Caído'); }
    if (c.preso || c.agarrado) adv.push('alvo Preso');
    if (c.cego || c.atordoado) adv.push('alvo desprotegido');
    if (c.fascinado || ((c.paralisado || alvo.inconsciente) && atq.modo === 'corpo')) adv.push('alvo indefeso');   // o Inconsciente está Caído, e por isso o Furtivo vale contra ele
    if (e.oculto) adv.push('atacante Oculto');
    if (c.fintado) adv.push('alvo enganhado por Fintar');
    if (e.desviaOlhar) dis.push('olhar desviado');
    if (e.caido) dis.push('atacante Caído');
    if (e.preso || e.agarrado || e.ofuscado || e.exausto) dis.push('condição do atacante');
    if (e.envenenado || e.assustado || e.apavorado || e.cego) dis.push('condição do atacante');
    if (atq.modo !== 'corpo') {
      const d0 = this.dist(u, alvo);
      if (d0 <= 1 && !atq.semFaixa && this.ativo(alvo)) dis.push('disparo contra inimigo adjacente');
      if (d0 > atq.alcHex) dis.push('além do alcance normal');
    }
    return { adv, dis };
  };

  B.podeAtacar = function (u, alvo, atq, o) {   // o.investida: só quem voa investe entre alturas (de cima para baixo e de baixo para cima)
    if (u.cond.enfeiticado && u.cond.enfeiticado.por === alvo.id) return 'Enfeitiçado: não pode atacar quem o enfeitiçou';
    if (!this.ativo(alvo) && !(alvo.inconsciente && alvo.vivo && alvo.pos)) return 'alvo inválido';
    const dist = this.dist(u, alvo);
    if (atq.modo === 'corpo' && !this.alturaOk(atq.alcHex, this.nivel(u), this.nivel(alvo)) && !(o && o.investida && u.hab && u.hab.voo)) return u.alto ? 'atacante no ar: só ataca em corpo a corpo quem está à mesma altura (desça primeiro)' : alvo.alto ? 'alvo no ar: só quem também voa o atinge em corpo a corpo' : 'alturas diferentes: corpo a corpo só com alcance de 4,5 m';
    if (atq.modo === 'corpo') { if (dist > atq.alcHex) return 'fora de alcance'; }
    else {
      if (dist > atq.alcHex * 2) return 'fora de alcance';
      if (!this.veAlvo(u, alvo) && !(atq.arma && atq.arma.furaPedra)) return 'sem linha de visão';
    }
    if (u.pj && u.equip.arma && CC.ARMAS[u.equip.arma].recarga && u.recarregando) return 'recarregando';
    if (u.pj && !u.forma && !u.ajudante && atq.arma && atq.arma.mao === 2 && (u.cond.preso || u.cond.agarrado)) return 'Preso ou Agarrado: só armas de uma mão';
    return null;
  };

  B.d20 = function (adv, dis) {
    const a = d(20); if (adv === dis) return { nat: a, rolls: [a] };
    const c = d(20); return { nat: adv ? Math.max(a, c) : Math.min(a, c), rolls: [a, c] };
  };

  // Resolve um ataque único. Retorna {acertou, crit, dano}
  B.atacar1core = function* (u, alvo, atq, o) {
    o = o || {};
    const v = this.vantagens(u, alvo, atq);
    let adv = v.adv.length > 0, dis = v.dis.length > 0;
    const incap = alvo.inconsciente || alvo.cond.paralisado;
    const pedra = !!alvo.cond.petrificado;
    const auto = pedra || (atq.modo === 'corpo' && incap);
    let r = this.d20(adv && !dis, dis && !adv);
    const alt = this.modAltura(u, alvo);
    let bonus = atq.bonus + (atq.modo === 'corpo' && this.flanqueado(u, alvo) ? 2 : 0) + alt;
    const margem = (o.concentrado ? 18 : 20) - (u.pj && u.classe === 'guerreiro' && u.nivel >= 10 ? 2 : 0);
    const ca = this.ca(alvo, u);
    if (this.rerrolar) r = this.rerrolar(u, r, r.nat === 1 || r.nat + bonus < ca);
    const total = r.nat + bonus;
    const crit = (auto && !pedra) || r.nat >= Math.min(margem, 20);
    const acerta = auto || crit || (r.nat !== 1 && total >= ca);
    const info = '[d20 ' + r.rolls.join('/') + (bonus >= 0 ? '+' : '') + bonus + '=' + total + ' vs CA ' + ca + (adv && !dis ? ', vantagem' : dis && !adv ? ', desvantagem' : '') + (alt ? ', ' + (alt > 0 ? '+2 de cima' : '−2 de baixo') : '') + ']';
    if (!acerta) {
      this.msg(u.nome + ' ataca ' + alvo.nome + ' com ' + atq.nome + ' e erra. ' + info, 'erro');
      if (this.aoErrar) this.aoErrar(u, alvo);
      this.ev({ tipo: 'ataque', de: u.id, para: alvo.id, acertou: false, modo: atq.modo });
      return { acertou: false };
    }
    let dn = atq.dano;
    if (atq.arma && atq.arma.id === 'pique' && atq.modo === 'corpo' && this.dist(u, alvo) <= 1) dn = CC.lerDano('1d4 Perfurante');
    if (alvo.cond.espelho > 0 && !(this.veIlusao && this.veIlusao(u, alvo))) {   // Espelho Falso: cada acerto gasta uma cópia
      alvo.cond.espelho--; if (!alvo.cond.espelho) delete alvo.cond.espelho;
      this.msg(u.nome + ' acerta ' + alvo.nome + ' com ' + atq.nome + ', mas atinge uma cópia, que some. ' + (alvo.cond.espelho ? 'Restam ' + alvo.cond.espelho + ' cópia(s). ' : 'Não restam cópias. ') + info, 'erro');
      this.ev({ tipo: 'ataque', de: u.id, para: alvo.id, acertou: false, modo: atq.modo, espelho: true }); this.fx('burst', alvo, null, '#d0b8ff');
      return { acertou: false };
    }
    if (/Contus|Cortante|Perfurante/i.test(dn.tipo || '') && /Amaldiçoad/.test(alvo.tipoTxt || '') && !(atq.arma && (atq.arma.prata || atq.arma.magica)) && !atq.magica) {   // natureza Amaldiçoado: só a prata e as armas encantadas ferem. Vem antes do dano, para que um golpe que não fere não gaste o Furtivo da rodada nem os efeitos de uma vez por combate
      this.msg(u.nome + ' acerta ' + alvo.nome + ' com ' + atq.nome + ', mas ' + (atq.arma ? 'a arma' : 'o ataque') + ' não fere uma criatura Amaldiçoada: só armas de prata ou encantadas a ferem. ' + info, 'erro');
      this.ev({ tipo: 'ataque', de: u.id, para: alvo.id, acertou: false, modo: atq.modo, imune: true }); this.fx('burst', alvo, null, '#9aa0b0');
      return { acertou: true, crit, dano: 0, imune: true };
    }
    let dano = CC.rolarDano(dn, (atq.bonusDano || 0) + (o.investida ? 2 : 0) + (u.cond.furia && atq.modo === 'corpo' ? d(u.furiaDado || 4) : 0));
    let extra = '';
    if (u.pj && u.classe === 'ladrao' && adv && !dis && !u.furtivoUsado && (atq.modo !== 'corpo' || (atq.arma && atq.arma.mao === 1))) {
      const nd = CC.furtivoDados(u.nivel), f = CC.rolarTxt(nd, 6); dano += f; u.furtivoUsado = true; extra = ' + Furtivo ' + f;
    }
    if (this.extraEncantado && u.pj) dano = this.extraEncantado(u, alvo, atq, adv && !dis, dano);
    if (crit && this.semCritico && this.semCritico(alvo)) this.msg('  A armadura de ' + alvo.nome + ' anula o crítico.', 'info'); else if (crit) dano *= 2;
    dano = Math.max(1, dano);
    this.msg(u.nome + ' acerta ' + alvo.nome + ' com ' + atq.nome + (crit ? ' (CRÍTICO)' : '') + ': ' + dano + ' de ' + dn.tipo.toLowerCase() + extra + (u.pj ? (u.encNota || '') : '') + '. ' + info, 'acerto');
    this.ev({ tipo: 'ataque', de: u.id, para: alvo.id, acertou: true, crit, modo: atq.modo });
    if (!u.pj && alvo.pj && !o.semReacao && this.guardaG) dano = yield* this.guardaG(u, alvo, atq, dano);
    if (!u.pj && alvo.pj && !o.semReacao && this.reacaoItemG) dano = yield* this.reacaoItemG(u, alvo, atq, dano);
    const reduziu = this.dano(alvo, dano, dn.tipo, u);
    if (u.pj) this.venenoNoAcerto(u, alvo, atq);
    if (this.aposAcerto) this.aposAcerto(u, alvo, atq);
    if (u.pj && u.classe === 'paladino' && atq.modo === 'corpo' && u.usos.golpeDivino > 0 && alvo.vivo && /Maligno/.test(alvo.tipoTxt || '')) {
      u.usos.golpeDivino--; const gx = CC.rolarTxt(u.nivel >= 9 ? 4 : u.nivel >= 5 ? 3 : 2, 8) * (crit ? 2 : 1);   // o crítico dobra também os dados extras de habilidades
      this.fx('burst', alvo, null, '#ffe9a0'); this.fx('coluna', null, null, '#fff3b0', { ponto: alvo.pos });
      this.msg('  Golpe Divino: +' + gx + ' de dano radiante em ' + alvo.nome + '.', 'acerto'); this.dano(alvo, gx, 'Radiante', u);
    }
    if (u.hab && u.hab.veneno && alvo.vivo && (!u.hab.veneno.ataque || atq.nome.toLowerCase().indexOf(u.hab.veneno.ataque.toLowerCase()) >= 0 || !this.ataquesDe(u).some(q => q.nome.toLowerCase().indexOf(u.hab.veneno.ataque.toLowerCase()) >= 0))) this.envenenar(u, alvo, u.hab.veneno);
    if (u.hab && alvo.pj && alvo.vivo && (u.hab.doenca || u.hab.licantropia)) this.contagio(u, alvo, atq, dano);
    if (u.hab && u.hab.impor && alvo.vivo && !alvo.cond.paralisado && atq.nome.toLowerCase().indexOf(u.hab.impor.ataque) >= 0) {   // Impor condição: Fortitude evita; falha impõe a condição por 1d4 rodadas
      const t = this.salvar(alvo, 'fort', 0);
      if (t.ok) this.msg('  ' + alvo.nome + ' resiste à ' + u.hab.impor.cond + '. [Fort ' + t.r + ' ≤ ' + t.v + ']', 'info');
      else { this.msg('  ' + alvo.nome + ' falha em Fortitude. [' + t.r + ' > ' + t.v + ']', 'erro'); if (u.hab.impor.cond === 'paralisado') this.paralisar(alvo, d(4)); }
    }
    if (u.hab && (!u.pj || u.forma)) {
      if (u.hab.drenaPV && dano > 0 && u.pv < u.pvMax) { const g = Math.min(dano, u.pvMax - u.pv); u.pv += g; this.msg('  ' + u.nome + ' suga o sangue e recupera ' + g + ' PV.', 'info'); }
      const sg = u.hab.segura;   // Constrição e Tenaz: o alvo fica Agarrado e sofre o dano do ataque no início de cada vez da criatura
      if (sg && alvo.vivo && !alvo.cond.agarrado && !u.agarrando && atq.nome.toLowerCase().indexOf(sg.ataque) >= 0 && (!sg.nat20 || r.nat === 20)) {
        alvo.cond.agarrado = { por: u.id }; alvo.mov = 0; u.agarrando = alvo.id; u.segAtq = atq;
        this.msg('  ' + alvo.nome + ' fica Agarrado por ' + u.nome + ' e sofrerá o dano de ' + atq.nome + ' no início de cada vez dele.', 'erro'); this.ev({ tipo: 'estado', id: alvo.id });
      }
    }
    if (reduziu && u.pj && u.classe === 'guerreiro' && u.nivel >= 5 && !u.cadeiaUsada && atq.modo === 'corpo') {
      const outro = this.inimigos(u).find(x => x !== alvo && this.ativo(x) && this.dist(u, x) <= atq.alcHex && this.alturaOk(atq.alcHex, this.nivel(u), this.nivel(x)));
      if (outro) { u.cadeiaUsada = true; this.msg(u.nome + ' usa Ataque em Cadeia!', 'info'); this.atacar1(u, outro, atq, {}); }
    }
    return { acertou: true, crit, dano };
  };
  /* ---- Reações: o ataque de um inimigo contra um herói pode ser interrompido por uma pergunta (antes da rolagem e depois do ataque resolvido) ---- */
  B.temReacao = u => u.reacao !== false;
  B.rodarSync = function (g) { let r = g.next(); while (!r.done) r = g.next(this.respostaAuto ? this.respostaAuto(r.value) : null); return r.value; };
  B.opcoesReacao = function (alvo, atacante, quando) {
    if (!alvo.pj || !this.ativo(alvo) || !this.temReacao(alvo) || alvo.forma || !CC.CLASSES[alvo.classe].conj) return [];
    if (quando === 'depois' && !(this.ativo(atacante) && this.dist(alvo, atacante) <= 1 && this.nivel(alvo) === this.nivel(atacante))) return [];
    const serve = id => { const m = CC.MAGIAS[id]; if (!m || m.reacao !== quando) return false; if (quando === 'antes' && alvo.cond.escudoArc && alvo.cond.escudoArc.ate === 'vez') return false; return true; };
    const op = [];
    if (this.podeConjurar0(alvo)) for (const m of this.magiasPossiveis(alvo)) if (serve(m)) op.push({ magia: m, nome: CC.MAGIAS[m].nome, desc: CC.MAGIAS[m].desc, perg: null, dados: alvo.dados });
    if (this.podeLer0(alvo) && alvo.elenco) { const vistos = {}; for (const id of alvo.elenco.inv) if (id[0] === 'S' && !vistos[id]) { vistos[id] = 1; const it = CC.itemInfo(id); if (serve(it.k)) op.push({ magia: it.k, nome: 'Pergaminho: ' + CC.MAGIAS[it.k].nome + ' (' + it.n + ' suc.)', desc: CC.MAGIAS[it.k].desc, perg: { id, s: it.n } }); } }
    return op;
  };
  B.reagir = function* (alvo, atacante, quando, atq, resultado) {
    const opcoes = this.opcoesReacao(alvo, atacante, quando); if (!opcoes.length) return false;
    const i = yield { tipo: 'reacao', quando, alvo, atacante, atq, resultado, opcoes };
    const op = (i === null || i === undefined) ? null : opcoes[i]; if (!op) return false;
    const ok = this.conjurar(alvo, op.magia, /(escudo_arcano|passo_nebuloso)/.test(op.magia) ? alvo : atacante, op.perg, { reacao: true });
    yield* this.escolhasG();
    return ok;
  };
  // escolhas que o jogador faz durante a vez dos inimigos (destino de um teleporte, por exemplo)
  B.escolhasG = function* () { while (this.escolhas && this.escolhas.length) { const req = this.escolhas[0]; const resp = yield { tipo: 'escolha', req }; this.resolverEscolha(resp); } };
  B.atacar1g = function* (u, alvo, atq, o) {
    // quem escapou com o Passo Nebuloso não é alcançado pelos ataques seguintes, a menos que o atacante volte ao alcance
    if (alvo.escapou && (this.dist(u, alvo) > atq.alcHex || !this.veAlvo(u, alvo))) return { acertou: false };
    const reag = alvo.pj && !u.pj && !(o && o.semReacao);
    if (reag) yield* this.reagir(alvo, u, 'antes', atq);
    if (this.ataqueAnulado) { this.ataqueAnulado = false; return { acertou: false }; }
    const r = yield* this.atacar1core(u, alvo, atq, o);
    this.largarArremessada(u, alvo, atq);
    if (reag) { if (alvo.cond.escudoArc && alvo.cond.escudoArc.ate === 'ataque') delete alvo.cond.escudoArc; yield* this.reagir(alvo, u, 'depois', atq, r); }
    return r;
  };
  B.atacar1 = function (u, alvo, atq, o) { return this.rodarSync(this.atacar1g(u, alvo, atq, o)); };
  /* Santuário (magia divina): quem tenta atacar o protegido faz Vontade; falhando, perde a ação. */
  B.santuarioBloqueia = function (u, alvo) {
    if (!alvo.cond.santuario || u.lado === alvo.lado) return false;
    const t = this.salvar(u, 'von');
    if (t.ok) { this.msg(u.nome + ' resiste ao Santuário de ' + alvo.nome + ' e ataca. [Vontade ' + t.r + ' ≤ ' + t.v + ']', 'info'); return false; }
    u.acao = false; this.fx('aura', alvo, null, '#fff3b0');
    this.msg(u.nome + ' tenta atacar ' + alvo.nome + ', falha no Santuário e perde a ação. [Vontade ' + t.r + ' > ' + t.v + ']', 'acerto'); return true;
  };
  B.quebrarSantuario = function (u) { if (u.cond.santuario) { delete u.cond.santuario; this.msg('O Santuário de ' + u.nome + ' se encerra: ele agiu contra um inimigo.', 'info'); } };
  B.sustentar = function (u, tipo, alvos) { this.encerrarSust(u); u.sust = { tipo, alvos: alvos.map(x => x.id) }; };
  B.encerrarSust = function (u, motivo) {
    const s = u.sust; if (!s) return; u.sust = null;
    if (s.tipo === 'arma_espiritual') u.armaEsp = null;
    else for (const id of s.alvos) { const x = this.u(id); if (x && x.cond[s.tipo]) delete x.cond[s.tipo]; }
    this.msg('A magia sustentada de ' + u.nome + ' (' + CC.MAGIAS[s.tipo].nome + ') se encerra' + (motivo ? ': ' + motivo : '') + '.', 'info');
  };

  // Ação Atacar
  B.atacarg = function* (u, alvo, atq, o) {
    o = o || {};
    if (!u.acao) return false;
    const erro = this.podeAtacar(u, alvo, atq, o); if (erro) { this.msg('Não pode atacar: ' + erro, 'info'); return false; }
    u.acao = false;
    if (u.pj) this.quebrarSantuario(u);
    if (this.santuarioBloqueia(u, alvo)) { this.checarFim(); return true; }
    if (o.concentrado) { u.concentrou = true; }
    if (o.investida) { u.cond.investida = { ate: 'proprio' }; }
    const unico = !!(o.concentrado || o.investida);   // Investida e Ataque Concentrado são um ataque só, e não se combinam com Atacar com duas armas
    if (unico && atq.duas && u.pj && !u.ajudante) atq = this.ataquesDe(u).find(q => q.modo === atq.modo && !q.duas) || atq;
    for (const q of (atq.combo && !unico ? atq.combo : [atq.combo ? atq.combo[0] : atq])) for (let i = 0; i < (unico ? 1 : q.n || 1); i++) {
      if (!this.ativo(alvo) && !(alvo.inconsciente && alvo.vivo)) break;
      if (atq.combo && this.podeAtacar(u, alvo, q, o)) break;
      yield* this.atacar1g(u, alvo, q, o);
    }
    if (atq.duas && !unico && (this.ativo(alvo) || (alvo.inconsciente && alvo.vivo))) yield* this.atacar1g(u, alvo, atq.seg, o);
    if (u.pj && atq.arma && atq.arma.recarga) u.recarregando = true;
    this.revelar(u, 'ataca');
    this.checarFim();
    return true;
  };
  B.atacar = function (u, alvo, atq, o) { return this.rodarSync(this.atacarg(u, alvo, atq, o)); };

  /* ---- dano, morte, moral ---- */
  B.danoBase = function (alvo, n, tipo, fonte) {
    if (!alvo.vivo) return false;
    const antes = alvo.pv, rest = alvo.pv - n;
    if (alvo.cond && alvo.cond.semCura === undefined) { /* nada */ }
    if (rest > 0 && alvo.dormindo && !CC.semAtributo(alvo)) { alvo.dormindo = false; alvo.inconsciente = false; delete alvo.cond.sonoGas; this.msg('  ' + alvo.nome + ' acorda ao sofrer dano.', 'info'); this.ev({ tipo: 'estado', id: alvo.id }); }
    if (rest > 0) { alvo.pv = rest; this.ev({ tipo: 'dano', id: alvo.id, n }); return false; }
    const exc = n - antes;
    alvo.pv = 0; this.ev({ tipo: 'dano', id: alvo.id, n });
    if (!alvo.pj) { this.morrer(alvo, 'cai'); return true; }
    // PJ: teste de Fortitude, reduzido pelo dano excedente
    const t = this.testeRes(alvo, alvo.res.fort - exc - (alvo.cond.doente ? 10 : 0) - (alvo.cond.fatigado ? 10 : 0) - (alvo.cond.exausto ? 20 : 0));
    if (t.ok) {
      if (alvo.classe === 'anao' && alvo.usos.duroDeMatar > 0 && !alvo.inconsciente) { alvo.usos.duroDeMatar--; alvo.pv = 1; this.fx('aura', alvo, null, '#ffd86b'); this.fx('burst', alvo, null, '#ffb84a'); this.flutuar(alvo, '⛰ Duro de Matar!', '#ffb84a'); this.msg(alvo.nome + ' passa no teste de Fortitude (' + t.r + ' ≤ ' + t.v + ') e, por Duro de Matar, continua em pé com 1 PV! (uso do dia gasto)', 'cura'); return false; }
      if (!alvo.inconsciente) { alvo.inconsciente = true; this.msg(alvo.nome + ' chega a 0 PV e fica Inconsciente (Fortitude ' + t.r + ' ≤ ' + t.v + ').', 'erro'); this.baixa(alvo); }
      else this.msg(alvo.nome + ' sofre novo dano e resiste à morte (Fortitude ' + t.r + ' ≤ ' + t.v + ').', 'erro');
      return true;
    }
    this.msg(alvo.nome + ' chega a 0 PV e MORRE (Fortitude ' + t.r + ' > ' + t.v + ').', 'morte');
    this.morrer(alvo, 'morre');
    return true;
  };
  B.danoInconsciente = function (alvo, n) { /* dano a quem já está inconsciente: novo teste */
    return this.dano(alvo, n, '', null);
  };
  B.morrer = function (u, como) {
    u.vivo = false; u.inconsciente = false; u.pv = 0;
    this.msg(u.nome + (como === 'cai' ? ' cai.' : ' morreu.'), 'morte');
    this.ev({ tipo: 'morte', id: u.id });
    this.baixa(u); if (u.sust) this.encerrarSust(u, 'o conjurador caiu');
    if (u.principal) this.msg(u.nome + ' era o personagem principal. A batalha continua; se o grupo vencer, escolherá um novo principal entre os sobreviventes.', 'morte');
  };
  B.baixa = function (u) {
    if (u.pj) return;
    const g = u.grupo; this.baixas[g] = (this.baixas[g] || 0) + 1;
    const total = this.tamGrupo[g];
    const moral = u.moral;
    if (moral === null || moral === undefined) return;
    const t1 = this.baixas[g] === 1 && !this.testouMoral[g + '1'];
    const t2 = this.baixas[g] * 2 >= total && !this.testouMoral[g + '2'];
    if (!t1 && !t2) return;
    this.testouMoral[g + (t1 ? '1' : '2')] = true;
    if (t1 && t2) this.testouMoral[g + '2'] = true;
    const t = CC.testeRes(moral);
    this.msg('Teste de moral de ' + u.nome + ' (' + (t1 ? 'primeira baixa' : 'metade do grupo') + '): ' + t.r + ' vs ' + t.v + (t.ok ? ' — resistem.' : ' — FOGEM!'), 'info');
    if (!t.ok) for (const x of this.unidades) if (!x.pj && x.grupo === g && this.ativo(x)) { x.fugiu = true; this.ev({ tipo: 'fuga', id: x.id }); }
  };
  /* ---- habilidades de classe ---- */
  B.furia = function (u) {
    if (!u.pj || u.classe !== 'meioorc' || u.cond.furia || !(u.usos.furia > 0)) return false;
    u.usos.furia--; u.cond.furia = true; u.furiaRod = 6;   // 1 minuto
    u.furiaDado = u.nivel >= 10 ? 8 : u.nivel >= 6 ? 6 : 4; delete u.cond.assustado; delete u.cond.apavorado;
    this.fx('aura', u, null, '#ff4a2a'); this.fx('burst', u, null, '#ff7a3a');
    this.msg(u.nome + ' entra em Fúria: +1d' + u.furiaDado + ' de dano corpo a corpo, CA −2, imune a medo.', 'info'); return true;
  };
  B.encerrarFuria = function (u) { if (!u.cond.furia) return false; delete u.cond.furia; this.msg(u.nome + ' encerra a Fúria.', 'info'); return true; };
  B.poder = function (u) {   // Poder Divino (Clérigo) e Poder Arcano (Mago), 10º nível: declarado antes de conjurar, sem gastar ação
    if (!u.pj || !['clerigo', 'mago'].includes(u.classe) || u.nivel < 10 || !(u.usos.poder > 0)) return false;
    u.poderAtivo = !u.poderAtivo; this.msg(u.nome + (u.poderAtivo ? ' prepara o ' + (u.classe === 'clerigo' ? 'Poder Divino' : 'Poder Arcano') + ' para a próxima conjuração.' : ' desiste do poder.'), 'info'); return true;
  };
  B.curaMaos = function (u, alvo) {
    if (!u.acao || !u.pj || u.classe !== 'paladino' || !(u.usos.curaMaos > 0) || this.dist(u, alvo) > 1) return false;
    if (/Morto-vivo|Constructo/.test(alvo.tipoTxt || '')) { this.msg('A Cura pelas Mãos não funciona em mortos-vivos nem em constructos.', 'info'); return false; }
    u.acao = false; u.usos.curaMaos--; delete alvo.cond.sangrando;
    const n = u.nivel >= 9 ? CC.rolarTxt(3, 6) + 6 : u.nivel >= 5 ? CC.rolarTxt(2, 6) + 4 : CC.rolarTxt(1, 6) + 2;
    this.fx('proj', u, alvo, '#ffe9a0'); this.fx('aura', alvo, null, '#ffe9a0');
    this.msg(u.nome + ' usa Cura pelas Mãos: ' + alvo.nome + ' recupera ' + this.curar(alvo, n) + ' PV.', 'cura'); return true;
  };
  const MINUSCULAS = [
    { id: 'min_rato', nome: 'Rato', tamanho: 'Minúsculo', ca: 14, desl_m: 9, ataques: [], minusculo: true },
    { id: 'min_lagarto', nome: 'Lagarto', tamanho: 'Minúsculo', ca: 14, desl_m: 9, ataques: [], minusculo: true }
  ];
  // Metamorfose: do 3º nível, animais Pequenos e Médios; do 6º, também Grandes e Minúsculos (exceto enxames e cardumes).
  CC.formasDruida = (nivel) => {
    nivel = nivel || 3; const tams = nivel >= 6 ? ['Pequeno', 'Médio', 'Grande'] : ['Pequeno', 'Médio'];
    const l = root.DADOS_MONSTROS.filter(m => m.grupo === 'Animais' && tams.includes(m.tamanho) && !/enxame|cardume/i.test(m.nome) && (m.ataques || []).some(a => a.bonus !== undefined));
    return nivel >= 6 ? l.concat(MINUSCULAS) : l;
  };
  B.metamorfose = function (u, animalId) {
    const def = u.pj && u.classe === 'druida' ? CC.formasDruida(u.nivel).find(m => m.id === animalId) : null;
    if (!u.acao || !u.pj || u.classe !== 'druida' || u.forma || !def || !(u.usos.metamorfose > 0)) return false;
    if (CC.soNaAgua(def.id) && !/^(agua|mar)$/.test(this.tipoCel(u.pos.q, u.pos.r) || '')) { this.msg(def.nome + ' só vive na água: o Druida precisa estar nela para assumir essa forma.', 'info'); return false; }
    // a forma ocupa o espaço do seu tamanho: precisa estar livre
    const velho = u.tamanho; u.tamanho = def.tamanho;
    const livre = this.cels(u).every(c => { const t = this.tipoCel(c.q, c.r); return t && t !== 'pedra' && this.ocupantes(c.q, c.r, u).filter(o => !(o.lado === u.lado && this.podeEntrar(u, o) && this.podeTerminar(u, [o]))).length === 0; });
    u.tamanho = velho;
    if (!livre) { this.msg('Não há espaço livre para a forma de ' + def.nome + '.', 'info'); return false; }
    const m = def.minusculo ? null : CC.criarMonstro(def, 'tmp', null);
    u.acao = false; u.usos.metamorfose--;
    u.forma = { id: def.id, nome: def.nome, ataques: m ? m.ataques : [], salvo: { caBase: u.caBase, res: u.res, tamanho: u.tamanho, deslM: u.deslM, tipoTxt: u.tipoTxt, hab: u.hab } };
    // o resto da ficha do animal: veneno, constrição, natação e escalada (o voo, os sentidos e a convocação não são usados pelo jogador)
    if (m) { u.hab = {}; for (const k of ['veneno', 'segura', 'drenaPV', 'nada', 'escala', 'dificil']) if (m.hab[k]) u.hab[k] = m.hab[k]; }
    if (m) { u.caBase = m.caBase; u.res = m.res; u.tamanho = m.tamanho; u.deslM = m.deslM; }
    else { u.caBase = 14; u.tamanho = 'Minúsculo'; u.deslM = 9; }   // Minúsculo: não ataca, CA 14, 9 m, mantém as próprias resistências
    u.tipoTxt = 'Druida (' + def.nome + ')';
    this.fx('burst', u, null, '#7acb6a'); this.fx('aura', u, null, '#a8e890');
    this.msg(u.nome + ' assume a forma de ' + def.nome + ' (CA ' + u.caBase + ', ' + u.deslM + ' m' + (m ? '' : ', não ataca') + '). Não fala nem conjura.', 'magia'); return true;
  };
  B.voltarForma = function (u) {
    if (!u.forma || u.forma.ovelha) return false; const sv = u.forma.salvo; Object.assign(u, sv); const n = u.forma.nome; u.forma = null;
    this.fx('burst', u, null, '#7acb6a');
    this.msg(u.nome + ' deixa a forma de ' + n + '.', 'info'); return true;
  };
  B.imune = function (alvo, tipo) {
    const m = /imune a ([^.]*)/i.exec(alvo.imunidades || ''); if (!m || !tipo) return false;
    const lista = m[1].toLowerCase().split(/,| e /).map(x => x.trim());
    return lista.includes(tipo.toLowerCase());
  };
  /* Resistência e vulnerabilidade (Livro do Jogador, Combate): duas resistências ao mesmo tipo não se somam, duas vulnerabilidades também não,
     e uma de cada se anulam. Cada arquivo acrescenta as suas fontes em fontesDano; a conta é feita uma vez só, aqui. */
  const FISICO = /Contus|Cortante|Perfurante/i;
  B.fontesDano = function (alvo, tipo) {
    const res = [], vul = [], c = alvo.cond;
    if (c.encharcado && /^(Frio|Elétrico)$/.test(tipo || '')) vul.push('Encharcado');
    if (c.petrificado) { if (FISICO.test(tipo || '')) res.push('Petrificado'); if (tipo === 'Trovejante') vul.push('Petrificado'); }
    return { res, vul };
  };
  B.fatorDano = function (alvo, n, tipo) {
    const f = this.fontesDano(alvo, tipo), t = (tipo || 'dano').toLowerCase(), res = f.res.length && !this.ignoraRes, vul = f.vul.length;
    if (n <= 0 || (!res && !vul)) return n;
    if (res && vul) { this.msg('  ' + alvo.nome + ' tem resistência e vulnerabilidade a ' + t + ': uma anula a outra.', 'info'); return n; }
    const m = res ? Math.max(1, Math.floor(n / 2)) : n * 2;
    this.msg('  ' + alvo.nome + (res ? ' tem resistência a ' : ' é vulnerável a ') + t + ' (' + [...new Set(res ? f.res : f.vul)].join(', ') + '): ' + n + ' → ' + m + '.', 'info'); return m;
  };
  B.dano = function (alvo, n, tipo, fonte) {
    if (alvo.cond.petrificado && /^(Necrótico|Radiante|Veneno)$/.test(tipo || '')) { this.msg('  ' + alvo.nome + ' está Petrificado: imune a dano de ' + tipo.toLowerCase() + '.', 'info'); return false; }
    if (this.imune(alvo, tipo)) { this.msg('  ' + alvo.nome + ' é imune a dano de ' + tipo.toLowerCase() + '.', 'info'); return false; }
    n = this.fatorDano(alvo, n, tipo);
    if (alvo.cond.enfeiticado && fonte && fonte.lado !== alvo.lado) { delete alvo.cond.enfeiticado; this.msg('  O encanto sobre ' + alvo.nome + ' se desfaz: ele foi ferido.', 'info'); }
    const r = this.danoBase(alvo, n, tipo, fonte);
    if (alvo.forma && !alvo.forma.ovelha && (alvo.inconsciente || !alvo.vivo)) this.voltarForma(alvo);
    return r;
  };
  B.curar = function (u, n) {
    if (!u.vivo) return 0;
    if (u.cond.semCura) { this.msg(u.nome + ' não pode recuperar PV agora.', 'info'); return 0; }
    const antes = u.pv; u.pv = Math.min(u.pvMax, u.pv + n);
    if (u.inconsciente && u.pv >= 1 && !CC.semAtributo(u)) { u.inconsciente = false; this.msg(u.nome + ' recobra a consciência.', 'info'); }
    delete u.cond.sangrando;
    this.ev({ tipo: 'cura', id: u.id, n: u.pv - antes });
    return u.pv - antes;
  };
  B.checarFim = function () {
    this.revisarInconscientes();
    if (this.fim) return;
    const pjs = this.unidades.filter(x => x.pj), mons = this.unidades.filter(x => !x.pj);
    if (!mons.some(x => this.ativo(x))) { this.fim = 'vitoria'; return; }
    const ativos = pjs.filter(x => this.ativo(x));
    if (!ativos.length) { this.fim = 'derrota'; return; }
    if (ativos.length === 1 && ativos[0].cond.enfeiticado) {   // o último aventurador de pé está Enfeitiçado: não há mais quem o liberte
      const por = this.unidades.find(x => x.id === ativos[0].cond.enfeiticado.por);
      if (por && this.ativo(por)) { this.msg(ativos[0].nome + ' é o último de pé e está Enfeitiçado por ' + por.nome + '. O grupo foi vencido.', 'erro'); this.fim = 'derrota'; }
    }
  };
  B.xpGanho = function () {
    return this.unidades.filter(x => !x.pj && (!x.vivo || x.fugiu || x.inconsciente)).reduce((s, x) => s + (x.xp || 0), 0);
  };

  /* ---- rodadas ---- */
  // A iniciativa é rolada uma única vez, no início do combate. Empate: os heróis agem primeiro.
  B.rolarIniciativa = function () {
    const a = d(6), i = d(6);
    this.ordem = (i > a) ? ['i', 'a'] : ['a', 'i'];
    this.iniciativa = { a, i };
    this.msg('Iniciativa: heróis ' + a + ', inimigos ' + i + '. ' + (this.ordem[0] === 'a' ? 'Os heróis agem primeiro.' : 'Os inimigos agem primeiro.'), 'rodada');
    return this.iniciativa;
  };
  B.iniciar = function () { this.rodada = 0; this.luzInicial(); if (!this.ordem) this.rolarIniciativa(); this.novaRodada(); };
  B.novaRodada = function () {
    this.rodada++;
    this.msg('— Rodada ' + this.rodada + ' —', 'rodada');
    for (const u of this.unidades) if (u.pos) this.molhar(u, u.pos);
    for (const u of this.unidades) if (u.cond.lento && u.cond.lento.rodadas !== undefined && --u.cond.lento.rodadas <= 0) delete u.cond.lento;
    this.idxFase = 0; this.comecarFase();
  };
  B.comecarFase = function () {
    const lado = this.ordem[this.idxFase]; this.fase = lado;
    this.verificarAgarrar();
    this.chegadaConvocados(lado);
    if (lado !== 'a') this.procurarOcultos();
    for (const u of this.unidades) {
      if (u.lado !== lado || !this.naMesa(u)) continue;
      // condições que terminam no início da vez
      delete u.cond.defesaTotal; delete u.cond.investida;
      if (u.cond.lento && u.cond.lento.ate === lado) delete u.cond.lento;
      if (u.cond.semCura && u.cond.semCura.ate === lado) delete u.cond.semCura;
      u.mov = this.deslHex(u); u.acao = !u.inconsciente && !u.cond.petrificado && !u.cond.paralisado; u.furtivoUsado = false; u.cadeiaUsada = false; u.moveu = false; u.concentrou = false; u.corrida = false;
      // Levantar-se custa metade do Deslocamento; o treinado em Acrobacia não perde movimento. Quem não se move continua no chão.
      if (u.cond.caido && !u.inconsciente && !u.cond.paralisado && !u.cond.petrificado) { if (!this.treinadoAcrobacia(u) || u.forma) u.mov = Math.floor(u.mov / 2); delete u.cond.caido; }
      u.sacou = false;
      u.ameacadoNoInicio = this.inimigos(u).some(x => this.ativo(x) && this.dist(u, x) <= 1);
      if (u.inconsciente || u.cond.paralisado) u.mov = 0;
      u.reacao = !u.cond.paralisado; delete u.cond.escudoArc; delete u.ordemAtual;
      if (u.cond.ordem) {   // Ordem: o alvo cumpre a palavra nesta vez
        const w = u.ordemAtual = u.cond.ordem; delete u.cond.ordem;
        if (w === 'pare') { u.mov = 0; u.acao = false; this.msg(u.nome + ' obedece à ordem "Pare" e fica parado.', 'info'); }
        else if (w === 'caia') { u.cond.caido = true; u.mov = 0; this.msg(u.nome + ' obedece à ordem "Caia": está no chão e não consegue se levantar nesta vez.', 'info'); }
        else if (w === 'largue') this.msg(u.nome + ' obedece à ordem "Largue" e solta o que empunha: só ataca com o corpo nesta vez.', 'info');
        else this.msg(u.nome + ' obedece à ordem "' + (w === 'fuja' ? 'Fuja' : 'Venha') + '".', 'info');
      }
      if (u.cond.cego && u.cond.cego.rodadas > 0 && --u.cond.cego.rodadas <= 0) { delete u.cond.cego; this.msg(u.nome + ' volta a enxergar.', 'info'); }
      if (u.cond.bencaoBraco && --u.cond.bencaoBraco.rodadas <= 0) delete u.cond.bencaoBraco;
      if (u.cond.bencaoFort && --u.cond.bencaoFort.rodadas <= 0) delete u.cond.bencaoFort;
    }
    for (const u of this.unidades) if (u.lado === lado && u.hab && u.hab.olhar && this.ativo(u)) this.olharPetrificante(u);
    for (const u of this.unidades) if (u.lado === lado && u.hab && u.hab.medo && this.ativo(u)) this.auraMedo(u);
    for (const u of this.unidades) if (u.lado === lado && this.ativo(u) && u.cond.repelido) this.afastar(u);
    for (const u of this.unidades) {   // Apavorado: a criatura gasta a vez fugindo da fonte do medo
      if (u.lado !== lado || !this.ativo(u) || !u.cond.apavorado) continue;
      const f = this.u(u.cond.apavorado.fonte);
      if (!f || !this.naMesa(f)) continue;
      u.ordemAtual = 'fuja'; u.ordemPor = f.id; this.msg(u.nome + ' está Apavorado e foge de ' + f.nome + '.', 'erro');
      this.cumprirOrdemMovimento(u);
    }
    this.ev({ tipo: 'fase', lado });
  };
  /* ---- Medo e paralisia (Livro dos Monstros: Aura de medo, Impor condição) ---- */
  B.assustar = function (alvo, fonte, n) {
    const f = { rodadas: n, fonte: fonte.id };
    if (alvo.cond.assustado || alvo.cond.apavorado) { delete alvo.cond.assustado; alvo.cond.apavorado = f; this.msg('  ' + alvo.nome + ' já estava Assustado e fica Apavorado por ' + n + ' rodada(s).', 'erro'); }
    else { alvo.cond.assustado = f; this.msg('  ' + alvo.nome + ' fica Assustado por ' + n + ' rodada(s).', 'erro'); }
    this.flutuar && this.flutuar(alvo, alvo.cond.apavorado ? '😱 Apavorado' : '😨 Assustado', '#c9a0ff'); this.ev({ tipo: 'estado', id: alvo.id });
  };
  B.paralisar = function (alvo, n) {
    alvo.cond.paralisado = { rodadas: n }; this.msg('  ' + alvo.nome + ' fica Paralisado por ' + n + ' rodada(s).', 'erro');
    this.flutuar && this.flutuar(alvo, '⛓ Paralisado', '#9fd0ff'); this.ev({ tipo: 'estado', id: alvo.id });
  };
  // Quem passa no teste de uma Aura de medo, de um Canto ou de um Olhar fica imune a esse poder da criatura por 1 dia (Livro dos Monstros, Lendo os Números).
  B.imunePoder = (x, u, poder) => !!(x.imunePoder && x.imunePoder[u.id + ':' + poder]);
  B.resistiuPoder = (x, u, poder) => { (x.imunePoder = x.imunePoder || {})[u.id + ':' + poder] = 1; };
  B.auraMedo = function (u) {
    const alvos = this.inimigos(u).filter(x => this.ativo(x) && this.dist(u, x) <= 4 && !this.imunePoder(x, u, 'medo'));
    if (!alvos.length) return;
    this.msg(u.nome + ' irradia a Aura de medo.', 'info');
    for (const x of alvos) {
      const t = this.salvar(x, 'von', 0, true);
      if (t.ok) this.resistiuPoder(x, u, 'medo');
      if (t.ok) this.msg('  ' + x.nome + ' resiste ao medo. [Vontade ' + t.r + ' ≤ ' + t.v + ']', 'info');
      else { this.msg('  ' + x.nome + ' não resiste. [Vontade ' + t.r + ' > ' + t.v + ']', 'erro'); this.assustar(x, u, d(4)); }
    }
  };
  B.armaEspiritual = function (u) {
    const ae = u.armaEsp, alvos = this.inimigos(u).filter(x => this.ativo(x) && this.dist(u, x) <= 10 && this.veAlvo(u, x)).sort((a, b) => this.dist(u, a) - this.dist(u, b));
    const escolhido = alvos.find(x => x.id === u.armaAlvo) || alvos[0]; delete u.armaAlvo;
    if (alvos.length) {
      const atq = { nome: 'Arma Espiritual', n: 1, bonus: u.atqBase + CC.mod(u.attr.sab), dano: Object.assign(CC.lerDano(ae.s === 1 ? '1d4 Radiante' : ae.s === 2 ? '1d6 Radiante' : '1d8 Radiante'), { tipo: 'Radiante' }), bonusDano: 0, modo: 'disparo', alcHex: 10, semFaixa: true, magica: true };
      this.fx('burst', u, null, '#fff0a0'); this.atacar1(u, escolhido, atq, {});
    }
    if (--ae.rodadas <= 0) this.encerrarSust(u, 'acabou o tempo');
  };
  B.fimVez = function (u) {  // efeitos do fim da vez de uma unidade
    if (u.sust && (!this.naMesa(u) || u.inconsciente || u.cond.paralisado || u.cond.atordoado)) this.encerrarSust(u, 'o conjurador não pode mantê-la');
    if (u.cond.sonoGas && u.vivo && --u.cond.sonoGas.rodadas <= 0) {   // Sono do gás: conta mesmo com a criatura Inconsciente
      delete u.cond.sonoGas; if (u.dormindo && u.pv > 0) { u.dormindo = false; u.inconsciente = false; this.msg(u.nome + ' acorda.', 'info'); this.ev({ tipo: 'estado', id: u.id }); }
    }
    if (u.inconsciente && this.naMesa(u)) { this.sofrerNoFim(u); u.mov = 0; u.acao = false; delete u.ordemAtual; return; }   // o fogo e o sangramento continuam em quem está Inconsciente
    if (!this.naMesa(u)) return;
    for (const k of ['paralisado', 'assustado', 'apavorado', 'repelido']) {   // condições com duração em rodadas, contadas no fim da vez de quem as sofre
      const c = u.cond[k]; if (c && typeof c === 'object' && --c.rodadas <= 0) { delete u.cond[k]; this.msg(u.nome + ' deixa de estar ' + k.charAt(0).toUpperCase() + k.slice(1) + '.', 'info'); this.ev({ tipo: 'estado', id: u.id }); }
    }
    if (u.armaEsp) this.armaEspiritual(u);
    if (u.sust && u.sust.rod !== undefined && --u.sust.rod <= 0) this.encerrarSust(u, 'acabou o tempo');
    if (u.cond.invisivel && u.cond.invisivel.visivel) { u.cond.invisivel.visivel = false; u.cond.oculto = true; this.msg(u.nome + ' some de novo (Invisibilidade).', 'info'); this.ev({ tipo: 'oculto', id: u.id, v: true }); }
    else if (!u.pj && u.cond.oculto && !u.cond.invisivel && this.observadores(u).length) this.revelar(u, 'termina a vez à vista');
    if (u.cond.preso && u.cond.preso.teia) { const t = this.salvar(u, 'fort', 0); if (t.ok) { delete u.cond.preso; this.msg(u.nome + ' se solta da teia. [Fort ' + t.r + ' ≤ ' + t.v + ']', 'info'); } else this.msg(u.nome + ' continua preso na teia. [Fort ' + t.r + ' > ' + t.v + ']', 'info'); }
    this.molhar(u, u.pos);
    this.sofrerNoFim(u);
    if (u.cond.furia && --u.furiaRod <= 0) this.encerrarFuria(u);   // dura 1 minuto: 6 rodadas
    u.mov = 0; u.acao = false; delete u.ordemAtual;
  };
  B.sofrerNoFim = function (u) {
    if (u.cond.encharcado && u.cond.emChamas) { delete u.cond.emChamas; this.msg(u.nome + ' está Encharcado e o fogo se apaga.', 'info'); }
    if (u.cond.emChamas) { const n = d(6); this.msg(u.nome + ' queima: ' + n + ' de fogo.', 'erro'); this.dano(u, n, 'Fogo', null); }
    if (u.cond.sangrando && u.vivo) { const sg = +u.cond.sangrando || 1; this.msg(u.nome + ' sangra: ' + sg + ' PV.', 'erro'); this.dano(u, sg, '', null); }
  };
  /* Inconsciente (Livro do Jogador, Condições): larga o que segura e fica Caído. Quem voa por conta própria cai. */
  B.revisarInconscientes = function () {
    for (const u of this.unidades) {
      if (!u.inconsciente || !this.naMesa(u)) { u.desmaiou = false; continue; }
      if (u.desmaiou) continue;
      u.desmaiou = true; u.mov = 0; u.acao = false; u.reacao = false; u.cond.caido = true; delete u.cond.defesaTotal;
      if (u.agarrando) this.soltar(u);
      if ((!u.pj || (u.elenco && !u.forma)) && !u.ajudante && !u.desarmado) for (let i = 0, a; i < 2 && (a = this.armaDe(u)); i++) {
        if (u.pj && ((u.equip.maldito || []).length)) break;
        this.largarArma(u); this.msg('  ' + u.nome + ' larga ' + a.nome + '.', 'info'); if (!u.pj) break;
      }
      delete u.cond.tapete;   // cai do tapete, a 1 m do chão
      if (u.alto && !u.cond.levita && !u.cond.nevoa && this.quedaIlesa && this.quedaIlesa(u, 6)) { u.alto = false; this.msg('  ' + u.nome + ' cai de 9 m sem se ferir (item encantado).', 'info'); }
      else if (u.alto && !u.cond.levita && !u.cond.nevoa) {
        u.alto = false; const n = CC.rolarTxt(3, 6); this.msg('  ' + u.nome + ' cai de 9 m: ' + n + ' de dano.', u.pj ? 'erro' : 'acerto'); this.dano(u, n, 'Contusão', null);
      }
      this.ev({ tipo: 'estado', id: u.id });
    }
  };
  B.fimFase = function () {
    const lado = this.fase;
    for (const u of this.unidades) if (u.lado === lado) this.fimVez(u);
    this.checarFim();
    if (this.fim) return;
    this.idxFase++;
    if (this.idxFase >= 2) this.novaRodada(); else this.comecarFase();
  };

  /* ---- ações especiais ---- */
  B.recarregar = function (u) {
    if (!u.acao || !u.recarregando) return false;
    u.acao = false; u.recarregando = false; this.fx('aura', u, null, '#d8d8c0'); this.msg(u.nome + ' recarrega a besta.', 'info'); return true;
  };
  B.defesaTotal = function (u) { if (!u.acao) return false; u.acao = false; u.cond.defesaTotal = true; this.fx('aura', u, null, '#8ab4ff'); this.msg(u.nome + ' assume Defesa total.', 'info'); return true; };
  B.motivoNaoCorrer = function (u) {
    return !u.acao ? 'sem ação disponível' : u.corrida ? 'já correu nesta vez' : u.cond.lento ? 'está Lento' : u.ameacadoNoInicio ? 'começou a vez com inimigo adjacente' : '';
  };
  B.correr = function (u) {
    // Livro do Jogador: a ação vira um segundo movimento, antes ou depois de andar. Só o inimigo adjacente no início da vez impede.
    const m = this.motivoNaoCorrer(u); if (m) { if (u.acao) this.msg(u.nome + ' não pode correr: ' + m + '.', 'info'); return false; }
    u.acao = false; u.mov += this.deslHex(u); u.corrida = true; this.fx('aura', u, null, '#c8b88a'); this.msg(u.nome + ' corre: mais ' + this.deslHex(u) + ' hex de movimento.', 'info'); return true;
  };
  B.rolarAoChao = function (u) {
    if (!u.acao || !u.cond.emChamas) return false;
    u.acao = false; delete u.cond.emChamas; u.cond.caido = true; this.fx('burst', u, null, '#ff9a4a'); this.msg(u.nome + ' rola no chão e apaga o fogo, mas fica Caído.', 'info'); return true;
  };
  // Células de onde uma Investida pode terminar contra um alvo, com o ponto de partida do trecho reto
  /* Investida: o corpo todo percorre 4 hexágonos em linha reta e termina adjacente ao alvo, na direção dele. Vale para criaturas de qualquer tamanho. */
  B.investidaPara = function (u, alvo) {
    if (u.moveu || !u.acao) return [];
    const al = this.alcance(u), res = [], voa = !!u.alto, ac = this.cels(alvo), alc = u.pj && !u.forma ? Math.max(1, Math.min(2, this.alcanceCorpo(u))) : 1;   // com arma de 3 m, a corrida pode terminar a 3 m do alvo
    if (!voa && !this.alturaOk(this.alcanceCorpo(u), this.nivel(u), this.nivel(alvo))) return [];
    const livre = (pos, s) => this.cels(u, pos).every(c => {
      const t = this.tipoCel(c.q, c.r); if (!t || (!voa && (t === 'pedra' || t === 'lama' || t === 'agua' || t === 'mar'))) return false;
      const o = this.quemOcupa(c.q, c.r, u); return !o || (s > 0 && s < 4 && o.lado === u.lado);
    });
    for (const [k, no] of al) {
      const df = this.distPonto2(u, no.pos, alvo); if (df < 1 || df > alc) continue;
      if (voa && !alvo.alto && this.nivelPos(u, no.pos) !== this.nivel(alvo)) continue;   // quem voa pousa na altura do alvo
      for (const [dq, dr] of DIRS) {
        if (!this.cels(u, no.pos).some(c => ac.some(x => x.q === c.q + df * dq && x.r === c.r + df * dr))) continue;   // a linha aponta para o alvo
        const ini = { q: no.pos.q - 4 * dq, r: no.pos.r - 4 * dr }, ni = al.get(K(ini.q, ini.r));
        if (!ni || ni.custo + 4 > u.mov) continue;
        let ok = true;
        for (let st = 0; st <= 4 && ok; st++) ok = livre({ q: ini.q + st * dq, r: ini.r + st * dr }, st);
        if (ok) res.push({ fim: { q: no.pos.q, r: no.pos.r }, ini, custo: ni.custo + 4, dist: df });
      }
    }
    return res;
  };
  B.investir = function (u, alvo, atq, escolha) { return this.rodarSync(this.investirg(u, alvo, atq, escolha)); };
  B.investirg = function* (u, alvo, atq, escolha) {
    // move em linha reta e ataca com +2 de dano; CA −2 até a próxima vez
    const via = this.alcance(u).get(K(escolha.ini.q, escolha.ini.r));
    if (!via) return false;
    const cam = this.caminho(via).concat([1, 2, 3, 4].map(s => ({ q: escolha.ini.q + s * (escolha.fim.q - escolha.ini.q) / 4, r: escolha.ini.r + s * (escolha.fim.r - escolha.ini.r) / 4 })));
    this.ev({ tipo: 'mover', id: u.id, caminho: cam });
    u.mov -= escolha.custo; u.pos = { q: escolha.fim.q, r: escolha.fim.r }; u.moveu = true; this.revisarOcultos(u.lado === 'a' ? 'i' : 'a');
    this.msg(u.nome + ' investe contra ' + alvo.nome + '!', 'info');
    if (!!alvo.alto !== !!u.alto) {   // só chega aqui quem voa (podeAtacar barra os demais): termina a investida na altura do alvo
      u.alto = !!alvo.alto; this.msg('  ' + u.nome + (u.alto ? ' sobe' : ' mergulha e pousa') + ' ao investir.', 'info'); this.ev({ tipo: 'estado', id: u.id });
    }
    return yield* this.atacarg(u, alvo, atq, { investida: true });
  };

  /* ---- habilidades de criaturas ---- */
  /* Doença (Livro dos Monstros): o ataque que acerta pode contagiar; o alvo testa Fortitude com a penalidade da doença e, falhando, fica Doente.
     Licantropia (Livro do Mestre): mordida em forma animal ou híbrida que causa dano; Fortitude −10; falhando, o personagem é infectado e nada sente até a primeira lua cheia. */
  B.contagio = function (u, alvo, atq, dano) {
    const dh = this.semDoenca && alvo.pj ? null : u.hab.doenca;   // Afastar a Praga: o grupo está imune
    if (dh && !alvo.cond.doente && (!dh.ataque || atq.nome.toLowerCase().indexOf(dh.ataque.toLowerCase()) >= 0)) {
      this.fx('burst', alvo, null, '#8a9a3a');
      const t = this.salvar(alvo, 'fort', dh.fort);
      if (t.ok) this.msg('  ' + alvo.nome + ' resiste ao contágio (' + dh.nome + '). [Fort ' + t.r + ' ≤ ' + t.v + ']', 'info');
      else { alvo.cond.doente = { nome: dh.nome, dias: CC.rolarTxt(...dh.dur.split('d').map(Number)), efeito: dh.efeito }; CC.efeitoDoenca(alvo.cond, dh); this.msg('  ' + alvo.nome + ' contrai ' + dh.nome + ' e fica Doente: Fortitude −10, testes de perícia com Desvantagem, sem descanso para recuperar PV. [Fort ' + t.r + ' > ' + t.v + ']', 'erro'); this.ev({ tipo: 'estado', id: alvo.id }); }
    }
    if (u.hab.licantropia && atq.nome === 'Mordida' && u.aspecto !== 'humana' && dano > 0 && !alvo.licantropia) {
      const t = this.salvar(alvo, 'fort', -10);
      if (t.ok) this.msg('  ' + alvo.nome + ' resiste à maldição da mordida. [Fort ' + t.r + ' ≤ ' + t.v + ']', 'info');
      else { alvo.licantropia = { tipo: 'Homem-rato' }; this.fx('burst', alvo, null, '#7a2a2a'); this.msg('  ' + alvo.nome + ' é infectado com Licantropia (Homem-rato): não sente nada até a primeira lua cheia. [Fort ' + t.r + ' > ' + t.v + ']', 'erro'); this.ev({ tipo: 'estado', id: alvo.id }); }
    }
  };
  /* Convocação (Livro dos Monstros): ação; as convocadas chegam no início da vez seguinte da criatura, a até 9 m dela, obedecem, ficam até o fim do encontro e não convocam. */
  const pl = (nome, n) => n > 1 ? nome.split(' ').map(w => w + 's').join(' ') : nome;
  B.convocar = function (u) {
    if (!u.hab || !u.hab.convocacao || !u.acao || !(u.usosConv > 0) || u.convocando || !u.convocaId) return false;
    const def = (root.DADOS_MONSTROS || []).find(x => x.id === u.convocaId); if (!def) return false;
    u.acao = false; u.usosConv--;
    const n = CC.rolarTxt(2, 6); u.convocando = { n, id: u.convocaId };
    this.fx('aura', u, null, '#c9b27a'); this.fx('burst', u, null, '#c9b27a');
    this.msg(u.nome + ' assobia e convoca ' + n + ' ' + pl(def.nome, n) + ' (2d6). Chegam no início da vez seguinte dele, a até 9 m.', 'info');
    this.ev({ tipo: 'estado', id: u.id }); return true;
  };
  B.chegadaConvocados = function (lado) {
    for (const u of this.unidades.slice()) {
      if (u.lado !== lado || !u.convocando || !this.naMesa(u)) continue;
      const cv = u.convocando; delete u.convocando;
      const def = (root.DADOS_MONSTROS || []).find(x => x.id === cv.id); if (!def) continue;
      const livres = [];
      for (const [k, c] of this.mapa.cel) {
        if (c.t === 'pedra' || this.quemOcupa(c.q, c.r) || this.distPonto(u, c) > 6) continue;
        const ini = this.inimigos(u).filter(x => this.ativo(x)), de = ini.length ? Math.min(...ini.map(x => this.distPonto(x, c))) : 0;
        livres.push({ q: c.q, r: c.r, de, sorte: Math.random() });
      }
      livres.sort((a, b) => a.de - b.de || a.sorte - b.sorte);
      const n = Math.min(cv.n, livres.length); let ja = this.unidades.filter(x => x.monstroId === cv.id).length;
      for (let i = 0; i < n; i++) {
        const m = CC.criarMonstro(def, 'c' + (++this.contConv || (this.contConv = 1)) + '_' + u.id, { q: livres[i].q, r: livres[i].r });
        m.nome = def.nome + ' ' + (++ja); m.convocado = true; m.lado = u.lado; m.mov = 0; m.acao = false;
        this.unidades.push(m); this.tamGrupo[m.grupo] = (this.tamGrupo[m.grupo] || 0) + 1;
        this.fx('burst', m, null, '#c9b27a');
      }
      this.msg(n + ' ' + pl(def.nome, n) + ' chegam' + (n < cv.n ? ' (faltou espaço para ' + (cv.n - n) + ')' : '') + ' e obedecem a ' + u.nome + '.', 'info');
    }
  };
  B.mudarAspecto = function (u, para) {   // Mudança de forma do Homem-rato: humana, híbrida ou rato
    if (!u.aspecto || !u.acao || u.aspecto === para) return false;
    u.acao = false; u.aspecto = para;
    const NOME = { humana: 'a forma humana, que luta com arma', hibrida: 'a forma híbrida, magra, de focinho pontudo e cauda pelada', rato: 'a forma de rato gigante' };
    this.msg(u.nome + ' assume ' + NOME[para] + '.', 'info'); this.fx('burst', u, null, '#7a6a4a'); this.ev({ tipo: 'estado', id: u.id }); return true;
  };
  B.envenenar = function (u, alvo, v) {
    if (alvo.imuneVeneno) { this.msg('  ' + alvo.nome + ' ignora o veneno (Neutralizar Veneno).', 'info'); return; }
    this.fx('burst', alvo, null, '#6acb4a');
    const t = this.salvar(alvo, 'fort', v.fort), n = CC.rolarTxt(...v.dano.split('d').map(Number));
    if (t.ok) { const m = Math.floor(n / 2); this.msg('  ' + alvo.nome + ' resiste ao veneno (' + v.nome + ') e sofre metade: ' + m + '. [Fort ' + t.r + ' ≤ ' + t.v + ']', 'info'); if (m) this.dano(alvo, m, 'Veneno', u); }
    else { alvo.cond.envenenado = true; this.msg('  ' + alvo.nome + ' fica Envenenado (' + v.nome + ') e sofre ' + n + '. [Fort ' + t.r + ' > ' + t.v + ']', 'erro'); this.dano(alvo, n, 'Veneno', u); }
  };
  // Teia: ataque à distância de 9 m com o maior bônus; acertando, o alvo fica Preso
  B.teia = function (u, alvo) {
    if (!u.acao || !u.hab.teia) return false;
    const bonus = Math.max(...u.ataques.map(a => a.bonus)), atq = { nome: 'Teia', modo: 'disparo', alcHex: 6, bonus };
    if (this.dist(u, alvo) > 6 || !this.veAlvo(u, alvo)) return false;
    u.acao = false;
    const v = this.vantagens(u, alvo, atq), adv = v.adv.length > 0, dis = v.dis.length > 0, r = this.d20(adv && !dis, dis && !adv);
    const total = r.nat + bonus + this.modAltura(u, alvo), ca = this.ca(alvo, u), acerta = r.nat === 20 || (r.nat !== 1 && total >= ca);
    this.ev({ tipo: 'ataque', de: u.id, para: alvo.id, acertou: acerta, modo: 'disparo' });
    if (acerta) { alvo.cond.preso = { teia: true }; this.msg(u.nome + ' lança Teia em ' + alvo.nome + ' e acerta: ' + alvo.nome + ' fica Preso. [d20 ' + r.rolls.join('/') + '+' + bonus + '=' + total + ' vs CA ' + ca + ']', 'acerto'); }
    else this.msg(u.nome + ' lança Teia em ' + alvo.nome + ' e erra. [d20 ' + r.rolls.join('/') + '+' + bonus + '=' + total + ' vs CA ' + ca + ']', 'erro');
    return true;
  };
  // Escapar: Atletismo ou Acrobacia contra a CD da condição Preso
  B.escapar = function (u) {
    if (!u.acao || !u.cond.preso) return false;
    u.acao = false;
    const pr = u.cond.preso;
    if (pr && pr.res) { const t = this.salvar(u, pr.res); if (t.ok) { delete u.cond.preso; this.msg(u.nome + ' se liberta. [' + t.r + ' ≤ ' + t.v + ']', 'info'); } else this.msg(u.nome + ' continua Preso. [' + t.r + ' > ' + t.v + ']', 'erro'); return true; }
    const per = u.pj && !u.ajudante && u.attr ? ['Atletismo', 'Acrobacia'].sort((a, b) => CC.bonusPericia(u, b) - CC.bonusPericia(u, a))[0] : null, bonus = per ? CC.bonusPericia(u, per) : 0;
    const oQue = pr.teia || pr.teiaMagica ? ' da teia' : pr.grilhao ? ' dos grilhões' : ' do que o prendia';
    const cd = (pr && pr.cd) || 12, ds = per ? this.modoPericia(u, per) : '', t = this.osvald(u, this.rolar3d6(ds) + bonus, cd, ds, bonus);
    if (t >= cd) { delete u.cond.preso; this.fx('burst', u, null, '#f4f4ff'); this.msg(u.nome + ' se livra' + oQue + '. [' + (per || '3d6') + ' ' + t + ' vs CD ' + cd + ']', 'info'); }
    else this.msg(u.nome + ' se debate e continua Preso. [' + (per || '3d6') + ' ' + t + ' vs CD ' + cd + ']', 'erro');
    return true;
  };
  // Olhar petrificante: no início da vez da criatura, inimigos a 9 m que a veem testam Fortitude
  B.olharPetrificante = function (u) {
    for (const x of this.unidades) {
      if (x.lado === u.lado || !this.naMesa(x) || x.cond.petrificado) continue;
      if (this.dist(u, x) > 6 || !this.veAlvo(u, x) || x.inconsciente || x.cond.cego || this.imunePoder(x, u, 'petrificante')) continue;
      if (x.cond.desviaOlhar) { this.msg('  ' + x.nome + ' desvia o olhar de ' + u.nome + '.', 'info'); continue; }
      if (this.temEspelho(x)) { this.msg('  ' + x.nome + ' acompanha ' + u.nome + ' pelo reflexo no espelho e não sofre o olhar.', 'info'); continue; }
      this.fx('raio', u, x, '#c8d8b0');
      const t = this.salvar(x, 'fort', 0);
      if (t.ok) { this.resistiuPoder(x, u, 'petrificante'); this.msg(x.nome + ' resiste ao olhar de ' + u.nome + '. [Fort ' + t.r + ' ≤ ' + t.v + ']', 'info'); continue; }
      if (x.cond.lento) { x.cond.petrificado = true; x.acao = false; x.mov = 0; delete x.cond.oculto; this.msg(x.nome + ' falha e é PETRIFICADO pelo olhar de ' + u.nome + '! [Fort ' + t.r + ' > ' + t.v + ']', 'morte'); this.ev({ tipo: 'estado', id: x.id }); }
      else { const n = CC.d(4); x.cond.lento = { rodadas: n }; x.mov = this.deslHex(x); this.msg(x.nome + ' falha e fica Lento por ' + n + ' rodada(s) sob o olhar de ' + u.nome + '. [Fort ' + t.r + ' > ' + t.v + ']', 'erro'); }
    }
    this.checarFim();
  };
  B.desviarOlhar = function (u, v) { u.cond.desviaOlhar = v; if (!v) delete u.cond.desviaOlhar; this.msg(u.nome + (v ? ' passa a desviar o olhar (ataca com Desvantagem).' : ' volta a encarar o inimigo.'), 'info'); };

  /* ---- Manobras (Livro do Jogador, Combate): ataque contra ataque, sem dano ---- */
  B.bonusManobra = function (u) {   // bônus de ataque + o maior entre Força e Destreza; bônus de arma específica não entram
    if (u.pj && !u.forma) return u.atqBase + (u.cond.bencaoBraco ? u.cond.bencaoBraco.valor : 0) + Math.max(CC.mod(u.attr.for), CC.mod(u.attr.des));
    const l = (u.forma ? u.forma.ataques : u.ataques || []).map(a => a.bonus || 0);
    return l.length ? Math.max.apply(null, l) : 0;
  };
  B.bonusDisputa = function (a, b) {   // [bônus de a, bônus de b]: quem é maior soma 2 por categoria de diferença
    const dt = this.tamIdx(a) - this.tamIdx(b);
    return [this.bonusManobra(a) + (dt > 0 ? 2 * dt : 0), this.bonusManobra(b) + (dt < 0 ? -2 * dt : 0)];
  };
  // As condições valem para as manobras como para os ataques corpo a corpo: Vantagem e Desvantagem de quem age e +2 de flanco. O alvo rola sem elas.
  B.modoDisputa = function (a, b) {
    const seg = a.cond.agarrado, livrar = seg && seg.por === b.id; if (livrar) delete a.cond.agarrado;   // para Livrar-se, a própria pegada não pesa duas vezes
    let v; try { v = this.vantagens(a, b, { nome: 'Manobra', modo: 'corpo', alcHex: 1 }); } finally { if (livrar) a.cond.agarrado = seg; }
    const adv = v.adv.length > 0, dis = v.dis.length > 0;
    return { adv: adv && !dis, dis: dis && !adv, flanco: this.flanqueado(a, b) ? 2 : 0 };
  };
  B.disputa = function (a, b) {   // ataque contra ataque; empate vale o resultado de b (o alvo)
    const md = this.modoDisputa(a, b); let [ba, bb] = this.bonusDisputa(a, b); ba += md.flanco;
    const ra = this.d20(md.adv, md.dis), rb = this.d20(false, false);
    const ta = ra.nat + ba, tb = rb.nat + bb;
    return { venceu: ta > tb, ta, tb, txt: '[' + a.nome + ' ' + ra.rolls.join('/') + (md.adv ? ' (Vantagem)' : md.dis ? ' (Desvantagem)' : '') + (ba >= 0 ? '+' : '') + ba + ' = ' + ta + ' contra ' + b.nome + ' ' + rb.nat + (bb >= 0 ? '+' : '') + bb + ' = ' + tb + ']' };
  };
  B.chanceDisputa = function (a, b) {   // probabilidade de a vencer
    const md = this.modoDisputa(a, b); let [ba, bb] = this.bonusDisputa(a, b), w = 0; ba += md.flanco;
    const peso = x => md.adv ? (2 * x - 1) / 400 : md.dis ? (41 - 2 * x) / 400 : 1 / 20;   // chance de o d20 (ou o par de d20) dar x
    for (let x = 1; x <= 20; x++) for (let y = 1; y <= 20; y++) if (x + ba > y + bb) w += peso(x) / 20;
    return w;
  };
  B.maoLivre = function (u) {   // Agarrar exige uma mão livre
    if (!u.pj || u.forma) return !u.forma;
    const q = u.equip, a = q.arma !== 'desarmado' ? CC.ARMAS[q.arma] : null;
    if (a && a.mao === 2) return false;
    return !(a && q.esc !== 'nenhum') && !(q.arma2 && q.esc !== 'nenhum') && !(a && q.arma2);
  };
  B.armaDe = function (x) {   // arma que pode cair: {id, nome} ou null
    if (x.pj && !x.forma) { const id = x.equip.arma !== 'desarmado' ? x.equip.arma : x.equip.arma2; return id ? { id, nome: CC.ARMAS[id].nome } : null; }
    if (x.pj) return null;
    const a = (x.ataques || []).find(q => ARMA_RX.test(q.nome)); return a ? { id: null, nome: a.nome } : null;
  };
  B.destinoEmpurrao = function (u, alvo) {   // hexágono para onde o alvo recua 3 m: o oposto ao atacante, ou um dos dois vizinhos dele
    const c1 = this.centro(u), c2 = this.centro(alvo), pl = c => ({ x: c.q + c.r / 2, y: c.r * Math.sqrt(3) / 2 });
    const a = pl(c1), b = pl(c2), vx = b.x - a.x, vy = b.y - a.y, nv = Math.hypot(vx, vy) || 1;
    const dirs = DIRS.map(([dq, dr]) => { const p = pl({ q: dq, r: dr }); return { dq, dr, s: (p.x * vx + p.y * vy) / (nv * Math.hypot(p.x, p.y)) }; }).filter(d => d.s > 0.4).sort((m, n) => n.s - m.s);
    for (const d of dirs) {
      const np = { q: alvo.pos.q + d.dq, r: alvo.pos.r + d.dr };
      const h = alvo.alto ? 0 : this.nivelPos(alvo, np);   // do chão ninguém é empurrado para cima de uma plataforma
      const livre = this.cels(alvo, np).every(c => this.tipoCel(c.q, c.r) && this.ocupantes(c.q, c.r, alvo).length === 0) && (alvo.alto || h === 0 || (h === 2 && this.nivel(alvo) === 2));
      if (livre) return np;
    }
    return null;
  };
  // Recuo de n hexágonos: para na borda da plataforma de onde cai, ou quando não há mais espaço livre. Devolve quantos hexágonos recuou.
  B.empurrarPara = function (u, alvo, n) {
    const h = this.nivel(alvo), cam = [{ q: alvo.pos.q, r: alvo.pos.r }];
    for (let i = 0; i < n; i++) { const dest = this.destinoEmpurrao(u, alvo); if (!dest) break; alvo.pos = dest; cam.push(dest); if (this.nivel(alvo) !== h || (this.armadilhaEm && this.cels(alvo).some(c => this.armadilhaEm(c.q, c.r)))) break; }
    if (cam.length > 1) this.ev({ tipo: 'mover', id: alvo.id, caminho: cam });
    this.queda(alvo, h); return cam.length - 1;
  };
  B.podeManobra = function (u, alvo, tipo) {
    if (!u.acao) return 'sem ação';
    if (!this.ativo(u) || u.cond.petrificado) return 'não pode agir';
    if (alvo.lado === u.lado || !this.ativo(alvo) && !(alvo.inconsciente && alvo.vivo && alvo.pos)) return 'alvo inválido';
    if (alvo.cond.petrificado) return 'o alvo é de pedra';
    const e = this.podeAtacar(u, alvo, { modo: 'corpo', alcHex: 1 }); if (e) return e;
    if (this.tamIdx(alvo) - this.tamIdx(u) >= 2) return 'o alvo é grande demais (duas categorias ou mais)';
    if (tipo === 'empurrar' && !this.destinoEmpurrao(u, alvo)) return 'não há espaço livre atrás do alvo';
    if (tipo === 'derrubar' && alvo.cond.caido) return 'o alvo já está Caído';
    if (tipo === 'agarrar') { if (alvo.cond.agarrado) return 'o alvo já está Agarrado'; if (u.agarrando) return 'já está agarrando alguém'; if (!this.maoLivre(u)) return 'exige uma mão livre'; }
    if (tipo === 'desarmar' && !this.armaDe(alvo)) return 'o alvo não empunha arma';
    return null;
  };
  B.manobra = function (u, alvo, tipo) {
    const erro = this.podeManobra(u, alvo, tipo); if (erro) { this.msg('Não pode fazer a manobra: ' + erro, 'info'); return false; }
    u.acao = false;
    if (u.pj) this.quebrarSantuario(u);
    if (this.santuarioBloqueia(u, alvo)) { this.checarFim(); return true; }
    const NOME = { empurrar: 'Empurrar', derrubar: 'Derrubar', agarrar: 'Agarrar', desarmar: 'Desarmar' };
    const auto = alvo.inconsciente || alvo.cond.paralisado;
    const d = auto ? { venceu: true, txt: '[o alvo não resiste]' } : this.disputa(u, alvo);
    this.ev({ tipo: 'ataque', de: u.id, para: alvo.id, acertou: d.venceu, modo: 'corpo' });
    if (!d.venceu) { this.msg(u.nome + ' tenta ' + NOME[tipo] + ' ' + alvo.nome + ' e falha. ' + d.txt, 'erro'); this.revelar(u, 'ataca'); this.checarFim(); return true; }
    if (tipo === 'empurrar') {
      const m = this.empurrarPara(u, alvo, 2);
      this.msg(u.nome + ' empurra ' + alvo.nome + ' ' + (m * 1.5).toString().replace('.', ',') + ' m para trás' + (m < 2 ? ' (não há espaço para mais)' : '') + '. ' + d.txt, 'acerto');
    } else if (tipo === 'derrubar') {
      alvo.cond.caido = true; this.fx('burst', alvo, null, '#d8c8a0');
      this.msg(u.nome + ' derruba ' + alvo.nome + ': ele fica Caído. ' + d.txt, 'acerto');
    } else if (tipo === 'agarrar') {
      const cheio = this.deslHex(u);
      alvo.cond.agarrado = { por: u.id }; alvo.mov = 0; u.agarrando = alvo.id;
      if (this.tamIdx(alvo) === this.tamIdx(u)) u.mov = Math.min(u.mov, Math.max(0, this.deslHex(u) - (cheio - u.mov)));   // mesmo tamanho: arrasta com metade do Deslocamento
      this.msg(u.nome + ' agarra ' + alvo.nome + ': ele fica Agarrado. ' + d.txt, 'acerto');
    } else {
      const arma = this.largarArma(alvo);
      this.msg(u.nome + ' desarma ' + alvo.nome + ': ' + arma.nome + ' cai no chão, no espaço dele. ' + d.txt, 'acerto');
    }
    this.verificarAgarrar();
    this.revelar(u, 'ataca'); this.checarFim();
    return true;
  };
  B.largarArma = function (alvo) {   // a arma cai no espaço de quem a solta; devolve a arma
    const arma = this.armaDe(alvo); if (!arma) return null;
    const q = alvo.equip, pos = { q: alvo.pos.q, r: alvo.pos.r }, chave = alvo.pj && q ? (q.arma !== 'desarmado' ? q.arma : q.arma2) : null;
    if (alvo.pj) { if (q.arma !== 'desarmado') q.arma = 'desarmado'; else q.arma2 = null; CC.recalcular(alvo); if (alvo.guardado) alvo.guardado = null; else if (alvo.elenco) sincEquip(alvo); alvo.recarregando = false; }
    else { alvo.desarmado = true; alvo.ataquesOrig = alvo.ataques; alvo.ataques = alvo.ataques.map(a => ARMA_RX.test(a.nome) ? { nome: 'Ataque desarmado', n: a.n, bonus: a.bonus, dano: { n: 1, f: 3, bonus: 0, tipo: 'Contusão' }, alcM: a.alcM } : a); }
    (this.chao = this.chao || []).push({ q: pos.q, r: pos.r, id: chave || arma.id, nome: arma.nome, de: alvo.id });
    return arma;
  };
  B.soltar = function (u, msg) {
    const antes = this.deslHex(u), t = u.agarrando && this.u(u.agarrando); u.agarrando = null; u.segAtq = null;
    if (u.mov > 0 && !u.moveu && this.naMesa(u)) u.mov += Math.max(0, this.deslHex(u) - antes);   // solto antes de andar, recupera o Deslocamento inteiro
    if (t && t.cond.agarrado) { delete t.cond.agarrado; if (msg !== false) this.msg(u.nome + ' solta ' + t.nome + '.', 'info'); }
  };
  B.verificarAgarrar = function () {   // quem segura precisa estar ativo e adjacente
    for (const x of this.unidades) {
      if (!x.cond.agarrado) continue;
      const h = this.u(x.cond.agarrado.por);
      if (!h || !this.ativo(h) || this.dist(h, x) > 1) { delete x.cond.agarrado; if (h) h.agarrando = null; this.msg(x.nome + ' não está mais Agarrado.', 'info'); }
    }
  };
  B.livrarSe = function (u) {
    if (!u.acao || !u.cond.agarrado) return false;
    const h = this.u(u.cond.agarrado.por); u.acao = false;
    if (!h) { delete u.cond.agarrado; return true; }
    const d = this.disputa(u, h);
    if (d.venceu) { delete u.cond.agarrado; h.agarrando = null; this.fx('burst', u, null, '#f4f4ff'); this.msg(u.nome + ' se livra de ' + h.nome + '. ' + d.txt, 'info'); }
    else this.msg(u.nome + ' tenta se livrar de ' + h.nome + ' e continua Agarrado. ' + d.txt, 'erro');
    return true;
  };
  B.largarArremessada = function (u, alvo, atq) {   // a arma arremessada sai da mão e cai no espaço do alvo, acertando ou não
    if (!u.pj || u.forma || atq.modo !== 'arremesso' || !atq.armaId) return;
    const q = u.equip; if (q.arma === atq.armaId) q.arma = 'desarmado'; else if (q.arma2 === atq.armaId) q.arma2 = null; else return;
    CC.recalcular(u); if (u.elenco) sincEquip(u);
    (this.chao = this.chao || []).push({ q: alvo.pos.q, r: alvo.pos.r, id: atq.armaId, nome: CC.ARMAS[atq.armaId].nome, de: u.id, arremessada: true });
    this.msg('  ' + CC.ARMAS[atq.armaId].nome + ' cai no espaço de ' + alvo.nome + '.', 'info');
  };
  B.recuperarArmaMonstro = function (u) {   // o monstro desarmado quer a própria arma de volta: apanha onde caiu, por metade do Deslocamento
    if (!u.desarmado || u.cond.agarrado || u.cond.caido) return;
    const item = (this.chao || []).find(i => i.de === u.id && !i.id); if (!item) return;
    const custo = Math.ceil(this.deslHex(u) / 2);
    let aqui = this.cels(u).some(c => c.q === item.q && c.r === item.r);
    if (!aqui) {
      let melhor = null;
      for (const [, no] of this.alcance(u)) if (no.pos.q === item.q && no.pos.r === item.r && u.mov - no.custo >= custo && (!melhor || no.custo < melhor.custo)) melhor = no;
      if (!melhor) return;
      this.mover(u, melhor.pos); aqui = true;
    }
    if (u.mov < custo) return;
    u.mov -= custo; u.desarmado = false; u.ataques = u.ataquesOrig || u.ataques;
    this.chao.splice(this.chao.indexOf(item), 1);
    this.msg(u.nome + ' apanha ' + item.nome + ' do chão.', 'info');
  };
  // Fim da batalha: cada arma que ficou no chão volta à mão de quem a largou ou, se a mão já está ocupada, à mochila dele.
  B.recolherArmas = function () {
    for (const i of (this.chao || []).splice(0)) {
      const u = i.id && this.u(i.de); if (!u || !u.elenco) continue;
      const q = u.elenco.equip, a = CC.ARMAS[i.id];
      if (q.arma === 'desarmado' && !(a.mao === 2 && (q.esc !== 'nenhum' || q.arma2))) { q.arma = i.id; if (!u.guardado) u.equip.arma = i.id; } else u.elenco.inv.push('A:' + i.id);
    }
  };
  B.armaNoChao = function (u) { return (this.chao || []).filter(i => this.cels(u).some(c => c.q === i.q && c.r === i.r)); };
  B.apanharArma = function (u, item) {   // custa metade do Deslocamento; a arma volta à mão livre
    const custo = Math.ceil(this.deslHex(u) / 2);
    if (u.mov < custo || !item || !item.id || u.cond.agarrado || u.guardado) return false;
    const q = u.equip, a = CC.ARMAS[item.id];
    if (q.arma !== 'desarmado' || (a.mao === 2 && q.esc !== 'nenhum')) return false;
    u.mov -= custo; q.arma = item.id; CC.recalcular(u); if (u.elenco) sincEquip(u);
    this.chao.splice(this.chao.indexOf(item), 1);
    this.msg(u.nome + ' apanha ' + item.nome + ' do chão.', 'info'); return true;
  };

  /* ---- Fuga: o grupo abandona a batalha se nenhum aventureiro estiver adjacente a um inimigo ---- */
  B.podeFugir = function () {
    if (this.fim || this.fase !== 'a') return 'só na vez dos heróis';
    const pjs = this.unidades.filter(x => x.pj && x.vivo && !x.fugiu && x.pos), inim = this.unidades.filter(x => x.lado !== 'a' && this.ativo(x));
    if (!pjs.length) return 'não há aventureiros';
    for (const p of pjs) {
      if (p.cond.agarrado || p.cond.preso) return p.nome + ' está ' + (p.cond.agarrado ? 'Agarrado' : 'Preso');
      const adj = inim.find(e => this.dist(p, e) <= 1); if (adj) return p.nome + ' está adjacente a ' + adj.nome;
    }
    return null;
  };
  B.fugir = function () {
    const e = this.podeFugir(); if (e) { this.msg('O grupo não pode fugir: ' + e + '.', 'info'); return false; }
    this.msg('O grupo abandona a batalha e foge. Quem está inconsciente é carregado pelos companheiros.', 'info');
    this.fim = 'fuga'; return true;
  };

  /* ---- Furtividade: Esconder-se ---- */
  const ARM_FURT = { camisao: 1, cota: 1, brigantina: 1, meia: 1 };
  const TAM_FURT = { 'Minúsculo': 2, 'Pequeno': 1, 'Médio': 0, 'Grande': -1, 'Enorme': -2, 'Colossal': -4 };
  B.furtividade = function (u) {   // {bonus, treinado, desv}
    const trein = !!(u.pj && CC.treinada(u, 'Furtividade'));
    const m = CC.mod(u.attr ? u.attr.des : 10);
    let bonus = (u.pj ? CC.bonusPericia(u, 'Furtividade') : Math.min(0, m)) + (TAM_FURT[u.tamanho] || 0);
    return { bonus, treinado: trein, desv: this.desvPericia(u, 'Furtividade') || !!(u.pj && ARM_FURT[(CC.ARMADURAS[u.equip.arm] || {}).base || u.equip.arm] && !(CC.ARMADURAS[u.equip.arm] || {}).silenciosa) };
  };
  // Doente e Exausto: Desvantagem em toda perícia. Fatigado: nas de Força e de Destreza.
  B.desvPericia = (u, per) => { const c = u.cond || {}; return !!(c.doente || c.exausto || (c.surdo && per === 'Percepção') || (c.fatigado && /^(for|des)$/.test(CC.PERICIAS[per] || ''))); };
  // Vantagem em perícia: poções (c.vantPer). Vantagem e Desvantagem no mesmo teste se anulam.
  B.vantPericia = (u, per) => !!(u.cond && u.cond.vantPer && u.cond.vantPer[per]);
  B.modoPericia = function (u, per, desv, vant) { const x = !!desv || this.desvPericia(u, per), v = !!vant || this.vantPericia(u, per); return x === v ? '' : x ? 'desv' : 'vant'; };
  // Percepção de um grupo de criaturas, numa só rolagem: tem Desvantagem quando todas estão Surdas
  B.modoPercebem = l => l.length && l.every(x => x.cond && x.cond.surdo) ? 'desv' : '';
  B.rolar3d6 = function (modo) {   // 3d6; com Desvantagem ('desv' ou true), 4d6 descartando o maior; com Vantagem ('vant'), 4d6 descartando o menor
    const r = []; for (let i = 0; i < (modo ? 4 : 3); i++) r.push(d(6));
    if (modo) { r.sort((a, b) => a - b); if (modo === 'vant') r.shift(); else r.pop(); }
    return r.reduce((s, x) => s + x, 0);
  };
  B.emCobertura = function (u) {
    if (this.mapa.luz === 'escuro' && !this.cels(u).some(c => this.iluminada(c))) return true;   // escuridão
    return this.nivel(u) === 0 && this.cels(u).some(c => DIRS.some(([dq, dr]) => this.tipoCel(c.q + dq, c.r + dr) === 'pedra'));
  };
  B.observadores = function (u) {
    const c = this.centro(u);
    return this.unidades.filter(x => x.lado !== u.lado && this.ativo(x) && this.linhaLivre(this.centro(x), c));
  };
  B.podeEsconder = function (u) {
    if (!u.acao || u.cond.oculto) return false;
    return this.emCobertura(u) && this.observadores(u).length === 0;
  };
  B.motivoNaoEsconder = function (u) {
    if (u.cond.oculto) return 'Já está Oculto.';
    if (!this.emCobertura(u)) return 'Exige cobertura: fique ao lado de uma rocha.';
    if (this.observadores(u).length) return 'Há inimigos que enxergam você.';
    return '';
  };
  B.esconder = function (u) {
    if (!this.podeEsconder(u)) return false;
    u.acao = false;
    const f = this.furtividade(u);
    const mf = this.modoPericia(u, 'Furtividade', f.desv), rp = this.rolar3d6(false), t = this.osvald(u, this.rolar3d6(mf) + f.bonus, rp + 1, mf, f.bonus); // as criaturas rolam Percepção sem modificador
    if (t > rp) { u.furtTotal = t; u.cond.oculto = true; this.fx('aura', u, null, '#6a6a90'); this.msg(u.nome + ' se esconde e fica Oculto. [Furtividade ' + t + ' vs Percepção ' + rp + ']', 'info'); this.ev({ tipo: 'oculto', id: u.id, v: true }); }
    else this.msg(u.nome + ' tenta se esconder, mas é notado. [Furtividade ' + t + ' vs Percepção ' + rp + ']', 'erro');
    return true;
  };
  B.revelar = function (u, motivo) {
    if (!u.cond.oculto) return;
    if (u.cond.invisivel) {
      if (u.cond.invisivel.s >= 3 && /ataca|beija|Enfeiti/.test(motivo)) { u.cond.invisivel.visivel = true; delete u.cond.oculto; this.msg(u.nome + ' é visto por um instante (' + motivo + ') e voltará a sumir no fim da vez.', 'info'); this.ev({ tipo: 'oculto', id: u.id, v: false }); return; }
      delete u.cond.invisivel;
    }
    delete u.cond.oculto; this.msg(u.nome + ' ' + motivo + ' e deixa de estar Oculto.', 'info'); this.ev({ tipo: 'oculto', id: u.id, v: false });
  };
  // O aventureiro Oculto só deixa de estar assim ao praticar uma ação hostil, ao ser descoberto por um sentido especial
  // ou no começo da vez dos inimigos (procurarOcultos): à vista e fora da cobertura, é visto; à vista e em cobertura, há o teste. A criatura Oculta é vista assim que um herói a enxerga.
  B.procurarOcultos = function () {
    for (const u of this.unidades) {
      if (!u.pj || !u.cond.oculto || u.cond.invisivel || !this.naMesa(u)) continue;
      const obs = this.observadores(u).filter(x => !x.cond.cego); if (!obs.length) continue;
      if (!this.emCobertura(u)) { this.revelar(u, 'está fora da cobertura, é visto'); continue; }
      if (u.furtTotal === undefined) { const f = this.furtividade(u); u.furtTotal = this.rolar3d6(this.modoPericia(u, 'Furtividade', f.desv)) + f.bonus; }
      const rp = this.rolar3d6(this.modoPercebem(obs)) + (obs.some(x => x.hab && x.hab.alerta) ? 4 : 0), placar = ' [Percepção ' + rp + ' vs Furtividade ' + u.furtTotal + ']';
      if (rp >= u.furtTotal) this.revelar(u, 'é percebido' + placar);
      else this.msg('Os inimigos não percebem ' + u.nome + '.' + placar, 'info');
    }
  };
  B.revisarOcultos = function (ladoOculto) {
    for (const u of this.unidades) {
      if (u.pj || !u.cond.oculto || u.cond.invisivel || (ladoOculto && u.lado !== ladoOculto)) continue;   // o aventureiro Oculto só é testado no começo da vez dos inimigos
      if (!this.naMesa(u) || this.observadores(u).length) this.revelar(u, 'foi visto');
    }
  };

  /* ---- magias ---- */
  B.magiasPossiveis = function (u) { return (u.magias || []).filter(m => !u.bloqueadas.has(m)); };
  B.podeConjurar = function (u) { return !!u.acao && this.podeConjurar0(u); };
  B.podeConjurar0 = function (u) {
    if (!u.pj || u.forma || !CC.CLASSES[u.classe].conj) return false;
    const cl = CC.CLASSES[u.classe];
    if (u.cond.assustado || u.cond.apavorado) return false;
    const arma = CC.ARMAS[u.equip.arma], temEsc = u.equip.esc !== 'nenhum';
    if (u.classe === 'clerigo' && !CC.temObjeto(u.elenco || u, 'simbolo')) return false;   // as magias divinas exigem o símbolo sagrado do Clérigo
    if (cl.conj === 'arcana') { const maos = (arma.mao === 2 ? 2 : (u.equip.arma === 'desarmado' ? 0 : 1)) + (temEsc || u.equip.arma2 ? 1 : 0); if (maos >= 2) return false; }
    return true;
  };
  function ate(alvos, n) { return alvos.slice(0, n); }
  // Teste de resistência com a Sorte do Halfling (refaz o teste falho, com usos por dia)
  B.testeRes = function (alvo, valor) {
    let t = CC.testeRes(valor);
    if (!t.ok && alvo.pj && alvo.classe === 'halfling' && alvo.usos.sorte > 0) {
      alvo.usos.sorte--; this.fx('aura', alvo, null, '#ffd86b'); this.fx('burst', alvo, null, '#ffe9a0'); this.flutuar(alvo, '🍀 Sorte do Halfling!', '#ffe27a'); const t2 = CC.testeRes(valor);
      this.msg('  Sorte do Halfling: ' + alvo.nome + ' falha (' + t.r + ') e rola de novo: ' + t2.r + (t2.ok ? ' — passa!' : ' — falha de novo.') + ' (' + alvo.usos.sorte + ' uso(s) restante(s))', t2.ok ? 'cura' : 'erro'); t = t2;
    }
    return t;
  };
  B.salvar = function (alvo, tipo, mod, medo) {
    if (tipo === 'ref' && (alvo.inconsciente || (alvo.cond && (alvo.cond.paralisado || alvo.cond.petrificado)))) return { ok: false, r: 100, v: 0 };   // Paralisado e Inconsciente falham automaticamente em Reflexos
    return this.testeRes(alvo, (alvo.res[tipo] || 40) + (mod || 0) + (medo && alvo.pj && alvo.classe === 'paladino' && alvo.nivel >= 6 ? 10 : 0)   // Coragem: +10 contra Assustado e Apavorado
 - (tipo === 'fort' && alvo.cond ? (alvo.cond.doente ? 10 : 0) + (alvo.cond.exausto ? 20 : 0) : 0) + (tipo === 'von' && alvo.cond && alvo.cond.menteLivre && (medo || this.ctxMente) ? 20 : 0) + (alvo.cond && alvo.cond.protecao && alvo.cond.protecao.res && this.agressor && /Morto-vivo|Maligno/.test(this.agressor.tipoTxt || '') ? alvo.cond.protecao.res : 0) + (this.emMagia && alvo.hab && alvo.hab.resMagia ? 20 : 0));
  };
  // Pergaminho (Livro do Jogador): só o Mago a partir do 2º nível, com as duas mãos livres; o efeito sai com os sucessos registrados.
  B.podeLer = function (u) { return !!u.acao && this.podeLer0(u); };
  B.podeLer0 = function (u) {
    if (!u.pj || u.forma || !CC.lePergaminho(u.classe, u.nivel) || u.cond.assustado || u.cond.apavorado) return false;
    return true;
  };
  B.maosLivres = function (u) { return u.equip.arma === 'desarmado' && !u.equip.arma2 && u.equip.esc === 'nenhum'; };
  // Ler exige as duas mãos livres: o personagem guarda o que empunha (interação com objeto, sem custo) e pode empunhar de novo depois.
  B.guardarMaos = function (u) {
    if (this.maosLivres(u)) return false;
    u.guardado = { arma: u.equip.arma, arma2: u.equip.arma2, esc: u.equip.esc };
    u.equip.arma = 'desarmado'; u.equip.arma2 = null; u.equip.esc = 'nenhum'; CC.recalcular(u);
    this.msg(u.nome + ' guarda o que empunha para ficar com as duas mãos livres.', 'info'); return true;
  };
  B.empunhar = function (u) {
    if (!u.guardado || !this.maosLivres(u)) return false;
    Object.assign(u.equip, u.guardado); u.guardado = null; CC.recalcular(u);
    this.msg(u.nome + ' empunha de novo as armas e o escudo.', 'info'); return true;
  };
  /* Troca de equipamento em combate (arma e escudo): guardar na mochila não custa ação; sacar uma arma é livre uma vez por rodada; a segunda arma e o escudo custam a ação. */
  B.itensMochila = function (u) { return u.elenco ? u.elenco.inv : []; };
  const sincEquip = (u) => { const q = u.elenco.equip; q.arma = u.equip.arma; q.arma2 = u.equip.arma2; q.esc = u.equip.esc; if (u.equip.maldito) q.maldito = u.equip.maldito; };
  B.guardarItem = function (u, espaco) {   // espaco: 'D' (mão direita) ou 'E' (mão esquerda)
    if (!u.pj || !u.elenco || u.guardado) return false;
    const q = u.equip;
    const vazio = espaco === 'D' ? q.arma === 'desarmado' : (!q.arma2 && q.esc === 'nenhum');
    if (vazio) return false;
    const nome = espaco === 'D' ? CC.ARMAS[q.arma].nome : (q.arma2 ? CC.ARMAS[q.arma2].nome : CC.ESCUDOS[q.esc].nome);
    if (CC.desequipar({ equip: u.equip, inv: u.elenco.inv }, espaco) === false) { this.msg(u.nome + ' não consegue largar o item amaldiçoado.', 'erro'); return false; } CC.recalcular(u); sincEquip(u); u.recarregando = false;
    this.msg(u.nome + ' guarda ' + nome + ' na mochila (sem gastar ação).', 'info'); this.ev({ tipo: 'estado', id: u.id }); return true;
  };
  B.saqueLivre = (u, id) => !u.sacou && CC.itemInfo(id).tipo === 'arma';   // sacar uma arma não custa ação, uma vez por rodada
  B.equiparItem = function (u, id, lado) {
    if (!u.pj || !u.elenco || u.guardado) return false;
    const e = u.elenco; if (e.inv.indexOf(id) < 0) return false;
    const livre = this.saqueLivre(u, id); if (!livre && !u.acao) return false;
    if (['arma', 'escudo'].indexOf(CC.itemInfo(id).tipo) < 0) return false;   // armadura não se troca em combate
    const proxy = { nome: u.nome, classe: u.classe, inv: e.inv, equip: u.equip };
    const er = CC.equipar(proxy, id, lado); if (er) { this.msg(u.nome + ' não pode empunhar: ' + er, 'info'); return false; }
    CC.recalcular(u); sincEquip(u); if (livre) u.sacou = true; else u.acao = false; u.recarregando = false;
    this.msg(u.nome + (livre ? ' saca ' : ' empunha ') + CC.itemInfo(id).d.nome + (livre ? ' (sem gastar ação).' : ' (gasta a ação).'), 'info'); this.ev({ tipo: 'estado', id: u.id }); return true;
  };
  B.motivoNaoLer = function (u) {
    if (!CC.lePergaminho(u.classe, 99)) return 'só Mago e Meio-Elfo leem'; if (!CC.lePergaminho(u.classe, u.nivel)) return 'nível insuficiente';
    return '';
  };
  // Estancar (Medicina, CD 12): uma ação, em si mesmo ou em criatura adjacente; sem maleta de medicamentos, com Desvantagem
  // Lança de Gelo com 3 ou mais sucessos: fica cravada até alguém gastar uma ação para retirá-la
  B.arrancarLanca = function (u, alvo) {
    alvo = alvo || u; const l = alvo.cond.lento;
    if (!u.acao || !l || !l.lanca || this.dist(u, alvo) > 1) return false;
    u.acao = false; const antes = this.deslHex(alvo); delete alvo.cond.lento; if (alvo === u && u.mov > 0) u.mov += this.deslHex(u) - antes;
    this.msg(u.nome + ' arranca a lança de gelo' + (alvo !== u ? ' de ' + alvo.nome : '') + '.', 'info'); this.ev({ tipo: 'estado', id: alvo.id }); return true;
  };
  B.estancar = function (u, alvo) {
    alvo = alvo || u;
    if (!u.pj || !u.acao || u.forma || !alvo.cond.sangrando || !alvo.vivo || (alvo !== u && (alvo.lado !== u.lado || this.dist(u, alvo) > 1))) return false;
    u.acao = false;
    const e = u.elenco, maleta = !!(e && CC.temObjeto(e, 'maleta'));
    const ds = this.modoPericia(u, 'Medicina', !maleta), bn = CC.bonusPericia(u, 'Medicina'), tot = this.osvald(u, this.rolar3d6(ds) + bn, 12, ds, bn), r = tot - bn;
    if (maleta) CC.gastarCarga(e, 'maleta');   // cada maleta rende dez usos
    const txt = u.nome + ' tenta estancar o sangramento' + (alvo !== u ? ' de ' + alvo.nome : '') + (maleta ? ' (maleta: ' + CC.cargaRestante(e, 'maleta') + ' uso(s) restante(s))' : ' (sem maleta: Desvantagem)') + ': ' + r + (bn >= 0 ? '+' : '') + bn + ' = ' + tot + ' contra CD 12.';
    if (tot >= 12) { delete alvo.cond.sangrando; this.msg(txt + ' Consegue.', 'cura'); this.fx('aura', alvo, null, '#7aeaa0'); }
    else this.msg(txt + ' Não consegue.', 'erro');
    this.ev({ tipo: 'estado', id: alvo.id }); return true;
  };
  /* Frascos arremessáveis (Livro do Jogador, Objetos arremessados): sem ataque; o hexágono escolhido (até 9 m) e os dois adjacentes mais distantes de quem arremessa
     sofrem o efeito, aliados incluídos; cada criatura faz Reflexos (anula). Os dois hexágonos mais distantes são os de maior distância em linha reta;
     quando há empate, vale o primeiro na ordem das direções (ver DIFERENCAS_JOGO_X_LIVROS.txt). */
  CC.FRASCOS = { agua_benta: { cor: '#bfe8ff' }, fogo_grego: { cor: '#ff7a2a' }, jarro: { cor: '#6aa6e8' } };
  const pxHex = p => ({ x: Math.sqrt(3) * (p.q + p.r / 2), y: 1.5 * p.r });
  B.areaFrasco = function (u, hex) {
    const o = pxHex(this.centro(u)), viz = DIRS.map(([dq, dr]) => ({ q: hex.q + dq, r: hex.r + dr })).filter(c => this.mapa.cel.has(K(c.q, c.r)));
    const dd = c => { const p = pxHex(c); return Math.hypot(p.x - o.x, p.y - o.y); };
    viz.sort((a, b) => dd(b) - dd(a)); return [{ q: hex.q, r: hex.r }].concat(viz.slice(0, 2));
  };
  B.arremessarFrasco = function (u, id, hex) {
    const k = id.slice(2), fr = CC.FRASCOS[k], e = u.elenco;
    if (!fr || !u.pj || !u.acao || u.forma || !e || e.inv.indexOf(id) < 0) return false;
    if (this.distPonto(u, hex) > 6 || !this.mapa.cel.has(K(hex.q, hex.r)) || this.tipoCel(hex.q, hex.r) === 'pedra') return false;
    if (!this.linhaLivre(this.centro(u), hex)) return false;
    u.acao = false; e.inv.splice(e.inv.indexOf(id), 1);
    const area = this.areaFrasco(u, hex), nomeF = CC.OBJETOS[k].nome.toLowerCase();
    this.msg(u.nome + ' arremessa ' + (k === 'jarro' ? 'um jarro de água' : nomeF) + ' (sem ataque; Reflexos anula).', 'info');
    this.fx('burst', null, null, fr.cor, { ponto: hex });
    const dano = k === 'agua_benta' ? CC.rolarDano(CC.lerDano('2d4 Radiante')) : k === 'fogo_grego' ? CC.rolarDano(CC.lerDano('2d6 Fogo')) : 0;
    if (dano) this.msg('  Dano rolado uma vez: ' + dano + ' de ' + (k === 'fogo_grego' ? 'fogo' : 'radiante') + '.', 'info');
    const alvos = this.unidades.filter(x => this.naMesa(x) && area.some(c => this.cels(x).some(y => y.q === c.q && y.r === c.r)));
    for (const x of alvos) {
      if (k === 'agua_benta' && !/Morto-vivo|Maligno/.test(x.tipoTxt || '')) { this.msg('  ' + x.nome + ' não é afetado pela água benta.', 'info'); continue; }
      const t = this.salvar(x, 'ref');
      this.msg('  ' + x.nome + (t.ok ? ' desvia (' + t.r + '≤' + t.v + ')' : ' é atingido (' + t.r + '>' + t.v + ')') + '.', t.ok ? 'info' : 'acerto');
      if (t.ok) continue;
      if (k === 'jarro') { x.cond.encharcado = true; delete x.cond.emChamas; this.msg('  ' + x.nome + ' fica Encharcado (vulnerável a Frio e Elétrico; não pega fogo).', 'info'); }
      else { this.dano(x, dano, k === 'fogo_grego' ? 'Fogo' : 'Radiante', u); if (k === 'fogo_grego' && x.vivo && !x.cond.encharcado && !this.imune(x, 'Fogo')) { x.cond.emChamas = true; this.msg('  ' + x.nome + ' fica Em Chamas.', 'erro'); } }
    }
    this.ev({ tipo: 'estado', id: u.id }); return true;
  };
  B.beber = function (u, id, alvo) {
    const k = id.slice(2), p = CC.POCOES[k], e = u.elenco; alvo = alvo || u;
    if (!p || !u.acao || !u.pj || !e || e.inv.indexOf(id) < 0) return false;
    if (alvo !== u && (u.classe !== 'gnomo' || alvo.lado !== u.lado || this.dist(u, alvo) > 1 || !alvo.vivo)) return false;
    u.acao = false; e.inv.splice(e.inv.indexOf(id), 1);
    if (alvo !== u) this.fx('proj', u, alvo, '#8ad0ff'); this.fx('aura', alvo, null, p.cura ? '#7aeaa0' : '#8ad0ff');
    let txt = alvo === u ? u.nome + ' bebe ' + p.nome + '.' : u.nome + ' dá ' + p.nome + ' a ' + alvo.nome + '.';
    if (p.cura) { const q = p.cura === 'tudo' ? alvo.pvMax - alvo.pv : CC.rolarDano(CC.lerDano(p.cura + ' x')); this.curar(alvo, Math.max(0, q)); txt += ' Recupera ' + (p.cura === 'tudo' ? 'todos os PV' : q + ' PV') + '.'; }
    if (p.tira) p.tira.forEach(c => { if (alvo.cond[c]) { delete alvo.cond[c]; txt += ' Deixa de estar ' + c + '.'; } });
    if (p.ca) { alvo.cond.peleDura = p.ca; txt += ' CA +' + p.ca + ' por 10 minutos.'; }
    if (p.visaoEscuro) { alvo.visaoEscuro = alvo.visaoEscuro === true ? true : Math.max(36, alvo.visaoEscuro || 0); alvo.cond.vantPer = Object.assign({}, alvo.cond.vantPer, { Percepção: true }); txt += ' Enxerga no escuro.'; }
    this.msg(txt, 'cura');
    return true;
  };
  B.conjurar = function (u, magiaId, alvo, perg, opt) {
    const m = CC.MAGIAS[magiaId]; opt = opt || {}; const re = !!opt.reacao;
    if (m.reacao && !re && !m.livre) return false;   // Escudo Arcano e Toque Gélido só se conjuram como reação
    if (perg) { if (!(re ? this.podeLer0(u) : this.podeLer(u))) return false; }
    else if (!(re || m.livre ? this.podeConjurar0(u) : this.podeConjurar(u)) || !this.magiasPossiveis(u).includes(magiaId)) return false;
    const dist = alvo.q !== undefined ? this.distPonto(u, alvo) : this.dist(u, alvo);
    if (dist > m.alc) { this.msg('Alvo fora de alcance.', 'info'); return false; }
    if (m.alc > 1) { const p = alvo.q !== undefined ? alvo : this.centro(alvo); if (!this.linhaLivre(this.centro(u), p)) { this.msg('Sem linha de visão.', 'info'); return false; } }
    if (!this.miraAltura(u, magiaId, alvo)) { this.msg(CC.TXT_MIRA_ALTA, 'info'); return false; }
    if (m.alvo === 'inimigo' && alvo.id && u.cond.enfeiticado && u.cond.enfeiticado.por === alvo.id) { this.msg(u.nome + ' está Enfeitiçado e não pode prejudicar ' + alvo.nome + '.', 'info'); return false; }
    if (m.alc <= 1 && alvo.id && alvo !== u && this.nivel(alvo) !== this.nivel(u)) { this.msg('Magia de toque: só alcança quem está na mesma altura.', 'info'); return false; }
    if (perg) this.guardarMaos(u);
    if (re || (m.reacao && m.livre)) u.reacao = false; else u.acao = false;
    if (u.cond.santuario && (m.alvo === 'inimigo' || m.alvo === 'ponto')) this.quebrarSantuario(u);
    if (!re && m.alvo === 'inimigo' && alvo.id && this.santuarioBloqueia(u, alvo)) { this.checarFim(); return true; }   // Santuário: atacar com magia também pede o teste
    this.palavraOrdem = opt.palavra;
    if (re) this.msg(u.nome + ' usa a reação: ' + m.nome + '.', 'magia');
    let lim = 5; if (u.poderAtivo && u.usos.poder > 0) { u.usos.poder--; u.poderAtivo = false; lim = 4; this.msg(u.nome + ' usa o ' + (u.classe === 'clerigo' ? 'Poder Divino' : 'Poder Arcano') + ': sucesso com 4, 5 ou 6.', 'magia'); }
    const c = perg ? { rolls: [], sucessos: perg.s } : CC.conjuracao(u.dados, lim), s = c.sucessos;
    if (perg) { const e = u.elenco, k = e && e.inv.indexOf(perg.id); if (k >= 0) e.inv.splice(k, 1); this.msg(u.nome + ' lê o pergaminho de ' + m.nome + ' (' + s + ' sucesso' + (s === 1 ? '' : 's') + ').', 'magia'); }
    else this.msg(u.nome + ' conjura ' + m.nome + ' (' + u.dados + 'd6: ' + c.rolls.join(',') + ' → ' + s + ' sucesso' + (s === 1 ? '' : 's') + ').', 'magia');
    if (CC.MAGIAS[magiaId].alvo !== 'aliado' || u.cond.invisivel) this.revelar(u, 'conjura');
    this.ev({ tipo: 'magia', de: u.id, magia: magiaId, alvo: alvo.q !== undefined ? alvo : alvo.id, falha: s === 0 || (!perg && s < (m.min || 1)) });
    if (s === 0 || (!perg && s < (m.min || 1))) { u.bloqueadas.add(magiaId); this.msg(m.nome + ' falha' + (s ? ' (mínimo de ' + m.min + ' sucessos)' : '') + ' e fica bloqueada até o descanso longo.', 'erro'); return true; }
    this.efeitoMagia(u, magiaId, alvo, s);
    return true;
  };
  B.efeitoMagia = function (u, magiaId, alvo, s) {
    const ef = EFEITOS[magiaId]; this.emMagia = true; try { if (ef) ef.call(this, u, alvo, s); } finally { this.emMagia = false; }
    this.checarFim();
  };
  /* Conjuração de monstros (Sacerdote negro: Conjura Magia Divina, 4 magias, 4 dados de conjuração; mesmas regras de sucesso e bloqueio dos conjuradores) */
  B.conjurarMonstro = function (u, magiaId, alvo, inata) {
    const m = CC.MAGIAS[magiaId];
    if (!m || !u.acao || !u.magias || !u.magias.includes(magiaId) || u.cond.assustado || u.cond.apavorado) return false;
    if (inata ? !(u.usosInatos && u.usosInatos[magiaId] > 0) : u.bloqueadas.has(magiaId)) return false;
    if (this.dist(u, alvo) > m.alc || (m.alc > 1 && !this.veAlvo(u, alvo))) return false;
    u.acao = false;
    const c = inata ? { rolls: [], sucessos: 1 } : CC.conjuracao(u.dados, 5), s = c.sucessos;
    if (inata) u.usosInatos[magiaId]--;
    this.msg(u.nome + ' conjura ' + m.nome + (inata ? ' (Magia inata, 1 sucesso).' : ' (' + u.dados + 'd6: ' + c.rolls.join(',') + ' → ' + s + ' sucesso' + (s === 1 ? '' : 's') + ').'), 'magia');
    this.ev({ tipo: 'magia', de: u.id, magia: magiaId, alvo: alvo.id, falha: s === 0 });
    if (s === 0) { u.bloqueadas.add(magiaId); this.msg(m.nome + ' falha e fica bloqueada até o descanso longo.', 'erro'); return true; }
    const ef = EFEITOS[magiaId]; this.emMagia = true; try { if (ef) ef.call(this, u, alvo, s); } finally { this.emMagia = false; }
    this.checarFim();
    return true;
  };
  const px = p => ({ x: Math.sqrt(3) * (p.q + p.r / 2), y: 1.5 * p.r });
  B.noCone = function (u, mira, pt) {   // cone de 60° a partir da criatura, com 6 m de comprimento (18 m se ela é Enorme ou maior)
    const o = px(u.pos), a = px(mira), c = px(pt), ax = a.x - o.x, ay = a.y - o.y, cx = c.x - o.x, cy = c.y - o.y, la = Math.hypot(ax, ay), lc = Math.hypot(cx, cy);
    if (!lc || !la) return false;
    const alc = (u.tamanho === 'Enorme' || u.tamanho === 'Colossal') ? 12 : 4;
    return hd(u.pos, pt) <= alc && (ax * cx + ay * cy) / (la * lc) >= Math.cos(Math.PI / 6) - 1e-9;
  };
  B.alvosCone = function (u, mira) { return this.unidades.filter(x => x !== u && this.naMesa(x) && this.cels(x).some(c => this.noCone(u, mira.pos, c) && this.linhaLivre(this.centro(u), c, this.nivel(u), this.nivel(x)))); };
  B.melhorSopro = function (u) {   // a mira que atinge mais inimigos e nenhum aliado; só vale com pelo menos um inimigo
    let best = null;
    for (const m of this.inimigos(u).filter(x => this.ativo(x))) {
      const at = this.alvosCone(u, m), ini = at.filter(x => x.lado !== u.lado && this.ativo(x)), ali = at.filter(x => x.lado === u.lado);
      if (!ini.length || ali.length) continue; if (!best || ini.length > best.n) best = { mira: m, n: ini.length };
    }
    return best;
  };
  B.sopro = function (u, mira) {
    const h = u.hab.sopro, n = Math.max(1, Math.floor((u.dvFicha || 1) / 2)), dano = dadosTxt(n, u.dadoPV || 8), at = this.alvosCone(u, mira).filter(x => x.lado !== u.lado && this.ativo(x));
    u.acao = false; u.soproCd = d(4);
    this.msg(u.nome + ' sopra ' + h.tipo.toLowerCase() + ' num cone de ' + (u.tamanho === 'Enorme' || u.tamanho === 'Colossal' ? 18 : 6) + ' m: ' + dano + ' de dano (' + n + 'd' + (u.dadoPV || 8) + '), Reflexos para metade.', 'acerto');
    this.ev({ tipo: 'fx', fx: 'raio', de: u.id, para: mira.id, cor: '#8fe05a' });
    for (const x of at) { danoRes(this, u, x, dano, h.tipo, ['ref', 'metade']); if (this.naMesa(x)) this.fx('burst', x, null, '#8fe05a'); }
    this.checarFim();
  };
  /* Sopro de gás dos dragões metálicos (Livro dos Monstros, Dragões): Fortitude; quem falha sofre o efeito da cor. */
  const GAS = {
    fraqueza: { marca: null, f(b, x) { if (!x.attr) return; const n = CC.tirarAtributo(x, 'for', d(6)); (x.drenos = x.drenos || []).push({ attr: 'for', n, rod: 0 });
      b.msg('  ' + x.nome + ' perde ' + n + ' de Força por 1 hora (agora ' + x.attr.for + ').', 'erro'); if (x.attr.for <= 0 && !x.inconsciente) { x.inconsciente = true; b.msg(x.nome + ' chega a 0 de Força e fica Inconsciente.', 'erro'); b.baixa(x); } } },
    paralisia: { marca: 'paralisado', f(b, x) { b.paralisar(x, d(4)); x.acao = false; x.mov = 0; x.reacao = false; } },
    repulsão: { marca: 'repelido', f(b, x, u) { const n = d(4); x.cond.repelido = { rodadas: n, fonte: u.id }; b.msg('  ' + x.nome + ' é repelido: por ' + n + ' rodada(s), usa todo o movimento para se afastar de ' + u.nome + '.', 'erro'); } },
    sono: { marca: 'sonoGas', f(b, x) { const n = d(4); x.cond.sonoGas = { rodadas: n }; x.inconsciente = true; x.dormindo = true; x.mov = 0; x.acao = false; x.reacao = false; b.msg('  ' + x.nome + ' cai Inconsciente por ' + n + ' rodada(s).', 'erro'); if (x.sust) b.encerrarSust(x, 'o conjurador caiu'); } },
    lentidão: { marca: 'lento', f(b, x) { const n = d(4); x.cond.lento = { rodadas: n }; x.mov = b.deslHex(x); b.msg('  ' + x.nome + ' fica Lento por ' + n + ' rodada(s).', 'erro'); } }
  };
  B.alvosGas = function (u, mira) { const g = GAS[u.hab.soproGas.efeito.toLowerCase()]; return this.alvosCone(u, mira).filter(x => x.lado !== u.lado && this.ativo(x) && !(g.marca && x.cond[g.marca]) && !(!x.attr && !g.marca)); };
  B.melhorGas = function (u) {
    let best = null;
    for (const m of this.inimigos(u).filter(x => this.ativo(x))) {
      const ini = this.alvosGas(u, m); if (!ini.length || this.alvosCone(u, m).some(x => x.lado === u.lado)) continue;
      if (!best || ini.length > best.n) best = { mira: m, n: ini.length };
    }
    return best;
  };
  B.soproGas = function (u, mira) {
    const nome = u.hab.soproGas.efeito, g = GAS[nome.toLowerCase()], at = this.alvosGas(u, mira);
    u.acao = false; u.soproCd = d(4);
    this.msg(u.nome + ' sopra o gás de ' + nome.toLowerCase() + ' num cone de ' + (u.tamanho === 'Enorme' || u.tamanho === 'Colossal' ? 18 : 6) + ' m.', 'acerto');
    this.ev({ tipo: 'fx', fx: 'raio', de: u.id, para: mira.id, cor: '#c9b8e8' });
    for (const x of at) {
      const t = this.salvar(x, 'fort');
      if (t.ok) { this.msg('  ' + x.nome + ' resiste ao gás. [Fort ' + t.r + ' ≤ ' + t.v + ']', 'info'); continue; }
      this.msg('  ' + x.nome + ' falha. [Fort ' + t.r + ' > ' + t.v + ']', 'erro'); g.f(this, x, u); this.ev({ tipo: 'estado', id: x.id });
    }
    this.checarFim();
  };
  B.afastar = function (u) {   // Repulsão: gasta todo o movimento afastando-se; a ação continua disponível
    const f = this.u(u.cond.repelido.fonte); if (!f || !this.naMesa(f) || !u.mov) return;
    let melhor = null, ms = -1e9;
    for (const [, no] of this.alcance(u)) { const sc = this.distPonto2(u, no.pos, f) * 100 - no.custo; if (sc > ms) { ms = sc; melhor = no; } }
    if (melhor && melhor.custo > 0) { this.msg(u.nome + ' se afasta de ' + f.nome + ' (Repulsão).', 'erro'); this.mover(u, melhor.pos); }
    u.mov = 0;
  };
  const livreP = (b, u, pos) => b.cels(u, pos).every(c => { const t = b.tipoCel(c.q, c.r); return t && t !== 'pedra' && !b.quemOcupa(c.q, c.r, u); });
  B.vizinhosLivres = function (u, centroU) { const out = []; for (const [dq, dr] of DIRS) { const p = { q: centroU.pos.q + dq, r: centroU.pos.r + dr }; if (livreP(this, u, p)) out.push(p); } return out; };
  B.puxarPara = function (alvo, u) {   // leva o alvo ao espaço livre adjacente a u mais perto dele
    const op = this.vizinhosLivres(alvo, u).sort((a, b) => hd(a, alvo.pos) - hd(b, alvo.pos))[0]; if (!op) return;
    const ant = { q: alvo.pos.q, r: alvo.pos.r }, h = this.nivel(alvo); alvo.pos = op; this.ev({ tipo: 'mover', id: alvo.id, caminho: [ant, op] }); this.queda(alvo, h);
  };
  B.lingua = function (u, alvo) {   // ataque à distância de 4,5 m, +4, sem dano: o alvo de tamanho menor fica Agarrado e é puxado
    u.acao = false; const r = this.d20(false, false), ca = this.ca(alvo, u), total = r.nat + 4 + this.modAltura(u, alvo);
    if (!(r.nat === 20 || (r.nat !== 1 && total >= ca))) { this.msg(u.nome + ' lança a língua em ' + alvo.nome + ' e erra. [d20 ' + r.nat + '+4=' + total + ' vs CA ' + ca + ']', 'erro'); return; }
    alvo.cond.agarrado = { por: u.id }; alvo.mov = 0; u.agarrando = alvo.id; this.puxarPara(alvo, u);
    this.msg(u.nome + ' prende ' + alvo.nome + ' com a língua e o puxa: ele fica Agarrado. [d20 ' + r.nat + '+4=' + total + ' vs CA ' + ca + ']', 'acerto'); this.ev({ tipo: 'estado', id: alvo.id });
  };
  B.saltar = function (u, alvo) {   // Salto: até 6 m (4 hexágonos), sobre criaturas e obstáculos, no movimento; depois ataca
    const op = this.vizinhosLivres(u, alvo).filter(p => hd(u.pos, p) <= 4).sort((a, b) => hd(u.pos, a) - hd(u.pos, b))[0]; if (!op) return false;
    const ant = { q: u.pos.q, r: u.pos.r }; u.pos = op; u.moveu = true; u.mov = 0; this.ev({ tipo: 'mover', id: u.id, caminho: [ant, op] });
    this.msg(u.nome + ' salta sobre o terreno até ' + alvo.nome + '.', 'info'); return true;
  };
  B.constringir = function (u) {   // Constrição/Tenaz: o alvo Agarrado sofre de novo o dano do ataque, sem ataque
    if (!u.agarrando || !u.segAtq) return;
    const t = this.u(u.agarrando); if (!t || !t.cond.agarrado || t.cond.agarrado.por !== u.id || !t.vivo) { u.agarrando = null; return; }
    const dn = u.segAtq.dano, v = CC.rolarDano(dn, 0);
    this.msg(u.nome + ' aperta ' + t.nome + ': ' + v + ' de ' + dn.tipo.toLowerCase() + ' (' + u.segAtq.nome + ', sem ataque).', 'acerto'); this.dano(t, v, dn.tipo, u); this.checarFim();
  };

  const dadosTxt = (n, f) => CC.rolarTxt(n, f);
  // Dardo Arcano: alvos possíveis (inimigos visíveis a até 20 hexágonos) e resolução de cada dardo
  B.alvosDardo = function (u) { return this.inimigos(u).filter(x => this.dist(u, x) <= CC.MAGIAS.dardo_arcano.alc && this.veAlvo(u, x) && !(u.cond.enfeiticado && u.cond.enfeiticado.por === x.id)); };
  B.lancarDardos = function (u, lista, principal) {
    for (const it of lista) {
      if (!it.n || !it.alvo.vivo) continue;
      let tot = 0; for (let i = 0; i < it.n; i++) tot += d(4) + 1;
      if (it.alvo !== principal) { this.fx('proj', u, it.alvo, '#b48cff'); }
      this.fx('burst', it.alvo, null, '#d6c0ff');
      this.msg('  ' + it.n + ' dardo(s) acertam ' + it.alvo.nome + ': ' + tot + ' de energia.', 'acerto'); this.dano(it.alvo, tot, 'Energético', u);
    }
  };
  B.resolverDardos = function (distrib) {
    const p = this.pendDardos; if (!p) return false;
    const lista = p.cand.map(id => ({ alvo: this.u(id), n: Math.max(0, Math.floor(+distrib[id] || 0)) })).filter(x => x.n > 0);
    if (lista.reduce((a, x) => a + x.n, 0) !== p.n) lista.splice(0, lista.length, { alvo: p.principal, n: p.n });
    this.pendDardos = null; this.lancarDardos(p.u, lista, p.principal); this.checarFim(); return true;
  };
  // Evasão (Ladrão, nível 6): passando em Reflexos, nada; falhando, metade
  B.metadeRef = (x, n, ok) => x.pj && x.classe === 'ladrao' && x.nivel >= 6 ? (ok ? 0 : Math.floor(n / 2)) : ok ? Math.floor(n / 2) : n;
  // Dano dividido em dois tipos (metade de cada); respeita imunidades de cada tipo
  function danoRes2(b, u, alvo, total, tipos, resPar) {
    const t = b.salvar(alvo, resPar[0]); let dn = total;
    const eva = alvo.pj && alvo.classe === 'ladrao' && alvo.nivel >= 6 && resPar[0] === 'ref' && resPar[1] === 'metade';
    if (t.ok) dn = eva ? 0 : Math.floor(total / 2); else if (eva) dn = Math.floor(total / 2);
    const h1 = Math.ceil(dn / 2), h2 = dn - h1;
    b.msg('  ' + alvo.nome + (t.ok ? ' resiste (' + t.r + '≤' + t.v + ')' : ' falha (' + t.r + '>' + t.v + ')') + (eva ? ' [Evasão]' : '') + ': ' + dn + ' de dano (' + h1 + ' ' + tipos[0].toLowerCase() + ' e ' + h2 + ' ' + tipos[1].toLowerCase() + ').', t.ok ? 'info' : 'acerto');
    if (h1 > 0) b.dano(alvo, h1, tipos[0], u);
    if (h2 > 0 && alvo.vivo) b.dano(alvo, h2, tipos[1], u);
    return !t.ok;
  }
  function danoRes(b, u, alvo, total, tipo, resPar, nome) {
    if (u.cond && u.cond.enfeiticado && u.cond.enfeiticado.por === alvo.id) return false;   // Enfeitiçado não prejudica quem o enfeitiçou
    const t = b.salvar(alvo, resPar[0]);
    let dn = total;
    const eva = alvo.pj && alvo.classe === 'ladrao' && alvo.nivel >= 6 && resPar[0] === 'ref' && resPar[1] === 'metade';   // Evasão
    if (t.ok) dn = eva ? 0 : resPar[1] === 'metade' ? Math.floor(total / 2) : 0;
    else if (eva) dn = Math.floor(total / 2);
    b.msg('  ' + alvo.nome + (t.ok ? ' resiste (' + t.r + '≤' + t.v + ')' : ' falha (' + t.r + '>' + t.v + ')') + (eva ? ' [Evasão]' : '') + ': ' + dn + ' de ' + tipo.toLowerCase() + '.', t.ok ? 'info' : 'acerto');
    if (dn > 0) b.dano(alvo, dn, tipo, u);
    return !t.ok;
  }
  const EFEITOS = {
    dardo_arcano(u, alvo, s) {
      const n = Math.min(5, s), cand = this.alvosDardo(u);
      if (this.escolheDardos && u.pj && n > 1 && cand.length > 1) { this.pendDardos = { u, n, principal: alvo, cand: cand.map(x => x.id) }; this.msg('  ' + n + ' dardos: o jogador escolhe o alvo de cada um.', 'info'); return; }
      this.lancarDardos(u, [{ alvo, n }], alvo);
    },
    faisca(u, alvo, s) {
      const dd = s === 1 ? 2 : s === 2 ? 3 : 4, saltos = s === 1 ? 0 : s === 2 ? 1 : 2, atingidos = [alvo];
      const dano = dadosTxt(dd, 6);   // o dano é rolado uma vez e vale para todos os atingidos
      this.msg('  Dano da magia: ' + dano + ' de elétrico.', 'info');
      danoRes(this, u, alvo, dano, 'Elétrico', ['ref', 'metade']);
      let ult = alvo;
      for (let i = 0; i < saltos; i++) {
        const prox = this.inimigos(u).filter(x => this.ativo(x) && !atingidos.includes(x) && this.dist(ult, x) <= 3).sort((p, q) => this.dist(ult, p) - this.dist(ult, q))[0];
        if (!prox) break; atingidos.push(prox); ult = prox;
        this.ev({ tipo: 'fx', fx: 'raio', de: ult.id, para: prox.id, cor: '#bfe8ff' });
        danoRes(this, u, prox, dano, 'Elétrico', ['ref', 'metade']);
      }
    },
    bola_de_fogo(u, ponto, s) {
      const dd = s === 1 ? 2 : s === 2 ? 4 : 6, raio = s === 1 ? 2 : s === 2 ? 3 : 4;
      const al = this.unidades.filter(x => this.naMesa(x) && this.naExplosao(x, ponto, raio));
      const dano = dadosTxt(dd, 6); this.msg('  Dano da magia: ' + dano + ' de fogo.', 'info'); this.fx('onda', null, null, '#ff7a2a', { ponto, raio, faixas: CC.faixasArea('bola_de_fogo', s) });
      for (const x of al) { const falhou = danoRes(this, u, x, dano, 'Fogo', ['ref', 'metade']); if (falhou && this.naMesa(x) && x.vivo && !x.cond.encharcado) x.cond.emChamas = true; }
    },
    sono(u, ponto, s) {
      const lim = s === 1 ? 8 : s === 2 ? 16 : 24; this.fx('onda', null, null, '#8ab4ff', { ponto, raio: 3, zzz: true });
      for (const x of this.unidades.filter(x => this.naMesa(x) && this.naExplosao(x, ponto, 3))) {
        if (!x.vivo || x.inconsciente) continue;
        if (/Morto-vivo|Constructo|Espírito/.test(x.tipoTxt || '')) { this.msg('  ' + x.nome + ' não é afetado.', 'info'); continue; }
        if (x.pv > lim) { this.msg('  ' + x.nome + ' tem PV demais.', 'info'); continue; }
        const t = this.salvar(x, 'von');
        if (t.ok) { this.msg('  ' + x.nome + ' resiste (' + t.r + '≤' + t.v + ').', 'info'); continue; }
        x.inconsciente = true; x.dormindo = true; this.msg('  ' + x.nome + ' adormece.', 'acerto'); this.baixa(x);
      }
    },
    lanca_de_gelo(u, alvo, s) {
      const dd = s === 1 ? 2 : s === 2 ? 3 : 5;
      const falhou = danoRes(this, u, alvo, dadosTxt(dd, 6), 'Frio', ['ref', 'metade']);
      if (falhou && alvo.vivo) { if (s >= 3) { alvo.cond.lento = { lanca: true }; this.msg('  A lança de gelo fica cravada em ' + alvo.nome + ', que fica Lento até gastar uma ação para arrancá-la.', 'info'); } else { alvo.cond.lento = { ate: u.lado }; this.msg('  ' + alvo.nome + ' fica Lento.', 'info'); } }
    },
    imposicao_maos(u, alvo, s) {
      if (/Morto-vivo|Constructo/.test(alvo.tipoTxt || '')) return;
      const n = s === 1 ? dadosTxt(1, 6) + 2 : s === 2 ? dadosTxt(2, 6) + 4 : dadosTxt(3, 6) + 6;
      this.msg('  ' + alvo.nome + ' recupera ' + this.curar(alvo, n) + ' PV.', 'cura');
    },
    oracao_cura(u, alvo, s) {
      const n = s === 1 ? 2 : s === 2 ? 4 : 6, f = s === 1 ? 4 : s === 2 ? 6 : 8;
      const lista = [alvo].concat(this.aliados(u).filter(x => x !== alvo && this.dist(u, x) <= 6).sort((a, b) => (a.pv / a.pvMax) - (b.pv / b.pvMax)));
      for (const x of ate(lista, n)) { this.fx('aura', x, null, '#7aeaa0'); this.msg('  ' + x.nome + ' recupera ' + this.curar(x, d(f)) + ' PV.', 'cura'); }
    },
    bencao_braco(u, alvo, s) {
      const n = s === 1 ? 1 : s === 2 ? 3 : 6, val = s >= 3 ? 2 : 1;
      const lista = [alvo].concat(this.aliados(u).filter(x => x !== alvo && this.dist(u, x) <= 6));
      for (const x of ate(lista, n)) { x.cond.bencaoBraco = { valor: val, rodadas: 10 }; this.fx('aura', x, null, '#ffd86b'); this.msg('  ' + x.nome + ' recebe +' + val + ' nos ataques.', 'cura'); }
    },
    bencao_fortaleza(u, alvo, s) {
      const n = s === 1 ? 1 : s === 2 ? 3 : 6, val = s >= 3 ? 2 : 1;
      const lista = [alvo].concat(this.aliados(u).filter(x => x !== alvo && this.dist(u, x) <= 6));
      for (const x of ate(lista, n)) { x.cond.bencaoFort = { valor: val, rodadas: 10 }; this.fx('aura', x, null, '#a8c8ff'); this.msg('  ' + x.nome + ' recebe +' + val + ' de CA.', 'cura'); }
    },
    neutralizar_veneno(u, alvo, s) {
      if (s >= 3) { alvo.imuneVeneno = true; this.msg('  ' + alvo.nome + ' ignora os efeitos de veneno por um dia.', 'cura'); }
      if (alvo.cond.envenenado) { delete alvo.cond.envenenado; this.msg('  ' + alvo.nome + ' deixa de estar Envenenado.', 'cura'); } else this.msg('  ' + alvo.nome + ' não está Envenenado.', 'info');
    },
    coluna_chamas(u, ponto, s) {
      const dd = s === 1 ? 2 : s === 2 ? 3 : 4, raio = s >= 3 ? 2 : 1;
      const dano = dadosTxt(dd, 6); this.msg('  Dano da magia: ' + dano + ' de fogo e radiante.', 'info'); this.fx('coluna', null, null, '#ffb040', { ponto, raio, faixas: CC.faixasArea('coluna_chamas', s) });
      for (const x of this.unidades.filter(x => this.naMesa(x) && this.naExplosao(x, ponto, raio))) {
        const falhou = danoRes2(this, u, x, dano, ['Fogo', 'Radiante'], ['ref', 'metade']); if (falhou && s >= 3 && this.naMesa(x) && x.vivo && !x.cond.encharcado) x.cond.emChamas = true;
      }
    },
    estrondo(u, ponto, s) {
      const dd = s === 1 ? 1 : s === 2 ? 2 : 4, raio = s === 1 ? 1 : s === 2 ? 2 : 3;
      const dano = dadosTxt(dd, 6); this.msg('  Dano da magia: ' + dano + ' de trovejante.', 'info'); this.fx('onda', null, null, '#e0e0ff', { ponto, raio, choque: true, faixas: CC.faixasArea('estrondo', s) });
      for (const x of this.unidades.filter(x => this.naMesa(x) && this.naExplosao(x, ponto, raio))) {
        const falhou = danoRes(this, u, x, dano, 'Trovejante', ['fort', 'metade']); if (falhou && this.naMesa(x) && x.vivo) x.cond.surdo = { rodadas: 10 };
      }
    },
    castigo(u, alvo, s) {
      if (!/Morto-vivo|Maligno/.test(alvo.tipoTxt || '')) { this.msg('  ' + alvo.nome + ' não é afetado (não é morto-vivo nem maligno).', 'info'); return; }
      danoRes(this, u, alvo, dadosTxt(s === 1 ? 2 : s === 2 ? 4 : 6, 6), 'Radiante', ['von', 'metade']);
    },
    espelho_falso(u, alvo, s) {
      const n = s === 1 ? 2 : s === 2 ? 3 : 4; u.cond.espelho = n;
      this.msg('  ' + n + ' cópias de ' + u.nome + ' surgem e imitam cada movimento. Cada acerto contra ele desfaz uma cópia.', 'cura'); this.fx('aura', u, null, '#d0b8ff'); this.fx('burst', u, null, '#e8d8ff');
    },
    invisibilidade(u, alvo, s) {
      alvo.cond.oculto = true; alvo.cond.invisivel = { s }; this.ev({ tipo: 'oculto', id: alvo.id, v: true }); this.fx('aura', alvo, null, '#b0b0e0');
      this.msg('  ' + alvo.nome + ' fica Invisível (Oculto)' + (s >= 3 ? ': atacar o revela só até o fim da própria vez.' : ': atacar, conjurar ou falar alto encerra a magia.'), 'cura');
    },
    cegar(u, alvo, s) {
      const t = this.salvar(alvo, 'fort');
      if (t.ok) { this.msg('  ' + alvo.nome + ' resiste (' + t.r + '≤' + t.v + ').', 'info'); return; }
      if (!(alvo.cond.cego && alvo.cond.cego.perm)) alvo.cond.cego = s === 1 ? { rodadas: 3 } : { rodadas: 0 };
      this.fx('burst', alvo, null, '#f0f0ff');
      this.msg('  ' + alvo.nome + ' falha (' + t.r + '>' + t.v + ') e fica Cego' + (s === 1 ? ' por 3 rodadas.' : ' até o fim da batalha.'), 'acerto');
    },
    chuva_laminas(u, ponto, s) {
      const dd = s === 1 ? 2 : s === 2 ? 3 : 4, raio = s === 1 ? 2 : s === 2 ? 3 : 4;
      const dano = dadosTxt(dd, 6); this.msg('  Dano da magia: ' + dano + ' de cortante.', 'info'); this.fx('onda', null, null, '#c8d0e0', { ponto, raio, faixas: CC.faixasArea('chuva_laminas', s) });
      for (const x of this.unidades.filter(x => this.naMesa(x) && this.naExplosao(x, ponto, raio))) {
        const falhou = danoRes(this, u, x, dano, 'Cortante', ['ref', 'metade']); if (falhou && this.naMesa(x) && x.vivo) x.cond.sangrando = (+x.cond.sangrando || 0) + 1;
      }
    },
    escudo_arcano(u, alvo, s) {
      u.cond.escudoArc = { bonus: s === 1 ? 3 : 5, ate: s >= 3 ? 'vez' : 'ataque' }; this.fx('aura', u, null, '#9fc4ff');
      this.msg('  Um escudo de força cerca ' + u.nome + ': +' + u.cond.escudoArc.bonus + ' de CA ' + (s >= 3 ? 'contra todos os ataques até o início da próxima vez dele.' : 'contra este ataque.'), 'cura');
    },
    toque_gelido(u, alvo, s) {
      const dano = dadosTxt(s === 1 ? 1 : s === 2 ? 2 : 4, 8); this.fx('burst', alvo, null, '#bfe8ff');
      const falhou = danoRes(this, u, alvo, dano, 'Frio', ['fort', 'metade']);
      if (falhou && alvo.vivo) { alvo.cond.lento = { ate: u.lado }; this.msg('  ' + alvo.nome + ' fica Lento até a próxima vez de ' + u.nome + '.', 'info'); }
      if (s >= 3 && alvo.vivo && alvo.cond.encharcado && !alvo.cond.preso) { alvo.cond.preso = { rodadas: 1 }; this.msg('  A água congela e ' + alvo.nome + ' fica Preso por uma rodada.', 'info'); }
    },
    santuario(u, alvo, s) {
      this.sustentar(u, 'santuario', [alvo]); alvo.cond.santuario = { por: u.id }; u.sust.rod = s >= 3 ? 999 : 10; this.fx('aura', alvo, null, '#fff3b0');
      this.msg('  ' + alvo.nome + ' fica sob Santuário (' + (s >= 3 ? 'até o fim da batalha' : '10 rodadas') + '): quem tentar atacá-lo faz Vontade e, falhando, perde a ação. A magia acaba se ele atacar ou conjurar magia ofensiva.', 'cura');
    },
    protecao(u, alvo, s) {
      this.sustentar(u, 'protecao', [alvo]); alvo.cond.protecao = { res: s >= 2 ? 10 : 0, imune: s >= 3 }; u.sust.rod = 10; this.fx('aura', alvo, null, '#ffeaa0');
      this.msg('  ' + alvo.nome + ' recebe Proteção por 10 rodadas: +2 de CA contra mortos-vivos e criaturas malignas' + (s >= 2 ? ', +10 nas resistências contra eles' : '') + (s >= 3 ? ', e eles não conseguem enfeitiçá-lo nem possuí-lo.' : '.'), 'cura');
    },
    ordem(u, alvo, s) {
      const n = s, lista = [alvo].concat(this.inimigos(u).filter(x => x !== alvo && this.ativo(x) && this.dist(u, x) <= 6 && this.veAlvo(u, x)).sort((a, b) => this.dist(alvo, a) - this.dist(alvo, b)));
      for (const x of ate(lista, n)) {
        const t = this.salvar(x, 'von');
        if (t.ok) { this.msg('  ' + x.nome + ' resiste à ordem (' + t.r + '≤' + t.v + ').', 'info'); continue; }
        const w = ['pare', 'largue', 'fuja', 'venha', 'caia'].includes(this.palavraOrdem) ? this.palavraOrdem : 'pare';
        x.cond.ordem = w; x.ordemPor = u.id; this.fx('aura', x, null, '#ffe9a0');
        this.msg('  ' + x.nome + ' falha (' + t.r + '>' + t.v + ') e obedece à ordem "' + w[0].toUpperCase() + w.slice(1) + '" na próxima vez.', 'acerto');
      }
    },
    arma_espiritual(u, alvo, s) {
      this.sustentar(u, 'arma_espiritual', []); u.armaEsp = { s, rodadas: 10 }; this.fx('aura', u, null, '#fff0a0');
      this.msg('  Uma arma de luz surge ao lado de ' + u.nome + ' (' + (s === 1 ? '1d4' : s === 2 ? '1d6' : '1d8') + ' Radiante, 10 rodadas). Ela ataca no fim de cada vez dele.', 'cura');
    },
    infligir_ferimentos(u, alvo, s) {
      if (/Morto-vivo|Constructo/.test(alvo.tipoTxt || '')) { this.msg('  ' + alvo.nome + ' não é afetado.', 'info'); return; }
      const t = this.salvar(alvo, 'fort'), dn = dadosTxt(s, 6);
      if (!t.ok) { alvo.cond.semCura = { ate: u.lado }; this.msg('  ' + alvo.nome + ' falha e não recupera PV por ora.', 'acerto'); }
      const real = t.ok ? Math.floor(dn / 2) : dn;
      this.msg('  ' + alvo.nome + ' sofre ' + real + ' de dano necrótico.', 'acerto'); this.dano(alvo, real, 'Necrótico', u);
    }
  };

  CC.EFEITOS = EFEITOS; CC.danoRes = danoRes; CC.danoRes2 = danoRes2;
  /* ---------- IA dos inimigos ---------- */
  /* ---- Súcubo (Livro dos Monstros: Mudança de forma, Enfeitiçar, Drenagem de atributo pelo Beijo, Voo, Resistência à magia) ---- */
  B.subir = function (u) {
    const calcado = !!u.cond.sandalias;   // Sandálias de Hermod
    if (!(calcado || u.hab && u.hab.voo) || u.alto || u.cond.preso || u.cond.petrificado || (u.hab && u.hab.sucubo && u.aparencia === 'humana') || u.mov <= 0) return false;
    u.alto = true; u.mov = 0;   // subir gasta todo o movimento da vez
    this.msg(u.nome + (calcado ? ' sobe no ar com as sandálias.' : ' bate as asas e sobe (marcador de asa).') + ' Só criaturas que também voam o atingem em corpo a corpo.', 'info');
    this.ev({ tipo: 'fx', fx: 'aura', de: u.id, cor: '#d8d0ff' }); this.ev({ tipo: 'estado', id: u.id }); return true;
  };
  B.descer = function (u) {   // pousar gasta todo o movimento da vez
    if (!u.alto || u.mov <= 0) return false;
    if (this.nivelPos(u, u.pos) === null) { this.msg('Não há onde pousar: ' + u.nome + ' está sobre a borda de uma rocha.', 'info'); return false; }
    u.alto = false; u.mov = 0;
    this.msg(u.nome + ' pousa e fica à altura do solo.', 'info');
    this.ev({ tipo: 'fx', fx: 'aura', de: u.id, cor: '#b8a890' }); this.ev({ tipo: 'estado', id: u.id }); return true;
  };
  B.mudarForma = function (u) {
    if (!u.hab || !u.hab.sucubo || !u.acao) return false;
    u.acao = false;
    if (u.aparencia === 'humana') { u.aparencia = 'verdadeira'; this.msg(u.nome + ' revela a forma verdadeira: chifres, garras e asas de morcego. Pode voar (Subir).', 'info'); }
    else { u.aparencia = 'humana'; u.alto = false; this.msg(u.nome + ' assume a forma de uma mulher bela, sem asas e sem garras.', 'info'); }
    u.mov = Math.min(u.mov, this.deslHex(u)); this.ev({ tipo: 'fx', fx: 'burst', de: u.id, cor: '#d0306a' }); this.ev({ tipo: 'estado', id: u.id });
    return true;
  };
  B.semEncanto = function (alvo, u) {   // Proteção com 3 sucessos: mortos-vivos e malignos não o enfeitiçam
    if (!(alvo.cond.protecao && alvo.cond.protecao.imune && /Morto-vivo|Maligno/.test(u.tipoTxt || ''))) return false;
    this.msg('  ' + alvo.nome + ' está sob Proteção e não pode ser enfeitiçado por ' + u.nome + '.', 'info'); return true;
  };
  B.enfeiticar = function (u, alvo) {
    if (!u.hab || !u.hab.enfeiticar || !u.acao || !this.ativo(alvo) || alvo.lado === u.lado) return false;
    if (this.dist(u, alvo) > 6 || !this.veAlvo(u, alvo)) return false;
    u.acao = false; this.revelar(u, 'usa Enfeitiçar');
    if (alvo.cond.protecao && alvo.cond.protecao.imune && /Morto-vivo|Maligno/.test(u.tipoTxt || '')) { this.fx('aura', alvo, null, '#ffeaa0'); this.flutuar(alvo, 'Proteção!', '#ffeaa0'); this.msg(alvo.nome + ' está sob Proteção (3 sucessos) e não pode ser enfeitiçado por ' + u.nome + '.', 'info'); return true; }
    this.fx('proj', u, alvo, '#ff5fa2', { forma: 'coracao' });
    this.ctxEncanto = true; let t; try { t = this.salvar(alvo, 'von', alvo.cond.menteLivre ? 20 : 0); } finally { this.ctxEncanto = false; }
    if (t.ok) { this.msg(alvo.nome + ' resiste ao Enfeitiçar de ' + u.nome + '. [Vontade ' + t.r + ' ≤ ' + t.v + ']', 'info'); return true; }
    for (const x of this.unidades) if (x.cond.enfeiticado && x.cond.enfeiticado.por === u.id) delete x.cond.enfeiticado;   // um alvo por vez
    alvo.cond.enfeiticado = { por: u.id }; this.fx('burst', alvo, null, '#ff5fa2', { forma: 'coracao' }); this.fx('aura', alvo, null, '#ff8fc0');
    this.msg(alvo.nome + ' falha e fica Enfeitiçado por ' + u.nome + ' (não pode atacá-la nem prejudicá-la). [Vontade ' + t.r + ' > ' + t.v + ']', 'erro');
    this.ev({ tipo: 'estado', id: alvo.id }); this.checarFim(); return true;
  };
  /* Drenagem de atributo (Livro do Jogador, Combate). A perda sem duração persiste depois da batalha, na ficha do personagem (e.drenos), até uma Restauração.
     Quem chega a zero num atributo fica Inconsciente e só desperta depois de recuperar pelo menos 1 ponto. */
  CC.tirarAtributo = function (u, k, n) {   // devolve quanto tirou
    const base = u.attr0 || u.attr, m0 = CC.mod(base[k]), perda = Math.min(n, base[k]); base[k] -= perda; if (u.attr !== base) u.attr[k] = Math.max(0, u.attr[k] - perda); CC.recalcular(u);
    if (k === 'con' && u.pj) { const dm = CC.mod(base.con) - m0; if (dm) { u.pvMax = Math.max(1, u.pvMax + dm * u.nivel); u.pv = Math.min(u.pv, u.pvMax); } }
    return perda;
  };
  CC.semAtributo = u => !!(u.pj && !u.ajudante && u.attr && ['for', 'des', 'con', 'int', 'sab', 'car'].some(k => u.attr[k] <= 0));
  B.beijo = function (u, alvo) {
    const h = u.hab && u.hab.drenagem; if (!h || u.hab.beijo === undefined || !u.acao || this.dist(u, alvo) > 1) return false;
    const enf = alvo.cond.enfeiticado && alvo.cond.enfeiticado.por === u.id;
    if (this.nivel(alvo) !== this.nivel(u)) return false;   // o toque exige a mesma altura
    if (!(enf || alvo.cond.agarrado || alvo.cond.paralisado || alvo.inconsciente)) return false;
    u.acao = false; this.revelar(u, 'beija'); this.fx('burst', alvo, null, '#ff5fa2', { forma: 'coracao' });
    const r = CC.d(20), tot = r + u.hab.beijo, ca = this.ca(alvo, u);
    const acerta = enf || alvo.inconsciente || alvo.cond.paralisado || (r !== 1 && (r === 20 || tot >= ca));
    if (!acerta) { this.msg(u.nome + ' tenta beijar ' + alvo.nome + ' e erra. [d20 ' + r + '+' + u.hab.beijo + '=' + tot + ' vs CA ' + ca + ']', 'erro'); return true; }
    this.msg(u.nome + ' beija ' + alvo.nome + (enf ? ' (vítima voluntária).' : '.'), 'acerto');
    const t = this.salvar(alvo, h.res);
    if (t.ok) { this.msg('  ' + alvo.nome + ' resiste à drenagem. [' + (h.res === 'von' ? 'Vontade' : 'Fortitude') + ' ' + t.r + ' ≤ ' + t.v + ']', 'info'); return true; }
    const pvAntes = alvo.pvMax, perda = CC.tirarAtributo(alvo, h.attr, h.n);
    if (alvo.pj) (alvo.drenos = alvo.drenos || []).push({ attr: h.attr, n: perda, rod: 0, fica: true });
    if (alvo.pvMax !== pvAntes) this.msg('  O modificador de Constituição cai: PV máximos ' + (alvo.pvMax - pvAntes) + ' (agora ' + alvo.pvMax + ').', 'acerto');
    this.msg('  ' + alvo.nome + ' perde ' + h.n + ' ponto de ' + h.nome + ' (agora ' + alvo.attr[h.attr] + '), até a magia Restauração. [Vontade ' + t.r + ' > ' + t.v + ']', 'acerto');
    delete alvo.cond.enfeiticado; this.msg('  O encanto se desfaz: a drenagem feriu ' + alvo.nome + '.', 'info');
    if (alvo.attr[h.attr] <= 0 && alvo.pj && !alvo.inconsciente) { alvo.inconsciente = true; this.msg(alvo.nome + ' chega a ' + h.nome + ' 0 e fica Inconsciente.', 'erro'); this.baixa(alvo); }
    this.ev({ tipo: 'estado', id: alvo.id }); this.checarFim(); return true;
  };
  B.turnoSucubo = function (u) { return this.rodarSync(this.turnoSucuboG(u)); };
  B.turnoSucuboG = function* (u) {   // desce para lutar em corpo a corpo e, se ferida, sobe de novo ao fim da vez
    yield* this.turnoSucubo0G(u);
    if (u.vivo && u.aparencia === 'verdadeira' && !u.alto && u.pv < u.pvMax && !this.fim) this.subir(u);
  };
  B.turnoSucubo0G = function* (u) {
    const herois = this.inimigos(u).filter(x => this.ativo(x));
    const enf = this.unidades.find(x => x.cond.enfeiticado && x.cond.enfeiticado.por === u.id && this.naMesa(x) && x.vivo);
    const aproximar = (alvo, meta) => this.iaAproximar(u, alvo, meta);   // vai até a distância meta (ou o mais perto possível)

    if (enf) {   // vítima enfeitiçada: aproxima-se e beija
      if (this.dist(u, enf) > 1) aproximar(enf, 1);
      if (this.dist(u, enf) <= 1 && u.acao) { if (u.alto && !enf.alto) this.descer(u); if (this.nivel(u) === this.nivel(enf)) this.beijo(u, enf); }
      this.checarFim(); return;
    }
    const candidatos = herois.filter(x => !x.cond.enfeiticado).sort((a, b) => this.dist(u, a) - this.dist(u, b));
    if (candidatos.length && u.acao) {
      const alvo = candidatos[0];
      if (this.dist(u, alvo) > 6 || !this.veAlvo(u, alvo)) aproximar(alvo, 5);
      if (this.dist(u, alvo) <= 6 && this.veAlvo(u, alvo)) { this.enfeiticar(u, alvo); return; }
    }
    // sem vítima possível: revela a forma verdadeira e luta com as garras
    if (u.aparencia === 'humana' && u.acao) { this.mudarForma(u); return; }
    const atqs = this.ataquesDe(u), alvo = herois.sort((a, b) => this.dist(u, a) - this.dist(u, b))[0];
    if (!alvo || !atqs.length) return;
    if (this.dist(u, alvo) > 1) aproximar(alvo, 1);
    if (this.dist(u, alvo) <= 1 && u.acao) { if (u.alto && !alvo.alto) this.descer(u); if (this.nivel(u) !== this.nivel(alvo)) return; u.acao = false; if (this.santuarioBloqueia(u, alvo)) { this.checarFim(); return; } const a = atqs[0]; for (let i = 0; i < a.n; i++) { if (!this.ativo(alvo)) break; yield* this.atacar1g(u, alvo, a, {}); } this.checarFim(); }
  };
  B.distPonto2 = function (u, pos, alvo) { // distância mínima da unidade (se estivesse em pos) ao alvo
    let m = 99; for (const x of this.cels(u, pos)) for (const y of this.cels(alvo)) m = Math.min(m, hd(x, y)); return m;
  };
})(typeof window !== 'undefined' ? window : globalThis);
