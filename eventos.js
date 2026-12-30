/* Situações que pedem perícias: no descanso longo em um povoado e nos ermos. */
(function (root) {
  'use strict';
  const CC = root.CC, d = n => CC.d(n);
  const grupo = () => CC.grupoIds.map(id => CC.ELENCO.find(e => e.id === id)).filter(e => e && !e.morto);
  const um = l => l[Math.floor(Math.random() * l.length)];

  // opção com teste: [rótulo, perícia, CD, [texto, efeito] se passar, [texto, efeito] se falhar]
  const T = (r, p, cd, ok, no) => ({ r, p, cd, ok, no });
  // opção sem teste: [rótulo, texto, efeito]
  const S = (r, txt, ef) => ({ r, ok: [txt, ef || {}] });
  const L = [];
  const ev = (id, onde, titulo, texto, ops, extra) => L.push(Object.assign({ id, onde, titulo, texto, ops }, extra || {}));
  CC.EVENTOS = L;

  /* ================= em qualquer povoado ================= */
  ev('bolsa', 'cidade', 'Dedos na bolsa', 'No mercado, um homem de capuz esbarra em um de vocês e segue andando depressa. A bolsa de moedas pesa menos.', [
    T('Perseguir pelas barracas', 'Atletismo', 12, ['O ladrão é alcançado junto ao chafariz. Na roupa dele há moedas de outras vítimas, e ninguém vem reclamá-las.', { xp: 75, mo: 15 }], ['O ladrão some entre as carroças com as vossas moedas.', { mo: -20 }]),
    T('Ler a multidão e achar o cúmplice', 'Intuição', 13, ['Um vendedor de fitas olha duas vezes para o mesmo beco. Ali está o ladrão, dividindo o ganho.', { xp: 75, mo: 10 }], ['Vocês acusam o homem errado, que exige reparação diante de todos.', { mo: -25 }]),
    T('Encurralar no beco', 'Percepção', 13, ['Vocês chegam ao beco antes dele, e ele devolve tudo sem discutir.', { xp: 75 }], ['O beco é a porta da casa dele, e os companheiros estão à espera.', { combate: 'ladrao_de_guilda*3' }])
  ]);
  ev('briga', 'cidade', 'Canecas no ar', 'Uma discussão sobre dados vira uma briga que toma o salão inteiro. Um banco passa por cima da vossa mesa.', [
    T('Separar os brigões', 'Intimidação', 13, ['A voz basta, e os dois homens largam os bancos. O taverneiro paga a vossa conta e um pouco mais.', { xp: 75, mo: 10 }], ['Os dois lados decidem que vocês são o problema.', { combate: 'campones*5 mercenario', planta: 'salao' }]),
    T('Puxar uma canção que todos conheçam', 'Atuação', 13, ['Na segunda estrofe a sala canta junto, e o chapéu corre pelas mesas.', { xp: 100, mo: 18 }], ['Uma caneca acerta quem canta.', { dano: '1d6' }]),
    S('Sair pela porta dos fundos', 'Vocês saem antes que a guarda chegue.')
  ]);
  ev('acusacao', 'cidade', 'O dedo apontado', 'Uma mulher aponta para um de vocês na rua e grita que foi quem roubou o cofre do cunhado dela. A guarda já vem.', [
    T('Provar onde estiveram à noite', 'Persuasão', 13, ['O estalajadeiro confirma a história. A mulher se desculpa e paga pelo incômodo.', { xp: 75, mo: 10 }], ['O sargento não se convence e cobra a fiança.', { mo: -40 }]),
    T('Examinar o cofre arrombado', 'Investigação', 14, ['A fechadura foi aberta com a chave. O cunhado confessa antes do meio-dia, e a família paga pela vossa ajuda.', { xp: 150, mo: 30 }], ['Vocês mexem nas provas, e a guarda entende o pior.', { mo: -40 }]),
    S('Pagar ao sargento e seguir (25 mo)', 'O sargento guarda as moedas e esquece o assunto.', { mo: -25 })
  ]);
  ev('fanaticos', 'cidade', 'Os da cinza na testa', 'Um pregador e seus seguidores cercam a banca de uma curandeira. Dizem que as ervas dela trouxeram a má sorte e querem queimar tudo, com ela junto.', [
    T('Desmontar o sermão diante do povo', 'Religião', 13, ['O pregador troca os nomes dos próprios santos. O povo ri e vai embora, e a curandeira vos presenteia com um frasco.', { xp: 125, item: 'P:cura' }], ['O pregador chama vocês de cúmplices, e os seguidores sacam as facas.', { combate: 'cultista*5' }]),
    T('Ficar entre eles e a banca', 'Intimidação', 14, ['Ninguém quer ser o primeiro a avançar. A curandeira paga o que pode.', { xp: 125, mo: 20 }], ['O primeiro avança, e os outros atrás.', { combate: 'cultista*5' }]),
    S('Passar ao largo', 'A fumaça da banca sobe atrás de vocês.')
  ]);
  ev('peste', 'cidade', 'Panos nas janelas', 'Três casas de uma mesma rua penduraram panos amarelos. Há febre lá dentro, e ninguém entra para levar água.', [
    T('Cuidar dos doentes e achar a origem', 'Medicina', 13, ['O mal vem de um barril de farinha estragada. Em dois dias os panos descem, e a rua inteira vos paga como pode.', { xp: 175, mo: 25 }], ['A febre passa para quem cuidou dela.', { doente: 'febre vermelha' }]),
    T('Seguir a água até a fonte', 'Sobrevivência', 14, ['Há um animal morto no rego que abastece a rua. Retirado, a febre cede.', { xp: 150, mo: 15 }], ['Vocês bebem da mesma água antes de entender.', { doente: 'ferida podre' }]),
    S('Manter distância', 'Vocês tomam outro caminho.')
  ]);
  ev('enchente', 'cidade', 'A água na rua baixa', 'A chuva de três dias rompe o açude. A água sobe pela rua baixa, e há gente nos telhados.', [
    T('Nadar com uma corda até os telhados', 'Atletismo', 14, ['Todos descem pela corda. Os moradores juntam o que salvaram e vos pagam com isso.', { xp: 200, mo: 30 }], ['A correnteza vos joga contra um muro.', { dano: '2d6', xp: 50 }]),
    T('Organizar os barcos e as carroças', 'Condução', 13, ['As carroças fazem uma ponte e ninguém se perde.', { xp: 150, mo: 20 }], ['Uma carroça vira com a vossa carga dentro.', { racoes: -6 }]),
    S('Ficar no alto', 'Vocês ouvem os gritos até o anoitecer.')
  ]);
  ev('incendio', 'cidade', 'Fogo na forja', 'O telhado da forja pega fogo de madrugada. O aprendiz não saiu.', [
    T('Entrar e trazer o aprendiz', 'Acrobacia', 13, ['Vocês saem com o rapaz antes que a viga caia. O ferreiro abre o cofre em agradecimento.', { xp: 175, mo: 35 }], ['A viga cai no caminho de volta. O rapaz sai, e quem o trouxe sai queimado.', { dano: '2d6', xp: 100 }]),
    T('Formar a fila dos baldes', 'Persuasão', 12, ['A vizinhança obedece e o fogo não passa para as casas.', { xp: 100, mo: 10 }], ['A fila se desfaz e o fogo leva o depósito onde estavam parte das vossas provisões.', { racoes: -5 }])
  ]);
  ev('ratos', 'cidade', 'O porão do moleiro', 'O moleiro oferece paga a quem resolver o que come os seus sacos à noite.', [
    T('Montar armadilhas com o que houver', 'Manufatura', 13, ['Pela manhã não resta um rato de pé.', { xp: 100, mo: 20 }], ['As armadilhas só irritam o bando, que sobe pela escada.', { combate: 'rato_gigante*8', planta: 'porao' }]),
    S('Descer com as armas na mão', 'A escada range, e os olhos se acendem no escuro.', { combate: 'rato_gigante*8', planta: 'porao' }),
    S('Recusar', 'O moleiro fecha o alçapão.')
  ]);
  ev('aposta', 'cidade', 'Braço de ferro', 'Um estivador desafia a mesa: 20 mo de cada lado, um braço contra o outro.', [
    T('Aceitar', 'Atletismo', 13, ['A mão dele bate na madeira.', { xp: 50, mo: 20 }], ['A vossa mão bate na madeira.', { mo: -20 }]),
    T('Descobrir o truque dele', 'Percepção', 13, ['Há uma cunha sob o cotovelo do homem. A mesa obriga-o a pagar em dobro.', { xp: 75, mo: 40 }], ['Vocês acusam sem prova e pagam uma rodada para acalmar a sala.', { mo: -15 }]),
    S('Recusar', 'O estivador ri e procura outra mesa.')
  ]);
  ev('contrabando', 'cidade', 'Uma caixa sem dono', 'Um rapaz pede que guardem uma caixa até o amanhecer e promete 40 mo na volta.', [
    T('Abrir sem deixar marca', 'Ladinagem', 14, ['São frascos roubados do templo. Entregues ao sacerdote, rendem recompensa e um deles de presente.', { xp: 125, mo: 20, item: 'P:antidoto' }], ['O lacre se parte. O dono chega com os amigos.', { combate: 'salteador*4' }]),
    T('Arrancar a verdade do rapaz', 'Intuição', 13, ['Ele confessa de quem roubou. A guarda paga pela denúncia.', { xp: 100, mo: 30 }], ['Ele foge e deixa a caixa. A guarda a encontra convosco.', { mo: -30 }]),
    S('Recusar', 'O rapaz some na noite com a caixa.')
  ]);
  ev('crianca', 'cidade', 'Um nome gritado na noite', 'Uma menina não voltou para casa. A mãe percorre as ruas com uma lanterna.', [
    T('Seguir o rasto pequeno', 'Sobrevivência', 13, ['A menina dorme num forno de pão apagado. A vila inteira faz uma coleta.', { xp: 125, mo: 15 }], ['O rasto se perde na feira. Outra pessoa a acha, ao amanhecer.', {}]),
    T('Perguntar de porta em porta', 'Persuasão', 13, ['Um vizinho a viu seguir um cão até o celeiro.', { xp: 125, mo: 15 }], ['As portas não se abrem a forasteiros armados.', {}])
  ]);
  ev('mortos', 'cidade', 'O coveiro bate à porta', 'O coveiro jura que três covas amanheceram abertas por dentro.', [
    T('Reconsagrar o terreno antes da noite', 'Religião', 14, ['A terra fica quieta. O templo paga o serviço.', { xp: 150, mo: 30 }], ['O rito sai errado, e a terra se mexe toda de uma vez.', { combate: 'esqueleto*4 zumbi*3', planta: 'cemiterio' }]),
    S('Esperar de guarda entre as covas', 'À meia-noite, a primeira mão rompe a terra.', { combate: 'zumbi*4 carnical', planta: 'cemiterio' }),
    S('Não se meter', 'O coveiro vai bater em outra porta.')
  ]);
  ev('cobrador', 'cidade', 'O imposto do forasteiro', 'Um homem com um livro de registros exige 5 mo por cabeça armada.', [
    T('Conferir o selo do documento', 'Erudição', 13, ['O selo é de um senhor morto há anos. O falsário foge e deixa a bolsa.', { xp: 75, mo: 20 }], ['O selo é verdadeiro, e a multa pela dúvida também.', { mo: -30 }]),
    T('Negociar a taxa', 'Persuasão', 12, ['Ele aceita a metade e anota o resto como pago.', { xp: 50, mo: -10 }], ['Ele cobra o dobro pela conversa.', { mo: -30 }]),
    S('Pagar (20 mo)', 'Ele risca uma linha no livro e segue.', { mo: -20 })
  ]);
  ev('fera', 'cidade', 'O circo sem jaula', 'O urso de uma trupe arrebentou a corrente e está no meio da praça.', [
    T('Acalmar o animal', 'Adestramento', 13, ['O urso se senta. A trupe divide convosco a féria da semana.', { xp: 125, mo: 25 }], ['O urso entende a mão erguida como ataque.', { combate: 'urso', planta: 'praca' }]),
    S('Derrubar a fera', 'A praça se esvazia em volta de vocês.', { combate: 'urso', planta: 'praca' }),
    S('Deixar à guarda', 'A guarda resolve o caso, com gritos e redes.')
  ]);
  ev('escriba', 'cidade', 'A carta que ninguém lê', 'Um velho traz uma carta em letra antiga. Diz que é a escritura da casa de onde querem tirá-lo.', [
    T('Decifrar a escritura', 'Erudição', 14, ['A casa é dele por três gerações. Ele entrega as economias, apesar dos vossos protestos.', { xp: 125, mo: 20 }], ['A leitura errada custa a casa ao velho e a vocês a multa por falso testemunho.', { mo: -20 }]),
    S('Indicar outro leitor', 'O velho agradece e sai devagar.')
  ]);
  ev('assombro', 'cidade', 'Passos no sótão', 'A estalajadeira oferece a hospedagem de volta se descobrirem o que anda no sótão.', [
    T('Estudar os sinais', 'Ocultismo', 14, ['É um eco preso a um anel esquecido. Retirado o anel, o silêncio volta e o anel fica convosco.', { xp: 150, mo: 45 }], ['O que quer que seja passa através de vocês e deixa um frio que dói.', { dano: '1d8' }]),
    T('Subir sem fazer ruído', 'Furtividade', 13, ['É o sobrinho dela, que dorme lá escondido do pai. Ela paga mesmo assim.', { xp: 75, mo: 10 }], ['O soalho cede sob o vosso peso.', { dano: '1d6', mo: -10 }])
  ]);

  /* ================= de um povoado ================= */
  ev('v_guilda', 'vila', 'Contrato na Guilda', 'A Guilda de Mercenários procura quem resolva uma dívida de soldo antes que dois bandos se matem no pátio.', [
    T('Mediar o acordo', 'Persuasão', 14, ['Os dois capitães apertam as mãos. A Guilda paga a comissão.', { xp: 150, mo: 40 }], ['Um dos bandos conclui que vocês foram comprados.', { combate: 'mercenario*3', planta: 'praca' }]),
    T('Conferir as contas', 'Investigação', 14, ['O tesoureiro vinha raspando o livro. Os dois bandos vos pagam pela descoberta.', { xp: 150, mo: 50 }], ['As contas fecham do jeito errado, e a culpa cai sobre quem as fez.', { mo: -20 }]),
    S('Não se envolver', 'O pátio resolve a questão do seu jeito.')
  ]);
  ev('v_refugiados', 'vila', 'Carroças no portão', 'Famílias fugidas do sul acampam no portão de Allfrendfell, e a guarda quer expulsá-las à força.', [
    T('Falar ao capitão em nome delas', 'Persuasão', 13, ['O capitão cede um terreno. Uma das famílias vos entrega um frasco guardado para um dia pior.', { xp: 150, item: 'P:cura' }], ['O capitão vos multa por ajuntamento.', { mo: -25 }]),
    T('Levantar abrigos antes da noite', 'Sobrevivência', 13, ['Os abrigos ficam de pé, e a guarda deixa o assunto para depois.', { xp: 125, mo: 10 }], ['O vento leva os abrigos e parte das vossas provisões cedidas.', { racoes: -6 }]),
    S('Seguir adiante', 'Os gritos ficam no portão.')
  ]);
  ev('v_raide', 'vila', 'Tochas além da cerca', 'Goblins atravessam o campo em direção aos celeiros. O sino toca.', [
    T('Ler o plano do ataque', 'Percepção', 13, ['As tochas são um engodo. Vocês esperam no celeiro certo, e os goblins chegam desfalcados.', { combate: 'goblin*4', planta: 'rua', xp: 50 }], ['Vocês correm para o lado errado e voltam com o celeiro já cercado.', { combate: 'goblin*6 hobgoblin', planta: 'rua' }]),
    S('Ir direto aos celeiros', 'Os goblins já arrombam a primeira porta.', { combate: 'goblin*5 hobgoblin', planta: 'rua' })
  ]);
  ev('v_merey', 'vila', 'Um cliente inconveniente', 'Na Casa de Merey, um oficial embriagado desembainha a espada porque lhe negaram crédito.', [
    T('Desarmá-lo com palavras', 'Persuasão', 13, ['Ele guarda a espada e sai. A dona da casa paga em moedas.', { xp: 100, mo: 25 }], ['Ele chama os soldados que esperavam fora.', { combate: 'guarda*3 sargento_guarda', planta: 'salao' }]),
    T('Tomar a espada', 'Acrobacia', 14, ['A arma muda de mão antes que ele entenda.', { xp: 100, mo: 25 }], ['O fio passa rente.', { dano: '1d8' }])
  ]);
  ev('o_poco', 'oldtown', 'O poço da praça', 'A corda do poço de Oldtown subiu cortada. Há algo batendo nas pedras lá embaixo.', [
    T('Descer até a água', 'Atletismo', 14, ['Há um colono preso num nicho antigo, e junto dele moedas do tempo da cidade grande.', { xp: 150, mo: 40 }], ['A corda escorrega e a queda é funda.', { dano: '2d6' }]),
    T('Escutar antes de descer', 'Percepção', 13, ['É um homem a pedir socorro, e não um bicho. Ele é içado sem risco.', { xp: 100, mo: 10 }], ['Vocês descem prontos para a luta, e a luta está lá.', { combate: 'carnical*3', planta: 'porao' }]),
    S('Tapar o poço', 'Os colonos ficam sem água por uma semana.')
  ]);
  ev('o_ruina', 'oldtown', 'A parede que cede', 'Na obra da muralha velha, um arco desaba sobre os pedreiros.', [
    T('Escorar o arco', 'Manufatura', 13, ['As escoras seguram. Sob o entulho aparece uma caixa de moedas sem dono.', { xp: 125, mo: 35 }], ['O resto do arco vem abaixo.', { dano: '2d6' }]),
    T('Erguer as pedras', 'Atletismo', 14, ['Os homens saem com vida. A paga é modesta e sincera.', { xp: 125, mo: 20 }], ['A pedra escapa das mãos.', { dano: '1d8', xp: 40 }])
  ]);
  ev('o_herdeiro', 'oldtown', 'O dono antigo', 'Um homem bem vestido chega com capangas e uma escritura anterior ao incêndio. Quer a praça inteira.', [
    T('Examinar a escritura', 'Erudição', 14, ['A tinta é nova. O homem parte, e os colonos vos pagam.', { xp: 175, mo: 30 }], ['Os capangas não gostam de ver o patrão chamado de falsário.', { combate: 'mercenario*3 salteador', planta: 'praca' }]),
    T('Fazer os capangas recuarem', 'Intimidação', 14, ['Eles decidem que o soldo não vale a briga.', { xp: 150, mo: 20 }], ['Eles decidem que vale.', { combate: 'mercenario*3 salteador', planta: 'praca' }])
  ]);
  ev('o_cinza', 'oldtown', 'Vento de cinza', 'Um temporal levanta a cinza das ruínas e sufoca quem está na rua. Os velhos da vila não conseguem respirar.', [
    T('Levar os velhos para o porão certo', 'Sobrevivência', 13, ['O porão escolhido fecha bem, e todos atravessam a noite.', { xp: 150, mo: 15 }], ['Vocês erram o caminho e engolem cinza.', { dano: '1d8', doente: 'tosse cinzenta' }]),
    T('Tratar os pulmões', 'Medicina', 13, ['Panos úmidos e calma salvam a todos.', { xp: 150, mo: 20 }], ['O mal pega também em quem trata.', { doente: 'tosse cinzenta' }])
  ]);
  ev('c_festa', 'colmeal', 'O concurso de tortas', 'A aldeia insiste que um de vocês seja juiz do concurso de tortas. As duas finalistas não se falam há vinte anos.', [
    T('Anunciar um empate que agrade', 'Persuasão', 13, ['As duas se abraçam pela primeira vez em vinte anos. A aldeia vos abastece.', { xp: 100, racoes: 12 }], ['As duas famílias deixam de vender a vocês por um dia, e cobram a louça quebrada.', { mo: -15 }]),
    T('Julgar pela verdade', 'Percepção', 13, ['O veredito é justo e ninguém consegue contestá-lo.', { xp: 100, mo: 15 }], ['Havia castanha na torta.', { dano: '1d4' }])
  ]);
  ev('c_abelhas', 'colmeal', 'O enxame fugido', 'As colmeias viraram, e o enxame cobre a porta da toca onde há um bebê.', [
    T('Conduzir o enxame com fumaça', 'Adestramento', 13, ['O enxame volta às caixas. A paga vem em mel e moedas.', { xp: 125, mo: 15, racoes: 7 }], ['O enxame escolhe vocês.', { dano: '1d8' }]),
    T('Entrar por trás da toca', 'Furtividade', 13, ['O bebê sai pela chaminé nos vossos braços.', { xp: 125, mo: 20 }], ['A toca é estreita para gente grande.', { dano: '1d6' }])
  ]);
  ev('c_gado', 'colmeal', 'Pegadas no pomar', 'Algo arranca as macieiras pela raiz. Os halflings pedem que alguém passe a noite de vigia.', [
    T('Seguir os rastos ainda de dia', 'Sobrevivência', 13, ['Os rastos levam a uma vara de javalis presa num barranco. Vocês a tocam para longe.', { xp: 125, mo: 20 }], ['Vocês encontram os javalis no escuro.', { combate: 'javali*4', planta: 'pomar' }]),
    S('Ficar de vigia', 'No meio da noite, o chão treme entre as árvores.', { combate: 'javali*4', planta: 'pomar' }),
    S('Recusar', 'Pela manhã há menos duas árvores.')
  ]);
  ev('p_barco', 'porto', 'Vela rasgada na arrebentação', 'Um temporal joga um barco de pesca contra as pedras. Há gente agarrada ao casco.', [
    T('Nadar até eles', 'Atletismo', 15, ['Os pescadores chegam à areia. A vila vos trata como gente da casa.', { xp: 200, mo: 35 }], ['O mar vos devolve à praia sem fôlego e sem parte do que levavam.', { dano: '2d6', mo: -10 }]),
    T('Manobrar um bote de resgate', 'Condução', 14, ['O bote vai e volta duas vezes sem virar.', { xp: 175, mo: 30 }], ['O bote vira.', { dano: '1d8', racoes: -5 }]),
    S('Acender fogueiras na praia', 'Alguns chegam guiados pela luz.', { xp: 50 })
  ]);
  ev('p_rede', 'porto', 'O que veio na rede', 'Os pescadores puxam na rede uma criatura de escamas, viva. Metade quer matá-la e metade teme a vingança do mar.', [
    T('Entender o que ela tenta dizer', 'Intuição', 14, ['Ela pede a água e deixa no convés pérolas tortas.', { xp: 150, mo: 45 }], ['Os parentes dela chegam antes da resposta.', { combate: 'sahuagin*4', planta: 'cais' }]),
    T('Convencer os pescadores a soltá-la', 'Persuasão', 13, ['A rede é cortada. Na manhã seguinte há peixe de sobra no cais.', { xp: 125, racoes: 10 }], ['Matam a criatura, e a noite traz a resposta.', { combate: 'sahuagin*4', planta: 'cais' }])
  ]);
  ev('p_marinheiros', 'porto', 'Recrutadores no cais', 'Dois homens com porretes arrastam um jovem para um navio sem bandeira.', [
    T('Mandar soltarem o rapaz', 'Intimidação', 13, ['Eles largam o rapaz. O pai dele paga o que tem.', { xp: 125, mo: 25 }], ['Do navio descem os outros.', { combate: 'pirata*4', planta: 'cais' }]),
    T('Cortar as amarras do navio sem ser visto', 'Furtividade', 14, ['O navio deriva, e os homens correm para salvá-lo. O rapaz foge.', { xp: 150, mo: 20 }], ['A faca é vista antes da corda.', { combate: 'pirata*4', planta: 'cais' }]),
    S('Virar o rosto', 'O navio parte com a maré.')
  ]);

  ev('d_cheia', 'varden', 'A marca da cheia', 'O rio subiu durante a noite até a marca mais alta do cais, e o celeiro da semente está do lado errado do dique.', [
    T('Fechar o dique antes do meio-dia', 'Manufatura', 13, ['O dique aguenta. Cada família de Várden separa um pouco da semente salva para vocês.', { xp: 125, racoes: 10, mo: 10 }], ['O dique cede com vocês em cima dele.', { dano: '1d8' }]),
    T('Carregar a semente para a colina', 'Atletismo', 13, ['O último saco sobe com a água já na porta.', { xp: 125, mo: 20 }], ['Metade da semente se perde, e parte das vossas provisões vai no lugar dela.', { racoes: -6 }])
  ]);
  ev('d_cobrador', 'varden', 'O sargento conta de novo', 'O sargento do barão diz que faltam moedas na coleta e quer revistar todas as casas. A aldeia olha para vocês.', [
    T('Refazer a conta diante dele', 'Investigação', 13, ['O sargento tinha contado duas vezes o mesmo saco. Ele paga para que ninguém repita a história.', { xp: 125, mo: 30 }], ['A vossa conta dá um número pior que a dele.', { mo: -20 }]),
    T('Convencê-lo a partir hoje', 'Persuasão', 14, ['Ele prefere a estrada a mais uma noite em Várden.', { xp: 125, mo: 15 }], ['Ele parte, depois de cobrar de vocês a diferença.', { mo: -25 }]),
    S('Não se meter', 'A revista dura até a noite, e as moedas não aparecem.')
  ]);
  ev('d_colina', 'varden', 'Luz na colina', 'Uma luz sobe devagar para o cemitério velho. Os aldeões fecham as janelas daquele lado.', [
    T('Seguir a luz sem ser visto', 'Furtividade', 13, ['É uma viúva que leva sopa ao marido enterrado. Vocês a acompanham até em casa, e a filha dela paga o favor.', { xp: 100, mo: 10 }], ['Há ladrões de túmulo na colina, e eles veem vocês primeiro.', { combate: 'salteador*4', planta: 'cemiterio' }]),
    S('Subir de armas na mão', 'São ladrões de túmulo, e não estão dispostos a dividir.', { combate: 'salteador*4', planta: 'cemiterio' }),
    S('Fechar a janela também', 'A luz some antes do amanhecer.')
  ]);
  ev('s_castelo', 'ostren', 'As chaves do castelo', 'O conselho de Ostren abriu o castelo do barão e não sabe o que fazer com os aposentos fechados. Pede que vocês entrem primeiro.', [
    T('Procurar os cofres atrás das paredes', 'Percepção', 14, ['Há uma arca atrás do retrato de família. O conselho dá a vocês a parte combinada.', { xp: 175, mo: 50 }], ['O que há atrás da parede é uma armadilha velha, ainda bem azeitada.', { dano: '2d6' }]),
    T('Ler o que o barão deixou escrito', 'Erudição', 14, ['São trinta anos de cartas de quem pediu socorro. O conselho as devolve às famílias e recompensa quem as achou.', { xp: 175, mo: 35 }], ['A letra é clara, e a leitura tira o sono de quem a fez.', {}])
  ]);
  ev('s_relojoeiro', 'ostren', 'O relógio da torre', 'Sem o relojoeiro, o relógio da torre bate quando quer. Metade da cidade tem medo do barulho e a outra metade tem medo do silêncio.', [
    T('Consertar o mecanismo', 'Manufatura', 14, ['O relógio volta a bater doze. A feira inteira aplaude na hora certa.', { xp: 150, mo: 35 }], ['Uma engrenagem solta desce a escada antes de vocês.', { dano: '1d8' }]),
    T('Desmontar o que não é relógio', 'Ocultismo', 14, ['Entre as engrenagens há peças que serviam a outra coisa. O templo paga para que sejam derretidas.', { xp: 150, mo: 45 }], ['Uma das peças ainda obedece ao dono antigo.', { combate: 'homunculo*3', planta: 'salao' }])
  ]);
  ev('s_viuvas', 'ostren', 'Os nomes no muro', 'As famílias de Ostren gravam no muro do cemitério os nomes de quem o barão levou. Pedem a vocês que digam quem viram e como estava.', [
    T('Contar com cuidado o que viram', 'Intuição', 13, ['Três famílias deixam de esperar. Uma delas oferece a vocês o que guardava para o resgate.', { xp: 150, mo: 30 }], ['Vocês dizem um nome errado, e uma mãe perde o filho pela segunda vez.', {}]),
    S('Dizer que não viram rostos', 'Eles agradecem e gravam mais um nome.', { xp: 50 })
  ]);

  /* ================= nos ermos ================= */
  const E = (id, titulo, texto, ops, terr) => ev(id, 'ermos', titulo, texto, ops, terr ? { terr: terr.split(' ') } : null);
  E('e_carroca', 'Roda partida', 'Um mercador está parado com a roda em pedaços e a carga exposta.', [
    T('Consertar a roda', 'Manufatura', 13, ['A carroça anda. O mercador paga em moedas.', { xp: 75, mo: 25 }], ['A roda se parte de vez, e ele não paga por isso.', {}]),
    T('Ver se é uma emboscada', 'Percepção', 13, ['Há homens no mato. Descobertos, eles fogem, e o mercador, que era cúmplice, deixa a bolsa.', { xp: 100, mo: 20 }], ['Era uma emboscada.', { combate: 'salteador*4' }]),
    S('Passar adiante', 'O homem vos amaldiçoa em voz baixa.')
  ]);
  E('e_ponte', 'O pedágio', 'Homens armados esticaram uma corda na passagem e cobram 10 mo por cabeça.', [
    T('Fazê-los acreditar que há mais de vocês', 'Intimidação', 14, ['A corda cai. Eles deixam para trás a arrecadação do dia.', { xp: 125, mo: 30 }], ['Eles contam as vossas cabeças e avançam.', { combate: 'salteador*4 cacador' }]),
    T('Contornar pelo mato', 'Furtividade', 13, ['Vocês passam sem um estalo.', { xp: 75 }], ['Um galho se parte.', { combate: 'salteador*4 cacador' }]),
    S('Pagar (40 mo)', 'A corda baixa.', { mo: -40 })
  ]);
  E('e_ferido', 'Um homem na vala', 'Um viajante ferido pede água. Diz que o deixaram para morrer há dois dias.', [
    T('Tratar as feridas', 'Medicina', 13, ['Ele sobrevive e revela onde enterrou o que os ladrões não acharam.', { xp: 100, mo: 35 }], ['Ele morre nas vossas mãos, e a ferida dele passa para quem a lavou.', { doente: 'ferida podre' }]),
    T('Julgar a história dele', 'Intuição', 13, ['A história é verdadeira. Levado ao próximo pouso, ele paga com o anel.', { xp: 100, mo: 20 }], ['Ele é a isca. Os companheiros saem das moitas.', { combate: 'salteador*3 ladrao_de_guilda' }]),
    S('Deixar água e seguir', 'Ele segura o odre com as duas mãos.')
  ]);
  E('e_peregrinos', 'Os peregrinos descalços', 'Um grupo de peregrinos pede escolta até a próxima curva, onde dizem ter visto vultos.', [
    T('Bater o caminho à frente', 'Sobrevivência', 13, ['Os vultos eram veados. Os peregrinos repartem o pão.', { xp: 75, racoes: 6 }], ['Os vultos não eram veados.', { combate: 'gnoll*3 hiena*2' }]),
    T('Partilhar o rito deles', 'Religião', 12, ['A bênção da noite vos acompanha, com um frasco de presente.', { xp: 75, item: 'P:cura' }], ['Vocês erram a resposta do rito, e eles se afastam ofendidos.', {}])
  ]);
  E('e_inquisidor', 'Perguntas na estrada', 'Um inquisidor e sua escolta barram o caminho e querem saber em que vocês creem.', [
    T('Responder com o catecismo', 'Religião', 14, ['Ele se dá por satisfeito e partilha notícias da região.', { xp: 100 }], ['A resposta é heresia, e a multa é alta.', { mo: -50 }]),
    T('Desviar o assunto', 'Persuasão', 14, ['Ele fala de si por uma hora e esquece a pergunta.', { xp: 100 }], ['Ele ordena a prisão.', { combate: 'inquisidor guarda*3' }])
  ]);
  E('e_travessia', 'A passagem levada', 'A água engrossou e levou a passagem. Há uma corda presa do outro lado.', [
    T('Atravessar a nado e amarrar a corda', 'Atletismo', 14, ['Todos passam secos. Na margem há um fardo perdido por outro viajante.', { xp: 100, mo: 20 }], ['A água leva o nadador contra as pedras e parte das provisões.', { dano: '1d8', racoes: -5 }]),
    T('Achar um vau', 'Sobrevivência', 13, ['O vau está meia légua acima.', { xp: 75 }], ['O vau não era vau.', { racoes: -7 }])
  ], 'floresta montanha planicie pantano');
  E('e_nevoa', 'A névoa que chama', 'Uma voz conhecida chama um de vocês de dentro da névoa.', [
    T('Reconhecer o engano', 'Ocultismo', 14, ['A voz se cala. Onde ela estava há os bens de quem a atendeu.', { xp: 150, mo: 30 }], ['Vocês seguem a voz até o atoleiro.', { combate: 'zumbi*4 carnical' }]),
    T('Amarrar-se uns aos outros e marchar', 'Sobrevivência', 13, ['Ao meio-dia a névoa abre no rumo certo.', { xp: 75 }], ['Vocês andam em círculo e gastam as provisões.', { racoes: -8 }])
  ], 'pantano floresta litoral');
  E('e_desmoronamento', 'Pedras soltas', 'O caminho geme acima de vocês, e as primeiras pedras descem.', [
    T('Saltar para fora do caminho', 'Acrobacia', 13, ['A avalanche passa rente e descobre um veio de prata.', { xp: 100, mo: 30 }], ['Uma pedra alcança quem vinha à frente.', { dano: '2d6' }]),
    T('Perceber o primeiro estalo', 'Percepção', 14, ['O grupo recua a tempo.', { xp: 75 }], ['O aviso chega tarde para a bagagem.', { racoes: -6, dano: '1d6' }])
  ], 'montanha vulcao');
  E('e_sede', 'O poço seco', 'O poço marcado no caminho tem só areia no fundo.', [
    T('Cavar onde a areia é escura', 'Sobrevivência', 15, ['A água sobe devagar, clara o bastante.', { xp: 125 }], ['A sede cobra o seu preço.', { dano: '1d6', todos: true }]),
    T('Seguir o voo das aves', 'Percepção', 14, ['Há um olho-d’água entre duas pedras, e um fardo esquecido ao lado.', { xp: 125, mo: 15 }], ['As aves eram de carniça.', { combate: 'hiena*4' }])
  ], 'deserto estepe');
  E('e_nevasca', 'A neve de lado', 'O vento vira, e a neve apaga o caminho em minutos.', [
    T('Cavar abrigo na neve', 'Sobrevivência', 15, ['O abrigo segura a noite inteira.', { xp: 150 }], ['O frio entra nos ossos.', { dano: '1d8', todos: true }]),
    T('Forçar a marcha até as rochas', 'Atletismo', 14, ['Entre as rochas há lenha deixada por caçadores.', { xp: 125 }], ['A marcha consome as forças e a comida.', { racoes: -8, dano: '1d6' }])
  ], 'neve');
  E('e_cacador', 'O laço no caminho', 'Um dos vossos quase pisa num laço de caça armado para coisa grande.', [
    T('Desarmar e levar as peças', 'Ladinagem', 13, ['O ferro vale moedas no próximo povoado.', { xp: 75, mo: 20 }], ['O laço fecha.', { dano: '1d8' }]),
    T('Achar o dono e conversar', 'Persuasão', 13, ['O caçador vende carne seca pelo preço de amigo e não cobra nada.', { xp: 75, racoes: 10 }], ['Ele acha que vocês roubam a caça dele.', { combate: 'cacador*3 lobo*2' }])
  ], 'floresta planicie estepe neve');
  E('e_fogueira', 'Fogo alheio', 'Há uma fogueira entre as árvores, cheiro de carne e gente rindo.', [
    T('Chegar ouvindo primeiro', 'Furtividade', 13, ['São desertores a dividir o saque. Vocês levam o saque enquanto eles dormem.', { xp: 125, mo: 40 }], ['Um deles se levantara para urinar.', { combate: 'mercenario*3' }]),
    T('Saudar e pedir lugar', 'Persuasão', 12, ['São lenhadores. A noite passa com histórias e ensopado.', { xp: 50, racoes: 4 }], ['Eles pedem a vossa bolsa pelo lugar no fogo.', { combate: 'salteador*4' }]),
    S('Dar a volta', 'O riso fica para trás.')
  ], 'floresta planicie montanha');
  E('e_santuario', 'A pedra de oferendas', 'Uma pedra coberta de moedas velhas marca a beira do caminho.', [
    T('Ler as marcas antes de tocar', 'Erudição', 13, ['A pedra pede que se troque e não que se leve. Vocês deixam pão e recolhem a prata.', { xp: 100, mo: 30, racoes: -2 }], ['As marcas pediam silêncio. Um mal-estar acompanha quem as leu em voz alta.', { dano: '1d6' }]),
    S('Tomar as moedas', 'O chão se mexe em volta da pedra.', { mo: 30, combate: 'esqueleto*5' }),
    S('Deixar em paz', 'Vocês seguem sem olhar para trás.')
  ]);
  E('e_bicho', 'O potro na lama', 'Um animal de carga atolado berra à beira do caminho, ainda com os alforjes.', [
    T('Acalmar e puxar', 'Adestramento', 13, ['O animal sai e vos segue até o próximo pouso, onde o dono paga por ele.', { xp: 100, mo: 30 }], ['O coice acerta em cheio.', { dano: '1d8' }]),
    T('Cortar os alforjes', 'Acrobacia', 13, ['Os alforjes trazem provisões ainda boas.', { xp: 50, racoes: 8 }], ['Vocês acabam atolados junto, e o barulho chama os lobos.', { combate: 'lobo*4' }])
  ], 'pantano planicie floresta litoral');
  E('e_naufrago', 'Madeira na praia', 'A maré deixou tábuas, barris e um homem que ainda respira.', [
    T('Reanimar o náufrago', 'Medicina', 13, ['Ele acorda e aponta o barril que vale a pena abrir.', { xp: 100, mo: 35 }], ['Ele morre sem dizer nada, e os caranguejos vêm pelo corpo.', { combate: 'caranguejo_gigante*2' }]),
    T('Revistar os destroços', 'Investigação', 13, ['Sob a quilha há uma bolsa impermeável.', { xp: 75, mo: 25 }], ['Outros chegaram antes e não querem dividir.', { combate: 'pirata*4' }])
  ], 'litoral');
  E('e_cinzas', 'A terra que fumega', 'O chão solta vapor, e o ar arde na garganta.', [
    T('Escolher a passagem firme', 'Percepção', 14, ['A trilha segura passa junto a pedras vítreas que valem dinheiro.', { xp: 125, mo: 30 }], ['A crosta cede sob um pé.', { dano: '2d6' }]),
    T('Cobrir o rosto e correr', 'Atletismo', 13, ['O grupo atravessa antes que o vento mude.', { xp: 100 }], ['O vapor queima os pulmões.', { dano: '1d6', todos: true }])
  ], 'vulcao');
  E('e_druida', 'O dono da mata', 'Um velho coberto de musgo pergunta o que vocês vieram tirar da floresta dele.', [
    T('Explicar o propósito da viagem', 'Persuasão', 13, ['Ele ensina um atalho e entrega um frasco de seiva.', { xp: 100, item: 'P:antidoto' }], ['Ele assobia, e o mato responde.', { combate: 'lobo*4 urso' }]),
    T('Mostrar que sabem andar sem estragar', 'Sobrevivência', 14, ['Ele abre a despensa para vocês.', { xp: 100, racoes: 10 }], ['Vocês quebram o galho errado.', { combate: 'lobo*4 urso' }])
  ], 'floresta');

  // As três cenas da Ninfa (C&C Viagens). Ela só vira inimiga se o grupo insistir em entrar na clareira.
  E('e_ninfa_banho', 'Entre os arbustos', 'Entre os arbustos e as folhas, vocês avistam uma silhueta feminina que se banha num lago de águas cristalinas.', [
    { r: 'Aproximar-se', olhar: 'ninfa', ok: ['É uma ninfa, completamente nua. A beleza dela não foi feita para os olhos de meros mortais. Ela ouve os vossos passos, mergulha e não volta à tona.', {}] },
    S('Seguir em frente', 'O lago fica para trás, e o barulho da água some entre as árvores.')
  ], 'floresta montanha planicie');
  E('e_ninfa_nascente', 'A nascente suja', 'Uma ninfa barra o caminho. A água da nascente dela corre escura e cheira a podre, e ela exige que vocês a livrem do que a sujou.', [
    S('Aceitar', 'Vocês seguem a água escura até a origem, e algo se ergue do fundo.', { combate: ['kelpie', 'scrag', 'merrow*2'], planta: 'nascente' }),
    S('Recusar', 'A ninfa vos dá as costas, e o cheiro de podre vos acompanha até a próxima curva.')
  ], 'floresta montanha planicie');
  E('e_ninfa_clareira', 'A clareira escondida', 'As árvores se abrem numa clareira que nenhum mapa mostra, com um lago no meio. Uma ninfa se põe entre vocês e a água e manda que voltem.', [
    S('Afastar-se', 'Vocês recuam sem lhe dar as costas. Quando olham de novo, só há árvores.'),
    S('Entrar na clareira', 'Ela não repete a ordem.', { combate: 'ninfa', planta: 'nascente' })
  ], 'floresta montanha planicie');

  /* ================= motor ================= */
  CC.evento = id => L.find(x => x.id === id);
  // onde: 'ermos' ou o identificador de um povoado. Não repete as últimas situações vistas.
  CC.sortearEvento = function (onde, lugar) {
    const vistos = CC.concluidas._eventos || [];
    let pool = L.filter(x => onde === 'ermos' ? x.onde === 'ermos' && (!x.terr || (lugar && x.terr.includes(lugar.t))) : x.onde === 'cidade' || x.onde === onde);
    const novos = pool.filter(x => !vistos.includes(x.id)); if (novos.length) pool = novos;
    if (!pool.length) return null;
    const e = um(pool); CC.concluidas._eventos = vistos.concat(e.id).slice(-24);
    return e;
  };
  const ouroDoGrupo = () => grupo().reduce((s, e) => s + (e.ouro || 0), 0);
  CC.podeEscolher = op => !(!op.p && op.ok[1].mo < 0 && !op.ok[1].combate && ouroDoGrupo() < -op.ok[1].mo);
  CC.bonusNaSituacao = (quem, pericia) => CC.bonusPericia(CC.criarDoElenco(quem, 0), pericia);
  // Resolve a opção escolhida. Retorna {txt, linhas, combate, planta, teste}.
  CC.resolverEvento = function (evId, iOp, quem, vantagem) {
    const ev = CC.evento(evId), op = ev.ops[iOp], e = CC.ELENCO.find(x => x.id === quem) || grupo()[0];
    let ramo = op.ok, teste = null, osvald = '';
    if (op.p) {
      const u = CC.criarDoElenco(e.id, 0), P = CC.Batalha.prototype;
      const bonus = CC.bonusPericia(u, op.p), vant = !!vantagem && CC.PERICIAS[op.p] === 'car';
      const modo = P.modoPericia(u, op.p, false, vant), r = P.rolar3d6(modo);
      let t = r + bonus;
      if (t < op.cd && CC.usarOsvald(e)) { osvald = 'Dado de Osvald: ' + e.nome + ' rola de novo (antes, ' + t + ').'; t = Math.max(t, P.rolar3d6(modo) + bonus); }
      teste = { quem: e.nome, pericia: op.p, cd: op.cd, total: t, ok: t >= op.cd };
      ramo = teste.ok ? op.ok : op.no;
    }
    const [txt, ef] = ramo, linhas = osvald ? [osvald] : [], g = grupo();
    if (op.olhar === 'ninfa') {   // cada homem testa Fortitude, como no Olhar de beleza; quem falha fica Cego até a Restauração. Mulheres não são afetadas.
      for (const x of g) {
        const u = CC.criarDoElenco(x.id, 0); if (u.inconsciente) continue;
        if (x.sexo === 'F') { linhas.push(x.nome + ' não é afetada.'); continue; }
        if (x.cego) { linhas.push(x.nome + ' já está Cego e nada vê.'); continue; }
        const t = CC.testeRes((u.res.fort || 45) - (u.cond.doente ? 10 : 0)); if (!t.ok) x.cego = true;
        linhas.push(x.nome + (t.ok ? ' suporta a visão (Fortitude ' + t.r + ' ≤ ' + t.v + ').' : ' fica Cego até receber a Restauração (Fortitude ' + t.r + ' > ' + t.v + ').'));
      }
    }
    if (ef.xp) { CC.aplicarRecompensa(g, ef.xp * g.length, null); linhas.push('Cada aventureiro recebe ' + ef.xp + ' XP.'); }
    if (ef.mo > 0) { const c = Math.floor(ef.mo / g.length), resto = ef.mo - c * g.length; g.forEach(x => { x.ouro = (x.ouro || 0) + c + (x === e ? resto : 0); }); linhas.push('O grupo ganha ' + ef.mo + ' mo.'); }
    if (ef.mo < 0) {
      let falta = -ef.mo;
      for (const x of [e, ...g.filter(y => y !== e)]) { const p = Math.min(falta, x.ouro || 0); x.ouro = (x.ouro || 0) - p; falta -= p; if (!falta) break; }
      linhas.push(falta === -ef.mo ? 'Não há moedas a perder.' : 'O grupo perde ' + (-ef.mo - falta) + ' mo.');
    }
    if (ef.dano) {
      const [n, faces] = ef.dano.split('d').map(Number), alvos = ef.todos ? g : [e];
      const p = CC.rolarTxt(n, faces), nomes = CC.ferirGrupo(p, alvos);
      linhas.push(nomes.join(', ') + (nomes.length > 1 ? ' perdem ' : ' perde ') + p + ' PV.');
    }
    if (ef.doente) {
      const dh = CC.DOENCAS[ef.doente], u = CC.criarDoElenco(e.id, 0), v = (u.res.fort || 45) - (u.cond.fatigado ? 10 : 0), r = d(100), s = { r, v, ok: r <= v };
      if (s.ok) linhas.push(e.nome + ' resiste à doença (Fortitude ' + s.r + ' ≤ ' + s.v + ').');
      else { e.doente = { nome: dh.nome, dias: CC.rolarTxt(...dh.dur.split('d').map(Number)), efeito: dh.efeito }; linhas.push(e.nome + ' contrai ' + dh.nome + ' (Fortitude ' + s.r + ' > ' + s.v + ').'); }
    }
    if (ef.racoes) {
      if (ef.racoes > 0) { CC.darRacoes(e, ef.racoes); linhas.push('O grupo ganha ' + ef.racoes + ' ração(ões).'); }
      else { let falta = -ef.racoes; for (const x of g) { const p = Math.min(falta, CC.cargaRestante(x, 'racoes')); if (p) CC.darRacoes(x, -p); falta -= p; } linhas.push('O grupo perde ' + (-ef.racoes - falta) + ' ração(ões).'); }
    }
    if (ef.item) { e.inv.push(ef.item); linhas.push(e.nome + ' recebe: ' + CC.itemInfo(ef.item).d.nome + '.'); }
    return { txt, linhas, teste, combate: (Array.isArray(ef.combate) ? um(ef.combate) : ef.combate) || null, planta: ef.planta || null };
  };

  /* ---------- o terreno dos combates em povoado ---------- */
  const bloco = (c0, r0, w, h, t) => { const l = []; for (let r = r0; r < r0 + h; r++) for (let c = c0; c < c0 + w; c++) l.push([c, r, t || 'pedra']); return l; };
  CC.PLANTAS = {
    rua: [...bloco(3, 0, 4, 2), ...bloco(9, 0, 5, 2), ...bloco(3, 11, 4, 2), ...bloco(9, 11, 5, 2), ...bloco(8, 5, 2, 1)],
    praca: [...bloco(8, 6, 2, 2, 'agua'), ...bloco(5, 2, 2, 1), ...bloco(11, 10, 2, 1), ...bloco(12, 3, 1, 2)],
    salao: [...bloco(0, 0, 18, 1), ...bloco(0, 12, 18, 1), ...bloco(6, 3, 2, 1), ...bloco(6, 8, 2, 1), ...bloco(10, 5, 2, 1), ...bloco(12, 9, 2, 1), ...bloco(9, 2, 2, 1)],
    porao: [...bloco(0, 0, 18, 2), ...bloco(0, 11, 18, 2), ...bloco(16, 2, 2, 9), ...bloco(7, 4, 1, 2), ...bloco(11, 7, 1, 2)],
    cemiterio: [[6, 3], [8, 3], [10, 3], [12, 3], [6, 6], [8, 6], [10, 6], [12, 6], [6, 9], [8, 9], [10, 9], [12, 9]],
    pomar: [[6, 2], [9, 2], [12, 2], [7, 5], [10, 5], [13, 5], [6, 8], [9, 8], [12, 8], [7, 11], [10, 11]],
    cais: [...bloco(0, 0, 18, 2, 'agua'), ...bloco(0, 11, 18, 2, 'agua'), ...bloco(6, 4, 1, 1), ...bloco(11, 8, 1, 1)]
  };
  const SOB_TETO = ['salao', 'porao'];
  // Monta o combate de uma situação. ctx: {evento, planta, terreno}
  CC.batalhaEvento = function (grupoTxt, ctx) {
    if (ctx.planta === 'nascente') return CC.montarEncontro(grupoTxt, { terreno: ctx.terreno ? ctx.terreno.t : 'floresta', nascente: true, msg: ctx.titulo + ': o combate começa.' });   // campo do terreno, com um olho-d’água no meio
    const planta = ctx.planta && CC.PLANTAS[ctx.planta];
    const t = ctx.terreno && ctx.terreno.t;
    const b = CC.montarEncontro(grupoTxt, { planta: planta || (ctx.planta ? [] : null), terreno: t, msg: ctx.titulo + ': o combate começa.' });
    if (/^(rua|praca)$/.test(ctx.planta || '')) b.mapa.pintura = 'rua';
    return b;
  };
  CC.climaDoEvento = ctx => SOB_TETO.includes(ctx.planta) ? 'bom' : CC.sortearClima('', ctx.terreno && ctx.terreno.t);

  /* ---------- descanso longo no povoado: 1 em 1d6 ---------- */
  const descB = CC.descansar;
  CC.descansar = function (planos) {
    CC.eventoPendente = null; CC.noitePendente = -1;
    const rel = descB.apply(this, arguments);
    if (rel.some(r => r.pagou) && (CC.noitePendente = CC.proximaNoite()) >= 0) return rel;   // as noites de Ostren (oeste.js)
    if (rel.some(r => r.pagou) && CC.CIDADES[CC.local] && d(6) === 1) { const e = CC.sortearEvento(CC.local); if (e) CC.eventoPendente = e.id; }
    return rel;
  };
})(typeof window !== 'undefined' ? window : globalThis);
