/* Objetos Encantados (Livro do Mestre, Recompensas) e Tesouros B, C e D. */
(function (root) {
  'use strict';
  const CC = root.CC, B = CC.Batalha.prototype, d = CC.d;
  const rol = (n, f) => CC.rolarTxt(n, f);

  /* ---------- catálogo ----------
     [chave, rar, de, até (d%), nome, tipo, preço, kg, descrição, extras]
     tipo: pocao | arma | armadura | escudo | anel | cajado | varinha | maravilhoso.  extras.base = item comum correspondente.
     p: magias [{m, s, n}] (n usos por dia; s = sucessos fixos; sem s, o conjurador rola os próprios dados).  at: poderes ativos.  ni: sem efeito no jogo. */
  const L = [];
  const I = (k, rar, de, ate, nome, tipo, preco, kg, desc, x) => L.push(Object.assign({ k, rar, de, ate, nome, tipo, preco, kg, desc }, x || {}));
  const P = (k, rar, de, ate, nome, preco, desc, x) => I(k, rar, de, ate, nome, 'pocao', preco, .5, desc, x);
  const mg = (m, s, n) => ({ m, s, n });

  /* incomuns */
  P('gota', 'incomum', 1, 3, 'Gota do Mar Quieto', 100, 'Por 1 hora, respira debaixo d’água.', { ni: true });
  P('tonico', 'incomum', 4, 6, 'Tônico do Escalador', 150, 'Por 1 hora, escala sem fazer teste e sem reduzir o Deslocamento.', { ef: { escalar: true } });
  P('olhos_coruja', 'incomum', 7, 9, 'Olhos da Coruja', 150, '');
  P('pele_dura', 'incomum', 10, 12, 'Essência da Pele Dura', 200, '');
  P('brio', 'incomum', 13, 15, 'Brio do Soldado', 250, 'Por 1 hora, 5 de Vida Extra e +20 na Vontade contra medo.', { ef: { vidaExtra: 5, resMedo: 20 } });
  P('balsamo', 'incomum', 16, 18, 'Bálsamo do Samaritano', 250, '');
  P('antidoto_mil', 'incomum', 19, 21, 'Antídoto dos Mil Males', 300, '', { ef: { resVeneno: 20 } });
  P('braco_forte', 'incomum', 22, 24, 'Poção do Braço Forte', 300, 'Por 1 hora, Vantagem em testes de Atletismo e o dobro da carga sem esforço.', { ef: { vant: 'Atletismo', cargaDobro: true } });
  P('sombra', 'incomum', 25, 27, 'Sombra Rasteira', 400, 'Por 10 minutos, Vantagem em testes de Furtividade.', { ef: { vant: 'Furtividade' } });
  I('manto_vaelorn', 'incomum', 28, 29, 'Manto de Vaelorn', 'maravilhoso', 600, 2, 'Não fica Encharcado nem Fatigado por frio ou calor. O portador faz o descanso longo nos ermos mesmo sem Kit de sobrevivência; o resto do grupo, não.', { parte: 'capa', seco: true, abrigo: true });
  I('aurelume', 'incomum', 30, 31, 'Aurelume', 'cajado', 600, 2, 'Cajado arcano. Luz (3 sucessos, 3 por dia) e Visão no Escuro (3 sucessos, 1 por dia).', { p: [mg('luz', 3, 3), mg('visao_no_escuro', 3, 1)] });
  I('gazela', 'incomum', 32, 33, 'Gazela de Prata', 'anel', 700, .1, '+1 em Atletismo para subir em rochas e plataformas; queda de até 6 m não causa dano.', { quedaLivre: 4, subir: 1 });
  I('neria', 'incomum', 34, 35, 'Lágrima de Néria', 'maravilhoso', 700, .1, 'Uma vez por dia, enche de água limpa um recipiente de até 10 litros.', { parte: 'broche', ni: true });
  I('sibil', 'incomum', 36, 37, 'Sibil', 'varinha', 700, .3, 'Conjura Dardo Arcano, 3 vezes por dia.', { p: [mg('dardo_arcano', 0, 3)] });
  I('vardem', 'incomum', 38, 39, 'Vardem', 'armadura', 700, 4, 'Gibão acolchoado, CA 12. +10 na Fortitude contra frio e doenças.', { base: 'gibao', ca: 12, resDoenca: 10 });
  I('sarn', 'incomum', 40, 41, 'Coração de Sarn', 'anel', 800, .1, 'Resistência a dano de Frio.', { meio: ['Frio'] });
  I('dorso', 'incomum', 42, 43, 'Dorso de Mula', 'maravilhoso', 800, .5, 'A carga sem esforço aumenta 20 kg.', { parte: 'cinto', carga: 20 });
  I('espinho', 'incomum', 44, 45, 'Espinho Cinzento', 'arma', 800, 1, '+1. 1d4 em corpo a corpo e 1d8 arremessada (24 m). Contra Animais, +1d6.', { base: 'azagaia', atq: 1, dano: '1d4', danoArr: '1d8', arr: 24, contra: { re: 'Animal', dano: '1d6' } });
  I('maos_curtidas', 'incomum', 46, 47, 'Mãos Curtidas', 'maravilhoso', 900, .3, 'Resistência a dano de Ácido.', { parte: 'luvas', meio: ['Ácido'] });
  I('bracelete_mem', 'incomum', 48, 49, 'Bracelete da Memória', 'maravilhoso', 900, .2, '+1 em todas as perícias de Inteligência e de Sabedoria.', { parte: 'bracelete', perAtr: { int: 1, sab: 1 } });
  I('brumaria', 'incomum', 50, 51, 'Brumária', 'varinha', 900, .3, 'Conjura Névoa (2 por dia) e Queda Suave (1 por dia).', { p: [mg('nevoa', 0, 2), mg('queda_suave', 0, 1)] });
  I('seral', 'incomum', 52, 53, 'Seral', 'escudo', 900, 1, 'Broquel, +2 na CA. Escudo Arcano com 2 sucessos, 1 vez por dia.', { base: 'broquel', ca: 2, p: [mg('escudo_arcano', 2, 1)] });
  I('colera', 'incomum', 54, 55, 'Cólera de Grom', 'arma', 900, 1, 'Machadinha +1, 1d8, arremesso de 9 m. Contra Constructos, +1d6.', { base: 'machadinha', atq: 1, dano: '1d8', contra: { re: 'Constructo', dano: '1d6' } });
  I('edran', 'incomum', 56, 57, 'Bordão de Edran', 'arma', 900, 2, 'Bordão +1, 1d8. Quem o empunha soma 1 nos testes de Sobrevivência em viagem.', { base: 'bordao', atq: 1, dano: '1d8' });
  I('nhal', 'incomum', 58, 59, 'Sussurro de Nhal', 'anel', 1000, .1, '+2 em Furtividade.', { per: { Furtividade: 2 } });
  I('veyr', 'incomum', 60, 61, 'Bico de Veyr', 'arma', 1000, .5, 'Adaga +1, 1d6. Arremessada a 9 m, volta à mão.', { base: 'adaga', atq: 1, dano: '1d6', volta: true });
  I('raiz', 'incomum', 62, 63, 'Raiz de Carvalho', 'maravilhoso', 1000, 1.5, 'Imune à condição Caído e soma 1 em Acrobacia.', { parte: 'botas', per: { Acrobacia: 1 }, imune: ['caido'] });
  I('lanterna', 'incomum', 64, 65, 'Lanterna Sem Óleo', 'maravilhoso', 1000, 1, 'Ilumina 18 m sem combustível.', { luz: 12 });
  I('fulgar', 'incomum', 66, 67, 'Fulgar', 'cajado', 1000, 2, 'Cajado arcano. Faísca com 2 sucessos, 2 vezes por dia.', { p: [mg('faisca', 2, 2)] });
  I('dedo_seda', 'incomum', 68, 69, 'Dedo-de-Seda', 'maravilhoso', 1100, .3, 'Gazuas: +2 em Ladinagem para abrir fechaduras.', { ni: true });
  I('rusk', 'incomum', 70, 71, 'Rusk', 'armadura', 1200, 7, 'Couro batido, CA 13. +2 em Furtividade em florestas.', { base: 'couro', ca: 13, perFloresta: { Furtividade: 2 } });
  I('grito_khar', 'incomum', 72, 72, 'Grito de Khar', 'anel', 300, .1, 'Amaldiçoado: a CA diminui 1. Na primeira vez que o portador sofre dano em cada combate, o anel grita, e o portador fica Surdo por 3 rodadas.', { maldito: true, parece: 'um anel que protege quem o usa', ca: -1, grito: true });
  I('vargan', 'incomum', 73, 73, 'Malha de Vargan', 'armadura', 400, 16, 'Amaldiçoada: CA 14, e a cota pesa o dobro.', { base: 'cota', ca: 14, maldito: true, parece: 'uma cota de malha comum', kgMaldito: 32 });
  I('lamento', 'incomum', 74, 74, 'Lamento de Dher', 'arma', 350, 2, 'Amaldiçoada: −1 no ataque.', { base: 'espada_bastarda', atq: -1, maldito: true, parece: 'uma espada bastarda de qualidade' });
  I('hadrik', 'incomum', 75, 75, 'Último Muro de Hadrik', 'escudo', 250, 8, 'Amaldiçoado: +1 na CA. Quem erra um ataque contra o portador fica Surdo por 1 rodada.', { base: 'paves', ca: 1, maldito: true, parece: 'um pavês reforçado', ressoa: true });
  I('lingua', 'incomum', 76, 76, 'Língua Solta', 'maravilhoso', 200, 1.5, 'Amaldiçoado: −2 em Percepção.', { parte: 'elmo', maldito: true, parece: 'um elmo que apura os sentidos', per: { Percepção: -2 } });
  I('cobaia', 'incomum', 77, 77, 'Cobaia Indolente', 'maravilhoso', 150, .5, 'Amaldiçoado: a carga sem esforço diminui 10 kg.', { parte: 'cinto', maldito: true, parece: 'um cinto de carregador', carga: -10 });
  I('contricao', 'incomum', 78, 78, 'Contrição', 'arma', 1200, 2, 'Maça +1, 1d8. Vale como símbolo sagrado para o Clérigo.', { base: 'maca', atq: 1, dano: '1d8', sagrada: true });
  I('miral', 'incomum', 79, 79, 'Miral', 'maravilhoso', 1200, 2.5, 'Corda de 15 m que obedece: Corda Animada com 1 sucesso, sem limite.', { p: [mg('corda_animada', 1, 99)] });
  I('orian', 'incomum', 80, 80, 'Pífaro de Orian', 'maravilhoso', 1300, .5, '1 vez por dia: Animais com até 8 PV a até 9 m fazem Vontade ou ficam Fascinados.', { atu: true, at: [{ id: 'pifaro', nome: 'Tocar o pífaro', n: 1 }] });
  I('vibora', 'incomum', 81, 81, 'Víbora Cega', 'arma', 1400, 1, 'Espada curta +1, 1d8. O primeiro acerto de cada combate causa +1d6 de Veneno.', { base: 'espada_curta', atq: 1, dano: '1d8', primeiro: { dano: '1d6', tipo: 'Veneno' } });
  I('namar', 'incomum', 82, 82, 'Báculo de Namar', 'cajado', 1400, 2, 'Cajado divino. Oração de Cura (2 sucessos, 2 por dia) e Neutralizar Veneno (1 sucesso, 1 por dia).', { p: [mg('oracao_cura', 2, 2), mg('neutralizar_veneno', 1, 1)] });
  I('aster_anel', 'incomum', 83, 83, 'Anel de Aster', 'anel', 1500, .1, '+1 na CA.', { ca: 1 });
  I('sono_leve', 'incomum', 84, 84, 'Sono Leve', 'maravilhoso', 1500, 1.5, '+1 em Percepção; a magia Sono não o afeta.', { parte: 'elmo', per: { Percepção: 1 }, imune: ['dormindo'] });
  I('falcao', 'incomum', 85, 85, 'Falcão da Fronteira', 'arma', 1500, 1, 'Arco curto +1, 1d8, alcance de 70 m.', { base: 'arco_curto', atq: 1, dano: '1d8', alc: 70 });
  I('kharvek', 'incomum', 86, 86, 'Dente de Kharvek', 'maravilhoso', 1500, .5, '1 vez por dia, afia uma arma cortante ou perfurante: por 1 hora, +1d4 de dano em cada acerto.', { at: [{ id: 'afiar', nome: 'Afiar a arma', n: 1 }] });
  I('solvar', 'incomum', 87, 87, 'Solvar', 'arma', 1600, 2, 'Martelo de guerra +1, 1d8. Contra mortos-vivos, +1d6.', { base: 'martelo_guerra', atq: 1, dano: '1d8', contra: { re: 'Morto-vivo', dano: '1d6' } });
  I('ninar', 'incomum', 88, 88, 'Canção de Ninar', 'varinha', 1600, .3, 'Conjura Sono, 2 vezes por dia.', { p: [mg('sono', 0, 2)] });
  I('sentinela', 'incomum', 89, 89, 'Sentinela Rubra', 'arma', 1800, 1.5, 'Espada longa +1, 1d10. 1 vez por dia, ao acertar, o alvo faz Fortitude ou fica Lento.', { base: 'espada_longa', atq: 1, dano: '1d10', aoAcertar: { cond: 'lento', save: 'fort', n: 1 } });
  I('nerez', 'incomum', 90, 90, 'Bolsa de Nerez', 'maravilhoso', 1800, 1, 'Guarda até 25 kg sem que contem na carga.', { bolsa: 25 });
  I('vesh', 'incomum', 91, 91, 'Tear de Vesh', 'cajado', 1800, 2, 'Cajado arcano. Teia (2 sucessos, 1 por dia) e Corda Animada (1 sucesso, 3 por dia).', { p: [mg('teia', 2, 1), mg('corda_animada', 1, 3)] });
  I('baluarte', 'incomum', 92, 92, 'Baluarte', 'escudo', 1800, 4, 'Escudo de guerra, +3 na CA. +15 em Reflexos contra efeitos de área.', { base: 'guerra', ca: 3, cobertura: true });
  I('ingvar', 'incomum', 93, 93, 'Voz de Ingvar', 'anel', 2000, .1, '1 vez por dia, sussurra uma mensagem a até 1 km.', { ni: true });
  I('halvard', 'incomum', 94, 94, 'Cajado de Halvard', 'cajado', 2200, 2, 'Cajado divino, +1 e 1d8 como bordão. Guarda (2 sucessos, 2 por dia) e Proteção (1 sucesso, 1 por dia).', { atq: 1, dano: '1d8', p: [mg('guarda', 2, 2), mg('protecao', 1, 1)] });
  I('morv', 'incomum', 95, 95, 'Morv', 'varinha', 2400, .3, 'Conjura Lança de Gelo, 2 vezes por dia.', { p: [mg('lanca_de_gelo', 0, 2)] });
  I('sigrun', 'incomum', 96, 96, 'Estrela de Sigrun', 'maravilhoso', 2500, .1, '1 vez por dia, refaz um teste de resistência que falhou.', { parte: 'amuleto', refaz: 1 });
  I('brann_cao', 'incomum', 97, 97, 'Melhor Amigo de Brann', 'maravilhoso', 2500, 2, '1 vez por dia, a estatueta vira um cão de madeira (12 PV, CA 13, +3, 1d6).', { at: [{ id: 'estatua', nome: 'Chamar o cão', n: 1, est: { nome: 'Cão de madeira', pv: 12, ca: 13, atq: 3, dano: '1d6 Perfurante' } }] });
  I('ferro_vau', 'incomum', 98, 98, 'Ferro do Vau', 'armadura', 2500, 16, 'Cota de malha, CA 16. 3 vezes por dia, como reação, diminui 1d12 do dano de um ataque.', { base: 'cota', ca: 16, reacao: { nome: 'Ferro do Vau', n: 3, reduz: '1d12' } });
  I('mirath', 'incomum', 99, 99, 'Olho de Mirath', 'maravilhoso', 2800, 1, '1 vez por dia, vê um lugar já visitado a até 1 km.', { ni: true });
  I('tapete', 'incomum', 100, 100, 'Tapete Flutuante', 'maravilhoso', 3000, 5, '1 vez por dia, com uma ação, o personagem sobe no tapete, que flutua a 1 m do chão por 1 hora. Ele se move 9 m por rodada, qualquer que seja a carga ou a armadura, e passa sobre lama, água e armadilhas de chão. Ataca e é atacado em corpo a corpo normalmente.', { at: [{ id: 'tapete', nome: 'Subir no tapete', n: 1 }] });

  /* raros */
  P('elixir_maior', 'raro', 1, 6, 'Elixir de Cura Maior', 600, '');
  P('nectar', 'raro', 7, 12, 'Néctar do Herói', 750, 'Por 1 hora, 10 de Vida Extra, +1 no ataque e imunidade a Assustado e Apavorado.', { ef: { vidaExtra: 10, atq: 1, semMedo: true } });
  P('halito', 'raro', 13, 18, 'Hálito de Dragão', 900, 'Por 1 hora, três vezes: ação para soprar fogo num cone de 4,5 m (3d6, Reflexos para metade).', { ef: { halito: 3 } });
  P('nevoa_eng', 'raro', 19, 24, 'Névoa Engarrafada', 1000, 'Por 10 minutos, o corpo vira névoa: voa 6 m, imune a Contusão, Cortante e Perfurante; não ataca nem conjura.', { ef: { nevoa: true } });
  P('relampago', 'raro', 25, 30, 'Relâmpago Líquido', 3000, 'Por 3 rodadas, o dobro do Deslocamento e uma ação adicional; depois, Fatigado.', { ef: { relampago: 3 } });
  I('tolly', 'raro', 31, 35, 'Alforje de Tolly', 'maravilhoso', 3000, 1, 'Num pônei, produz ração e água para 4 pessoas por dia.', { ni: true });
  I('torre', 'raro', 36, 40, 'Torre Interior', 'anel', 4000, .1, '+20 na Vontade contra efeitos que leem, enfeitiçam ou controlam a mente.', { resMente: 20 });
  I('rosto', 'raro', 41, 45, 'Rosto Emprestado', 'maravilhoso', 4500, .5, '1 vez por dia, assume a aparência de um humanoide já visto.', { ni: true });
  I('edmund', 'raro', 46, 50, 'Lente de Edmund', 'maravilhoso', 5000, .2, 'Enxerga criaturas e objetos Ocultos a até 18 m e reconhece ilusões.', { veOculto: 12 });
  I('maren', 'raro', 51, 55, 'Cálice de Maren', 'maravilhoso', 5500, .5, '1 vez por dia, um vinho que encerra Envenenado, Doente ou Fatigado e devolve 2d4 PV.', { at: [{ id: 'calice', nome: 'Beber do cálice', n: 1 }] });
  I('osvald', 'raro', 56, 59, 'Dado de Osvald', 'maravilhoso', 6000, .1, '1 vez por dia, rola de novo um ataque ou teste de perícia e fica com o melhor.', { dado: 1 });
  I('wystan', 'raro', 60, 63, 'Wystan', 'armadura', 6000, 11, 'Camisão de malha, CA 15, sem Desvantagem em Furtividade.', { base: 'camisao', ca: 15, silenciosa: true });
  I('porta', 'raro', 64, 67, 'Porta Fechada', 'escudo', 7000, 4, 'Escudo de guerra, +4 na CA.', { base: 'guerra', ca: 4 });
  I('labia', 'raro', 68, 71, 'Lábia de Ouro', 'anel', 7500, .1, '+2 em Atuação, Intimidação e Persuasão.', { per: { Atuação: 2, Intimidação: 2, Persuasão: 2 } });
  I('hrolf', 'raro', 72, 75, 'Batida de Hrolf', 'maravilhoso', 8000, 3, '1 vez por dia: aliados a até 18 m somam 1 no ataque e 10 na Vontade contra medo, por 1 minuto.', { atu: true, at: [{ id: 'tambor', nome: 'Tocar o tambor', n: 1 }] });
  I('hakon', 'raro', 76, 76, 'Veredito de Hakon', 'anel', 600, .1, 'Amaldiçoado: Vontade −10.', { maldito: true, parece: 'um anel que protege a mente', res: { von: -10 } });
  I('dunstan', 'raro', 77, 77, 'Pira de Dunstan', 'armadura', 800, 12, 'Amaldiçoada: CA 15 e vulnerabilidade a Fogo.', { base: 'brigantina', ca: 15, maldito: true, parece: 'uma brigantina que resiste ao fogo', vuln: ['Fogo'] });
  I('divida', 'raro', 78, 78, 'Dívida de Sangue', 'arma', 700, 2.5, 'Amaldiçoado: −2 no ataque; ao fim do combate em que foi usado, 1d6 de dano Necrótico.', { base: 'mangual', atq: -2, maldito: true, parece: 'um mangual de qualidade', sangue: true });
  I('ulric', 'raro', 79, 79, 'Sudário de Ulric', 'maravilhoso', 500, 2, 'Amaldiçoado: −2 em Furtividade; os mortos-vivos percebem o portador.', { parte: 'capa', maldito: true, parece: 'uma capa que oculta quem a veste', per: { Furtividade: -2 }, farol: true });
  I('tributo', 'raro', 80, 80, 'Tributo', 'varinha', 900, .3, 'Amaldiçoada: o portador rola 1 dado de conjuração a menos e sofre 1 de dano Necrótico a cada conjuração.', { maldito: true, parece: 'uma varinha que amplifica a conjuração', menosDado: 1 });
  I('alaric', 'raro', 81, 81, 'Estandarte de Alaric', 'maravilhoso', 9000, 2, 'Os ajudantes a até 18 m passam automaticamente nos testes de moral.', { estandarte: true });
  I('tempestade', 'raro', 82, 82, 'Portador da Tempestade', 'varinha', 9500, .3, 'Conjura Raio Fulminante, 2 vezes por dia.', { p: [mg('raio_fulminante', 0, 2)] });
  I('carapaca', 'raro', 83, 83, 'Carapaça', 'escudo', 9500, 8, 'Pavês, +3 na CA. Resistência a dano Elétrico.', { base: 'paves', ca: 3, meio: ['Elétrico'] });
  I('sangradora', 'raro', 84, 84, 'Sangradora', 'arma', 10000, 1.5, 'Cimitarra +2, 1d10. No primeiro acerto de cada combate, o alvo faz Fortitude ou fica Sangrando.', { base: 'cimitarra', atq: 2, dano: '1d10', aoAcertar: { cond: 'sangrando', save: 'fort', combate: true } });
  I('magmar', 'raro', 85, 85, 'Magmar', 'armadura', 10000, 12, 'Brigantina, CA 17. Resistência a dano de Fogo.', { base: 'brigantina', ca: 17, meio: ['Fogo'] });
  I('quebra', 'raro', 86, 86, 'Quebra-Muralhas', 'arma', 10000, 5, 'Marreta +2, 2d8. Contra Constructos, +2d6.', { base: 'marreta', atq: 2, dano: '2d8', contra: { re: 'Constructo', dano: '2d6' } });
  I('quietude', 'raro', 87, 87, 'Quietude', 'varinha', 10000, .3, 'Conjura Imobilizar, 2 vezes por dia.', { p: [mg('imobilizar', 0, 2)] });
  I('torvald_machado', 'raro', 88, 88, 'Gume de Torvald', 'arma', 10500, 3.5, 'Machado de batalha +2, 2d8. Contra Monstros, +2d6.', { base: 'machado_batalha', atq: 2, dano: '2d8', contra: { re: 'Monstro', dano: '2d6' } });
  I('vento_norte', 'raro', 89, 89, 'Vento Norte', 'arma', 11000, 1.5, 'Arco longo +2, 2d6, alcance de 120 m. Atinge alvos atrás de rochas.', { base: 'arco_longo', furaPedra: true, atq: 2, dano: '2d6', alc: 120 });
  I('vormund', 'raro', 90, 90, 'Vormund', 'cajado', 11500, 2, 'Cajado arcano. Bola de Fogo (2 sucessos, 2 por dia) e Mão Ardente (1 sucesso, 3 por dia).', { p: [mg('bola_de_fogo', 2, 2), mg('mao_ardente', 1, 3)] });
  I('hrodgar', 'raro', 91, 91, 'Hrodgar', 'arma', 11500, 4, 'Alabarda +2, 2d10. 1 vez por rodada, o alvo não adjacente faz Fortitude ou fica Caído.', { base: 'alabarda', atq: 2, dano: '2d10', aoAcertar: { cond: 'caido', save: 'fort', longe: true } });
  I('odric', 'raro', 92, 92, 'Odric', 'varinha', 12000, .3, 'Conjura Polimorfia, 2 vezes por dia.', { p: [mg('polimorfia', 0, 2)] });
  I('brasolamina', 'raro', 93, 93, 'Brasolâmina', 'arma', 12000, 1.5, 'Espada longa +2, 2d6, em chamas: +1d6 de Fogo.', { base: 'espada_longa', atq: 2, dano: '2d6', sempre: { dano: '1d6', tipo: 'Fogo' } });
  I('alvorada', 'raro', 94, 94, 'Alvorada Cinzenta', 'cajado', 12000, 2, 'Cajado divino. Imposição das Mãos (3 sucessos, 2 por dia) e Coluna de Chamas (2 sucessos, 1 por dia).', { p: [mg('imposicao_maos', 3, 2), mg('coluna_chamas', 2, 1)] });
  I('manto_aster', 'raro', 95, 95, 'Manto de Aster', 'maravilhoso', 12000, 2, '+2 na CA. 3 vezes por dia, como reação, reduz um dano à metade.', { parte: 'manto', ca: 2, reacao: { nome: 'Manto de Aster', n: 3, metade: true } });
  I('hermod', 'raro', 96, 96, 'Sandálias de Hermod', 'maravilhoso', 12500, 1.5, '1 vez por dia, voa com Deslocamento 9 m por 10 minutos e, nesse tempo, desce e sobe quando quiser. Queda de até 18 m não causa dano.', { parte: 'botas', quedaLivre: 12, at: [{ id: 'voar', nome: 'Voar', n: 1 }] });
  I('gunnhild', 'raro', 97, 97, 'Gunnhild', 'armadura', 13000, 18, 'Meia-armadura, CA 18, imune a acertos críticos.', { base: 'meia', ca: 18, semCritico: true });
  I('troll', 'raro', 98, 98, 'Anel do Sangue de Troll', 'anel', 13000, .1, 'Abaixo da metade dos PV, recupera 5 PV no início de cada vez. Fogo e Ácido suspendem o efeito.', { troll: 5 });
  I('cortina', 'raro', 99, 99, 'Cortina Cinza', 'cajado', 14000, 2, 'Cajado arcano. Invisibilidade (3 sucessos, 1 por dia) e Passo Nebuloso (1 sucesso, 3 por dia).', { p: [mg('invisibilidade', 3, 1), mg('passo_nebuloso', 1, 3)] });
  I('gargula', 'raro', 100, 100, 'Gárgula de Brann', 'maravilhoso', 14000, 4, '1 vez por dia, a estatueta vira uma gárgula (24 PV, CA 15, +4, 1d8, voa).', { at: [{ id: 'estatua', nome: 'Chamar a gárgula', n: 1, est: { nome: 'Gárgula de pedra', pv: 24, ca: 15, atq: 4, dano: '1d8 Cortante', desl: 12, voa: true, meioFisico: true } }] });

  /* lendários */
  P('fenix', 'lendario', 1, 10, 'Fênix Líquida', 4000, '');
  P('diamante', 'lendario', 11, 20, 'Pele de Diamante', 5000, 'Por 1 minuto, resistência a todos os tipos de dano.', { ef: { diamante: 10 } });
  I('teimosia', 'lendario', 21, 30, 'Teimosia', 'anel', 22000, .1, '1 vez por dia, quando os PV chegariam a 0, fica com 1 PV.', { teimosia: 1 });
  I('gjallar', 'lendario', 31, 40, 'Gjallar', 'maravilhoso', 22000, 3, '1 vez por mês, invoca 1d4+1 anjos por 1 minuto (40 PV, CA 16, +8, 1d8+3 Radiante).', { atu: true, naoMaligno: true, at: [{ id: 'gjallar', nome: 'Soprar a trombeta', mes: true }] });
  I('valdis', 'lendario', 41, 50, 'Anel de Valdis', 'anel', 24000, .1, '+15 em Fortitude, Reflexos e Vontade.', { res: { fort: 15, ref: 15, von: 15 } });
  I('fio_prata', 'lendario', 51, 60, 'Fio de Prata', 'armadura', 26000, 11, 'Camisão de malha, CA 16. Passo Nebuloso (3 sucessos, 3 por dia).', { base: 'camisao', ca: 16, p: [mg('passo_nebuloso', 3, 3)] });
  I('misericordia', 'lendario', 61, 63, 'Misericórdia', 'cajado', 28000, 2, 'Cajado divino. Oração de Cura e Imposição das Mãos (3 sucessos, 3 por dia cada).', { p: [mg('oracao_cura', 3, 3), mg('imposicao_maos', 3, 3)] });
  I('pregador', 'lendario', 64, 66, 'Pregador', 'arma', 30000, 5, 'Besta pesada +3, 3d6. 3 vezes por dia, o alvo faz Fortitude ou fica Preso (CD 16).', { base: 'besta_pesada', atq: 3, dano: '3d6', alc: 90, aoAcertar: { cond: 'preso', save: 'fort', n: 3 } });
  I('skadi', 'lendario', 67, 69, 'Skadi', 'cajado', 32000, 2, 'Cajado arcano. Lança de Gelo (3 sucessos, 3 por dia) e Pele de Pedra (3 sucessos, 1 por dia).', { p: [mg('lanca_de_gelo', 3, 3), mg('pele_de_pedra', 3, 1)] });
  I('espelho_aco', 'lendario', 70, 72, 'Espelho de Aço', 'escudo', 34000, 4, 'Escudo de guerra, +4 na CA. 1 vez por dia, reflete uma magia que tem o portador como alvo.', { base: 'guerra', ca: 4, reflete: 1 });
  I('linhagem', 'lendario', 73, 74, 'Fim da Linhagem', 'arma', 3000, 3, 'Amaldiçoado: −3 no ataque, e o grupo do portador não consegue fugir de um combate.', { base: 'montante', atq: -3, maldito: true, parece: 'um montante que nunca perde o fio' });
  I('orm', 'lendario', 75, 76, 'Sina de Orm', 'maravilhoso', 2000, .1, 'Amaldiçoado: Fortitude, Reflexos e Vontade −10.', { parte: 'amuleto', maldito: true, parece: 'um amuleto que guarda contra o mal', res: { fort: -10, ref: -10, von: -10 } });
  I('aurora', 'lendario', 77, 79, 'Aurora', 'arma', 36000, 2, 'Maça +3, 2d6, símbolo sagrado. Contra mortos-vivos e espíritos, +2d6 Radiante.', { base: 'maca', atq: 3, dano: '2d6', sagrada: true, contra: { re: 'Morto-vivo|Espírito', dano: '2d6', tipo: 'Radiante' } });
  I('despedida', 'lendario', 80, 82, 'Despedida', 'arma', 38000, .5, 'Adaga +3, 1d8. Com Vantagem, +3d6.', { base: 'adaga', atq: 3, dano: '1d8', comVantagem: '3d6' });
  I('mordaca', 'lendario', 83, 85, 'Mordaça Arcana', 'varinha', 39000, .3, 'O portador rola 1 dado de conjuração a mais. Contramagia, 3 vezes por dia.', { maisDado: 1, p: [mg('contramagia', 0, 3)] });
  I('elmo_torvald', 'lendario', 86, 88, 'Elmo de Torvald', 'maravilhoso', 40000, 2, '+2 na CA. Imune a Enfeitiçado, Fascinado, Petrificado e Possuído.', { parte: 'elmo', ca: 2, imune: ['enfeiticado', 'fascinado', 'petrificado', 'possuido'] });
  I('tiamat', 'lendario', 89, 91, 'Escamas de Tiamat', 'armadura', 42000, 12, 'Brigantina, CA 19. Resistência a Fogo, Frio, Elétrico, Ácido e Veneno.', { base: 'brigantina', ca: 19, meio: ['Fogo', 'Frio', 'Elétrico', 'Ácido', 'Veneno'] });
  I('ealdwin', 'lendario', 92, 94, 'Ealdwin', 'arma', 44000, 2, 'Espada bastarda +3, 2d8 (2d10 com duas mãos). Contra mortos-vivos, +1d6. 1 vez por rodada, recupera 1d6 PV ao acertar.', { base: 'espada_bastarda', atq: 3, dano: '2d8', contra: { re: 'Morto-vivo', dano: '1d6' }, sorve: '1d6' });
  I('megingjord', 'lendario', 95, 97, 'Megingjord', 'maravilhoso', 46000, 1, 'A Força passa a ser 19, com modificador +5.', { parte: 'cinto', forca: 19 });
  I('brann_montaria', 'lendario', 98, 100, 'Montaria de Brann', 'maravilhoso', 50000, 8, '1 vez por dia, a estatueta vira um pégaso de bronze (60 PV, CA 17, +8, 2d8, voa). Luta ao lado do dono.', { at: [{ id: 'estatua', nome: 'Chamar o pégaso', n: 1, est: { nome: 'Pégaso de bronze', pv: 60, ca: 17, atq: 8, dano: '2d8 Contusão', desl: 15, voa: true, meioFisico: true } }] });

  // Objetos sem uso previsto no jogo saem do catálogo (ver DIFERENCAS_JOGO_X_LIVROS.txt). O preço fica guardado para o reembolso.
  CC.ENC_REMOVIDOS = {};
  for (let i = L.length - 1; i >= 0; i--) if (['neria', 'ingvar', 'mirath', 'tolly'].includes(L[i].k)) { CC.ENC_REMOVIDOS[L[i].k] = L[i].preco; L.splice(i, 1); }

  /* ---------- registro no jogo ---------- */
  const ENC = CC.ENC = {};
  const TIPO_NOME = { pocao: 'Poção', arma: 'Arma', armadura: 'Armadura', escudo: 'Escudo', anel: 'Anel', cajado: 'Cajado', varinha: 'Varinha', maravilhoso: 'Item maravilhoso' };
  for (const x of L) {
    ENC[x.k] = x;
    if (x.tipo === 'pocao') {
      const base = CC.POCOES[x.k];
      const p = CC.POCOES[x.k] = Object.assign(base || { desc: x.desc }, { nome: x.nome, preco: x.preco, rar: x.rar, kg: .5, nivel: (base && base.nivel) || (x.rar === 'incomum' ? 3 : x.rar === 'raro' ? 6 : 9) });
      if (x.ef) p.ef = x.ef;
      if (x.ni) p.ni = true;
      x.id = 'P:' + x.k;
      continue;
    }
    const comum = { nome: x.nome, preco: x.preco, kg: x.kg, enc: x.k, desc: x.desc };
    if (x.tipo === 'arma' || x.tipo === 'cajado') {
      const b = CC.ARMAS[x.base || 'bordao'], a = Object.assign({}, b, comum, { base: x.base || 'bordao', id: x.base || 'bordao', magica: true, atq: x.atq || 0, sup: false, prata: !!b.prata });
      if (x.dano) { a.dano = x.dano; if (a.dano2) a.dano2 = x.k === 'ealdwin' ? '2d10' : a.dano2; }
      if (x.tipo === 'cajado') { a.mao = 1; a.cajado = true; a.preco = x.preco; }
      if (x.arr) a.arr = x.arr;
      if (x.alc) a.alc = x.alc;
      if (x.furaPedra) a.furaPedra = true;
      CC.ARMAS['m~' + x.k] = a; x.id = 'A:m~' + x.k;
    } else if (x.tipo === 'armadura') {
      const b = CC.ARMADURAS[x.base];
      CC.ARMADURAS['m~' + x.k] = Object.assign({}, b, comum, { base: x.base, ca: x.ca, magica: true, leve: b.leve }); x.id = 'R:m~' + x.k;
    } else if (x.tipo === 'escudo') {
      const b = CC.ESCUDOS[x.base];
      CC.ESCUDOS['m~' + x.k] = Object.assign({}, b, comum, { base: x.base, ca: x.ca, magica: true }); x.id = 'E:m~' + x.k;
    } else x.id = 'M:' + x.k;
  }
  CC.encDe = function (id) {   // entrada do catálogo de um id de item (ou null)
    if (!id) return null; const t = id[0], k = id.slice(2);
    if (t === 'P' || t === 'M') return ENC[k] || null;
    if (t === 'A' || t === 'R' || t === 'E') return k.indexOf('m~') === 0 ? ENC[k.slice(2)] : null;
    return null;
  };

  /* ---------- identificação, unicidade e maldição ---------- */
  CC.identificados = {};   // chave → true
  CC.existentes = {};      // objetos únicos que já existem no mundo da campanha
  CC.identificado = k => !!CC.identificados[k] || !ENC[k] || ENC[k].tipo === 'pocao';
  const BASE_NOME = x => x.tipo === 'arma' ? CC.ARMAS[x.base].nome : x.tipo === 'armadura' ? CC.ARMADURAS[x.base].nome : x.tipo === 'escudo' ? CC.ESCUDOS[x.base].nome : TIPO_NOME[x.tipo];
  const RAR = { incomum: 'incomum', raro: 'raro', lendario: 'lendário' };
  CC.nomeOculto = x => BASE_NOME(x) + ' (encantado, não identificado)';
  const infoB = CC.itemInfo;
  CC.itemInfo = function (id) {
    const x = CC.encDe(id);
    if (!x || x.tipo === 'pocao') return infoB(id);
    let it = id[0] === 'M' ? { id, tipo: 'magico', k: x.k, d: { nome: x.nome, preco: x.preco, kg: x.kg, desc: x.desc, enc: x.k } } : infoB(id);
    if (!CC.identificado(x.k)) it = Object.assign({}, it, { oculto: true, d: Object.assign({}, it.d, { nome: CC.nomeOculto(x), desc: 'Objeto encantado. Identificar (Ocultismo) revela o que ele faz; usá-lo também revela.' }) });
    return it;
  };
  const ARCANO = c => CC.CLASSES[c] && CC.CLASSES[c].conj === 'arcana';
  const usarB = CC.podeUsar;
  let forcando = false;   // a maldição veste o objeto em qualquer classe
  CC.podeUsar = function (classe, id) {
    if (forcando) return null;
    const x = CC.encDe(id);
    if (x && x.tipo === 'cajado') return null;   // qualquer classe usa um cajado
    if (id[0] === 'M') return x.tipo === 'varinha' && !ARCANO(classe) ? 'Só conjuradores arcanos usam varinhas.' : null;
    return usarB(classe, id);
  };
  const q0 = e => { const q = e.equip; if (!q.mag) q.mag = []; if (!q.maldito) q.maldito = []; return q; };
  // Itens encantados em uso: arma, segunda arma, armadura, escudo, anéis, varinhas e itens maravilhosos.
  CC.emUso = function (u) {
    const q = u.equip || {}, out = [];
    const põe = id => { const x = CC.encDe(id); if (x && !out.includes(x)) out.push(x); };
    if (q.arma) põe('A:' + q.arma);
    if (q.arma2) põe('A:' + q.arma2);
    if (q.arm) põe('R:' + q.arm);
    if (q.esc) põe('E:' + q.esc);
    for (const k of (q.mag || [])) if (ENC[k]) out.push(ENC[k]);
    return out;
  };
  const usa = (u, campo) => u && u.pj && !u.ajudante ? CC.emUso(u).filter(x => x[campo] !== undefined) : [];
  const soma = (u, campo) => usa(u, campo).reduce((s, x) => s + x[campo], 0);
  const revelar = (e, x) => {
    CC.identificados[x.k] = true;
    if (x.maldito) { const q = q0(e); if (e.livres) e.livres = e.livres.filter(k => k !== x.k); if (!q.maldito.includes(x.k)) { q.maldito.push(x.k); return ' ' + e.nome + ' está amaldiçoado: ' + x.desc; } }
    return '';
  };
  CC.avisoItem = '';
  const equiparB = CC.equipar;
  CC.equipar = function (e, id, lado) {
    const q = q0(e), x = CC.encDe(id); CC.avisoItem = '';
    // um item amaldiçoado não sai do lugar nem cede a vaga a outro do mesmo tipo
    const preso = k => q.maldito.includes(k);
    for (const k of q.maldito) {
      const m = ENC[k]; if (!m) continue;
      const t = id[0], novo = CC.itemInfo(id);
      const mesmo = (m.tipo === 'armadura' && t === 'R') || (m.tipo === 'arma' && (t === 'A' || (t === 'E' && (q.arma2 === 'm~' + m.k || CC.ARMAS[q.arma].mao === 2)))) || (m.tipo === 'escudo' && (t === 'E' || (t === 'A' && (novo.d.mao === 2 || lado === 'E')))) || (t === 'M' && x && x.tipo === m.tipo && (m.tipo !== 'maravilhoso' || x.parte === m.parte));
      if (mesmo) return 'Maldição: ' + e.nome + ' não larga ' + m.nome + ' nem usa outro item no lugar dele. Só Quebrar a Maldição ou o templo o retira.';
    }
    if (id[0] === 'M') {
      const i = e.inv.indexOf(id); if (i < 0) return 'Item não está na mochila.';
      const er = CC.podeUsar(e.classe, id); if (er) return er;
      if (x.parte && q.mag.some(k => ENC[k].parte === x.parte)) return 'Já há um item usado nesta parte do corpo (' + x.parte + '). Remova-o primeiro.';
      if (x.parte === 'manto' && q.arm !== 'nenhuma') return 'Um manto, uma túnica ou um robe não se usa junto com armadura.';
      if (x.tipo === 'anel' && q.mag.filter(k => ENC[k].tipo === 'anel').length >= 10) return 'Não há dedo livre.';
      e.inv.splice(i, 1); q.mag.push(x.k); CC.avisoItem = revelar(e, x); return null;
    }
    if (id[0] === 'R' && q.mag.some(k => ENC[k].parte === 'manto')) return 'Um manto, uma túnica ou um robe não se usa junto com armadura.';
    const er = equiparB(e, id, lado);
    if (!er && x) CC.avisoItem = revelar(e, x);
    return er;
  };
  const desequiparB = CC.desequipar;
  CC.desequipar = function (e, espaco) {
    const q = e.equip;
    const chave = espaco === 'arm' ? CC.encDe('R:' + q.arm) : espaco === 'D' ? CC.encDe('A:' + q.arma) : espaco === 'E' ? CC.encDe(q.arma2 ? 'A:' + q.arma2 : 'E:' + q.esc) : ENC[espaco.slice(2)];
    if (chave && (q.maldito || []).includes(chave.k)) return false;
    if (espaco.indexOf('M:') === 0) { const i = (q.mag || []).indexOf(chave.k); if (i >= 0) { q.mag.splice(i, 1); e.inv.push(espaco); } return true; }
    desequiparB(e, espaco); return true;
  };
  CC.quebrarMaldicaoItens = function (e) {
    const q = q0(e), ks = q.maldito.slice(), onde = k => q.arm === 'm~' + k ? 'arm' : q.arma === 'm~' + k ? 'D' : q.arma2 === 'm~' + k || q.esc === 'm~' + k ? 'E' : q.mag.includes(k) ? 'M:' + k : null;
    q.maldito.length = 0;
    for (const k of ks) { const o = onde(k); if (o) CC.desequipar(e, o); }   // o objeto se solta e vai para a mochila
    e.livres = [...new Set((e.livres || []).concat(ks))];
    return ks.map(k => ENC[k].nome);
  };
  CC.forcaMaldicao = k => ({ incomum: 1, raro: 2, lendario: 3 })[ENC[k].rar];   // sucessos que a maldição carrega
  /* Maldição (decisão do Rafael em 31/12/2026): o objeto amaldiçoado se equipa sozinho em quem fica com ele, qualquer que seja a classe, e tira do lugar o que estiver ali.
     e.livres: objetos cuja maldição já foi quebrada para aquela pessoa. Eles ficam quietos na mochila dela até que ela os use de novo ou os passe a outro. */
  CC.avisosMaldicao = [];
  function prender(e, id, x) {
    const q = q0(e), preso = i => { const y = CC.encDe(i); return !!y && q.maldito.includes(y.k); }, mao = CC.ARMAS[q.arma].mao;
    const pD = preso('A:' + q.arma), pE = q.arma2 ? preso('A:' + q.arma2) : preso('E:' + q.esc);
    let lado = 'D';
    if (x.tipo === 'armadura') { if (preso('R:' + q.arm)) return null; }
    else if (x.tipo === 'escudo') { if (pE || (pD && mao === 2)) return null; }
    else if (x.tipo === 'arma' || x.tipo === 'cajado') {
      const nova = CC.itemInfo(id).d.mao;
      if (nova === 2 ? pD || pE : pD && (pE || mao === 2)) return null;
      if (pD) lado = 'E';
    } else if (x.parte && q.mag.some(k => ENC[k].parte === x.parte && q.maldito.includes(k))) return null;
    const antes = e.inv.slice(); antes.splice(antes.indexOf(id), 1);
    if (id[0] === 'M') {
      for (const k of q.mag.filter(k => x.parte && ENC[k].parte === x.parte)) CC.desequipar(e, 'M:' + k);
      e.inv.splice(e.inv.indexOf(id), 1); q.mag.push(x.k);
    } else {
      if (x.tipo === 'armadura') for (const k of q.mag.filter(k => ENC[k].parte === 'manto')) CC.desequipar(e, 'M:' + k);
      forcando = true; try { equiparB(e, id, lado); } finally { forcando = false; }
    }
    q.maldito.push(x.k);
    const saiu = e.inv.slice(); for (const i of antes) { const j = saiu.indexOf(i); if (j >= 0) saiu.splice(j, 1); }
    return saiu;
  }
  CC.prenderMalditos = function (lista) {   // devolve os textos e os guarda para o aviso na tela
    const txt = [];
    for (const e of lista || CC.ELENCO) {
      if (e.morto || !e.inv || !e.equip) continue;
      for (const id of e.inv.slice()) {
        const x = CC.encDe(id); if (!x || !x.maldito || (e.livres || []).includes(x.k)) continue;
        const f = e.sexo === 'F', saiu = prender(e, id, x); CC.identificados[x.k] = true;
        let t;
        if (!saiu) { e.livres = (e.livres || []).concat(x.k); t = x.nome + ' é um objeto amaldiçoado, mas ' + e.nome + ' já está ' + (f ? 'presa' : 'preso') + ' a outro no mesmo lugar. Ele fica na mochila, sem efeito.'; }
        else t = e.nome + ' está ' + (f ? 'amaldiçoada' : 'amaldiçoado') + '. O objeto que ' + (f ? 'ela' : 'ele') + ' carregava é ' + x.nome + ' (' + BASE_NOME(x).toLowerCase() + ') e se equipou sozinho. ' + x.desc.replace(/^Amaldiçoad[oa]: (.)/, (_, c) => c.toUpperCase()) + (saiu.length ? ' ' + (saiu.length > 1 ? 'Foram' : 'Foi') + ' para a mochila: ' + saiu.map(i => CC.itemInfo(i).d.nome).join(', ') + '.' : '') + ' Só a magia Quebrar a Maldição ou o templo o retira.';
        txt.push(t); CC.avisosMaldicao.push({ id: e.id, txt: t });
      }
    }
    return txt;
  };
  // Quem recebe o objeto das mãos de outro ou de um depósito fica com a maldição, mesmo que já se tenha livrado dela antes.
  CC.receberObjeto = function (e, id) { const x = CC.encDe(id); if (!x || !x.maldito) return ''; e.livres = (e.livres || []).filter(k => k !== x.k); const t = CC.prenderMalditos([e]).join(' '); CC.avisosMaldicao = CC.avisosMaldicao.filter(a => t.indexOf(a.txt) < 0); return t && ' ' + t; };
  /* Identificar item (Ocultismo, só treinado). CD por raridade: 12, 14 e 16 (valores adotados). Os amaldiçoados se revelam sozinhos (CC.prenderMalditos). */
  CC.CD_IDENTIFICAR = { incomum: 12, raro: 14, lendario: 16 };
  CC.identificar = function (e, id) {
    const x = CC.encDe(id); if (!x || CC.identificado(x.k)) return { ok: false, txt: 'Nada a identificar.' };
    const grupo = CC.grupoIds.map(i => CC.ELENCO.find(y => y.id === i)).filter(Boolean);
    let quem = null, melhor = -99;
    for (const m of grupo) { const u = CC.criarDoElenco(m.id, 0); if (!CC.treinada(u, 'Ocultismo')) continue; const b = CC.bonusPericia(u, 'Ocultismo'); if (b > melhor && (m.tentativas || {})[x.k] !== CC.dia) { melhor = b; quem = m; } }
    if (!quem) return { ok: false, txt: 'Ninguém treinado em Ocultismo pode tentar agora. Uma nova tentativa só depois do próximo descanso longo.' };
    const r3 = B.rolarPericia(quem, 'Ocultismo'), t = r3 + melhor, cd = CC.CD_IDENTIFICAR[x.rar];
    const info = ' [' + r3 + (melhor >= 0 ? '+' : '') + melhor + ' = ' + t + ' vs CD ' + cd + ']';
    if (t >= cd) { CC.identificados[x.k] = true; return { ok: true, txt: quem.nome + ' identifica o objeto: ' + x.nome + '. ' + x.desc + info }; }
    quem.tentativas = quem.tentativas || {}; quem.tentativas[x.k] = CC.dia;
    return { ok: false, txt: quem.nome + ' não descobre o que o objeto faz.' + info };
  };

  const criarB = CC.criarDoElenco;
  CC.criarDoElenco = function (id) { const e = CC.ELENCO.find(x => x.id === id); if (e && e.equip) q0(e); return criarB.apply(this, arguments); };

  /* ---------- carga, CA, ataque, resistências e perícias ---------- */
  const pesoB = CC.pesoCarregado;
  CC.pesoCarregado = function (e) {
    let p = pesoB(e); const q = e.equip || {};
    for (const k of (q.mag || [])) p += ENC[k] ? ENC[k].kg : 0;
    if ((q.maldito || []).includes('vargan') && q.arm === 'm~vargan') p += 16;
    if ((q.mag || []).includes('nerez')) p -= Math.min(25, (e.inv || []).reduce((s, id) => s + CC.kgItem(id), 0));
    return Math.round(p * 100) / 100;
  };
  const recalcB = CC.recalcular;
  CC.recalcular = function (u) {
    if (u.ajudante) return recalcB(u);
    u.attr0 = u.attr0 || u.attr;
    const forca = soma(u, 'forca');
    u.attr = forca ? Object.assign({}, u.attr0, { for: Math.max(u.attr0.for, forca) }) : u.attr0;
    recalcB(u);
    u.peso = CC.pesoCarregado(u);
    const extraCarga = soma(u, 'carga'), dobro = u.cond && u.cond.cargaDobro ? 2 : 1;
    const base = CC.cargaDe(u.attr.for) * dobro + extraCarga, ajud = u.cargaExtra || 0;
    u.carga = base + ajud; u.faixaCarga = CC.faixaCarga(Math.max(0, u.peso - ajud), Math.max(1, base));
    u.deslM = CC.deslCarga(CC.CLASSES[u.classe].desl, u.faixaCarga);
    u.caBase += soma(u, 'ca') - usa(u, 'ca').filter(x => x.tipo === 'armadura' || x.tipo === 'escudo').reduce((s, x) => s + x.ca, 0);   // armadura e escudo já entram pela tabela
    for (const x of usa(u, 'res')) for (const k in x.res) u.res[k] += x.res[k];
    if (u.usos.dado === undefined && usa(u, 'dado').length) u.usos.dado = 0;
    const menos = soma(u, 'menosDado'), mais = soma(u, 'maisDado');
    if (u.dados) u.dados = Math.max(1, u.dados + mais - menos);
    return u;
  };
  const atqB = CC.bonusAtaque;
  CC.bonusAtaque = function (u, arma, modo) {
    let b = atqB(u, arma, modo) + (arma.atq || 0) + (u.cond && u.cond.nectar ? 1 : 0) + (u.cond && u.cond.tambor ? 1 : 0);
    if (modo === 'corpo' && soma(u, 'forca')) b += 5 - CC.mod(19);
    return b;
  };
  const danoArmaB = CC.bonusDano;
  CC.bonusDano = function (u, arma, modo) {
    let b = danoArmaB(u, arma, modo);
    if (modo === 'corpo' && soma(u, 'forca')) b += 5 - CC.mod(19);
    return b;
  };
  const perB = CC.bonusPericia;
  CC.bonusPericia = function (u, per, tags) {
    let b = perB(u, per, tags);
    for (const x of usa(u, 'per')) b += x.per[per] || 0;
    for (const x of usa(u, 'perAtr')) b += x.perAtr[CC.PERICIAS[per]] || 0;
    if (CC.emFloresta) for (const x of usa(u, 'perFloresta')) b += x.perFloresta[per] || 0;
    return b;
  };
  const ataquesB = B.ataquesDe;
  B.ataquesDe = function (u) {
    if (u.cond && u.cond.nevoa) return [];
    const l = ataquesB.call(this, u);
    for (const a of l) {
      const arma = a.arma; if (!arma || !arma.enc) continue;
      const x = ENC[arma.enc];
      if (a.modo === 'arremesso' && x.danoArr) { const dn = CC.lerDano(x.danoArr); dn.tipo = arma.tipo; a.dano = dn; }
      if (x.k === 'ealdwin' && CC.duasMaos(u)) { const dn = CC.lerDano('2d10'); dn.tipo = arma.tipo; a.dano = dn; }
    }
    return l;
  };

  /* ---------- efeitos ao acertar ---------- */
  B.extraEncantado = function (u, alvo, atq, adv, dano) {   // dano somado ao golpe, antes do crítico
    const a = atq.arma, x = a && a.enc && ENC[a.enc]; u.encNota = '';
    let extra = 0; const soma1 = (txt, tipo) => { const dn = CC.lerDano(txt); const v = CC.rolarDano(dn, 0); extra += v; u.encNota += ' + ' + v + (tipo ? ' de ' + tipo.toLowerCase() : '') + ' (' + (x ? x.nome : 'arma afiada') + ')'; };
    if (x) {
      if (x.contra && new RegExp(x.contra.re).test(alvo.tipoTxt || '')) soma1(x.contra.dano, x.contra.tipo);
      if (x.sempre && !this.imune(alvo, x.sempre.tipo)) soma1(x.sempre.dano, x.sempre.tipo);
      if (x.primeiro) { u.enc = u.enc || {}; if (!u.enc['p' + x.k] && !this.imune(alvo, x.primeiro.tipo)) { u.enc['p' + x.k] = 1; soma1(x.primeiro.dano, x.primeiro.tipo); } }
      if (x.comVantagem && adv) soma1(x.comVantagem);
    }
    if (u.cond.afiada && a && /Cortante|Perfurante/.test(a.tipo || '')) soma1('1d4');
    return dano + extra;
  };
  B.aposAcerto = function (u, alvo, atq) {
    const a = atq.arma, x = a && a.enc && ENC[a.enc]; if (!x || !u.pj) return;
    if (x.sorve && u.sorveu !== this.rodada && u.pv < u.pvMax) { u.sorveu = this.rodada; const v = CC.rolarDano(CC.lerDano(x.sorve), 0); this.curar(u, v); this.msg('  ' + x.nome + ' devolve ' + v + ' PV a ' + u.nome + '.', 'cura'); }
    if (x.sangue) u.usouSangue = true;
    const e = x.aoAcertar; if (!e || !alvo.vivo) return;
    u.enc = u.enc || {};
    if (e.combate) { if (u.enc['c' + x.k]) return; u.enc['c' + x.k] = 1; }
    if (e.n) { const k = 'it_' + x.k; if ((u.usos[k] || 0) >= e.n) return; u.usos[k] = (u.usos[k] || 0) + 1; }
    if (e.longe) { if (this.dist(u, alvo) <= 1 || u.enc['r' + x.k] === this.rodada) return; u.enc['r' + x.k] = this.rodada; }
    const t = this.salvar(alvo, e.save, 0), nome = { lento: 'Lento', sangrando: 'Sangrando', caido: 'Caído', preso: 'Preso' }[e.cond];
    if (t.ok) { this.msg('  ' + alvo.nome + ' resiste (' + x.nome + '). [' + t.r + ' ≤ ' + t.v + ']', 'info'); return; }
    alvo.cond[e.cond] = e.cond === 'lento' ? { rodadas: 10 } : e.cond === 'preso' ? { cd: 16 } : e.cond === 'sangrando' ? 1 : true;
    this.msg('  ' + alvo.nome + ' fica ' + nome + ' (' + x.nome + '). [' + t.r + ' > ' + t.v + ']', 'acerto'); this.ev({ tipo: 'estado', id: alvo.id });
  };
  // "voltar à mão" (Bico de Veyr)
  const largar = B.largarArremessada;
  B.largarArremessada = function (u, alvo, atq) { if (atq.arma && atq.arma.enc && ENC[atq.arma.enc].volta) return; return largar.call(this, u, alvo, atq); };

  /* ---------- dano, resistências, imunidades ---------- */
  const fontesDanoB = B.fontesDano;
  B.fontesDano = function (alvo, tipo) {
    const f = fontesDanoB.call(this, alvo, tipo);
    if (alvo.pj && !alvo.ajudante) {
      for (const x of usa(alvo, 'vuln')) if (x.vuln.includes(tipo)) f.vul.push(x.nome);
      for (const x of usa(alvo, 'meio')) if (x.meio.includes(tipo)) f.res.push(x.nome);
      if (alvo.cond.diamante) f.res.push('Diamante');
    }
    if (alvo.meioFisico && /Contus|Cortante|Perfurante/i.test(tipo || '')) f.res.push('estatueta');
    return f;
  };
  const danoBaseB = B.danoBase;
  B.danoBase = function (alvo, n, tipo, fonte) {   // Teimosia: fica com 1 PV no lugar de 0
    if (alvo.pj && !alvo.ajudante && n >= alvo.pv && alvo.pv > 0 && usa(alvo, 'teimosia').length && !alvo.usos.it_teimosia) {
      alvo.usos.it_teimosia = 1; this.msg('Teimosia: ' + alvo.nome + ' se recusa a cair e fica com 1 PV.', 'cura'); n = alvo.pv - 1;
      if (n <= 0) return false;
    }
    return danoBaseB.call(this, alvo, n, tipo, fonte);
  };
  const danoB = B.dano;
  B.dano = function (alvo, n, tipo, fonte) {
    if (alvo.pj && !alvo.ajudante && n > 0) {
      const c = alvo.cond, visto = alvo.golpeVisto; alvo.golpeVisto = false;
      // Manto de Aster contra magia, sopro, armadilha e queda: age sozinho enquanto estiver pronto (nos ataques, o jogador já respondeu)
      if (!visto && n >= 4 && c.manto !== false && this.temReacao(alvo) && !alvo.inconsciente && usa(alvo, 'reacao').some(x => x.k === 'manto_aster') && (alvo.usos.it_manto_aster_r || 0) < 3) {
        alvo.reacao = false; alvo.usos.it_manto_aster_r = (alvo.usos.it_manto_aster_r || 0) + 1; const novo = Math.floor(n / 2);
        this.msg(alvo.nome + ' usa o Manto de Aster: o dano cai de ' + n + ' para ' + novo + '.', 'magia'); n = novo;
      }
      if (c.nevoa && /Contus|Cortante|Perfurante/i.test(tipo || '')) { this.msg('  O golpe atravessa a névoa: ' + alvo.nome + ' não sofre dano.', 'info'); return false; }
      if (tipo === 'Fogo' || tipo === 'Ácido') alvo.trollSuspenso = true;
      for (const x of usa(alvo, 'grito')) if (!alvo.gritou) { alvo.gritou = true; this.msg('O ' + x.nome + ' de ' + alvo.nome + ' solta um grito que se ouve a 90 m, e ' + alvo.nome + ' fica Surdo por 3 rodadas.', 'erro'); alvo.cond.surdo = { rodadas: 3 }; }
    }
    return danoB.call(this, alvo, n, tipo, fonte);
  };
  const MENTAIS = /enfeiticar|sugestao|marionete|confundir|fascinar|ordem|detectar_pensamentos|nome_verdadeiro/;
  const salvarB = B.salvar;
  B.salvar = function (alvo, tipo, mod, medo) {
    let m = mod || 0;
    if (alvo.pj && !alvo.ajudante) {
      if (tipo === 'ref' && this.emArea && usa(alvo, 'cobertura').length) m += 15;   // Baluarte: Meia Cobertura (+15 em Reflexos contra área)
      if (medo) m += soma(alvo, 'resMedo') + (alvo.cond.brio || 0) + (alvo.cond.tambor ? 10 : 0);
      if (tipo === 'von' && (this.ctxMente || this.ctxEncanto || this.magiaAtual && MENTAIS.test(this.magiaAtual))) m += soma(alvo, 'resMente');
      if (this.ctxDoenca) m += soma(alvo, 'resDoenca');
      if (tipo === 'fort' && (this.ctxVeneno || this.ctxDoenca)) m += alvo.cond.resVeneno || 0;
    }
    let t = salvarB.call(this, alvo, tipo, m, medo);
    if (!t.ok && alvo.pj && usa(alvo, 'refaz').length && !alvo.usos.it_sigrun && alvo.cond.sigrun !== false) {
      alvo.usos.it_sigrun = 1; const t2 = salvarB.call(this, alvo, tipo, m, medo);
      this.msg('  Estrela de Sigrun: ' + alvo.nome + ' refaz o teste que falhou. [' + t2.r + ' vs ' + t2.v + ']', t2.ok ? 'cura' : 'erro'); t = t2;
    }
    return t;
  };
  const envB = B.envenenar;
  B.envenenar = function (u, alvo, v) { this.ctxVeneno = true; try { return envB.call(this, u, alvo, v); } finally { this.ctxVeneno = false; } };
  const conB = B.contagio;
  B.contagio = function (u, alvo, atq, dano) { this.ctxDoenca = true; try { return conB.call(this, u, alvo, atq, dano); } finally { this.ctxDoenca = false; } };
  B.limparImunes = function () {
    for (const u of this.unidades) {
      if (!u.pj || u.ajudante || !u.vivo) continue;
      const l = usa(u, 'imune').flatMap(x => x.imune).concat(u.cond.semMedo ? ['assustado', 'apavorado'] : [], usa(u, 'seco').length ? ['encharcado'] : []);
      for (const k of l) {
        if (!u.cond[k] || k === 'caido' && u.inconsciente) continue;
        delete u.cond[k]; if (k === 'dormindo' || u.dormindo && l.includes('dormindo')) { u.dormindo = false; u.inconsciente = false; }
        this.msg(u.nome + ' é imune: o efeito (' + (k === 'caido' ? 'Caído' : k) + ') não pega.', 'info');
      }
      if (u.dormindo && l.includes('dormindo')) { u.dormindo = false; u.inconsciente = false; this.msg(u.nome + ' não é afetado pelo sono.', 'info'); }
    }
  };
  const checarB = B.checarFim;
  B.checarFim = function () {
    this.conferirOvelhas();
    this.limparImunes();
    const r = checarB.apply(this, arguments);
    if (this.fim && !this.encFechado) {
      this.encFechado = true;
      for (const u of this.unidades) if (u.pj && u.usouSangue && u.vivo && usa(u, 'sangue').length) { const n = d(6); u.pv = Math.max(1, u.pv - n); this.msg('A Dívida de Sangue cobra ' + n + ' de dano necrótico de ' + u.nome + '.', 'erro'); }
    }
    return r;
  };
  const faseB = B.comecarFase;
  B.comecarFase = function () {
    faseB.apply(this, arguments);
    CC.emFloresta = this.mapa.bioma === 'floresta' || this.mapa.tema === 'floresta'; for (const u of this.unidades) u.golpeVisto = false;
    this.lenteDeEdmund();
    const lado = this.fase;
    this.limparImunes();
    for (const u of this.unidades) {
      if (u.lado !== lado || !this.naMesa(u)) continue;
      const c = u.cond;
      if (u.pj && !u.ajudante && !u.inconsciente) {
        const tr = soma(u, 'troll');
        if (tr && u.pv < u.pvMax / 2) { if (u.trollSuspenso) u.trollSuspenso = false; else { this.curar(u, tr); this.msg('O Anel do Sangue de Troll devolve ' + tr + ' PV a ' + u.nome + '.', 'cura'); } }
        if (c.relampago) {
          if (--c.relampago <= 0) { delete c.relampago; c.fatigado = true; this.msg(u.nome + ' sente o fim do Relâmpago Líquido e fica Fatigado.', 'info'); }
          else { u.mov *= 2; u.acaoExtra = 1; }
        }
      }
      for (const k of ['diamante', 'tambor', 'nevoaRod']) if (c[k] && --c[k] <= 0) { delete c[k]; if (k === 'nevoaRod') delete c.nevoa; }
      if (u.estatuaRod && --u.estatuaRod <= 0) { u.fugiu = true; this.msg(u.nome + ' volta a ser estatueta.', 'info'); this.ev({ tipo: 'fuga', id: u.id }); }
    }
  };
  /* Ação adicional (Relâmpago Líquido): depois de gastar a primeira ação, o personagem recupera a ação uma vez. */
  B.acaoAdicional = function (u) { if (!u.acaoExtra || u.acao) return false; u.acaoExtra = 0; u.acao = true; this.msg(u.nome + ' usa a ação adicional do Relâmpago Líquido.', 'info'); return true; };

  /* ---------- poções novas ---------- */
  const beberB = B.beber;
  B.beber = function (u, id, alvo) {
    const p = CC.POCOES[id.slice(2)], a = alvo || u;
    const ok = beberB.call(this, u, id, alvo);
    if (!ok) return ok;
    if (id.slice(2) === 'balsamo' || id.slice(2) === 'elixir_maior' || id.slice(2) === 'fenix') delete a.cond.sangrando;
    if (id.slice(2) === 'fenix') { delete a.cond.fatigado; delete a.cond.exausto; }
    const f = p.ef; if (!f) { if (p.ni) this.msg('  Este efeito não tem uso nas batalhas do jogo.', 'erro'); return ok; }
    const c = a.cond;
    if (f.escalar) c.escalando = { pocao: true };
    if (f.vidaExtra) a.vidaExtra = Math.max(a.vidaExtra || 0, f.vidaExtra);
    if (f.resMedo) c.brio = f.resMedo;
    if (f.resVeneno) c.resVeneno = f.resVeneno;
    if (f.vant) c.vantPer = Object.assign({}, c.vantPer, { [f.vant]: true });
    if (f.cargaDobro) { c.cargaDobro = true; CC.recalcular(a); }
    if (f.atq) c.nectar = true;
    if (f.semMedo) { c.semMedo = true; delete c.assustado; delete c.apavorado; }
    if (f.halito) c.halito = f.halito;
    if (f.nevoa) { c.nevoa = true; c.nevoaRod = 100; a.alto = true; a.deslVoo = 6; a.mov = 4; }
    if (f.relampago) { c.relampago = f.relampago; a.mov *= 2; a.acaoExtra = 1; }
    if (f.diamante) c.diamante = f.diamante;
    this.msg('  ' + p.desc, 'info'); this.ev({ tipo: 'estado', id: a.id });
    return ok;
  };

  /* ---------- poderes ativados ---------- */
  CC.PODER_ALCANCE = {};
  B.poderesDe = function (u) {
    const out = [];
    if (!u.pj || u.ajudante || u.forma) return out;
    for (const x of CC.emUso(u)) {
      (x.p || []).forEach((p, i) => {
        const chave = 'it_' + x.k + '_' + i, resta = p.n - (u.usos[chave] || 0);
        out.push({ tipo: 'magia', x, i, chave, m: p.m, s: p.s, resta, n: p.n });
      });
      (x.at || []).forEach(a => {
        const chave = 'it_' + x.k + '_' + a.id;
        let resta = a.n - (u.usos[chave] || 0), bloqueio = '';
        if (a.mes) { resta = u.elenco && u.elenco.gjallar && CC.dia - u.elenco.gjallar < 30 ? 0 : 1; }
        if (x.atu && !CC.treinada(u, 'Atuação')) bloqueio = 'exige treino em Atuação';
        if (x.naoMaligno && /Maligno/.test(u.tipoTxt || '')) bloqueio = 'criaturas malignas não usam';
        out.push({ tipo: 'ativo', x, a, chave, resta, bloqueio });
      });
    }
    if (u.cond.halito > 0) out.push({ tipo: 'halito', resta: u.cond.halito });
    return out;
  };
  // Conjuração pelo item: B.conjurar recebe perg = { poder: chave do item, i }.
  const conjurarB = B.conjurar;
  B.conjurar = function (u, magiaId, alvo, perg, opt) {
    this.magiaAtual = magiaId;
    try {
      if (!(perg && perg.poder)) {
        const ok = conjurarB.call(this, u, magiaId, alvo, perg, opt);
        if (ok && !perg && u.pj && usa(u, 'menosDado').length) { u.pv = Math.max(1, u.pv - 1); this.msg('  A varinha Tributo cobra 1 de dano necrótico.', 'erro'); }
        return ok;
      }
      const x = ENC[perg.poder], p = x.p[perg.i], chave = 'it_' + x.k + '_' + perg.i, m = CC.MAGIAS[magiaId], re = !!(opt && opt.reacao);
      if (!(re || u.acao) || (u.usos[chave] || 0) >= p.n || u.cond.nevoa) return false;
      const dist = alvo.q !== undefined ? this.distPonto(u, alvo) : this.dist(u, alvo);
      if (dist > m.alc) { this.msg('Alvo fora de alcance.', 'info'); return false; }
      if (m.alc > 1) { const pt = alvo.q !== undefined ? alvo : this.centro(alvo); if (!this.linhaLivre(this.centro(u), pt)) { this.msg('Sem linha de visão.', 'info'); return false; } }
      if (!this.miraAltura(u, magiaId, alvo)) { this.msg(CC.TXT_MIRA_ALTA, 'info'); return false; }
      if (re) u.reacao = false; else u.acao = false;
      u.usos[chave] = (u.usos[chave] || 0) + 1;
      this.palavraOrdem = opt && opt.palavra;
      let s = p.s, rolagem = '';
      if (!s) { const c = CC.conjuracao(Math.max(1, u.dados), 5); s = c.sucessos; rolagem = ' (' + Math.max(1, u.dados) + 'd6: ' + c.rolls.join(',') + ' → ' + s + ')'; }
      this.msg(u.nome + ' usa ' + x.nome + ': ' + m.nome + (p.s ? ' (' + s + ' sucesso' + (s === 1 ? '' : 's') + ')' : rolagem) + '.', 'magia');
      this.revelar(u, 'conjura'); this.ev({ tipo: 'magia', de: u.id, magia: magiaId, alvo: alvo.q !== undefined ? alvo : alvo.id, falha: !s || s < (p.s ? 1 : (m.min || 1)) });
      if (!s || s < (p.s ? 1 : (m.min || 1))) { this.msg(m.nome + ' falha; o uso é gasto.', 'erro'); return true; }
      this.efeitoMagia(u, magiaId, alvo, s);
      return true;
    } finally { this.magiaAtual = null; }
  };
  const cones = (b, u, mira, alc, fn) => { for (const x of b.unidades.filter(y => y !== u && b.naMesa(y))) if (b.cels(x).some(c => CC.noCone(u.pos, mira, c, alc) && b.linhaLivre(u.pos, c, b.nivel(u)))) fn(x); };
  B.soprarHalito = function (u, mira) {
    if (!u.acao || !(u.cond.halito > 0)) return false;
    u.acao = false; u.cond.halito--;
    this.msg(u.nome + ' sopra fogo (Hálito de Dragão).', 'magia');
    cones(this, u, mira, 3, x => { const n = rol(3, 6), t = this.salvar(x, 'ref', 0), v = t.ok ? Math.floor(n / 2) : n; this.fx('burst', x, null, '#ff7a2a'); this.msg('  ' + x.nome + (t.ok ? ' passa em Reflexos: ' : ' falha em Reflexos: ') + v + ' de fogo.', 'acerto'); this.dano(x, v, 'Fogo', u); });
    this.checarFim(); return true;
  };
  const chamar = (b, u, nome, e) => {
    const livres = [...b.mapa.cel.values()].filter(c => c.t !== 'pedra' && !b.quemOcupa(c.q, c.r)).sort((a, c) => b.distPonto(u, a) - b.distPonto(u, c));
    if (!livres.length) return null;
    const dn = CC.lerDano(e.dano), h = Math.floor((e.desl || 9) / 1.5);
    const v = {
      id: 'est' + (b.contEst = (b.contEst || 0) + 1), nome: nome || e.nome, lado: u.lado, pj: true, ajudante: true, estatua: true, patrao: u.elenco && u.elenco.id, ficha: { tipo: 'servo_estatua', pv: e.pv }, classe: 'ajudante', nivel: 1,
      attr: { for: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 }, inv: [], ouro: 0, xp: 0, equip: { arma: 'desarmado', arma2: null, arm: 'nenhuma', esc: 'nenhum' }, magias: [], bloqueadas: new Set(), cond: {}, tamanho: 'Médio', vivo: true, inconsciente: false, usos: {}, usosMax: {},
      cor: '#a58a55', tipoTxt: 'Constructo (ajudante)', visaoEscuro: true, luz: null, per: { treinadas: [], espec: [] }, pvMax: e.pv, pv: e.pv, caBase: e.ca, atqBase: e.atq, res: { fort: 60, ref: 50, von: 60 }, deslM: e.desl || 9, dados: 0, peso: 0, faixaCarga: 0, hab: e.voa ? { voo: true } : null,
      atqAj: { nome: 'Golpe', n: 1, bonus: e.atq, dano: dn, modo: 'corpo', alcHex: 1, mon: true }, meioFisico: !!e.meioFisico, alto: false, deslVoo: e.voa ? e.desl : 0, estatuaRod: 600, mov: h, acao: true
    };
    v.pos = { q: livres[0].q, r: livres[0].r }; b.unidades.push(v); b.fx('burst', v, null, '#ffe9a0'); return v;
  };
  B.usarPoder = function (u, chaveItem, acaoId) {
    const P = this.poderesDe(u).find(p => p.tipo === 'ativo' && p.x.k === chaveItem && p.a.id === acaoId);
    if (!P || !u.acao || P.resta <= 0 || P.bloqueio) return false;
    u.acao = false; if (!P.a.mes) u.usos[P.chave] = (u.usos[P.chave] || 0) + 1;
    const x = P.x, aliados = r => this.unidades.filter(y => y.lado === u.lado && this.ativo(y) && this.dist(u, y) <= r);
    this.msg(u.nome + ' usa ' + x.nome + '.', 'magia'); this.fx('aura', u, null, '#ffe9a0');
    switch (acaoId) {
      case 'pifaro': for (const y of this.inimigos(u).filter(y => this.ativo(y) && /Animal/.test(y.tipoTxt || '') && y.pv <= 8 && this.dist(u, y) <= 6)) { const t = this.salvar(y, 'von', 0); if (!t.ok) { y.cond.fascinado = { rodadas: 10 }; this.msg('  ' + y.nome + ' fica Fascinado.', 'acerto'); } else this.msg('  ' + y.nome + ' resiste.', 'info'); } break;
      case 'afiar': u.cond.afiada = true; this.msg('  A arma ganha +1d4 de dano em cada acerto por 1 hora.', 'info'); break;
      case 'calice': delete u.cond.envenenado; delete u.cond.doente; delete u.cond.fatigado; this.curar(u, rol(2, 4)); break;
      case 'tambor': for (const y of aliados(12)) y.cond.tambor = 6; this.msg('  Aliados a até 18 m: +1 no ataque e +10 contra medo por 1 minuto.', 'info'); for (const y of aliados(12)) if (y.pj) CC.recalcular(y); break;
      case 'tapete': { const antes = this.deslHex(u); u.cond.tapete = true; u.mov += Math.max(0, this.deslHex(u) - antes); this.msg('  ' + u.nome + ' flutua a 1 m do chão e passa sobre lama, água e armadilhas.', 'info'); break; }
      case 'voar': u.cond.sandalias = true; u.alto = true; u.deslVoo = 9; u.mov = Math.max(u.mov, 6); this.msg('  ' + u.nome + ' voa.', 'info'); break;
      case 'estatua': if (!chamar(this, u, null, P.a.est)) this.msg('  Não há espaço.', 'erro'); break;
      case 'gjallar': {
        if (u.elenco) u.elenco.gjallar = CC.dia;
        const n = d(4) + 1; for (let i = 0; i < n; i++) { const v = chamar(this, u, 'Anjo ' + (i + 1), { pv: 40, ca: 16, atq: 8, dano: '1d8+3 Radiante', desl: 12, voa: true }); if (v) { v.tipoTxt = 'Espírito (ajudante)'; v.estatuaRod = 10; v.soMalignos = true; } }
        this.msg('  ' + n + ' anjos descem e lutam contra criaturas malignas e amaldiçoadas.', 'info'); break;
      }
    }
    this.ev({ tipo: 'estado', id: u.id }); this.checarFim(); return true;
  };
  const podeAtq = B.podeAtacar;
  B.podeAtacar = function (u, alvo, atq, o) {
    if (u.soMalignos && !/Maligno|Amaldiçoad/.test(alvo.tipoTxt || '')) return 'os anjos só atacam criaturas malignas ou amaldiçoadas';
    return podeAtq.call(this, u, alvo, atq, o);
  };
  // Luz da Lanterna Sem Óleo
  CC.FONTES_LUZ.lanterna = { nome: 'Lanterna Sem Óleo', raio: 12, magica: true };
  const fontesB = B.fontesDe;
  B.fontesDe = function (u) { const l = fontesB.call(this, u); if (u.pj && !u.ajudante && CC.emUso(u).some(x => x.k === 'lanterna')) l.unshift('lanterna'); return l; };

  /* ---------- reação dos itens contra um ataque (Ferro do Vau, Manto de Aster) ---------- */
  B.reacaoItemG = function* (atacante, alvo, atq, dano) {
    if (alvo.pj) alvo.golpeVisto = true;
    if (!alvo.pj || alvo.ajudante || !this.temReacao(alvo) || !this.ativo(alvo)) return dano;
    const l = usa(alvo, 'reacao').filter(x => (alvo.usos['it_' + x.k + '_r'] || 0) < x.reacao.n);
    if (!l.length || !this.escolheAlvos) return dano;
    const req = { tipo: 'opcao', u: alvo, titulo: alvo.nome + ' vai sofrer ' + dano + ' de dano de ' + atacante.nome + '. Usar a reação?', opcoes: l.map(x => [x.k, x.reacao.nome, x.reacao.metade ? 'Reduz à metade.' : 'Reduz 1d12.']).concat([['', 'Não usar', '']]), padrao: () => '' };
    const r = yield { tipo: 'escolha', req };
    const x = l.find(y => y.k === r); if (!x) return dano;
    alvo.reacao = false; alvo.usos['it_' + x.k + '_r'] = (alvo.usos['it_' + x.k + '_r'] || 0) + 1;
    const novo = x.reacao.metade ? Math.floor(dano / 2) : Math.max(0, dano - rol(1, 12));
    this.msg(alvo.nome + ' usa ' + x.nome + ': o dano cai de ' + dano + ' para ' + novo + '.', 'magia'); return novo;
  };

  /* ---------- demais propriedades ---------- */
  B.semCritico = alvo => usa(alvo, 'semCritico').length > 0;
  B.rerrolar = function (u, r, errou) {   // Dado de Osvald: o jogador arma antes; o primeiro ataque que errar é rolado de novo
    if (!errou || !u.cond || !u.cond.osvald || (u.usos.it_osvald || 0) >= 1) return r;
    delete u.cond.osvald; u.usos.it_osvald = 1;
    const n = this.d20(false, false);
    this.msg('Dado de Osvald: ' + u.nome + ' rola de novo e tira ' + n.nat + ' (antes ' + r.nat + ').', 'magia');
    return n.nat > r.nat ? n : r;
  };
  // queda de quem voava e perdeu os sentidos: h em níveis de 1,5 m
  B.quedaIlesa = (x, h) => soma(x, 'quedaLivre') >= h;
  const quedaB = B.queda;
  B.queda = function (x, h) {
    if (x.pj && soma(x, 'quedaLivre') && x.pos && (h - this.nivel(x)) <= soma(x, 'quedaLivre')) { this.msg(x.nome + ' cai sem se ferir (item encantado).', 'info'); return; }
    return quedaB.apply(this, arguments);
  };
  /* Magias de reação guardadas em itens (Escudo Arcano, Passo Nebuloso, Contramagia, Queda Suave, Guarda): entram na mesma pergunta das magias do personagem. */
  const doItem = (b, h, serve) => {
    if (!h.pj || h.ajudante || h.forma || !b.ativo(h) || !b.temReacao(h) || h.cond.nevoa || h.cond.paralisado || h.cond.atordoado || h.submerso) return [];
    return b.poderesDe(h).filter(P => P.tipo === 'magia' && P.resta > 0 && serve(P.m)).map(P => ({ magia: P.m, nome: P.x.nome + ': ' + CC.MAGIAS[P.m].nome + ' (' + (P.s ? P.s + ' suc.' : Math.max(1, h.dados || 0) + 'd6') + ' · ' + P.resta + ' uso(s))', desc: CC.MAGIAS[P.m].desc, perg: { poder: P.x.k, i: P.i, s: P.s || undefined } }));
  };
  const reacaoB = B.opcoesReacao;
  B.opcoesReacao = function (alvo, atacante, quando) {
    const l = reacaoB.apply(this, arguments); if (quando !== 'antes') return l;
    return l.concat(doItem(this, alvo, m => CC.MAGIAS[m].reacao === 'antes' && !(alvo.cond.escudoArc && alvo.cond.escudoArc.ate === 'vez')));
  };
  const contraB = B.opcoesContra;
  B.opcoesContra = function (h, id) {
    const l = contraB.apply(this, arguments).concat(doItem(this, h, m => m === id));
    if (id === 'refletir' && h.pj && !h.ajudante && !h.forma && this.ativo(h) && this.temReacao(h) && usa(h, 'reflete').length && !h.usos.it_espelho) l.push({ magia: id, nome: 'Espelho de Aço', desc: 'O escudo reflete a magia sem teste: ela não afeta o portador e volta para quem a lançou. 1 vez por dia.', espelho: true, perg: {} });
    return l;
  };
  B.usarEspelho = function (h, u, m) { h.reacao = false; h.usos.it_espelho = 1; this.msg('O Espelho de Aço de ' + h.nome + ' reflete ' + m.nome + ' de volta para ' + u.nome + '.', 'cura'); this.fx('aura', h, null, '#cfe8ff'); };
  const sucessosB = B.sucessosReacao;
  B.sucessosReacao = function (h, op) {
    if (!(op.perg && op.perg.poder)) return sucessosB.apply(this, arguments);
    const k = 'it_' + op.perg.poder + '_' + op.perg.i, x = ENC[op.perg.poder]; h.reacao = false; h.usos[k] = (h.usos[k] || 0) + 1;
    let s = op.perg.s, rol = ''; if (!s) { const c = CC.conjuracao(Math.max(1, h.dados || 0), 5); s = c.sucessos; rol = ' (' + c.rolls.join(',') + ' → ' + s + ')'; }
    this.msg(h.nome + ' usa ' + x.nome + ': ' + CC.MAGIAS[op.magia].nome + (rol || ' (' + s + ' sucesso' + (s === 1 ? '' : 's') + ')') + '.', 'magia'); this.ev({ tipo: 'magia', de: h.id, magia: op.magia, alvo: h.id, falha: !s });
    return s;
  };
  // A magia em curso fica anotada também quando quem conjura é um inimigo (Torre Interior)
  const efeitoB = B.efeitoMagia;
  B.efeitoMagia = function (u, id) { const antes = this.magiaAtual; this.magiaAtual = id; try { return efeitoB.apply(this, arguments); } finally { this.magiaAtual = antes; } };

  // Último Muro de Hadrik: o escudo ressoa e ensurdece quem errou
  B.aoErrar = function (u, alvo) {
    if (!alvo.pj || alvo.ajudante || !usa(alvo, 'ressoa').length || u.lado === alvo.lado) return;
    u.cond.surdo = { rodadas: Math.max(this.fase === u.lado ? 2 : 1, (u.cond.surdo && u.cond.surdo.rodadas) || 0) }; this.msg('  O escudo de ' + alvo.nome + ' ressoa, e ' + u.nome + ' fica Surdo por 1 rodada (Último Muro de Hadrik).', 'info'); this.ev({ tipo: 'estado', id: u.id });
  };
  // Gazela de Prata: só para subir, não para nadar
  const subirB = B.bonusSubir;
  B.bonusSubir = function (u, nado) { return subirB.call(this, u) + (nado ? 0 : soma(u, 'subir')); };

  /* Lente de Edmund: a até 18 m, o portador enxerga inimigos Ocultos ou invisíveis e os aponta ao grupo; as cópias de Espelho Falso não o enganam. */
  B.lenteDeEdmund = function () {
    for (const h of this.unidades) {
      if (!h.pj || h.ajudante || h.forma || !this.naMesa(h) || !this.ativo(h) || h.cond.cego) continue;
      const alc = soma(h, 'veOculto'); if (!alc) continue;
      for (const x of this.unidades) if (x.lado !== h.lado && x.vivo && this.naMesa(x) && x.cond.oculto && this.dist(h, x) <= alc && this.veAlvo(h, x)) {
        delete x.cond.oculto; if (x.cond.invisivel) x.cond.invisivel.visivel = true;
        this.msg(h.nome + ' enxerga ' + x.nome + ' pela Lente de Edmund e mostra ao grupo onde está.', 'info'); this.ev({ tipo: 'oculto', id: x.id, v: false });
      }
    }
  };
  B.veIlusao = function (u, alvo) { return !!u.pj && !u.ajudante && soma(u, 'veOculto') >= this.dist(u, alvo) && soma(u, 'veOculto') > 0; };
  const moverE = B.mover;
  B.mover = function () { const r = moverE.apply(this, arguments); this.lenteDeEdmund(); return r; };

  // Teste de perícia fora do combate: a condição do personagem (Doente, por exemplo) também vale
  B.rolarPericia = (e, per) => B.rolar3d6(B.modoPericia(CC.criarDoElenco(e.id, 0), per));

  /* Dado de Osvald em testes de perícia: no combate, o jogador o arma antes; fora dele, age no primeiro teste que falhar. */
  B.osvald = function (u, t, cd, desv, bonus) {
    if (t >= cd || !u.pj || !u.cond || !u.cond.osvald || u.usos.it_osvald >= 1) return t;
    delete u.cond.osvald; u.usos.it_osvald = 1; const n = this.rolar3d6(desv) + bonus;
    this.msg('Dado de Osvald: ' + u.nome + ' refaz o teste e tira ' + n + ' (antes ' + t + ').', 'magia'); return Math.max(t, n);
  };
  CC.usarOsvald = function (e) {
    const u = CC.criarDoElenco(e.id, 0); if (!usa(u, 'dado').length || u.usos.it_osvald >= 1) return false;
    e.usos = Object.assign({}, u.usos, { it_osvald: 1 }); return true;
  };
  const moralB = B.moralAjudante;
  if (moralB) B.moralAjudante = function (u, quando) {
    if (this.unidades.some(x => x.pj && !x.ajudante && this.ativo(x) && usa(x, 'estandarte').length && this.dist(u, x) <= 12)) return;
    return moralB.call(this, u, quando);
  };
  const fugirB = B.podeFugir;
  B.podeFugir = function () {
    if (this.unidades.some(x => x.pj && x.vivo && !x.fugiu && !x.ajudante && CC.emUso(x).some(i => i.k === 'linhagem'))) return 'o Fim da Linhagem não deixa recusar o combate';
    return fugirB.apply(this, arguments);
  };
  const temB = CC.temObjeto;
  CC.temObjeto = (e, k) => temB(e, k) || (k === 'simbolo' && !!(e && e.equip && [e.equip.arma, e.equip.arma2].some(a => a && CC.ARMAS[a] && CC.ARMAS[a].enc && ENC[CC.ARMAS[a].enc].sagrada)));
  const limparB = B.limparImunes;
  B.limparImunes = function () {
    limparB.call(this);
    for (const u of this.unidades) if (u.pj && u.cond.oculto && usa(u, 'farol').length && this.unidades.some(x => !x.pj && this.ativo(x) && /Morto-vivo/.test(x.tipoTxt || ''))) { delete u.cond.oculto; this.msg('Os mortos-vivos percebem ' + u.nome + ' (Sudário de Ulric).', 'erro'); }
  };

  /* ---------- salvar o que o jogo grava ---------- */
  CC.estadoExtra = () => ({ identificados: CC.identificados, existentes: CC.existentes });
  CC.restaurarExtra = x => { for (const k in CC.identificados) delete CC.identificados[k]; for (const k in CC.existentes) delete CC.existentes[k]; Object.assign(CC.identificados, x.identificados || {}); Object.assign(CC.existentes, x.existentes || {}); };

  /* ---------- Tesouros B, C e D ---------- */
  CC.sortearEncantado = function (rar) {   // rola 1d% no catálogo; objeto único que já existe é rolado de novo
    const l = L.filter(x => x.rar === rar);
    for (let i = 0; i < 200; i++) {
      const r = d(100), x = l.find(y => r >= y.de && r <= y.ate);
      if (!x) continue;   // faixa de um objeto retirado: rola de novo
      if (x.tipo === 'pocao') return x;
      if (!CC.existentes[x.k]) { CC.existentes[x.k] = true; return x; }
    }
    return l.find(x => x.tipo === 'pocao');
  };
  // Sucessos do pergaminho por tabela: limite superior do d% para 1, 2, 3, 4 e 5 sucessos.
  const SUC = { A: [70, 95, 100, 0, 0], B: [35, 75, 95, 100, 0], C: [10, 50, 85, 100, 0], D: [0, 10, 45, 80, 100] };
  CC.sucessosPergaminho = function (tab, r) { const t = SUC[tab]; for (let i = 0; i < 5; i++) if (t[i] && r <= t[i]) return i + 1; return 1; };
  const pergaminho = tab => {
    const m = CC.rolarMagiaPergaminho(), x = CC.DADOS_MAGIA && CC.DADOS_MAGIA[m];
    let s = CC.sucessosPergaminho(tab, d(100));
    const niveis = x ? Object.keys(x.linhas).map(Number) : [], max = niveis.length ? Math.max(...niveis) : 3, min = (CC.MAGIAS[m] && CC.MAGIAS[m].min) || 1;
    s = Math.max(min, Math.min(s, Math.max(max, min)));
    return 'S:' + m + ':' + s;
  };
  // linhas: [até d%, moedas [nDados, mult], gemas [expressão, valor], pergaminhos, incomuns, raros, lendários]
  const TAB = {
    B: [[10, [3, 50], ['2d6', 50], '1d1', '', '', ''], [30, [6, 50], ['2d6', 100], '1d2', '', '', ''], [60, [9, 50], ['1d4', 500], '1d2', '1d1', '', ''], [80, [7, 100], ['1d6+1', 500], '1d3', '1d2', '', ''], [92, [2, 500], ['2d6', 500], '1d3', '1d2', '1d1', ''], [98, [3, 500], ['3d6', 500], '1d4', '1d3', '1d1', ''], [100, [6, 500], ['5d6', 500], '1d4', '1d3', '1d2', '']],
    C: [[10, [8, 100], ['2d6', 500], '1d2', '', '', ''], [30, [3, 500], ['2d6', 1000], '1d2', '1d1', '', ''], [60, [5, 500], ['1d4', 5000], '1d3', '1d2', '1d1', ''], [80, [8, 500], ['1d6+1', 5000], '1d3', '1d2', '1d2', ''], [92, [6, 1000], ['2d6', 5000], '1d4', '1d3', '1d2', ''], [98, [9, 1000], ['3d6', 5000], '1d4', '1d3', '1d3', '1d1'], [100, [3, 5000], ['5d6', 5000], '1d4', '1d4', '1d4', '1d1']],
    D: [[10, [4, 500], ['1d6+1', 5000], '1d3', '', '1d1', ''], [30, [7, 500], ['2d6', 5000], '1d3', '', '1d2', ''], [60, [6, 1000], ['2d6', 10000], '1d4', '', '1d3', ''], [80, [9, 1000], ['3d6', 10000], '1d4', '', '1d3', '1d1'], [92, [3, 5000], ['4d6', 10000], '1d4', '', '1d4', '1d1'], [98, [4, 5000], ['6d6', 10000], '1d4', '', '1d4', '1d2'], [100, [7, 5000], ['11d6', 10000], '1d4', '', '1d6', '1d2']]
  };
  const qtd = e => { if (!e) return 0; if (e === '1d1') return 1; const m = /^(\d+)d(\d+)(?:\+(\d+))?$/.exec(e); return rol(+m[1], +m[2]) + (+m[3] || 0); };
  CC.TABELAS_TESOURO = TAB;
  function montar(tab, d100, moedas, nGemas, valorGema, nPerg, nInc, nRar, nLen) {
    const t = { tabela: tab, d100, moedas, nGemas, valorGema, valorGemas: nGemas * valorGema, pergaminhos: [], pocoes: [], objetos: [] };
    for (let i = 0; i < nPerg; i++) t.pergaminhos.push(pergaminho(tab));
    for (const [rar, n] of [['incomum', nInc], ['raro', nRar], ['lendario', nLen]]) for (let i = 0; i < n; i++) { const x = CC.sortearEncantado(rar); (x.tipo === 'pocao' ? t.pocoes : t.objetos).push(x.id); }
    t.total = t.moedas + t.valorGemas; return t;
  }
  // A tabela A (linhas do Livro do Mestre) passa a sortear no catálogo completo.
  TAB.A = [[10, [4, 10], ['2d6', 10], '', '', '', ''], [30, [8, 10], ['1d4', 50], '1d1', '', '', ''], [60, [3, 50], ['1d6+1', 50], '1d2', '', '', ''],
    [80, [4, 50], ['2d6', 50], '1d2', '1d1', '', ''], [92, [6, 50], ['3d6', 50], '1d3', '1d2', '', ''], [98, [9, 50], ['2d6', 100], '1d4', '1d2', '', ''],
    [100, [8, 100], ['3d6', 100], '1d4', '1d2', '1d1', '']];
  CC.rolarTesouro = function (tabela) {
    const T = TAB[tabela]; if (!T) throw new Error('Tabela de tesouro ' + tabela + ' não existe.');
    const d100 = d(100), l = T.find(x => d100 <= x[0]);
    return montar(tabela, d100, rol(l[1][0], 6) * l[1][1], qtd(l[2][0]), l[2][1], qtd(l[3]), qtd(l[4]), qtd(l[5]), qtd(l[6]));
  };
  CC.rolarTesouroA = () => CC.rolarTesouro('A');
})(typeof window !== 'undefined' ? window : globalThis);
