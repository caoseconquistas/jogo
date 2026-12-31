/* Telas do relacionamento (visita na estalagem) e dos domínios (mapa, administração, avisos e invasões). */
(function () {
  'use strict';
  const UI = window.UI, $ = id => document.getElementById(id), M = UI.modal, mdl = $('mdl'), cx = M.cx;
  const elen = id => CC.ELENCO.find(x => x.id === id);
  const grupo = () => CC.grupoIds.map(elen).filter(e => e && !e.morto);
  const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const sinal = n => (n >= 0 ? '+' : '') + n, mo = n => Math.round(n).toLocaleString('pt-BR') + ' mo';
  const som = n => UI.som && UI.som(n);

  const st = document.createElement('style');
  st.textContent = `
  .pino.av.dom .fil { fill:#24466e !important; stroke:#e8d7a8; } .pino.av.dom.sel .fil { stroke:#fff4c8; }
  #btnDom { position:absolute; right:14px; bottom:92px; z-index:3; padding:10px 22px; font:700 17px 'Cinzel',Georgia,serif; color:#f2dfae; background:linear-gradient(#24466e,#122438); border:2px solid #c9a44c; border-radius:4px; cursor:pointer; display:none; }
  .domP { font-size:15px; line-height:1.45; color:#e9d9b4; } .domP .ln { display:flex; justify-content:space-between; gap:10px; border-bottom:1px solid #3a2a18; padding:4px 0; } .domP button { width:100%; margin-top:10px; white-space:normal; font-size:16px; padding:10px; }
  .domP .av, #mdl .av { color:#ff9a7a; font-size:14px; margin:8px 0; }
  #mdl .vis { display:flex; gap:18px; align-items:flex-start; } #mdl .vis .rt { flex:none; width:120px; height:136px; border:2px solid #c9a44c; overflow:hidden; } #mdl .vis .tx { flex:1; font-size:17px; line-height:1.5; }
  #mdl .marcas { letter-spacing:6px; font-size:22px; color:#e58a86; } #mdl .conta2 { color:#bda97f; font-size:14px; }
  #mdl .abas { display:flex; gap:8px; margin:12px 0 6px; flex-wrap:wrap; } #mdl .abas button.on { background:linear-gradient(#a8721c,#5a3a0a); }
  #mdl .cols { display:grid; grid-template-columns:1fr 1fr; gap:18px; } #mdl .cols h4 { margin-top:6px; } #mdl .cols .ln { font-size:14px; padding:5px 0; } #mdl .cols .ln button { padding:4px 9px; font-size:13px; }
  #mdl .rol { max-height:38vh; overflow:auto; } #mdl .rs { width:44px; height:50px; overflow:hidden; border:1px solid #8a6a2f; flex:none; }
  #mdl[data-cena=dominio] { justify-content:center; } #mdl[data-cena=dominio] .cx { width:820px; max-height:88vh; margin:0; }
  #mdl input[type=text] { background:#1c120a; color:#f6e7bd; border:1px solid #8a6a2f; padding:5px; font:15px Georgia,serif; }
  #mdl .patio { position:relative; height:min(236px,34vh); border:1px solid #8a6a2f; background:center 72%/cover no-repeat; overflow:hidden; }
  #mdl .patio .of { position:absolute; bottom:44px; width:0; cursor:pointer; filter:brightness(.82); } #mdl .patio .of:hover { filter:brightness(1); } #mdl .patio .of.sel { filter:brightness(1.12) drop-shadow(0 0 7px #ffd76a); z-index:2; }
  #mdl .patio .of .fg { position:absolute; bottom:0; left:0; transform:translateX(-50%); } #mdl .patio .of .nm { position:absolute; top:5px; left:0; transform:translateX(-50%); width:108px; text-align:center; font:700 14px 'Cinzel',Georgia,serif; line-height:1.15; color:#f6e7bd; text-shadow:0 1px 3px #000,0 0 6px #000; } #mdl .patio .of .nm small { display:block; font:12px Georgia,serif; color:#e0cfa4; }
  #mdl .fo { display:flex; gap:14px; margin-top:10px; } #mdl .fo .rt { flex:none; width:96px; height:108px; border:2px solid #c9a44c; overflow:hidden; } #mdl .fo .tx { flex:1; font-size:14px; line-height:1.45; } #mdl .fo .tx b.n { font:700 18px 'Cinzel',Georgia,serif; color:#f2dfae; } #mdl .fo .bts { flex:none; width:200px; display:flex; flex-direction:column; gap:8px; } #mdl .fo .bts button { white-space:normal; } #mdl .fo .bts small { color:#ff9a7a; line-height:1.3; }
  #lvl { z-index:200 !important; }
  #mdl .suc { display:flex; gap:12px; flex-wrap:wrap; margin-top:8px; } #mdl .suc .s { width:112px; text-align:center; cursor:pointer; border:2px solid #5a4220; padding:6px; background:#1c120a; } #mdl .suc .s.on { border-color:#ffd56b; background:#3a260e; } #mdl .suc .rt { width:84px; height:94px; margin:0 auto 4px; overflow:hidden; } #mdl .suc small { display:block; } #mdl .ln button.on { background:linear-gradient(#a8721c,#5a3a0a); }
  @media (max-width:700px) { #mdl .cols { grid-template-columns:1fr; } }`;
  document.head.appendChild(st);

  const fechar = () => { mdl.style.backgroundImage = ''; M.fechar(); };

  /* ================= visita ================= */
  UI.rotuloVisita = function (id) {
    const r = CC.relacaoAtual();
    return !r || r.com !== id ? 'Visitar' : r.firme ? '♥ Relacionamento' : 'Visitar · ' + r.sucessos + ' de ' + CC.REL.sucessos;
  };
  UI.telaVisita = function (id, res) {
    const x = elen(id), r = CC.relacaoAtual(), meu = r && r.com === id ? r : null, p = CC.ELENCO.find(e => e.principal), u = CC.criarDoElenco(p.id, 0);
    const outra = CC.abandonaAoVisitar(id), imp = CC.impedeVisitar(id), n = meu ? meu.sucessos : 0;
    const volta = () => { fechar(); if (UI.atualizarEstalagem) UI.atualizarEstalagem(); };
    let h = '<h3>' + (meu && meu.firme ? 'Relacionamento com ' : 'Visita a ') + x.nome + '</h3><div class="vis"><div class="rt">' + CC.VIS.retratoE(x) + '</div><div class="tx">' +
      '<div class="marcas">' + '♥'.repeat(Math.min(n, CC.REL.sucessos)) + '<span style="opacity:.35">' + '♡'.repeat(Math.max(0, CC.REL.sucessos - n)) + '</span></div>' + (res ? '<p>' + res.txt + '</p>' + (res.conta ? '<div class="conta2">' + res.conta + ' — ' + (res.ok ? 'sucesso' : 'falha') + '.</div>' : '') : '');
    if (meu && meu.firme) h += '<p>Fora de combate, os dois trocam dinheiro e qualquer equipamento pela Ficha. Em combate, a até 3 m um do outro, cada um soma +1 no ataque e +5% nas resistências. Se um dos dois morrer, o outro sofre −2 no ataque e −10% nas resistências por ' + CC.REL.dias + ' dias ou até a ressurreição.</p>';
    else if (!res) h += '<p>' + p.nome + ' escolhe como se aproximar e faz um teste contra CD ' + CC.REL.cd + '. Cinco sucessos, em qualquer número de visitas, firmam o relacionamento. A falha não tira os sucessos já obtidos.</p>';
    h += '</div></div>';
    if (!imp && !res) h += (outra ? '<div class="av">Esta visita encerra o relacionamento com ' + outra.nome + ', e o que já foi construído com ' + (outra.sexo === 'F' ? 'ela' : 'ele') + ' se perde.</div>' : '') +
      CC.REL.pericias.map(k => '<div class="ln"><span><b>' + k + '</b> <small>bônus ' + sinal(CC.bonusPericia(u, k)) + (CC.treinada(u, k) ? ' · treinado' : '') + '</small></span><button data-p="' + k + '">' + (outra ? 'Visitar mesmo assim' : 'Tentar') + '</button></div>').join('');
    else if (imp && !res && !(meu && meu.firme)) h += '<div class="av">' + imp + '</div>';
    h += '<div class="rod">' + (meu ? '<button data-fim>Terminar relacionamento</button>' : '') + '<button data-x>Sair</button></div>';
    M.abrir(h);
    M.liga('[data-p]', b => { const v = CC.visitar(id, b.dataset.p); som(v.ok ? 'cura' : 'falha'); UI.telaVisita(id, v); });
    M.liga('[data-x]', volta);
    M.liga('[data-fim]', () => {
      M.abrir('<h3>Terminar relacionamento</h3><p>O relacionamento com ' + x.nome + ' termina, e os sucessos obtidos se perdem.</p><div class="rod"><button data-s>Terminar</button><button data-n>Voltar</button></div>');
      M.liga('[data-n]', () => UI.telaVisita(id)); M.liga('[data-s]', () => { CC.terminarRelacao(); volta(); });
    });
  };

  /* ================= domínio no mapa ================= */
  UI.torrePino = x => '<path d="M-7 -28h3.4v2.6h2v-2.6h3.2v2.6h2v-2.6H7v6.4l-2 1.8v8.2H-5v-8.2l-2 -1.8z" fill="' + (x.tipo ? '#f3e3b4' : '#9fb2c8') + '" style="pointer-events:none"/>';
  const nomeTipo = x => x.tipo ? CC.CONSTRUCOES[x.tipo].nome : 'Em obras';
  const obraTxt = x => x.obra ? 'Obra: ' + CC.CONSTRUCOES[x.obra.para].nome + ', pronta em ' + Math.max(1, x.obra.ate - CC.dia) + ' dia(s)' : '';
  const temVista = (id) => CC.dominioDe(id);
  // Painel da lista de aventuras. Devolve true quando o ponto é um domínio e as aventuras não aparecem.
  UI.painelDominio = function (p, lista, tit, sub) {
    const x = temVista(p.id), aqui = CC.local === p.id, dv = document.createElement('div'); dv.className = 'domP';
    if (!x) {
      if (!CC.concluidas[p.id] || p.livre || p.bioma === 'mar') return false;
      const imp = CC.impedeConverter(p.id);
      dv.innerHTML = '<button class="bt" data-c>Converter em domínio · ' + mo(CC.custoObra(p.id)) + '</button>';
      dv.querySelector('[data-c]').onclick = () => telaConverter(p, imp);
      lista.appendChild(dv); return false;
    }
    tit.textContent = x.nome;
    sub.textContent = 'Domínio do grupo. ' + (aqui ? 'O grupo está aqui.' : CC.bloqueioDeViagem(p.id) || 'A ' + CC.diasAte(p.id) + ' dia(s) de trilha daqui.');
    const ln = (a, b) => '<div class="ln"><span>' + a + '</span><span>' + b + '</span></div>';
    dv.innerHTML = ln('Construção', nomeTipo(x)) + (x.obra ? '<div class="av" style="color:#e0b860">' + obraTxt(x) + '.</div>' : '') +
      (x.tipo ? ln('Cofre', mo(x.cofre)) + ln('Habitantes', x.hab.toLocaleString('pt-BR')) + ln('Aventureiros', CC.ocupados(p.id) + ' de ' + CC.lugaresGente(p.id)) + ln('Ajudantes', x.ajud.length + ' de ' + CC.lugaresAjud(p.id)) + (CC.garantirOfertas(p.id), ln('À procura de serviço', genteDe(p.id, x).length || 'ninguém')) : '') +
      (x.divida ? '<div class="av">Dívida de ' + mo(x.divida) + '. O domínio se perde em ' + (CC.DOM.diasDivida - x.diasDivida) + ' dia(s).</div>' : '') +
      '<button class="bt verm" data-ir' + (CC.bloqueioDeViagem(p.id) ? ' disabled' : '') + '>' + (aqui ? (x.tipo ? 'Entrar no domínio' : 'Ver a obra') : 'Viajar até o domínio') + '</button>';
    dv.querySelector('[data-ir]').onclick = () => UI.viagem(p.id, () => { UI.atualizarMapa(); UI.listaAventuras(); UI.telaDominio(p.id); });
    lista.appendChild(dv); return true;
  };
  function telaConverter(p, imp) {
    const c = CC.custoObra(p.id), n = CC.prazoObra(p.id), k = CC.CONSTRUCOES.casaforte, longe = CC.local !== p.id;
    M.abrir('<h3>Converter em domínio</h3><p style="font-size:16px;line-height:1.5">O grupo ergue uma ' + k.nome + ' no lugar da aventura “' + p.nome + '” e passa a governar a terra em volta. A obra custa ' + mo(c) + ', paga em partes iguais pelo grupo, e leva ' + n + ' dias.' + (c > k.custo ? ' O preço e o prazo incluem os 50% a mais do terreno difícil.' : '') + '</p>' +
      '<p style="font-size:16px;line-height:1.5">Enquanto o domínio existir, a aventura deste lugar não pode ser jogada. Depois de pronta, a construção gasta ' + mo(Math.round(CC.precoConstrucao(p.id, 'casaforte') * .1 / 365 + k.guarnicao * 1.5)) + ' por dia, tirados do cofre dela. O domínio se perde com ' + CC.DOM.diasDivida + ' dias seguidos de dívida ou numa invasão sem defesa bastante.</p>' +
      (imp ? '<div class="av">' + imp + '</div>' : '') + '<div class="rod">' + (longe && !CC.bloqueioDeViagem(p.id) ? '<button data-v>Viajar até lá</button>' : '') + '<button data-s' + (imp ? ' disabled' : '') + '>Construir</button><button data-x>Voltar</button></div>');
    M.liga('[data-x]', fechar);
    M.liga('[data-v]', () => UI.viagem(p.id, () => { UI.atualizarMapa(); UI.listaAventuras(); telaConverter(p, CC.impedeConverter(p.id)); }));
    M.liga('[data-s]', () => { const r = CC.converterEmDominio(p.id); som(r.ok ? 'moeda' : 'erro'); UI.aventura = null; UI.etapa = null; UI.atualizarMapa(); UI.listaAventuras(); M.aviso('Domínio', r.txt); });
  }
  $('mundo').insertAdjacentHTML('beforeend', '<button id="btnDom">Entrar no domínio</button>');
  UI.botaoDominio = () => { const b = $('btnDom'); if (!b) return; const x = CC.dominioDe(CC.local); b.style.display = x ? 'block' : 'none'; if (x) { b.textContent = x.tipo ? 'Entrar no domínio' : 'Ver a obra'; b.style.bottom = x.tipo ? '92px' : '146px'; } };   // em obras, o grupo ainda acampa
  $('btnDom').onclick = () => UI.telaDominio(CC.local);

  /* ================= administração ================= */
  let aba = 'geral', quem = null, msg = '', ofSel = null;
  const ABAS = [['geral', 'Administração'], ['ofertas', 'Recrutar'], ['cofre', 'Cofre'], ['deposito', 'Equipamento'], ['gente', 'Aventureiros'], ['ajud', 'Ajudantes']];
  const PINT = { planicie: 'campo', floresta: 'floresta', montanha: 'montanha', pantano: 'pantano', litoral: 'praia', deserto: 'deserto', estepe: 'estepe', neve: 'neve', vulcao: 'vulcao' };
  UI.telaDominio = function (id) {
    const x = CC.dominioDe(id); if (!x) return fechar();
    msg = ''; aba = x.tipo ? 'geral' : 'cofre'; tela(id);
  };
  function tela(id) {
    const x = CC.dominioDe(id); if (!x) { fechar(); UI.atualizarMapa(); UI.listaAventuras(); return; }
    const g = grupo(); if (!g.some(e => e.id === quem)) quem = g[0].id;
    if (!x.tipo) aba = 'cofre';   // em obras, só o cofre funciona
    CC.garantirOfertas(id);
    const e = elen(quem), k = CC.CONSTRUCOES[x.tipo], rola = cx.querySelector('.rol') ? cx.querySelector('.rol').scrollTop : 0;
    mdl.dataset.cena = 'dominio'; mdl.style.backgroundImage = 'linear-gradient(#0006,#0009),url(arte/cenas/bat_' + (PINT[CC.terrenoDe(id).t] || 'campo') + '.webp)';
    const sel = () => '<div style="margin:6px 0">Quem do grupo: <select id="dmQ">' + g.map(y => '<option value="' + y.id + '"' + (y.id === quem ? ' selected' : '') + '>' + y.nome + ' (' + (y.ouro || 0) + ' mo)</option>').join('') + '</select></div>';
    const ln = (a, b) => '<div class="ln"><span>' + a + '</span><span>' + b + '</span></div>', vazio = t => '<small>' + t + '</small>';
    let h = '';
    if (aba === 'geral') {
      const base = CC.despesaBase(id, x.tipo), sal = CC.salariosDominio(id), trib = CC.tributoDia(id), prox = CC.proximaConstrucao(id), imp = CC.impedeAmpliar(id);
      h = ln('Construção', nomeTipo(x)) + ln('Habitantes', x.hab.toLocaleString('pt-BR') + ' de até ' + CC.maxHabitantes(id).toLocaleString('pt-BR')) +
        ln('Tributo por dia', trib.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mo (até ' + 2 * base + ' mo)') + ln('Reparos e guarnição (' + k.guarnicao + ' soldados), por dia', base + ' mo') + (sal ? ln('Salário dos ajudantes, por dia', sal + ' mo') : '') +
        ln('Cofre', mo(x.cofre)) + (CC.aposentadosDe(id).length ? '<div class="ln"><span>Dinheiro dos aposentados<br><small>Paga a despesa quando o cofre está vazio. O grupo não pode retirá-lo.</small></span><span>' + mo(CC.reservaDominio(id)) + '</span></div>' : '') + (x.divida ? '<div class="av">Dívida de ' + mo(x.divida) + '. Sem pagamento, o domínio se perde em ' + (CC.DOM.diasDivida - x.diasDivida) + ' dia(s). O dinheiro posto no cofre paga a dívida primeiro.</div>' : '') +
        '<div class="ln"><span><b>Descanso longo</b><br><small>De graça e sem gastar rações. Devolve 1 PV por nível, as magias bloqueadas e os usos diários.</small></span><button data-d>Descansar</button></div>' +
        (x.obra ? ln('<b>' + obraTxt(x) + '</b>', '') : prox ? '<div class="ln"><span><b>Ampliar para ' + CC.CONSTRUCOES[prox].nome + '</b><br><small>' + mo(CC.custoObra(id)) + ', ' + CC.prazoObra(id) + ' dias. Gasta ' + CC.despesaBase(id, prox) + ' mo por dia e abriga ' + CC.CONSTRUCOES[prox].gente + ' aventureiros e ' + CC.CONSTRUCOES[prox].ajud + ' ajudantes. O cofre paga primeiro, e o grupo completa.' + (imp ? '<br><span style="color:#ff9a7a">' + imp + '</span>' : '') + '</small></span><button data-a' + (imp ? ' disabled' : '') + '>Ampliar</button></div>' : '') +
        '<div class="ln"><span>Nome <input type="text" id="dmN" maxlength="40" value="' + esc(x.nome) + '"></span><button data-n>Renomear</button></div>' +
        '<div class="ln"><span><small>Abandonar devolve a aventura ao lugar, sem reembolso.</small></span><button data-b>Abandonar</button></div>';
    } else if (aba === 'ofertas') {
      h = telaOfertas(id, x, e, sel);
    } else if (aba === 'cofre') {
      h = (x.tipo ? '' : '<div class="av" style="color:#e0b860">' + obraTxt(x) + '. Até lá, só o cofre funciona. A despesa diária começa quando ela terminar.</div>') + ln('No cofre', mo(x.cofre)) + (x.divida ? '<div class="av">O depósito paga primeiro a dívida de ' + mo(x.divida) + '.</div>' : '') + g.map(y => '<div class="ln conta"><div class="rt">' + CC.VIS.retratoE(y) + '</div><span class="cresce"><b>' + y.nome + '</b><br><small>Na bolsa: ' + mo(y.ouro || 0) + '</small></span><span style="white-space:nowrap"><input type="number" min="0" step="1" data-v="' + y.id + '" placeholder="tudo" style="width:80px"> <button data-g="' + y.id + '"' + ((y.ouro || 0) < 1 ? ' disabled' : '') + '>Guardar</button> <button data-r="' + y.id + '"' + (x.cofre < 1 ? ' disabled' : '') + '>Retirar</button></span></div>').join('') + vazio('O cofre é comum: qualquer um do grupo retira. Deixe o campo vazio para movimentar tudo.');
    } else if (aba === 'deposito') {
      h = sel() + '<div class="cols"><div><h4>Mochila de ' + e.nome + '</h4><div class="rol">' + (e.inv.map((it, i) => '<div class="ln"><span>' + CC.itemInfo(it).d.nome + '</span><button data-gi="' + i + '">Guardar</button></div>').join('') || vazio('Mochila vazia.')) + '</div></div><div><h4>Depósito</h4><div class="rol">' +
        (x.itens.map((o, i) => '<div class="ln"><span>' + CC.itemInfo(o.id).d.nome + '</span><button data-ri="' + i + '">Retirar</button></div>').join('') || vazio('Nada guardado.')) + '</div></div></div>' + vazio('O que está empunhado ou vestido precisa antes ser removido na Ficha.');
    } else if (aba === 'gente') {
      const lin = (y, bt) => '<div class="ln"><span style="display:flex;gap:10px;align-items:center"><span class="rs">' + CC.VIS.retratoE(y) + '</span><span><b>' + y.nome + '</b><br><small>' + CC.CLASSES[y.classe].nome + ' · nível ' + y.nivel + '</small></span></span>' + bt + '</div>';
      h = '<div class="cols"><div><h4>Grupo (' + g.length + ' de 4)</h4>' + g.map(y => lin(y, y.principal ? '<button data-ap>Aposentar</button>' : '<button data-dx="' + y.id + '"' + (CC.ocupados(id) >= CC.lugaresGente(id) ? ' disabled' : '') + '>Deixar</button>')).join('') + '</div><div><h4>No domínio (' + CC.ocupados(id) + ' de ' + CC.lugaresGente(id) + ')</h4>' +
        (x.pessoas.map(elen).map(y => lin(y, '<span style="text-align:right">' + (CC.nivelPendente(y) > 0 ? '<button data-nv="' + y.id + '">Subir de nível</button> ' : '') + (y.aposentado ? '<small>aposentad' + (y.sexo === 'F' ? 'a' : 'o') + (CC.parDe(y.id) ? ' ♥' : '') + '</small>' : '<button data-bx="' + y.id + '"' + (g.length >= 4 ? ' disabled' : '') + '>Levar</button>') + '</span>')).join('') || vazio('Ninguém.')) + '</div></div>' + vazio('Quem fica leva consigo equipamento, dinheiro e ajudantes, defende o domínio nas invasões e descansa todos os dias. Se o domínio cair, morre sem ressurreição. O personagem principal só fica se for aposentado: outro assume o grupo, e ele não volta mais.');
    } else {
      const lin = (a, bt) => '<div class="ln"><span><b>' + a.nome + '</b><br><small>PV ' + a.pv + '/' + CC.AJUDANTES[a.tipo].pv + ' · ' + (CC.AJUDANTES[a.tipo].salario || 0) + ' mo por dia</small></span>' + bt + '</div>';
      h = sel() + '<div class="cols"><div><h4>A serviço de ' + e.nome + ' (' + (e.ajudantes || []).length + ' de ' + CC.maxAjudantes(e) + ')</h4>' + ((e.ajudantes || []).map(a => lin(a, '<button data-ga="' + a.id + '">Deixar</button>')).join('') || vazio('Nenhum.')) + '</div><div><h4>No domínio (' + x.ajud.length + ' de ' + CC.lugaresAjud(id) + ')</h4>' + (x.ajud.map(a => lin(a, '<button data-ra="' + a.id + '">Levar</button>')).join('') || vazio('Nenhum.')) + '</div></div>' + vazio('O cofre do domínio paga o salário dos ajudantes que ficam.');
    }
    M.abrir('<h3>' + esc(x.nome) + ' <small style="font-size:15px">' + nomeTipo(x) + '</small></h3><div class="abas">' + ABAS.filter(([a]) => x.tipo || a === 'cofre').map(([a, n]) => '<button data-aba="' + a + '" class="' + (a === aba ? 'on' : '') + '">' + n + '</button>').join('') + '</div>' + h + '<div class="msg">' + msg + '</div><div class="rod"><button data-x>Sair</button></div>');
    const faz = t => { msg = typeof t === 'string' ? t : t.txt; tela(id); };
    if (aba === 'ofertas') ligarOfertas(id, faz);
    const campo = (y, tudo) => { const v = cx.querySelector('[data-v="' + y + '"]').value.trim(); return v === '' ? tudo : v; };
    if ($('dmQ')) $('dmQ').onchange = () => { quem = $('dmQ').value; msg = ''; tela(id); };
    cx.querySelectorAll('.rol').forEach(r => { r.scrollTop = rola; });
    M.liga('[data-aba]', b => { aba = b.dataset.aba; msg = ''; tela(id); });
    M.liga('[data-x]', () => { fechar(); UI.atualizarMapa(); UI.listaAventuras(); });
    M.liga('[data-d]', () => { const r = CC.descansarNoDominio(id); fechar(); UI.atualizarMapa(); UI.listaAventuras(); M.aviso('Descanso longo', r.txt); });
    M.liga('[data-a]', () => { som('moeda'); faz(CC.ampliarDominio(id)); });
    M.liga('[data-n]', () => { const v = $('dmN').value.trim(); if (v) x.nome = v; msg = ''; tela(id); });
    M.liga('[data-b]', () => { const imp = CC.impedeAbandonar(id); if (imp) return faz(imp);
      M.abrir('<h3>Abandonar ' + esc(x.nome) + '</h3><p>O grupo perde a construção, sem reembolso, e a aventura volta ao lugar.</p><div class="rod"><button data-s>Abandonar</button><button data-v>Voltar</button></div>');
      M.liga('[data-v]', () => tela(id)); M.liga('[data-s]', () => { const r = CC.abandonarDominio(id); fechar(); UI.atualizarMapa(); UI.listaAventuras(); M.aviso('Domínio', r.txt); }); });
    M.liga('[data-g]', b => { som('moeda'); faz(CC.guardarOuro(id, b.dataset.g, campo(b.dataset.g, elen(b.dataset.g).ouro || 0))); });
    M.liga('[data-r]', b => { som('moeda'); faz(CC.retirarOuro(id, b.dataset.r, campo(b.dataset.r, x.cofre))); });
    M.liga('[data-gi]', b => faz(CC.guardarItemDominio(id, quem, e.inv[+b.dataset.gi])));
    M.liga('[data-ri]', b => faz(CC.retirarItemDominio(id, quem, +b.dataset.ri)));
    M.liga('[data-dx]', b => faz(CC.deixarNoDominio(id, b.dataset.dx)));
    M.liga('[data-ap]', () => telaAposentar(id));
    M.liga('[data-nv]', b => UI.abrirNivel(elen(b.dataset.nv), t => faz(t)));
    M.liga('[data-bx]', b => faz(CC.buscarNoDominio(id, b.dataset.bx)));
    M.liga('[data-ga]', b => faz(CC.guardarAjudanteDominio(id, quem, b.dataset.ga)));
    M.liga('[data-ra]', b => faz(CC.retirarAjudanteDominio(id, quem, b.dataset.ra)));
  }

  /* ---------- aposentadoria do personagem principal ---------- */
  function telaAposentar(id, modo, novo) {
    const x = CC.dominioDe(id), p = grupo().find(e => e.principal), par = CC.parDoPrincipal(), junto = CC.parPresente(id), F = p.sexo === 'F', r = CC.relacaoAtual();
    if (par && !junto) modo = 'terminar';
    if (novo && !CC.sucessores(id, modo).some(e => e.id === novo)) novo = null;
    const falta = par && !modo, l = falta ? [] : CC.sucessores(id, modo), imp = CC.impedeAposentar(id, modo, novo);
    const op = (m, t, s, off) => '<div class="ln"><span><b>' + t + '</b><br><small>' + s + '</small></span><button data-m="' + m + '" class="' + (modo === m ? 'on' : '') + '"' + (off ? ' disabled' : '') + '>' + (modo === m ? 'Escolhido' : 'Escolher') + '</button></div>';
    M.abrir('<h3>Aposentar ' + p.nome + '</h3><div class="vis"><div class="rt">' + CC.VIS.retratoE(p) + '</div><div class="tx">' + p.nome + ' passa a viver neste domínio, com o equipamento, o dinheiro e os ajudantes que tiver. O dinheiro paga a despesa do domínio quando o cofre estiver vazio. Daqui em diante, ' + (F ? 'ela' : 'ele') + ' só luta para defender este domínio. <b>Não volta mais ao grupo.</b>' +
      (r && !r.firme ? ' A aproximação com ' + elen(r.com).nome + ' termina.' : '') + '<br><small>Antes de confirmar, deixe no cofre e no depósito o que o grupo vai precisar.</small></div></div>' +
      (par ? '<h4>Relacionamento com ' + par.nome + '</h4>' + op('juntos', 'Os dois se aposentam', junto ? par.nome + ' também fica e não volta ao grupo.' : par.nome + (par.morto ? ' está sem vida.' : ' não está aqui.'), !junto) + op('terminar', 'Terminar o relacionamento', p.nome + ' fica, e ' + par.nome + ' continua ' + (junto ? 'à disposição do grupo.' : 'como está.')) : '') +
      (l.length ? '<h4>Quem assume o grupo</h4><div class="suc">' + l.map(e => '<div class="s' + (e.id === novo ? ' on' : '') + '" data-s="' + e.id + '"><div class="rt">' + CC.VIS.retratoE(e) + '</div><b>' + e.nome + '</b><small>' + CC.CLASSES[e.classe].nome + ' · nível ' + e.nivel + (x.pessoas.includes(e.id) ? '<br>vive no domínio' : '') + '</small></div>').join('') + '</div>' : '') +
      (imp ? '<div class="av">' + imp + '</div>' : '') + '<div class="rod"><button data-ok' + (imp ? ' disabled' : '') + '>Aposentar</button><button data-v>Voltar</button></div>');
    M.liga('[data-m]', b => telaAposentar(id, b.dataset.m, novo));
    M.liga('[data-s]', b => telaAposentar(id, modo, b.dataset.s));
    M.liga('[data-v]', () => tela(id));
    M.liga('[data-ok]', () => { const v = CC.aposentar(id, modo, novo); som(v.ok ? 'cura' : 'erro'); if (v.ok) { quem = novo; CC.salvar(); UI.atualizarMapa(); } msg = v.txt; tela(id); });
  }

  /* ---------- aba Recrutar: quem oferece serviço fica de pé no pátio ---------- */
  const cenaPatio = id => 'arte/cenas/bat_' + (PINT[CC.terrenoDe(id).t] || 'campo') + '.webp';
  const genteDe = (id, x) => CC.ofertasDe(id).map(o => ({ k: o.id, e: o })).concat((x.ofertas || []).map(c => ({ k: c.id, c })));
  function telaOfertas(id, x, e, sel) {
    const l = genteDe(id, x), k = CC.CONSTRUCOES[x.tipo], nota = '<small>' + 'A cada batalha vencida, outras pessoas aparecem no lugar de quem não foi contratado. ' + k.nome + ': ' + k.ofG + ' aventureiros' + (k.ofA ? ' e ' + k.ofA + ' ajudante' + (k.ofA > 1 ? 's' : '') : '') + '.' + (k.ofA ? '' : ' Ajudantes só procuram serviço a partir da Torre de pedra.') + '</small>';
    if (!l.length) return '<p style="font-size:16px">Ninguém mais procura serviço por enquanto.</p>' + nota;
    if (!l.some(y => y.k === ofSel)) ofSel = l[0].k;
    const s = l.find(y => y.k === ofSel), bt = (onde, rot, imp) => '<button data-of="' + onde + '"' + (imp ? ' disabled' : '') + '>' + rot + '</button>' + (imp ? '<small>' + imp + '</small>' : '');
    let f;
    if (s.e) {
      const u = CC.criarDoElenco(s.e.id, 0), c = CC.custoContratacao(s.e), a = CC.ARMAS[u.equip.arma], atq = CC.bonusAtaque(u, a, a.cat === 'disparo' ? 'disparo' : 'corpo'), pr = c ? ' (' + c + ' mo)' : ' (grátis)';
      f = '<div class="rt">' + CC.VIS.retratoE(s.e) + '</div><div class="tx"><b class="n">' + s.e.nome + '</b> · ' + CC.CLASSES[s.e.classe].nome + ' · nível ' + s.e.nivel + '<br>' + CC.ATR.map(z => z.toUpperCase() + ' ' + u.attr[z]).join(' · ') +
        '<br>PV ' + u.pvMax + ' · CA ' + u.caBase + ' · Ataque ' + sinal(atq) + ', ' + a.nome + ' ' + a.dano + '<br>' + UI.resumoHab(s.e) + '</div><div class="bts">' + bt('grupo', 'Levar no grupo' + pr, CC.impedeRecrutar(id, s.k, 'grupo')) + bt('dominio', 'Deixar no domínio' + pr, CC.impedeRecrutar(id, s.k, 'dominio')) + '</div>';
    } else {
      const t = CC.AJUDANTES[s.c.tipo], bn = CC.bonusPericia(CC.criarDoElenco(e.id, 0), 'Persuasão'), pr = ' (' + t.salario + ' mo por dia)';
      f = '<div class="rt">' + CC.VIS.ret(CC.VIS.ajudante(s.c.tipo, s.c.nome)[0]) + '</div><div class="tx"><b class="n">' + s.c.nome + '</b> · ' + t.nome + '<br>PV ' + t.pv + ' · CA ' + t.ca + ' · Ataque ' + sinal(t.atq) + ', ' + t.arma + ' ' + t.dano + '<br>' + t.nota + '<br>Para aceitar, exige um teste de Persuasão (' + sinal(bn) + ') contra CD 10.' + sel() + '</div><div class="bts">' +
        bt('grupo', 'A serviço de ' + e.nome + pr, CC.impedeAjudanteOferta(id, e.id, s.k, 'grupo')) + bt('dominio', 'No domínio' + pr, CC.impedeAjudanteOferta(id, e.id, s.k, 'dominio')) + '</div>';
    }
    return '<div class="patio"></div><div class="fo">' + f + '</div>' + nota;
  }
  function ligarOfertas(id, faz) {
    const x = CC.dominioDe(id), l = genteDe(id, x), p = cx.querySelector('.patio'), s = l.find(y => y.k === ofSel); if (!p) return;
    p.style.backgroundImage = 'linear-gradient(#0000 55%,#0008),url(' + cenaPatio(id) + ')'; const H = p.clientHeight || 230;
    l.forEach((y, i) => {
      const o = document.createElement('div'), m = y.e ? CC.VIS.heroiE(y.e) : CC.VIS.ajudante(y.c.tipo, y.c.nome)[0], fg = document.createElement('div');
      o.className = 'of' + (y.k === ofSel ? ' sel' : ''); o.style.left = (100 * (i + .5) / l.length) + '%'; o.style.bottom = '10px'; o.style.height = (H - 14) + 'px'; o.dataset.k = y.k;
      fg.className = 'fg'; fg.appendChild(CC.VIS.figura(m, H * .74 * Math.min(1.12, (CC.VIS.alturaM(m) || 1.75) / 1.85), { dir: i < l.length / 2 ? 1 : -1 })); o.appendChild(fg);
      o.insertAdjacentHTML('beforeend', '<div class="nm">' + (y.e || y.c).nome + '<small>' + (y.e ? CC.CLASSES[y.e.classe].nome + ' · nív. ' + y.e.nivel : CC.AJUDANTES[y.c.tipo].nome) + '</small></div>');
      o.onclick = () => { ofSel = y.k; faz(''); }; p.appendChild(o);
    });
    M.liga('[data-of]', b => { const r = s.e ? CC.recrutarNoDominio(id, s.k, b.dataset.of) : CC.contratarOferta(id, quem, s.k, b.dataset.of); som(r.ok ? 'moeda' : 'erro'); faz(r); });
  }

  /* ================= avisos e invasões ================= */
  function invadir(id) {
    const x = CC.dominioDe(id); if (!x || !x.tipo) { CC.invasoes = CC.invasoes.filter(y => y !== id); return; }
    const bando = CC.bandoInvasor(id), df = CC.defensores(id), volta = !!CC.cidadeAtual();
    M.abrir('<h3>Invasão em ' + esc(x.nome) + '</h3><p style="font-size:16px;line-height:1.5">Um bando ataca o domínio: ' + CC.nomeBando(bando) + '.</p>' +
      '<div class="ln"><span>Aventureiros na defesa</span><span>' + (df.g.map(e => e.nome).join(', ') || 'nenhum') + '</span></div><div class="ln"><span>Ajudantes</span><span>' + (df.ajud.map(a => a.nome).join(', ') || 'nenhum') + '</span></div><div class="ln"><span>Guarnição</span><span>' + df.soldados + ' no pátio</span></div>' +
      '<p style="font-size:15px">' + (df.comGrupo ? 'O grupo está no domínio e luta com os defensores.' : 'O grupo está longe. Lutam só os que ficaram no domínio.') + ' Não há fuga. Se os defensores caírem, o domínio se perde com tudo o que guarda.</p><div class="rod"><button data-l>Defender</button></div>');
    M.liga('[data-l]', () => {
      fechar(); UI.ponto = null; UI.etapa = null;
      UI.aventura = { encontro: true, nome: 'Invasão', nova: () => CC.batalhaDominio(id, bando) };
      UI.pendente = () => { UI.listaAventuras(); if (volta) { UI.mostrar('cidade'); UI.cidade(); } };
      UI.mostrar('batalha'); UI.novaBatalha();
    });
  }
  const oculto = id => !$(id) || $(id).style.display === 'none' || !$(id).style.display;
  setInterval(() => {
    if (!(CC.avisosMaldicao.length || CC.avisosDominio.length || CC.invasoes.length)) return;
    if (/^(batalha|titulo|selecao)$/.test(UI.telaAtual()) || M.aberto() || UI.pendente || UI.andando || CC.viagemEmCurso() || !oculto('guilda') || !oculto('fichaG') || !oculto('desfecho') || !oculto('lvl')) return;
    if (CC.avisosMaldicao.length) return M.aviso(CC.avisosMaldicao.length > 1 ? 'Maldições' : 'Maldição', CC.avisosMaldicao.splice(0).map(a => '<div style="display:flex;gap:14px;align-items:flex-start;margin:6px 0 12px"><div style="flex:none;width:84px;height:98px;overflow:hidden;border:2px solid #b0402a">' + CC.VIS.retratoE(CC.ELENCO.find(e => e.id === a.id)) + '</div><div style="flex:1">' + a.txt + '</div></div>').join(''));
    if (CC.avisosDominio.length) {
      const t = CC.avisosDominio.splice(0).join('<br><br>');
      if (UI.telaAtual() === 'mundo') { UI.atualizarMapa(); UI.listaAventuras(); }
      return M.aviso('Notícias do domínio', t);
    }
    invadir(CC.invasoes[0]);
  }, 350);
})();
