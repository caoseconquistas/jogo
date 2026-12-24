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

  /* ---------- banco: cada aventureiro guarda o próprio dinheiro; a conta de um povoado não vale nos outros ---------- */
  CC.taxaBanco = v => Math.ceil(v / 100);   // 1%, arredondado para cima, só no depósito
  CC.saldoBanco = (e, cidade) => (e.banco && e.banco[cidade || CC.local]) || 0;
  CC.depositar = function (id, v) {
    const e = elen(id); v = Math.floor(+v || 0);
    if (!CC.cidadeAtual() || !e || e.morto) return 'Não é possível depositar agora.';
    if (v < 2) return 'O depósito mínimo é de 2 mo.';
    if (v > (e.ouro || 0)) return e.nome + ' não tem ' + v + ' mo.';
    const taxa = CC.taxaBanco(v); e.ouro -= v; (e.banco = e.banco || {})[CC.local] = CC.saldoBanco(e) + v - taxa;
    return e.nome + ' entrega ' + v + ' mo: ' + (v - taxa) + ' mo entram na conta e ' + taxa + ' mo ficam de taxa.';
  };
  CC.sacar = function (id, v) {
    const e = elen(id); v = Math.floor(+v || 0);
    if (!CC.cidadeAtual() || !e || e.morto) return 'Não é possível sacar agora.';
    if (v < 1) return 'Escolha quanto sacar.';
    if (v > CC.saldoBanco(e)) return e.nome + ' não tem ' + v + ' mo nesta conta.';
    e.banco[CC.local] -= v; e.ouro = (e.ouro || 0) + v;
    return e.nome + ' saca ' + v + ' mo.';
  };

  /* ---------- itens que ainda não mudam nada no jogo (as lojas escrevem o nome em vermelho) ---------- */
  CC.OBJETOS_SEM_EFEITO = ['disfarces', 'astrolabio'];
  if (CC.ENC && CC.ENC.dedo_seda) delete CC.ENC.dedo_seda.ni;   // vale +2 em Ladinagem nas portas
  CC.itemSemEfeito = function (id) {
    const t = id[0], k = id.slice(2), m = CC.encDe && CC.encDe(id);
    if (m) return CC.identificado(m.k) && !!m.ni;
    if (t === 'O') return CC.OBJETOS_SEM_EFEITO.includes(k);
    if (t === 'S' || t === 'W') return CC.magiaSemEfeito(k.split(':')[0]);
    if (t === 'P') return !!(CC.POCOES[k] && CC.POCOES[k].ni);
    return false;
  };
})(window);
