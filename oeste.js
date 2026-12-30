/* Oeste de Allfrendfell, no alto Eren: Várden, Ostren, dez aventuras e as noites de Ostren.
   As distâncias seguem a Carta Regional: 1 unidade = 4 km, 30 km por dia. */
(function (root) {
  'use strict';
  const CC = root.CC;

  /* ================= povoados ================= */
  CC.CIDADES.varden = { id: 'varden', nome: 'Várden', x: 569.5, y: 339.5, porte: 'aldeia', desc: 'Aldeia de lavradores no vale do Eren, na estrada por onde o barão recolhe os tributos.' };
  CC.CIDADES.ostren = { id: 'ostren', nome: 'Ostren', x: 536, y: 327, porte: 'cidade', get desc() { return CC.concluidas.ostren_noites ? 'Cidade do alto Eren, livre do barão Ravel. A guarda ainda tira o chapéu quando o grupo passa.' : 'Cidade do alto Eren, sob o governo do barão Osric Ravel. Tem templo, guilda e a melhor feira do vale.'; } };
  Object.assign(CC.RECRUTAS_POR_POVOADO, { varden: 2, ostren: 4 });

  /* ================= as dez aventuras ================= */
  const caverna = { pedra: 9, lama: 3 }, aberto = { pedra: 2, lama: 2 }, mata = { pedra: 7, lama: 3 }, brejo = { pedra: 2, lama: 7, agua: 7 };
  const T = (terreno, x) => Object.assign({ terreno }, x || {});
  CC.OESTE = [];
  let semente = 5200;
  const aventura = (...a) => { CC.OESTE.push(CC.novaAventura(a, () => ++semente)); };

  /* ---- de Allfrendfell a Várden ---- */
  aventura('moinho', 'A escada do moleiro', 580, 348.5, '3', 'B', 'caverna',
    'Uma cheia derrubou o piso de um celeiro e deixou à mostra uma escada. O moleiro afirma que a água que sobe de lá está quente.', [
    ['O celeiro aberto', 'Três sapos gigantes.', 'sapo_gigante*3', 'O piso do celeiro caiu num buraco cheio de água morna. Os sacos de grão boiam, e alguma coisa os empurra por baixo.', T(brejo)],
    ['A escada de Ordan', 'Seis esqueletos.', 'esqueleto*6', 'Os degraus são de laje imperial. Os guardas da escada ainda usam os elmos com que morreram.', T(caverna, { arm: ['dardos'] })],
    ['Os canais', 'Duas gosmas cinzentas e dois lodos verdes.', 'gosma_cinzenta*2 lodo_verde*2', 'Os canais levavam água quente a banhos que já não existem. O limo das paredes se move devagar na vossa direção.', T(caverna)],
    ['A sala das caldeiras', 'Duas armaduras animadas e dois esqueletos.', 'armadura_animada*2 esqueleto*2', 'As caldeiras de bronze continuam acesas. Quem as vigia não precisou de ordens nos últimos oitocentos anos.', T(caverna)],
    ['A água quente', 'Uma salamandra gigante e dois lagartos gigantes.', 'salamandra_gigante:O_calor_da_água lagarto_gigante*2', 'O tanque maior ferve em volta de um corpo comprido, enrolado sobre a boca da nascente.', T(caverna, { moral: 10 })]
  ]);
  aventura('tributos', 'A estrada dos tributos', 584, 337.5, '4', 'B', 'campo',
    'Dois barões do alto Eren cobram pedágio na mesma estrada. Quem passa paga duas vezes, e quem reclama não passa.', [
    ['A barreira da ponte', 'Quatro salteadores e dois caçadores.', 'salteador*4 cacador*2', 'Os homens da barreira usam as cores de um barão por cima das cores do outro.', T(aberto)],
    ['Os homens sem soldo', 'Quatro mercenários.', 'mercenario*4', 'Soldados dispensados depois da colheita. O barão ainda lhes deve o verão inteiro.', T(mata)],
    ['Os que vieram da serra', 'Dois bárbaros e dois caçadores.', 'barbaro*2 cacador*2', 'O segundo barão contratou gente da serra e deu a eles o direito de saque.', T(mata, { arm: ['rede'] })],
    ['O campeão', 'Um cavaleiro errante e quatro guardas.', 'cavaleiro_errante:O_campeão_do_barão guarda*4', 'Um cavaleiro barra a estrada com o escudo de um barão e o recibo assinado pelos dois.', T(aberto, { moral: 10 })]
  ]);
  aventura('sino', 'O sino de São Orven', 574.5, 332.5, '3', 'B', 'ruina',
    'Há seis noites o sino da capela abandonada toca depois de escurecer. Em Várden, ninguém sobe a colina para ver quem puxa a corda.', [
    ['A torre do sino', 'Três guardas dispensados e dois salteadores.', 'guarda:Nelo guarda*2 salteador*2', 'A corda do sino é nova. No alto da torre há uma lanterna, um odre e restos de pão.', T(mata)],
    ['A cripta dos nichos', 'Seis esqueletos.', 'esqueleto*6', 'Há uma frase gravada sobre a porta: o dízimo repousa, e os mortos o guardam.', T(caverna, { arm: ['dardos'] })],
    ['O cofre do dízimo', 'O cobrador, um guarda, um anão e dois mercenários.', 'cobrador_de_impostos:Oswin guarda:Dario guerreiro_anao:Gorin mercenario*2', 'O túnel chegou ao cofre. O cobrador do barão recebe vocês com toda a educação e pede aos outros que não deixem testemunhas.', T(caverna, { moral: 10 })]
  ]);

  /* ---- serra ao sul ---- */
  aventura('asteran', 'Os túmulos de Asteran', 586, 372, '7', 'C', 'cemiterio',
    'Alguém abre os túmulos de Asteran e leva apenas os sinetes de osso. O vigário da serra não tem como pagar bem, e mesmo assim oferece tudo o que tem.', [
    ['A fenda no teto', 'Quatro carniçais e dois ghasts.', 'carnical*4 ghast*2', 'A neve abriu uma fenda no teto do depósito. Ao pé da parede há uma escada nova e uma vela ainda mole.', T(mata)],
    ['A câmara das caixas', 'Oito esqueletos e dois wights.', 'esqueleto*8 wight*2', 'As caixas de sinetes estão viradas. Os mortos procuram entre os ossos o par que falta.', T(caverna)],
    ['O corredor de baixo', 'Duas múmias e três esqueletos.', 'mumia*2 esqueleto*3', 'As galerias baixas guardam os que ninguém veio buscar.', T(caverna, { arm: ['lamina'] })],
    ['A outra passagem', 'Um sacerdote negro, quatro cultistas e quatro esqueletos.', 'sacerdote_negro cultista*4 esqueleto*4', 'Uma passagem recente entra na galeria por trás. Cheira a mel e a cera negra.', T(caverna, { arm: ['glifo'] })],
    ['A cripta sem nome', 'Uma necromante e três wights.', 'necromante:A_compradora_de_ossos wight*3', 'A mulher segura um crânio com o maxilar preso por uma tira de linho. Faz a ele uma pergunta e espera a resposta antes de olhar para vocês.', T(caverna, { moral: 10 })]
  ]);
  aventura('encosta', 'A encosta proibida', 573, 384, '8', 'C', 'montanha',
    'Os velhos proíbem escavar aquela encosta e já não lembram o motivo. Uma companhia de mineiros chegou com picaretas novas.', [
    ['O acampamento vazio', 'Três ogros e quatro kobolds.', 'ogro*3 kobold*4', 'As panelas ainda estão quentes. Os mineiros largaram as ferramentas todas do mesmo lado do caminho.', T(mata)],
    ['A galeria nova', 'Um bulette e um ankheg.', 'bulette ankheg', 'O chão da galeria treme antes de se abrir.', T(caverna)],
    ['Os que rezam à rocha', 'Dois ogros, seis kobolds e um sacerdote negro.', 'ogro*2 kobold*6 sacerdote_negro', 'Um altar de picaretas partidas, diante de uma parede vitrificada. Os que se ajoelham ali não são os mineiros.', T(caverna, { arm: ['fosso', 'pedra'] })],
    ['O que dormia', 'Um dragão azul jovem e quatro kobolds.', 'dragao_azul_jovem:O_que_dormia kobold*4', 'A parede do fundo respira. Uma pálpebra do tamanho de um escudo se levanta.', T(caverna, { moral: 10 })]
  ]);

  /* ---- entre Várden e o Eren ---- */
  aventura('torre', 'A torre sem barão', 563, 319, '5', 'B', 'ruina',
    'O barão morreu no inverno, diante de testemunhas. Os criados dizem que ele continua a dar ordens e que ficou mais gentil.', [
    ['O portão', 'Um sargento e cinco guardas.', 'sargento_guarda guarda*5', 'Os guardas do portão têm ordem de não deixar entrar quem conheceu o barão.', T(aberto)],
    ['A cozinha', 'Três doppelgangers e um mímico.', 'doppelganger*3 mimico', 'O cozinheiro e os dois ajudantes têm o mesmo rosto.', T(mata)],
    ['As ameias', 'Três gárgulas.', 'gargula*3', 'As estátuas das ameias olham para dentro da torre.', T(mata)],
    ['O quarto do barão', 'Quatro doppelgangers e um mago errante.', 'doppelganger:O_barão doppelganger*3 mago_errante', 'O barão recebe vocês na cama. Atrás do cortinado há outros dois barões, ainda sem o nariz pronto.', T(mata, { moral: 10 })]
  ]);
  aventura('barcas', 'A barca do Eren', 562, 290.5, '5', 'B', 'pantano',
    'Os barqueiros do Eren não atravessam mais depois do meio-dia. Três barcas voltaram à margem sem ninguém.', [
    ['O embarcadouro', 'Três crocodilos.', 'crocodilo*3', 'Uma barca gira sozinha na corrente, com a carga intacta e o banco do barqueiro molhado de sangue.', T(brejo)],
    ['O cavalo na margem', 'Três kelpies.', 'kelpie*3', 'Um cavalo escuro, encilhado, espera à beira da água. Há mais dois atrás dos juncos.', T(brejo)],
    ['A ilha do meio', 'Um troll e dois merrows.', 'troll merrow*2', 'Na ilha há uma pilha de botas, separadas por tamanho.', T(brejo)],
    ['O braço morto', 'Uma hidra e uma naga d’água.', 'hidra naga_d_agua:A_que_guarda_o_fundo', 'A água do braço morto não corre. Várias cabeças saem dela ao mesmo tempo, e são todas do mesmo corpo.', T(brejo, { moral: 10 })]
  ]);
  aventura('ithren', 'As ruas sob a mata', 553, 268, '6', 'B', 'floresta',
    'Um vendaval arrancou uma faia na orla de Ithren. Sob as raízes há lajes, e os elfos pagam a quem desça antes que anoiteça.', [
    ['A linha dos carvalhos', 'Duas aranhas de fase e duas aranhas gigantes.', 'aranha_de_fase*2 aranha_gigante*2', 'Os carvalhos deixam de crescer numa linha reta, da largura de uma rua. Há teia entre os troncos.', T(mata)],
    ['Os sentinelas', 'Oito esqueletos e um wight.', 'esqueleto*8 wight', 'Uma malha de raízes secas cobre os elmos. Quando a luz chega perto, eles se voltam.', T(mata)],
    ['A praça afundada', 'Um montículo ambulante.', 'monticulo_ambulante', 'A praça está cheia de folhas até o joelho. No meio dela, o monte de folhas se levanta.', T(mata)],
    ['A casa dos nomes', 'Duas aparições e três esqueletos.', 'aparicao*2 esqueleto*3', 'Milhares de placas de marfim cobrem as paredes. Alguém lê os nomes em voz baixa, e são duas vozes.', T(mata)],
    ['O último comandante', 'Um cavaleiro da morte e um wight.', 'cavaleiro_da_morte:O_último_comandante wight', 'O comandante da guarnição nunca recebeu a ordem de retirada. Ele pergunta a vocês se a trouxeram.', T(mata, { moral: 10 })]
  ]);
  aventura('brejo', 'As três do brejo', 543, 306, '7', 'C', 'pantano',
    'As aldeias do brejo deixam um berço vazio à porta, para que ninguém venha buscar o outro.', [
    ['O caminho de tábuas', 'Seis estirges e dois catoblepas.', 'estirge*6 catoblepas*2', 'O caminho de tábuas acaba no meio da água. As últimas tábuas foram arrancadas esta manhã.', T(brejo)],
    ['Os homens de palha', 'Seis zumbis e dois ghasts.', 'zumbi*6 ghast*2', 'Espantalhos guardam um campo onde nada foi semeado. Debaixo da palha há gente.', T(brejo)],
    ['A casa sobre estacas', 'Um troll e dois ogros.', 'troll ogro*2', 'Um troll e dois ogros esfregam o chão de joelhos, com medo de quem está lá em cima.', T(brejo)],
    ['As três', 'Uma annis, uma bruxa verde e uma bruxa do mar.', 'annis:A_mais_velha bruxa_verde:A_do_meio bruxa_do_mar:A_mais_nova', 'Três mulheres discutem quem fica com quem. Ao ver vocês, concordam pela primeira vez.', T(brejo, { moral: 10 })]
  ]);

  /* ---- além de Ostren ---- */
  aventura('oficina', 'A oficina dos enxertos', 518, 318, '8', 'C', 'ruina',
    'Nas cocheiras de uma oficina de Ordan, abandonada desde a guerra, alguma coisa ainda dá de comer aos animais.', [
    ['Os pastos cercados', 'Dois ursos-coruja e duas cocatrizes.', 'urso_coruja*2 cocatriz*2', 'As cercas são novas, e as ovelhas do pasto são de pedra.', T(aberto)],
    ['As gaiolas', 'Duas mantícoras e três homúnculos.', 'manticora*2 homunculo*3', 'Criaturas do tamanho de um gato abrem as gaiolas por dentro e ficam para ver.', T(mata)],
    ['O corredor dos moldes', 'Um golem de argila e três armaduras animadas.', 'golem_de_argila armadura_animada*3', 'Os moldes têm a forma de homens grandes. Um deles está vazio e ainda úmido.', T(caverna, { arm: ['lamina'] })],
    ['A mesa de costura', 'Um golem de carne, um leucrotta e três homúnculos.', 'golem_de_carne leucrotta homunculo*3', 'Sobre a mesa há linha encerada, agulhas curvas e um pedido escrito há oitocentos anos.', T(caverna)],
    ['O último enxerto', 'Uma quimera e um gorgon.', 'quimera:O_último_enxerto gorgon', 'Três cabeças disputam a mesma tigela. A quarta tigela, maior, já está vazia.', T(mata, { moral: 10 })]
  ]);

  /* ================= trilhas ================= */
  const trilha = (a, b) => { const p = CC.ponto(a), q = CC.ponto(b); CC.CAMINHOS.push([a, b, Math.max(1, Math.round(Math.hypot(p.x - q.x, p.y - q.y) * 4 / 30))]); };
  [['terror', 'moinho'], ['goblinoides', 'tributos'], ['moinho', 'varden'], ['tributos', 'varden'], ['varden', 'sino'], ['terror', 'asteran'], ['asteran', 'encosta'],
    ['varden', 'torre'], ['torre', 'barcas'], ['barcas', 'ithren'], ['torre', 'brejo'], ['barcas', 'brejo'], ['torre', 'ostren'], ['brejo', 'ostren'], ['ostren', 'oficina']].forEach(([a, b]) => trilha(a, b));

  /* ================= as noites de Ostren ================= */
  /* Cada descanso longo na estalagem de Ostren abre uma batalha, na ordem, até a sétima. O jogo não avisa antes.
     Vencida a sétima, a cidade agradece e nada disso volta a acontecer. Não aparece no mapa nem na lista de aventuras. */
  // [título, o que acorda o grupo, criaturas, planta do lugar, o que se conta pela manhã, opções]
  const NOITES = [
    ['O beco', 'Depois da meia-noite, o vigia da rua para de cantar as horas no meio de uma palavra. Da janela vê-se a lanterna dele caída, e vultos curvados em volta.',
      'ghast carnical*2 zumbi*3', 'rua', 'O vigia vai viver. A estalajadeira lava os degraus antes que amanheça e diz que foram cães. Ninguém na rua discorda.'],
    ['O porão da estalagem', 'As tábuas do quarto estalam por baixo. No porão, alguém arrasta os barris para longe de um buraco na parede.',
      'homem_rato*4 rato_gigante*4', 'porao', 'O buraco dá nos esgotos. Num dos mortos vocês reconhecem o homem que carregou a bagagem do grupo na chegada.'],
    ['A praça da lua', 'Um uivo responde a outro dentro das muralhas. A guarda fecha o portão do quartel por dentro e apaga as luzes.',
      'lobisomem*3 lobo_atroz*2', 'praca', 'Pela manhã falta gente em três bancas da feira. Os vizinhos arrumam a mercadoria deles e não perguntam por ninguém. Um menino diz que os cães do barão sempre voltam para o castelo.', { tesouro: 'B' }],
    ['A oficina do relojoeiro', 'O relógio da torre bate treze horas. Na oficina, do outro lado da rua, há luz e um barulho de passos pesados demais para um homem velho.',
      'golem_de_carne homunculo*4', 'salao', 'Nas prateleiras da oficina há mãos, etiquetadas com nomes e datas. As encomendas têm todas o mesmo selo: o do barão Osric Ravel.'],
    ['O cemitério alto', 'O sino do templo toca a finados, e o sacristão jura que está na cama. No cemitério alto, as lajes estão sendo empurradas de baixo.',
      'wight*3 zumbi*4', 'cemiterio', 'As covas abertas são dos últimos trinta anos, e em todas o caixão foi pregado por fora. O padre mostra a vocês o livro dos mortos: há trinta anos os barões Ravel envelhecem e são enterrados, e ninguém nunca viu o corpo.'],
    ['As noivas', 'Batem de leve à porta do quarto. Duas mulheres de vestido antigo pedem licença para entrar, e quando ninguém responde, sorriem e pedem de novo.',
      'vampiro:Noiva_de_Ravel vampiro:Noiva_mais_nova', 'salao', 'Os vestidos se desfazem em pó. Num dos dedos ficou um anel com o brasão da cidade. Do alto do castelo, alguém fecha uma janela que nunca tinha sido vista aberta.', { tesouro: 'B' }],
    ['O barão', 'Não há sino nem uivo. O quarto está gelado, a porta está aberta, e há um caminho de velas acesas da escada até a cripta do castelo. O barão Osric Ravel espera sentado e pede desculpas pelo barulho das outras noites.',
      'vampiro:Barão_Osric_Ravel lobisomem:O_cocheiro', 'cripta', '', { moral: 10, paragon: 2 }]
  ];
  const bl = (c0, r0, w, h) => { const l = []; for (let r = r0; r < r0 + h; r++) for (let c = c0; c < c0 + w; c++) l.push([c, r, 'pedra']); return l; };
  const CRIPTA = [...bl(0, 0, 18, 1), ...bl(0, 12, 18, 1), ...bl(6, 2, 1, 2), ...bl(6, 9, 1, 2), ...bl(9, 4, 1, 1), ...bl(9, 8, 1, 1), ...bl(12, 2, 1, 2), ...bl(12, 9, 1, 2)];
  const montarNoite = ([titulo, abre, gr, planta, , o]) => {
    const b = CC.montarEncontro(gr, { planta: planta === 'cripta' ? CRIPTA : CC.PLANTAS[planta], msg: abre });
    if (planta === 'rua' || planta === 'praca') b.mapa.pintura = 'rua';
    b.nome = titulo === 'O barão' ? 'A cripta do castelo' : titulo;
    if (o && o.moral) for (const u of b.unidades) if (!u.pj && u.moral) u.moral += o.moral;
    if (o && o.paragon) {
      const v = b.unidades.find(u => u.monstroId === 'vampiro'); v.paragon = { restam: o.paragon }; v.moral = null;
      b.msg('O barão é um Paragon com ' + o.paragon + ' conjuntos de PV. Ele age uma vez por conjunto restante, em cada rodada.', 'erro');
    }
    return b;
  };
  CC.NOITES = {
    id: 'ostren_noites', nome: 'As noites de Ostren', cidade: 'ostren', nivel: '6 a 7', tesouro: 'C', semMapa: true,
    fim: ['Ostren agradece', 'Quando vocês saem do castelo já é dia, e a praça está cheia. É a primeira vez em trinta anos que alguém de Ostren sai de casa antes do sol sem olhar para cima.<br><br>A estalajadeira devolve a chave do quarto e não aceita pagamento por esta noite. O padre risca do livro o nome de Osric Ravel. O mais velho da feira fala por todos, e fala pouco: a cidade sabia, teve medo, e pede perdão por ter deixado vocês dormirem sem aviso.<br><br><b>Ostren está livre do vampiro. A cidade não vai esquecer quem a salvou.</b>'],
    batalhas: NOITES.map((n, i) => Object.assign({ id: 'ostren' + (i + 1), nome: n[0], abre: n[1], depois: n[4], teto: !['rua', 'praca', 'cemiterio'].includes(n[3]), nova: () => montarNoite(n) }, i === NOITES.length - 1 ? { tesouro: 'C' } : n[5] && n[5].tesouro ? { tesouro: n[5].tesouro } : {}))
  };
  // A noite que espera o grupo depois do descanso longo, ou -1.
  CC.proximaNoite = () => CC.local !== CC.NOITES.cidade || CC.concluidas[CC.NOITES.id] ? -1 : CC.progresso[CC.NOITES.id] || 0;
})(typeof window !== 'undefined' ? window : globalThis);
