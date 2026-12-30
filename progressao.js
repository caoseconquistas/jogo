/* Construção do personagem, XP, tesouro, subida de nível e progresso das aventuras (Livro do Jogador: Personagens; Livro do Mestre: Recompensas). */
(function (root) {
  'use strict';
  const CC = root.CC, d = CC.d, mod = CC.mod;
  const MAX_NIVEL = 10, MAX_ATTR = 18;
  const NOMES_ATR = { for: 'Força', des: 'Destreza', con: 'Constituição', int: 'Inteligência', sab: 'Sabedoria', car: 'Carisma' };
  CC.NOMES_ATR = NOMES_ATR;
  const pick = l => l[Math.floor(Math.random() * l.length)];
  const embaralha = l => l.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  // "2d6", "1d6+1", "4d6" → número
  const rolar = (txt) => { const m = /^(\d+)d(\d+)([+-]\d+)?$/.exec(txt); let s = 0; for (let i = 0; i < +m[1]; i++) s += d(+m[2]); return s + (m[3] ? +m[3] : 0); };
  CC.rolarExpr = rolar;

  /* ---------- atributos e dinheiro iniciais ---------- */
  CC.rolarAtributo = function () { const x = [d(6), d(6), d(6), d(6)].sort((a, b) => a - b); return x[1] + x[2] + x[3]; };   // 4d6, descarta o menor
  CC.rolarSeisAtributos = function () { const r = []; for (let i = 0; i < 6; i++) r.push(CC.rolarAtributo()); return r; };
  CC.rolarOuroInicial = () => (d(6) + d(6) + d(6)) * 10;
  CC.nivelPorXp = function (xp) { let n = 1; CC.XP_NIVEL.forEach((x, i) => { if (xp >= x) n = i + 1; }); return Math.min(MAX_NIVEL, n); };
  CC.rolarPVNivel = (classe, con) => Math.max(1, d(CC.CLASSES[classe].dado) + mod(con));
  CC.magiasNoNivel = (classe, nivel) => (CC.linhaClasse(classe, nivel).magias || 0);
  CC.limiteMagias = (classe, nivel) => { const p = CC.POOL_MAGIA[classe]; return Math.min(CC.magiasNoNivel(classe, nivel), p ? p().length : 0); };
  CC.periciasEscolhiveis = (classe, treinadas) => CC.PER_CLASSE[classe].lista.filter(x => treinadas.indexOf(x) < 0);

  /* ---------- equipamento inicial automático (recrutas) ---------- */
  const PREF_ARMA = {
    guerreiro: ['espada_longa', 'machado_batalha', 'espada_curta', 'machadinha', 'maca', 'adaga'], clerigo: ['maca', 'martelo_guerra', 'mangual', 'bordao', 'funda'],
    mago: ['adaga', 'bordao', 'funda'], ladrao: ['espada_curta', 'adaga', 'azagaia'], anao: ['machado_batalha', 'martelo_guerra', 'machadinha', 'adaga'],
    elfo: ['espada_longa', 'espada_curta', 'adaga'], halfling: ['funda'], gnomo: ['besta_leve', 'adaga'], paladino: ['espada_longa', 'maca', 'espada_curta', 'adaga'],
    druida: ['bordao', 'azagaia', 'funda'], meioelfo: ['espada_curta', 'adaga'], meioorc: ['machado_batalha', 'espada_longa', 'maca', 'adaga']
  };
  const pAr = id => CC.ARMAS[id].preco, pAm = id => CC.ARMADURAS[id].preco, pEs = id => CC.ESCUDOS[id].preco;
  // Compra arma, armadura e escudo com o dinheiro da ficha, na ordem: a arma mais barata da lista, a melhor armadura, o melhor escudo e, com o que sobra, a melhor arma.
  CC.comprarAuto = function (e) {
    const cl = CC.CLASSES[e.classe], eq = e.equip;
    const armas = (PREF_ARMA[e.classe] || []).filter(id => CC.ARMAS[id] && cl.armas(CC.ARMAS[id]));
    const tem = eq.arma && eq.arma !== 'desarmado';
    if (!tem && armas.length) { const barata = armas.slice().sort((a, b) => pAr(a) - pAr(b))[0]; if (pAr(barata) <= e.ouro) { eq.arma = barata; e.ouro -= pAr(barata); } }
    const arms = cl.arm.filter(k => k !== 'nenhuma').sort((a, b) => CC.ARMADURAS[b].ca - CC.ARMADURAS[a].ca).filter(k => pAm(k) <= e.ouro);
    if (arms.length) { eq.arm = arms[0]; e.ouro -= pAm(arms[0]); }
    const umaMao = () => eq.arma && eq.arma !== 'desarmado' && CC.ARMAS[eq.arma].mao === 1;
    const escs = cl.esc.filter(k => k !== 'nenhum').sort((a, b) => CC.ESCUDOS[b].ca - CC.ESCUDOS[a].ca).filter(k => pEs(k) <= e.ouro);
    if (escs.length && umaMao()) { eq.esc = escs[0]; e.ouro -= pEs(escs[0]); }
    if (e.classe !== 'halfling') {   // melhora a arma com o que sobrou
      const atual = eq.arma && eq.arma !== 'desarmado' ? pAr(eq.arma) : 0;
      const melhor = armas.filter(id => pAr(id) > atual && pAr(id) - atual <= e.ouro && !(CC.ARMAS[id].mao === 2 && eq.esc !== 'nenhum')).sort((a, b) => pAr(b) - pAr(a))[0];
      if (melhor) { e.ouro -= pAr(melhor) - atual; eq.arma = melhor; }
    }
    return e;
  };

  /* ---------- criação ---------- */
  // Entrada de elenco no nível 1 com XP 0 (ou no nível pedido, com o XP mínimo dele). O Halfling começa com a funda.
  CC.novaEntrada = function (o) {
    const nivel = o.nivel || 1, base = CC.ELENCO0.find(x => x.classe === o.classe) || CC.ELENCO0[0];
    const e = { id: o.id, sexo: o.sexo || 'M', nome: o.nome, classe: o.classe, nivel, cor: base.cor, attrs: Object.assign({}, o.attrs), xp: CC.XP_NIVEL[nivel - 1],
      equip: Object.assign({ arma: o.classe === 'halfling' ? 'funda' : 'desarmado', arma2: null, arm: 'nenhuma', esc: 'nenhum' }, o.equip || {}),
      inv: (o.inv || []).slice(), ouro: o.ouro || 0, per: { treinadas: (o.per || { treinadas: [] }).treinadas.slice(), espec: ((o.per || {}).espec || []).slice() }, magias: (o.magias || []).slice() };
    if (o.principal) e.principal = true;
    if (o.recruta) e.recruta = true;
    return e;
  };
  // Escolhas automáticas de um passo de nível (recrutas): atributos no principal e depois na Constituição, perícias na ordem de preferência, magias sorteadas.
  CC.escolhasAuto = function (e) {
    const p = CC.passoNivel(e), esc = { attrs: {}, per: null, magias: [], espec: null };
    if (p.pontos) {
      let resta = p.pontos; const ordem = [CC.PRINC[e.classe], 'con', 'des', 'for', 'sab', 'int', 'car'];
      const a = Object.assign({}, e.attrs);
      for (const k of ordem) { while (resta > 0 && a[k] < MAX_ATTR) { a[k]++; esc.attrs[k] = (esc.attrs[k] || 0) + 1; resta--; } }
    }
    if (p.pericia) esc.per = CC.perPadrao(e.classe, 99).treinadas.concat(CC.periciasEscolhiveis(e.classe, e.per.treinadas)).find(x => e.per.treinadas.indexOf(x) < 0 && CC.PER_CLASSE[e.classe].lista.indexOf(x) >= 0) || null;
    if (p.espec) esc.espec = e.per.treinadas.filter(x => (e.per.espec || []).indexOf(x) < 0)[0] || null;
    if (p.magias) esc.magias = embaralha(p.pool).slice(0, p.magias);
    return esc;
  };
  // Cria o recruta da Taverna: constrói no 1º nível (4d6, PV, perícias, magias, 3d6×10 mo × nível, equipamento) e avança sozinho até o nível sorteado.
  // Contratação: o valor pago vira o ouro que o contratado leva na mochila (ver DIFERENCAS_JOGO_X_LIVROS.txt)
  CC.CUSTO_CONTRATO = { 1: 0, 2: 200, 3: 400, 4: 800 };
  CC.custoContratacao = e => (e.recruta && !e.contratado) ? (CC.CUSTO_CONTRATO[e.nivel] || 0) : 0;
  // Paga com o ouro do grupo (o principal primeiro). Retorna {ok, txt}.
  CC.contratar = function (id) {
    const e = CC.ELENCO.find(x => x.id === id), c = CC.custoContratacao(e);
    if (c > 0) {
      const mem = CC.grupoIds.map(i => CC.ELENCO.find(x => x.id === i)).filter(Boolean), tot = mem.reduce((s, x) => s + (x.ouro || 0), 0);
      if (tot < c) return { ok: false, txt: 'O grupo tem ' + tot + ' mo e a contratação de ' + e.nome + ' custa ' + c + ' mo.' };
      let falta = c; for (const x of mem) { const t = Math.min(x.ouro || 0, falta); x.ouro -= t; falta -= t; }
    }
    e.contratado = true; delete e.esperando; CC.grupoIds = CC.grupoIds.concat([id]);
    return { ok: true, txt: e.nome + ' foi contratado' + (c ? ' por ' + c + ' mo, que ele leva na mochila' : '') + '.' };
  };
  CC.criarRecruta = function (o) {
    const nivel = o.nivel;
    // Só o maior valor tem destino certo (o atributo principal); os outros ficam na ordem em que saíram.
    const nums = CC.rolarSeisAtributos(), maior = nums.splice(nums.indexOf(Math.max(...nums)), 1)[0], prin = CC.PRINC[o.classe];
    const attrs = {}; attrs[prin] = maior; CC.ATR.filter(k => k !== prin).forEach((k, i) => { attrs[k] = nums[i]; });
    const pc = CC.PER_CLASSE[o.classe], lista = embaralha(pc.lista.filter(x => pc.fixas.indexOf(x) < 0));
    const per = { treinadas: pc.fixas.concat(lista.slice(0, pc.n)), espec: [] };
    const pool = CC.POOL_MAGIA[o.classe] ? embaralha(CC.POOL_MAGIA[o.classe]()) : [];
    const e = CC.novaEntrada({ id: o.id, nome: o.nome, sexo: o.sexo, classe: o.classe, nivel: 1, attrs, per, magias: pool.slice(0, CC.limiteMagias(o.classe, 1)), recruta: true });
    CC.PV_FIXO[e.id] = CC.rolarPVNivel(o.classe, attrs.con);
    for (let n = 2; n <= nivel; n++) { e.xp = CC.XP_NIVEL[n - 1]; CC.subirNivel(e, CC.escolhasAuto(e)); }
    e.xp = CC.XP_NIVEL[nivel - 1];
    e.ouro = CC.rolarOuroInicial() * nivel;   // orçamento só para o equipamento inicial (Livro do Mestre, Um Novo Personagem)
    CC.comprarAuto(e);
    e.inv = ['P:cura'];   // todo aventureiro começa com uma poção de cura
    e.ouro = nivel === 1 ? CC.rolarOuroInicial() : CC.CUSTO_CONTRATO[nivel];   // na mochila: 3d6 x 10 mo no nível 1; nos demais, o valor da contratação
    e.pvAtual = CC.PV_FIXO[e.id];
    return e;
  };
  // Constrói o personagem principal e começa o jogo. `c`: {nome, sexo, classe, attrs, per, magias}. Retorna a entrada.
  // Elenco de teste: os doze personagens prontos da Taverna, todos no 1º nível, com XP 0 e ficha completa (atributos, equipamento, ouro, perícias e magias do nível).
  CC.elencoNivel1 = function () {
    return CC.ELENCO0.map(o => {
      const e = JSON.parse(JSON.stringify(o));
      e.nivel = 1; e.xp = 0; e.principal = false; e.recruta = false;
      e.per = CC.perPadrao(e.classe, 1);
      if (e.magias) e.magias = e.magias.filter(m => CC.MAGIAS[m]).slice(0, CC.limiteMagias(e.classe, 1));
      delete e.pvAtual;
      e.inv = ['P:cura']; e.ouro = CC.rolarOuroInicial();   // mochila: uma poção de cura e 3d6 x 10 mo
      return e;
    });
  };
  CC.recrutasLiberados = false;   // os aventureiros sorteados só aparecem na Taverna depois da primeira aventura concluída
  CC.novoJogoCriado = function (c) {
    CC.ELENCO.length = 0;
    CC.elencoNivel1().forEach(e => CC.ELENCO.push(e));
    for (const k in CC.PV_FIXO) delete CC.PV_FIXO[k];
    CC.progresso = {}; CC.concluidas = {}; CC.emAventura = null; CC.recrutasLiberados = false;
    const id = 'pj_' + Math.floor(Math.random() * 1e6);
    const e = CC.novaEntrada({ id, nome: c.nome, sexo: c.sexo, classe: c.classe, attrs: c.attrs, per: c.per, magias: c.magias, principal: true, ouro: CC.rolarOuroInicial() });
    CC.PV_FIXO[id] = CC.rolarPVNivel(c.classe, c.attrs.con);
    e.pvAtual = CC.PV_FIXO[id];
    e.inv = (e.inv || []).concat(['P:cura']);
    CC.ELENCO.unshift(e); CC.grupoIds = [id];
    return e;
  };

  /* ---------- subida de nível ---------- */
  CC.nivelPendente = e => Math.max(0, Math.min(MAX_NIVEL, CC.nivelPorXp(e.xp || 0)) - e.nivel);
  // O que o próximo nível exige do jogador.
  CC.passoNivel = function (e) {
    const n = e.nivel + 1, pool = CC.POOL_MAGIA[e.classe] ? CC.POOL_MAGIA[e.classe]().filter(m => (e.magias || []).indexOf(m) < 0) : [];
    const nov = Math.max(0, Math.min(CC.limiteMagias(e.classe, n), (e.magias || []).length + pool.length) - (e.magias || []).length);
    return { nivel: n, pontos: (n === 4 || n === 7) ? 2 : 0, pericia: n === 4 || n === 7, espec: e.classe === 'ladrao' && (n === 5 || n === 9), magias: nov, pool };
  };
  // Aplica um nível. `esc`: {attrs:{for:1,...}, per:'Nome', espec:'Nome', magias:['id',...]}. Retorna {ok, txt} (e não muda nada se a escolha for inválida).
  CC.subirNivel = function (e, esc) {
    esc = esc || {};
    if (CC.nivelPendente(e) < 1) return { ok: false, txt: e.nome + ' não tem XP para o próximo nível.' };
    const p = CC.passoNivel(e), soma = Object.values(esc.attrs || {}).reduce((s, x) => s + x, 0);
    if (soma !== p.pontos) return { ok: false, txt: 'Distribua exatamente ' + p.pontos + ' ponto(s) de atributo.' };
    for (const k in (esc.attrs || {})) if (esc.attrs[k] < 0 || e.attrs[k] + esc.attrs[k] > MAX_ATTR) return { ok: false, txt: 'Nenhum atributo passa de ' + MAX_ATTR + '.' };
    if (p.pericia && !(esc.per && CC.periciasEscolhiveis(e.classe, e.per.treinadas).indexOf(esc.per) >= 0)) return { ok: false, txt: 'Escolha uma perícia da lista da classe.' };
    if (p.espec && !(esc.espec && e.per.treinadas.indexOf(esc.espec) >= 0 && (e.per.espec || []).indexOf(esc.espec) < 0)) return { ok: false, txt: 'Escolha uma perícia treinada, diferente das especializações anteriores.' };
    const novas = esc.magias || [];
    if (novas.length !== p.magias || novas.some((m, i) => p.pool.indexOf(m) < 0 || novas.indexOf(m) !== i)) return { ok: false, txt: 'Escolha ' + p.magias + ' magia(s) nova(s) da lista.' };
    const conAntes = mod(e.attrs.con), velho = CC.usosMax(e.classe, e.nivel);
    for (const k in (esc.attrs || {})) e.attrs[k] += esc.attrs[k];
    const dcon = mod(e.attrs.con) - conAntes;
    const dado = CC.rolarPVNivel(e.classe, e.attrs.con), retro = dcon * e.nivel;   // um modificador de Constituição maior vale para todos os níveis
    const ganho = dado + retro;
    e.nivel = p.nivel;
    CC.PV_FIXO[e.id] = (CC.PV_FIXO[e.id] || 0) + ganho;
    if (e.pvAtual !== undefined && e.pvAtual !== null) e.pvAtual = Math.min(CC.PV_FIXO[e.id], e.pvAtual + ganho);
    if (esc.per) e.per.treinadas.push(esc.per);
    if (esc.espec) { e.per.espec = (e.per.espec || []).concat([esc.espec]); }
    novas.forEach(m => e.magias.push(m));
    const novo = CC.usosMax(e.classe, e.nivel);
    if (e.usos) for (const k in novo) e.usos[k] = (e.usos[k] === undefined ? 0 : e.usos[k]) + (novo[k] - (velho[k] || 0));
    const pa = []; for (const k in (esc.attrs || {})) pa.push(NOMES_ATR[k] + ' +' + esc.attrs[k]);
    return { ok: true, dado, retro, ganho, txt: e.nome + ' chega ao nível ' + e.nivel + '. PV: ' + (dado >= 0 ? '+' : '') + dado + (retro ? ' e ' + (retro > 0 ? '+' : '') + retro + ' pelo novo modificador de Constituição' : '') + '.' + (pa.length ? ' ' + pa.join(', ') + '.' : '') + (esc.per ? ' Perícia: ' + esc.per + '.' : '') + (esc.espec ? ' Especialização: ' + esc.espec + '.' : '') + (novas.length ? ' Magias: ' + novas.map(m => CC.MAGIAS[m].nome).join(', ') + '.' : '') };
  };

  /* ---------- tesouro A (Livro do Mestre, Recompensas) ---------- */
  // linha: [até d%, moedas (n d6 × mult), gemas (expr, valor), pergaminhos, incomuns, raros]
  const TAB_A = [
    [10, [4, 10], ['2d6', 10], null, null, null], [30, [8, 10], ['1d4', 50], '1d1', null, null], [60, [3, 50], ['1d6+1', 50], '1d2', null, null],
    [80, [4, 50], ['2d6', 50], '1d2', '1d1', null], [92, [6, 50], ['3d6', 50], '1d3', '1d2', null], [98, [9, 50], ['2d6', 100], '1d4', '1d2', null],
    [100, [8, 100], ['3d6', 100], '1d4', '1d2', '1d1']
  ];
  // Magia do pergaminho (d%): só as magias que já existem no jogo; o resultado de uma magia ainda ausente é sorteado de novo.
  // Tabela "Magia do pergaminho" (Livro do Mestre, Tesouros). Uma magia que não esteja no jogo é sorteada de novo.
  const MAG_TAB = [[1,4,"Luz"],[5,8,"Faísca"],[9,12,"Apagar"],[13,16,"Consertar"],[17,20,"Ilusão Menor"],[21,24,"Sussurro"],[25,28,"Mão Invisível"],[29,32,"Escrita Oculta"],[33,34,"Dardo Arcano"],[35,36,"Escudo Arcano"],[37,38,"Queda Suave"],[39,40,"Visão no Escuro"],[41,42,"Andar nas Paredes"],[43,44,"Corda Animada"],[45,46,"Piso Escorregadio"],[47,48,"Névoa"],[49,50,"Destrancar"],[51,52,"Trancar"],[53,53,"Passo Rápido"],[54,54,"Sentir Vida"],[55,55,"Detectar Pensamentos"],[56,56,"Ver o Oculto"],[57,57,"Línguas"],[58,58,"Silêncio"],[59,59,"Toque Gélido"],[60,60,"Escuridão"],[61,61,"Mão Ardente"],[62,62,"Aumentar/Reduzir"],[63,63,"Cegar"],[64,64,"Pavor"],[65,65,"Levitar"],[66,66,"Ouvido Distante"],[67,67,"Respirar na Água"],[68,68,"Disfarce Ilusório"],[69,69,"Sono"],[70,70,"Teia"],[71,71,"Palavra Dolorosa"],[72,72,"Passo Nebuloso"],[73,73,"Fascinar"],[74,74,"Imobilizar"],[75,75,"Lança de Gelo"],[76,76,"Raio Fulminante"],[77,77,"Toque Vampírico"],[78,78,"Enfeitiçar"],[79,79,"Confundir"],[80,80,"Grilhões Etéreos"],[81,81,"Sugestão"],[82,82,"Vestes de Chamas"],[83,83,"Invisibilidade"],[84,84,"Resguardo contra Energia"],[85,85,"Sopro Pútrido"],[86,86,"Espelho Falso"],[87,87,"Atravessar Rochas"],[88,88,"Marionete"],[89,89,"Barreira"],[90,90,"Chuva de Lâminas"],[91,91,"Pele de Pedra"],[92,92,"Olho Enviado"],[93,93,"Nome Verdadeiro"],[94,94,"Bola de Fogo"],[95,95,"Refletir"],[96,96,"Contramagia"],[97,97,"Carne em Pedra"],[98,98,"Campo Antimagia"],[99,99,"Polimorfia"],[100,100,"Teleporte"]];
  const porNome = n => Object.keys(CC.MAGIAS).find(k => CC.MAGIAS[k].tipo === 'arcana' && CC.MAGIAS[k].nome.toLowerCase() === n.toLowerCase());
  CC.rolarMagiaPergaminho = function () {
    for (;;) { const r = d(100), l = MAG_TAB.find(x => r >= x[0] && r <= x[1]), k = l && porNome(l[2]); if (k && !CC.MAGIAS[k].longa) return k; }
  };
  CC.rolarPergaminho = function () {   // sucessos pela coluna A: 1 (01–70), 2 (71–95), 3 (96–00)
    const m = CC.rolarMagiaPergaminho(), r = d(100), suc = r <= 70 ? 1 : r <= 95 ? 2 : 3;
    return 'S:' + m + ':' + Math.min(3, Math.max(suc, CC.MAGIAS[m].min || 1));
  };
  CC.rolarTesouroA = function () {
    const r = d(100), lin = TAB_A.find(l => r <= l[0]);
    const moedas = rolar(lin[1][0] + 'd6') * lin[1][1], ng = rolar(lin[2][0]), valorGemas = ng * lin[2][1];
    const nP = lin[3] ? rolar(lin[3]) : 0, nI = lin[4] ? rolar(lin[4]) : 0, nR = lin[5] ? rolar(lin[5]) : 0;
    const perg = [], poc = [];
    for (let i = 0; i < nP; i++) perg.push(CC.rolarPergaminho());
    // Objetos encantados: só os consumíveis que existem no jogo (poções da raridade sorteada).
    const daRar = rar => { const l = Object.keys(CC.POCOES).filter(k => CC.POCOES[k].rar === rar); return l.length ? 'P:' + pick(l) : null; };
    for (let i = 0; i < nI; i++) { const x = daRar('incomum'); if (x) poc.push(x); }
    for (let i = 0; i < nR; i++) { const x = daRar('raro'); if (x) poc.push(x); }
    return { d100: r, moedas, nGemas: ng, valorGema: lin[2][1], valorGemas, pergaminhos: perg, pocoes: poc, total: moedas + valorGemas };
  };
  CC.rolarTesouro = function (tabela) { if (tabela === 'A') return CC.rolarTesouroA(); throw new Error('Tabela de tesouro ' + tabela + ' ainda não existe.'); };

  /* ---------- recompensas ---------- */
  // Divide XP e tesouro entre os participantes (entradas do elenco). O resto das moedas fica com o primeiro da lista.
  CC.aplicarRecompensa = function (vivos, xpBatalha, tesouro, dist) {   // dist: id do aventureiro que fica com cada objeto (pergaminhos e depois poções); sem ele, a ordem do grupo
    const n = Math.max(1, vivos.length), rel = { xpCada: 0, ouroCada: 0, itens: [], subiram: [], n };
    const xpTotal = (xpBatalha || 0) + (tesouro ? tesouro.total : 0);
    rel.xpCada = Math.floor(xpTotal / n); rel.xpBatalha = Math.floor((xpBatalha || 0) / n); rel.xpTesouro = tesouro ? Math.floor(tesouro.total / n) : 0;
    vivos.forEach(e => { e.xp = (e.xp || 0) + rel.xpCada; });
    if (tesouro) {
      rel.ouroCada = Math.floor(tesouro.total / n); const resto = tesouro.total - rel.ouroCada * n;
      vivos.forEach((e, i) => { e.ouro = (e.ouro || 0) + rel.ouroCada + (i === 0 ? resto : 0); });
      rel.ouroResto = resto;
      tesouro.pergaminhos.concat(tesouro.pocoes, tesouro.objetos || []).forEach((id, i) => { const e = (dist && vivos.find(x => x.id === dist[i])) || vivos[i % n]; e.inv.push(id); rel.itens.push({ id, para: e.nome }); });
    }
    vivos.forEach(e => { const p = CC.nivelPendente(e); if (p > 0) rel.subiram.push({ nome: e.nome, niveis: p }); });
    return rel;
  };

  /* ---------- aventuras: pontos do mapa ---------- */
  CC.progresso = {};
  CC.concluidas = {};   // aventuras já terminadas ao menos uma vez: só por elas o grupo pode passar
  /* Uma aventura se enfrenta de uma vez. Fugir, sair do lugar ou fazer um descanso longo é desistir: ela recomeça da primeira batalha.
     XP e tesouro de todas as batalhas ficam guardados em CC.emAventura e só são rolados e divididos na última, entre os sobreviventes.
     As noites de Ostren (semMapa) têm um descanso antes de cada batalha e pagam uma por uma. */
  CC.emAventura = null;   // { id, xp, tabelas }
  CC.deUmaVez = ponto => !!ponto && !ponto.livre && !ponto.semMapa;
  CC.desistir = function () {
    const c = CC.emAventura; if (!c) return ''; CC.emAventura = null; CC.progresso[c.id] = 0;
    return 'O grupo desistiu de ' + CC.ponto(c.id).nome + ': perde ' + c.xp + ' XP e o tesouro, e a aventura recomeça da primeira batalha.';
  };
  // O que o grupo perde se desistir agora ('' fora de uma aventura)
  CC.avisoDesistir = function () {
    const c = CC.emAventura; if (!c) return ''; const n = CC.progresso[c.id] || 0;
    return 'O grupo está no meio de ' + CC.ponto(c.id).nome + '. Isso conta como desistir: ele perde ' + c.xp + ' XP e o tesouro ' + (n > 1 ? 'das ' + n + ' batalhas vencidas' : 'da batalha vencida') + ', e a aventura recomeça da primeira.';
  };
  const somar = l => l.length < 2 ? l[0] || null : l.reduce((a, t) => ({ d100: a.d100 + ', ' + t.d100, moedas: a.moedas + t.moedas, partes: (a.partes || [a]).concat(t), nGemas: a.nGemas + t.nGemas, valorGema: t.valorGema, valorGemas: a.valorGemas + t.valorGemas,
    pergaminhos: a.pergaminhos.concat(t.pergaminhos), pocoes: a.pocoes.concat(t.pocoes), objetos: (a.objetos || []).concat(t.objetos || []), total: a.total + t.total }));
  // Recompensa da batalha i, vencida com xp de criaturas: { xp, tesouro, tabelas, ultima, guardado }
  CC.recompensaDe = function (ponto, i, xp) {
    if (!ponto || ponto.livre || i !== (CC.progresso[ponto.id] || 0)) return { xp, ultima: false, tesouro: null, tabelas: [] };
    const bt = ponto.batalhas[i], fim = i === ponto.batalhas.length - 1, tab = bt.tesouro || (fim && ponto.tesouro) || null;
    if (!CC.deUmaVez(ponto)) return { xp, ultima: fim, tesouro: tab ? CC.rolarTesouro(tab) : null, tabelas: tab ? [tab] : [] };
    const c = CC.emAventura && CC.emAventura.id === ponto.id ? CC.emAventura : { xp: 0, tabelas: [] }, total = c.xp + xp, tabelas = c.tabelas.concat(tab || []);
    return fim ? { xp: total, ultima: true, tesouro: somar(tabelas.map(t => CC.rolarTesouro(t))), tabelas } : { xp: 0, ultima: false, tesouro: null, tabelas, guardado: total };
  };
  CC.batalhaLiberada = (ponto, i) => !!ponto.livre || i === (CC.progresso[ponto.id] || 0) && !(CC.fechadaPor && CC.fechadaPor(ponto.id));
  CC.batalhaVencida = (ponto, i) => !ponto.livre && i < (CC.progresso[ponto.id] || 0);
  // Registra a vitória na batalha i. Se foi a última, a aventura termina: retorna {concluida:true, tesouro} e o progresso volta ao início.
  CC.registrarVitoria = function (ponto, i, rec) {
    if (ponto.livre) return { concluida: false };
    if (i !== (CC.progresso[ponto.id] || 0)) return { concluida: false };
    CC.progresso[ponto.id] = i + 1;
    if (CC.deUmaVez(ponto)) CC.emAventura = i + 1 < ponto.batalhas.length ? { id: ponto.id, xp: (rec && rec.guardado) || 0, tabelas: (rec && rec.tabelas) || [] } : null;
    if (CC.progresso[ponto.id] >= ponto.batalhas.length) { CC.progresso[ponto.id] = 0; CC.concluidas[ponto.id] = true; CC.recrutasLiberados = true; return { concluida: true }; }
    return { concluida: false };
  };
})(typeof window !== 'undefined' ? window : globalThis);
