/* Aventuras longas divididas em duas partes. Nenhuma aventura tem mais de cinco batalhas, porque ela se enfrenta de uma vez, sem descanso longo.
   A parte 1 fica na parada vizinha, e a distância total das trilhas não muda. A parte 2 conserva o id antigo e só se abre depois da 1. */
(function (root) {
  'use strict';
  const CC = root.CC;
  // [id da parte 2, id da parte 1, batalhas da parte 1, dados da parte 1, dados da parte 2]
  const PARTES = [
    ['goblinoides', 'trilhagob', 3,
      { nome: 'Malditos goblinoides: a trilha', x: 596.4, y: 334.6, nivel: '1 ou 2', tesouro: 'A', resumo: 'Uma tropa de goblinoides saqueia a região. Abra caminho pela trilha até a passagem que o bando fechou.' },
      { nome: 'Malditos goblinoides: o acampamento', x: 596.9, y: 331.9, nivel: '1 ou 2', resumo: 'Além da passagem estão o resto da tropa, o Hobgoblin Líder e o tesouro dele.' }],
    ['tumulos', 'outeiro', 2,
      { nome: 'O outeiro dos reis: o campo', x: 735.7, y: 346.4, nivel: '7', tesouro: 'B', resumo: 'Um arado abriu uma pedra com um anel entalhado. Desde então o gado não volta do outeiro.' },
      { nome: 'O outeiro dos reis: o túmulo', nivel: '7', resumo: 'A pedra arrancada do anel deixou aberta a entrada do túmulo. Um corredor desce entre escudos apodrecidos.' }],
    ['covil', 'tambor', 2,
      { nome: 'O inverno do Ogro-mago: o passo', x: 808.7, y: 294.3, nivel: '9', tesouro: 'C', resumo: 'No extremo leste, o último tambor guarda o passo por onde os bandos levam a lenha, a comida e os cativos de todo o inverno.' },
      { nome: 'O inverno do Ogro-mago: o salão', nivel: '9 a 10', resumo: 'Depois do passo há uma paliçada de troncos inteiros. Quem os bandos temem espera do outro lado.' }]
  ];
  for (const [id2, id1, n, d1, d2] of PARTES) {
    const p2 = CC.PONTOS.find(p => p.id === id2), p1 = Object.assign({}, p2, { id: id1, batalhas: p2.batalhas.slice(0, n) }, d1);
    p2.batalhas = p2.batalhas.slice(n); Object.assign(p2, d2, { depois: id1 });
    for (const p of [p1, p2]) p.batalhas.forEach((b, i) => { b.nome = b.nome.replace(/^Batalha \d+/, 'Batalha ' + (i + 1)); });
    delete p1.batalhas[n - 1].tesouro;   // vale a tabela da própria parte 1
    CC.PONTOS.splice(CC.PONTOS.indexOf(p2), 0, p1);
    for (const l of [CC.LESTE, CC.OESTE]) if (l.includes(p2)) l.splice(l.indexOf(p2), 0, p1);
  }
  const troca = (a, b, novas) => { const i = CC.CAMINHOS.findIndex(c => c[0] === a && c[1] === b); if (i < 0) throw new Error('trilha inexistente: ' + a + '-' + b); CC.CAMINHOS.splice(i, 1, ...novas); };
  troca('bandidos', 'goblinoides', [['bandidos', 'trilhagob', 1]]); troca('terror', 'goblinoides', [['terror', 'trilhagob', 3]]); troca('goblinoides', 'tributos', [['trilhagob', 'tributos', 2]]);
  troca('goblinoides', 'pantano', [['trilhagob', 'goblinoides', 1], ['goblinoides', 'pantano', 1]]);
  troca('colmeal', 'tumulos', [['colmeal', 'outeiro', 5], ['outeiro', 'tumulos', 1]]);
  troca('estepe', 'covil', [['estepe', 'tambor', 5], ['tambor', 'covil', 1]]);

  /* A aventura que ainda está fechada porque falta a parte anterior: devolve o id dessa parte. */
  CC.fechadaPor = id => { const p = CC.PONTOS.find(x => x.id === id); return p && p.depois && !CC.concluidas[p.depois] && !CC.concluidas[id] ? p.depois : null; };

  /* ---------- jogos salvos de antes ---------- */
  // Os lugares mudaram de nome, a parte 1 vale como concluída para quem já passou dela, e a aventura deixada pela metade recomeça.
  const LUGAR = s => {
    if (!s) return s; const m = /^(.+)~(.+)~(\d+)$/.exec(s); if (!m) return s;
    const t = m[1] + '~' + m[2], k = +m[3];
    if (t === 'terror~goblinoides') return 'terror~trilhagob~' + k; if (t === 'goblinoides~tributos') return 'trilhagob~tributos~' + k; if (t === 'goblinoides~pantano') return 'goblinoides';
    if (t === 'colmeal~tumulos') return k === 5 ? 'outeiro' : 'colmeal~outeiro~' + k; if (t === 'estepe~covil') return k === 5 ? 'tambor' : 'estepe~tambor~' + k;
    return s;
  };
  const lerB = CC.lerSalvo, extraB = CC.estadoExtra;
  CC.estadoExtra = () => Object.assign(extraB ? extraB() : {}, { partes: 1 });
  CC.lerSalvo = function () {
    const s = lerB(); if (!s || (s.extra && s.extra.partes)) return s;
    s.concluidas = s.concluidas || Object.fromEntries(Object.keys(s.progresso || {}).filter(k => s.progresso[k] === 0).map(k => [k, true]));
    const pr = s.progresso || {}, de = Object.assign({}, s.extra && s.extra.descobertas);
    for (const [id2, id1, n] of PARTES) {
      if (s.concluidas[id2] || pr[id2] >= n) s.concluidas[id1] = true;
      if (de[id2] || pr[id2] > 0) de[id1] = true;
    }
    if (s.local === 'goblinoides' && !s.concluidas.goblinoides && !(pr.goblinoides >= 3)) { s.local = 'trilhagob'; delete de.goblinoides; }
    else if (s.local === 'goblinoides' && !s.concluidas.goblinoides) s.veioDe = 'trilhagob';
    for (const [id2, id1] of [['tumulos', 'outeiro'], ['covil', 'tambor']]) if (s.local === id2 && !s.concluidas[id2] && /~5$/.test(s.veioDe || '')) s.veioDe = id1;
    s.local = LUGAR(s.local); s.veioDe = LUGAR(s.veioDe);
    s.progresso = pr.ostren_noites ? { ostren_noites: pr.ostren_noites } : {};
    s.extra = Object.assign({}, s.extra, { descobertas: Object.fromEntries(Object.keys(de).map(k => [LUGAR(k), true])) });
    return s;
  };
})(typeof window !== 'undefined' ? window : globalThis);
