/* Toda aventura tem 3 ou 5 batalhas (decisão do Rafael em 31/12/2026).
   As que tinham quatro ganharam uma. As que tinham sete ganharam uma e foram divididas numa parte 1, com três, e numa parte 2, com cinco.
   A parte 1 fica na parada vizinha, e a distância total das trilhas não muda. A parte 2 conserva o id antigo e só se abre depois da 1. */
(function (root) {
  'use strict';
  const CC = root.CC;
  const caverna = { pedra: 9, lama: 3 }, aberto = { pedra: 2, lama: 2 }, mata = { pedra: 7, lama: 3 }, brejo = { pedra: 2, lama: 7, agua: 7 };
  // [aventura, posição da batalha nova (a partir de 0), batalha]. O id novo vai no fim da numeração, para os das outras não mudarem.
  const NOVAS = [
    ['goblinoides', 6, ['gb8', 'floresta', 'As carroças saqueadas', 'Um bugbear, quatro goblins e um worg.', 'bugbear goblin*4 worg', 'Há carroças viradas e sacos de farinha abertos por toda a clareira. Os goblins dividem o saque aos gritos, e um bugbear decide quem fica com o quê.', { terreno: mata }]],
    ['tumulos', 2, ['tumulos8', 'cemiterio', 'A boca do túmulo', 'Um espectro e cinco esqueletos.', 'espectro:O_lavrador esqueleto*5', 'A pedra arrancada do anel deixou um buraco que desce para o escuro. O lavrador que a tirou do lugar está de pé na entrada e já não tem peso para dobrar o capim.', { terreno: mata }]],
    ['covil', 2, ['covil8', 'neve', 'O comboio de trenós', 'Dois trolls e quatro escravagistas.', 'troll*2 escravagista*4', 'Uma fila de trenós sobe o passo com lenha, carne salgada e gente amarrada. Dois trolls puxam os trenós, e a escolta já avistou o grupo.', { terreno: aberto }]],
    ['tributos', 3, ['tributos5', 'campo', 'A casa do pedágio', 'Dois cobradores de impostos, um mercenário veterano e três guardas.', 'cobrador_de_impostos*2 mercenario_veterano guarda*3', 'Diante da casa do pedágio, dois cobradores contam a mesma arca, cada um para o seu barão. Nenhum dos dois quer testemunhas.', { terreno: aberto }]],
    ['encosta', 2, ['encosta5', 'montanha', 'A galeria das pontas', 'Três perfuradores e um manto sombrio.', 'perfurador*3 manto_sombrio', 'O teto da galeria está coberto de pontas de pedra. Há capacetes de mineiro no chão, e todos têm um furo no alto.', { terreno: caverna }]],
    ['torre', 2, ['torre5', 'ruina', 'O fosso do lixo', 'Um otyugh e cinco ratos gigantes.', 'otyugh rato_gigante*5', 'Debaixo da cozinha, o fosso do lixo guarda roupas de criado, botas de guarda e o anel do verdadeiro barão. O que vive ali come bem desde o inverno.', { terreno: mata }]],
    ['barcas', 3, ['barcas5', 'pantano', 'Os afogados', 'Seis zumbis e um wight.', 'zumbi*6 wight:O_barqueiro_velho', 'Os barqueiros que não voltaram estão de pé no raso, com a água pela cintura. Quando o remo toca o primeiro, todos viram o rosto.', { terreno: brejo }]],
    ['brejo', 2, ['brejo5', 'pantano', 'O berço na água', 'Um montículo ambulante e uma planta carnívora.', 'monticulo_ambulante plantas_carnivoras', 'Um berço vazio boia entre os juncos e não se afasta com a corrente. O que o segura tem raízes.', { terreno: brejo }]]
  ];
  const conta = p => p.batalhas.forEach((b, i) => { b.nome = 'Batalha ' + (i + 1) + ': ' + b.nome.replace(/^Batalha \d+: /, ''); });
  NOVAS.forEach(([id, i, dados], k) => { const p = CC.PONTOS.find(x => x.id === id); p.batalhas = p.batalhas.slice(); p.batalhas.splice(i, 0, CC.batalhaAvulsa(dados, 7300 + k)); conta(p); });
  // [id da parte 2, id da parte 1, batalhas da parte 1, dados da parte 1, dados da parte 2]
  const PARTES = [
    ['goblinoides', 'trilhagob', 3,
      { nome: 'Malditos goblinoides: a trilha', x: 596.4, y: 334.6, nivel: '1 ou 2', tesouro: 'A', resumo: 'Uma tropa de goblinoides saqueia a região. Abra caminho pela trilha até a passagem que o bando fechou.' },
      { nome: 'Malditos goblinoides: o acampamento', x: 596.9, y: 331.9, nivel: '1 ou 2', resumo: 'Além da passagem estão o resto da tropa, o Hobgoblin Líder e o tesouro dele.' }],
    ['tumulos', 'outeiro', 3,
      { nome: 'O outeiro dos reis: o campo', x: 735.7, y: 346.4, nivel: '7', tesouro: 'B', resumo: 'Um arado abriu uma pedra com um anel entalhado. Desde então o gado não volta do outeiro.' },
      { nome: 'O outeiro dos reis: o túmulo', nivel: '7', resumo: 'A pedra arrancada do anel deixou aberta a entrada do túmulo. Um corredor desce entre escudos apodrecidos.' }],
    ['covil', 'tambor', 3,
      { nome: 'O inverno do Ogro-mago: o passo', x: 808.7, y: 294.3, nivel: '9', tesouro: 'C', resumo: 'No extremo leste, o último tambor guarda o passo por onde os bandos levam a lenha, a comida e os cativos de todo o inverno.' },
      { nome: 'O inverno do Ogro-mago: o salão', nivel: '9 a 10', resumo: 'Depois do passo há uma paliçada de troncos inteiros. Quem os bandos temem espera do outro lado.' }]
  ];
  for (const [id2, id1, n, d1, d2] of PARTES) {
    const p2 = CC.PONTOS.find(p => p.id === id2), p1 = Object.assign({}, p2, { id: id1, batalhas: p2.batalhas.slice(0, n) }, d1);
    p2.batalhas = p2.batalhas.slice(n); Object.assign(p2, d2, { depois: id1 });
    conta(p1); conta(p2);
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
  CC.estadoExtra = () => Object.assign(extraB ? extraB() : {}, { partes: 2 });
  CC.lerSalvo = function () {
    const s = lerB(); if (!s || (s.extra && s.extra.partes === 2)) return s;
    s.concluidas = s.concluidas || Object.fromEntries(Object.keys(s.progresso || {}).filter(k => s.progresso[k] === 0).map(k => [k, true]));
    const pr = s.progresso = Object.assign({}, s.progresso), de = Object.assign({}, s.extra && s.extra.descobertas), dividido = s.extra && s.extra.partes === 1;
    if (!dividido) {
      // Quem já tinha passado da batalha nova não volta a ela.
      for (const [id, i] of NOVAS) if (pr[id] > i || (pr[id] === i && ['tumulos', 'covil'].includes(id))) pr[id]++;
      for (const [id2, id1, n] of PARTES) {
        if (s.concluidas[id2] || pr[id2] >= n) s.concluidas[id1] = true;
        if (de[id2] || pr[id2] > 0) de[id1] = true;
        const meio = pr[id2] > 0 && pr[id2] < n;
        if (pr[id2] >= n) { pr[id2] -= n; pr[id1] = 0; } else if (meio) { pr[id1] = pr[id2]; delete pr[id2]; }
        if (s.local === id2 && !s.concluidas[id2] && !s.concluidas[id1]) {   // a aventura estava por começar ou nas primeiras batalhas: o grupo está na parte 1
          s.local = id1; if (id2 === 'goblinoides') delete de[id2]; else s.veioDe = /~5$/.test(s.veioDe || '') ? s.veioDe.replace(id2, id1).replace(/5$/, '4') : id2;
        } else if (s.local === id2 && !s.concluidas[id2]) { if (id2 === 'goblinoides' || /~5$/.test(s.veioDe || '')) s.veioDe = id1; }
      }
      s.local = LUGAR(s.local); s.veioDe = LUGAR(s.veioDe);
      s.extra = Object.assign({}, s.extra, { descobertas: Object.fromEntries(Object.keys(de).map(k => [LUGAR(k), true])) });
    }
    return s;
  };
})(typeof window !== 'undefined' ? window : globalThis);
