/* Magias usadas antes da batalha, aliados temporários e a imagem da Ilusão Menor.
   As adaptações em relação ao Livro do Jogador estão em DIFERENCAS_JOGO_X_LIVROS.txt. */
(function (root) {
  const CC = root.CC, B = CC.Batalha.prototype, d = CC.d, E = CC.efeitosDia;
  const elen = id => CC.ELENCO.find(x => x.id === id);
  const grupo = () => CC.grupoIds.map(elen).filter(e => e && !e.morto);
  const um = l => l[Math.floor(Math.random() * l.length)];

  /* ---------- objetos sem uso previsto ---------- */
  const OBJETOS_FORA = { disfarces: 25, astrolabio: 80 };
  for (const k in OBJETOS_FORA) delete CC.OBJETOS[k];
  CC.OBJETOS_SEM_EFEITO = [];
  CC.limparObjetosRemovidos = function () {
    const fora = CC.ENC_REMOVIDOS || {};
    for (const e of CC.ELENCO) {
      e.inv = (e.inv || []).filter(i => {
        const p = i.split(':'), v = p[0] === 'O' && OBJETOS_FORA[p[1]] !== undefined ? OBJETOS_FORA[p[1]] : fora[p[1]];
        if (v === undefined) return true; e.ouro = (e.ouro || 0) + v; return false;
      });
      if (e.equip && e.equip.mag) e.equip.mag = e.equip.mag.filter(k => { if (fora[k] === undefined) return true; e.ouro = (e.ouro || 0) + fora[k]; return false; });
    }
  };

  /* ---------- Gota do Mar Quieto ---------- */
  if (CC.POCOES.gota) delete CC.POCOES.gota.ni;
  if (CC.ENC.gota) delete CC.ENC.gota.ni;
  if (CC.ENC.rosto) delete CC.ENC.rosto.ni;
  const beberB = B.beber;
  B.beber = function (u, id, alvo) {
    const ok = beberB.apply(this, arguments);
    if (ok && id === 'P:gota') { const a = alvo || u; a.cond.respiraAgua = true; this.msg('  ' + a.nome + ' respira debaixo d’água por 1 hora.', 'cura'); }
    return ok;
  };

  /* ---------- situações sociais ---------- */
  // Situações em que há gente diante do grupo, e de quem se pode sair sem ser reconhecido.
  ['briga', 'acusacao', 'fanaticos', 'aposta', 'contrabando', 'cobrador', 'v_guilda', 'v_refugiados', 'v_merey', 'o_herdeiro', 'c_festa', 'p_rede', 'p_marinheiros', 'e_ponte', 'e_inquisidor', 'e_peregrinos', 'e_fogueira', 'e_druida']
    .forEach(id => { const ev = CC.evento(id); if (ev) ev.social = true; });
  CC.temTesteDeCarisma = ev => ev.ops.some(o => o.p && CC.PERICIAS[o.p] === 'car');
  CC.quemTemRosto = () => grupo().filter(e => !e.rostoUsado && CC.emUso(CC.criarDoElenco(e.id, 0)).some(x => x.k === 'rosto') && CC.identificado('rosto'));
  CC.EF_CIDADE.detectar_pensamentos = e => e.nome + ' lê o que o outro pensa: os testes de Carisma nesta situação têm Vantagem.';
  CC.EF_CIDADE.disfarce_ilusorio = () => 'Os rostos mudam, e o grupo sai sem ser reconhecido.';

  /* ---------- magias retiradas ---------- */
  const existe = m => !!CC.MAGIAS[m];
  for (const c of Object.keys(CC.POOL_MAGIA)) { const f = CC.POOL_MAGIA[c]; CC.POOL_MAGIA[c] = () => f().filter(existe); }
  // Devolve o preço dos pergaminhos e libera as vagas das magias retiradas.
  CC.limparMagiasRemovidas = function () {
    CC.limparObjetosRemovidos();
    for (const e of CC.ELENCO) {
      if (e.magias) { const n = e.magias.length; e.magias = e.magias.filter(existe); if (e.magias.length < n) e.magiasPerdidas = (e.magiasPerdidas || 0) + n - e.magias.length; }
      // quem conhece menos magias do que a tabela da classe permite (o Druida e o Gnomo tinham listas incompletas) escolhe as que faltam
      if (CC.CLASSES[e.classe] && CC.CLASSES[e.classe].conj && CC.POOL_MAGIA[e.classe]) { const falta = CC.limiteMagias(e.classe, e.nivel) - (e.magias || []).length; if (falta > (e.magiasPerdidas || 0)) { e.magias = e.magias || []; e.magiasPerdidas = falta; } }
      e.bloqueadas = (e.bloqueadas || []).filter(existe);
      if (e.ajudantes) e.ajudantes = e.ajudantes.filter(a => !/^servo/.test(a.tipo));   // jogos salvos com o servo antigo, que ficava com o grupo
      e.inv = (e.inv || []).filter(i => {
        const p = i.split(':'); if ((p[0] !== 'S' && p[0] !== 'W') || (existe(p[1]) && !CC.SO_ANTES.includes(p[1]))) return true;
        e.ouro = (e.ouro || 0) + CC.precoPergaminho(+p[2] || 1); return false;
      });
    }
  };
  const carregarB = CC.carregar;
  CC.carregar = function () { const r = carregarB.apply(this, arguments); if (r) CC.limparMagiasRemovidas(); return r; };
  CC.trocasPendentes = () => CC.ELENCO.filter(e => !e.morto && e.magiasPerdidas > 0 && CC.POOL_MAGIA[e.classe] && CC.POOL_MAGIA[e.classe]().some(m => !(e.magias || []).includes(m)));
  CC.reporMagia = function (id, m) {   // não confundir com CC.trocarMagia, a Prece Diária do Clérigo
    const e = elen(id); if (!e || !(e.magiasPerdidas > 0) || !CC.POOL_MAGIA[e.classe]().includes(m) || (e.magias || []).includes(m)) return false;
    e.magias = (e.magias || []).concat([m]); e.magiasPerdidas--; return true;
  };

  for (const id of ['destrancar', 'ouvido_distante', 'ilusao_menor', 'detectar_pensamentos', 'disfarce_ilusorio']) { const m = CC.MAGIAS[id]; delete m.ni; m.desc = m.desc.replace(CC.NAO_IMPL, ''); }

  /* ---------- magias que só se usam fora do combate ---------- */
  CC.SO_ANTES = ['destrancar', 'olho_enviado', 'ouvido_distante', 'acalmar_a_tempestade', 'chamar_os_animais', 'banir', 'invocar_o_espirito', 'detectar_pensamentos', 'disfarce_ilusorio', 'afastar_a_praga'];
  if (CC.ARC_PERG) for (let i = CC.ARC_PERG.length - 1; i >= 0; i--) if (CC.SO_ANTES.includes(CC.ARC_PERG[i]) || !existe(CC.ARC_PERG[i])) CC.ARC_PERG.splice(i, 1);
  const conjB = B.conjurar;
  B.conjurar = function (u, id, alvo) {
    if (CC.SO_ANTES.includes(id)) { this.msg(CC.MAGIAS[id].nome + ' não se usa durante o combate.', 'info'); return false; }
    if (id === 'erguer_o_servo') { const imp = this.impedeErguer(u, alvo); if (imp) { this.msg(imp, 'info'); return false; } }
    if (id === 'palavra_de_retorno') {   // conferido antes de gastar a ação
      if (this.defesa) { this.msg('O grupo não abandona a defesa do domínio.', 'info'); return false; }
      const longe = this.unidades.find(x => x !== u && x.pj && x.vivo && !x.fugiu && x.pos && !x.ilusao && !x.temporario && this.dist(u, x) > 1);
      if (longe) { this.msg('Palavra de Retorno leva quem está tocando o conjurador, e ' + longe.nome + ' não está adjacente a ele.', 'info'); return false; }
    }
    return conjB.apply(this, arguments);
  };
  CC.limparMagiasRemovidas();
  CC.quemConjura = m => grupo().filter(e => (e.magias || []).includes(m) && !CC.impedeConjurar(e.id, m));

  const CALMAVEL = ['chuva', 'vento', 'tempestade'];
  CC.climaCalmavel = c => CALMAVEL.includes(c);
  for (const k of ['climaDaBatalha', 'sortearClima']) {
    const f = CC[k]; CC[k] = function () { const c = f.apply(this, arguments); return E.calma > 0 && CC.climaCalmavel(c) ? 'bom' : c; };
  }
  const passarB = CC.passarDia;
  CC.passarDia = function () { passarB.apply(this, arguments); if (E.calma > 0) E.calma--; delete E.espirito; for (const e of CC.ELENCO) delete e.rostoUsado; };

  /* ---------- Espíritos ---------- */
  CC.LOCAIS.ruina += ' manes imp quasit lemure barbazu';
  CC.TERRENOS.deserto.bichos += ' djinni';
  CC.TERRENOS.vulcao.bichos += ' efreeti';
  const comDano = def => (def.ataques || []).some(a => /\d+d\d+/.test(a.dano || ''));
  CC.ehEspirito = u => /Espírito/.test(u.tipoTxt || '');
  CC.espiritosDe = nivel => root.DADOS_MONSTROS.filter(m => m.grupo === 'Espíritos' && m.dv <= nivel && comDano(m)).sort((a, b) => a.dv - b.dv);
  CC.sucessosDoEspirito = def => def.dv <= 4 ? 1 : def.dv <= 8 ? 2 : 3;

  /* ---------- animais ---------- */
  // A região é a que a ficha da criatura nomeia na linha de Encontro, somada à lista de bichos do terreno.
  const REGIAO = { planicie: /Planícies/, floresta: /Florestas/, montanha: /Montanhas/, pantano: /Pântanos/, litoral: /Litoral/, deserto: /Árido/, estepe: /Planícies/, neve: /Tundra|Ártico/, vulcao: /Árido/ };
  CC.animaisDe = function (terreno) {
    const T = CC.TERRENOS[terreno]; if (!T) return [];
    const ids = T.bichos.split(' ');
    return root.DADOS_MONSTROS.filter(m => m.grupo === 'Animais' && m.dv <= 4 && !CC.soNaAgua(m.id) && (ids.includes(m.id) || REGIAO[terreno].test(m.encontro || '')) && comDano(m) && !/enxame|cardume/i.test(m.nome));
  };

  /* ---------- efeitos fora do combate ---------- */
  const C = CC.EF_CIDADE;
  C.destrancar = (e, a, s) => s >= 2 ? 'A fechadura se abre sozinha.' : 'A magia alcança apenas fechaduras de CD 10 ou menos, e esta resiste.';
  C.ouvido_distante = e => e.nome + ' escuta o que há adiante.';
  C.olho_enviado = e => 'O olho de ' + e.nome + ' segue à frente do grupo.';
  C.acalmar_a_tempestade = () => { E.calma = 1; return 'O tempo cede: até o próximo descanso longo não há chuva forte, vento forte nem tempestade.'; };
  C.chamar_os_animais = e => 'Os animais da região atendem ao chamado de ' + e.nome + '.';
  C.banir = (e, a, s) => 'O Espírito é mandado de volta ao lugar de onde veio' + (s >= 3 ? ' por mil anos e um dia.' : ' e não pode retornar por um ano e um dia.');
  C.invocar_o_espirito = (e, a, s, id) => {
    const def = CC.mon(id), n = CC.sucessosDoEspirito(def);
    if (s < n) return def.nome + ' comparece, mas não obedece (são necessários ' + n + ' sucessos) e parte.';
    E.espirito = { id, patrao: e.id };
    return def.nome + ' obedece a ' + e.nome + ' e luta na próxima batalha, até o próximo descanso longo.';
  };

  /* ---------- aliados temporários ---------- */
  function vestir(u, patrao) {
    Object.assign(u, { lado: 'a', pj: true, ajudante: true, temporario: true, patrao, classe: 'ajudante', nivel: 1, ficha: { tipo: 'convocado', pv: u.pvMax },
      attr: { for: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 }, inv: [], ouro: 0, xp: 0, equip: { arma: 'desarmado', arma2: null, arm: 'nenhuma', esc: 'nenhum' },
      magias: [], bloqueadas: new Set(), usos: {}, usosMax: {}, per: { treinadas: [], espec: [] }, luz: null, peso: 0, faixaCarga: 0, dados: 0 });
    return u;
  }
  const livrePerto = (b, ref, u) => {
    let melhor = null, md = 1e9;
    for (const c of b.mapa.cel.values()) {
      const p = { q: c.q, r: c.r };
      if (!b.cels(u, p).every(x => { const t = b.tipoCel(x.q, x.r); return t && t !== 'pedra' && t !== 'mar' && !b.quemOcupa(x.q, x.r); })) continue;
      const o = ref.pos || ref, dq = o.q - p.q, dr = o.r - p.r, dist = (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2; if (dist < md) { md = dist; melhor = p; }
    }
    return melhor;
  };
  // perto: ponto em que a criatura surge; sem ele, ao lado do patrão. Com ele, a batalha já começou, e a mensagem é de quem chama.
  CC.porAliado = function (b, defId, patrao, idU, perto) {
    const def = CC.mon(defId), dono = b.unidades.find(x => x.elenco && x.elenco.id === patrao) || b.unidades.find(x => x.pj);
    if (!def || !dono) return null;
    const u = CC.criarMonstro(def, idU, { q: 0, r: 0 });
    const atqs = b.iaPlano(u).filter(a => a.dano && a.dano.n > 0);
    if (!atqs.length) return null;
    u.atqAj = Object.assign({ mon: true }, atqs[0]);
    if (atqs[1]) Object.assign(u.atqAj, { duas: true, seg: Object.assign({ mon: true }, atqs[1]) });
    u.atqBase = u.atqAj.bonus; u.magias = [];
    vestir(u, patrao); u.nome = def.nome + ' (aliado)'; u.pos = null;
    const p = livrePerto(b, perto || dono, u); if (!p) return null;
    u.pos = p; b.unidades.push(u); if (!perto) b.msg(def.nome + ' luta ao lado do grupo nesta batalha.', 'info');
    return u;
  };
  const moralB = B.moralAjudante;
  B.moralAjudante = function (u) { if (!u.temporario) return moralB.apply(this, arguments); };
  const guardarB = CC.guardarAjudantes;
  CC.guardarAjudantes = function (b) {
    if (b.unidades.some(x => x.id === 'al_espirito')) delete E.espirito;
    const todas = b.unidades; b.unidades = todas.filter(x => !x.temporario);
    try { return guardarB.call(this, b); } finally { b.unidades = todas; }
  };

  /* ---------- preparo da batalha ---------- */
  const prepB = CC.prepararBatalha;
  CC.prepararBatalha = function (bat, prep) {
    const base = prepB.apply(this, arguments);
    return Object.assign({}, base, { nova: () => {
      const b = base.nova();
      if (prep.banidos) for (const nome of prep.banidos) {
        const i = b.unidades.findIndex(u => !u.pj && u.nome === nome && CC.ehEspirito(u));
        if (i >= 0) { b.unidades.splice(i, 1); b.msg(nome + ' foi banido antes da batalha.', 'magia'); }
      }
      (prep.aliados || []).forEach((a, i) => CC.porAliado(b, a.def, a.patrao, 'al_animal' + i));
      if (E.espirito) CC.porAliado(b, E.espirito.id, E.espirito.patrao, 'al_espirito');
      b.olho = !!prep.olho; b.semDoenca = !!prep.praga;
      return b;
    } });
  };
  // O Olho Enviado vê a tocaia; o que é invisível continua invisível.
  const embB = B.emboscadas;
  B.emboscadas = function () {
    embB.apply(this, arguments);
    if (!this.olho) return;
    for (const u of this.unidades) if (!u.pj && u.cond.emboscada && !(u.hab && u.hab.invisivel)) { delete u.cond.emboscada; delete u.cond.oculto; this.ev({ tipo: 'oculto', id: u.id, v: false }); }
  };
  // O que a batalha guarda: contagem por criatura.
  CC.contarInimigos = function (b, filtro) {
    const n = {};
    for (const u of b.unidades) if (!u.pj && u.lado !== 'a' && (!filtro || filtro(u))) { const def = CC.mon(u.monstroId), k = def ? def.nome : u.nome; n[k] = (n[k] || 0) + 1; }
    return Object.entries(n).map(([k, v]) => v + ' × ' + k).join(', ') || 'nada';
  };

  /* ---------- Ilusão Menor: uma imagem parada que o inimigo conta como mais um personagem ---------- */
  B.desfazerIlusao = function (x, quem) {
    if (!x || !x.ilusao || !x.vivo) return;
    x.vivo = false; x.pos = null;
    const dono = this.u(x.patrao); if (dono && dono.sust && dono.sust.tipo === 'ilusao_menor') { dono.sust.fim = null; this.encerrarSust(dono); }
    this.msg(quem ? quem.nome + ' atinge o vazio: era uma ilusão, e ela se desfaz.' : 'A ilusão se desfaz.', 'info');
    this.ev({ tipo: 'fuga', id: x.id });
  };
  CC.EFEITOS.ilusao_menor = function (u, alvo) {
    const classe = ['guerreiro', 'mago', 'clerigo', 'ladrao'].includes(this.escolha) ? this.escolha : 'guerreiro';
    const nome = { guerreiro: 'Guerreiro', mago: 'Mago', clerigo: 'Clérigo', ladrao: 'Ladrão' }[classe];
    const x = vestir({ id: 'ilusao_' + u.id, nome: nome + ' (ilusão)', tamanho: 'Médio', cond: {}, vivo: true, inconsciente: false, pvMax: u.pvMax, pv: u.pvMax, caBase: u.caBase,
      res: { fort: 40, ref: 40, von: 40 }, deslM: 0, visaoEscuro: 0, cor: u.cor, tipoTxt: 'Ilusão', hab: {}, imunidades: 'Nenhuma.' }, u.id);
    x.ilusao = true; x.imagem = classe; x.atqAj = { nome: 'Arma', n: 1, bonus: 0, dano: { n: 1, f: 6, b: 0, tipo: 'Cortante' }, modo: 'corpo', alcHex: 1, mon: true };
    const p = livrePerto(this, alvo.q !== undefined ? alvo : alvo.pos, x); if (!p) return;
    this.unidades = this.unidades.filter(y => y.id !== x.id);
    x.pos = p; x.mov = 0; x.acao = false; x.reacao = false; this.unidades.push(x);
    this.sustentarF(u, 'ilusao_menor', function () { this.desfazerIlusao(x); });
    this.fx('aura', x, null, '#b9a6ff'); this.msg('  Surge a imagem de um ' + nome + '. Ela fica parada até um inimigo tentar atingi-la.', 'magia');
    this.ev({ tipo: 'estado', id: x.id });
  };
  const inimigosB = B.inimigos;
  B.inimigos = function (u) {
    const l = inimigosB.call(this, u);
    return u.lado !== 'a' && u.hab && u.hab.cegas ? l.filter(x => !x.ilusao) : l;   // quem percebe o mundo sem a visão não é enganado
  };
  const ameacaB = B.iaAmeaca;
  B.iaAmeaca = function (h) { return h.ilusao ? (h.imagem === 'mago' || h.imagem === 'clerigo' ? 4 : h.imagem === 'ladrao' ? 2.5 : 2) : ameacaB.call(this, h); };
  const atqB = B.atacarg;
  B.atacarg = function* (u, alvo, atq, o) {
    if (!alvo || !alvo.ilusao || u.lado === 'a') return yield* atqB.call(this, u, alvo, atq, o);
    if (!u.acao || this.podeAtacar(u, alvo, atq, o || {})) return false;
    u.acao = false; this.desfazerIlusao(alvo, u); return true;
  };
  const danoB = B.dano;
  B.dano = function (alvo) { if (alvo && alvo.ilusao) { this.desfazerIlusao(alvo); return false; } return danoB.apply(this, arguments); };
  const salvarB = B.salvar;
  B.salvar = function (u) { if (u && u.ilusao) { this.desfazerIlusao(u); return { ok: true, r: 0, v: 0 }; } return salvarB.apply(this, arguments); };
  const turnoB = B.turnoInimigoG;
  B.turnoInimigoG = function* (u) {
    yield* turnoB.call(this, u);
    for (const x of this.unidades) if (x.ilusao && x.vivo && Object.keys(x.cond).length) this.desfazerIlusao(x, u);
  };
  const faseB = B.comecarFase;
  B.comecarFase = function () {
    const r = faseB.apply(this, arguments);
    for (const x of this.unidades) if (x.ilusao && x.vivo) { x.acao = false; x.mov = 0; x.reacao = false; }
    return r;
  };
})(typeof window !== 'undefined' ? window : globalThis);
