/* Domínios (Livro do Mestre, Domínios e Fortalezas), na versão do jogo: um ponto de aventura concluído pode ser convertido em domínio do grupo.
   CC.dominios[idDoPonto] = { nome, tipo, obra: { para, ate }, cofre, itens, pessoas, ajud, ofertas, hab, frac, divida, diasDivida } */
(function (root) {
  'use strict';
  const CC = root.CC, B = CC.Batalha.prototype, d = CC.d;
  const elen = id => CC.ELENCO.find(x => x.id === id);
  const grupo = () => CC.grupoIds.map(elen).filter(e => e && !e.morto);
  const hex = (c, r) => ({ q: c - Math.floor(r / 2), r });

  // Custo e guarnição mínima do livro. O prazo encurta os do livro: 2 meses viram 7 dias e 2 anos viram 30 (6 meses e 1 ano ficam em 14 e 21).
  // gente e ajud: quantos aventureiros e ajudantes cabem. campo: soldados da guarnição que entram na batalha de defesa.
  // ofG e ofA: quantos aventureiros e ajudantes aparecem oferecendo serviço.
  CC.CONSTRUCOES = {
    casaforte: { nome: 'Casa-forte', custo: 2000, dias: 7, guarnicao: 2, gente: 2, ajud: 2, campo: 2, ofG: 2, ofA: 0 },
    torre: { nome: 'Torre de pedra', custo: 10000, dias: 14, guarnicao: 8, gente: 4, ajud: 4, campo: 4, ofG: 3, ofA: 1 },
    fortaleza: { nome: 'Fortaleza', custo: 50000, dias: 21, guarnicao: 40, gente: 6, ajud: 6, campo: 6, ofG: 4, ofA: 2 },
    castelo: { nome: 'Castelo', custo: 150000, dias: 30, guarnicao: 120, gente: 8, ajud: 8, campo: 8, ofG: 4, ofA: 3 }
  };
  const ORDEM = Object.keys(CC.CONSTRUCOES);
  CC.DOM = { diasDivida: 30, avisoDivida: 20, crescimento: .01, chanceInvasao: 60, tributoAno: 4 };
  CC.dominios = {}; CC.avisosDominio = []; CC.invasoes = [];

  CC.dominioDe = id => CC.dominios[id] || null;
  CC.dominioPronto = id => { const x = CC.dominios[id]; return !!(x && x.tipo); };
  const dificil = id => /^(pantano|montanha)$/.test(CC.terrenoDe(id).t);   // +50% no custo e no prazo
  CC.proximaConstrucao = id => { const x = CC.dominios[id]; return x && x.tipo ? ORDEM[ORDEM.indexOf(x.tipo) + 1] || null : ORDEM[0]; };
  // Preço cheio de uma construção naquele lugar, e o da obra seguinte, que desconta o que já está de pé
  CC.precoConstrucao = (id, t) => CC.CONSTRUCOES[t].custo * (dificil(id) ? 1.5 : 1);
  CC.custoObra = id => { const t = CC.proximaConstrucao(id), x = CC.dominios[id]; return t ? CC.precoConstrucao(id, t) - (x && x.tipo ? CC.precoConstrucao(id, x.tipo) : 0) : 0; };
  CC.prazoObra = id => { const t = CC.proximaConstrucao(id); return t ? Math.ceil(CC.CONSTRUCOES[t].dias * (dificil(id) ? 1.5 : 1)) : 0; };
  // Reparos de 10% do preço por ano e o soldo de paz da guarnição mínima (1,5 mo por soldado e por dia)
  CC.despesaBase = (id, t) => Math.round(CC.precoConstrucao(id, t) * .1 / 365 + CC.CONSTRUCOES[t].guarnicao * 1.5);
  const salario = l => (l || []).reduce((s, a) => s + (CC.AJUDANTES[a.tipo].salario || 0), 0);
  CC.salariosDominio = id => { const x = CC.dominios[id]; return salario(x.ajud) + x.pessoas.reduce((s, p) => s + salario((elen(p) || {}).ajudantes), 0); };
  CC.maxHabitantes = id => Math.floor(2 * CC.despesaBase(id, CC.dominios[id].tipo) * 365 / CC.DOM.tributoAno);   // o tributo chega, no máximo, ao dobro da despesa
  CC.tributoDia = id => CC.dominios[id].hab * CC.DOM.tributoAno / 365;
  CC.lugaresGente = id => CC.CONSTRUCOES[CC.dominios[id].tipo].gente;
  CC.lugaresAjud = id => CC.CONSTRUCOES[CC.dominios[id].tipo].ajud;

  /* ---------- fundar, ampliar, abandonar ---------- */
  CC.ouroDoGrupo = () => grupo().reduce((s, e) => s + (e.ouro || 0), 0);
  // Partes iguais; quem não tem a parte inteira dá o que tem, e os outros completam. Devolve o que faltou.
  function cobrar(v, de) {
    let falta = v, l = (de || grupo()).filter(e => e.ouro > 0);
    while (falta > 0 && l.length) {
      const parte = Math.ceil(falta / l.length);
      for (const e of l) { const t = Math.min(e.ouro, parte, falta); e.ouro -= t; falta -= t; }
      l = l.filter(e => e.ouro > 0);
    }
    return falta;
  }
  CC.impedeConverter = function (id) {
    const p = CC.PONTOS.find(x => x.id === id);
    if (!p || p.livre || CC.dominios[id]) return 'Este lugar não pode ser convertido.';
    if (CC.terrenoDe(id).t === 'litoral' && p.bioma === 'mar') return 'Não se constrói em mar aberto.';
    if (!CC.concluidas[id]) return 'Conclua a aventura deste lugar uma vez para tomar posse dele.';
    if (CC.local !== id) return 'O grupo precisa estar no lugar.';
    const c = CC.custoObra(id); if (CC.ouroDoGrupo() < c) return 'O grupo tem ' + CC.ouroDoGrupo() + ' mo, e a obra custa ' + c + ' mo.';
    return '';
  };
  // Domínio de Rafael, Domínio de Rafael 2...; o jogador pode renomear
  function nomeNovo(id) {
    const base = 'Domínio de ' + (CC.ELENCO.find(e => e.principal) || {}).nome, usados = Object.keys(CC.dominios).filter(k => k !== id).map(k => CC.dominios[k].nome);
    let n = base; for (let i = 2; usados.includes(n); i++) n = base + ' ' + i; return n;
  }
  CC.converterEmDominio = function (id) {
    const imp = CC.impedeConverter(id); if (imp) return { ok: false, txt: imp };
    const t = ORDEM[0], c = CC.custoObra(id), n = CC.prazoObra(id), p = CC.ponto(id);
    cobrar(c); CC.progresso[id] = 0;
    CC.dominios[id] = { nome: p.nome, tipo: null, obra: { para: t, ate: CC.dia + n }, cofre: 0, itens: [], pessoas: [], ajud: [], hab: 0, frac: 0, divida: 0, diasDivida: 0 };
    CC.dominios[id].nome = nomeNovo(id);
    return { ok: true, txt: 'Começa a obra da ' + CC.CONSTRUCOES[t].nome + ', por ' + c + ' mo. Ela fica pronta no dia ' + (CC.dia + n) + '. O cofre já aceita dinheiro, e a despesa diária só começa quando a construção terminar.' };
  };
  CC.impedeAmpliar = function (id) {
    const x = CC.dominios[id], t = CC.proximaConstrucao(id); if (!x || !x.tipo) return 'A primeira construção ainda não está pronta.';
    if (!t) return 'O Castelo é a maior construção.';
    if (x.obra) return 'Já há uma obra em andamento.';
    if (x.divida > 0) return 'O domínio tem dívida.';
    if (CC.local !== id) return 'O grupo precisa estar no domínio.';
    const c = CC.custoObra(id); if (x.cofre + CC.ouroDoGrupo() < c) return 'Cofre e grupo somam ' + (x.cofre + CC.ouroDoGrupo()) + ' mo, e a obra custa ' + c + ' mo.';
    return '';
  };
  CC.ampliarDominio = function (id) {   // o cofre paga primeiro
    const imp = CC.impedeAmpliar(id); if (imp) return { ok: false, txt: imp };
    const x = CC.dominios[id], t = CC.proximaConstrucao(id), c = CC.custoObra(id), n = CC.prazoObra(id), v = Math.min(x.cofre, c);
    x.cofre -= v; cobrar(c - v); x.obra = { para: t, ate: CC.dia + n };
    return { ok: true, txt: 'Começa a obra para ' + CC.CONSTRUCOES[t].nome + ', por ' + c + ' mo. Ela fica pronta no dia ' + (CC.dia + n) + '. Até lá, vale a construção atual.' };
  };
  CC.impedeAbandonar = function (id) {
    const x = CC.dominios[id]; if (!x) return 'Não há domínio aqui.';
    if (CC.local !== id) return 'O grupo precisa estar no domínio.';
    const ap = x.pessoas.map(elen).filter(e => e && e.aposentado); if (ap.length) return ap.map(e => e.nome).join(' e ') + (ap.length > 1 ? ' vivem' : ' vive') + ' aqui. Um domínio com aposentados não pode ser abandonado.';
    if (x.pessoas.length || x.ajud.length || x.itens.length || x.cofre > 0) return 'Retire antes os aventureiros, os ajudantes, o equipamento e o dinheiro.';
    return '';
  };
  CC.abandonarDominio = function (id) {
    const imp = CC.impedeAbandonar(id); if (imp) return { ok: false, txt: imp };
    const n = CC.dominios[id].nome; semOfertas(id); delete CC.dominios[id]; CC.invasoes = CC.invasoes.filter(x => x !== id);
    return { ok: true, txt: 'O grupo abandona ' + n + '. A aventura volta ao lugar.' };
  };

  /* ---------- cofre, equipamento, ajudantes e aventureiros ---------- */
  // durante a primeira obra, só o cofre funciona
  const fora = (id, cofre) => { const x = CC.dominios[id]; return !x || (!x.tipo && !cofre) ? 'A construção ainda não está pronta.' : CC.local !== id ? 'O grupo precisa estar no domínio.' : ''; };
  const doGrupo = eid => grupo().find(e => e.id === eid);
  CC.guardarOuro = function (id, eid, v) {
    const e = doGrupo(eid), x = CC.dominios[id], f = fora(id, true); v = Math.floor(+v || 0); if (f || !e) return f || 'Escolha alguém do grupo.';
    if (v < 1) return 'Escolha quanto guardar.'; if (v > (e.ouro || 0)) return e.nome + ' não tem ' + v + ' mo.';
    e.ouro -= v; const paga = Math.min(x.divida, v); x.divida -= paga; if (!x.divida) x.diasDivida = 0; x.cofre += v - paga;
    return e.nome + ' entrega ' + v + ' mo.' + (paga ? ' ' + paga + ' mo pagam a dívida' + (x.divida ? ', e ainda faltam ' + x.divida + ' mo.' : ', que fica quitada.') : '');
  };
  CC.retirarOuro = function (id, eid, v) {
    const e = doGrupo(eid), x = CC.dominios[id], f = fora(id, true); v = Math.floor(+v || 0); if (f || !e) return f || 'Escolha alguém do grupo.';
    if (v < 1) return 'Escolha quanto retirar.'; if (v > x.cofre) return 'O cofre não tem ' + v + ' mo.';
    x.cofre -= v; e.ouro = (e.ouro || 0) + v; return e.nome + ' retira ' + v + ' mo.';
  };
  CC.guardarItemDominio = function (id, eid, item) {
    const e = doGrupo(eid), f = fora(id); if (f || !e) return f; const o = CC.tirarItem(e, item); if (!o) return '';
    CC.dominios[id].itens.push(o); return CC.itemInfo(item).d.nome + ' vai para o depósito.';
  };
  CC.retirarItemDominio = function (id, eid, i) {
    const e = doGrupo(eid), f = fora(id), x = CC.dominios[id]; if (f || !e) return f; const o = x.itens.splice(i, 1)[0]; if (!o) return '';
    const nome = CC.itemInfo(o.id).d.nome; CC.porItem(e, o); return nome + ' vai para a mochila de ' + e.nome + '.' + CC.receberObjeto(e, o.id);
  };
  CC.guardarAjudanteDominio = function (id, eid, aj) {
    const e = doGrupo(eid), f = fora(id), x = CC.dominios[id]; if (f || !e) return f;
    const a = (e.ajudantes || []).find(y => y.id === aj); if (!a) return '';
    if (/^(servo|animal)/.test(a.tipo)) return a.nome + ' não se afasta de ' + e.nome + '.';
    if (x.ajud.length >= CC.lugaresAjud(id)) return 'Não há lugar para mais ajudantes.';
    e.ajudantes = e.ajudantes.filter(y => y !== a); x.ajud.push(a); return a.nome + ' passa a servir no domínio.';
  };
  CC.retirarAjudanteDominio = function (id, eid, aj) {
    const e = doGrupo(eid), f = fora(id), x = CC.dominios[id]; if (f || !e) return f;
    const a = x.ajud.find(y => y.id === aj); if (!a) return '';
    if ((e.ajudantes || []).length >= CC.maxAjudantes(e)) return e.nome + ' já mantém o número máximo de ajudantes (' + CC.maxAjudantes(e) + ').';
    if (a.tipo === 'cao' && !CC.treinada(CC.criarDoElenco(e.id, 0), 'Adestramento')) return 'Só quem é treinado em Adestramento comanda um cão de guerra.';
    x.ajud = x.ajud.filter(y => y !== a); (e.ajudantes = e.ajudantes || []).push(a); return a.nome + ' passa a acompanhar ' + e.nome + '.';
  };
  CC.deixarNoDominio = function (id, eid) {
    const e = doGrupo(eid), f = fora(id), x = CC.dominios[id]; if (f || !e) return f;
    if (e.principal) return 'O personagem principal só fica no domínio se for aposentado.';
    if (CC.ocupados(id) >= CC.lugaresGente(id)) return 'Não há lugar para mais aventureiros.';
    CC.grupoIds = CC.grupoIds.filter(y => y !== eid); x.pessoas.push(eid); return e.nome + ' fica no domínio.';
  };
  CC.buscarNoDominio = function (id, eid) {
    const x = CC.dominios[id], f = fora(id), e = elen(eid); if (f || !e || !x.pessoas.includes(eid)) return f;
    if (e.aposentado) return e.nome + ' está aposentad' + (e.sexo === 'F' ? 'a' : 'o') + ' e não volta ao grupo.';
    if (CC.grupoIds.length >= 4) return 'O grupo já tem quatro aventureiros.';
    x.pessoas = x.pessoas.filter(y => y !== eid); CC.grupoIds = CC.grupoIds.concat([eid]); return e.nome + ' volta ao grupo.';
  };
  // Lugares tomados: quem vive lá e o aposentado que morreu na defesa e ainda pode ser ressuscitado
  CC.ocupados = id => CC.dominios[id].pessoas.length + CC.ELENCO.filter(e => e.aposentado === id && e.morto && !e.perdido).length;

  /* ---------- aposentadoria do personagem principal ----------
     O principal fica de vez no domínio e outro assume o grupo. Quem se aposenta tem e.aposentado = id do domínio: não volta ao grupo e só luta na defesa daquele lugar.
     Com o relacionamento firmado, o par se aposenta junto (modo 'juntos') ou o relacionamento termina (modo 'terminar'). */
  CC.parDoPrincipal = function () {
    const r = CC.relacaoAtual(); return r && r.firme ? elen(r.com) : null;
  };
  // O par só se aposenta junto se está vivo e no lugar, no grupo ou já morando no domínio
  CC.parPresente = function (id) { const x = CC.parDoPrincipal(); return !!x && !x.morto && (CC.grupoIds.includes(x.id) || CC.dominios[id].pessoas.includes(x.id)); };
  CC.sucessores = function (id, modo) {
    const par = modo === 'juntos' ? CC.parDoPrincipal() : null;
    return grupo().filter(e => !e.principal).concat(CC.dominios[id].pessoas.map(elen).filter(e => e && !e.morto && !e.aposentado)).filter(e => e !== par);
  };
  CC.aposentadosDe = id => CC.dominios[id].pessoas.map(elen).filter(e => e && !e.morto && e.aposentado === id);
  CC.reservaDominio = id => CC.aposentadosDe(id).reduce((s, e) => s + (e.ouro || 0), 0);   // só cobre despesa, nunca volta ao grupo
  // Dívida que já existia: quem se aposenta ali a paga na hora, até onde o dinheiro alcança.
  function quitarDivida(id) { const x = CC.dominios[id]; if (!x.divida) return 0; const antes = x.divida; x.divida = cobrar(antes, CC.aposentadosDe(id)); if (!x.divida) x.diasDivida = 0; return antes - x.divida; }
  CC.impedeAposentar = function (id, modo, novo) {
    const f = fora(id); if (f) return f; const p = grupo().find(e => e.principal), par = CC.parDoPrincipal(), x = CC.dominios[id]; if (!p) return 'Não há personagem principal no grupo.';
    if (par && modo !== 'juntos' && modo !== 'terminar') return 'Decida o que acontece com o relacionamento.';
    if (modo === 'juntos' && !CC.parPresente(id)) return par ? par.nome + ' não está aqui.' : 'Não há relacionamento firmado.';
    const l = CC.sucessores(id, modo); if (!l.length) return 'Não há quem assuma o grupo. Traga outro aventureiro ou contrate alguém aqui mesmo.';
    if (novo && !l.some(e => e.id === novo)) return 'Escolha outro para assumir o grupo.';
    const n = 1 + (modo === 'juntos' && !x.pessoas.includes(par.id) ? 1 : 0) - (novo && x.pessoas.includes(novo) ? 1 : 0);
    if (CC.ocupados(id) + n > CC.lugaresGente(id)) return 'Não há lugar no domínio (' + CC.ocupados(id) + ' de ' + CC.lugaresGente(id) + ' ocupados). Leve alguém ou amplie a construção.';
    return novo ? '' : 'Escolha quem assume o grupo.';
  };
  CC.aposentar = function (id, modo, novo) {
    const imp = CC.impedeAposentar(id, modo, novo); if (imp) return { ok: false, txt: imp };
    const p = grupo().find(e => e.principal), n = elen(novo), par = CC.parDoPrincipal(), x = CC.dominios[id], saem = modo === 'juntos' ? [p, par] : [p]; let txt = '';
    if (modo !== 'juntos') { if (par) txt = 'O relacionamento com ' + par.nome + ' termina. '; p.relacao = null; }
    p.principal = false; n.principal = true; delete n.visitou; n.relacao = null;
    x.pessoas = x.pessoas.filter(i => i !== novo); saem.forEach(e => { e.aposentado = id; if (!x.pessoas.includes(e.id)) x.pessoas.push(e.id); });
    CC.grupoIds = [novo].concat(CC.grupoIds.filter(i => i !== novo && !saem.some(e => e.id === i)));
    const pago = quitarDivida(id);
    return { ok: true, txt: txt + saem.map(e => e.nome).join(' e ') + (saem.length > 1 ? ' se aposentam' : ' se aposenta') + ' neste domínio. ' + n.nome + ' passa a ser o personagem principal.' + (pago ? ' O dinheiro de quem se aposentou paga ' + pago + ' mo da dívida do domínio.' : '') };
  };
  // Aposentado ressuscitado: volta ao domínio dele, não à taverna
  CC.voltaAoDominio = function (e) {
    const x = e && e.aposentado && !e.morto && CC.dominios[e.aposentado]; if (!x) return '';
    if (!x.pessoas.includes(e.id)) x.pessoas.push(e.id); quitarDivida(e.aposentado); return e.nome + ' volta à vida com 1 PV e retorna ao lugar onde vive, ' + x.nome + '.';
  };
  const temploB = CC.servicoTemplo;
  CC.servicoTemplo = function (tipo, alvo) { const r = temploB.apply(this, arguments), t = r.ok && tipo === 'ressurreicao' ? CC.voltaAoDominio(elen(alvo)) : ''; if (t) r.txt = t; return r; };

  CC.dominioOnde = eid => Object.keys(CC.dominios).find(k => CC.dominios[k].pessoas.includes(eid)) || null;
  // Quem o jogo não pode dispensar ao renovar a taverna: quem vive num domínio, quem perdeu o domínio e o par do personagem principal
  CC.ficaNoJogo = e => { const r = CC.relacaoAtual && CC.relacaoAtual(); return !!(CC.dominioOnde(e.id) || e.esperando || (r && r.com === e.id)); };
  const tavB = CC.naTaverna;
  CC.naTaverna = e => !CC.dominioOnde(e.id) && tavB(e);

  /* ---------- quem procura serviço no domínio ----------
     Como na taverna de Allfrendfell, a lista muda a cada batalha vencida, com a mesma tabela de níveis e de preços. Muda também quando uma construção fica pronta.
     Enquanto ninguém os contrata, os aventureiros têm e.cidade = id do domínio. Os ajudantes à procura de serviço ficam em x.ofertas. */
  CC.ofertasDe = id => CC.ELENCO.filter(e => e.recruta && !e.contratado && e.cidade === id && !e.morto);
  function semOfertas(id) { const vai = CC.ofertasDe(id); for (let i = CC.ELENCO.length - 1; i >= 0; i--) if (vai.includes(CC.ELENCO[i])) CC.ELENCO.splice(i, 1); }
  const TIPOS_OF = ['carregador', 'guia', 'soldado', 'besteiro'];
  CC.renovarOfertas = function (so) {
    for (const id of so ? [so] : Object.keys(CC.dominios)) {
      const x = CC.dominios[id], k = CC.CONSTRUCOES[x.tipo]; if (!k) continue;
      CC.gerarRecrutas(k.ofG, id);
      x.ofertas = []; x.ofertas = CC.novosCandidatos(Array.from({ length: k.ofA }, () => TIPOS_OF[d(TIPOS_OF.length) - 1]));
    }
  };
  CC.garantirOfertas = id => { const x = CC.dominios[id]; if (x && x.tipo && !x.ofertas) CC.renovarOfertas(id); };   // jogos salvos antes desta regra
  // onde: 'grupo' ou 'dominio'
  CC.impedeRecrutar = function (id, eid, onde) {
    const f = fora(id); if (f) return f; if (!CC.ofertasDe(id).some(e => e.id === eid)) return 'Essa pessoa já não está disponível.';
    if (onde === 'dominio' ? CC.ocupados(id) >= CC.lugaresGente(id) : CC.grupoIds.length >= 4) return onde === 'dominio' ? 'Não há lugar para mais aventureiros no domínio.' : 'O grupo já tem quatro aventureiros.';
    const c = CC.custoContratacao(elen(eid)), o = CC.ouroDoGrupo(); return o < c ? 'O grupo tem ' + o + ' mo, e a contratação custa ' + c + ' mo.' : '';
  };
  CC.recrutarNoDominio = function (id, eid, onde) {
    const imp = CC.impedeRecrutar(id, eid, onde); if (imp) return { ok: false, txt: imp };
    const e = elen(eid), c = CC.custoContratacao(e), r = CC.contratar(eid); if (!r.ok) return r;
    const t = CC.povoadoPerto(id, Object.keys(CC.CIDADES)); if (t === 'vila') delete e.cidade; else e.cidade = t;   // se for dispensado, espera na taverna do povoado mais próximo
    if (onde === 'dominio') { CC.grupoIds = CC.grupoIds.filter(y => y !== eid); CC.dominios[id].pessoas.push(eid); }
    return { ok: true, txt: e.nome + ' aceita o serviço' + (c ? ' por ' + c + ' mo, que leva na mochila,' : '') + (onde === 'dominio' ? ' e fica no domínio.' : ' e entra no grupo.') };
  };
  // Ajudantes: o mesmo teste da guilda, Persuasão CD 10 de quem contrata. No serviço do domínio, o cofre paga o primeiro dia.
  CC.impedeAjudanteOferta = function (id, eid, cid, onde) {
    const f = fora(id); if (f) return f; const x = CC.dominios[id], e = doGrupo(eid), c = (x.ofertas || []).find(y => y.id === cid);
    if (!e || !c) return 'Essa pessoa já não está disponível.';
    if (c.recusou.includes(eid)) return c.nome + ' já recusou o serviço de ' + e.nome + '.';
    const s = CC.AJUDANTES[c.tipo].salario;
    if (onde === 'dominio') return x.ajud.length >= CC.lugaresAjud(id) ? 'Não há lugar para mais ajudantes no domínio.' : x.cofre < s ? 'O cofre não tem o primeiro dia de salário (' + s + ' mo).' : '';
    if ((e.ajudantes || []).length >= CC.maxAjudantes(e)) return e.nome + ' já mantém o número máximo de ajudantes (' + CC.maxAjudantes(e) + ').';
    return (e.ouro || 0) < s ? e.nome + ' não tem o primeiro dia de salário (' + s + ' mo).' : '';
  };
  CC.contratarOferta = function (id, eid, cid, onde) {
    const imp = CC.impedeAjudanteOferta(id, eid, cid, onde); if (imp) return { ok: false, txt: imp };
    const x = CC.dominios[id], e = elen(eid), c = x.ofertas.find(y => y.id === cid), t = CC.AJUDANTES[c.tipo], bn = CC.bonusPericia(CC.criarDoElenco(eid, 0), 'Persuasão'), r = CC.Batalha.prototype.rolarPericia(e, 'Persuasão'), tot = r + bn;
    const conta = 'Persuasão ' + r + (bn >= 0 ? '+' : '') + bn + ' = ' + tot + ' contra CD 10';
    if (tot < 10) { c.recusou.push(eid); return { ok: false, txt: c.nome + ' recusa o serviço de ' + e.nome + ' (' + conta + ').' }; }
    x.ofertas = x.ofertas.filter(y => y !== c);
    const a = { id: 'aj' + c.id, tipo: c.tipo, nome: c.nome + ' (' + t.nome.toLowerCase() + ')', pv: t.pv, devendo: 0 };
    if (onde === 'dominio') { x.cofre -= t.salario; x.ajud.push(a); } else { e.ouro -= t.salario; (e.ajudantes = e.ajudantes || []).push(a); }
    return { ok: true, txt: a.nome + ' aceita servir ' + (onde === 'dominio' ? 'no domínio' : 'a ' + e.nome) + ' por ' + t.salario + ' mo por dia (' + conta + ').' };
  };

  /* Descanso longo no domínio: de graça, sem rações e sem encontros, com 1 PV por nível. */
  CC.descansarNoDominio = function (id) {
    const f = fora(id); if (f) return { ok: false, txt: f };
    const rel = grupo().map(repousar);
    for (const e of CC.ELENCO) e.encharcado = false;
    delete CC.efeitosDia.lar; delete CC.efeitosDia.sino;
    CC.contarMortos().forEach(x => rel.push(x.nome + ' ' + x.txt));
    rel.push(...CC.pagarSalarios(1)); CC.dia++; CC.passarDia();
    for (const e of grupo()) for (const a of (e.ajudantes || [])) a.pv = CC.AJUDANTES[a.tipo].pv;
    CC.salvar(); return { ok: true, txt: rel.join(' ') };
  };
  function repousar(e) {
    const u = CC.criarDoElenco(e.id, 0), l = [];
    if (e.doente) l.push('Doente: o descanso não devolve PV', ...CC.diaDoente(e)); else { const g = Math.min(u.pvMax - u.pv, u.nivel); e.pvAtual = u.pv + g; l.push('recupera ' + g + ' PV'); }
    e.usos = null; e.bloqueadas = []; e.precePronta = true; delete e.tempera; delete e.vidaExtra; l.push('magias e usos diários renovados');
    return e.nome + ': ' + l.join(', ') + '.';
  }

  /* ---------- a passagem dos dias ---------- */
  const avisar = t => CC.avisosDominio.push(t);
  function diaDoDominio(id) {
    const x = CC.dominios[id];
    if (x.obra && CC.dia >= x.obra.ate) { x.tipo = x.obra.para; x.obra = null; CC.renovarOfertas(id); avisar(x.nome + ': a construção está pronta (' + CC.CONSTRUCOES[x.tipo].nome + '), e já há gente à procura de serviço.'); return; }
    if (!x.tipo) return;
    x.frac += CC.tributoDia(id); const trib = Math.floor(x.frac); x.frac -= trib;
    let saldo = x.cofre + trib - CC.despesaBase(id, x.tipo) - CC.salariosDominio(id) - x.divida;
    // Cofre vazio: os aposentados pagam do próprio dinheiro o que falta naquele dia. Esse dinheiro nunca entra no cofre, para o grupo não poder retirá-lo.
    if (saldo < 0) {
      const l = CC.aposentadosDe(id), antes = l.reduce((s, e) => s + (e.ouro || 0), 0), falta = antes ? cobrar(-saldo, l) : -saldo;
      if (antes && !x.sustento) { x.sustento = true; avisar(x.nome + ': o cofre está vazio, e ' + l.filter(e => e.ouro > 0 || falta).map(e => e.nome).join(' e ') + (l.length > 1 ? ' pagam' : ' paga') + ' a despesa com o próprio dinheiro. ' + (falta ? 'Ele já acabou.' : 'Restam ' + CC.reservaDominio(id) + ' mo.')); }
      saldo = -falta;
    } else if (saldo >= 10 * CC.despesaBase(id, x.tipo)) delete x.sustento;   // só volta a avisar depois de o cofre se recompor
    x.cofre = Math.max(0, saldo); x.divida = Math.max(0, -saldo);
    if (x.divida) {
      x.diasDivida++;
      if (x.diasDivida >= CC.DOM.diasDivida) return CC.perderDominio(id, 'divida');
      if (x.diasDivida === 1 || x.diasDivida === CC.DOM.avisoDivida) avisar(x.nome + ': o cofre está vazio e o domínio deve ' + x.divida + ' mo. Sem pagamento, ele se perde em ' + (CC.DOM.diasDivida - x.diasDivida) + ' dia(s).');
    } else { x.diasDivida = 0; const mx = CC.maxHabitantes(id); if (x.hab < mx) x.hab = Math.min(mx, x.hab + Math.ceil(mx * CC.DOM.crescimento)); }
    x.pessoas.map(elen).filter(e => e && !e.morto).forEach(repousar);
    for (const a of x.ajud.concat(...x.pessoas.map(p => (elen(p) || {}).ajudantes || []))) a.pv = CC.AJUDANTES[a.tipo].pv;
    for (const o of x.itens) delete o.usos;
    if (!CC.invasoes.includes(id) && d(CC.DOM.chanceInvasao) === 1) CC.invasoes.push(id);
  }
  const passarB = CC.passarDia;
  CC.passarDia = function () { passarB.apply(this, arguments); for (const id of Object.keys(CC.dominios)) diaDoDominio(id); };

  /* ---------- perder o domínio ---------- */
  CC.povoadoPerto = (id, lista) => lista.slice().sort((a, b) => CC.diasEntre(id, a) - CC.diasEntre(id, b))[0];
  CC.perderDominio = function (id, motivo) {
    const x = CC.dominios[id]; if (!x) return; semOfertas(id); delete CC.dominios[id]; CC.invasoes = CC.invasoes.filter(y => y !== id);
    const todos = x.pessoas.map(elen).filter(Boolean), apos = todos.filter(e => e.aposentado), g = motivo === 'invasao' ? todos : todos.filter(e => !e.aposentado), nomes = g.map(e => e.nome).join(', ').replace(/, ([^,]*)$/, ' e $1');
    CC.ELENCO.filter(e => e.aposentado === id && e.morto).forEach(e => { e.perdido = true; });
    if (motivo === 'invasao') {
      const t = CC.povoadoPerto(id, Object.keys(CC.CIDADES).filter(CC.temTemplo));
      g.forEach(e => { e.morto = true; e.perdido = true; e.mortoDias = 3; e.principal = false; e.tumulo = t; e.ajudantes = []; CC.registrarMorte(e, false); });
      avisar(x.nome + ' caiu. O grupo perde o cofre, o equipamento e os ajudantes de lá.' + (g.length ? (g.length > 1 ? ' Os corpos de ' + nomes + ' foram levados' : ' O corpo de ' + nomes + ' foi levado') + ' ao templo de ' + CC.CIDADES[t].nome + ', sem ressurreição possível.' : '') + ' A aventura volta ao lugar.');
    } else {
      const t = CC.povoadoPerto(id, Object.keys(CC.CIDADES));
      g.forEach(e => { if (t === 'vila') delete e.cidade; else e.cidade = t; e.esperando = true; });
      avisar(x.nome + ' foi tomado pelos credores, depois de ' + CC.DOM.diasDivida + ' dias de dívida. O grupo perde o cofre, o equipamento e os ajudantes de lá.' + (g.length ? ' ' + nomes + (g.length > 1 ? ' esperam' : ' espera') + ' na taverna de ' + CC.CIDADES[t].nome + '.' : '') + (apos.length ? ' ' + apos.map(e => e.nome).join(' e ') + (apos.length > 1 ? ' partem' : ' parte') + ' e não volta' + (apos.length > 1 ? 'm' : '') + ' a aparecer.' : '') + ' A aventura volta ao lugar.');
      for (let i = CC.ELENCO.length - 1; i >= 0; i--) if (apos.includes(CC.ELENCO[i])) CC.ELENCO.splice(i, 1);   // sem o domínio, os aposentados deixam a campanha
    }
  };

  /* ---------- invasão ---------- */
  // Os invasores são um dos bandos da aventura do lugar, menos o da última batalha. A força deles vem do lugar, nunca do grupo.
  CC.bandoInvasor = function (id) {
    const p = CC.PONTOS.find(x => x.id === id), l = p.batalhas.length > 1 ? p.batalhas.slice(0, -1) : p.batalhas;
    for (let i = 0; i < 20; i++) {
      const n = {}; for (const u of l[d(l.length) - 1].nova().unidades) if (!u.pj && u.lado !== 'a' && !CC.soNaAgua(u.monstroId)) n[u.monstroId] = (n[u.monstroId] || 0) + 1;
      if (Object.keys(n).length) return Object.entries(n).map(([k, v]) => k + (v > 1 ? '*' + v : '')).join(' ');
    }
    return 'salteador*4';
  };
  CC.nomeBando = txt => CC.lerGrupo(txt).reduce((m, g) => { const n = CC.mon(g.id).nome, x = m.find(y => y[0] === n); x ? x[1]++ : m.push([n, 1]); return m; }, []).map(([n, v]) => v + ' × ' + n).join(', ');
  CC.defensores = function (id) {
    const x = CC.dominios[id], comGrupo = CC.local === id, g = (comGrupo ? grupo() : []).concat(x.pessoas.map(elen).filter(e => e && !e.morto));
    return { comGrupo, g, ajud: x.ajud, soldados: CC.CONSTRUCOES[x.tipo].campo };
  };
  const BIOMA = { planicie: 'campo', floresta: 'floresta', montanha: 'montanha', pantano: 'pantano', litoral: 'praia', deserto: 'deserto', estepe: 'estepe', neve: 'neve', vulcao: 'vulcao' };
  const NOMES_G = ['Aldo', 'Beno', 'Tiane', 'Otto', 'Brida', 'Hugo', 'Marta', 'Rolf'];
  // Pátio murado a oeste, com um portão de três hexágonos a leste. Os muros são plataformas de 3 m, que se escalam.
  CC.batalhaDominio = function (id, bando) {
    const x = CC.dominios[id], def = CC.defensores(id), tipos = {}, W = 18, H = 13;
    for (let r = 1; r <= 11; r++) for (let c = 0; c <= 6; c++) if (r === 1 || r === 11 || c === 0 || (c === 6 && (r < 5 || r > 7))) { const p = hex(c, r); tipos[p.q + ',' + p.r] = 'pedra'; }
    const mapa = CC.criarMapa(W, H, tipos); mapa.luz = 'plena';
    const b = new CC.Batalha(mapa, []), portao = hex(5, 6), livres = [];
    for (let r = 2; r <= 10; r++) for (let c = 1; c <= 5; c++) livres.push(hex(c, r));
    livres.sort((a, z) => CC.hd(a, portao) - CC.hd(z, portao));
    def.g.forEach((e, i) => { const u = CC.criarDoElenco(e.id, i); u.pos = livres.shift(); b.unidades.push(u); });
    const gu = x.ajud.map(a => a).concat(Array.from({ length: def.soldados }, (_, i) => { const t = i % 2 ? 'besteiro' : 'soldado'; return { id: 'gua' + i, tipo: t, nome: NOMES_G[i] + ' (guarnição)', pv: CC.AJUDANTES[t].pv, devendo: 0 }; }));
    gu.forEach((a, i) => { const u = CC.unidadeAjudante({ id: 'dominio' }, a, i); u.guarnicao = true; u.pos = livres.shift(); b.unidades.push(u); });
    for (const u of b.unidades) { u.mov = 0; u.acao = false; u.furtivoUsado = false; u.cadeiaUsada = false; }
    CC.juntarInimigos(b, bando, [11, 15], 5);
    CC.ampliarMapa(b, Math.floor(Math.random() * 1e9), BIOMA[CC.terrenoDe(id).t]);
    CC.abrirCaminho(b); b.mapa.bioma = BIOMA[CC.terrenoDe(id).t] || 'campo';
    b.defesa = { id, comGrupo: def.comGrupo, moral: x.divida > 0 ? 30 : 50 };
    b.msg('Invasão em ' + x.nome + ': ' + CC.nomeBando(bando) + '.', 'info');
    return b;
  };
  // A guarnição e os ajudantes do domínio testam a moral pelo valor base (50), ou 30 se o domínio deve salários.
  const moralB = B.moralAjudante;
  B.moralAjudante = function (u, quando) {
    if (!u.guarnicao) return moralB.apply(this, arguments);
    if (!this.ativo(u)) return;
    const v = this.defesa.moral, r = d(100), fica = r <= v;
    this.msg(u.nome + (fica ? ' faz o teste de moral ' + quando + ' e fica (' + r + ' ≤ ' + v + ').' : ' falha no teste de moral ' + quando + ' (' + r + ' > ' + v + ') e foge.'), fica ? 'info' : 'erro');
    if (!fica) { u.fugiu = true; this.ev({ tipo: 'fuga', id: u.id }); }
  };
  const fugirB = B.podeFugir;
  B.podeFugir = function () { return this.defesa ? 'os defensores estão cercados' : fugirB.apply(this, arguments); };
  // Depois da batalha: na vitória, o domínio fica; na derrota, cai.
  CC.fimDaDefesa = function (b) {
    const id = b.defesa.id, x = CC.dominios[id]; CC.invasoes = CC.invasoes.filter(y => y !== id); if (!x) return;
    if (b.fim !== 'vitoria') return CC.perderDominio(id, 'invasao');
    x.ajud = x.ajud.filter(a => { const u = b.unidades.find(y => y.id === a.id); if (u) a.pv = Math.max(1, u.pv); return !u || u.vivo; });
    x.pessoas = x.pessoas.filter(p => { const e = elen(p); return e && !e.morto && !CC.grupoIds.includes(p); });
  };

  /* ---------- jogo salvo ---------- */
  const extraB = CC.estadoExtra, restB = CC.restaurarExtra;
  CC.estadoExtra = () => Object.assign(extraB(), { dominios: CC.dominios, avisosDominio: CC.avisosDominio, invasoes: CC.invasoes });
  CC.restaurarExtra = x => { restB(x); CC.dominios = x.dominios || {}; CC.avisosDominio = x.avisosDominio || []; CC.invasoes = x.invasoes || []; };
})(typeof window !== 'undefined' ? window : globalThis);
