/* Telas da jornada: situações que pedem perícia, a porta antes da batalha e o clima sobre o campo. */
(function () {
  'use strict';
  const UI = window.UI, $ = id => document.getElementById(id), M = UI.modal;
  const grupo = () => CC.grupoIds.map(id => CC.ELENCO.find(e => e.id === id)).filter(e => e && !e.morto);
  const sinal = n => (n >= 0 ? '+' : '') + n;

  const estilo = document.createElement('style');
  estilo.textContent = `
  #mdl .hist { font-size:16px; line-height:1.55; } #mdl .teste { margin:10px 0; font-size:15px; color:#e0b860; } #mdl .efeito { margin:4px 0; font-size:15px; }
  #climaFx { position:absolute; inset:0; pointer-events:none; display:none; }
  #climaFx.chuva, #climaFx.tempestade { display:block; background:repeating-linear-gradient(104deg, transparent 0 22px, #a9c8ff2b 22px 23px, transparent 23px 47px); animation:chover .45s linear infinite; }
  #climaFx.tempestade { background-color:#0a102040; animation-duration:.3s; }
  #climaFx.vento { display:block; background:repeating-linear-gradient(176deg, transparent 0 60px, #e8dcc01c 60px 62px, transparent 62px 131px); animation:ventar 1.1s linear infinite; }
  #climaFx.nevoa { display:block; background:radial-gradient(ellipse at 50% 50%, #c9d2d61f 0 18%, #c9d2d670 70%); }
  #climaFx.frio { display:block; background:radial-gradient(ellipse at 50% 50%, transparent 40%, #9fd4ff4d); }
  #climaFx.calor { display:block; background:radial-gradient(ellipse at 50% 50%, transparent 40%, #ff7a2a42); }
  @keyframes chover { from { background-position:0 0; } to { background-position:-24px 94px; } } @keyframes ventar { from { background-position:0 0; } to { background-position:260px 18px; } }
  #climaSelo { position:absolute; left:50%; top:12px; transform:translateX(-50%); z-index:4; display:none; padding:5px 14px; background:#1c130de8; border:2px solid #8a6a2f; border-radius:4px; color:#f4e4b6; font:15px Georgia,serif; cursor:help; }`;
  document.head.appendChild(estilo);

  /* ---------- clima sobre o campo de batalha ---------- */
  $('tela').insertAdjacentHTML('afterend', '<div id="climaFx"></div>');
  $('jogo').insertAdjacentHTML('beforeend', '<div id="climaSelo"></div>');
  setInterval(() => {
    const c = UI.telaAtual() === 'batalha' && UI.b && UI.b.clima && UI.b.clima !== 'bom' ? UI.b.clima : '';
    const fx = $('climaFx'), selo = $('climaSelo');
    if (fx.className === c) return;
    fx.className = c; selo.style.display = c ? 'block' : 'none';
    if (c) { selo.textContent = CC.CLIMAS[c].icone + ' ' + CC.CLIMAS[c].nome; selo.title = CC.CLIMAS[c].txt; }
  }, 300);

  /* ---------- combate fora das aventuras ---------- */
  CC.climaDoEncontro = l => l ? CC.sortearClima(l.t === 'neve' ? 'frio' : l.t === 'deserto' || l.t === 'vulcao' ? 'calor' : '', l.t) : 'bom';
  // av: {ponto, etapa}, quando a vitória conta para uma aventura que não está no mapa (as noites de Ostren)
  UI.lutar = function (nova, clima, depois, av) {
    UI.ponto = av ? av.ponto : null; UI.etapa = av ? av.etapa : null;
    UI.aventura = { encontro: true, nova: CC.prepararBatalha({ nova }, { clima }).nova };
    UI.pendente = depois || null;
    UI.mostrar('batalha'); UI.novaBatalha();
  };

  /* ---------- situações ---------- */
  // ctx: {evento, terreno}. depois(houveCombate) é chamada quando tudo termina.
  UI.situacao = function (ctx, depois) {
    CC.emFloresta = !!(ctx.terreno && ctx.terreno.t === 'floresta');
    const ev = CC.evento(ctx.evento), cx = M.cx;
    let quem = null, vantagem = false, aviso = '';
    const tentou = {};
    const tela = () => {
      const g = grupo(); if (!g.some(e => e.id === quem)) quem = g[0].id;
      M.abrir('<h3>' + ev.titulo + '</h3><p class="hist">' + ev.texto + '</p><div' + (ev.ops.some(o => o.p) ? '' : ' hidden') + '>Quem age: <select id="stQuem">' + g.map(e => '<option value="' + e.id + '"' + (e.id === quem ? ' selected' : '') + '>' + e.nome + '</option>').join('') + '</select></div>' +
        UI.magiasNaSituacao(ev, tentou) + (aviso ? '<div class="teste">' + aviso + '</div>' : '') +
        ev.ops.map((o, i) => '<div class="ln"><span><b>' + o.r + '</b>' + (o.p ? '<br><small>' + o.p + ' contra CD ' + o.cd + ' · bônus ' + sinal(CC.bonusNaSituacao(quem, o.p)) + '</small>' : '') + '</span><button data-op="' + i + '"' + (CC.podeEscolher(o) ? '' : ' disabled') + '>Escolher</button></div>').join(''));
      $('stQuem').onchange = () => { quem = $('stQuem').value; tela(); };
      M.liga('[data-op]', b => resultado(+b.dataset.op));
      M.liga('[data-mgs]', b => {
        const m = b.dataset.mgs, id = $('ms_' + m).value; tentou[m] = true;
        if (m === 'rosto') { CC.ELENCO.find(e => e.id === id).rostoUsado = true; return escapar('O Rosto Emprestado muda as feições, e o grupo sai sem ser reconhecido.'); }
        const r = CC.conjurarFora(id, m);
        if (!r.ok || r.falhou) { aviso = r.txt; return tela(); }
        if (m === 'disfarce_ilusorio') return escapar(r.txt);
        vantagem = true; aviso = r.txt; tela();
      });
    };
    const escapar = texto => M.aviso(ev.titulo, texto + ' Não há perda nem recompensa.', () => depois && depois(false));
    const resultado = i => {
      const r = CC.resolverEvento(ctx.evento, i, quem, vantagem), t = r.teste;
      M.abrir('<h3>' + ev.titulo + '</h3>' + (t ? '<div class="teste">' + t.quem + ' testa ' + t.pericia + ': ' + t.total + ' contra CD ' + t.cd + ' — ' + (t.ok ? 'sucesso' : 'falha') + '.</div>' : '') +
        '<p class="hist">' + r.txt + '</p>' + r.linhas.map(l => '<div class="efeito">' + l + '</div>').join('') + '<div class="rod"><button data-ok>' + (r.combate ? 'Lutar' : 'Continuar') + '</button></div>');
      M.liga('[data-ok]', () => {
        M.fechar();
        if (!r.combate) return depois && depois(false);
        const povoado = !ctx.terreno, c = { planta: r.planta || (povoado ? 'rua' : null), terreno: ctx.terreno, titulo: ev.titulo };
        UI.lutar(() => CC.batalhaEvento(r.combate, c), CC.climaDoEvento(c), () => depois && depois(true));
      });
    };
    tela();
  };

  /* ---------- descanso na estalagem ---------- */
  const dormir = $('esDormir').onclick;
  $('esDormir').onclick = () => {
    dormir();
    if (CC.noitePendente >= 0) return UI.noite(CC.noitePendente);
    const id = CC.eventoPendente; if (!id) return; CC.eventoPendente = null;
    UI.situacao({ evento: id }, combate => {
      if (combate) { UI.mostrar('cidade'); UI.cidade(); }
      else if (UI.atualizarEstalagem) UI.atualizarEstalagem();
    });
  };

  // As noites de Ostren: a batalha vem logo depois do descanso longo. Pela manhã, o grupo está de volta à cidade.
  UI.noite = function (i) {
    CC.noitePendente = -1;
    const N = CC.NOITES, bat = N.batalhas[i];
    M.aviso('No meio da noite', '<p class="hist">' + bat.abre + '</p>', () => {
      UI.lutar(bat.nova, bat.teto ? 'bom' : CC.sortearClima('', 'planicie'), () => {
        UI.ponto = null; UI.etapa = null; UI.aventura = null;
        if (CC.local !== N.cidade) return;   // a Palavra de Retorno levou o grupo embora
        UI.mostrar('cidade'); UI.cidade();
        const fim = !!CC.concluidas[N.id];
        if (!fim && (CC.progresso[N.id] || 0) <= i) return;   // o grupo fugiu: a noite se repete no próximo descanso
        CC.salvar();
        if (fim && UI.som) UI.som('vitoria');
        M.aviso(fim ? N.fim[0] : 'Pela manhã', '<p class="hist">' + (fim ? N.fim[1] : bat.depois) + '</p>');
      }, { ponto: N, etapa: i });
    });
  };

  /* ---------- antes de uma batalha de aventura: porta e clima ---------- */
  UI.antesDaBatalha = function (entrar) {
    const bat = UI.aventura && (UI.aventura.origem || UI.aventura), ponto = UI.ponto;
    if (!bat || !ponto) return entrar();
    const porta = CC.PORTAS[bat.id], prep = {};
    const comClima = () => {
      if (prep.clima === 'bom') return entrar();
      const c = CC.CLIMAS[prep.clima];
      M.aviso(c.icone + ' ' + c.nome, c.txt, entrar);
    };
    const seguir = () => {
      prep.clima = CC.climaDaBatalha(ponto, bat);
      UI.aventura = Object.assign(CC.prepararBatalha(bat, prep), { origem: bat });
      UI.preparativos(bat, prep, { ponto, porta }, comClima);
    };
    prep.bat = bat;
    if (!porta) return seguir();
    telaPorta(porta, prep, seguir);
  };

  function telaPorta(porta, prep, seguir) {
    const cx = M.cx, g = grupo(), ladinos = CC.ladinos(), nome = CC.nomePorta(porta);
    const bonus = (e, p) => sinal(CC.bonusNaSituacao(e.id, p));
    let forcarSo = false, aviso = '', tentouMagia = false, ouviu = '';
    const opc = (l, p) => l.map(e => '<option value="' + e.id + '">' + e.nome + ' (' + bonus(e, p) + (p === 'Atletismo' && CC.temObjeto(e, 'pe_cabra') ? '; +2 com pé de cabra' : '') + ')</option>').join('');
    const fim = (texto, reforco, abertura) => {
      prep.reforco = reforco; prep.abertura = abertura;
      M.aviso('A entrada está aberta', texto, seguir);
    };
    const tela = () => {
      const melhores = g.slice().sort((a, b) => CC.bonusNaSituacao(b.id, 'Atletismo') - CC.bonusNaSituacao(a.id, 'Atletismo'));
      const semLadino = forcarSo ? 'A fechadura não cede mais à gazua.' : !ladinos.length ? 'Ninguém treinado em Ladinagem traz gazuas.' : '';
      M.abrir('<h3>O caminho está fechado</h3><p class="hist">' + porta.txt + '</p>' + (aviso ? '<div class="teste">' + aviso + '</div>' : '') +
        '<div class="ln"><span><b>Abrir a fechadura</b><br><small>Ladinagem contra CD ' + CC.CD_PORTA + '. Sem barulho.' + (semLadino ? ' <span style="color:#ff9a7a">' + semLadino + '</span>' : '') + '</small>' +
        (semLadino ? '' : '<br><select id="ptLad">' + opc(ladinos, 'Ladinagem') + '</select>') + '</span><button data-lad' + (semLadino ? ' disabled' : '') + '>Tentar</button></div>' +
        '<div class="ln"><span><b>Arrombar ' + nome + '</b><br><small>Atletismo contra CD ' + CC.CD_PORTA + '. O barulho atrai reforço, e mais ainda se a primeira investida falhar.</small><br><select id="ptFor">' + opc(melhores, 'Atletismo') + '</select></span><button data-for>Arrombar</button></div>' +
        UI.magiasNaPorta(tentouMagia, ouviu) +
        '<div class="rod"><button data-x>Voltar</button></div>');
      M.liga('[data-destr]', () => {
        const id = $('ptDes').value, r = CC.conjurarFora(id, 'destrancar'); tentouMagia = true;
        if (r.ok && !r.falhou && r.s >= 2) return fim(r.txt, null, 'O grupo entra em silêncio.');
        aviso = r.txt; tela();
      });
      M.liga('[data-ouvir]', () => { ouviu = UI.escutar($('ptOuv').value, prep.bat, porta); tela(); });
      M.liga('[data-x]', M.fechar);
      M.liga('[data-lad]', () => {
        const id = $('ptLad').value, r = CC.testarPorta(id, 'Ladinagem'), quem = g.find(e => e.id === id).nome, placar = ' (Ladinagem ' + r.total + ' contra CD ' + CC.CD_PORTA + ')';
        if (r.ok) return fim(quem + ' abre a fechadura sem um estalo' + placar + '.', null, 'O grupo entra em silêncio.');
        forcarSo = true; aviso = quem + ' não consegue abrir a fechadura' + placar + '. Resta arrombar.'; tela();
      });
      M.liga('[data-for]', () => {
        const id = $('ptFor').value, r = CC.testarPorta(id, 'Atletismo'), quem = g.find(e => e.id === id).nome, placar = ' (Atletismo ' + r.total + ' contra CD ' + CC.CD_PORTA + ')';
        if (r.ok) return fim(quem + ' põe ' + nome + ' abaixo na primeira investida' + placar + '. O estrondo é ouvido lá dentro.', porta.mais, 'A entrada é arrombada.');
        fim(quem + ' falha na primeira investida' + placar + '. ' + (nome.charAt(0).toUpperCase() + nome.slice(1)) + ' só cede depois de muitos golpes, e todos lá dentro têm tempo de acudir.', porta.muitos, 'A entrada é arrombada depois de muito barulho.');
      });
    };
    tela();
  }
})();
