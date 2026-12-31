/* Magias do Livro do Jogador (capítulo Magia): registro, efeitos de combate, conjuração dos inimigos e magias de uso fora do combate.
   O texto de cada magia vem de dados_magias.js, extraído do livro. */
(function (root) {
  const CC = root.CC, B = CC.Batalha.prototype, d = CC.d, EF = CC.EFEITOS;
  const hd = (a, b) => { const dq = a.q - b.q, dr = a.r - b.r; return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2; };
  const K = (q, r) => q + ',' + r;
  const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  const rol = (n, f) => CC.rolarTxt(n, f);
  const por = (s, a, b, c) => s <= 1 ? a : s === 2 ? b : c;
  const morto = x => /Morto-vivo/.test(x.tipoTxt || '');
  const semMente = x => /Constructo|Planta|Limo|Gosma|Fungo/.test(x.tipoTxt || '') || /esqueleto|zumbi/i.test(x.nome || '');
  const imuneMente = x => semMente(x) || morto(x);

  /* ---------- registro ---------- */
  // [alcance em hexágonos, alvo, extras]
  const I = 'inimigo', A = 'aliado', P = 'ponto';
  const SPEC = {
    andar_nas_paredes: [0, A], apagar: [6, I, { ni: 1 }], atravessar_rochas: [0, A], aumentar_reduzir: [1, A, { toque: 1, opcoes: [['aumentar', 'Aumentar'], ['reduzir', 'Reduzir']] }],
    barreira: [10, P], campo_antimagia: [0, A], carne_em_pedra: [10, I], confundir: [10, I], consertar: [1, A], contramagia: [20, I, { reacao: 'magia' }], corda_animada: [10, I],
    destrancar: [1, P], detectar_pensamentos: [6, I, { ni: 1 }], disfarce_ilusorio: [1, A, { ni: 1 }], enfeiticar: [6, I], escuridao: [10, P], fascinar: [10, I], grilhoes_etereos: [10, I],
    ilusao_menor: [10, P, { opcoes: [['guerreiro', 'Guerreiro'], ['mago', 'Mago'], ['clerigo', 'Clérigo'], ['ladrao', 'Ladrão']] }], imobilizar: [10, I], levitar: [1, A, { toque: 1, qualquer: 1 }], linguas: [0, A, { ni: 1 }], luz: [1, A], mao_ardente: [6, P], mao_invisivel: [10, I], marionete: [10, I], nevoa: [10, P],
    nome_verdadeiro: [10, I], ouvido_distante: [20, P], palavra_dolorosa: [10, I], passo_nebuloso: [10, P, { reacao: 'antes', livre: 1 }], passo_rapido: [1, A], pavor: [10, I], pele_de_pedra: [1, A], piso_escorregadio: [10, P],
    polimorfia: [10, I], queda_suave: [10, A, { reacao: 'queda' }], raio_fulminante: [20, P], refletir: [20, I, { reacao: 'magia' }], resguardo_contra_energia: [1, A, { opcoes: [['Fogo', 'Fogo'], ['Frio', 'Frio'], ['Elétrico', 'Elétrico'], ['Ácido', 'Ácido']] }],
    respirar_na_agua: [6, A], sentir_vida: [0, A], silencio: [10, P], sopro_putrido: [4, P], sugestao: [6, I], sussurro: [20, A, { ni: 1 }], teia: [10, P], teleporte: [30, P], toque_vampirico: [1, I], trancar: [1, P, { ni: 1 }],
    ver_o_oculto: [0, A], vestes_de_chamas: [0, A], visao_no_escuro: [1, A],
    afastar_mortos_vivos: [0, A], andar_sobre_as_aguas: [1, A], aquietar_os_mortos: [10, I], chama_perpetua: [1, A], consagrar_a_lamina: [1, A], curar_cegueira_e_surdez: [1, A], discernir: [0, A],
    escudo_dos_justos: [1, A, { opcoes: [['Contusão', 'Contusão'], ['Cortante', 'Cortante'], ['Perfurante', 'Perfurante'], ['Fogo', 'Fogo'], ['Frio', 'Frio'], ['Ácido', 'Ácido'], ['Veneno', 'Veneno'], ['Necrótico', 'Necrótico']] }],
    folego_de_boi: [6, A], guarda: [6, A, { reacao: 'guarda' }], libertar_a_mente: [1, A], luz_sagrada: [0, A], palavra_de_retorno: [0, A], tempera: [1, A], erguer_o_servo: [1, 'corpo']
  };
  const RES = { Fortitude: 'fort', Reflexos: 'ref', Vontade: 'von' };
  // Magias de ação que também servem fora do combate
  CC.MAGIAS_FORA = ['imposicao_maos', 'oracao_cura', 'neutralizar_veneno', 'curar_cegueira_e_surdez', 'consertar', 'espelho_falso'].filter(x => x !== 'espelho_falso');
  const RUIM_FORA = {};   // ingredientes com custo extra em prata
  CC.textoMagia = function (id) {
    const x = CC.DADOS_MAGIA[id]; if (!x) return (CC.MAGIAS[id] || {}).desc || '';
    const l = Object.keys(x.linhas).map(k => (k === '3' ? '3+' : k) + ': ' + x.linhas[k]);
    return x.cab + (x.min > 1 ? ' · mínimo ' + x.min + ' sucessos' : '') + '\n' + (x.ing ? 'Ingredientes: ' + x.ing + '\n' : '') + x.texto + (l.length ? '\n' + l.join('\n') : '');
  };
  CC.DADOS_MAGIA = {};
  CC.NAO_IMPL = ' (efeito não implementado)';
  // Magias retiradas do jogo por decisão de projeto (ver DIFERENCAS_JOGO_X_LIVROS.txt).
  CC.MAGIAS_REMOVIDAS = ['roubar_o_sopro', 'linguas', 'apagar', 'falar_com_as_bestas', 'purificar', 'falar_com_os_mortos', 'memoria_do_objeto', 'amarrar_o_nome', 'exorcismo', 'espelho_d_agua', 'lancar_os_ossos', 'consagrar_o_espaco', 'mascara_mortuaria', 'trancar', 'escrita_oculta', 'sussurro', 'praga_do_corpo', 'maldicao_do_azar', 'olho_do_perseguidor', 'marca_do_traidor', 'pacto', 'circulo_de_sal'];
  root.DADOS_MAGIAS = root.DADOS_MAGIAS.filter(x => !CC.MAGIAS_REMOVIDAS.includes(x.id));
  CC.MAGIAS_REMOVIDAS.forEach(id => { delete CC.MAGIAS[id]; });
  for (const x of root.DADOS_MAGIAS) {
    CC.DADOS_MAGIA[x.id] = x;
    const longa = !/^(Ação|Reação)$/.test(x.tempo), ja = CC.MAGIAS[x.id];
    const m = ja || (CC.MAGIAS[x.id] = { nome: x.nome, tipo: x.tipo });
    m.longa = longa; m.min = x.min; m.ing = x.ing; m.tempo = x.tempo;
    const res = /(Fortitude|Reflexos|Vontade) \((anula|metade)\)/.exec(x.cab); if (res && !m.res) m.res = [RES[res[1]], res[2]];
    if (!ja) {
      const s = SPEC[x.id];
      if (s) { m.alc = s[0]; m.alvo = s[1]; Object.assign(m, s[2] || {}); }
      else { m.alc = 0; m.alvo = A; }
      m.desc = x.texto + Object.keys(x.linhas).map(k => ' [' + (k === '3' ? '3+' : k) + '] ' + x.linhas[k]).join('');
      if (m.ni) m.desc += CC.NAO_IMPL;
    }
    const mo = /(\d+) mo/.exec(x.ing || '');
    m.custoIng = x.ing ? 3 + (mo ? +mo[1] : 0) : 0;
    const g = /\((\d+(?:,\d+)?) ?(k?g)\)/.exec(x.ing || '');
    m.kgIng = g ? parseFloat(g[1].replace(',', '.')) / (g[2] === 'g' ? 1000 : 1) : (x.ing ? 0.3 : 0);
  }
  CC.MAGIAS.passo_nebuloso.reacao = 'antes';
  CC.MAGIAS.passo_nebuloso.imediato = CC.MAGIAS.barreira.imediato = true;   // o hexágono é escolhido depois da rolagem, que define o alcance ou o tamanho
  const TIPOS_DANO = ['Contusão', 'Cortante', 'Perfurante', 'Fogo', 'Frio', 'Elétrico', 'Ácido', 'Veneno', 'Necrótico', 'Radiante', 'Psíquico', 'Trovejante', 'Energético'].map(t => [t, t]);
  CC.MAGIAS.resguardo_contra_energia.opcoes = CC.MAGIAS.escudo_dos_justos.opcoes = TIPOS_DANO;
  CC.MAGIAS.curar_cegueira_e_surdez.opcoes = [['cego', 'Cegueira', 'Com 3 sucessos a magia encerra as duas.'], ['surdo', 'Surdez', 'Com 3 sucessos a magia encerra as duas.']];
  if (CC.ARC_PERG) for (const x of root.DADOS_MAGIAS) if (x.tipo === 'arcana' && !CC.MAGIAS[x.id].longa && !CC.ARC_PERG.includes(x.id)) CC.ARC_PERG.push(x.id);

  /* ---------- efeitos com duração: sustentadas, zonas e condições por rodadas ---------- */
  const encB = B.encerrarSust;
  B.encerrarSust = function (u, motivo) {
    const s = u.sust; if (s && s.fim) { const f = s.fim; s.fim = null; f.call(this); }
    encB.call(this, u, motivo);
  };
  B.sustentarF = function (u, id, fim, rod) { this.encerrarSust(u); u.sust = { tipo: id, alvos: [], fim }; if (rod) u.sust.rod = rod; };
  const RODADAS = ['fascinado', 'confuso', 'ignoraTerreno', 'sobreAguas', 'escalando', 'pelePedra', 'resisteTipo', 'passoRapido', 'polimorfo', 'enfeiticadoT', 'sugestao', 'marionete', 'vestes', 'chama', 'consagrada', 'envenenadoT', 'menteLivre', 'surdo'];
  B.durar = function (x, cond, rod, extra) { x.cond[cond] = Object.assign({ rodadas: rod }, extra || {}); this.ev({ tipo: 'estado', id: x.id }); };

  B.zonas = null;
  B.zonasEm = function (pos, tipo) { return (this.zonas || []).filter(z => { if (z.tipo !== tipo) return false; const o = z.dono && z.segue ? this.u(z.dono).pos : z.centro; return hd(o, pos) <= z.raio && this.linhaLivre(o, pos); }); };
  B.naZona = function (u, tipo) { if (!this.zonas || !u.pos) return null; for (const c of this.cels(u)) { const z = this.zonasEm(c, tipo)[0]; if (z) return z; } return null; };
  B.criarZona = function (z) {
    (this.zonas = this.zonas || []).push(z);
    if (z.terreno) { z.salvas = []; for (const c of this.mapa.cel.values()) if (hd(c, z.centro) <= z.raio && this.linhaLivre(z.centro, c) && c.t !== 'pedra' && c.t !== z.terreno) { z.salvas.push([c, c.t]); c.t = z.terreno; } }
    this.ev({ tipo: 'zona' });
    return z;
  };
  B.removerZona = function (z) {
    if (!this.zonas || !this.zonas.includes(z)) return;
    this.zonas = this.zonas.filter(x => x !== z);
    for (const [c, t] of z.salvas || []) c.t = t;
    this.ev({ tipo: 'zona' });
  };
  const enxergaNaZona = (b, obs, z) => z.ver && z.ver.includes(obs.id);
  const veB = B.ve;
  B.ve = function (obs, alvo) {
    if (this.zonas && obs.pos && alvo.pos) {
      for (const [t, curto] of [['escuridao', 0], ['nevoa', 1]]) {
        const z = this.naZona(alvo, t) || this.naZona(obs, t);
        if (z && !enxergaNaZona(this, obs, z) && this.dist(obs, alvo) > curto) return false;
      }
    }
    return veB.call(this, obs, alvo);
  };
  const veAlvoB = B.veAlvo;
  B.veAlvo = function (u, alvo) { if (this.zonas && this.zonas.some(z => z.tipo === 'escuridao' || z.tipo === 'nevoa') && !this.ve(u, alvo)) return false; return veAlvoB.call(this, u, alvo); };
  const vantB = B.vantagens;
  B.vantagens = function (u, alvo, atq, extra) {
    const r = vantB.call(this, u, alvo, atq, extra);
    if (this.zonas) {
      if ((this.naZona(u, 'escuridao') || this.naZona(alvo, 'escuridao')) && !this.ve(u, alvo)) r.dis.push('escuridão mágica');
      if ((this.naZona(u, 'escuridao') || this.naZona(alvo, 'escuridao')) && !this.ve(alvo, u)) r.adv.push('o alvo não enxerga o atacante');
      if (this.naZona(u, 'nevoa') && !enxergaNaZona(this, u, this.naZona(u, 'nevoa'))) r.dis.push('Ofuscado (névoa)');
    }
    return r;
  };
  const deslB = B.deslHex;
  B.deslHex = function (u) {
    let h = deslB.call(this, u); const c = u.cond || {};
    if (c.levita) h = c.levita.voa && !(c.preso || c.petrificado) ? 6 : 0;
    if (c.polimorfo) h = Math.min(h, 2);
    if (c.passoRapido) h *= 2;
    return h;
  };
  const atqB = B.ataquesDe;
  B.ataquesDe = function (u) {
    if (u.cond.polimorfo) return [];
    let a = atqB.call(this, u);
    if (u.cond.consagrada) a = a.map(x => Object.assign({}, x, { magica: true }));
    if (u.cond.aumentado && u.pj) a = a.map(x => x.modo === 'corpo' ? Object.assign({}, x, { alcHex: Math.max(x.alcHex, 2) }) : x);
    return a;
  };
  const podeConjB = B.podeConjurar0;
  // Só acontece com uma armadura amaldiçoada: a classe arcana não conjura dentro de uma armadura que não sabe usar.
  CC.armaduraImpede = u => { const c = CC.CLASSES[u.classe], a = u.pj && u.equip && CC.ARMADURAS[u.equip.arm]; return !!a && !!c && c.conj === 'arcana' && !c.arm.includes(a.base || u.equip.arm); };
  B.podeConjurar0 = function (u) {
    if (CC.armaduraImpede(u)) return false;
    if (u.cond.polimorfo || u.cond.fascinado || u.cond.atordoado || this.naZona(u, 'silencio') && !enxergaFala(this, u)) return false;
    if (u.sust && u.sust.tipo === 'campo_antimagia') return false;
    if (u.pj && u.classe === 'clerigo' && u.elenco && u.elenco.sagrado && !u.forma && !u.cond.assustado && !u.cond.apavorado) return true;
    return podeConjB.call(this, u);
  };
  const enxergaFala = (b, u) => { const z = b.naZona(u, 'silencio'); return z && z.fala && z.fala.includes(u.id); };
  const podeLerB = B.podeLer0;
  B.podeLer0 = function (u) { if (u.cond.polimorfo || this.naZona(u, 'silencio')) return false; return podeLerB.call(this, u); };

  /* ---------- dano: barreiras, resistências mágicas e Vida Extra ---------- */
  const fontesB = B.fontesDano;
  B.fontesDano = function (alvo, tipo) {
    const f = fontesB.call(this, alvo, tipo), c = alvo.cond;
    if (c.pelePedra && /Contusão|Cortante|Perfurante/.test(tipo)) f.res.push('Pele de Pedra');
    if (c.resisteTipo && c.resisteTipo.tipo === tipo) f.res.push('Escudo dos Justos');
    if (c.tempera && /Fogo|Frio/.test(tipo)) f.res.push('Têmpera');
    return f;
  };
  const danoB = B.dano;
  B.dano = function (alvo, n, tipo, fonte) {
    const c = alvo.cond;
    if (alvo.vivo && n > 0) {
      const rg = alvo.resguardo;
      if (rg && rg.tipo === tipo) { const g = Math.min(rg.pv, n); rg.pv -= g; n -= g; this.msg('  O Resguardo de ' + alvo.nome + ' absorve ' + g + '.', 'info'); if (rg.pv <= 0) alvo.resguardo = null; if (n <= 0) return false; }
    }
    if (c.fascinado) { delete c.fascinado; this.msg('  ' + alvo.nome + ' deixa de estar Fascinado.', 'info'); }
    if (tipo === 'Fogo' && (this.zonas || []).some(z => z.tipo === 'teia')) {   // o fogo queima a teia inteira e deixa Em Chamas quem estava preso nela
      const z = this.naZona(alvo, 'teia');
      if (z) {
        this.removerZona(z); this.msg('  A teia inteira queima.', 'erro');
        for (const x of this.unidades) if (this.naMesa(x) && x.cond.preso && x.cond.preso.teiaMagica && this.cels(x).some(k => hd(k, z.centro) <= z.raio)) { delete x.cond.preso; if (!x.cond.encharcado) { x.cond.emChamas = true; this.msg('  ' + x.nome + ' fica Em Chamas.', 'erro'); } this.ev({ tipo: 'estado', id: x.id }); }
      }
    }
    return danoB.call(this, alvo, n, tipo, fonte);
  };
  const danoBaseB = B.danoBase;
  B.danoBase = function (alvo, n, tipo, fonte) {
    const r = danoBaseB.call(this, alvo, n, tipo, fonte);
    if (alvo.ovelha) this.conferirOvelhas();
    return r;
  };
  const efeitosB = B.efeitosDoAcerto;
  B.efeitosDoAcerto = function (u, alvo, atq, r) {
    if (efeitosB) efeitosB.call(this, u, alvo, atq, r);
    if (u.cond.chama && alvo.vivo && (u.ajudante || (atq.arma && atq.arma.id !== 'desarmado')) && atq.nome !== 'Arma Espiritual') { const n = d(u.cond.chama.f) * (r.crit ? 2 : 1); this.msg('  A Chama Perpétua queima ' + alvo.nome + ': ' + n + '.', 'acerto'); this.dano(alvo, n, 'Fogo', u); }
    if (alvo.cond.vestes && u.vivo && r.acertou && this.dist(u, alvo) <= 1) {
      if (!u.cond.encharcado) u.cond.emChamas = true; this.msg('  As Vestes de Chamas incendeiam ' + u.nome + '.', 'erro');
      if (alvo.cond.vestes.dano) this.dano(u, d(6), 'Fogo', alvo);
    }
  };

  /* ---------- geometria ---------- */
  const px = p => ({ x: Math.sqrt(3) * (p.q + p.r / 2), y: 1.5 * p.r });
  const noConeL = (o, mira, pt, comp) => {
    const O = px(o), a = px(mira), c = px(pt), ax = a.x - O.x, ay = a.y - O.y, cx = c.x - O.x, cy = c.y - O.y, la = Math.hypot(ax, ay), lc = Math.hypot(cx, cy);
    if (!la || !lc) return false;
    return hd(o, pt) <= comp && (ax * cx + ay * cy) / (la * lc) >= Math.cos(Math.PI / 6) - 1e-9;
  };
  // Magias em cone do jogador: o alcance do cone em hexágonos (a Mão Ardente cresce com os sucessos).
  CC.CONES = { mao_ardente: s => por(s, 6, 8, 10), sopro_putrido: () => 4 };
  CC.noCone = noConeL;
  B.celulasLinha = function (o, mira, comp) {
    const n = hd(o, mira); if (!n) return [];
    const out = [], a = { x: o.q, z: o.r, y: -o.q - o.r }, b = { x: mira.q, z: mira.r, y: -mira.q - mira.r };
    for (let i = 1; i <= comp; i++) {
      const t = i / n, x = a.x + (b.x - a.x) * t + 1e-6, y = a.y + (b.y - a.y) * t + 2e-6, z = a.z + (b.z - a.z) * t - 3e-6;
      let rx = Math.round(x), ry = Math.round(y), rz = Math.round(z);
      const dx = Math.abs(rx - x), dy = Math.abs(ry - y), dz = Math.abs(rz - z);
      if (dx > dy && dx > dz) rx = -ry - rz; else if (dy > dz) ry = -rx - rz; else rz = -rx - ry;
      if (!this.mapa.cel.has(K(rx, rz)) || this.tipoCel(rx, rz) === 'pedra') break;
      out.push({ q: rx, r: rz });
    }
    return out;
  };
  const naArea = (b, cels) => b.unidades.filter(x => b.naMesa(x) && b.cels(x).some(c => cels.some(k => k.q === c.q && k.r === c.r)));
  const raioDe = (b, ponto, raio) => b.unidades.filter(x => b.naMesa(x) && b.naExplosao(x, ponto, raio));
  const livreUnid = (b, u, pos) => b.cels(u, pos).every(c => { const t = b.tipoCel(c.q, c.r); return t && t !== 'pedra' && !b.quemOcupa(c.q, c.r, u); });
  const alvosExtra = (b, u, alvo, n, raio, alc) => [alvo].concat(b.unidades.filter(x => x !== alvo && x.lado === alvo.lado && b.ativo(x) && b.dist(alvo, x) <= raio && b.dist(u, x) <= alc && b.veAlvo(u, x)).sort((p, q) => b.dist(alvo, p) - b.dist(alvo, q))).slice(0, n);
  // teste de resistência de um alvo; devolve true se o efeito pega
  B.pega = function (x, res, mod, nome) {
    this.ctxMente = nome === 'mente'; let t;   // Libertar a Mente soma 20 contra medo, encanto, fascínio e confusão (em B.salvar)
    try { t = this.salvar(x, res, mod || 0, /Pavor/.test(nome || '')); } finally { this.ctxMente = false; }
    this.msg('  ' + x.nome + (t.ok ? ' resiste (' + t.r + '≤' + t.v + ').' : ' não resiste (' + t.r + '>' + t.v + ').'), t.ok ? 'info' : 'acerto');
    return !t.ok;
  };
  const semEfeito = (b, x, pq) => b.msg('  ' + x.nome + ' não é afetado' + (pq ? ' (' + pq + ')' : '') + '.', 'info');

  /* ---------- escolhas do jogador ----------
     Quando a magia de um herói pede uma decisão (alvos, hexágonos, destino, variante), ela entra em this.escolhas e a interface
     responde. Sem interface (inimigos e simulações), vale a resposta padrão. */
  B.pedir = function (req) {
    if (!(this.escolheAlvos && req.u.pj)) { req.fn(req.padrao()); return; }
    const fl = [this.emMagia, this.magiaUnica, this.emArea], fn = req.fn;
    req.fn = r => { const a = [this.emMagia, this.magiaUnica, this.emArea]; [this.emMagia, this.magiaUnica, this.emArea] = fl; try { fn(r); } finally { [this.emMagia, this.magiaUnica, this.emArea] = a; } };
    (this.escolhas = this.escolhas || []).push(req);
  };
  B.resolverEscolha = function (resp) {
    const r = this.escolhas && this.escolhas.shift(); if (!r) return false;
    r.fn(resp === undefined || resp === null || typeof resp === 'number' ? r.padrao() : resp); this.checarFim(); return true;
  };
  // até o.n alvos, incluindo o que foi clicado; só pergunta quando há mais candidatos que vagas (ou quando deixar alguém de fora é uma opção)
  B.escolherAlvos = function (u, o, fn) {
    const resto = o.cands.filter(x => x !== o.primeiro), k = o.n - 1, pronto = ex => fn([o.primeiro].concat(ex));
    if (k <= 0 || !resto.length || (!o.opcional && resto.length <= k)) return pronto(resto.slice(0, Math.max(0, k)));
    this.pedir({ tipo: 'alvos', u, titulo: o.titulo, fixos: [o.primeiro.id], ids: resto.map(x => x.id), max: k, padrao: () => resto.slice(0, k).map(x => x.id), fn: ids => pronto(ids.slice(0, k).map(id => this.u(id))) });
  };
  B.escolherUm = function (u, o, fn) {
    if (!o.cands.length) return fn(null);
    if (o.cands.length === 1 && !o.nenhum) return fn(o.cands[0]);
    this.pedir({ tipo: 'um', u, titulo: o.titulo, ids: o.cands.map(x => x.id), nenhum: !!o.nenhum, padrao: () => o.nenhum ? '' : o.cands[0].id, fn: id => fn(id ? this.u(id) : null) });
  };
  const nomeM = id => CC.MAGIAS[id].nome;
  const varios = (b, u, id, x, cands, n, fn, o) => b.escolherAlvos(u, Object.assign({ titulo: nomeM(id) + ': escolha até ' + n + ' alvo(s)', primeiro: x, cands, n }, o || {}), l => l.forEach(fn));

  /* ---------- magias arcanas ---------- */
  EF.andar_nas_paredes = function (u, a, s) { this.durar(u, 'escalando', s === 1 ? 10 : 999); this.msg('  ' + u.nome + ' passa a escalar rochas sem teste.', 'cura'); };
  EF.atravessar_rochas = function (u) { this.durar(u, 'escalando', 1, { expulsa: true }); u.mov = this.deslHex(u); this.msg('  ' + u.nome + ' atravessa pedra e terra por 1 rodada.', 'cura'); };
  EF.aumentar_reduzir = function (u, x, s) {
    const TAMS = ['Minúsculo', 'Pequeno', 'Médio', 'Grande', 'Enorme', 'Colossal'], dir = this.escolha === 'reduzir' ? -1 : 1;
    if (x.lado !== u.lado && !this.pega(x, 'fort')) return;
    this.desfazerTamanho(x);
    const de = x.tamanho || 'Médio', i = TAMS.indexOf(de) + dir; if (i < 0 || i > 5) return semEfeito(this, x, 'não há categoria além');
    const antes = { tam: de, deslM: x.deslM }; x.tamanho = TAMS[i];
    if (this.cels(x).some(c => { const t = this.tipoCel(c.q, c.r); return !t || t === 'pedra' || this.quemOcupa(c.q, c.r, x); })) { x.tamanho = de; this.msg('  Não há espaço livre para o novo tamanho: a magia não tem efeito.', 'info'); return; }
    if (i === 1) x.deslM = 7.5; else if (i === 2) x.deslM = 9;
    x.cond.aumentado = dir > 0 ? { antes, rodadas: s === 1 ? 10 : 999 } : undefined; if (dir < 0) { delete x.cond.aumentado; x.cond.reduzido = { antes, rodadas: s === 1 ? 10 : 999 }; }
    this.msg('  ' + x.nome + ' passa a ser ' + x.tamanho + '.', 'cura'); this.ev({ tipo: 'estado', id: x.id });
  };
  B.desfazerTamanho = function (x) {
    const c = x.cond.aumentado || x.cond.reduzido; if (!c) return;
    x.tamanho = c.antes.tam; x.deslM = c.antes.deslM; delete x.cond.aumentado; delete x.cond.reduzido; this.ev({ tipo: 'estado', id: x.id });
  };
  B.celulaBarreira = function (u, c) {
    const cel = this.mapa.cel.get(K(c.q, c.r));
    return !!cel && cel.t !== 'pedra' && !this.quemOcupa(c.q, c.r) && hd(u.pos, c) <= CC.MAGIAS.barreira.alc && this.linhaLivre(u.pos, c, this.nivel(u), 0);
  };
  // parede padrão (sem interface): perpendicular à linha entre o conjurador e o ponto
  B.paredePadrao = function (u, p, larg) {
    const o = px(u.pos), c = px(p), ang = Math.atan2(c.y - o.y, c.x - o.x) + Math.PI / 2;
    let best = 0, bv = -9; DIRS.forEach(([dq, dr], i) => { const v = px({ q: dq, r: dr }), k = Math.cos(Math.atan2(v.y, v.x) - ang); if (k > bv) { bv = k; best = i; } });
    const cels = [], [dq, dr] = DIRS[best], ini = -Math.floor((larg - 1) / 2);
    for (let i = ini; i < ini + larg; i++) cels.push({ q: p.q + dq * i, r: p.r + dr * i });
    return cels;
  };
  EF.barreira = function (u, p, s) {
    const larg = por(s, 3, 6, 12), ponto = p && p.q !== undefined ? p : { q: u.pos.q + 2, r: u.pos.r };
    this.pedir({ tipo: 'hexes', u, titulo: 'Barreira: marque até ' + larg + ' hexágonos contíguos (' + (larg * 1.5) + ' m)', max: larg,
      pode: (c, sel) => this.celulaBarreira(u, c) && (!sel.length || sel.some(k => hd(k, c) === 1)), padrao: () => this.paredePadrao(u, ponto, larg),
      fn: lista => {
        const cels = lista.map(c => this.mapa.cel.get(K(c.q, c.r))).filter(c => c && c.t !== 'pedra' && !this.quemOcupa(c.q, c.r)).slice(0, larg);
        const salvas = cels.map(c2 => [c2, c2.t]); for (const c2 of cels) { c2.t = 'pedra'; c2.barreira = true; }
        this.sustentarF(u, 'barreira', function () { for (const [c2, t] of salvas) { c2.t = t; delete c2.barreira; } this.ev({ tipo: 'zona' }); });
        this.ev({ tipo: 'zona' }); this.msg('  Uma parede opaca de ar solidificado se ergue (' + cels.length + ' hexágonos).', 'cura');
      } });
  };
  const zonaSust = (b, u, id, z, rod) => { b.criarZona(z); b.sustentarF(u, id, function () { this.removerZona(z); }, rod); return z; };
  EF.campo_antimagia = function (u) { zonaSust(this, u, 'campo_antimagia', { tipo: 'campo', centro: u.pos, raio: 2, dono: u.id, segue: true }); this.msg('  Um campo de 3 m de raio suprime a magia ao redor de ' + u.nome + '.', 'cura'); };
  EF.carne_em_pedra = function (u, x, s) {
    if (/Constructo/.test(x.tipoTxt || '')) return semEfeito(this, x);
    if (!this.pega(x, 'fort')) return;
    if (s === 1) { x.cond.lento = { rodadas: 3 }; this.msg('  ' + x.nome + ' fica Lento por 3 rodadas.', 'acerto'); }
    else { x.cond.petrificado = s === 2 ? { rodadas: 6 } : true; x.acao = false; x.mov = 0; delete x.cond.oculto; this.msg('  ' + x.nome + ' vira pedra' + (s === 2 ? ' por 1 minuto.' : ' até receber Restauração.'), 'morte'); }
    this.ev({ tipo: 'estado', id: x.id });
  };
  EF.confundir = function (u, x, s) {
    const al = s === 1 ? [x] : this.unidades.filter(y => this.ativo(y) && this.dist(x, y) <= (s === 2 ? 2 : 4));
    for (const y of al) { if (imuneMente(y)) { semEfeito(this, y, 'sem mente'); continue; } if (this.pega(y, 'von', 0, 'mente')) this.durar(y, 'confuso', 3); }
  };
  EF.consertar = function (u, x) {
    const e = x.elenco; if (e && e.corrosao && Object.keys(e.corrosao).length) { e.corrosao = {}; CC.recalcular(x); this.msg('  O equipamento de ' + x.nome + ' volta a ficar inteiro.', 'cura'); }
    else this.msg('  ' + x.nome + ' não tem equipamento avariado.', 'info');
  };
  EF.corda_animada = function (u, x, s) {
    if (s < 3 && !(x.inconsciente || x.cond.preso)) { this.msg('  Com menos de 3 sucessos a corda só amarra quem está Inconsciente ou Preso.', 'info'); return; }
    if (s >= 3 && !this.pega(x, 'ref')) return;
    x.cond.preso = { cd: 16 }; this.sustentarF(u, 'corda_animada', function () { if (x.cond.preso && x.cond.preso.cd === 16) delete x.cond.preso; });
    this.msg('  A corda amarra ' + x.nome + ' (Preso, CD 16).', 'acerto'); this.ev({ tipo: 'estado', id: x.id });
  };
  EF.enfeiticar = function (u, x, s) {
    if (imuneMente(x)) return semEfeito(this, x, 'sem mente');
    if (this.semEncanto(x, u)) return;
    if (!this.pega(x, 'von', por(s, 0, -10, -20), 'mente')) return;
    x.cond.enfeiticado = { por: u.id }; this.sustentarF(u, 'enfeiticar', function () { if (x.cond.enfeiticado && x.cond.enfeiticado.por === u.id) delete x.cond.enfeiticado; });
    this.msg('  ' + x.nome + ' passa a tratar ' + u.nome + ' como amigo.', 'cura'); this.ev({ tipo: 'estado', id: x.id });
  };
  EF.escuridao = function (u, p, s) {
    const criar = ver => { zonaSust(this, u, 'escuridao', { tipo: 'escuridao', centro: p, raio: por(s, 2, 3, 4), ver }); this.msg('  Uma esfera de escuridão se instala.', 'cura'); };
    if (s < 3) return criar([]);
    this.escolherAlvos(u, { titulo: 'Escuridão: quais aliados enxergam através dela (até 3)', primeiro: u, cands: this.aliados(u).filter(x => x !== u && this.ativo(x) && this.dist(u, x) <= 6), n: 4 }, l => criar(l.map(x => x.id)));
  };
  EF.fascinar = function (u, x, s) {
    varios(this, u, 'fascinar', x, s >= 3 ? alvosExtra(this, u, x, 99, 3, 10) : [x], s >= 3 ? 4 : 1, y => {
      if (imuneMente(y)) { semEfeito(this, y, 'sem mente'); return; }
      if (this.pega(y, 'von', 0, 'mente')) { this.durar(y, 'fascinado', 3, { por: u.id }); y.acao = false; y.mov = 0; }
    });
  };
  EF.grilhoes_etereos = function (u, x, s) {
    varios(this, u, 'grilhoes_etereos', x, s >= 3 ? alvosExtra(this, u, x, 99, 99, 10) : [x], s >= 3 ? 3 : 1, y => { if (this.pega(y, 'fort')) { y.cond.preso = { res: 'fort', rodadas: 3, grilhao: true }; this.ev({ tipo: 'estado', id: y.id }); this.msg('  Grilhões prendem ' + y.nome + ' por 3 rodadas.', 'acerto'); } });
  };
  EF.imobilizar = function (u, x, s) {
    const mod = por(s, 0, -10, -20), n = Math.min(3, s);
    varios(this, u, 'imobilizar', x, n > 1 ? alvosExtra(this, u, x, 99, 3, 10) : [x], n, y => {
      if (/Constructo/.test(y.tipoTxt || '')) { semEfeito(this, y); return; }
      if (this.pega(y, 'von', mod)) { y.cond.paralisado = { rodadas: 3, resave: { res: 'von', mod } }; y.acao = false; y.mov = 0; this.msg('  ' + y.nome + ' fica Paralisado.', 'acerto'); this.ev({ tipo: 'estado', id: y.id }); }
    });
  };
  EF.levitar = function (u, x, s) {
    if (x.lado !== u.lado && !this.pega(x, 'ref')) return;
    const antes = !!x.alto; x.alto = true; x.cond.levita = { voa: s >= 3 };
    this.sustentarF(u, 'levitar', function () { delete x.cond.levita; x.alto = antes; this.ev({ tipo: 'estado', id: x.id }); });
    x.mov = Math.min(x.mov, this.deslHex(x)); this.msg('  ' + x.nome + ' se ergue no ar' + (s >= 3 ? ' e voa (9 m).' : '.'), 'cura'); this.ev({ tipo: 'estado', id: x.id });
  };
  CC.FONTES_LUZ.magia = { nome: 'Luz mágica', raio: 6 };
  const luzMagica = (b, u, x, id, raio, rod) => { const ant = x.luz; x.luz = { chave: 'magia', raio }; b.sustentarF(u, id, function () { if (x.luz && x.luz.chave === 'magia') x.luz = ant || null; b.ev({ tipo: 'estado', id: x.id }); }, rod); b.ev({ tipo: 'estado', id: x.id }); };
  EF.luz = function (u, x, s) { luzMagica(this, u, x, 'luz', s >= 3 ? 12 : 6); this.msg('  A luz ilumina ' + (s >= 3 ? 18 : 9) + ' m ao redor de ' + x.nome + '.', 'cura'); };
  EF.mao_ardente = function (u, p, s) {
    const comp = por(s, 6, 8, 10), dano = rol(por(s, 2, 4, 6), 6); this.msg('  Dano da magia: ' + dano + ' de fogo.', 'info');
    this.fx('onda', null, null, '#ff7a2a', { ponto: p, raio: 2 });
    for (const x of this.unidades.filter(x => x !== u && this.naMesa(x) && this.cels(x).some(c => noConeL(u.pos, p, c, comp) && this.linhaLivre(u.pos, c)))) { const f = CC.danoRes(this, u, x, dano, 'Fogo', ['ref', 'metade']); if (f && this.naMesa(x) && x.vivo) x.cond.emChamas = true; }
  };
  EF.mao_invisivel = function (u, x, s) {
    if (s < 3) { this.msg('  A mão invisível não tem força para manobras com menos de 3 sucessos.', 'info'); return; }
    const a = d(20) + u.atqBase + CC.mod(u.attr.int), b2 = d(20) + this.bonusManobra(x);
    if (a <= b2) { this.msg('  ' + x.nome + ' resiste ao empurrão (' + a + ' contra ' + b2 + ').', 'info'); return; }
    if (!this.destinoEmpurrao(u, x)) { this.msg('  Não há para onde empurrar ' + x.nome + '.', 'info'); return; }
    this.msg('  A mão invisível empurra ' + x.nome + ' (' + a + ' contra ' + b2 + ').', 'acerto'); this.empurrarPara(u, x, 2); this.verificarAgarrar();
  };
  EF.marionete = function (u, x, s) {
    if (/Constructo/.test(x.tipoTxt || '')) return semEfeito(this, x);
    if (!this.pega(x, 'von')) return;
    this.durar(x, 'marionete', s >= 3 ? 3 : 1, { resave: s >= 3, por: u.id }); this.msg('  ' + x.nome + ' passa a agir sob o comando de ' + u.nome + '.', 'cura');
  };
  EF.nevoa = function (u, p, s) { zonaSust(this, u, 'nevoa', { tipo: 'nevoa', centro: p, raio: por(s, 2, 4, 8), ver: s >= 3 ? [u.id] : [] }); this.msg('  Uma névoa espessa toma a área.', 'cura'); };
  EF.nome_verdadeiro = function (u, x, s) {
    if (!this.pega(x, 'von')) return;
    const im = x.imu || {}, l = [...(im.vuln || [])], r = [...(im.resist || [])], n = [...(im.dano || [])];
    this.msg('  ' + x.nome + ': ' + (x.tipoTxt || '') + '. Vulnerável a: ' + (l.join(', ') || 'nada') + '. Resistente a: ' + (r.join(', ') || 'nada') + '. Imune a: ' + (n.join(', ') || x.imunidades || 'nada') + '.' + (s >= 3 && x.habTxt ? ' Habilidade: ' + x.habTxt.split(';')[0] + '.' : ''), 'cura');
  };
  EF.palavra_dolorosa = function (u, x, s) {
    if (semMente(x)) return semEfeito(this, x, 'sem mente');
    const falhou = CC.danoRes(this, u, x, rol(por(s, 2, 4, 6), 8), 'Psíquico', ['von', 'metade']);
    if (falhou && s >= 3 && x.vivo && this.naMesa(x)) this.atordoar(x, 1);
  };
  // melhor hexágono livre a até alc do ponto de partida, o mais longe dos inimigos
  B.refugio = function (u, alc) {
    const ini = this.inimigos(u).filter(x => this.ativo(x)); let best = null, bv = -1;
    for (const c of this.mapa.cel.values()) { if (hd(u.pos, c) > alc || !livreUnid(this, u, c)) continue; const v = Math.min(99, ...ini.map(x => hd(x.pos, c))) * 100 - hd(u.pos, c); if (v > bv) { bv = v; best = { q: c.q, r: c.r }; } }
    return best;
  };
  B.teleportarPara = function (x, pos) { this.fx('burst', x, null, '#c080ff'); x.pos = { q: pos.q, r: pos.r }; this.ev({ tipo: 'mover', id: x.id, caminho: [x.pos, x.pos] }); this.fx('burst', x, null, '#c080ff'); this.verificarAgarrar(); };
  // hexágonos em que a criatura pode reaparecer: livres, inteiros num só nível e à vista do conjurador
  B.hexesDestino = function (u, x, alc, centro) {
    const de = centro || u.pos, out = [];
    for (const c of this.mapa.cel.values()) {
      const d = hd(de, c); if (d < 1 || d > alc) continue;
      if (!this.cels(x, c).every(k => this.tipoCel(k.q, k.r) && !this.quemOcupa(k.q, k.r, x))) continue;
      const h = this.nivelPos(x, c); if (h === null || !this.linhaLivre(u.pos, c, this.nivel(u), h)) continue;
      out.push({ q: c.q, r: c.r });
    }
    return out;
  };
  const pedirDestino = (b, u, x, titulo, cels, padrao, fn) => b.pedir({ tipo: 'destino', u, id: x.id, titulo, cels, padrao, fn });
  EF.passo_nebuloso = function (u, alvo, s) {
    const alc = s >= 3 ? 20 : 10, ops = this.hexesDestino(u, u, alc);
    if (!ops.length) { this.msg('  Não há ponto à vista para reaparecer.', 'info'); return; }
    if (this.emReacao) { this.ataqueAnulado = true; u.escapou = true; }
    const juntos = s >= 3 ? this.unidades.filter(x => x !== u && this.naMesa(x) && this.dist(u, x) <= 1) : [];
    const pontoOk = alvo && alvo.q !== undefined && ops.some(c => c.q === alvo.q && c.r === alvo.r);
    pedirDestino(this, u, u, 'Passo Nebuloso: escolha onde reaparecer (até ' + (alc * 1.5) + ' m)', ops, () => pontoOk ? alvo : this.refugio(u, alc) || ops[0], p => {
      this.teleportarPara(u, p); this.msg('  ' + u.nome + ' desaparece e reaparece adiante.', 'cura');
      this.escolherUm(u, { titulo: 'Passo Nebuloso: levar junto uma pessoa que estava adjacente?', cands: juntos, nenhum: true }, x => {
        if (!x) return;
        if (x.lado !== u.lado && !this.pega(x, 'ref')) return;
        const perto = this.hexesDestino(u, x, 1); if (!perto.length) { this.msg('  Não há espaço para ' + x.nome + ' ao lado.', 'info'); return; }
        pedirDestino(this, u, x, 'Passo Nebuloso: onde ' + x.nome + ' reaparece (ao seu lado)', perto, () => perto[0], q => { if (this.emReacao) x.escapou = true; this.teleportarPara(x, q); this.msg('  ' + x.nome + ' reaparece ao lado de ' + u.nome + '.', 'cura'); });
      });
    });
  };
  EF.passo_rapido = function (u, x, s) {
    this.durar(x, 'passoRapido', 10, { extra: s >= 3 }); x.cond.ignoraTerreno = { rodadas: 10 };
    this.sustentarF(u, 'passo_rapido', function () { delete x.cond.passoRapido; delete x.cond.ignoraTerreno; }); x.mov += deslB.call(this, x); this.msg('  O Deslocamento de ' + x.nome + ' dobra' + (s >= 3 ? ' e ele ganha uma ação adicional.' : '.'), 'cura');
  };
  B.apavorarPor = function (x, u, grau, rod) { x.cond[grau] = { rodadas: rod, fonte: u.id }; this.msg('  ' + x.nome + ' fica ' + (grau === 'apavorado' ? 'Apavorado' : 'Assustado') + '.', 'erro'); this.ev({ tipo: 'estado', id: x.id }); };
  EF.pavor = function (u, x, s) {
    for (const y of s >= 3 ? this.unidades.filter(y => y !== u && this.ativo(y) && this.dist(x, y) <= 4) : [x]) {
      if (imuneMente(y)) { semEfeito(this, y); continue; }
      if (this.pega(y, 'von', 0, 'Pavor')) this.apavorarPor(y, u, s >= 3 ? 'apavorado' : 'assustado', s === 2 ? 6 : 3);   // 1 minuto: 6 rodadas
    }
  };
  EF.pele_de_pedra = function (u, x, s) {
    this.durar(x, 'pelePedra', s >= 3 ? 999 : 10, { semPen: s >= 3 }); this.sustentarF(u, 'pele_de_pedra', function () { delete x.cond.pelePedra; }); this.msg('  A pele de ' + x.nome + ' endurece: resistência a dano físico.', 'cura');
  };
  EF.piso_escorregadio = function (u, p, s) {
    const criar = piche => {
      const z = this.criarZona({ tipo: 'piso', centro: p, raio: 4, terreno: 'lama', piche, rod: 60 });
      this.msg('  O chão fica ' + (z.piche ? 'pegajoso como piche.' : 'escorregadio.'), 'cura');
      for (const x of raioDe(this, p, 4)) this.entrarZona(x, z);
    };
    if (s < 3) return criar(false);
    this.pedir({ tipo: 'opcao', u, titulo: 'Piso Escorregadio: que tipo de chão?', opcoes: [['liso', 'Escorregadio', 'quem falha no teste fica Caído.'], ['piche', 'Pegajoso como piche', 'quem falha no teste fica Preso (CD 14).']], padrao: () => 'piche', fn: r => criar(r === 'piche') });
  };
  B.entrarZona = function (x, z) {
    if (!this.naMesa(x) || x.alto || (z.centro && this.nivel(x) !== this.altCel(z.centro.q, z.centro.r))) return;
    if (z.tipo === 'piso') { if (this.pega(x, 'ref')) { if (z.piche) { x.cond.preso = { cd: 14 }; this.msg('  ' + x.nome + ' fica Preso.', 'acerto'); } else { x.cond.caido = true; this.msg('  ' + x.nome + ' cai.', 'acerto'); } this.ev({ tipo: 'estado', id: x.id }); } }
    else if (z.tipo === 'teia') { if (!x.cond.preso && this.pega(x, 'ref')) { x.cond.preso = { cd: 12, teiaMagica: true, acido: z.acido }; this.msg('  ' + x.nome + ' fica Preso na teia.', 'acerto'); this.ev({ tipo: 'estado', id: x.id }); } }
  };
  EF.polimorfia = function (u, x, s) {
    if (!this.pega(x, 'fort', por(s, 0, 0, -10))) return;   // mínimo de 2 sucessos
    this.durar(x, 'polimorfo', por(s, 3, 3, 6)); this.virarOvelha(x);
  };
  /* Polimorfia: enquanto dura, a ficha do alvo é a de uma ovelha. Ficam só os PV, a CA e o que é da mente (Vontade e perícias mentais).
     A ficha inteira é trocada, e não cada habilidade bloqueada: assim nada escapa, nem sopro, nem aura, nem voo, nem regeneração. */
  const FICHA = ['hab', 'imu', 'imunidades', 'area', 'ataques', 'magias', 'usosInatos', 'res', 'tamanho', 'deslM', 'deslVoo', 'tipoTxt', 'visaoEscuro', 'forma'];
  B.virarOvelha = function (x) {
    if (x.ovelha) return;
    this.desfazerTamanho(x); if (x.agarrando) this.soltar(x);
    const noAr = x.alto && !x.cond.levita, sv = {}; for (const k of FICHA) sv[k] = x[k];
    x.ovelha = sv; if (x.sust) this.encerrarSust(x);
    delete x.cond.emboscada; delete x.cond.sandalias; delete x.cond.tapete; delete x.cond.mergulho; x.alto = false;
    Object.assign(x, { hab: {}, imu: CC.imunidadesDe({ tipo: 'Animal' }), imunidades: '', area: null, ataques: [], usosInatos: undefined, res: { fort: 45, ref: 45, von: sv.res.von }, tamanho: 'Médio', deslM: 3, deslVoo: 0, tipoTxt: 'Animal', visaoEscuro: false, forma: x.pj && !x.ajudante ? { nome: 'Ovelha', ataques: [], ovelha: true } : null });
    if (!x.pj) x.magias = [];
    x.mov = Math.min(x.mov || 0, this.deslHex(x)); this.fx('burst', x, null, '#f4f0e0');
    this.msg('  ' + x.nome + ' se transforma numa ovelha.', 'acerto'); this.ev({ tipo: 'estado', id: x.id });
    if (noAr) { const n = this.quedaIlesa && this.quedaIlesa(x, 6) ? 0 : rol(3, 6); this.msg('  A ovelha cai de 9 m' + (n ? ': ' + n + ' de dano.' : ' sem se ferir.'), 'acerto'); if (n) this.dano(x, n, 'Contusão', null); }
  };
  // O corpo volta ao que era. Se não couber onde a ovelha está, ocupa o lugar livre mais próximo.
  B.conferirOvelhas = function () {
    for (const x of this.unidades) {
      if (!x.ovelha || x.cond.polimorfo && x.vivo && !x.inconsciente) continue;
      delete x.cond.polimorfo; const sv = x.ovelha; x.ovelha = null; for (const k of FICHA) x[k] = sv[k];
      if (this.naMesa(x)) {
        const cabe = p => this.nivelPos(x, p) !== null && this.cels(x, p).every(c => { const t = this.tipoCel(c.q, c.r); return t && t !== 'pedra' && !this.quemOcupa(c.q, c.r, x); });
        if (!cabe(x.pos)) { const l = [...this.mapa.cel.values()].filter(cabe).sort((a, b) => hd(a, x.pos) - hd(b, x.pos))[0]; if (l) { const de = x.pos; x.pos = { q: l.q, r: l.r }; this.ev({ tipo: 'mover', id: x.id, caminho: [de, x.pos] }); } }
        this.fx('burst', x, null, '#f4f0e0');
      }
      this.msg(x.nome + ' volta à forma original.', 'info'); this.ev({ tipo: 'estado', id: x.id });
      if (x.forma && x.inconsciente) this.voltarForma(x);
    }
  };
  EF.raio_fulminante = function (u, p, s) {
    const cels = this.celulasLinha(u.pos, p, 20), dano = rol(por(s, 2, 4, 6), 8); this.msg('  Dano da magia: ' + dano + ' de elétrico.', 'info');
    const fim = cels[cels.length - 1]; if (fim) this.fx('onda', null, null, '#bfe8ff', { ponto: fim, raio: 1 });
    for (const x of naArea(this, cels).filter(x => x !== u)) {
      const metal = x.pj ? (['camisao', 'cota', 'brigantina', 'meia', 'completa', 'placas'].includes((CC.ARMADURAS[x.equip.arm] || {}).base || x.equip.arm) || x.equip.esc !== 'nenhum' || [x.equip.arma, x.equip.arma2].some(k => k && k !== 'desarmado' && !/^(bordao|funda|arco_curto|arco_longo)$/.test((CC.ARMAS[k] || {}).base || k)))   // o bordão, a funda e os arcos não são de metal
        : /armadura|cota|espada|machado|maça|lança|adaga/i.test(x.posses || '');
      const mod = metal && s >= 2 ? (s === 2 ? -10 : -20) : 0;
      x.res.ref += mod; CC.danoRes(this, u, x, dano, 'Elétrico', ['ref', 'metade']); x.res.ref -= mod;
    }
  };
  EF.resguardo_contra_energia = function (u, x, s) {
    const pv = rol(por(s, 2, 4, 6), 8), tipo = this.escolha || 'Fogo'; x.resguardo = { tipo, pv };
    this.msg('  ' + x.nome + ' recebe um Resguardo contra ' + tipo + ' com ' + pv + ' de Vida.', 'cura'); this.fx('aura', x, null, '#9fc4ff');
  };
  EF.respirar_na_agua = function (u, x, s) { varios(this, u, 'respirar_na_agua', x, this.aliadosDe(u, x, 6), por(s, 1, 4, 10), y => { y.cond.respiraAgua = true; this.msg('  ' + y.nome + ' respira na água por 1 hora.', 'cura'); }); };
  const ate = (l, n) => l.slice(0, n);
  B.aliadosDe = function (u, alvo, raio) { return [alvo].concat(this.aliados(u).filter(x => x !== alvo && this.dist(u, x) <= raio).sort((a, b) => a.pv / a.pvMax - b.pv / b.pvMax)); };
  B.revelarTodos = function (u, raio, filtro) {
    let n = 0; for (const x of this.unidades) if (x.lado !== u.lado && this.naMesa(x) && x.cond.oculto && this.dist(u, x) <= raio && (!filtro || filtro(x))) { delete x.cond.oculto; delete x.cond.invisivel; delete x.cond.emboscada; n++; this.ev({ tipo: 'oculto', id: x.id, v: false }); this.msg('  ' + x.nome + ' é revelado.', 'info'); }
    return n;
  };
  EF.sentir_vida = function (u, a, s) { if (!this.revelarTodos(u, 20, s >= 3 ? null : x => !/Morto-vivo|Constructo|Espírito/.test(x.tipoTxt || ''))) this.msg('  Não há nada escondido a até 30 m.', 'info'); };
  EF.ver_o_oculto = function (u) { u.cond.verOculto = true; this.sustentarF(u, 'ver_o_oculto', function () { delete u.cond.verOculto; }, 100); this.revelarTodos(u, 99); this.msg('  ' + u.nome + ' passa a enxergar o que está oculto.', 'cura'); };
  EF.silencio = function (u, p, s) { zonaSust(this, u, 'silencio', { tipo: 'silencio', centro: p, raio: s >= 3 ? 8 : 4, fala: s >= 3 ? this.aliados(u).map(x => x.id) : [] }); this.msg('  Uma esfera de silêncio se instala: ninguém conjura dentro dela.', 'cura'); };
  EF.sopro_putrido = function (u, p, s) {
    const dano = rol(por(s, 2, 3, 5), 6); this.msg('  Dano da magia: ' + dano + ' de veneno.', 'info'); this.fx('onda', null, null, '#7ab84a', { ponto: p, raio: 2 });
    for (const x of this.unidades.filter(x => x !== u && this.naMesa(x) && this.cels(x).some(c => noConeL(u.pos, p, c, 4) && this.linhaLivre(u.pos, c)))) {
      const f = CC.danoRes(this, u, x, dano, 'Veneno', ['fort', 'metade']); if (f && x.vivo && this.naMesa(x) && !this.imune(x, 'Veneno') && !x.imuneVeneno) { x.cond.envenenado = true; x.cond.envenenadoT = { rodadas: 3 }; this.msg('  ' + x.nome + ' fica Envenenado.', 'erro'); }
    }
  };
  EF.sugestao = function (u, x, s) {
    if (imuneMente(x)) return semEfeito(this, x, 'sem mente');
    if (!this.pega(x, 'von')) return;
    if (s >= 3 && !x.pj) { x.fugiu = true; this.msg('  ' + x.nome + ' aceita a sugestão e vai embora.', 'acerto'); this.ev({ tipo: 'fuga', id: x.id }); this.verificarAgarrar(); return; }
    this.durar(x, 'sugestao', 3); this.msg('  ' + x.nome + ' aceita a sugestão e deixa o combate de lado por 3 rodadas.', 'acerto');
  };
  EF.teia = function (u, p, s) {
    const z = this.criarZona({ tipo: 'teia', centro: p, raio: s === 1 ? 2 : 4, acido: s >= 3, rod: 60 });
    this.msg('  Fios grossos tomam a área.', 'cura'); for (const x of raioDe(this, p, z.raio)) this.entrarZona(x, z);
  };
  EF.teleporte = function (u, p) {
    this.escolherAlvos(u, { titulo: 'Teleporte: quem vai com você (até 4 pessoas tocando o conjurador)', primeiro: u, cands: this.aliados(u).filter(x => x !== u && this.dist(u, x) <= 1), n: 5, opcional: true }, grupo => {
      for (const x of grupo) { let best = null, bv = 1e9; for (const c of this.mapa.cel.values()) { const v = hd(c, p); if (v < bv && livreUnid(this, x, c)) { bv = v; best = c; } } if (best) this.teleportarPara(x, best); }
      this.msg('  ' + grupo.map(x => x.nome).join(', ') + ' reaparecem no ponto escolhido.', 'cura');
    });
  };
  EF.toque_vampirico = function (u, x, s) {
    if (/Morto-vivo|Constructo/.test(x.tipoTxt || '')) return semEfeito(this, x);
    const antes = x.pv; CC.danoRes(this, u, x, rol(por(s, 2, 3, 4), 6), 'Necrótico', ['fort', 'metade']);
    const n = Math.max(0, antes - Math.max(0, x.pv)); if (!n) return;
    const falta = u.pvMax - u.pv; if (falta > 0) this.msg('  ' + u.nome + ' recupera ' + this.curar(u, Math.min(n, falta)) + ' PV.', 'cura');
    if (s >= 3 && n > falta) { u.vidaExtra = Math.max(u.vidaExtra || 0, n - falta); u.veLonga = Math.max(u.veLonga || 0, n - falta); this.msg('  ' + u.nome + ' ganha ' + (n - falta) + ' de Vida Extra.', 'cura'); }
  };
  EF.vestes_de_chamas = function (u, a, s) { this.durar(u, 'vestes', 10, { dano: s >= 3 }); this.sustentarF(u, 'vestes_de_chamas', function () { delete u.cond.vestes; }, 10); this.msg('  Chamas envolvem ' + u.nome + '.', 'cura'); };
  EF.visao_no_escuro = function (u, x, s) { const ant = x.visaoEscuro; x.visaoEscuro = s >= 3 ? 36 : 18; this.sustentarF(u, 'visao_no_escuro', function () { x.visaoEscuro = ant; }); this.msg('  ' + x.nome + ' enxerga no escuro (' + (s >= 3 ? 36 : 18) + ' m).', 'cura'); };

  /* ---------- magias divinas ---------- */
  EF.afastar_mortos_vivos = function (u, a, s) {
    const lim = por(s, 8, 16, 24); this.fx('onda', null, null, '#fff0a0', { ponto: u.pos, raio: 6 });
    const l = this.inimigos(u).filter(x => this.ativo(x) && morto(x) && this.dist(u, x) <= 6 && this.veAlvo(u, x));
    if (!l.length) this.msg('  Não há mortos-vivos ao alcance.', 'info');
    for (const x of l) { if (x.pv > lim) { semEfeito(this, x, 'PV demais'); continue; } if (this.pega(x, 'von', 0, 'Pavor')) this.apavorarPor(x, u, 'apavorado', 6); }   // 1 minuto: 6 rodadas
  };
  EF.andar_sobre_as_aguas = function (u, x, s) { for (const y of s >= 3 ? this.aliadosDe(u, x, 2) : [x]) { this.durar(y, 'ignoraTerreno', s === 1 ? 10 : 999); this.durar(y, 'sobreAguas', s === 1 ? 10 : 999); this.msg('  ' + y.nome + ' caminha sobre água e lama.', 'cura'); } };
  EF.aquietar_os_mortos = function (u, x, s) {
    if (!morto(x)) return semEfeito(this, x, 'não é morto-vivo');
    const lim = por(s, 10, 20, 30);
    const al = [x].concat(s >= 3 ? this.inimigos(u).filter(y => y !== x && this.ativo(y) && morto(y) && y.pv <= 10 && this.dist(x, y) <= 2 && this.veAlvo(x, y)) : []);
    for (const y of al) { if (y.pv > lim) { semEfeito(this, y, 'PV demais'); continue; } if (!semMente(y) && !this.pega(y, 'von')) continue; this.msg('  ' + y.nome + ' se desfaz em pó.', 'morte'); this.morrer(y, 'cai'); }
  };
  EF.chama_perpetua = function (u, x, s) { this.durar(x, 'chama', 10, { f: por(s, 4, 6, 8) }); this.msg('  A arma de ' + x.nome + ' arde (+1d' + por(s, 4, 6, 8) + ' de fogo).', 'cura'); };
  EF.consagrar_a_lamina = function (u, x, s) { varios(this, u, 'consagrar_a_lamina', x, s >= 3 ? this.aliadosDe(u, x, 6) : [x], s >= 3 ? 6 : 1, y => { this.durar(y, 'consagrada', s === 1 ? 10 : 999); this.msg('  A arma de ' + y.nome + ' passa a contar como encantada.', 'cura'); }); };
  EF.curar_cegueira_e_surdez = function (u, x, s) {
    const qual = this.escolha || (x.cond.cego ? 'cego' : 'surdo');
    varios(this, u, 'curar_cegueira_e_surdez', x, s >= 3 ? this.aliadosDe(u, x, 6) : [x], s >= 3 ? 3 : 1, y => {
      const perm = y.cond.cego && y.cond.cego.perm;   // a cegueira permanente só cede à Restauração
      if (perm && s < 3 && qual === 'cego') { semEfeito(this, y, 'a cegueira é permanente e só cede à Restauração'); return; }
      for (const c of s >= 3 ? ['cego', 'surdo'] : [qual]) if (c !== 'cego' || !perm) delete y.cond[c];
      this.msg('  ' + y.nome + (s >= 3 ? (perm ? ' volta a ouvir. A cegueira é permanente.' : ' volta a enxergar e a ouvir.') : qual === 'cego' ? ' volta a enxergar.' : ' volta a ouvir.'), 'cura'); this.ev({ tipo: 'estado', id: y.id });
    });
  };
  EF.discernir = function (u, a, s) {
    const l = this.inimigos(u).filter(x => this.dist(u, x) <= (s === 1 ? 6 : 12) && /Morto-vivo|Espírito|Maligno/.test(x.tipoTxt || ''));
    this.msg('  ' + (l.length ? u.nome + ' sente ' + l.length + ' presença(s) de mortos-vivos, Espíritos ou criaturas malignas.' : u.nome + ' não sente nenhuma presença.'), 'cura');
  };
  EF.escudo_dos_justos = function (u, x, s) {
    const tipo = this.escolha || 'Cortante';
    varios(this, u, 'escudo_dos_justos', x, s >= 3 ? this.aliadosDe(u, x, 6) : [x], s >= 3 ? 6 : 1, y => { this.durar(y, 'resisteTipo', s === 1 ? 10 : 999, { tipo }); this.msg('  ' + y.nome + ' tem resistência a ' + tipo + '.', 'cura'); });
  };
  EF.folego_de_boi = function (u, x, s) { varios(this, u, 'folego_de_boi', x, this.aliadosDe(u, x, 6), por(s, 2, 4, 4), y => { y.vidaExtra = Math.max(y.vidaExtra || 0, por(s, 4, 6, 10)); this.msg('  ' + y.nome + ' recebe ' + por(s, 4, 6, 10) + ' de Vida Extra.', 'cura'); this.fx('aura', y, null, '#ffb84a'); }); };
  EF.libertar_a_mente = function (u, x, s) {
    varios(this, u, 'libertar_a_mente', x, s >= 3 ? this.aliadosDe(u, x, 6) : [x], s >= 3 ? 6 : 1, y => { for (const c of ['assustado', 'apavorado', 'enfeiticado', 'fascinado', 'confuso']) delete y.cond[c]; this.durar(y, 'menteLivre', 999); this.msg('  A mente de ' + y.nome + ' está livre.', 'cura'); });
  };
  EF.bencao_braco = function (u, x, s) {
    const val = s >= 3 ? 2 : 1;
    varios(this, u, 'bencao_braco', x, [x].concat(this.aliados(u).filter(y => y !== x && this.dist(u, y) <= 6)), por(s, 1, 3, 6), y => { y.cond.bencaoBraco = { valor: Math.max(val, (y.cond.bencaoBraco || {}).valor || 0), rodadas: 10 }; this.fx('aura', y, null, '#ffd86b'); this.msg('  ' + y.nome + ' recebe +' + val + ' nos ataques.', 'cura'); });
  };
  EF.bencao_fortaleza = function (u, x, s) {
    const val = s >= 3 ? 2 : 1;
    varios(this, u, 'bencao_fortaleza', x, [x].concat(this.aliados(u).filter(y => y !== x && this.dist(u, y) <= 6)), por(s, 1, 3, 6), y => { y.cond.bencaoFort = { valor: Math.max(val, (y.cond.bencaoFort || {}).valor || 0), rodadas: 10 }; this.fx('aura', y, null, '#a8c8ff'); this.msg('  ' + y.nome + ' recebe +' + val + ' de CA.', 'cura'); });
  };
  EF.oracao_cura = function (u, x, s) {
    const f = por(s, 4, 6, 8);
    varios(this, u, 'oracao_cura', x, this.aliadosDe(u, x, 6).filter(y => y === x || !/Morto-vivo|Constructo/.test(y.tipoTxt || '')), por(s, 2, 4, 6), y => { this.fx('aura', y, null, '#7aeaa0'); this.msg('  ' + y.nome + ' recupera ' + this.curar(y, d(f)) + ' PV.', 'cura'); });
  };
  EF.ordem = function (u, x, s) {
    const w = ['pare', 'largue', 'fuja', 'venha', 'caia'].includes(this.palavraOrdem) ? this.palavraOrdem : 'pare';
    const cands = [x].concat(this.inimigos(u).filter(y => y !== x && this.ativo(y) && this.dist(u, y) <= 6 && this.veAlvo(u, y)).sort((a, b) => this.dist(x, a) - this.dist(x, b)));
    varios(this, u, 'ordem', x, cands, Math.min(3, s), y => {
      const t = this.salvar(y, 'von');
      if (t.ok) { this.msg('  ' + y.nome + ' resiste à ordem (' + t.r + '≤' + t.v + ').', 'info'); return; }
      y.cond.ordem = w; y.ordemPor = u.id; this.fx('aura', y, null, '#ffe9a0');
      this.msg('  ' + y.nome + ' falha (' + t.r + '>' + t.v + ') e obedece à ordem "' + w[0].toUpperCase() + w.slice(1) + '" na próxima vez.', 'acerto');
    });
  };
  EF.faisca = function (u, alvo, s) {
    const dd = por(s, 2, 3, 4), saltos = por(s, 0, 1, 2), atingidos = [alvo];
    const dano = rol(dd, 6);   // o dano é rolado uma vez e vale para todos os atingidos
    this.msg('  Dano da magia: ' + dano + ' de elétrico.', 'info');
    CC.danoRes(this, u, alvo, dano, 'Elétrico', ['ref', 'metade']);
    const salto = (i, ult) => {
      if (i >= saltos) return;
      const cands = this.inimigos(u).filter(x => this.ativo(x) && !atingidos.includes(x) && this.dist(ult, x) <= 3).sort((p, q) => this.dist(ult, p) - this.dist(ult, q));
      this.escolherUm(u, { titulo: 'Faísca: para quem ela salta a partir de ' + ult.nome + '?', cands }, x => {
        if (!x) return; atingidos.push(x); this.ev({ tipo: 'fx', fx: 'raio', de: ult.id, para: x.id, cor: '#bfe8ff' });
        CC.danoRes(this, u, x, dano, 'Elétrico', ['ref', 'metade']); salto(i + 1, x);
      });
    };
    salto(0, alvo);
  };
  EF.luz_sagrada = function (u, a, s) { luzMagica(this, u, u, 'luz_sagrada', s === 1 ? 6 : 12, 100); if (s >= 3) u.cond.luzCega = true; const f = u.sust.fim; u.sust.fim = function () { delete u.cond.luzCega; f.call(this); }; this.msg('  Uma luz radiante emana do símbolo de ' + u.nome + '.', 'cura'); };
  EF.palavra_de_retorno = function (u) {
    const pjs = this.unidades.filter(x => x.pj && x.vivo && !x.fugiu && x.pos);
    if (!pjs.includes(u)) return;
    this.retorno = CC.destinoRetorno(); this.msg('  O grupo desaparece e reaparece em ' + CC.CIDADES[this.retorno].nome + '.', 'cura'); this.fim = 'fuga';
  };
  // Têmpera vale até o próximo descanso longo: e.tempera guarda 1, ou 3 quando há também a resistência a Fogo e Frio.
  CC.porTempera = (e, s) => { e.tempera = Math.max(e.tempera || 0, s >= 3 ? 3 : 1); };
  /* Erguer o Servo: o corpo de um humanoide (inimigo, ajudante ou aventureiro) luta como zumbi até o fim da batalha. */
  B.corpoServe = function (x) { return !!x && !x.vivo && !x.fugiu && !!x.pos && !x.corpoUsado && !x.ilusao && !x.temporario && !x.estatua && (x.pj ? !x.ajudante || x.tipoTxt === 'Ajudante' : /Humanoide/.test(x.tipoTxt || '')); };
  B.corpoEm = function (c) { return this.unidades.find(x => this.corpoServe(x) && this.cels(x).some(k => k.q === c.q && k.r === c.r)) || null; };
  B.servoDe = function (u) { return this.unidades.find(x => x.servoDe === u.id && x.vivo) || null; };
  B.impedeErguer = function (u, x) { return !this.corpoServe(x) ? 'Escolha o corpo de uma criatura humanoide.' : this.servoDe(u) ? u.nome + ' já mantém um servo.' : ''; };
  EF.erguer_o_servo = function (u, x) {
    const onde = { q: x.pos.q, r: x.pos.r }, z = CC.porAliado(this, 'zumbi', u.elenco && u.elenco.id, 'servo' + (this.contServo = (this.contServo || 0) + 1), onde);
    if (!z) { this.msg('  Não há espaço livre para o corpo se levantar.', 'info'); return; }
    z.servoDe = u.id; z.nome = 'Servo (' + x.nome + ')'; z.mov = 0; z.acao = false; z.reacao = false;
    x.corpoUsado = true; this.ev({ tipo: 'fuga', id: x.id }); this.fx('burst', z, null, '#9a7ac8');
    this.msg('  O corpo de ' + x.nome + ' se levanta e passa a servir a ' + u.nome + '.' + (x.elenco ? ' ' + x.nome + ' não poderá mais ser ressuscitado.' : ''), 'cura'); this.ev({ tipo: 'estado', id: z.id });
  };
  EF.tempera = function (u, x, s) { if (x.elenco) CC.porTempera(x.elenco, s); if (s >= 3) { x.cond.tempera = true; this.msg('  ' + x.nome + ' tem resistência a fogo e frio.', 'cura'); } else this.msg('  ' + x.nome + ' suporta a intempérie por um dia.', 'cura'); };
  const bencaoB = EF.neutralizar_veneno;
  EF.neutralizar_veneno = function (u, x, s) { delete x.cond.envenenadoT; bencaoB.call(this, u, x, s); };
  /* ---------- magia sem efeito no jogo ---------- */
  for (const id in CC.MAGIAS) {
    const m = CC.MAGIAS[id];
    if (!m.longa && !EF[id] && m.tipo !== 'habilidade' && m.reacao !== 'magia' && m.reacao !== 'guarda' && m.reacao !== 'queda') {
      m.ni = true; if (!m.desc.includes(CC.NAO_IMPL)) m.desc += CC.NAO_IMPL;
      EF[id] = function () { this.msg('  ' + m.nome + ': efeito não implementado no jogo.', 'info'); };
    }
  }

  // magia que ainda não muda nada no jogo (a tela de escolha a escreve em vermelho)
  CC.magiaSemEfeito = id => { const m = CC.MAGIAS[id]; return !!m && (!!m.ni || (m.longa && !CC.temEfeitoCidade(id))); };
  const bonusPer = CC.bonusPericia;
  CC.bonusPericia = function (u, per, tags) { return bonusPer(u, per, tags) - (u.cond && u.cond.pelePedra && !u.cond.pelePedra.semPen && (per === 'Furtividade' || per === 'Acrobacia') ? 2 : 0); };

  /* ---------- conjuração: campo antimagia, área, escolha da linha ---------- */
  const AREA = { bola_de_fogo: s => por(s, 2, 3, 4), chuva_laminas: s => por(s, 2, 3, 4), coluna_chamas: s => s >= 3 ? 2 : 1, estrondo: s => por(s, 1, 2, 3), teia: s => s === 1 ? 2 : 4, nevoa: s => por(s, 2, 4, 8) };
  CC.RAIO_AREA = id => AREA[id];
  const RAIO_ALIADOS = { confundir: [0, 2, 4], pavor: [0, 0, 4] };
  const efB = B.efeitoMagia;
  B.efeitoMagia = function (u, id, alvo, s) {
    const m = CC.MAGIAS[id], pos = alvo.q !== undefined ? alvo : alvo.pos;
    if (this.zonas && (this.naZona(u, 'campo') && id !== 'campo_antimagia' || (pos && this.zonasEm(pos, 'campo').length))) { this.msg('  O Campo Antimagia suprime a magia.', 'info'); return; }
    if (this.escolheLinha && u.pj && (AREA[id] || RAIO_ALIADOS[id] || id === 'mao_ardente') && s > 1) {
      const ls = [1, 2, 3].slice(0, Math.min(3, s));
      const na = n => this.unidades.filter(x => x.lado === u.lado && this.ativo(x) && (id === 'mao_ardente' ? x !== u && this.cels(x).some(c => noConeL(u.pos, alvo, c, por(n, 6, 8, 10)))
        : RAIO_ALIADOS[id] ? x !== alvo && this.distPonto(x, alvo.pos) <= RAIO_ALIADOS[id][n - 1] : this.distPonto(x, alvo) <= AREA[id](n)));
      if (na(ls.length).length) {
        const rotulos = ls.map(n => id === 'mao_ardente' ? 'cone de ' + (por(n, 6, 8, 10) * 1.5) + ' m' : RAIO_ALIADOS[id] ? (RAIO_ALIADOS[id][n - 1] ? 'raio de ' + (RAIO_ALIADOS[id][n - 1] * 1.5) + ' m ao redor do alvo' : 'só o alvo') : 'raio de ' + (AREA[id](n) * 1.5) + ' m');
        this.pendLinha = { u, id, alvo, s: ls.length, rotulos, aliados: ls.map(n => na(n).map(x => x.nome)) }; this.msg('  Há aliados na área: o jogador escolhe a linha da magia.', 'info'); return;
      }
    }
    this.magiaUnica = m.alvo === 'inimigo'; this.emArea = m.alvo === 'ponto';
    try { efB.call(this, u, id, alvo, s); } finally { this.magiaUnica = false; this.emArea = false; }
  };
  B.resolverLinha = function (n) {
    const p = this.pendLinha; if (!p) return false; this.pendLinha = null;
    this.emArea = true; try { efB.call(this, p.u, p.id, p.alvo, n); } finally { this.emArea = false; } return true;
  };
  const conjB = B.conjurar;
  B.conjurar = function (u, id, alvo, perg, opt) {
    opt = opt || {}; this.escolha = opt.palavra; this.emReacao = !!opt.reacao;
    const m = CC.MAGIAS[id];
    // contramagia dos inimigos que conhecem a magia
    this.contraAlvo = m && !opt.reacao ? u : null;
    try { return conjB.call(this, u, id, alvo, perg, opt); } finally { this.emReacao = false; }
  };

  /* ---------- reações: Guarda ---------- */
  // "Use quando um aliado à vista for atingido por um ataque, antes de rolar o dano": a pergunta vem depois do acerto.
  B.guardaG = function* (u, alvo, atq, dano) {
    for (const cl of this.unidades.filter(x => x.pj && x !== alvo && this.ativo(x) && this.dist(x, alvo) <= 6 && this.veAlvo(x, alvo))) {
      const op = this.opcoesContra(cl, 'guarda'); if (!op.length) continue;
      const i = yield { tipo: 'reacao', quando: 'guarda', alvo: cl, protegido: alvo, atacante: u, atq, dano, opcoes: op };
      if (i === null || i === undefined || !op[i]) continue;
      const sc = this.sucessosReacao(cl, op[i]); if (!sc) continue;
      const nd = por(sc, 1, 2, 4), red = rol(nd, 6), novo = Math.max(1, dano - red);
      this.msg('  Guarda de ' + cl.nome + ' protege ' + alvo.nome + ' (' + sc + ' sucesso' + (sc === 1 ? '' : 's') + ', ' + nd + 'd6 = ' + red + '): o dano cai de ' + dano + ' para ' + novo + '.', 'cura');
      this.fx('aura', alvo, null, '#ffe9a0'); return novo;
    }
    return dano;
  };

  /* ---------- início e fim das vezes ---------- */
  const faseB = B.comecarFase;
  B.comecarFase = function () {
    const lado = this.ordem[this.idxFase];
    for (const u of this.unidades) u.confusoAgiu = false;
    faseB.call(this);
    if (this.fim) return;
    for (const u of this.unidades) {
      if (u.lado !== lado || !this.naMesa(u)) continue;
      if (u.cond.fascinado || u.cond.sugestao) { u.acao = false; u.mov = 0; this.msg(u.nome + (u.cond.fascinado ? ' está Fascinado.' : ' segue a sugestão e não luta.'), 'info'); u.confusoAgiu = true; }
      if (u.cond.passoRapido && u.cond.passoRapido.extra) u.acaoExtra = 1; else u.acaoExtra = 0;
      if (u.cond.verOculto) this.revelarTodos(u, 99);
      for (const x of this.inimigos(u)) if (x.cond.luzCega && morto(u) && u.pv <= 24 && this.dist(u, x) <= (x.luz ? x.luz.raio : 0) && !(u.cond.cego && u.cond.cego.perm)) u.cond.cego = { rodadas: 1 };
    }
  };
  B.confusao = function (u) {
    if (!this.ativo(u) || !u.acao) { u.confusoAgiu = true; return; }
    const r = d(6); u.confusoAgiu = true;
    if (r <= 2) { this.msg(u.nome + ' está Confuso e não faz nada (' + r + ').', 'erro'); u.acao = false; u.mov = 0; return; }
    if (r <= 4) {
      this.msg(u.nome + ' está Confuso e anda ao acaso (' + r + ').', 'erro');
      const dir = DIRS[d(6) - 1]; const al = this.alcance(u); let best = null, bv = -1e9;
      for (const [, no] of al) { const v = (no.pos.q - u.pos.q) * dir[0] + (no.pos.r - u.pos.r) * dir[1] + no.custo * .1; if (v > bv) { bv = v; best = no; } }
      if (best && best.custo > 0) this.mover(u, best.pos);
      u.acao = false; u.mov = 0; return;
    }
    this.msg(u.nome + ' está Confuso e ataca a criatura mais próxima (' + r + ').', 'erro');
    this.atacarProximo(u, this.unidades.filter(x => x !== u && this.ativo(x)));
  };
  const fimVezM = B.fimVez;
  B.fimVez = function (u) {
    fimVezM.call(this, u);
    if (!u.vivo || u.fugiu) return;
    const c = u.cond;
    for (const k of RODADAS) if (c[k] && typeof c[k] === 'object') {
      if (c[k].resave && c[k].rodadas > 1) { const t = this.salvar(u, 'von'); if (t.ok) { c[k].rodadas = 1; this.msg(u.nome + ' recobra o controle.', 'info'); } }
      if (--c[k].rodadas <= 0) { if (k === 'envenenadoT') delete c.envenenado; if (k === 'escalando' && c[k].expulsa) this.expulsarDaPedra(u); delete c[k]; this.ev({ tipo: 'estado', id: u.id }); }
    }
    for (const k of ['aumentado', 'reduzido']) if (c[k] && --c[k].rodadas <= 0) this.desfazerTamanho(u);
    if (c.paralisado && c.paralisado.resave) { const rs = c.paralisado.resave, t = this.salvar(u, rs.res, rs.mod); if (t.ok) { delete c.paralisado; this.msg(u.nome + ' se liberta da paralisia.', 'info'); this.ev({ tipo: 'estado', id: u.id }); } }
    if (c.petrificado && c.petrificado.rodadas && --c.petrificado.rodadas <= 0) { delete c.petrificado; this.msg(u.nome + ' volta a ser de carne.', 'info'); this.ev({ tipo: 'estado', id: u.id }); }
    if (c.preso && c.preso.rodadas && --c.preso.rodadas <= 0) { delete c.preso; this.msg(u.nome + ' deixa de estar Preso.', 'info'); }
    if (c.preso && c.preso.acido && u.vivo) {   // fere também quem está Inconsciente
      const n = d(6); this.msg(u.nome + ' sofre o ácido da teia: ' + n + '.', 'erro'); this.dano(u, n, 'Ácido', null); }
  };
  B.expulsarDaPedra = function (u) {
    if (!this.cels(u).some(c => this.tipoCel(c.q, c.r) === 'pedra')) return;
    let best = null, bv = 1e9; for (const c of this.mapa.cel.values()) { const v = hd(u.pos, c); if (v < bv && livreUnid(this, u, c)) { bv = v; best = c; } }
    if (best) { const n = rol(bv, 4); this.teleportarPara(u, best); this.msg(u.nome + ' é expulso da pedra: ' + n + ' de dano.', 'erro'); this.dano(u, n, 'Energético', null); }
  };
  const moverB = B.mover;
  B.mover = function (u, pos) {
    const antes = this.zonas ? this.zonas.filter(z => (z.tipo === 'piso' || z.tipo === 'teia') && this.naZona(u, z.tipo) === z) : [];
    const ok = moverB.call(this, u, pos);
    if (ok && this.zonas) for (const z of this.zonas.slice()) if ((z.tipo === 'piso' || z.tipo === 'teia') && !antes.includes(z) && this.cels(u).some(c => hd(c, z.centro) <= z.raio && this.linhaLivre(z.centro, c))) this.entrarZona(u, z);
    return ok;
  };
  const rodB = B.novaRodada;
  B.novaRodada = function () {
    for (const z of (this.zonas || []).slice()) if (z.rod !== undefined && --z.rod <= 0) this.removerZona(z);
    return rodB.call(this);
  };

  /* ---------- conjuração dos inimigos ---------- */
  // Listas de magias por criatura: as que a ficha nomeia; onde ela só dá a quantidade, a escolha é do jogo (ver DIFERENCAS_JOGO_X_LIVROS.txt).
  const LISTAS = {
    pixie: ['invisibilidade', 'sono', 'confundir'], leprechaun: ['ilusao_menor'], satiro: ['enfeiticar', 'sono', 'pavor'],
    ogro_mago: ['sono', 'lanca_de_gelo', 'invisibilidade'], gigante_da_tempestade: ['estrondo', 'oracao_cura', 'bencao_braco', 'coluna_chamas'], naga_d_agua: ['dardo_arcano', 'lanca_de_gelo', 'sono'],
    ixitxachitl: ['infligir_ferimentos', 'bencao_braco'], esfinge: ['ordem', 'oracao_cura', 'coluna_chamas'], lamia: ['enfeiticar', 'confundir', 'sugestao'], couatl: ['oracao_cura', 'bencao_fortaleza', 'santuario', 'ordem'],
    fenix: ['oracao_cura', 'protecao', 'contramagia'], bruxa_verde: ['ilusao_menor', 'invisibilidade', 'linguas', 'luz', 'respirar_na_agua'], annis: ['nevoa'], lich: ['bola_de_fogo', 'imobilizar', 'dardo_arcano', 'contramagia'],
    cavaleiro_da_morte: ['bola_de_fogo', 'pavor', 'lanca_de_gelo'], djinni: ['faisca', 'raio_fulminante', 'invisibilidade'], efreeti: ['mao_ardente', 'bola_de_fogo', 'invisibilidade'], dao: ['carne_em_pedra', 'piso_escorregadio', 'grilhoes_etereos'],
    marid: ['lanca_de_gelo', 'nevoa', 'raio_fulminante', 'sono'], quasit: ['pavor'], imp: ['sugestao'], pit_fiend: ['bola_de_fogo', 'imobilizar', 'invisibilidade', 'mao_ardente'],
    deva_movanico: ['oracao_cura', 'protecao', 'quebrar_a_maldicao'], deva_monadico: ['imobilizar', 'espelho_falso', 'oracao_cura', 'bencao_braco'], deva_astral: ['chuva_laminas', 'oracao_cura', 'ordem', 'coluna_chamas'],
    planetar: ['coluna_chamas', 'oracao_cura', 'imobilizar', 'bencao_fortaleza', 'palavra_dolorosa'], solar: ['coluna_chamas', 'oracao_cura', 'bencao_braco', 'bencao_fortaleza', 'estrondo', 'imobilizar']
  };
  CC.LISTAS_MAGIA = LISTAS;
  const criarB = CC.criarMonstro;
  CC.criarMonstro = function (def, id, pos) {
    const m = criarB(def, id, pos), h = m.hab || {};
    let l = LISTAS[def.id] || (h.conjura || def.grupo === 'Dragões' ? (def.magias || []) : null);
    if (l && (h.conjura || h.inata || h.flauta)) {
      l = l.filter(x => CC.MAGIAS[x]);
      if (h.inata && h.inata.n) l = l.slice(0, h.inata.n);
      m.magias = l.slice(); m.bloqueadas = m.bloqueadas || new Set(); m.dados = h.conjura ? h.conjura.dados : 0; m.usosInatos = null;
      if (!h.conjura) { m.usosInatos = {}; const n = h.flauta ? 1 : (h.inata.usos || 1); for (const x of l) m.usosInatos[x] = n; }
    }
    m.monstroId = m.monstroId || def.id;
    return m;
  };
  const AREA_IA = { bola_de_fogo: 3, chuva_laminas: 3, coluna_chamas: 1, estrondo: 2, sono: 3, teia: 2, nevoa: 3, silencio: 4, escuridao: 2, piso_escorregadio: 4, mao_ardente: 2, sopro_putrido: 1, raio_fulminante: 0 };
  const DANO1 = ['dardo_arcano', 'faisca', 'lanca_de_gelo', 'palavra_dolorosa', 'infligir_ferimentos', 'toque_vampirico'];
  const CONTROLE = { cegar: x => !x.cond.cego, imobilizar: x => !x.cond.paralisado, pavor: x => !x.cond.assustado && !x.cond.apavorado, ordem: x => !x.cond.ordem, sugestao: x => !x.cond.sugestao, enfeiticar: x => !x.cond.enfeiticado, carne_em_pedra: x => !x.cond.lento, grilhoes_etereos: x => !x.cond.preso, confundir: x => !x.cond.confuso };
  const atingidosIA = (b, u, id, p) => {
    if (id === 'raio_fulminante') return naArea(b, b.celulasLinha(u.pos, p, 20)).filter(x => x !== u);
    if (id === 'mao_ardente' || id === 'sopro_putrido') return b.unidades.filter(x => x !== u && b.naMesa(x) && b.cels(x).some(c => noConeL(u.pos, p, c, id === 'sopro_putrido' ? 4 : 6) && b.linhaLivre(u.pos, c)));
    return raioDe(b, p, AREA_IA[id]);
  };
  // escolhe a magia e o alvo do inimigo; devolve {id, alvo, peso}
  B.escolherMagiaIA = function (u) {
    const ops = [];
    const herois = this.inimigos(u).filter(x => this.ativo(x)), aliados = this.aliados(u).filter(x => this.ativo(x));
    for (const id of u.magias) {
      const m = CC.MAGIAS[id];
      if (!m || m.longa || m.ni || m.reacao || u.bloqueadas.has(id) || (u.usosInatos && !(u.usosInatos[id] > 0))) continue;
      const alc = u.usosInatos && u.hab.flauta ? 12 : m.alc;
      const vale = x => this.dist(u, x) <= alc && (alc <= 1 || this.veAlvo(u, x));
      if (id === 'oracao_cura' || id === 'imposicao_maos') { const f = aliados.filter(x => x.pv <= x.pvMax / 2 && vale(x)).sort((a, b) => a.pv / a.pvMax - b.pv / b.pvMax)[0]; if (f) ops.push({ id, alvo: f, peso: 8 }); }
      else if (id === 'bencao_braco' || id === 'bencao_fortaleza') { const k = id === 'bencao_braco' ? 'bencaoBraco' : 'bencaoFort'; if (aliados.length >= 2 && !u.cond[k]) ops.push({ id, alvo: u, peso: 3 }); }
      else if (id === 'invisibilidade') { if (!u.cond.invisivel && !u.cond.oculto) ops.push({ id, alvo: u, peso: 2 }); }
      else if (id === 'espelho_falso') { if (!u.cond.espelho) ops.push({ id, alvo: u, peso: 4 }); }
      else if (id === 'santuario') { if (u.pv < u.pvMax / 2 && !u.cond.santuario) ops.push({ id, alvo: u, peso: 4 }); }
      else if (id === 'protecao' || id === 'quebrar_a_maldicao' || id === 'luz' || id === 'respirar_na_agua' || id === 'ilusao_menor') continue;
      else if (AREA_IA[id] !== undefined) {
        if ((id === 'nevoa' || id === 'escuridao' || id === 'silencio') && (this.zonas || []).some(z => z.dono === u.id || z.tipo === id)) continue;
        let best = null;
        for (const h of herois) {
          if (!(hd(u.pos, h.pos) <= (m.alc || 6) && (m.alc <= 1 || this.veAlvo(u, h)))) continue;
          // do chão, contra um herói sobre a rocha, o inimigo centra a área no chão ao lado dele
          const pontos = this.miraAltura(u, id, h.pos) ? [h.pos] : DIRS.map(([dq, dr]) => ({ q: h.pos.q + dq, r: h.pos.r + dr })).filter(c => this.mapa.cel.has(K(c.q, c.r)) && this.miraAltura(u, id, c) && hd(u.pos, c) <= m.alc && this.linhaLivre(u.pos, c));
          for (const p of pontos) {
            const at = atingidosIA(this, u, id, p), ini = at.filter(x => x.lado !== u.lado && this.ativo(x) && (id !== 'sono' || x.pv <= 24)), ali = at.filter(x => x.lado === u.lado);
            const v = ini.length * 2 - ali.length * 3; if (ini.length && v > 0 && (!best || v > best.v)) best = { v, alvo: { q: p.q, r: p.r } };
          }
        }
        if (best) ops.push({ id, alvo: best.alvo, peso: 2 + best.v });
      }
      else if (DANO1.includes(id)) { const x = herois.filter(vale).sort((a, b) => a.pv - b.pv)[0]; if (x) ops.push({ id, alvo: x, peso: 3 }); }
      else if (CONTROLE[id]) { const x = herois.filter(y => vale(y) && CONTROLE[id](y)).sort((a, b) => (b.conj ? 1 : 0) - (a.conj ? 1 : 0) || this.dist(u, a) - this.dist(u, b))[0]; if (x) ops.push({ id, alvo: x, peso: 3 }); }
    }
    if (!ops.length) return null;
    let r = Math.random() * ops.reduce((s, o) => s + o.peso, 0);
    for (const o of ops) { r -= o.peso; if (r <= 0) return o; }
    return ops[0];
  };
  // opções de um herói para responder a uma magia: conhecida ou em pergaminho
  B.opcoesContra = function (h, id) {
    const op = [];
    if (!h.pj || !this.ativo(h) || !this.temReacao(h) || h.forma || h.cond.paralisado || h.cond.atordoado) return op;
    if (this.podeConjurar0(h) && (h.magias || []).includes(id) && !h.bloqueadas.has(id)) op.push({ magia: id, nome: CC.MAGIAS[id].nome, desc: CC.MAGIAS[id].desc, perg: null, dados: h.dados });
    if (this.podeLer0(h) && h.elenco) { const inv = h.elenco.inv.find(x => x.startsWith('S:' + id + ':')); if (inv) { const it = CC.itemInfo(inv); op.push({ magia: id, nome: 'Pergaminho: ' + CC.MAGIAS[id].nome + ' (' + it.n + ' suc.)', desc: CC.MAGIAS[id].desc, perg: { id: inv, s: it.n } }); } }
    return op;
  };
  // Quem conhece a Contramagia e não pode usá-la agora: o registro diz por quê.
  B.motivoSemContra = function (h, u, op) {
    if (!h.pj || h.ajudante || !this.ativo(h) || !(h.magias || []).includes('contramagia')) return '';
    if (op.length) return this.veAlvo(h, u) ? '' : 'não enxerga ' + u.nome;
    if (!this.temReacao(h)) return 'já usou a reação nesta rodada';
    if (h.bloqueadas.has('contramagia')) return 'a magia está bloqueada até o descanso longo';
    if (this.naZona(h, 'silencio')) return 'está em silêncio';
    const a = CC.ARMAS[h.equip.arma] || {}, maos = (h.equip.arma === 'desarmado' ? 0 : a.mao === 2 ? 2 : 1) + (h.equip.esc !== 'nenhum' || h.equip.arma2 ? 1 : 0);
    if (CC.armaduraImpede(h)) return 'a armadura impede a magia arcana';
    return maos >= 2 ? 'não tem uma mão livre' : 'não pode conjurar agora';
  };
  B.sucessosReacao = function (h, op) {
    h.reacao = false; const id = op.magia;
    if (op.perg) { this.guardarMaos(h); const k = h.elenco.inv.indexOf(op.perg.id); if (k >= 0) h.elenco.inv.splice(k, 1); this.msg(h.nome + ' lê o pergaminho de ' + CC.MAGIAS[id].nome + ' (' + op.perg.s + ').', 'magia'); return op.perg.s; }
    let lim = 5; if (h.poderAtivo && h.usos.poder > 0) { h.usos.poder--; h.poderAtivo = false; lim = 4; }   // o Poder Arcano vale também em Contramagia e Refletir
    const c = CC.conjuracao(h.dados, lim); this.msg(h.nome + ' conjura ' + CC.MAGIAS[id].nome + ' (' + h.dados + 'd6: ' + c.rolls.join(',') + ' → ' + c.sucessos + ').', 'magia');
    this.ev({ tipo: 'magia', de: h.id, magia: id, alvo: h.id, falha: !c.sucessos });
    if (!c.sucessos) { h.bloqueadas.add(id); this.msg(CC.MAGIAS[id].nome + ' falha e fica bloqueada até o descanso longo.', 'erro'); }
    return c.sucessos;
  };
  B.magiaInimigaG = function* (u) {
    if (!u.magias || !u.magias.length || !u.acao || u.cond.assustado || u.cond.apavorado || u.cond.polimorfo || this.naZona(u, 'silencio')) return false;
    if (d(100) > 75) return false;
    const e = this.escolherMagiaIA(u); if (!e) return false;
    const id = e.id, m = CC.MAGIAS[id], inata = !!u.usosInatos;
    u.acao = false; this.revelar(u, 'conjura');
    if (m.alvo === 'inimigo' && e.alvo.id && this.santuarioBloqueia(u, e.alvo)) return true;   // Santuário vale também contra magia
    const min = m.min || 1, c = inata ? { rolls: [], sucessos: min } : CC.conjuracao(u.dados, 5), s = c.sucessos;
    if (inata) u.usosInatos[id]--;
    this.msg(u.nome + ' conjura ' + m.nome + (inata ? ' (magia inata).' : ' (' + u.dados + 'd6: ' + c.rolls.join(',') + ' → ' + s + ' sucesso' + (s === 1 ? '' : 's') + ').'), 'magia');
    this.ev({ tipo: 'magia', de: u.id, magia: id, alvo: e.alvo.q !== undefined ? e.alvo : e.alvo.id, falha: s < min });
    if (s < min) { u.bloqueadas.add(id); this.msg(m.nome + ' falha' + (s ? ' (mínimo de ' + min + ' sucessos)' : '') + '.', 'info'); return true; }
    for (const h of this.unidades.filter(x => x.pj && x.lado !== u.lado)) {
      const op = this.opcoesContra(h, 'contramagia'), motivo = this.motivoSemContra(h, u, op);
      if (motivo) this.msg('  ' + h.nome + ' não pode usar Contramagia: ' + motivo + '.', 'info');
      if (!op.length || !this.veAlvo(h, u)) continue;
      const i = yield { tipo: 'reacao', quando: 'contramagia', alvo: h, atacante: u, magia: id, sucessos: s, opcoes: op };
      if (i === null || i === undefined || !op[i]) continue;
      if (this.sucessosReacao(h, op[i]) > s) { this.msg('A Contramagia desfaz ' + m.nome + '.', 'cura'); return true; }
      this.msg(m.nome + ' acontece assim mesmo.', 'erro');
    }
    const alvo = e.alvo;
    if (alvo.id && alvo.pj) {
      const op = this.opcoesContra(alvo, 'refletir');
      if (op.length) {
        const i = yield { tipo: 'reacao', quando: 'refletir', alvo, atacante: u, magia: id, sucessos: s, opcoes: op };
        if (i !== null && i !== undefined && op[i] && op[i].espelho) { this.usarEspelho(alvo, u, m); this.efeitoMagia(alvo, id, u, s); yield* this.escolhasG(); return true; }
        const sr = i !== null && i !== undefined && op[i] ? this.sucessosReacao(alvo, op[i]) : 0;
        if (sr > s) {
          let novo = u;
          if (sr >= 3 && this.escolheAlvos) {
            const cands = [u].concat(this.unidades.filter(x => x !== u && x !== alvo && this.ativo(x) && this.veAlvo(alvo, x)));
            const r = yield { tipo: 'escolha', req: { tipo: 'um', u: alvo, titulo: 'Refletir: quem recebe ' + m.nome + '?', ids: cands.map(x => x.id), padrao: () => u.id } };
            if (typeof r === 'string' && r) novo = this.u(r);
          }
          this.msg(m.nome + ' é refletida e ' + (novo === u ? 'volta para ' + u.nome : 'atinge ' + novo.nome) + '.', 'cura'); this.efeitoMagia(alvo, id, novo, s); yield* this.escolhasG(); return true;
        }
      }
    }
    this.palavraOrdem = ['largue', 'caia', 'pare'][d(3) - 1]; this.escolha = null;
    if (u.hab && u.hab.flauta) {   // Flauta mágica: a melodia alcança todos os inimigos a até 18 m, cada um com o seu teste de Vontade
      for (const x of this.inimigos(u).filter(x => this.ativo(x) && this.dist(u, x) <= 12)) {
        if (imuneMente(x)) { semEfeito(this, x); continue; }
        if (!this.pega(x, 'von', 0, id === 'pavor' ? 'Pavor' : id === 'enfeiticar' ? 'mente' : '')) continue;
        if (id === 'pavor') this.apavorarPor(x, u, 'assustado', 3);
        else if (id === 'enfeiticar') { x.cond.enfeiticado = { por: u.id }; this.msg('  ' + x.nome + ' passa a tratar ' + u.nome + ' como amigo.', 'erro'); }
        else if (x.pv > 8) this.msg('  ' + x.nome + ' tem PV demais para adormecer.', 'info');
        else { x.inconsciente = true; x.dormindo = true; this.msg('  ' + x.nome + ' adormece.', 'erro'); this.baixa(x); }
        this.ev({ tipo: 'estado', id: x.id });
      }
      this.checarFim(); return true;
    }
    this.efeitoMagia(u, id, alvo, s);
    return true;
  };
  // Contramagia dos inimigos contra as magias dos heróis
  const efC = B.efeitoMagia;
  B.efeitoMagia = function (u, id, alvo, s) {
    if (u.pj && !this.emReacao) {
      for (const x of this.unidades.filter(x => !x.pj && x.lado !== u.lado && this.ativo(x) && x.reacao !== false && (x.magias || []).includes('contramagia') && !x.bloqueadas.has('contramagia') && this.veAlvo(x, u))) {
        const inata = !!x.usosInatos; if (inata && !(x.usosInatos.contramagia > 0)) continue;
        x.reacao = false; const sc = inata ? 3 : CC.conjuracao(x.dados, 5).sucessos; if (inata) x.usosInatos.contramagia--; else if (!sc) x.bloqueadas.add('contramagia');
        this.msg(x.nome + ' usa Contramagia (' + sc + ' sucesso' + (sc === 1 ? '' : 's') + ').', 'magia');
        if (sc > s) { this.msg('A magia de ' + u.nome + ' é desfeita.', 'erro'); return; }
        break;
      }
    }
    return efC.call(this, u, id, alvo, s);
  };

  // Marionete: o jogador decide para onde o alvo anda, quem ataca e se larga a arma
  B.marioneteG = function* (dono, u) {
    const pedir = req => ({ tipo: 'escolha', req: Object.assign({ u: dono }, req) });
    if (!u.desarmado && this.armaDe(u)) {
      const r = yield pedir({ tipo: 'opcao', titulo: 'Marionete: ' + u.nome + ' larga a arma?', opcoes: [['manter', 'Mantém a arma'], ['largar', 'Larga a arma no chão']], padrao: () => 'manter' });
      if (r === 'largar') { const a = this.largarArma(u); if (a) this.msg(u.nome + ' larga ' + a.nome + ' no chão.', 'cura'); }
    }
    const nos = [...this.alcance(u)].map(x => x[1]).filter(n => n.custo > 0);
    if (nos.length) {
      const p = yield pedir({ tipo: 'destino', id: u.id, titulo: 'Marionete: para onde ' + u.nome + ' anda? (clique nele para ficar)', cels: nos.map(n => ({ q: n.pos.q, r: n.pos.r })).concat([{ q: u.pos.q, r: u.pos.r }]), padrao: () => ({ q: u.pos.q, r: u.pos.r }) });
      if (p && p.q !== undefined && (p.q !== u.pos.q || p.r !== u.pos.r)) this.mover(u, p);
    }
    const atq = this.ataquesDe(u)[0];
    if (atq && this.ativo(u)) {
      const cands = this.unidades.filter(x => x !== u && this.ativo(x) && this.dist(u, x) <= atq.alcHex && this.veAlvo(u, x) && this.alturaOk(atq.alcHex, this.nivel(u), this.nivel(x)));
      if (cands.length) {
        const id = yield pedir({ tipo: 'um', titulo: 'Marionete: quem ' + u.nome + ' ataca?', ids: cands.map(x => x.id), nenhum: true, padrao: () => '' });
        const x = typeof id === 'string' && id ? this.u(id) : null;
        if (x) for (let i = 0; i < (atq.n || 1) && this.ativo(x); i++) this.atacar1(u, x, atq, { semReacao: true });
      }
    }
    u.acao = false; u.mov = 0; this.checarFim();
  };

  /* ---------- magias usadas na cidade (conjuração de minutos, horas ou dias) ---------- */
  CC.MAGIAS_FORA = ['imposicao_maos', 'oracao_cura', 'palavra_de_retorno', 'tempera'];
  CC.efeitosDia = {};   // efeitos que duram dias: cada descanso longo gasta um
  const elen = id => CC.ELENCO.find(x => x.id === id);
  const grupo = () => CC.grupoIds.map(elen).filter(e => e && !e.morto);
  // Rações: cada objeto "Rações de viagem" guarda sete dias de uma pessoa; o que foi gasto fica registrado em cargas.
  CC.CARGAS.racoes = 7;
  CC.darRacoes = function (e, n) {
    const total = CC.cargaRestante(e, 'racoes') + n; e.inv = (e.inv || []).filter(i => i !== 'O:racoes'); e.cargas = e.cargas || {}; delete e.cargas.racoes;
    if (total <= 0) return;
    const k = Math.ceil(total / 7); for (let i = 0; i < k; i++) e.inv.push('O:racoes'); e.cargas.racoes = total - (k - 1) * 7;
  };
  CC.magiasDeCidade = id => { const e = elen(id); return e && !e.morto ? (e.magias || []).filter(m => CC.MAGIAS[m] && (CC.MAGIAS[m].longa || CC.MAGIAS_FORA.includes(m)) && !['olho_enviado', 'chamar_os_animais', 'banir', 'afastar_a_praga'].includes(m)) : []; };
  CC.custoConjurarCidade = (id, m) => { const e = elen(id), mg = CC.MAGIAS[m]; if (!mg.longa || !mg.ing) return 0; const mo = /(\d+) mo/.exec(mg.ing); return (CC.temObjeto(e, 'ingredientes') ? 0 : CC.OBJETOS.ingredientes.preco) + (mo ? +mo[1] : 0); };
  // O que a magia pede como alvo: 'membro' (alguém do grupo), 'morto', 'pericia' ou null
  const ALVO_CIDADE = { invocar_o_espirito: 'espirito', quebrar_a_febre: 'membro', quebrar_a_maldicao: 'membro', restauracao: 'membro', imposicao_maos: 'membro', tempera: 'membro', voto_de_ferro: null, ressurreicao: 'morto', ler_as_estrelas: 'pericia' };
  CC.alvoDeCidade = m => ALVO_CIDADE[m] || null;
  CC.periciasTodas = () => [...new Set(CC.TRABALHOS.reduce((a, t) => a.concat(t.per.map(p => p[0])), []).concat(['Furtividade', 'Percepção', 'Sobrevivência']))];
  // Motivo que impede a conjuração, ou ''
  CC.impedeConjurar = function (id, m, alvo) {
    const e = elen(id), mg = CC.MAGIAS[m];
    if (!e || e.morto) return 'não pode conjurar';
    if ((e.bloqueadas || []).includes(m)) return 'bloqueada até o descanso longo';
    const c = CC.custoConjurarCidade(id, m); if ((e.ouro || 0) < c) return 'faltam ' + c + ' mo para os ingredientes';
    if (m === 'palavra_de_retorno' && CC.destinoRetorno() === CC.local) return 'o grupo já está em ' + CC.CIDADES[CC.local].nome;
    if (m === 'ler_as_estrelas' && CC.efeitosDia.estrelasUsada > 0) return 'só uma vez por semana';
    if (m === 'ressurreicao') { if (e.xp - CC.XP_NIVEL[e.nivel - 1] < 5000) return 'exige 5.000 XP acima do mínimo do nível'; if (!CC.ELENCO.some(x => x.morto && !x.perdido && (x.mortoDias || 0) <= 2)) return 'ninguém morto há três dias ou menos'; }
    if (alvo !== undefined && alvo !== null) { const a = elen(alvo); if (m === 'quebrar_a_febre' && !a.doente) return a.nome + ' não está Doente'; if (m === 'quebrar_a_febre' && (CC.doencaDe(a) || {}).persistente) return 'a ' + a.doente.nome + ' só cede a Restauração ou Quebrar a Maldição'; if (m === 'quebrar_a_maldicao' && !(CC.doencaDe(a) || {}).persistente && !a.licantropia && !((a.equip || {}).maldito || []).length) return a.nome + ' não carrega maldição'; if (m === 'restauracao' && !a.doente && !a.cego && !CC.pontosDrenados(a)) return a.nome + ' não tem lesão que a magia desfaça'; if (m === 'restauracao' && CC.esperaRestauracao(a)) return a.nome + ' só pode recebê-la de novo em ' + CC.esperaRestauracao(a) + ' dia(s)'; }
    return '';
  };
  const EF_CIDADE = {
    agua_da_vida: (e, a, s) => { const n = Math.min(3, s); for (let i = 0; i < n; i++) e.inv.push('P:cura'); return e.nome + ' destila ' + n + ' frasco(s) de poção de cura.'; },
    bendizer_as_aguas: (e, a, s) => { const n = por(s, 1, 2, 4); for (let i = 0; i < n; i++) e.inv.push('O:agua_benta'); return e.nome + ' produz ' + n + ' frasco(s) de água benta.'; },
    criar_agua_e_alimento: (e, a, s) => { const n = por(s, 2, 6, 12), g = grupo(); for (let i = 0; i < n; i++) CC.darRacoes(g[i % g.length], 1); return 'Surgem água e pão: ' + n + ' dia(s) de ração, divididos entre o grupo.'; },
    quebrar_a_febre: (e, a) => { const n = a.doente.nome; a.doente = null; return a.nome + ' deixa de estar Doente (' + n + ').'; },
    quebrar_a_maldicao: (e, a, s) => { const itens = (a.equip || {}).maldito || []; if (itens.length) { const forca = Math.max(...itens.map(CC.forcaMaldicao)); if (s <= forca) return 'A maldição do item carrega ' + forca + ' sucesso(s) e resiste: é preciso obter mais que isso.'; const l = CC.quebrarMaldicaoItens(a); return 'A maldição de ' + a.nome + ' é desfeita: ' + l.join(', ') + ' se solta e vai para a mochila. O objeto continua amaldiçoado: quem o receber ou o usar de novo fica preso a ele.'; } if (s < 3) return 'A maldição carrega 2 sucessos e resiste: é preciso obter mais que isso.'; if ((CC.doencaDe(a) || {}).persistente) a.doente = null; a.licantropia = null; return 'A maldição de ' + a.nome + ' é desfeita.'; },
    restauracao: (e, a, s) => { if (a.cego && s >= 2) return CC.curarCegueira(a); if (CC.pontosDrenados(a)) return a.nome + ' recupera ' + CC.restaurar(a, s) + '.'; if (!a.doente) return 'A cegueira de ' + a.nome + ' resiste: a magia precisa de 2 sucessos.'; const n = a.doente.nome; a.doente = null; a.restauradoDia = CC.dia || 1; return 'A lesão de ' + a.nome + ' é desfeita (' + n + ').'; },
    ressurreicao: (e, a) => { a.morto = false; a.perdido = false; a.mortoDias = null; a.pvAtual = 1; a.doente = null; a.licantropia = null; return (CC.voltaAoDominio && CC.voltaAoDominio(a)) || a.nome + ' volta à vida com 1 PV e espera na Taverna.'; },
    ler_as_estrelas: (e, a, s, esc) => { const l = String(esc).split('|'), per = l[0]; const lista = s >= 3 ? [...new Set(l.concat(CC.periciasTodas().filter(p => CC.treinada(CC.criarDoElenco(e.id, 0), p))))].slice(0, 3) : [per]; e.estrelas = lista; CC.efeitosDia.estrelasUsada = 7; return e.nome + ' soma 4 a um teste de ' + lista.join(', ') + ' nos próximos sete dias.'; },
    voto_de_ferro: (e, a, s) => { e.voto = s >= 3 ? 3 : 1; e.votoUsos = e.voto; return e.nome + ' jura em voz alta: +2 em ' + (e.voto === 1 ? 'um ataque' : 'três ataques') + ' por dia, enquanto o voto durar.'; },
    equipamento_sagrado: e => { e.sagrado = true; return 'A arma ou o escudo de ' + e.nome + ' passa a ser o símbolo sagrado por um dia.'; },
    tempera: (e, a, s) => { CC.porTempera(a, s); return 'Até o próximo descanso longo, ' + a.nome + ' não sofre com frio nem calor extremos' + (s >= 3 ? ' e tem resistência a dano de Fogo e de Frio.' : '.'); },
    vinculo_animal: e => CC.criarCompanheiro(e),
    passo_do_peregrino: (e, a, s) => { CC.efeitosDia.peregrino = 7; CC.efeitosDia.peregrinoFator = s >= 3 ? 3 : 2; return 'Por sete dias o grupo viaja ' + (s >= 3 ? 'três vezes' : 'duas vezes') + ' mais depressa.'; },
    andar_sem_rastro: () => { CC.efeitosDia.semRastro = 1; return 'Por um dia o grupo não deixa trilha: não há emboscadas na estrada.'; },
    ocultar_dos_olhos: () => { CC.efeitosDia.oculto = 30; return 'O grupo fica oculto de rastreadores por um mês: os encontros na estrada ficam mais raros.'; },
    sino_de_vigilia: () => { CC.efeitosDia.sino = 1; return 'O sino vigia o próximo acampamento: nenhum encontro aleatório acontece durante o descanso.'; },
    lar_provisorio: () => { CC.efeitosDia.lar = 1; return 'O próximo descanso nos ermos dispensa o Kit de sobrevivência.'; },
    afastar_a_praga: () => 'O grupo está imune a doenças durante a batalha.',
    imposicao_maos: (e, a, s) => { const n = rol(por(s, 1, 2, 3), 6) + por(s, 2, 4, 6); return curarFora(a, n); },
    oracao_cura: (e, a, s) => grupo().slice().sort((x, y) => falta(y) - falta(x)).slice(0, por(s, 2, 4, 6)).map(x => curarFora(x, rol(1, por(s, 4, 6, 8)))).join(' ')
  };
  const falta = e => { const u = CC.criarDoElenco(e.id, 0); return u.pvMax - u.pv; };
  const curarFora = (e, n) => { const u = CC.criarDoElenco(e.id, 0), g = Math.min(n, u.pvMax - u.pv); e.pvAtual = u.pv + g; return e.nome + ' recupera ' + g + ' PV.'; };
  CC.EF_CIDADE = EF_CIDADE;
  CC.temEfeitoCidade = m => !!EF_CIDADE[m];
  CC.efeitoCidade = (m, e, a, s) => EF_CIDADE[m](e, a, s);
  // Conjura. alvo: id de personagem ou nome de perícia, conforme CC.alvoDeCidade. Retorna {ok, txt}.
  CC.conjurarFora = function (id, m, alvo) {
    const e = elen(id), mg = CC.MAGIAS[m], tipo = CC.alvoDeCidade(m);
    const imp = CC.impedeConjurar(id, m, tipo === 'membro' || tipo === 'morto' ? alvo : undefined); if (imp) return { ok: false, txt: mg.nome + ': ' + imp + '.' };
    if ((tipo && !alvo)) return { ok: false, txt: 'Escolha o alvo.' };
    const custo = CC.custoConjurarCidade(id, m);
    if (mg.longa && mg.ing) { const i = e.inv.indexOf('O:ingredientes'); if (i >= 0) e.inv.splice(i, 1); e.ouro -= custo; }
    if (m === 'ressurreicao') e.xp -= 5000;
    const dados = CC.criarDoElenco(id, 0).dados, c = CC.conjuracao(dados, 5), s = c.sucessos;
    let t = e.nome + ' conjura ' + mg.nome + ' (' + dados + 'd6: ' + c.rolls.join(', ') + ' → ' + s + ' sucesso' + (s === 1 ? '' : 's') + (custo ? '; ' + custo + ' mo em ingredientes' : '') + '). ';
    if (s < Math.max(1, mg.min || 1)) { e.bloqueadas = (e.bloqueadas || []).concat([m]); return { ok: true, falhou: true, txt: t + 'A magia falha e fica bloqueada até o descanso longo.' }; }
    const f = EF_CIDADE[m];
    return { ok: true, s, txt: t + (f ? f(e, tipo === 'membro' || tipo === 'morto' ? elen(alvo) : null, s, alvo) : 'Efeito não implementado no jogo.') };
  };
  // Um dia passa (descanso longo): os efeitos com prazo em dias se desgastam.
  CC.passarDia = function () {
    const E = CC.efeitosDia;
    for (const k of ['peregrino', 'semRastro', 'oculto', 'estrelasUsada']) if (E[k] > 0) E[k]--;
    for (const e of CC.ELENCO) { delete e.sagrado; if (e.voto) e.votoUsos = e.voto; if (e.estrelas && !(E.estrelasUsada > 0)) delete e.estrelas; }
  };

})(typeof window !== 'undefined' ? window : globalThis);
