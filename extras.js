/* Vida Extra (Livro do Jogador, Combate), Casa de Merey, Visitar e itens ainda sem efeito. */
(function (root) {
  'use strict';
  const CC = root.CC, B = CC.Batalha.prototype;

  /* A Vida Extra é subtraída depois de resistências e vulnerabilidades e antes dos PV. Ela não se acumula: cada fonte guarda o maior valor. */
  const baseB = B.danoBase;
  B.danoBase = function (alvo, n, tipo, fonte) {
    if (alvo.vivo && n > 0 && alvo.vidaExtra > 0) {
      const g = Math.min(alvo.vidaExtra, n); alvo.vidaExtra -= g; n -= g;
      this.msg('  ' + alvo.nome + ' perde ' + g + ' de Vida Extra.', 'info');
      if (n <= 0) return false;
    }
    return baseB.call(this, alvo, n, tipo, fonte);
  };
  /* A Vida Extra sem duração definida (veLonga) segue com o personagem até um descanso longo.
     A de 1 hora (Fôlego de Boi, poções) termina com a batalha. */
  const criarB = CC.criarDoElenco;
  CC.criarDoElenco = function (id) {
    const u = criarB.apply(this, arguments);
    if (u.elenco && u.elenco.vidaExtra > 0) u.vidaExtra = u.veLonga = u.elenco.vidaExtra;
    return u;
  };
  const guardarB = CC.guardarEstado;
  CC.guardarEstado = function (u) {
    guardarB(u);
    if (!u.elenco) return;
    const ve = Math.min(u.vidaExtra || 0, u.veLonga || 0);
    if (ve > 0) u.elenco.vidaExtra = ve; else delete u.elenco.vidaExtra;
  };

  /* ---------- hospedaria ---------- */
  CC.PRECO_MEREY = 20;
  const elen = id => CC.ELENCO.find(x => x.id === id);
  // Visitar: aventureiros contratados do sexo oposto ao do personagem principal. Base para os relacionamentos.
  CC.podeVisitar = function (id) {
    const e = elen(id), p = CC.ELENCO.find(x => x.principal);
    return !!(e && p && !e.morto && e !== p && CC.grupoIds.includes(id) && e.sexo !== p.sexo);
  };
  CC.visitar = id => 'Você e ' + elen(id).nome + ' tiveram uma conversa agradável e se tornaram mais próximos.';

  /* ---------- identificação paga (Poções da Enell) ---------- */
  CC.PRECO_IDENTIFICAR = { incomum: 200, raro: 400, lendario: 800 };
  CC.precoIdentificar = id => { const x = CC.encDe(id); return x ? CC.PRECO_IDENTIFICAR[x.rar] : 0; };
  CC.identificarPago = function (e, id) {
    const x = CC.encDe(id), preco = CC.precoIdentificar(id);
    if (!x || CC.identificado(x.k) || !e.inv.includes(id)) return 'Nada a identificar.';
    if ((e.ouro || 0) < preco) return e.nome + ' não tem ' + preco + ' mo.';
    e.ouro -= preco; CC.identificados[x.k] = true;
    return 'Enell identifica o objeto: ' + x.nome + '. ' + x.desc + ' (−' + preco + ' mo)';
  };

  /* ---------- passar objeto encantado a um companheiro ---------- */
  CC.podeEnviar = id => { const x = CC.encDe(id); return !!x && x.tipo !== 'pocao'; };
  CC.enviarItem = function (de, paraId, id) {
    const para = CC.ELENCO.find(e => e.id === paraId), i = de.inv.indexOf(id);
    if (!para || para === de || para.morto || !CC.grupoIds.includes(paraId) || i < 0 || !CC.podeEnviar(id)) return '';
    const nome = CC.itemInfo(id).d.nome, x = CC.encDe(id);
    de.inv.splice(i, 1); (para.inv = para.inv || []).push(id);
    // os usos gastos hoje acompanham o objeto
    for (const k of Object.keys(de.usos || {})) {
      const dono = Object.keys(CC.ENC).filter(n => k === 'it_' + n || k.startsWith('it_' + n + '_')).sort((a, b) => b.length - a.length)[0];
      if (dono === x.k) { (para.usos = para.usos || {})[k] = de.usos[k]; delete de.usos[k]; }
    }
    return nome + ' passa de ' + de.nome + ' para ' + para.nome + '.';
  };

  /* ---------- itens que ainda não mudam nada no jogo (as lojas escrevem o nome em vermelho) ---------- */
  CC.OBJETOS_SEM_EFEITO = ['corda', 'arpeu', 'escada_corda', 'barraca', 'mochila', 'odre', 'pe_cabra', 'marreta_estacas', 'espelho', 'algemas', 'corrente', 'apito', 'giz', 'papel_tinta',
    'traje_viajante', 'traje_corte', 'manto_la', 'aljava', 'gazuas', 'disfarces', 'astrolabio', 'mapa', 'balanca', 'veneno', 'ervas_sopor'];
  CC.itemSemEfeito = function (id) {
    const t = id[0], k = id.slice(2), m = CC.encDe && CC.encDe(id);
    if (m) return CC.identificado(m.k) && !!m.ni;
    if (t === 'O') return CC.OBJETOS_SEM_EFEITO.includes(k);
    if (t === 'S' || t === 'W') return CC.magiaSemEfeito(k.split(':')[0]);
    if (t === 'P') return !!(CC.POCOES[k] && CC.POCOES[k].ni);
    return false;
  };
})(window);
