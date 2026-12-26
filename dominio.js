/* Domínios (Livro do Mestre, Domínios e Fortalezas), na versão do jogo: um ponto de aventura concluído pode ser convertido em domínio do grupo.
   CC.dominios[idDoPonto] = { nome, tipo, obra: { para, ate }, cofre, itens, pessoas, ajud, hab, frac, divida, diasDivida } */
(function (root) {
  'use strict';
  const CC = root.CC, B = CC.Batalha.prototype, d = CC.d;
  const elen = id => CC.ELENCO.find(x => x.id === id);
  const grupo = () => CC.grupoIds.map(elen).filter(e => e && !e.morto);
  const hex = (c, r) => ({ q: c - Math.floor(r / 2), r });

  // Custo e guarnição mínima do livro. O prazo encurta os do livro: 2 meses viram 7 dias e 2 anos viram 30 (6 meses e 1 ano ficam em 14 e 21).
  // gente e ajud: quantos aventureiros e ajudantes cabem. campo: soldados da guarnição que entram na batalha de defesa.
  CC.CONSTRUCOES = {
    casaforte: { nome: 'Casa-forte', custo: 2000, dias: 7, guarnicao: 2, gente: 2, ajud: 2, campo: 2 },
    torre: { nome: 'Torre de pedra', custo: 10000, dias: 14, guarnicao: 8, gente: 4, ajud: 4, campo: 4 },
    fortaleza: { nome: 'Fortaleza', custo: 50000, dias: 21, guarnicao: 40, gente: 6, ajud: 6, campo: 6 },
    castelo: { nome: 'Castelo', custo: 150000, dias: 30, guarnicao: 120, gente: 8, ajud: 8, campo: 8 }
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
  // Partes iguais; quem não tem a parte inteira dá o que tem, e os outros completam.
  function cobrar(v) {
    let falta = v, l = grupo().filter(e => e.ouro > 0);
    while (falta > 0 && l.length) {
      const parte = Math.ceil(falta / l.length);
      for (const e of l) { const t = Math.min(e.ouro, parte, falta); e.ouro -= t; falta -= t; }
      l = l.filter(e => e.ouro > 0);
    }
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
    if (x.pessoas.length || x.ajud.length || x.itens.length || x.cofre > 0) return 'Retire antes os aventureiros, os ajudantes, o equipamento e o dinheiro.';
    return '';
  };
  CC.abandonarDominio = function (id) {
    const imp = CC.impedeAbandonar(id); if (imp) return { ok: false, txt: imp };
    const n = CC.dominios[id].nome; delete CC.dominios[id]; CC.invasoes = CC.invasoes.filter(x => x !== id);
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
    CC.porItem(e, o); return CC.itemInfo(o.id).d.nome + ' vai para a mochila de ' + e.nome + '.';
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
    if (e.principal) return 'O personagem principal não fica no domínio.';
    if (x.pessoas.length >= CC.lugaresGente(id)) return 'Não há lugar para mais aventureiros.';
    CC.grupoIds = CC.grupoIds.filter(y => y !== eid); x.pessoas.push(eid); return e.nome + ' fica no domínio.';
  };
  CC.buscarNoDominio = function (id, eid) {
    const x = CC.dominios[id], f = fora(id), e = elen(eid); if (f || !e || !x.pessoas.includes(eid)) return f;
    if (CC.grupoIds.length >= 4) return 'O grupo já tem quatro aventureiros.';
    x.pessoas = x.pessoas.filter(y => y !== eid); CC.grupoIds = CC.grupoIds.concat([eid]); return e.nome + ' volta ao grupo.';
  };
  CC.dominioOnde = eid => Object.keys(CC.dominios).find(k => CC.dominios[k].pessoas.includes(eid)) || null;
  // Quem o jogo não pode dispensar ao renovar a taverna: quem vive num domínio, quem perdeu o domínio e o par do personagem principal
  CC.ficaNoJogo = e => { const r = CC.relacaoAtual && CC.relacaoAtual(); return !!(CC.dominioOnde(e.id) || e.esperando || (r && r.com === e.id)); };
  const tavB = CC.naTaverna;
  CC.naTaverna = e => !CC.dominioOnde(e.id) && tavB(e);

  /* Descanso longo no domínio: de graça, sem rações e sem encontros, com 1 PV por nível. */
  CC.descansarNoDominio = function (id) {
    const f = fora(id); if (f) return { ok: false, txt: f };
    const rel = grupo().map(repousar);
    for (const e of CC.ELENCO) e.encharcado = false;
    delete CC.efeitosDia.lar; delete CC.efeitosDia.circulo; delete CC.efeitosDia.sino;
    CC.contarMortos().forEach(x => rel.push(x.nome + ' ' + x.txt));
    rel.push(...CC.pagarSalarios(1)); CC.dia++; CC.passarDia();
    for (const e of grupo()) for (const a of (e.ajudantes || [])) a.pv = CC.AJUDANTES[a.tipo].pv;
    CC.salvar(); return { ok: true, txt: rel.join(' ') };
  };
  function repousar(e) {
    const u = CC.criarDoElenco(e.id, 0), l = [];
    if (e.doente) l.push('Doente: o descanso não devolve PV', ...CC.diaDoente(e)); else { const g = Math.min(u.pvMax - u.pv, u.nivel); e.pvAtual = u.pv + g; l.push('recupera ' + g + ' PV'); }
    e.usos = null; e.bloqueadas = []; e.precePronta = true; delete e.vidaExtra; l.push('magias e usos diários renovados');
    return e.nome + ': ' + l.join(', ') + '.';
  }

  /* ---------- a passagem dos dias ---------- */
  const avisar = t => CC.avisosDominio.push(t);
  function diaDoDominio(id) {
    const x = CC.dominios[id];
    if (x.obra && CC.dia >= x.obra.ate) { x.tipo = x.obra.para; x.obra = null; avisar(x.nome + ': a construção está pronta (' + CC.CONSTRUCOES[x.tipo].nome + ').'); return; }
    if (!x.tipo) return;
    x.frac += CC.tributoDia(id); const trib = Math.floor(x.frac); x.frac -= trib;
    let saldo = x.cofre + trib - CC.despesaBase(id, x.tipo) - CC.salariosDominio(id) - x.divida;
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
  const COM_TEMPLO = ['vila', 'porto'];
  CC.povoadoPerto = (id, lista) => lista.slice().sort((a, b) => CC.diasEntre(id, a) - CC.diasEntre(id, b))[0];
  CC.perderDominio = function (id, motivo) {
    const x = CC.dominios[id]; if (!x) return; delete CC.dominios[id]; CC.invasoes = CC.invasoes.filter(y => y !== id);
    const g = x.pessoas.map(elen).filter(Boolean), nomes = g.map(e => e.nome).join(', ').replace(/, ([^,]*)$/, ' e $1');
    if (motivo === 'invasao') {
      const t = CC.povoadoPerto(id, COM_TEMPLO);
      g.forEach(e => { e.morto = true; e.perdido = true; e.mortoDias = 3; e.principal = false; e.tumulo = t; e.ajudantes = []; CC.registrarMorte(e, false); });
      avisar(x.nome + ' caiu. O grupo perde o cofre, o equipamento e os ajudantes de lá.' + (g.length ? (g.length > 1 ? ' Os corpos de ' + nomes + ' foram levados' : ' O corpo de ' + nomes + ' foi levado') + ' ao templo de ' + CC.CIDADES[t].nome + ', sem ressurreição possível.' : '') + ' A aventura volta ao lugar.');
    } else {
      const t = CC.povoadoPerto(id, Object.keys(CC.CIDADES));
      g.forEach(e => { if (t === 'vila') delete e.cidade; else e.cidade = t; e.esperando = true; });
      avisar(x.nome + ' foi tomado pelos credores, depois de ' + CC.DOM.diasDivida + ' dias de dívida. O grupo perde o cofre, o equipamento e os ajudantes de lá.' + (g.length ? ' ' + nomes + (g.length > 1 ? ' esperam' : ' espera') + ' na taverna de ' + CC.CIDADES[t].nome + '.' : '') + ' A aventura volta ao lugar.');
    }
  };

  /* ---------- invasão ---------- */
  // Os invasores são um dos bandos da aventura do lugar, menos o da última batalha. A força deles vem do lugar, nunca do grupo.
  const SO_AGUA = /^(tubarao|polvo|lula|baleia|piranhas|ixitxachitl)/;
  CC.bandoInvasor = function (id) {
    const p = CC.PONTOS.find(x => x.id === id), l = p.batalhas.length > 1 ? p.batalhas.slice(0, -1) : p.batalhas;
    for (let i = 0; i < 20; i++) {
      const n = {}; for (const u of l[d(l.length) - 1].nova().unidades) if (!u.pj && u.lado !== 'a' && !SO_AGUA.test(u.monstroId)) n[u.monstroId] = (n[u.monstroId] || 0) + 1;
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
