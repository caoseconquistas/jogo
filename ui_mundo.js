/* Telas do mundo: trilhas e viagem no mapa, acampamento, ajudantes, magias usadas na cidade, Bestiário e jogo salvo. */
(function () {
  'use strict';
  const UI = window.UI, $ = id => document.getElementById(id);
  const elen = id => CC.ELENCO.find(x => x.id === id);
  const grupo = () => CC.grupoIds.map(elen).filter(e => e && !e.morto);
  const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

  const estilo = document.createElement('style');
  estilo.textContent = `
  #mdl { position:fixed; inset:0; z-index:90; display:none; align-items:center; justify-content:center; background:#000b; font-family:Georgia,serif; color:#ecdcb6; }
  #mdl .cx { width:760px; max-width:94vw; max-height:86vh; overflow:auto; padding:18px 20px; background:linear-gradient(#2a1c12,#150d08); border:3px solid #8a6a2f; border-radius:5px; }
  #mdl h3 { margin:0 0 10px; font-weight:normal; font-size:25px; color:#f4e4b6; } #mdl h4 { margin:14px 0 6px; font-weight:normal; font-size:18px; color:#e0b860; }
  #mdl .ln { display:flex; gap:10px; align-items:center; justify-content:space-between; padding:7px 0; border-bottom:1px solid #3a2a18; font-size:15px; } #mdl small { color:#bda97f; }
  #mdl button { font:700 14px Georgia,serif; color:#f4e4b6; background:linear-gradient(#4a3010,#2a1a08); border:2px solid #c9a44c; border-radius:4px; padding:7px 14px; cursor:pointer; white-space:nowrap; }
  #mdl button:disabled { opacity:.4; cursor:default; } #mdl .msg { margin:10px 0 0; color:#ffe39a; font-size:14px; min-height:18px; } #mdl .rod { display:flex; gap:10px; justify-content:flex-end; margin-top:14px; }
  #mdl select { background:#1c130d; color:#ecdcb6; border:1px solid #8a6a2f; padding:4px; font-family:Georgia,serif; }
  #btnBest, #btnAcampar, #btnMagias { position:absolute; right:14px; z-index:3; padding:10px 22px; font:700 17px Georgia,serif; color:#f2dfae; background:linear-gradient(#4a3010,#2a1a08); border:2px solid #c9a44c; border-radius:4px; cursor:pointer; }
  #btnBest { top:66px; } #btnAcampar { top:118px; }
  #mundoOnde { position:absolute; right:14px; bottom:18px; padding:8px 14px; background:#1c130dee; border:2px solid #8a6a2f; border-radius:4px; color:#e9d9b4; font-size:14px; max-width:340px; z-index:3; }
  .pino.parada .toque { fill:transparent; } .pino.parada .pt { fill:#e8d7a8; stroke:#4d2c10; stroke-width:2; } .pino.parada:hover .pt { fill:#fff4c8; r:6.5px; } .pino.parada.sel .pt { fill:#c0301e; stroke:#fff4c8; r:7px; } .pino.parada.fech { opacity:.5; }
  #mundo.longe .pino.parada:not(.sel) .pt { r:3.2px; stroke-width:1.2px; } #pinos path.rota { fill:none; stroke:#c0301e; stroke-width:4; stroke-linecap:round; opacity:.75; } .pino.vila.sel rect, .pino.vila.sel path { stroke:#fff; stroke-width:3px; }
  #tokenMapa { position:absolute; left:0; top:0; pointer-events:none; will-change:transform; } #mundo.andando { pointer-events:none; } .relato { font-size:14px; line-height:1.5; color:#d8c493; }
  #mundo .pino.vila.outra text, #mundo.longe .pino.vila.outra text { display:block; text-anchor:start; transform:none; }
  #cidExtra { position:absolute; left:22px; top:16px; display:flex; gap:10px; z-index:3; } #cidExtra .bt { font-size:17px; padding:9px 18px; }
  .best-stats { display:grid; grid-template-columns:repeat(4,1fr); gap:6px 14px; font-size:15px; } .best-stats b { color:#e0b860; font-weight:normal; display:block; font-size:12px; }
  #tiCont { display:block; width:300px; margin:10px auto; font-size:28px; }`;
  document.head.appendChild(estilo);
  const mdl = document.createElement('div'); mdl.id = 'mdl'; mdl.innerHTML = '<div class="cx"></div>'; document.body.appendChild(mdl);
  const cx = mdl.firstChild;
  const abrir = html => { cx.innerHTML = html; mdl.style.display = 'flex'; };
  const fechar = () => { mdl.style.display = 'none'; delete mdl.dataset.cena; };
  const liga = (sel, fn) => cx.querySelectorAll(sel).forEach(b => b.onclick = () => fn(b));
  UI.fecharModal = () => { fechar(); $('guilda').style.display = 'none'; };
  UI.modal = { abrir, fechar, liga, cx, aberto: () => mdl.style.display === 'flex', aviso: (t, x, f) => aviso(t, x, f) };
  // Aviso na tela a cada gravação: confirma o salvamento ou mostra por que ele falhou.
  const selo = document.createElement('div'); selo.id = 'seloSalvo'; document.body.appendChild(selo);
  selo.style.cssText = 'position:fixed;left:50%;top:104px;transform:translateX(-50%);z-index:200;display:none;padding:10px 22px;border:2px solid #c9a44c;border-radius:4px;background:#1c130df2;color:#f4e4b6;font:700 18px Georgia,serif;text-align:center;pointer-events:none;max-width:80vw';
  let seloT = null;
  const salvarB = CC.salvar;
  CC.salvar = function () {
    const ok = salvarB();
    selo.textContent = ok ? 'Jogo Salvo · Dia ' + CC.dia : 'O jogo NÃO foi salvo' + (CC.erroSalvar ? ': ' + CC.erroSalvar : '.');
    selo.style.borderColor = ok ? '#c9a44c' : '#ff5a4a'; selo.style.display = 'block';
    clearTimeout(seloT); seloT = setTimeout(() => { selo.style.display = 'none'; }, ok ? 4000 : 12000);
    return ok;
  };
  function aviso(titulo, texto, depois) {
    abrir('<h3>' + titulo + '</h3><div style="font-size:15px;line-height:1.5">' + texto + '</div><div class="rod"><button data-ok>Continuar</button></div>');
    liga('[data-ok]', () => { fechar(); if (depois) depois(); });
  }

  /* ---------- título: continuar o jogo salvo ---------- */
  if (CC.lerSalvo()) {
    const b = document.createElement('button'); b.className = 'bt verm'; b.id = 'tiCont'; b.textContent = 'Continuar';
    $('tiIni').parentNode.insertBefore(b, $('tiIni')); $('tiIni').textContent = 'Novo jogo'; b.onclick = () => UI.continuar();
  }
  { let para = null; try { para = sessionStorage.getItem('cc_apos_fim'); sessionStorage.removeItem('cc_apos_fim'); } catch (e) { }
    if (para) setTimeout(() => { if (para === 'continuar' && $('tiCont')) $('tiCont').click(); else if (para === 'novo') $('tiIni').click(); }, 0); }

  /* ---------- mapa: trilhas, lugar do grupo, viagem ---------- */
  const linha = (p, q, n) => { let s = ''; for (let i = 0; i <= n; i++) { const z = CC.entrePontos(p, q, i / n); s += (i ? 'L' : 'M') + z.x.toFixed(2) + ' ' + z.y.toFixed(2); } return s; };
  UI.trilhas = function () {
    let s = ''; const alc = CC.alcance();
    const traco = d => '<path class="trilha" d="' + d + '" fill="none" stroke="#4d2c10" stroke-width="2.5" stroke-dasharray="2 7" stroke-linecap="round"/>';
    for (const [p, q] of CC.CAMINHOS) s += traco(linha(p, q, 6));
    // o caminho até o destino escolhido
    if (UI.destino && UI.destino !== CC.local) for (const t of CC.rota(UI.destino) || []) s += '<path class="trilha rota" d="' + linha(t.p, t.q, 6) + '"/>';
    // paradas de cada dia; o lugar com uma aventura ainda não encontrada aparece como as outras
    for (const x of Object.values(CC.PARADAS).concat(CC.PONTOS.filter(p => !CC.descoberta(p.id))))
      s += '<g class="pino parada' + (UI.destino === x.id ? ' sel' : '') + (alc.has(x.id) ? '' : ' fech') + '" data-id="' + x.id + '" transform="translate(' + x.x + ' ' + x.y + ')"><g class="esc"><circle class="toque" r="13"/><circle class="pt" r="5"/></g></g>';
    for (const v of Object.values(CC.CIDADES)) s += '<g class="pino vila' + (v.id === 'vila' ? '' : ' outra') + (UI.destino === v.id ? ' sel' : '') + '" data-id="' + v.id + '" transform="translate(' + v.x + ' ' + v.y + ')"><g class="esc"><rect x="-11" y="-9" width="22" height="18" fill="#5a4730" stroke="#f2dfae" stroke-width="2"/><path d="M-14 -9l14 -13 14 13z" fill="#7a1d12" stroke="#f2dfae" stroke-width="1.5"/><text x="19" y="6">' + v.nome + '</text></g></g>';
    return s;
  };
  function atualizarMapa() {
    UI.desenharPinos();
    const cid = CC.cidadeAtual(), x = CC.ponto(CC.local);
    $('btnTav').style.display = cid ? 'block' : 'none'; if (cid) $('btnTav').textContent = 'Entrar em ' + cid.nome;
    $('btnAcampar').style.display = cid || CC.dominioPronto(CC.local) ? 'none' : 'block';
    UI.botaoDominio();
    if (UI.token && !UI.andando) UI.token.em(CC.local);
    const aj = grupo().reduce((s, e) => s + (e.ajudantes || []).length, 0);
    $('mundoOnde').innerHTML = 'Dia ' + CC.dia + ' · o grupo está ' + (x.parada ? (x.nome === 'Trilha' ? 'na <b>trilha</b> (' + CC.terrenoVisto(x.id) + ')' : 'em <b>mar aberto</b>') : 'em <b>' + (CC.dominioDe(CC.local) || x).nome + '</b>') + '<br>Rações: ' + CC.racoesDoGrupo() + ' · aventureiros: ' + grupo().length + (aj ? ' · ajudantes: ' + aj : '');
  }
  const mundo = $('mundo');
  mundo.insertAdjacentHTML('beforeend', '<button id="btnBest">Bestiário</button><button id="btnMagias">Conjurar magias</button><button id="btnAcampar">Acampar (descanso longo)</button><div id="mundoOnde"></div>');

  function encontrar(enc, noite, depois) {
    aviso(noite ? 'Ataque ao acampamento' : 'Encontro na trilha', enc.n + ' × ' + enc.def.nome + (noite ? ' atacam durante a noite.' : ' cruzam o caminho do grupo.'), () => {
      UI.lutar(() => CC.batalhaEncontro(enc, noite), CC.climaDoEncontro(enc.terreno), depois);
    });
  }
  // Abre a janela de viagem até o destino e chama `chegou` quando o grupo chega. Se o grupo descobre uma aventura no caminho, a viagem acaba nela.
  function viagem(destino, chegou) {
    const bloqueio = CC.bloqueioDeViagem(destino); if (bloqueio) return aviso('Caminho fechado', bloqueio);
    const n = CC.diasAte(destino), g = grupo(), p = CC.ponto(destino), oculto = !CC.CIDADES[destino] && (p.parada || !CC.descoberta(destino)), bt = CC.batedor(null, destino), dias = CC.diasDaViagem(destino);
    if (!n) return chegou();
    const imp = CC.impedeViajar(destino, 'racoes'), rumo = oculto ? 'Na trilha' : 'A caminho de ' + p.nome;
    // o que estava escolhido no mapa volta a valer quando o grupo chega, mesmo depois de um combate no caminho
    const escolhido = { destino, ponto: UI.ponto, aventura: UI.aventura, etapa: UI.etapa };
    const trecho = async r => {
      await UI.token.andar(r.caminho);
      atualizarMapa();
      const txt = r.txt.replace(/(Dia \d+:)/g, '<br>$1').replace(/^<br>/, '');
      const parar = () => { CC.fimDaViagem(); UI.escolherDestino(CC.local); UI.relato = txt; UI.listaAventuras(); atualizarMapa(); };
      const seguir = () => {
        if (r.descoberta) {
          const a = CC.ponto(r.descoberta); parar(); if (UI.som) UI.som('vitoria');
          return aviso(a.nome, '<b>O grupo encontrou uma aventura' + (a.nivel ? ' para o nível ' + a.nivel : '') + '.</b><br><br>' + a.resumo + '<br><br>' + (CC.fechadaPor(a.id) ? 'Esta é a segunda parte da aventura, e só se abre depois da primeira, em outro ponto da trilha. O grupo pode seguir viagem.' : 'Daqui só se segue adiante depois de concluí-la.'));
        }
        if (!r.chegou) return trecho(CC.seguirViagem());
        CC.fimDaViagem(); if (oculto) return parar();
        UI.escolherDestino(destino); Object.assign(UI, escolhido); UI.listaAventuras(); atualizarMapa(); chegou();
      };
      const depois = () => {   // depois de um encontro no meio do caminho, o grupo pode ficar onde está
        if (r.chegou || r.descoberta) return seguir();
        atualizarMapa();
        abrir('<h3>' + rumo + '</h3><p style="font-size:16px;line-height:1.5">Dia ' + r.dia + ' de ' + r.dias + '. O grupo pode seguir viagem ou parar neste ponto da trilha.</p><div class="rod"><button data-s>Seguir viagem</button><button data-p>Parar aqui</button></div>');
        liga('[data-s]', () => { fechar(); seguir(); }); liga('[data-p]', () => { fechar(); parar(); });
      };
      if (!r.encontro && !r.evento && (oculto || r.descoberta)) return seguir();   // dia sem novidade: o relato aparece no painel
      aviso(r.chegou || r.descoberta ? rumo : rumo + ' · dia ' + r.dia + ' de ' + r.dias, txt, () => {
        if (r.encontro) encontrar(r.encontro, false, depois);
        else if (r.evento) UI.situacao({ evento: r.evento, terreno: r.terreno }, depois);
        else seguir();
      });
    };
    abrir('<h3>' + (oculto ? 'Viagem pela trilha' : 'Viagem até ' + p.nome) + '</h3><p style="font-size:15px">São ' + n + ' dia(s) de trilha. O grupo tem ' + CC.racoesDoGrupo() + ' ração(ões) para ' + g.length + ' aventureiro(s). Os ajudantes recebem o salário de cada dia. Se houver uma aventura desconhecida no caminho, o grupo para nela.</p>' + desiste() +
      '<div class="ln"><span><b>Levar rações</b><br><small>Gasta ' + (g.length * n) + ' ração(ões).' + (imp ? ' ' + imp : '') + '</small></span><button data-m="racoes"' + (imp ? ' disabled' : '') + '>Partir</button></div>' +
      '<div class="ln"><span><b>Viver da terra</b><br><small>A cada dia, quem você escolher testa Sobrevivência; a CD depende do terreno. Passando, as rações são poupadas. Falhando, o grupo come das rações ou, sem elas, cada um perde 1d4 PV.</small><br><small>Quem faz os testes: </small><select id="vjQuem">' +
      g.map(x => { const bn = CC.batedor(x.id).bonus, obj = [...new Set(dias.flatMap(d => CC.itensDeViagem(x, d)))]; return '<option value="' + x.id + '"' + (x.id === bt.e.id ? ' selected' : '') + '>' + x.nome + ' (' + (bn >= 0 ? '+' : '') + bn + (obj.length ? '; +1 com ' + obj.join(' e ') : '') + ')</option>'; }).join('') + '</select></span><button data-m="terra">Partir</button></div>' +
      '<div class="rod"><button data-x>Ficar</button></div>');
    liga('[data-x]', fechar);
    liga('[data-m]', b => {
      const sel = cx.querySelector('#vjQuem'), r = CC.viajar(destino, b.dataset.m, sel ? sel.value : null); if (!r.ok) return aviso('Viagem', r.txt);
      fechar(); trecho(r);
    });
  }
  UI.viagem = viagem; UI.atualizarMapa = () => atualizarMapa();
  const desiste = () => { const t = CC.avisoDesistir(); return t ? '<p style="color:#ff9a7a;font-size:15px">' + t + '</p>' : ''; };
  const irPara = id => viagem(id, () => { UI.mostrar('cidade'); UI.cidade(); });
  $('btnTav').onclick = () => irPara(CC.local);
  const entrarBatalha = $('viajar').onclick;
  $('viajar').onclick = () => {
    const id = UI.destino; if (!id || UI.andando) return;
    if (CC.CIDADES[id]) return irPara(id);
    if (id === CC.local && !UI.aventura) return;
    viagem(id, () => { atualizarMapa(); if (UI.aventura) UI.antesDaBatalha(entrarBatalha); });
  };
  $('btnAcampar').onclick = () => {
    const imp = CC.impedeAcampar(), g = grupo();
    abrir('<h3>Acampar nos ermos</h3><p style="font-size:15px">Um descanso longo pede um Kit de sobrevivência no grupo e uma ração para cada aventureiro. Os ajudantes não contam. Devolve 1 PV por nível, as magias bloqueadas e os usos diários. Há 1 chance em 6 de um ataque ou de uma visita durante a noite.</p>' + desiste() +
      (!imp && CC.quemAcampa().length < g.length ? '<p style="color:#e0b860">O grupo não tem Kit de sobrevivência: só ' + CC.quemAcampa().map(e => e.nome).join(' e ') + ' descansa, abrigado pelo Manto de Vaelorn. Os outros comem as rações e não recuperam nada.</p>' : '') +
      (imp ? '<p style="color:#ff9a7a">' + imp + '</p>' : '') + '<div class="rod"><button data-ok' + (imp ? ' disabled' : '') + '>Descansar (' + g.length + ' rações)</button><button data-x>Voltar</button></div>');
    liga('[data-x]', fechar);
    const descansar = o => { const r = CC.acampar(o); atualizarMapa();
      if (r.interrompido) aviso('Descanso interrompido', r.txt, () => encontrar(r.encontro, true));
      else if (r.evento) UI.situacao({ evento: r.evento, terreno: r.terreno }, combate => combate ? aviso('Descanso interrompido', 'O combate não deixa o grupo descansar. As rações não são gastas.') : descansar({ semRolagem: true }));
      else aviso('Descanso longo', r.txt); };
    liga('[data-ok]', () => descansar());
  };

  const aoMostrarAnt = UI.aoMostrar;
  UI.aoMostrar = t => {
    if (aoMostrarAnt) aoMostrarAnt(t);
    if (t === 'mundo') {
      if (!UI.destino) UI.escolherDestino(CC.local);
      atualizarMapa();
      // depois de um combate no caminho ou numa situação, o que estava em andamento continua
      if (UI.pendente) { const f = UI.pendente; UI.pendente = null; setTimeout(f, 0); }
    }
  };
  const fimM = $('fimM').onclick;
  $('fimM').onclick = () => fimM();
  $('cidMapa').onclick = () => UI.voltarMapa();

  /* ---------- vila: Guilda de Mercenários (ajudantes) ---------- */
  $('cidade').insertAdjacentHTML('beforeend', '<div id="cidExtra"><button class="bt" id="cidMag">Conjurar magias</button></div>');
  // Os candidatos ficam no salão e os retratos de cima são os ajudantes de quem está contratando.
  let ajQuem = null, ajMsg = '', ajSel = null;
  const gd = document.createElement('div'); gd.id = 'guilda';
  gd.innerHTML = '<div class="tit"><div class="faixa">Guilda de Mercenários</div><div class="sub"></div><div class="vagas"></div></div><div class="ficha"></div><div class="salao"></div><div class="quem"></div><button class="sair">Sair ➤</button>';
  document.body.appendChild(gd);
  const gq = c => gd.querySelector('.' + c);
  const vis = (tipo, nome) => CC.VIS.ajudante(tipo, nome)[0];
  function telaGuilda() {
    const g = grupo(); if (!g.some(e => e.id === ajQuem)) ajQuem = g[0].id;
    const e = elen(ajQuem), lista = e.ajudantes || [], cand = CC.listaCandidatos(), max = CC.maxAjudantes(e), bn = CC.bonusPericia(CC.criarDoElenco(ajQuem, 0), 'Persuasão');
    const gente = cand.map(c => ({ k: c.id, tipo: c.tipo, nome: c.nome })); gente.splice(Math.ceil(gente.length / 2), 0, { k: 'cao', tipo: 'cao', nome: 'Cão de guerra' });
    if (!gente.some(x => x.k === ajSel) && !lista.some(a => a.id === ajSel)) ajSel = gente[0].k;
    gq('sub').innerHTML = 'Ajudantes de <b>' + e.nome + '</b>: ' + lista.length + ' de ' + max;
    let v = lista.map(a => '<div class="slot' + (a.id === ajSel ? ' sel' : '') + '" data-k="' + a.id + '" title="' + a.nome + '"><div class="retr">' + CC.VIS.ret(vis(a.tipo, a.nome)) + '</div><span class="nm">' + a.nome.split(' (')[0] + '</span></div>').join('');
    for (let i = lista.length; i < max; i++) v += '<div class="slot vazio">+</div>';
    gq('vagas').innerHTML = v || '<small>O Carisma de ' + e.nome + ' não permite manter ajudantes.</small>';
    // salão: duas profundidades alternadas, para ninguém encobrir ninguém
    const sl = gq('salao'), n = gente.length, esq = Math.max(24, (innerHeight < 640 ? 250 : 350) / innerWidth * 100), larg = 95 - esq, baixa = innerHeight < 640; sl.innerHTML = '';
    gente.forEach((x, i) => {
      const t = CC.AJUDANTES[x.tipo], m = vis(x.tipo, x.nome), fundo = i % 2, imp = CC.impedeContratar(ajQuem, x.k), d = document.createElement('div');
      d.className = 'cand' + (x.k === ajSel ? ' sel' : '') + (imp ? ' nao' : ''); d.dataset.k = x.k; d.style.cssText = 'left:' + (esq + larg * (i + .5) / n) + '%;top:' + (baixa ? (fundo ? 62 : 74) : fundo ? 73 : 84) + '%;z-index:' + (fundo ? 1 : 2);
      const alt = Math.min(innerHeight * (baixa ? (fundo ? .30 : .36) : fundo ? .33 : .39), innerWidth * larg / 100 / n * (fundo ? 1.75 : 2.0)); d.appendChild(CC.VIS.figura(m, alt * (x.tipo === 'cao' ? .62 : 1), { dir: i < n / 2 ? 1 : -1 }));
      d.insertAdjacentHTML('beforeend', '<div class="sombra"></div><div class="nome">' + x.nome + '<small>' + (x.tipo === 'cao' ? 'à venda · ' + t.preco + ' mo' : t.nome + ' · ' + t.salario + ' mo por dia') + '</small></div>');
      d.onclick = () => { ajSel = x.k; ajMsg = ''; telaGuilda(); }; sl.appendChild(d);
    });
    if (!cand.length) sl.insertAdjacentHTML('beforeend', '<div class="aviso">Ninguém mais procura trabalho por enquanto. Volte depois do próximo combate.</div>');
    // ficha de quem está escolhido
    const a = lista.find(x => x.id === ajSel), x = a || gente.find(y => y.k === ajSel), t = CC.AJUDANTES[x.tipo], imp = a ? '' : CC.impedeContratar(ajQuem, x.k), der = (r, z) => '<div class="der"><span>' + r + '</span><span>' + z + '</span></div>';
    gq('ficha').innerHTML = '<div class="cab"><div class="ret">' + CC.VIS.ret(vis(x.tipo, x.nome)) + '</div><div><h2>' + x.nome.split(' (')[0] + '</h2><div class="cl">' + (a ? t.nome + '<br>a serviço de ' + e.nome : x.tipo === 'cao' ? 'Animal treinado' : t.nome + '<br>à procura de trabalho') + '</div></div></div>' +
      der('PV', (a ? a.pv + '/' : '') + t.pv) + der('CA', t.ca) + der('Ataque', '+' + t.atq + ' · ' + t.dano) + der('Arma', t.arma + (t.alc ? ' (' + t.alc + ' m)' : '')) + der(t.preco ? 'Preço' : 'Salário', t.preco ? t.preco + ' mo' : t.salario ? t.salario + ' mo por dia' : 'nenhum') + der('Moral', a ? CC.moralDe(e, a) : CC.moralAjudantes(e)) + (a && a.devendo ? der('Salário atrasado', a.devendo + ' mo') : '') +
      '<div class="hab">' + t.nota + '</div>' + (!a && x.tipo !== 'cao' ? '<div class="hab">Para aceitar, exige um teste de Persuasão de ' + e.nome + ' (' + (bn >= 0 ? '+' : '') + bn + ') contra CD 10. O primeiro dia é pago na contratação.</div>' : '') +
      (imp && !ajMsg ? '<div class="imp">' + imp + '</div>' : '') + (ajMsg ? '<div class="msg">' + ajMsg + '</div>' : '') +
      '<button class="ok"' + (imp ? ' disabled' : '') + '>' + (a ? 'Dispensar' : x.tipo === 'cao' ? 'Comprar (' + t.preco + ' mo)' : 'Contratar (' + t.salario + ' mo)') + '</button>';
    gq('ok').onclick = () => {
      if (a) { CC.dispensarAjudante(ajQuem, a.id); ajMsg = a.nome.split(' (')[0] + ' deixa o serviço de ' + e.nome + '.'; }
      else { const r = CC.contratarAjudante(ajQuem, x.k); ajMsg = r.txt; if (r.ok) ajSel = e.ajudantes[e.ajudantes.length - 1].id; if (UI.som) UI.som(r.ok ? 'moeda' : 'erro'); }
      telaGuilda();
    };
    gd.querySelectorAll('.slot[data-k]').forEach(s => s.onclick = () => { ajSel = s.dataset.k; ajMsg = ''; telaGuilda(); });
    gq('quem').innerHTML = '<span>Quem contrata</span>' + g.map(p => '<div class="moc' + (p.id === ajQuem ? ' sel' : '') + '" data-id="' + p.id + '"><div class="mi">' + CC.VIS.retratoE(p) + '</div><b>' + p.nome + '</b><small>Carisma ' + p.attrs.car + ' · ' + (p.ajudantes || []).length + '/' + CC.maxAjudantes(p) + '</small><div class="ou">' + (p.ouro || 0) + ' mo</div></div>').join('');
    gq('quem').querySelectorAll('.moc').forEach(m => m.onclick = () => { ajQuem = m.dataset.id; ajMsg = ''; telaGuilda(); });
  }
  const sairGuilda = () => { gd.style.display = 'none'; };
  gq('sair').onclick = sairGuilda;
  addEventListener('keydown', ev => { if (ev.key === 'Escape') sairGuilda(); });
  addEventListener('resize', () => { if (gd.style.display === 'block') telaGuilda(); });
  UI.abrirGuilda = () => { ajMsg = ''; ajSel = null; gd.style.display = 'block'; telaGuilda(); };

  /* ---------- banco ---------- */
  CC.ICO.l_banco = 'M48 224q0-128 112-128h192q112 0 112 128zM48 256h160v64h96v-64h160v176H48zM232 256h48v40h-48z';
  let bcMsg = '';
  function telaBanco() {
    const g = grupo().filter(e => !e.morto), nome = CC.prediosDaqui().find(b => b.id === 'banco').nome;
    const fora = e => Object.entries(e.banco || {}).filter(([c, v]) => v > 0 && c !== CC.local).map(([c, v]) => v + ' mo em ' + CC.CIDADES[c].nome).join(', ');
    abrir('<h3>' + nome + '</h3><small>O depósito paga 1% de taxa, arredondado para cima. O saque é livre. O dinheiro só pode ser retirado no povoado onde foi depositado.</small>' +
      g.map(e => '<div class="ln conta"><div class="rt">' + CC.VIS.retratoE(e) + '</div><span class="cresce"><b>' + e.nome + '</b><br><small>Na bolsa: ' + (e.ouro || 0) + ' mo<br>Nesta conta: ' + CC.saldoBanco(e) + ' mo' + (fora(e) ? ' · Em outros povoados: ' + fora(e) : '') + '</small></span>' +
        '<span style="white-space:nowrap"><input type="number" min="0" step="1" data-v="' + e.id + '" placeholder="tudo" style="width:80px"> <button data-dep="' + e.id + '"' + ((e.ouro || 0) < 2 ? ' disabled' : '') + '>Depositar</button> <button data-saq="' + e.id + '"' + (CC.saldoBanco(e) < 1 ? ' disabled' : '') + '>Sacar</button></span></div>').join('') +
      '<small>Deixe o campo vazio para movimentar tudo.</small><div class="msg">' + bcMsg + '</div><div class="rod"><button data-x>Sair</button></div>');
    const quanto = (id, tudo) => { const v = cx.querySelector('[data-v="' + id + '"]').value.trim(); return v === '' ? tudo : v; };
    liga('[data-dep]', b => { const id = b.dataset.dep; bcMsg = CC.depositar(id, quanto(id, elen(id).ouro || 0)); telaBanco(); });
    liga('[data-saq]', b => { const id = b.dataset.saq; bcMsg = CC.sacar(id, quanto(id, CC.saldoBanco(elen(id)))); telaBanco(); });
    liga('[data-x]', fechar);
  }
  UI.abrirBanco = () => { mdl.dataset.cena = 'banco'; bcMsg = ''; telaBanco(); cx.scrollTop = 0; };

  /* ---------- vila: magias fora do combate ---------- */
  let mgQuem = null, mgMsg = '';
  function telaMagias() {
    const g = grupo().filter(e => CC.magiasDeCidade(e.id).length);
    if (!g.length) return aviso('Conjurar magias', 'Ninguém do grupo conhece magias que se usem fora do combate.');
    if (!g.some(e => e.id === mgQuem)) mgQuem = g[0].id;
    const e = elen(mgQuem);
    const alvoSel = m => {
      const t = CC.alvoDeCidade(m); if (!t) return '';
      const op = t === 'espirito' ? CC.espiritosDe(e.nivel).map(d => [d.id, d.nome + ' (DV ' + d.dv + ', exige ' + CC.sucessosDoEspirito(d) + ' suc.)']) : t === 'membro' ? grupo().map(x => [x.id, x.nome]) : t === 'morto' ? CC.ELENCO.filter(x => x.morto && !x.perdido && (x.mortoDias || 0) <= 2).map(x => [x.id, x.nome]) : CC.periciasTodas().map(p => [p, p]);
      const sel = k => '<select data-alvo="' + m + '">' + op.map((o, i) => '<option value="' + o[0] + '"' + (i === k ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select> ';
      return m === 'ler_as_estrelas' ? '<small>perícias (a 2ª e a 3ª só valem com 3 sucessos):</small><br>' + sel(0) + sel(1) + sel(2) : sel(-1);
    };
    abrir('<h3>Conjurar magias</h3><div>Conjurador: <select id="mgSel">' + g.map(x => '<option value="' + x.id + '"' + (x.id === mgQuem ? ' selected' : '') + '>' + x.nome + '</option>').join('') + '</select> <small>' + CC.criarDoElenco(mgQuem, 0).dados + 'd6 de conjuração · ' + (e.ouro || 0) + ' mo</small></div>' +
      CC.magiasDeCidade(mgQuem).map(m => { const mg = CC.MAGIAS[m], imp = CC.impedeConjurar(mgQuem, m), c = CC.custoConjurarCidade(mgQuem, m); return '<div class="ln"><span title="' + esc(CC.textoMagia(m)) + '"><b' + (CC.magiaSemEfeito(m) ? ' class="semef"' : '') + '>' + mg.nome + '</b> <small>' + (mg.tempo || 'Ação') + (c ? ' · ' + c + ' mo em ingredientes' : '') + (CC.temEfeitoCidade(m) ? '' : ' · efeito não implementado') + (imp ? ' · <span style="color:#ff9a7a">' + imp + '</span>' : '') + '</small><br><small>' + (CC.DADOS_MAGIA[m] ? CC.DADOS_MAGIA[m].texto : mg.desc) + '</small></span><span style="white-space:nowrap">' + alvoSel(m) + '<button data-mg="' + m + '"' + (imp ? ' disabled' : '') + '>Conjurar</button></span></div>'; }).join('') +
      '<div class="msg">' + mgMsg + '</div><div class="rod"><button data-x>Fechar</button></div>');
    $('mgSel').onchange = () => { mgQuem = $('mgSel').value; mgMsg = ''; telaMagias(); };
    liga('[data-x]', fechar);
    liga('[data-mg]', b => { const m = b.dataset.mg, sels = [...cx.querySelectorAll('[data-alvo="' + m + '"]')]; const antes = CC.local, r = CC.conjurarFora(mgQuem, m, sels.length ? sels.map(x => x.value).join('|') : null); mgMsg = r.txt;
      if (CC.local !== antes) { mgMsg = ''; return aviso('Palavra de Retorno', r.txt, () => { UI.ponto = null; UI.aventura = null; UI.etapa = null; UI.mostrar('cidade'); UI.cidade(); }); }
      telaMagias(); if (UI.telaAtual() === 'mundo') atualizarMapa(); });
  }
  $('cidMag').onclick = $('btnMagias').onclick = () => { mgMsg = ''; telaMagias(); };

  /* ---------- Bestiário ---------- */
  let bi = 0, ordem = null, ultimoFiltro = '';
  const BEST = () => window.DADOS_BESTIARIO || { desc: {}, hab: {} };
  function explicacoes(m) {
    const txt = ' ' + (m.habilidades || '').toLowerCase(), out = [];
    for (const k in BEST().hab) { const kk = k.toLowerCase(); let i = txt.indexOf(kk); while (i >= 0 && (/[a-zà-ú]/.test(txt[i - 1] || '') || /[a-zà-ú]/.test(txt[i + kk.length] || ''))) i = txt.indexOf(kk, i + 1); if (i >= 0) out.push([i, k, BEST().hab[k]]); }
    return out.sort((a, b) => a[0] - b[0]);
  }
  function ficha() {
    if (!ordem) ordem = DADOS_MONSTROS.slice();
    const m = ordem[bi], bonus = a => a.bonus !== undefined ? (a.bonus >= 0 ? '+' : '') + a.bonus : '—';
    const magias = [...new Set([...(m.magias || []), ...((CC.LISTAS_MAGIA || {})[m.id] || []).map(x => typeof x === 'string' ? x : x.id || x[0])])].filter(x => CC.MAGIAS[x]);
    const notas = Object.keys(CC.SEM_EFEITO || {}).filter(k => CC.SEM_EFEITO[k] && (m.habilidades || '').toLowerCase().includes(k.toLowerCase())).map(k => k + ': ' + CC.SEM_EFEITO[k]);
    abrir('<div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><button data-n="-1">◀ Anterior</button><span><small>Criatura ' + (bi + 1) + ' de ' + ordem.length + '</small></span><button data-n="1">Próxima ▶</button></div>' +
      '<div class="best-img">' + (v => CC.VIS.ret(v[0], v[1], CC.iconeNome(m.nome, m.id)))(CC.VIS.porId(m.id, m.nome)) + '</div><h3 style="margin-top:12px">' + m.nome + '</h3><small>' + [m.grupo, m.tipo, m.tamanho].filter(Boolean).join(' · ') + '</small>' +
      '<p style="font-size:14px;line-height:1.45">' + (m.desc || BEST().desc[m.nome] || (m.racas ? 'Usa a ficha do papel (' + m.racas.join(', ') + '). ' + (BEST().desc[m.racas[0]] || '') : BEST().desc[m.grupo === 'Dragões' ? 'Dragão' : m.nome] || '')) + '</p>' +
      '<div class="best-stats"><span><b>PV</b>' + m.pv + ' (' + m.dv + 'd' + m.dado + ')</span><span><b>CA</b>' + m.ca + '</span><span><b>Deslocamento</b>' + String(m.desl_m).replace('.', ',') + ' m</span><span><b>XP</b>' + m.xp + '</span><span><b>Fortitude</b>' + (m.res.for || '—') + '</span><span><b>Reflexos</b>' + (m.res.ref || '—') + '</span><span><b>Vontade</b>' + (m.res.von || '—') + '</span><span><b>Moral</b>' + (m.moral || '—') + '</span></div>' +
      '<h4>Ataques</h4>' + ((m.ataques || []).map(a => a.txt ? '<div class="ln"><span>' + a.txt + '.</span></div>' : '<div class="ln"><span>' + (a.n > 1 ? a.n + ' × ' : '') + a.nome + ' <small>alcance ' + String(a.alc_m || 1.5).replace('.', ',') + ' m</small></span><span>' + bonus(a) + ' · ' + a.dano + '</span></div>').join('') || '<small>Nenhum.</small>') +
      '<h4>Habilidades</h4><div style="font-size:15px">' + (m.habilidades || 'Nenhuma.') + '</div>' + explicacoes(m).map(x => '<p style="margin:6px 0;font-size:14px"><b>' + x[1] + '.</b> <small>' + x[2] + '</small></p>').join('') +
      (notas.length ? '<p style="color:#ff9a7a;font-size:13px">No jogo — ' + notas.join('; ') + '.</p>' : '') +
      (magias.length ? '<h4>Magias no jogo</h4><div style="font-size:14px">' + magias.map(x => '<span title="' + esc(CC.textoMagia(x)) + '">' + CC.MAGIAS[x].nome + '</span>').join(', ') + '</div>' : '') +
      '<h4>Imunidades</h4><div style="font-size:14px">' + (m.imunidades || 'Nenhuma.') + '</div><h4>Posses</h4><div style="font-size:14px">' + (m.posses || 'Nenhuma.') + '</div><h4>Encontro</h4><div style="font-size:14px">' + (m.encontro || '—') + '</div>' +
      '<div class="rod"><select id="bIr">' + ordem.map((x, i) => '<option value="' + i + '"' + (i === bi ? ' selected' : '') + '>' + x.nome + '</option>').join('') + '</select><button data-t>Testar em combate</button><button data-x>Fechar</button></div>');
    cx.scrollTop = 0;
    liga('[data-n]', b => { bi = (bi + +b.dataset.n + ordem.length) % ordem.length; ficha(); });
    liga('[data-x]', fechar);
    $('bIr').onchange = () => { bi = +$('bIr').value; ficha(); };
    liga('[data-t]', () => { fechar(); UI.ponto = null; UI.etapa = null; UI.aventura = { encontro: false, teste: true, nova: () => CC.batalhaEncontro({ def: m, n: 1 }) }; UI.mostrar('batalha'); UI.novaBatalha(); });
  }
  $('btnBest').onclick = ficha;
  addEventListener('keydown', e => { if (mdl.style.display !== 'flex' || !cx.querySelector('#bIr')) return; if (e.key === 'ArrowRight') { bi = (bi + 1) % ordem.length; ficha(); } if (e.key === 'ArrowLeft') { bi = (bi - 1 + ordem.length) % ordem.length; ficha(); } if (e.key === 'Escape') fechar(); });
})();
