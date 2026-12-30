/* Telas das magias usadas antes da batalha e da escolha de magia no lugar de uma retirada. */
(function () {
  'use strict';
  const UI = window.UI, $ = id => document.getElementById(id), M = UI.modal;
  const grupo = () => CC.grupoIds.map(id => CC.ELENCO.find(e => e.id === id)).filter(e => e && !e.morto);
  const sel = (id, lista) => '<select id="' + id + '">' + lista.map(x => '<option value="' + x[0] + '">' + x[1] + '</option>').join('') + '</select>';
  const quem = (id, l) => sel(id, l.map(e => [e.id, e.nome]));

  // O que se ouve num ponto adiante: as criaturas e, com 3 sucessos, também quem acudiria a um barulho.
  UI.escutar = function (id, bat, porta) {
    const r = CC.conjurarFora(id, 'ouvido_distante');
    if (!r.ok || r.falhou) return r.txt;
    let t = r.txt + '<br><b>Adiante:</b> ' + CC.contarInimigos(bat.nova()) + '.';
    if (porta && r.s >= 3) {
      const lista = g => CC.lerGrupo(g).reduce((o, x) => { const n = CC.mon(x.id).nome; o[n] = (o[n] || 0) + 1; return o; }, {});
      const txt = g => g ? Object.entries(lista(g)).map(([n, v]) => v + ' × ' + n).join(', ') : 'ninguém';
      t += '<br><b>Acodem a um estrondo:</b> ' + txt(porta.mais) + '. <b>A muitos golpes:</b> ' + txt(porta.muitos) + '.';
    }
    return t;
  };

  UI.magiasNaPorta = function (tentou, ouviu) {
    let h = '';
    const des = CC.quemConjura('destrancar'), ouv = CC.quemConjura('ouvido_distante');
    if (!tentou && des.length) h += '<div class="ln"><span><b>Destrancar</b><br><small>Magia. Com 2 sucessos abre a fechadura, sem barulho.</small><br>' + quem('ptDes', des) + '</span><button data-destr>Conjurar</button></div>';
    if (!ouviu && ouv.length) h += '<div class="ln"><span><b>Ouvido Distante</b><br><small>Magia. Escutar o que há do outro lado.</small><br>' + quem('ptOuv', ouv) + '</span><button data-ouvir>Conjurar</button></div>';
    return h + (ouviu ? '<div class="teste">' + ouviu + '</div>' : '');
  };

  /* ---------- situações ---------- */
  UI.magiasNaSituacao = function (ev, tentou) {
    const linha = (m, titulo, desc, l) => '<div class="ln"><span><b>' + titulo + '</b><br><small>' + desc + '</small><br>' + quem('ms_' + m, l) + '</span><button data-mgs="' + m + '">' + (m === 'rosto' ? 'Usar' : 'Conjurar') + '</button></div>';
    let h = '';
    const det = CC.quemConjura('detectar_pensamentos'), dis = CC.quemConjura('disfarce_ilusorio'), ros = CC.quemTemRosto();
    if (!tentou.detectar_pensamentos && CC.temTesteDeCarisma(ev) && det.length) h += linha('detectar_pensamentos', 'Detectar Pensamentos', 'Magia. Vantagem nos testes de Carisma desta situação.', det);
    if (ev.social && !tentou.disfarce_ilusorio && dis.length) h += linha('disfarce_ilusorio', 'Disfarce Ilusório', 'Magia. Sair sem perda e sem recompensa.', dis);
    if (ev.social && ros.length) h += linha('rosto', 'Rosto Emprestado', 'Uma vez por dia. Sair sem perda e sem recompensa.', ros);
    return h;
  };

  /* ---------- preparativos ---------- */
  // ctx: {ponto, porta, somenteBanir}. Sem nenhuma magia aplicável, segue direto.
  UI.preparativos = function (bat, prep, ctx, depois) {
    const previa = bat.nova(), feito = {}, saida = [];
    const espiritos = () => previa.unidades.filter(u => !u.pj && u.lado !== 'a' && CC.ehEspirito(u) && !(prep.banidos || []).includes(u.nome) && !(u.hab && u.hab.invisivel));
    const terreno = ctx.ponto && CC.terrenoDe(ctx.ponto.id).t;
    const aCeu = !!ctx.ponto && CC.aCeuAberto(bat.id) && !(bat.cena && bat.cena.bioma === 'mar');
    const LISTA = [
      { id: 'olho_enviado', d: 'Ver o que há adiante e descobrir tocaias. O que é invisível continua invisível.', vale: () => !ctx.somenteBanir },
      { id: 'ouvido_distante', d: 'Escutar o que há adiante.', vale: () => !ctx.somenteBanir && !ctx.porta },
      { id: 'acalmar_a_tempestade', d: 'Ritual de 10 minutos. Encerra chuva forte, vento forte e tempestade.', vale: () => !ctx.somenteBanir && CC.climaCalmavel(prep.clima) },
      { id: 'afastar_a_praga', d: 'Ritual de 10 minutos. Com 2 sucessos, todo o grupo fica imune a doenças nesta batalha.', vale: () => !ctx.somenteBanir },
      { id: 'chamar_os_animais', d: 'Ritual de 10 minutos. Um animal da região, de até 4 DV, luta nesta batalha. Com 3 sucessos, você escolhe a espécie.', vale: () => !ctx.somenteBanir && aCeu && CC.animaisDe(terreno).length > 0 },
      { id: 'banir', d: 'Ritual de 10 minutos. Um Espírito presente é mandado embora antes da luta.', vale: () => espiritos().length > 0 }
    ];
    const opcoes = () => LISTA.filter(s => feito[s.id] || (s.vale() && CC.quemConjura(s.id).length));
    if (!opcoes().length) return depois();
    let escolhaAnimal = null;
    const tela = () => {
      let h = '<h3>Antes da batalha</h3>' + (prep.clima && prep.clima !== 'bom' ? '<div class="teste">' + CC.CLIMAS[prep.clima].icone + ' ' + CC.CLIMAS[prep.clima].nome + '</div>' : '');
      for (const s of opcoes()) {
        const mg = CC.MAGIAS[s.id];
        if (feito[s.id]) continue;
        const custo = id => CC.custoConjurarCidade(id, s.id);
        const l = CC.quemConjura(s.id);
        h += '<div class="ln"><span><b>' + mg.nome + '</b><br><small>' + s.d + (mg.longa && mg.ing ? (custo(l[0].id) ? ' Ingredientes: ' + custo(l[0].id) + ' mo.' : ' Usa os ingredientes da bolsa.') : '') + '</small><br>' + quem('pq_' + s.id, l) +
          (s.id === 'banir' ? ' ' + sel('pbAlvo', espiritos().map(u => [u.nome, u.nome])) : '') + '</span><button data-prep="' + s.id + '">Conjurar</button></div>';
      }
      if (escolhaAnimal) h += '<div class="ln"><span><b>Que animal atende?</b><br>' + sel('paEsp', CC.animaisDe(terreno).map(m => [m.id, m.nome + ' (DV ' + m.dv + ')'])) + '</span><button data-animal>Chamar</button></div>';
      h += saida.map(t => '<div class="efeito">' + t + '</div>').join('') + '<div class="rod"><button data-seguir' + (escolhaAnimal ? ' disabled' : '') + '>Ir para a batalha</button></div>';
      M.abrir(h);
      M.liga('[data-prep]', b => {
        const m = b.dataset.prep, id = $('pq_' + m).value, alvo = m === 'banir' ? $('pbAlvo').value : null;
        feito[m] = true;
        if (m === 'ouvido_distante') { saida.push(UI.escutar(id, prep.bat || bat, null)); return tela(); }
        const r = CC.conjurarFora(id, m); let t = r.txt;
        if (r.ok && !r.falhou) {
          if (m === 'olho_enviado') {
            prep.olho = true;
            const tocaia = CC.contarInimigos(previa, u => u.hab && (u.hab.emboscador || u.hab.furtiva || u.hab.camuflagem) && !u.hab.invisivel);
            t += '<br><b>Adiante:</b> ' + CC.contarInimigos(previa, u => !(u.hab && u.hab.invisivel)) + '.' + (tocaia === 'nada' ? '' : '<br><b>De tocaia, já descobertos:</b> ' + tocaia + '.');
          }
          if (m === 'acalmar_a_tempestade') prep.clima = 'bom';
          if (m === 'afastar_a_praga') prep.praga = true;
          if (m === 'banir') prep.banidos = (prep.banidos || []).concat([alvo]);
          if (m === 'chamar_os_animais') {
            const l = CC.animaisDe(terreno);
            if (r.s >= 3) escolhaAnimal = id;
            else { const a = l[Math.floor(Math.random() * l.length)]; prep.aliados = [{ def: a.id, patrao: id }]; t += '<br>Atende: <b>' + a.nome + '</b>.'; }
          }
        }
        saida.push(t); tela();
      });
      M.liga('[data-animal]', () => { const a = $('paEsp').value; prep.aliados = [{ def: a, patrao: escolhaAnimal }]; escolhaAnimal = null; saida.push('Atende: <b>' + CC.mon(a).nome + '</b>.'); tela(); });
      M.liga('[data-seguir]', () => { M.fechar(); depois(); });
    };
    tela();
  };

  // Encontros fora das aventuras: só há tempo para banir.
  const lutarB = UI.lutar;
  UI.lutar = function (nova, clima, depois, av) {
    const prep = { clima };
    if (!CC.quemConjura('banir').length || !nova().unidades.some(u => !u.pj && u.lado !== 'a' && CC.ehEspirito(u))) return lutarB.apply(this, arguments);
    UI.preparativos({ id: '', nova }, prep, { somenteBanir: true }, () => lutarB.call(this, CC.prepararBatalha({ nova }, prep).nova, prep.clima, depois, av));
  };

  /* ---------- magia no lugar de uma que saiu do jogo ---------- */
  let adiado = false;
  function telaTroca() {
    const e = CC.trocasPendentes()[0]; if (!e) return M.fechar();
    const pool = CC.POOL_MAGIA[e.classe]().filter(m => !(e.magias || []).includes(m));
    M.abrir('<h3>Magia no lugar da que saiu do jogo</h3><p class="hist">' + e.nome + ' conhecia magia que foi retirada. Escolhe ' + e.magiasPerdidas + ' no lugar.</p>' +
      pool.map(m => { const mg = CC.MAGIAS[m]; return '<div class="ln"><span><b' + (CC.magiaSemEfeito(m) ? ' class="semef"' : '') + '>' + mg.nome + '</b><br><small>' + (CC.DADOS_MAGIA[m] ? CC.DADOS_MAGIA[m].texto : mg.desc) + '</small></span><button data-troca="' + m + '">Escolher</button></div>'; }).join('') +
      '<div class="rod"><button data-depois>Depois</button></div>');
    M.liga('[data-troca]', b => { CC.reporMagia(e.id, b.dataset.troca); telaTroca(); });
    M.liga('[data-depois]', () => { adiado = true; M.fechar(); });
  }
  setInterval(() => {
    if (!adiado && UI.telaAtual() === 'cidade' && CC.trocasPendentes().length && !M.aberto()) telaTroca();
  }, 500);
})();
