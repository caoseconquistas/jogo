/* Ajudantes (Livro do Jogador, Ajudantes e Moral), viagem pelas trilhas, descanso longo nos ermos, encontros na estrada e jogo salvo. */
(function (root) {
  'use strict';
  const CC = root.CC, B = CC.Batalha.prototype, d = CC.d, mod = CC.mod;
  const elen = id => CC.ELENCO.find(x => x.id === id);
  const grupo = () => CC.grupoIds.map(elen).filter(e => e && !e.morto);
  const d3 = () => d(6) + d(6) + d(6);

  /* ---------- ajudantes ---------- */
  CC.AJUDANTES = {
    carregador: { nome: 'Carregador', salario: 1, pv: 4, ca: 10, atq: 0, dano: '1d3 Contusão', arma: 'Punho ou porrete', nota: 'O limite de carga do empregador sobe 30 kg.' },
    guia: { nome: 'Guia', salario: 2, pv: 5, ca: 11, atq: 0, dano: '1d4 Perfurante', arma: 'Faca', nota: 'O empregador soma +2 aos testes de Sobrevivência.' },
    soldado: { nome: 'Soldado', salario: 3, pv: 6, ca: 14, atq: 1, dano: '1d8 Cortante', arma: 'Espada longa', nota: 'Espada longa, camisão de malha e broquel.' },
    besteiro: { nome: 'Besteiro', salario: 4, pv: 5, ca: 12, atq: 1, dano: '2d4 Perfurante', arma: 'Besta leve', alc: 50, nota: 'Besta leve, alcance de 50 m.' },
    cao: { nome: 'Cão de guerra', salario: 0, preco: 20, pv: 6, ca: 12, atq: 1, dano: '1d6 Perfurante', arma: 'Mordida', animal: true, nota: 'Preço de compra. Obedece a quem é treinado em Adestramento.' },
    animal: { nome: 'Companheiro animal', salario: 0, pv: 14, ca: 13, atq: 3, dano: '1d4+1 Perfurante', arma: 'Mordida', animal: true, magico: true, nota: 'Vínculo Animal (características de um lobo).' }
  };
  const CAR = e => mod(e.attrs.car);
  CC.maxAjudantes = e => Math.max(0, 2 + CAR(e));
  CC.moralAjudantes = e => 50 + 10 * CAR(e);
  CC.moralDe = (e, a) => CC.moralAjudantes(e) - (a.devendo ? 20 : 0);
  const NOMES = ['Bento', 'Tilo', 'Maren', 'Gude', 'Arno', 'Lise', 'Ruben', 'Oda', 'Falk', 'Nilda', 'Corvin', 'Sela', 'Hamo', 'Ivete', 'Dorn', 'Pia', 'Ulf', 'Berta'];
  let seq = 0;
  function novo(e, tipo, extra) {
    const t = CC.AJUDANTES[tipo];
    const a = Object.assign({ id: 'aj' + (++seq) + '_' + Math.floor(Math.random() * 1e6), tipo, nome: t.animal ? t.nome : tipo.startsWith('servo') ? t.nome : NOMES[Math.floor(Math.random() * NOMES.length)] + ' (' + t.nome.toLowerCase() + ')', pv: t.pv, devendo: 0 }, extra || {});
    (e.ajudantes = e.ajudantes || []).push(a); return a;
  }
  // Quem procura trabalho na guilda. Edrath é uma vila: carregadores, guias e soldados (Livro do Jogador, Custo de Ajudantes).
  // A lista é renovada depois de cada combate.
  CC.candidatos = null;
  // Candidatos com nome livre: nem os ajudantes em serviço, nem os dos domínios, nem os que já se oferecem em outro lugar
  CC.novosCandidatos = function (tipos) {
    const usados = new Set(), marca = l => (l || []).forEach(a => usados.add(a.nome.split(' (')[0]));
    for (const e of CC.ELENCO) marca(e.ajudantes);
    marca(CC.candidatos); for (const x of Object.values(CC.dominios || {})) { marca(x.ajud); marca(x.ofertas); }
    let livres = NOMES.filter(n => !usados.has(n));
    return tipos.map(tipo => { if (!livres.length) livres = NOMES.slice(); return { id: 'c' + (++seq) + '_' + Math.floor(Math.random() * 1e6), tipo, nome: livres.splice(Math.floor(Math.random() * livres.length), 1)[0], recusou: [] }; });
  };
  CC.listaCandidatos = function () {
    if (CC.candidatos) return CC.candidatos;
    const l = [];
    for (const [tipo, n] of [['carregador', 1 + (d(6) > 3 ? 1 : 0)], ['guia', 1 + (d(6) > 4 ? 1 : 0)], ['soldado', 1 + (d(6) > 2 ? 1 : 0)], ['besteiro', 1 + (d(6) > 4 ? 1 : 0)]])
      for (let i = 0; i < n; i++) l.push(tipo);
    return (CC.candidatos = CC.novosCandidatos(l));
  };
  // escolha: id de um candidato da guilda, ou 'cao' (cão de guerra, comprado).
  CC.impedeContratar = function (id, escolha) {
    const e = elen(id), c = escolha === 'cao' ? null : CC.listaCandidatos().find(x => x.id === escolha), t = CC.AJUDANTES[c ? c.tipo : 'cao'];
    if (escolha !== 'cao' && !c) return 'Essa pessoa já não está disponível.';
    if ((e.ajudantes || []).length >= CC.maxAjudantes(e)) return e.nome + ' já mantém o número máximo de ajudantes (' + CC.maxAjudantes(e) + ').';
    if (!c) { if (!CC.treinada(CC.criarDoElenco(id, 0), 'Adestramento')) return 'Só quem é treinado em Adestramento comanda um cão de guerra.'; if ((e.ouro || 0) < t.preco) return e.nome + ' não tem ' + t.preco + ' mo.'; return ''; }
    if (c.recusou.includes(id)) return c.nome + ' já recusou o serviço de ' + e.nome + '.';
    if ((e.ouro || 0) < t.salario) return e.nome + ' não tem o primeiro dia de salário (' + t.salario + ' mo).';
    return '';
  };
  // Teste de Persuasão CD 10 para o candidato aceitar; o salário começa na contratação.
  CC.contratarAjudante = function (id, escolha) {
    const e = elen(id), imp = CC.impedeContratar(id, escolha);
    if (imp) return { ok: false, txt: imp };
    if (escolha === 'cao') { e.ouro -= CC.AJUDANTES.cao.preco; novo(e, 'cao'); return { ok: true, txt: e.nome + ' compra um cão de guerra por ' + CC.AJUDANTES.cao.preco + ' mo.' }; }
    const c = CC.listaCandidatos().find(x => x.id === escolha), t = CC.AJUDANTES[c.tipo];
    const r = CC.Batalha.prototype.rolarPericia(CC.ELENCO.find(x => x.id === id), 'Persuasão'), bn = CC.bonusPericia(CC.criarDoElenco(id, 0), 'Persuasão'), tot = r + bn, conta = 'Persuasão ' + r + (bn >= 0 ? '+' : '') + bn + ' = ' + tot + ' contra CD 10';
    if (tot < 10) { c.recusou.push(id); return { ok: false, txt: c.nome + ' recusa o serviço de ' + e.nome + ' (' + conta + ').' }; }
    e.ouro -= t.salario; const a = novo(e, c.tipo, { nome: c.nome + ' (' + t.nome.toLowerCase() + ')' });
    CC.candidatos = CC.candidatos.filter(x => x !== c);
    return { ok: true, txt: a.nome + ' aceita o serviço de ' + e.nome + ' por ' + t.salario + ' mo por dia (' + conta + ').' };
  };
  CC.dispensarAjudante = (id, aj) => { const e = elen(id); e.ajudantes = (e.ajudantes || []).filter(a => a.id !== aj); };
  CC.criarCompanheiro = function (e) {
    e.ajudantes = (e.ajudantes || []).filter(a => a.tipo !== 'animal');
    if (e.ajudantes.length >= CC.maxAjudantes(e)) return e.nome + ' não consegue manter mais um ajudante.';
    novo(e, 'animal'); return 'Um animal passa a seguir ' + e.nome + ' como companheiro.';
  };
  // Paga um dia de salário a todos; quem fica sem receber perde 20 de moral até receber o que lhe devem.
  CC.pagarSalarios = function (dias) {
    const rel = [];
    for (const e of grupo()) for (const a of (e.ajudantes || [])) {
      const t = CC.AJUDANTES[a.tipo]; if (!t.salario) continue;
      const deve = (a.devendo || 0) + t.salario * dias, pago = Math.min(e.ouro || 0, deve); e.ouro = (e.ouro || 0) - pago; a.devendo = deve - pago;
      if (a.devendo) rel.push(a.nome + ' não recebeu ' + a.devendo + ' mo de ' + e.nome + ' e perde 20 de moral.');
    }
    return rel;
  };

  /* ---------- ajudantes em combate ---------- */
  Object.defineProperty(CC.CLASSES, 'ajudante', { enumerable: false, value: { nome: 'Ajudante', tam: 'Médio', desl: 9, conj: false, dado: 6, arm: ['nenhuma'], esc: ['nenhum'], armas: () => false } });
  CC.unidadeAjudante = (e, a, i) => unidadeAjudante(e, a, i);
  function unidadeAjudante(e, a, i) {
    const t = CC.AJUDANTES[a.tipo], dano = CC.lerDano(t.dano), alc = t.alc ? Math.floor(t.alc / 1.5) : 1;
    return {
      id: a.id, nome: a.nome, lado: 'a', pj: true, ajudante: true, patrao: e.id, ficha: a, classe: 'ajudante', nivel: 1,
      attr: { for: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 }, inv: [], ouro: 0, xp: 0, equip: { arma: 'desarmado', arma2: null, arm: 'nenhuma', esc: 'nenhum' },
      magias: [], bloqueadas: new Set(), cond: {}, tamanho: 'Médio', vivo: true, inconsciente: false, usos: {}, usosMax: {}, cor: t.animal ? '#8a6a45' : '#6f7f95', tipoTxt: a.tipo.startsWith('servo') ? 'Morto-vivo (ajudante)' : t.animal ? 'Animal (ajudante)' : 'Ajudante',
      visaoEscuro: a.tipo.startsWith('servo') ? 18 : 0, luz: null, per: { treinadas: [], espec: [] }, pvMax: t.pv, pv: a.pv, caBase: t.ca, atqBase: t.atq, res: { fort: 40, ref: 40, von: 40 }, deslM: 9, dados: 0, peso: 0, faixaCarga: 0,
      atqAj: { nome: t.arma, n: 1, bonus: t.atq, dano, modo: t.alc ? 'disparo' : 'corpo', alcHex: alc, mon: true }
    };
  }
  const recalc = CC.recalcular;
  CC.recalcular = u => u.ajudante ? u : recalc(u);
  const atqB = B.ataquesDe;
  B.ataquesDe = function (u) { return u.ajudante ? (u.cond.polimorfo ? [] : [u.atqAj]) : atqB.call(this, u); };
  const SOBRENATURAL = /Morto-vivo|Demônio|Diabo|Dragão|Elemental|Espírito/;
  B.porAjudantes = function () {
    const herois = this.unidades.filter(u => u.pj && !u.ajudante && u.elenco);
    for (const h of herois) (h.elenco.ajudantes || []).forEach((a, i) => {
      if (this.unidades.some(x => x.id === a.id)) return;
      const u = unidadeAjudante(h.elenco, a, i);
      let melhor = null, md = 1e9;
      for (const c of this.mapa.cel.values()) { if (c.t === 'pedra' || this.quemOcupa(c.q, c.r)) continue; const dist = this.distPonto(h, c); if (dist < md) { md = dist; melhor = c; } }
      if (!melhor) return; u.pos = { q: melhor.q, r: melhor.r }; this.unidades.push(u);
    });
  };
  /* Diante de criatura sobrenatural, o ajudante testa a moral logo depois da iniciativa, para o resultado ficar no registro. */
  const rolarB = B.rolarIniciativa;
  B.rolarIniciativa = function () {
    const r = rolarB.apply(this, arguments);
    if (!this.testouSobrenatural && this.unidades.some(x => x.lado !== 'a' && SOBRENATURAL.test(x.tipoTxt || ''))) {
      this.testouSobrenatural = true;
      for (const u of this.unidades.filter(x => x.ajudante && !x.ficha.tipo.startsWith('servo'))) this.moralAjudante(u, 'diante de uma criatura sobrenatural');
    }
    return r;
  };
  B.moralAjudante = function (u, quando) {
    if (!this.ativo(u)) return;
    const e = elen(u.patrao), v = CC.moralDe(e, u.ficha), r = d(100);
    if (r <= v && r < 95) { this.msg(u.nome + ' faz o teste de moral ' + quando + ' e fica (' + r + ' ≤ ' + v + ').', 'info'); return; }
    this.msg(u.nome + ' falha no teste de moral ' + quando + ' (' + r + ' > ' + Math.min(v, 94) + ') e foge.', 'erro');
    u.fugiu = true; this.ev({ tipo: 'fuga', id: u.id });
  };
  const baixaB = B.baixa;
  B.baixa = function (u) {
    const r = baixaB.apply(this, arguments);
    if (u && u.pj) {
      // Como nos inimigos: um teste na primeira baixa e outro quando metade do grupo caiu; se os dois momentos coincidem, há um só teste.
      // Baixa é quem morreu ou está Inconsciente; quem fugiu não conta.
      const lado = this.unidades.filter(x => x.pj), baixas = lado.filter(x => !x.vivo || x.inconsciente || (x.cond && x.cond.petrificado)).length, aj = lado.filter(x => x.ajudante && x !== u && !x.ficha.tipo.startsWith('servo'));
      const t1 = !this.moralPrimeira, t2 = !this.moralMetade && baixas * 2 >= lado.length;
      if (t1 || t2) {
        this.moralPrimeira = true; if (t2) this.moralMetade = true;
        aj.forEach(x => this.moralAjudante(x, t1 ? 'na primeira baixa' : 'com metade do grupo abatida'));
      }
    }
    return r;
  };
  // Ajudante morre a 0 PV, sem teste de resistência.
  const danoB = B.danoBase;
  B.danoBase = function (alvo, n, tipo, fonte) {
    if (alvo.ajudante && alvo.vivo && alvo.pv - n <= 0 && n > 0) { this.msg(alvo.nome + ' sofre ' + n + ' de ' + (tipo || 'dano') + '.', 'acerto'); this.ev({ tipo: 'dano', id: alvo.id, n }); this.morrer(alvo, 'morre'); this.checarFim(); return true; }
    return danoB.apply(this, arguments);
  };
  // O combate acaba em derrota quando não resta aventureiro de pé, mesmo que um ajudante continue.
  const fimB = B.checarFim;
  B.checarFim = function () {
    fimB.call(this);
    if (this.defesa && !this.defesa.comGrupo) return;   // domínio defendido sem o grupo: ajudantes e guarnição lutam até o último
    if (!this.fim && !this.unidades.some(x => x.pj && !x.ajudante && this.ativo(x))) this.fim = 'derrota';
  };
  CC.guardarAjudantes = function (b) {
    for (const u of b.unidades.filter(x => x.ajudante)) {
      const e = elen(u.patrao); if (!e) continue;
      if (!u.vivo) CC.dispensarAjudante(e.id, u.id); else u.ficha.pv = Math.max(1, u.pv);   // quem fugiu sai só desta batalha e continua no grupo
    }
    for (const e of CC.ELENCO) if (e.morto) e.ajudantes = [];
    CC.candidatos = null;
  };

  /* ---------- efeitos de ajudantes e de magias sobre o personagem ---------- */
  CC.cargaExtra = e => 30 * (e.ajudantes || []).filter(a => a.tipo === 'carregador').length;
  const criarB = CC.criarDoElenco;
  CC.criarDoElenco = function (id, idx) {
    const u = criarB(id, idx), e = u.elenco;
    const carr = (e.ajudantes || []).filter(a => a.tipo === 'carregador').length;
    if (carr) { u.cargaExtra = CC.cargaExtra(e); CC.aplicarCarga(u, u.attr.for); u.deslM = CC.deslCarga(CC.CLASSES[u.classe].desl, u.faixaCarga); }
    if (e.votoUsos > 0) u.cond.votoAtaque = e.votoUsos;
    if (e.tempera >= 3) u.cond.tempera = true;
    return u;
  };
  const bonusPer = CC.bonusPericia;
  CC.bonusPericia = function (u, per, tags) {
    let b = bonusPer(u, per, tags);
    if (per === 'Sobrevivência' && u.elenco && (u.elenco.ajudantes || []).some(a => a.tipo === 'guia')) b += 2;
    return b;
  };
  const atk1 = B.atacar1g;
  B.atacar1g = function* (u, alvo, atq, o) {
    // Voto de Ferro: +2 num ataque por uso, no primeiro ataque disponível
    if (u.pj && u.cond.votoAtaque > 0 && u.elenco) {
      atq = Object.assign({}, atq, { bonus: atq.bonus + 2 }); u.cond.votoAtaque--; u.elenco.votoUsos = u.cond.votoAtaque; if (!u.cond.votoAtaque) delete u.cond.votoAtaque;
      this.msg(u.nome + ' se lembra do voto: +2 neste ataque.', 'info');
    }
    // Consagrar a Lâmina: a arma ignora qualquer resistência a dano
    const antes = this.ignoraRes; if (u.cond.consagrada) this.ignoraRes = true;
    try { return yield* atk1.call(this, u, alvo, atq, o); } finally { this.ignoraRes = antes; }
  };
  const trab = CC.trabalhar;
  CC.trabalhar = function (id, per) {
    const e = elen(id);
    let extra = 0, origem = '';
    if (e && e.estrelas && e.estrelas.includes(per)) { extra = 4; origem = 'Ler as Estrelas'; }
    else if (e && e.votoUsos > 0) { extra = 4; origem = 'Voto de Ferro'; }
    if (!extra || e.trabalhou) return trab(id, per);
    const bp = CC.bonusPericia; CC.bonusPericia = (u, p, tags) => bp(u, p, tags) + (p === per ? extra : 0);
    let r; try { r = trab(id, per); } finally { CC.bonusPericia = bp; }
    if (r.ok) { if (origem === 'Voto de Ferro') e.votoUsos--; else e.estrelas = e.estrelas.filter(x => x !== per); r.txt += ' (' + origem + ': +4.)'; }
    return r;
  };

  /* ---------- consumíveis fora de combate ---------- */
  // Só entram os itens com efeito que dura fora da batalha: poções que devolvem PV ou curam doença, e pergaminhos das magias que se podem lançar fora dela.
  const falta = e => { const u = CC.criarDoElenco(e.id, 0); return u.pvMax - u.pv; };
  CC.pocaoServe = (k, a) => { const p = CC.POCOES[k]; return !!p && ((!!p.cura && falta(a) > 0) || (!!a.doente && (p.tira || []).includes('doente'))); };
  // Quem pode receber a poção: o próprio dono; o Gnomo também a dá a outro aventureiro (Livro do Jogador).
  CC.alvosDaPocao = (id, item) => { const e = elen(id); return (e.classe === 'gnomo' ? grupo() : [e]).filter(a => CC.pocaoServe(item.slice(2), a)); };
  CC.usarPocaoFora = function (id, item, alvoId) {
    const e = elen(id), k = item.slice(2), p = CC.POCOES[k], a = elen(alvoId || id), i = e.inv.indexOf(item);
    if (i < 0 || !CC.alvosDaPocao(id, item).includes(a)) return { ok: false, txt: 'Essa poção não teria efeito agora.' };
    e.inv.splice(i, 1);
    let t = a === e ? e.nome + ' bebe ' + p.nome + '.' : e.nome + ' dá ' + p.nome + ' a ' + a.nome + '.';
    if (p.cura) { const u = CC.criarDoElenco(a.id, 0), q = Math.min(u.pvMax - u.pv, p.cura === 'tudo' ? u.pvMax : CC.rolarDano(CC.lerDano(p.cura + ' x'))); a.pvAtual = u.pv + q; t += ' ' + a.nome + ' recupera ' + q + ' PV.'; }
    if (a.doente && (p.tira || []).includes('doente')) { t += ' A doença ' + a.doente.nome + ' acaba.'; a.doente = null; }
    return { ok: true, txt: t };
  };
  CC.alvosDoPergaminho = function (id, item) {
    const e = elen(id), it = CC.itemInfo(item), tipo = CC.temEfeitoCidade(it.k) ? CC.alvoDeCidade(it.k) : undefined;
    if (tipo === undefined || !CC.lePergaminho(e.classe, e.nivel)) return null;
    if (!tipo) return [null];
    return tipo === 'membro' ? grupo() : tipo === 'morto' ? CC.ELENCO.filter(x => x.morto && !x.perdido) : null;
  };
  CC.usarPergaminhoFora = function (id, item, alvoId) {
    const e = elen(id), it = CC.itemInfo(item), i = e.inv.indexOf(item), alvos = CC.alvosDoPergaminho(id, item);
    if (i < 0 || !alvos || (alvos[0] && !alvos.some(a => a.id === alvoId))) return { ok: false, txt: 'Não há como usar esse pergaminho agora.' };
    e.inv.splice(i, 1);
    return { ok: true, txt: e.nome + ' lê o pergaminho de ' + CC.MAGIAS[it.k].nome + '. ' + CC.efeitoCidade(it.k, e, alvoId ? elen(alvoId) : null, it.n) };
  };

  /* ---------- viagem ---------- */
  CC.local = 'vila';
  CC.dia = 1;
  // Coordenadas na Carta Regional (1 unidade = 4 km). Cada dia de trilha vale 30 km a pé.
  CC.VILA = { id: 'vila', nome: 'Allfrendfell', x: 606, y: 346, dias: 0 };
  // Trilhas do mapa, com os dias de viagem. Os caminhos não se cruzam. Bandidos na estrada fica no meio do caminho entre a vila e os goblinoides.
  CC.CAMINHOS = [['vila', 'bandidos', 1], ['bandidos', 'goblinoides', 1], ['vila', 'terror', 2], ['vila', 'pantano', 3], ['bandidos', 'terror', 2], ['bandidos', 'pantano', 2], ['terror', 'goblinoides', 3], ['goblinoides', 'pantano', 2], ['terror', 'floresta', 1], ['vila', 'montanhas', 1], ['floresta', 'montanhas', 1], ['montanhas', 'alto', 1]];
  CC.ponto = id => id === 'vila' ? CC.VILA : CC.PONTOS.find(p => p.id === id);
  // Dias pelo caminho mais curto sobre as trilhas.
  function diasEntre(a, b) {
    const dist = { [a]: 0 }, abertos = new Set([a]);
    while (abertos.size) {
      let x = null; for (const k of abertos) if (x === null || dist[k] < dist[x]) x = k;
      abertos.delete(x);
      for (const { q: y, n } of vizinhos(x)) if (dist[y] === undefined || dist[x] + n < dist[y]) { dist[y] = dist[x] + n; abertos.add(y); }
    }
    return dist[b] || 0;
  }
  CC.diasEntre = diasEntre;
  /* Por um lugar com aventura só se passa depois de concluí-la uma vez. Até lá, o grupo chega e volta por onde veio. */
  let viz = null, vizDe = null, vizN = 0;   // vizinhos de cada lugar, refeitos quando as trilhas mudam
  const vizinhos = x => {
    if (vizDe !== CC.CAMINHOS || vizN !== CC.CAMINHOS.length) {
      viz = {}; vizDe = CC.CAMINHOS; vizN = vizDe.length;
      for (const [p, q, n] of vizDe) { (viz[p] = viz[p] || []).push({ p, q, n }); (viz[q] = viz[q] || []).push({ p: q, q: p, n }); }
    }
    return viz[x] || [];
  };
  /* O mapa só mostra as aventuras que o grupo já encontrou. As outras não barram a escolha do caminho: o grupo descobre o lugar ao chegar e para ali. */
  CC.descobertas = {};
  CC.descoberta = id => id === CC.local || !!CC.descobertas[id] || !!CC.concluidas[id] || (CC.progresso[id] || 0) > 0;
  // a parte 2 de uma aventura não barra o caminho enquanto a parte 1 não foi concluída: quem chega por ela precisa poder alcançar a outra
  const fechada = id => !!(CC.fechadaPor && CC.fechadaPor(id));
  const barra = id => !CC.concluida(id) && CC.descoberta(id) && !fechada(id);
  CC.concluida = id => id === 'vila' || !!CC.concluidas[id];
  function saidas(x) {
    const v = vizinhos(x);
    if (x !== CC.local || CC.concluida(x) || fechada(x)) return v;
    const volta = v.filter(t => t.q === CC.veioDe);
    return volta.length ? volta : v.filter(t => CC.concluida(t.q));   // jogo salvo antigo, sem registro da chegada
  }
  // Os trechos do caminho mais curto permitido até o destino, ou null se não há caminho.
  CC.rota = function (destino) {
    const dist = { [CC.local]: 0 }, ate = { [CC.local]: [] }, abertos = new Set([CC.local]);
    while (abertos.size) {
      let x = null; for (const k of abertos) if (x === null || dist[k] < dist[x]) x = k;
      abertos.delete(x);
      if (x === destino) return ate[x];
      if (x !== CC.local && barra(x)) continue;   // chega-se até ali, mas não se passa
      for (const t of saidas(x)) if (dist[t.q] === undefined || dist[x] + t.n < dist[t.q]) { dist[t.q] = dist[x] + t.n; ate[t.q] = ate[x].concat(t); abertos.add(t.q); }
    }
    return null;
  };
  // Todos os lugares aonde o grupo pode ir agora, numa só passagem (o mapa consulta mais de cem pontos por vez).
  CC.alcance = function () {
    const visto = new Set([CC.local]), fila = [CC.local];
    while (fila.length) { const x = fila.pop(); if (x !== CC.local && barra(x)) continue; for (const t of saidas(x)) if (!visto.has(t.q)) { visto.add(t.q); fila.push(t.q); } }
    return visto;
  };
  // Por que não se vai até o destino: '' quando há caminho.
  CC.bloqueioDeViagem = function (destino) {
    if (destino === CC.local || CC.rota(destino)) return '';
    if (!CC.concluida(CC.local) && !fechada(CC.local)) {
      return 'A aventura de ' + CC.ponto(CC.local).nome + ' ainda não foi concluída: daqui só se volta por onde o grupo veio.';
    }
    // o primeiro lugar por concluir no caminho mais curto
    let x = CC.local;
    while (x !== destino) {
      const t = vizinhos(x).find(t => t.n + diasEntre(t.q, destino) === diasEntre(x, destino)); if (!t) break;
      x = t.q; if (x !== destino && barra(x)) return 'O caminho passa por ' + CC.ponto(x).nome + '. Conclua essa aventura uma vez para seguir adiante.';
    }
    return 'Não há caminho aberto até lá.';
  };
  // Dias de viagem pelo caminho permitido; null quando não há caminho.
  CC.diasAte = function (destino) {
    if (destino === CC.local) return 0;
    const rota = CC.rota(destino); if (!rota) return null;
    let n = rota.reduce((s, t) => s + t.n, 0);
    if (CC.efeitosDia.peregrino > 0) n = Math.ceil(n / (CC.efeitosDia.peregrinoFator || 2));
    return n;
  };
  CC.racoesDoGrupo = () => grupo().reduce((s, e) => s + CC.cargaRestante(e, 'racoes'), 0);
  /* As rações são do grupo: cada um come primeiro das suas e, sem elas, das de quem tem mais.
     Retorna quem ficou sem comer (ninguém, se as rações bastam). */
  function comer() {
    const g = grupo(), tem = e => CC.cargaRestante(e, 'racoes'), semProprias = [];
    for (const e of g) { if (tem(e) > 0) CC.darRacoes(e, -1); else semProprias.push(e); }
    return semProprias.filter(() => { const dono = g.slice().sort((a, b) => tem(b) - tem(a))[0]; if (!tem(dono)) return true; CC.darRacoes(dono, -1); return false; });
  }
  const ferir = (n, quem) => (quem || grupo()).map(e => { const u = CC.criarDoElenco(e.id, 0), g = Math.min(e.vidaExtra || 0, n); if (g) e.vidaExtra -= g; e.pvAtual = Math.max(1, u.pv - (n - g)); return e.nome; });
  CC.comerRacoes = comer; CC.ferirGrupo = (n, quem) => ferir(n, quem);
  // O caminho mais curto, dia a dia: cada dia sabe em que trilha está e a quantos dias fica de Allfrendfell
  CC.diasDaViagem = function (destino) {
    const trechos = CC.rota(destino) || [];
    const todos = [], vila = id => id === 'vila' ? 0 : diasEntre('vila', id);
    for (const t of trechos) for (let j = 1; j <= t.n; j++) todos.push({ montanha: [t.p, t.q].some(x => /^(montanhas|alto|minas|agulhas|porta|forja)$/.test(x)), daVila: Math.min(vila(t.p) + j, vila(t.q) + t.n - j) });
    const n = CC.diasAte(destino);   // o Passo do Peregrino encurta a viagem
    return Array.from({ length: n }, (_, i) => todos[Math.floor(i * todos.length / n)]);
  };
  // Bônus dos objetos de quem faz o teste num dia de viagem
  CC.itensDeViagem = function (e, dia) {
    const l = [];
    if (dia && dia.montanha && CC.temObjeto(e, 'kit_escalada')) l.push('Kit de escalada');
    if (dia && dia.daVila <= 2 && CC.temObjeto(e, 'mapa')) l.push('Mapa de Allfrendfell');
    if (CC.emUso && CC.emUso(e).some(x => x.k === 'edran')) l.push('Bordão de Edran');
    return l;
  };
  // Quem guia: o maior bônus de Sobrevivência do grupo, contando os objetos úteis no caminho
  CC.batedor = function (quem, destino) {
    const dias = destino ? CC.diasDaViagem(destino) : [];
    let best = null;
    for (const e of grupo().filter(x => !quem || x.id === quem || !grupo().some(y => y.id === quem))) {
      const u = CC.criarDoElenco(e.id, 0), b = CC.bonusPericia(u, 'Sobrevivência'), nota = b + dias.reduce((s, d) => s + CC.itensDeViagem(e, d).length, 0) / (dias.length || 1);
      if (!best || nota > best.nota) best = { e, bonus: b, nota };
    }
    return best;
  };
  CC.impedeViajar = function (destino, modo) {
    const bloqueio = CC.bloqueioDeViagem(destino); if (bloqueio) return bloqueio;
    const n = CC.diasAte(destino);
    if (modo === 'racoes' && CC.racoesDoGrupo() < grupo().length * n) return 'Faltam rações: a viagem pede ' + (grupo().length * n) + ' e o grupo tem ' + CC.racoesDoGrupo() + '.';
    return '';
  };
  /* Encontro na estrada: cada dia de viagem, 1 em 1d6. A criatura vem das que o Livro dos Monstros põe em estradas ou ermos,
     com XP compatível com o grupo. Retorna null ou {def, n}. */
  CC.sortearEncontro = function () {
    const g = grupo(), teto = g.reduce((s, e) => s + e.nivel, 0) * 160 + 120;
    const cands = root.DADOS_MONSTROS.filter(m => /Estradas|Ermos/.test(m.encontro || '') && m.xp > 0 && m.xp <= teto && !/marinh|aquátic/i.test(m.encontro || '') && !CC.soNaAgua(m.id) && !/sahuagin|scrag/.test(m.id));
    if (!cands.length) return null;
    // Os dragões têm uma ficha por cor e idade. No sorteio, cada idade conta uma só vez, para que as dez cores não multipliquem a chance de encontrar um dragão.
    const idades = {}, pool = cands.filter(m => m.grupo !== 'Dragões');
    for (const m of cands) if (m.grupo === 'Dragões') (idades[m.id.split('_')[2]] = idades[m.id.split('_')[2]] || []).push(m);
    for (const k in idades) pool.push(idades[k][Math.floor(Math.random() * idades[k].length)]);
    const def = pool[Math.floor(Math.random() * pool.length)];
    const faixa = /^(\d+)(?:–(\d+))?\./.exec(def.encontro || ''), max = faixa ? +(faixa[2] || faixa[1]) : 1;
    const n = Math.max(1, Math.min(max, 6, Math.floor(teto / def.xp)));
    return { def, n };
  };
  // Rochas sorteadas não podem encurralar uma criatura grande: tira a mais próxima dela até haver caminho até algum herói.
  CC.abrirCaminho = function (b) {
    for (const m of b.unidades.filter(u => !u.pj && u.pos && b.cels(u).length > 1 && !(u.hab && u.hab.voo))) {
      const tem = () => b.unidades.some(h => h.pj && h.pos && b.iaRota(m, p => b.distPonto2(m, p, h) <= 1).has(CC.K(m.pos.q, m.pos.r)));
      const rochas = [...b.mapa.cel.values()].filter(c => c.t === 'pedra').sort((x, y) => CC.hd(x, m.pos) - CC.hd(y, m.pos));
      while (rochas.length && !tem()) rochas.shift().t = 'chao';
    }
  };
  CC.batalhaEncontro = function (enc, noite) {
    const W = 18, H = 12, hex = (c, r) => ({ q: c - Math.floor(r / 2), r });
    const tipos = {};
    for (let i = 0; i < 9; i++) { const c = 5 + d(8), r = d(10); tipos[hex(c, r).q + ',' + r] = i < 6 ? 'pedra' : 'lama'; }
    const mapa = CC.criarMapa(W, H, tipos); if (noite) mapa.luz = 'escuro';
    const herois = CC.grupoIds.map((id, i) => { const u = CC.criarDoElenco(id, i); u.pos = hex(2 + (i % 2), 3 + i * 2); return u; });
    const b = new CC.Batalha(mapa, herois);
    for (let i = 0; i < enc.n; i++) {
      const m = CC.criarMonstro(enc.def, 'm' + (i + 1), hex(12, 1)); if (enc.n > 1) m.nome = enc.def.nome + ' ' + (i + 1);
      // primeiro lugar livre a partir do lado direito
      let posto = null;
      for (let c = 12; c >= 5 && !posto; c--) for (let r = 1 + (i % 3); r < H - 1 && !posto; r++) { const p = hex(c + (i % 3), r); if (b.cels(m, p).every(x => { const t = b.tipoCel(x.q, x.r); return t && t !== 'pedra' && !b.quemOcupa(x.q, x.r); })) posto = p; }
      if (!posto) continue; m.pos = posto; b.unidades.push(m);
    }
    CC.ampliarMapa(b, Math.floor(Math.random() * 1e9));
    CC.abrirCaminho(b);
    b.msg((noite ? 'O acampamento é atacado durante a noite: ' : 'Encontro na trilha: ') + enc.n + ' × ' + enc.def.nome + '.', 'info');
    return b;
  };
  // Viaja. modo: 'racoes' ou 'terra'. Retorna {ok, txt, encontro}
  CC.viajar = function (destino, modo, quem) {
    const imp = CC.impedeViajar(destino, modo); if (imp) return { ok: false, txt: imp };
    const n = CC.diasAte(destino), rel = [], dias = CC.diasDaViagem(destino); let encontro = null;
    for (let i = 1; i <= n; i++) {
      if (modo === 'terra') {
        const bt = CC.batedor(quem, destino), itens = CC.itensDeViagem(bt.e, dias[i - 1]), r = d3(), tot = r + bt.bonus + itens.length;
        if (itens.length) rel.push('Dia ' + i + ': ' + bt.e.nome + ' soma +' + itens.length + ' (' + itens.join(' e ') + ').');
        if (tot >= 12) rel.push('Dia ' + i + ': ' + bt.e.nome + ' acha comida e água (Sobrevivência ' + tot + ' contra CD 12).');
        else {
          const sem = comer(), dia = 'Dia ' + i + ': nada se acha (' + tot + ' contra CD 12)';
          if (!sem.length) rel.push(dia + ' e o grupo come das rações.');
          else { const p = d(4), nomes = ferir(p, sem); rel.push(dia + ' e as rações não bastam. Sem comida, ' + (nomes.length > 2 ? nomes.slice(0, -1).join(', ') + ' e ' + nomes[nomes.length - 1] : nomes.join(' e ')) + (nomes.length > 1 ? ' perdem ' : ' perde ') + p + ' PV.'); }
        }
      } else { comer(); rel.push('Dia ' + i + ': o grupo come as rações que levou.'); }
      rel.push(...CC.pagarSalarios(1));
      CC.dia++;
      if (!encontro && !(CC.efeitosDia.semRastro > 0) && d(6) === 1 && !(CC.efeitosDia.oculto > 0 && d(6) <= 3)) encontro = CC.sortearEncontro();
      CC.passarDia();
    }
    const rota = CC.rota(destino);
    if (rota && rota.length) CC.veioDe = rota[rota.length - 1].p;
    CC.local = destino;
    secar();   // na viagem há fogo e abrigo para secar
    return { ok: true, txt: rel.join(' '), encontro, dias: n };
  };

  /* ---------- descanso longo nos ermos ---------- */
  const secar = () => { for (const e of CC.ELENCO) e.encharcado = false; };
  // Quem tira proveito do descanso nos ermos: todos, com um kit no grupo; sem ele, só quem veste o Manto de Vaelorn.
  CC.quemAcampa = function () {
    const g = grupo(); if (CC.efeitosDia.lar > 0 || g.some(e => CC.temObjeto(e, 'kit_sobrevivencia'))) return g;
    return CC.emUso ? g.filter(e => CC.emUso(e).some(x => x.abrigo)) : [];
  };
  CC.impedeAcampar = function () {
    const g = grupo();
    if (CC.CIDADES && CC.CIDADES[CC.local]) return 'Num povoado o descanso é na estalagem.';
    if (!CC.quemAcampa().length) return 'Falta um Kit de sobrevivência em alguma mochila do grupo.';
    if (CC.racoesDoGrupo() < g.length) return 'Faltam rações: são ' + g.length + ' e o grupo tem ' + CC.racoesDoGrupo() + '.';
    return '';
  };
  CC.acampar = function () {
    const imp = CC.impedeAcampar(); if (imp) return { ok: false, txt: imp };
    const E = CC.efeitosDia;
    let encontro = null;
    if (!E.sino && d(6) === 1) encontro = CC.sortearEncontro();
    delete E.sino;
    if (encontro) return { ok: true, interrompido: true, encontro, txt: 'O descanso é interrompido por um combate e não dá benefício. As rações não são gastas; o grupo pode recomeçar o descanso depois.' };
    comer(); const rel = [];
    for (const e of grupo()) {
      const u = CC.criarDoElenco(e.id, 0), l = [];
      if (e.doente) l.push('Doente: o descanso não devolve PV', ...CC.diaDoente(e)); else { const g = Math.min(u.pvMax - u.pv, u.nivel); e.pvAtual = u.pv + g; l.push('recupera ' + g + ' PV'); }
      e.usos = null; e.bloqueadas = []; e.precePronta = true; delete e.tempera; delete e.vidaExtra; l.push('magias e usos diários renovados');
      rel.push(e.nome + ': ' + l.join(', ') + '.');
    }
    delete E.lar; secar();
    CC.contarMortos().forEach(x => rel.push(x.nome + ' ' + x.txt));
    rel.push(...CC.pagarSalarios(1)); CC.dia++; CC.passarDia();
    CC.salvar();   // o jogo grava depois de um descanso longo
    return { ok: true, txt: rel.join(' ') };
  };
  const descB = CC.descansar;
  CC.descansar = function (planos) {
    const rel = descB(planos);
    if (rel.some(r => r.pagou)) { const s = CC.pagarSalarios(1); s.forEach(t => rel.push({ nome: 'Ajudantes', txt: t })); CC.dia++; CC.passarDia(); secar(); for (const e of grupo()) for (const a of (e.ajudantes || [])) a.pv = CC.AJUDANTES[a.tipo].pv; CC.salvar(); }
    return rel;
  };

  /* ---------- jogo salvo (no próprio navegador) ---------- */
  const CHAVE = 'cc_tatico_salvo';
  CC.salvar = function () {
    if (!CC.ELENCO.some(e => e.principal)) return false;
    const pv = {}; for (const k in CC.PV_FIXO) pv[k] = CC.PV_FIXO[k];
    CC.erroSalvar = '';
    try { const txt = JSON.stringify({ v: 1, elenco: CC.ELENCO, grupo: CC.grupoIds, pv, progresso: CC.progresso, concluidas: CC.concluidas, veioDe: CC.veioDe, recrutas: CC.recrutasLiberados, local: CC.local, dia: CC.dia, efeitos: CC.efeitosDia, candidatos: CC.candidatos, extra: CC.estadoExtra ? CC.estadoExtra() : {} }); root.localStorage.setItem(CHAVE, txt); if (root.localStorage.getItem(CHAVE) !== txt) throw new Error('o navegador não guardou os dados'); return true; } catch (e) { CC.erroSalvar = String((e && e.message) || e); return false; }
  };
  CC.apagarSalvo = function () { try { root.localStorage.removeItem(CHAVE); } catch (e) { } };
  CC.lerSalvo = function () { try { const s = JSON.parse(root.localStorage.getItem(CHAVE)); return s && s.v === 1 && s.elenco && s.elenco.length ? s : null; } catch (e) { return null; } };
  // Jogos salvos antes dos atributos fixos (17, 15, 13, 12, 10, 8) guardam os valores antigos dos personagens da taverna.
  // A carga troca a base antiga pela atual, preserva os pontos ganhos em avanço de nível e acerta os PV pela Constituição.
  const BASE_ANTIGA = { thorin: [16,12,16,9,10,11], ilaris: [11,10,16,10,16,13], aldor: [8,14,13,17,11,10], vess: [11,17,13,13,12,10], borin: [15,11,16,10,12,9], lyriel: [10,17,12,16,12,13], nilo: [8,16,13,17,11,10], aldric: [16,10,14,9,12,15], maeve: [9,14,13,11,17,11], kael: [11,14,12,15,11,16], grosh: [17,12,16,8,9,9], pip: [9,17,14,11,12,12] };
  const ORDEM_ATR = ['for', 'des', 'con', 'int', 'sab', 'car'];
  function atualizarAtributos() {
    for (const e of CC.ELENCO) {
      const velha = BASE_ANTIGA[e.id], nova = (CC.ELENCO0.find(x => x.id === e.id) || {}).attrs;
      if (!velha || !nova || ORDEM_ATR.every(k => e.attrs[k] >= nova[k])) continue;   // já está na base atual
      const conAntes = e.attrs.con;
      ORDEM_ATR.forEach((k, i) => { e.attrs[k] = nova[k] + Math.max(0, e.attrs[k] - velha[i]); });
      if (CC.PV_FIXO[e.id] !== undefined) CC.PV_FIXO[e.id] = Math.max(e.nivel, CC.PV_FIXO[e.id] + (CC.mod(e.attrs.con) - CC.mod(conAntes)) * e.nivel);
    }
  }
  // Jogos salvos com o sexo ou o nome antigo de três aventureiros iniciais. O personagem do jogador não muda.
  function corrigirIniciais() {
    for (const e of CC.ELENCO) {
      if (e.principal || e.recruta || !['vess', 'maeve', 'pip'].includes(e.id)) continue;
      const atual = CC.ELENCO0.find(x => x.id === e.id);
      e.sexo = atual.sexo; e.nome = atual.nome;
    }
  }
  /* Objetos que saíram do mercado: o jogo salvo devolve o preço em moedas. O espelho passa a ser empunhável. */
  const FORA_DO_MERCADO = { corda: 1, arpeu: 2, escada_corda: 5, pederneira: 1, saco_dormir: 2, barraca: 10, mochila: 3, odre: 1, marreta_estacas: 2, algemas: 4, corrente: 5, apito: 1, giz: 1, traje_viajante: 2, traje_corte: 40, aljava: 1, balanca: 10 };
  function converterItens() {
    for (const e of CC.ELENCO) e.inv = (e.inv || []).filter(id => {
      const k = id.slice(0, 2) === 'O:' && id.slice(2);
      if (!k || !Object.prototype.hasOwnProperty.call(FORA_DO_MERCADO, k)) return true;
      e.ouro = (e.ouro || 0) + FORA_DO_MERCADO[k]; return false;
    }).map(id => id === 'O:espelho' ? 'E:espelho' : id);
  }
  CC.carregar = function () {
    const s = CC.lerSalvo(); if (!s) return false;
    CC.ELENCO.length = 0; s.elenco.forEach(e => CC.ELENCO.push(e));
    for (const k in CC.PV_FIXO) delete CC.PV_FIXO[k]; Object.assign(CC.PV_FIXO, s.pv);
    CC.grupoIds = s.grupo; CC.progresso = s.progresso || {}; CC.veioDe = s.veioDe || null;
    // jogo salvo antigo: o progresso volta a 0 quando a aventura termina, e só então
    CC.concluidas = s.concluidas || Object.fromEntries(Object.keys(CC.progresso).filter(k => CC.progresso[k] === 0).map(k => [k, true]));
    CC.recrutasLiberados = s.recrutas; CC.local = s.local && CC.ponto(s.local) ? s.local : 'vila'; CC.dia = s.dia || 1; CC.candidatos = s.candidatos || null;
    for (const k in CC.efeitosDia) delete CC.efeitosDia[k]; Object.assign(CC.efeitosDia, s.efeitos || {});
    atualizarAtributos();
    corrigirIniciais();
    converterItens();
    if (CC.restaurarExtra) CC.restaurarExtra(s.extra || {});
    if (CC.prenderMalditos) { CC.avisosMaldicao = []; CC.prenderMalditos(); }   // jogos salvos antes de a maldição se prender sozinha
    return true;
  };
  const novoJogo = CC.novoJogoCriado;
  CC.novoJogoCriado = function (c) { if (CC.restaurarExtra) CC.restaurarExtra({}); CC.local = 'vila'; CC.veioDe = null; CC.dia = 1; CC.candidatos = null; for (const k in CC.efeitosDia) delete CC.efeitosDia[k]; const e = novoJogo(c); CC.darRacoes(e, 7); return e; };
})(typeof window !== 'undefined' ? window : globalThis);
