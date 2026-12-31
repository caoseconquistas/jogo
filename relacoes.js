/* Relacionamento entre o personagem principal e um aventureiro contratado do sexo oposto.
   O estado fica na ficha do principal, em e.relacao = { com, sucessos, firme }. O luto fica na ficha de quem perdeu o par, em e.luto = { por, nome, ate }. */
(function (root) {
  'use strict';
  const CC = root.CC, B = CC.Batalha.prototype, d = CC.d;
  const elen = id => CC.ELENCO.find(x => x.id === id);
  const principal = () => CC.ELENCO.find(x => x.principal && !x.morto);
  const oa = e => e.sexo === 'F' ? 'a' : 'o';

  CC.REL = { sucessos: 5, cd: 12, pericias: ['Persuasão', 'Atuação', 'Intimidação'], alcance: 2, bonus: 1, luto: -2, dias: 30 };   // alcance em hexágonos: 3 m

  // O relacionamento do principal, firmado ou em andamento, ou null
  CC.relacaoAtual = function () {
    const p = principal(), r = p && p.relacao; if (!r) return null;
    const x = elen(r.com); if (!x || x.perdido) { p.relacao = null; return null; }
    return r;
  };
  // Id do par de um aventureiro, só quando o relacionamento está firmado
  CC.parDe = function (id) {
    const p = principal(), r = CC.relacaoAtual();
    if (r && r.firme && (p.id === id || r.com === id)) return p.id === id ? r.com : p.id;
    const q = CC.ELENCO.find(x => x.aposentado && x.relacao && x.relacao.firme && (x.id === id || x.relacao.com === id));   // casal aposentado num domínio
    return q ? (q.id === id ? q.relacao.com : q.id) : null;
  };
  CC.saoPar = (a, b) => !!a && !!b && a !== b && CC.parDe(a) === b;
  CC.emLuto = function (e) {
    const l = e && e.luto; if (!l) return null;
    const x = elen(l.por); if ((x && !x.morto) || CC.dia >= l.ate) { delete e.luto; return null; }
    return l;
  };

  /* ---------- visitas ---------- */
  CC.impedeVisitar = function (id) {
    const p = principal(), x = elen(id), r = CC.relacaoAtual();
    if (!p || !x || !CC.podeVisitar(id)) return 'Só o personagem principal faz visitas, e só a aventureiros do grupo do sexo oposto.';
    if (r && r.firme && r.com === id) return 'O relacionamento já está firmado.';
    if (p.visitou) return p.nome + ' já fez uma visita hoje. A próxima é possível depois de um descanso longo ou de um dia de viagem.';
    return '';
  };
  // Relacionamento que esta visita encerraria: o que o principal mantém com outra pessoa
  CC.abandonaAoVisitar = function (id) { const r = CC.relacaoAtual(); return r && r.com !== id ? elen(r.com) : null; };
  const PASSOS = [
    n => n + ' aceita a companhia, divide a mesa e conta de onde veio.',
    n => 'A conversa segue até a estalagem apagar as velas. ' + n + ' fala da família e do motivo que levou à estrada.',
    n => n + ' já esperava a visita. A conversa trata das cicatrizes de cada um e de como elas foram feitas.',
    n => 'Depois da ceia, os dois caminham pela rua vazia, e ' + n + ' não solta a mão ao voltar.',
    n => n + ' fica até o amanhecer. O relacionamento está firmado.'
  ];
  const FALHAS = [
    n => n + ' responde com poucas palavras e se recolhe cedo.',
    n => 'A conversa não encontra assunto, e ' + n + ' volta para a própria mesa.',
    n => n + ' está de mau humor hoje e pede para ficar só.'
  ];
  // Um teste de perícia de Carisma, CD 12. Cinco sucessos firmam o relacionamento. A falha não tira os sucessos já obtidos.
  CC.visitar = function (id, per) {
    const imp = CC.impedeVisitar(id); if (imp) return { feito: false, txt: imp };
    if (!CC.REL.pericias.includes(per)) return { feito: false, txt: 'Escolha a perícia do teste.' };
    const p = principal(), x = elen(id), fim = CC.abandonaAoVisitar(id); let txt = '';
    if (fim) { txt = 'O relacionamento com ' + fim.nome + ' termina. '; p.relacao = null; }
    if (!p.relacao) p.relacao = { com: id, sucessos: 0, firme: false };
    p.visitou = true;
    const r = p.relacao, dado = CC.Batalha.prototype.rolarPericia(p, per), bn = CC.bonusPericia(CC.criarDoElenco(p.id, 0), per), tot = dado + bn, ok = tot >= CC.REL.cd;
    if (ok) { r.sucessos++; if (r.sucessos >= CC.REL.sucessos) r.firme = true; }
    txt += ok ? PASSOS[Math.min(r.sucessos, PASSOS.length) - 1](x.nome) : FALHAS[d(FALHAS.length) - 1](x.nome);
    return { feito: true, ok, firme: r.firme, txt, conta: per + ' ' + dado + (bn >= 0 ? '+' : '') + bn + ' = ' + tot + ' contra CD ' + CC.REL.cd };
  };
  CC.terminarRelacao = function () {
    const p = principal(), r = CC.relacaoAtual(); if (!r) return '';
    const x = elen(r.com); p.relacao = null; return 'O relacionamento com ' + x.nome + ' termina.';
  };
  const passarB = CC.passarDia;
  CC.passarDia = function () { passarB.apply(this, arguments); for (const e of CC.ELENCO) { delete e.visitou; CC.emLuto(e); } };

  /* ---------- troca de dinheiro e de equipamento ---------- */
  CC.podeTrocar = (a, b) => CC.saoPar(a, b) && CC.grupoIds.includes(a) && CC.grupoIds.includes(b) && !elen(a).morto && !elen(b).morto;
  CC.enviarOuro = function (de, para, v) {
    const a = elen(de), b = elen(para); v = Math.floor(+v || 0);
    if (!CC.podeTrocar(de, para)) return 'Só um par em relacionamento firmado troca dinheiro.';
    if (v < 1) return 'Escolha quanto passar.';
    if (v > (a.ouro || 0)) return a.nome + ' não tem ' + v + ' mo.';
    a.ouro -= v; b.ouro = (b.ouro || 0) + v; return a.nome + ' passa ' + v + ' mo a ' + b.nome + '.';
  };
  // Tirar um objeto da mochila com o que ele carrega: a carga do objeto aberto e os usos diários já gastos
  CC.tirarItem = function (e, id) {
    const i = e.inv.indexOf(id); if (i < 0) return null;
    const o = { id }, k = id.slice(0, 2) === 'O:' ? id.slice(2) : null, m = CC.encDe(id);
    if (k && CC.CARGAS[k] && e.inv.filter(x => x === id).length === 1 && e.cargas && e.cargas[k] !== undefined) { o.c = e.cargas[k]; delete e.cargas[k]; }
    e.inv.splice(i, 1);
    if (m) for (const u of Object.keys(e.usos || {})) {
      const dono = Object.keys(CC.ENC).filter(n => u === 'it_' + n || u.startsWith('it_' + n + '_')).sort((a, b) => b.length - a.length)[0];
      if (dono === m.k && !e.inv.includes(id)) { (o.usos = o.usos || {})[u] = e.usos[u]; delete e.usos[u]; }
    }
    return o;
  };
  CC.porItem = function (e, o) {
    e.inv = e.inv || [];
    const k = o.id.slice(0, 2) === 'O:' ? o.id.slice(2) : null, cheia = k && CC.CARGAS[k];
    if (cheia && o.c !== undefined) {
      const tot = CC.cargaRestante(e, k) + o.c, n = Math.ceil(tot / cheia);
      e.inv = e.inv.filter(x => x !== o.id); for (let i = 0; i < n; i++) e.inv.push(o.id);
      (e.cargas = e.cargas || {})[k] = tot - (n - 1) * cheia;
    } else e.inv.push(o.id);
    if (o.usos) e.usos = Object.assign(e.usos || {}, o.usos);
  };
  const enviarB = CC.enviarItem;
  CC.enviarItem = function (de, paraId, id) {
    if (CC.podeEnviar(id) || !CC.podeTrocar(de.id, paraId)) return enviarB.apply(this, arguments);
    const para = elen(paraId), nome = CC.itemInfo(id).d.nome, o = CC.tirarItem(de, id); if (!o) return '';
    CC.porItem(para, o); return nome + ' passa de ' + de.nome + ' para ' + para.nome + '.';
  };

  const enviarC = CC.enviarItem;
  CC.enviarItem = function (de, paraId, id) { const t = enviarC.apply(this, arguments); return t ? t + CC.receberObjeto(elen(paraId), id) : t; };

  /* ---------- morte de um dos dois ---------- */
  // Chamada quando um aventureiro morre: o outro fica de luto por 30 dias ou até a ressurreição.
  CC.registrarMorte = function (e, era) {
    const apos = !era && !!(e.aposentado && e.relacao); era = era || apos;
    const p = era ? e : CC.ELENCO.find(x => x.relacao && x.relacao.com === e.id && (x.principal || x.aposentado)), r = era ? e.relacao : p && p.relacao;
    if (r && r.firme) {
      const outro = era ? elen(r.com) : p;
      if (outro && outro !== e) outro.luto = { por: e.id, nome: e.nome, ate: CC.dia + CC.REL.dias };
    }
    if (apos && !e.perdido) return;   // o aposentado que pode ser ressuscitado mantém o par
    if (era || (p && e.perdido)) (era ? e : p).relacao = null;   // o novo personagem principal começa sem relacionamento
  };

  /* ---------- em combate ---------- */
  // +1 quando os dois lutam a até 3 m um do outro, −2 quando um deles morreu. Nas resistências, cada ponto vale 5%.
  B.modRelacao = function (u) {
    const e = u && u.pj && !u.ajudante && u.elenco; if (!e) return 0;
    const par = CC.parDe(e.id), x = par && this.unidades.find(y => y.elenco && !y.ajudante && y.elenco.id === par);
    if (CC.emLuto(e) || (x && !x.vivo)) return CC.REL.luto;
    return x && x.pos && u.pos && this.ativo(u) && this.ativo(x) && this.dist(u, x) <= CC.REL.alcance ? CC.REL.bonus : 0;
  };
  const atkB = B.atacar1core;
  B.atacar1core = function* (u, alvo, atq, o) {
    const m = this.modRelacao(u);
    return yield* atkB.call(this, u, alvo, m ? Object.assign({}, atq, { bonus: atq.bonus + m }) : atq, o);
  };
  const salvarB = B.salvar;
  B.salvar = function (alvo, tipo, mod, medo) { return salvarB.call(this, alvo, tipo, (mod || 0) + 5 * this.modRelacao(alvo), medo); };
  const morrerB = B.morrer;
  B.morrer = function (u) {
    const e = u && u.pj && !u.ajudante && u.elenco, par = e && CC.parDe(e.id), vivo = u && u.vivo;
    const r = morrerB.apply(this, arguments);
    if (par && vivo && !u.vivo) { const x = this.unidades.find(y => y.elenco && !y.ajudante && y.elenco.id === par); if (x && x.vivo) this.msg(x.nome + ' perde ' + u.nome + ': −2 no ataque e −10% nas resistências por ' + CC.REL.dias + ' dias ou até a ressurreição.', 'erro'); }
    return r;
  };

  // Texto da ficha
  CC.txtRelacao = function (e) {
    const l = CC.emLuto(e), r = CC.relacaoAtual(), p = principal(), s = [];
    if (l) s.push('De luto por ' + l.nome + ': −2 no ataque e −10% nas resistências por mais ' + (l.ate - CC.dia) + ' dia(s) ou até a ressurreição.');
    if (r && (p === e || r.com === e.id)) {
      const o = p === e ? elen(r.com) : p;
      if (r.firme && !o.morto && !l) s.push('Em relacionamento com ' + o.nome + ': +1 no ataque e +5% nas resistências quando os dois lutam a até 3 m um do outro.');
      else if (!r.firme && p === e) s.push('Aproximação com ' + o.nome + ': ' + r.sucessos + ' de ' + CC.REL.sucessos + ' sucessos.');
    }
    return s.join(' ');
  };
})(typeof window !== 'undefined' ? window : globalThis);
