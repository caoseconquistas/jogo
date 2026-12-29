/* Caos & Conquistas Tático — regras (Caos & Conquistas: Old School)
   Lógica pura, sem interface. Funciona no navegador (window.CC) e no Node. */
(function (root) {
  'use strict';
  const CC = root.CC = root.CC || {};

  /* ---------- dados e utilidades ---------- */
  let semente = null;
  CC.fixarSemente = function (s) { semente = s; };
  function rand() {
    if (semente === null) return Math.random();
    semente |= 0; semente = (semente + 0x6D2B79F5) | 0;
    let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const d = n => 1 + Math.floor(rand() * n);
  CC.d = d;
  const rolarN = (n, f) => { let s = 0; for (let i = 0; i < n; i++) s += d(f); return s; };

  // "2d6+3" / "1d4+1 Perfurante" -> {n, f, bonus, tipo}
  CC.lerDano = function (txt) {
    const m = String(txt).match(/(\d+)d(\d+)\s*(?:([+\-−])\s*(\d+))?\s*(.*)$/);
    if (!m) return { n: 0, f: 0, bonus: 0, tipo: '' };
    const b = m[3] ? (m[3] === '+' ? +m[4] : -m[4]) : 0;
    return { n: +m[1], f: +m[2], bonus: b, tipo: (m[5] || '').replace(/\.$/, '').trim() };
  };
  CC.rolarDano = function (dn, extraBonus) {
    let t = rolarN(dn.n, dn.f) + dn.bonus + (extraBonus || 0);
    return t;
  };

  const modTab = v => v <= 3 ? -3 : v <= 5 ? -2 : v <= 8 ? -1 : v <= 12 ? 0 : v <= 15 ? 1 : v <= 17 ? 2 : 3;
  CC.mod = modTab;

  /* ---------- equipamento (Livro do Jogador, cap. Equipamento) ---------- */
  CC.ARMAS = {
    desarmado: { nome: 'Ataque desarmado', dano: '1d3', tipo: 'Contusão', mao: 1, cat: 'corpo', preco: 0 },
    adaga: { nome: 'Adaga', dano: '1d4', tipo: 'Perfurante', mao: 1, cat: 'corpo', arr: 9, preco: 2 },
    espada_curta: { nome: 'Espada curta', dano: '1d6', tipo: 'Perfurante', mao: 1, cat: 'corpo', espada: true, preco: 10 },
    cimitarra: { nome: 'Cimitarra', dano: '1d6', tipo: 'Cortante', mao: 1, cat: 'corpo', espada: true, preco: 15 },
    machadinha: { nome: 'Machadinha', dano: '1d6', tipo: 'Cortante', mao: 1, cat: 'corpo', arr: 9, machado: true, preco: 5 },
    martelo_guerra: { nome: 'Martelo de guerra', dano: '1d6', tipo: 'Contusão', mao: 1, cat: 'corpo', martelo: true, preco: 12 },
    maca: { nome: 'Maça', dano: '1d6', tipo: 'Contusão', mao: 1, cat: 'corpo', preco: 8 },
    azagaia: { nome: 'Azagaia', dano: '1d6', tipo: 'Perfurante', mao: 1, cat: 'corpo', arr: 15, preco: 3 },
    espada_longa: { nome: 'Espada longa', dano: '1d8', tipo: 'Cortante', mao: 1, cat: 'corpo', espada: true, preco: 15 },
    mangual: { nome: 'Mangual', dano: '1d8', tipo: 'Contusão', mao: 1, cat: 'corpo', preco: 12 },
    espada_bastarda: { nome: 'Espada bastarda', dano: '1d8', dano2: '1d10', tipo: 'Cortante', mao: 1, cat: 'corpo', espada: true, preco: 30 },
    bordao: { nome: 'Bordão', dano: '1d6', tipo: 'Contusão', mao: 2, cat: 'corpo', preco: 0 },
    pique: { nome: 'Pique', dano: '1d8', tipo: 'Perfurante', mao: 2, cat: 'corpo', alc: 3, preco: 5 },
    machado_batalha: { nome: 'Machado de batalha', dano: '1d10', tipo: 'Cortante', mao: 2, cat: 'corpo', machado: true, preco: 20 },
    marreta: { nome: 'Marreta', dano: '1d10', tipo: 'Contusão', mao: 2, cat: 'corpo', martelo: true, preco: 15 },
    alabarda: { nome: 'Alabarda', dano: '1d10', tipo: 'Cortante', mao: 2, cat: 'corpo', alc: 3, machado: true, preco: 25 },
    montante: { nome: 'Montante', dano: '1d12', tipo: 'Cortante', mao: 2, cat: 'corpo', alc: 3, espada: true, preco: 50 },
    funda: { nome: 'Funda', dano: '1d4', tipo: 'Contusão', mao: 1, cat: 'disparo', alc: 30, funda: true, preco: 1 },
    arco_curto: { nome: 'Arco curto', dano: '1d6', tipo: 'Perfurante', mao: 2, cat: 'disparo', alc: 50, arco: true, preco: 25 },
    besta_leve: { nome: 'Besta leve', dano: '2d4', tipo: 'Perfurante', mao: 2, cat: 'disparo', alc: 50, recarga: true, preco: 35 },
    arco_longo: { nome: 'Arco longo', dano: '1d10', tipo: 'Perfurante', mao: 2, cat: 'disparo', alc: 100, arco: true, preco: 50 },
    besta_pesada: { nome: 'Besta pesada', dano: '3d4', tipo: 'Perfurante', mao: 2, cat: 'disparo', alc: 70, recarga: true, preco: 60 }
  };
  CC.ARMADURAS = {
    nenhuma: { nome: 'Sem armadura', ca: 10, leve: true, preco: 0 },
    gibao: { nome: 'Gibão acolchoado', ca: 11, leve: true, preco: 5 },
    couro: { nome: 'Couro batido', ca: 12, leve: true, preco: 20 },
    camisao: { nome: 'Camisão de malha', ca: 13, leve: true, preco: 75 },
    cota: { nome: 'Cota de malha', ca: 15, leve: false, preco: 150 },
    brigantina: { nome: 'Brigantina', ca: 16, leve: false, preco: 250 },
    meia: { nome: 'Meia-armadura', ca: 17, leve: false, preco: 400 }
  };
  CC.ESCUDOS = {
    nenhum: { nome: 'Sem escudo', ca: 0, preco: 0 },
    broquel: { nome: 'Broquel', ca: 1, preco: 5 },
    guerra: { nome: 'Escudo de guerra', ca: 2, preco: 15 },
    paves: { nome: 'Pavês', ca: 2, preco: 25 },
    espelho: { nome: 'Espelho', ca: 0, preco: 8, kg: 0.2, desc: 'Empunhado numa das mãos, deixa você lutar olhando o reflexo, sem precisar desviar o olhar. Protege do Olhar petrificante e do Olhar mortal. Não soma CA. Qualquer classe o usa.' }
  };

  /* ---------- classes ---------- */
  const todas = () => true;
  const umaMao = a => a.cat === 'corpo' && a.mao === 1;
  const arremesso = a => !!a.arr;
  CC.CLASSES = {
    guerreiro: { nome: 'Guerreiro', dado: 8, desl: 9, tam: 'Médio', armas: todas, arm: ['nenhuma', 'gibao', 'couro', 'camisao', 'cota', 'brigantina', 'meia'], esc: ['nenhum', 'broquel', 'guerra', 'paves'] },
    clerigo: { nome: 'Clérigo', dado: 6, desl: 9, tam: 'Médio', conj: 'divina', atrConj: 'sab', armas: a => ['desarmado', 'maca', 'martelo_guerra', 'bordao', 'mangual', 'marreta', 'funda'].includes(a.id), arm: ['nenhuma', 'gibao', 'couro', 'camisao', 'cota', 'brigantina', 'meia'], esc: ['nenhum', 'broquel', 'guerra', 'paves'] },
    mago: { nome: 'Mago', dado: 4, desl: 9, tam: 'Médio', conj: 'arcana', atrConj: 'int', armas: a => ['desarmado', 'adaga', 'bordao', 'funda'].includes(a.id), arm: ['nenhuma'], esc: ['nenhum'] },
    ladrao: { nome: 'Ladrão', dado: 4, desl: 9, tam: 'Médio', armas: a => umaMao(a) || arremesso(a) || a.cat === 'disparo', arm: ['nenhuma', 'gibao', 'couro'], esc: ['nenhum'] },
    anao: { nome: 'Anão', dado: 8, desl: 7.5, tam: 'Pequeno', armas: a => a.id !== 'arco_longo' && !a.alc || (a.cat === 'disparo' && a.id !== 'arco_longo' && !(a.alc === 3)), arm: ['nenhuma', 'gibao', 'couro', 'camisao', 'cota', 'brigantina', 'meia'], esc: ['nenhum', 'broquel', 'guerra', 'paves'] },
    elfo: { nome: 'Elfo', dado: 6, desl: 9, tam: 'Médio', conj: 'arcana', atrConj: 'int', armas: todas, arm: ['nenhuma', 'gibao', 'couro', 'camisao'], esc: ['nenhum', 'broquel', 'guerra', 'paves'] },
    halfling: { nome: 'Halfling', dado: 6, desl: 7.5, tam: 'Pequeno', armas: a => umaMao(a) || arremesso(a) || ['funda', 'arco_curto', 'besta_leve'].includes(a.id), arm: ['nenhuma', 'gibao', 'couro', 'camisao'], esc: ['nenhum', 'broquel'] },
    gnomo: { nome: 'Gnomo', dado: 4, desl: 7.5, tam: 'Pequeno', conj: 'arcana', atrConj: 'int', armas: a => ['desarmado', 'adaga', 'besta_leve', 'besta_pesada'].includes(a.id), arm: ['nenhuma', 'gibao', 'couro', 'camisao'], esc: ['nenhum'] },
    paladino: { nome: 'Paladino', dado: 8, desl: 9, tam: 'Médio', conj: 'divina', atrConj: 'car', armas: a => a.cat === 'corpo', arm: ['nenhuma', 'gibao', 'couro', 'camisao', 'cota', 'brigantina', 'meia'], esc: ['nenhum', 'broquel', 'guerra', 'paves'] },
    druida: { nome: 'Druida', dado: 6, desl: 9, tam: 'Médio', conj: 'divina', atrConj: 'sab', armas: a => ['desarmado', 'bordao', 'funda', 'azagaia'].includes(a.id), arm: ['nenhuma', 'gibao', 'couro'], esc: ['nenhum'] },
    meioelfo: { nome: 'Meio-Elfo', dado: 6, desl: 9, tam: 'Médio', conj: 'arcana', atrConj: 'int', armas: a => umaMao(a) || ['funda', 'arco_curto', 'besta_leve'].includes(a.id), arm: ['nenhuma', 'gibao', 'couro', 'camisao', 'cota', 'brigantina', 'meia'], esc: ['nenhum', 'broquel', 'guerra', 'paves'] },
    meioorc: { nome: 'Meio-Orc', dado: 8, desl: 9, tam: 'Médio', armas: todas, arm: ['nenhuma', 'gibao', 'couro', 'camisao'], esc: ['nenhum'] }
  };
  // O Anão não usa arco longo nem armas de alcance 3 m (pique, alabarda, montante).
  CC.CLASSES.anao.armas = a => a.id !== 'arco_longo' && a.alc !== 3;
  for (const k in CC.ARMAS) CC.ARMAS[k].id = k;

  /* ---------- pesos (kg), Livro do Jogador, Equipamento ---------- */
  (function () {
    const A = { desarmado: 0, adaga: .5, espada_curta: 1, cimitarra: 1.5, machadinha: 1, martelo_guerra: 2, maca: 2, azagaia: 1, espada_longa: 1.5, mangual: 2.5, espada_bastarda: 2, bordao: 2, pique: 3, machado_batalha: 3.5, marreta: 5, alabarda: 4, montante: 3, funda: .2, arco_curto: 1, besta_leve: 3, arco_longo: 1.5, besta_pesada: 5 };
    const R = { nenhuma: 0, gibao: 4, couro: 7, camisao: 11, cota: 16, brigantina: 12, meia: 18 };
    const E = { nenhum: 0, broquel: 1, guerra: 4, paves: 8 };
    for (const k in A) CC.ARMAS[k].kg = A[k];
    for (const k in R) CC.ARMADURAS[k].kg = R[k];
    for (const k in E) CC.ESCUDOS[k].kg = E[k];
  })();
  /* Qualidade superior e prata (Livro do Jogador, Equipamento). Cada item vira quatro: comum, superior (~q), de prata (~p) e os dois (~qp).
     Superior: +1 no ataque da arma, ou +1 na CA da armadura e do escudo; custa 5x. Prata: fere Amaldiçoados e custa 10x. Os dois: 15x (os multiplicadores se somam). */
  CC.MATERIAIS = [['', 'Comum', 1], ['~q', 'Qualidade superior', 5], ['~p', 'Prata', 10], ['~qp', 'Prata e qualidade superior', 15]];
  (function () {
    const SUF = { q: ' de qualidade superior', p: ' de prata', qp: ' de prata e qualidade superior' };
    [['ARMAS', 'atq'], ['ARMADURAS', 'ca'], ['ESCUDOS', 'ca']].forEach(([tab, campo]) => {
      for (const k of Object.keys(CC[tab])) {
        const b = CC[tab][k]; if (!(b.preco > 0)) continue;
        b.base = k;
        for (const s of ['q', 'p', 'qp']) {
          const v = Object.assign({}, b, { nome: b.nome + SUF[s], preco: b.preco * (s === 'q' ? 5 : s === 'p' ? 10 : 15), base: k, sup: s.indexOf('q') >= 0, prata: s.indexOf('p') >= 0 });
          if (v.sup) v[campo] = (b[campo] || 0) + 1;
          if (v.prata) v.kg = Math.round(b.kg * 75) / 100;   // a prata pesa 25% menos
          if (tab === 'ARMAS') v.id = b.id;
          CC[tab][k + '~' + s] = v;
        }
      }
    });
  })();
  CC.duasArmasOk = u => {
    const e = u.equip, a = CC.ARMAS[e.arma], b = e.arma2 && CC.ARMAS[e.arma2];
    return !!(a && b && e.arma !== 'desarmado' && a.cat === 'corpo' && a.mao === 1 && b.cat === 'corpo' && b.mao === 1 && e.esc === 'nenhum');
  };
  // Espada bastarda: 1d10 com as duas mãos, quando a outra mão está livre. Preso ou Agarrado, só se luta com uma mão.
  CC.duasMaos = u => {
    const e = u.equip, a = CC.ARMAS[e.arma], c = u.cond || {};
    return !!(a && a.dano2 && !e.arma2 && (!e.esc || e.esc === 'nenhum') && !c.preso && !c.agarrado);
  };
  CC.danoTexto = a => a.dano + (a.dano2 ? ' (' + a.dano2 + ' com as duas mãos)' : a.base === 'azagaia' && !a.magica ? ' (1d4 corpo a corpo)' : '');
  CC.armaPermitida = (classe, armaId) => CC.CLASSES[classe].armas(CC.ARMAS[armaId]);

  /* ---------- magias (Livro do Jogador, cap. Magia) ---------- */
  // alc em hexágonos (1 hex = 1,5 m). efeito(ctx) é implementado no motor de batalha.
  CC.MAGIAS = {
    dardo_arcano: { nome: 'Dardo Arcano', tipo: 'arcana', alc: 20, alvo: 'inimigo', desc: 'Um dardo por sucesso (máx. 5), 1d4+1 Energético cada, sempre acerta.' },
    faisca: { nome: 'Faísca', tipo: 'arcana', alc: 10, alvo: 'inimigo', res: ['ref', 'metade'], desc: '2d6/3d6/4d6 Elétrico; salta para outros alvos com 2+ sucessos.' },
    bola_de_fogo: { nome: 'Bola de Fogo', tipo: 'arcana', alc: 20, alvo: 'ponto', res: ['ref', 'metade'], desc: '2d6/4d6/6d6 Fogo em raio de 3/4,5/6 m. Quem falha fica Em Chamas.' },
    sono: { nome: 'Sono', tipo: 'arcana', alc: 10, alvo: 'ponto', res: ['von', 'anula'], desc: 'Raio de 4,5 m: criaturas com até 8/16/24 PV atuais dormem.' },
    lanca_de_gelo: { nome: 'Lança de Gelo', tipo: 'arcana', alc: 20, alvo: 'inimigo', res: ['ref', 'metade'], desc: '2d6/3d6/5d6 Frio; quem falha fica Lento.' },
    imposicao_maos: { nome: 'Imposição das Mãos', tipo: 'divina', alc: 1, alvo: 'aliado', desc: 'Cura 1d6+2 / 2d6+4 / 3d6+6 PV.' },
    oracao_cura: { nome: 'Oração de Cura', tipo: 'divina', alc: 6, alvo: 'aliado', desc: 'Cura 2 aliados 1d4, 4 aliados 1d6 ou 6 aliados 1d8.' },
    bencao_braco: { nome: 'Bênção do Braço', tipo: 'divina', alc: 6, alvo: 'aliado', desc: '+1 nos ataques (+2 com 3 sucessos) para 1/3/6 aliados, 10 rodadas.' },
    castigo: { nome: 'Castigo', tipo: 'divina', alc: 10, alvo: 'inimigo', res: ['von', 'metade'], desc: '2d6/4d6/6d6 Radiante. Só afeta mortos-vivos e malignos.' },
    bencao_fortaleza: { nome: 'Bênção da Fortaleza', tipo: 'divina', alc: 6, alvo: 'aliado', desc: '+1 de CA (+2 com 3 sucessos) para 1/3/6 aliados, 10 rodadas.' },
    neutralizar_veneno: { nome: 'Neutralizar Veneno', tipo: 'divina', alc: 1, alvo: 'aliado', desc: 'O alvo deixa de estar Envenenado.' },
    coluna_chamas: { nome: 'Coluna de Chamas', tipo: 'divina', alc: 10, alvo: 'ponto', res: ['ref', 'metade'], desc: '2d6/3d6/4d6, metade Fogo e metade Radiante, raio 1,5/1,5/3 m. Com 3 sucessos, quem falha fica Em Chamas.' },
    estrondo: { nome: 'Estrondo', tipo: 'divina', alc: 10, alvo: 'ponto', res: ['fort', 'metade'], desc: '1d6/2d6/4d6 Trovejante, raio 1,5/3/4,5 m. Quem falha fica Surdo.' },
    usar_pocao: { nome: 'Dar poção', tipo: 'habilidade', alc: 1, alvo: 'aliado', desc: 'O Gnomo dá a poção a si mesmo ou a um aliado adjacente. Exige uma ação.' },
    estancar: { nome: 'Estancar', tipo: 'habilidade', alc: 1, alvo: 'aliado', desc: 'Interrompe o Sangrando de si mesmo ou de um aliado adjacente. Uma ação, Medicina CD 12; sem maleta de medicamentos, com Desvantagem.' },
    cura_maos: { nome: 'Cura pelas Mãos', tipo: 'habilidade', alc: 1, alvo: 'aliado', desc: 'Toque: 1d6+2 PV (2d6+4 no nível 5, 3d6+6 no 9) e encerra Sangrando. Usos por dia.' },
    espelho_falso: { nome: 'Espelho Falso', tipo: 'arcana', alc: 0, alvo: 'aliado', desc: 'Pessoal. 2/3/4 cópias suas; cada ataque que acerta você desfaz uma cópia e anula o acerto.' },
    invisibilidade: { nome: 'Invisibilidade', tipo: 'arcana', alc: 1, alvo: 'aliado', desc: 'Toque. O alvo fica Oculto. Atacar, conjurar ou falar alto encerra a magia; com 3+ sucessos, atacar só o revela até o fim da vez.' },
    escudo_arcano: { nome: 'Escudo Arcano', tipo: 'arcana', alc: 0, alvo: 'aliado', reacao: 'antes', desc: 'Reação, ao ser atacado e antes da rolagem: +3 de CA contra o ataque (1 sucesso), +5 (2 sucessos) ou +5 contra todos os ataques até o início da sua próxima vez (3+).' },
    toque_gelido: { nome: 'Toque Gélido', tipo: 'arcana', alc: 1, alvo: 'inimigo', reacao: 'depois', res: ['fort', 'metade'], desc: 'Reação, quando uma criatura adjacente ataca você, depois do ataque resolvido: 1d8, 2d8 ou 4d8 de dano de Frio e Lento até a sua próxima vez. Fortitude: metade do dano e sem Lento.' },
    santuario: { nome: 'Santuário', tipo: 'divina', alc: 1, alvo: 'aliado', res: ['von', 'anula'], desc: 'Sustentada, toque. Quem tenta atacar o alvo faz Vontade e, falhando, perde a ação. Dura 10 rodadas (1 hora com 3+ sucessos) e acaba se o alvo atacar ou conjurar magia ofensiva.' },
    protecao: { nome: 'Proteção', tipo: 'divina', alc: 1, alvo: 'aliado', desc: 'Sustentada, toque, 10 rodadas. Contra mortos-vivos e criaturas malignas: +2 de CA (1 sucesso); também +10 nas resistências (2); e eles não conseguem possuí-lo nem enfeitiçá-lo (3+).' },
    cegar: { nome: 'Cegar', tipo: 'arcana', alc: 10, alvo: 'inimigo', res: ['fort', 'anula'], desc: 'O alvo fica Cego: por 3 rodadas (1 sucesso) ou até o fim da batalha (2+ sucessos). Fortitude anula.' },
    chuva_laminas: { nome: 'Chuva de Lâminas', tipo: 'arcana', alc: 10, alvo: 'ponto', res: ['ref', 'metade'], desc: '2d6/3d6/4d6 Cortante em raio de 3/4,5/6 m. Quem falha fica Sangrando.' },
    ordem: { nome: 'Ordem', tipo: 'divina', alc: 6, alvo: 'inimigo', res: ['von', 'anula'], desc: 'Você escolhe a palavra: Pare, Largue, Fuja, Venha ou Caia. 1/2/3 alvos a até 9 m que falham em Vontade a cumprem na próxima vez deles.' },
    arma_espiritual: { nome: 'Arma Espiritual', tipo: 'divina', alc: 0, alvo: 'aliado', desc: 'Sustentada, 10 rodadas. No fim de cada vez sua, uma arma de luz ataca um inimigo a até 15 m (bônus de ataque + Sabedoria): 1d4/1d6/1d8 Radiante, sem gastar ação.' },
    infligir_ferimentos: { nome: 'Infligir Ferimentos', tipo: 'divina', alc: 1, alvo: 'inimigo', res: ['fort', 'metade'], desc: '1d6/2d6/3d6 Necrótico; quem falha não recupera PV até a próxima vez do conjurador.' }
  };

  /* ---------- criação de personagens ---------- */
  function linhaClasse(classe, nivel) { return root.DADOS_TABELAS[classe][nivel - 1]; }
  CC.linhaClasse = linhaClasse;


  /* ---------- perícias (estatísticas ocultas por enquanto: nome, atributo e treinamento) ---------- */
  CC.PERICIAS = { 'Atletismo': 'for', 'Acrobacia': 'des', 'Furtividade': 'des', 'Ladinagem': 'des', 'Condução': 'des', 'Percepção': 'sab', 'Investigação': 'int', 'Erudição': 'int', 'Ocultismo': 'int', 'Religião': 'sab', 'Medicina': 'sab', 'Sobrevivência': 'sab', 'Manufatura': 'int', 'Persuasão': 'car', 'Atuação': 'car', 'Intimidação': 'car', 'Intuição': 'sab', 'Adestramento': 'sab' };
  // n: perícias escolhidas no 1º nível (+1 nos níveis 4 e 7); fixas: já treinadas; lista: as que a classe permite; pref: ordem usada para escolher sozinho.
  const PC = (n, lista, fixas) => ({ n, lista: lista.split(', '), fixas: fixas || [] });
  CC.PER_CLASSE = {
    guerreiro: PC(3, 'Adestramento, Atletismo, Condução, Intimidação, Intuição, Manufatura, Percepção, Sobrevivência'),
    clerigo: PC(3, 'Adestramento, Erudição, Intuição, Medicina, Ocultismo, Percepção, Persuasão, Religião, Sobrevivência'),
    mago: PC(3, 'Erudição, Investigação, Manufatura, Medicina, Ocultismo, Percepção, Persuasão, Religião'),
    ladrao: PC(6, 'Acrobacia, Atletismo, Atuação, Furtividade, Intimidação, Intuição, Investigação, Ladinagem, Manufatura, Percepção, Persuasão, Sobrevivência'),
    anao: PC(3, 'Atletismo, Erudição, Intimidação, Investigação, Manufatura, Percepção, Persuasão, Religião, Sobrevivência'),
    elfo: PC(4, 'Acrobacia, Adestramento, Atletismo, Atuação, Erudição, Furtividade, Intuição, Investigação, Ocultismo, Percepção, Persuasão, Sobrevivência'),
    halfling: PC(4, 'Acrobacia, Adestramento, Atletismo, Atuação, Intuição, Ladinagem, Manufatura, Percepção, Persuasão, Sobrevivência', ['Furtividade']),
    paladino: PC(3, 'Adestramento, Atletismo, Intimidação, Intuição, Percepção, Persuasão, Religião'),
    druida: PC(3, 'Acrobacia, Adestramento, Atletismo, Furtividade, Intuição, Ocultismo, Percepção, Sobrevivência'),
    meioelfo: PC(4, 'Adestramento, Atletismo, Atuação, Erudição, Furtividade, Intuição, Investigação, Ocultismo, Percepção, Persuasão, Sobrevivência'),
    meioorc: PC(3, 'Adestramento, Atletismo, Furtividade, Intimidação, Intuição, Percepção, Sobrevivência'),
    gnomo: PC(4, 'Acrobacia, Adestramento, Atuação, Erudição, Intuição, Investigação, Medicina, Ocultismo, Percepção, Persuasão', ['Manufatura'])
  };
  const PREF = {
    guerreiro: 'Atletismo, Percepção, Intimidação, Sobrevivência, Intuição, Adestramento, Manufatura, Condução',
    clerigo: 'Religião, Medicina, Percepção, Intuição, Persuasão, Erudição, Ocultismo, Sobrevivência, Adestramento',
    mago: 'Erudição, Ocultismo, Investigação, Percepção, Medicina, Persuasão, Manufatura, Religião',
    ladrao: 'Acrobacia, Furtividade, Ladinagem, Percepção, Investigação, Atletismo, Intuição, Persuasão, Atuação, Intimidação, Manufatura, Sobrevivência',
    anao: 'Atletismo, Percepção, Investigação, Manufatura, Intimidação, Sobrevivência, Erudição, Persuasão, Religião',
    elfo: 'Acrobacia, Furtividade, Percepção, Atletismo, Ocultismo, Investigação, Erudição, Intuição, Persuasão, Sobrevivência, Atuação, Adestramento',
    halfling: 'Acrobacia, Percepção, Ladinagem, Atletismo, Persuasão, Intuição, Manufatura, Sobrevivência, Atuação, Adestramento',
    paladino: 'Atletismo, Religião, Intimidação, Persuasão, Percepção, Intuição, Adestramento',
    druida: 'Sobrevivência, Percepção, Adestramento, Furtividade, Acrobacia, Ocultismo, Atletismo, Intuição',
    meioelfo: 'Percepção, Persuasão, Furtividade, Atuação, Investigação, Intuição, Erudição, Ocultismo, Sobrevivência, Atletismo, Adestramento',
    meioorc: 'Intimidação, Atletismo, Percepção, Furtividade, Sobrevivência, Intuição, Adestramento',
    gnomo: 'Investigação, Percepção, Erudição, Ocultismo, Acrobacia, Intuição, Medicina, Persuasão, Atuação, Adestramento'
  };
  const nPer = (classe, nivel) => CC.PER_CLASSE[classe].n + (nivel >= 4 ? 1 : 0) + (nivel >= 7 ? 1 : 0);
  // Escolha automática (personagens prontos): segue a ordem de preferência da classe.
  CC.perPadrao = function (classe, nivel) {
    const pc = CC.PER_CLASSE[classe];
    return { treinadas: pc.fixas.concat(PREF[classe].split(', ').filter(x => !pc.fixas.includes(x)).slice(0, nPer(classe, nivel))), espec: [] };
  };
  // Escolha sorteada (recrutas da Taverna).
  CC.perAleatoria = function (classe, nivel) {
    const pc = CC.PER_CLASSE[classe], l = pc.lista.filter(x => !pc.fixas.includes(x)).map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    return { treinadas: pc.fixas.concat(l.slice(0, nPer(classe, nivel))), espec: [] };
  };
  CC.treinada = (u, nome) => !!(u.per && u.per.treinadas.indexOf(nome) >= 0);
  // Bônus total a somar aos 3d6 de um teste. Sem treinamento, só conta modificador negativo. `tags` ativa os bônus condicionais ('pedra' do Anão, 'mecanismo' do Gnomo).
  CC.bonusPericia = function (u, nome, tags) {
    tags = tags || []; const c = u.classe, n = u.nivel, a = u.attr;
    let m = modTab(a[CC.PERICIAS[nome]]);
    if (c === 'meioorc' && nome === 'Intimidação') m = modTab(a.for);   // Presença Brutal
    let b = CC.treinada(u, nome) ? m : Math.min(0, m);
    if (c === 'ladrao' && u.per && (u.per.espec || []).indexOf(nome) >= 0) b += 2;   // Especialização
    const is = (...l) => l.indexOf(nome) >= 0;
    if (c === 'anao' && tags.indexOf('pedra') >= 0 && is('Percepção', 'Investigação', 'Manufatura')) b += 1;   // Conhecimento da Pedra
    if (c === 'elfo' && is('Percepção')) b += n >= 8 ? 2 : 1;   // Sentidos Élficos
    if (c === 'meioelfo' && is('Percepção')) b += 1;   // Sentidos Élficos
    if (c === 'meioelfo' && is('Persuasão', 'Atuação')) b += n >= 8 ? 2 : 1;   // Voz Persuasiva
    if (c === 'halfling' && is('Furtividade')) b += 1;   // Furtividade Natural
    if (c === 'druida' && is('Sobrevivência', 'Adestramento')) b += n >= 8 ? 2 : 1;   // Instinto Selvagem
    if (c === 'meioorc' && is('Intimidação')) b += n >= 8 ? 2 : 1;   // Presença Brutal
    if (c === 'gnomo' && tags.indexOf('mecanismo') >= 0 && is('Percepção', 'Investigação', 'Manufatura')) b += 1;   // Olho de Artífice
    return b;
  };
  CC.listaPericias = u => Object.keys(CC.PERICIAS).map(nome => ({ nome, attr: CC.PERICIAS[nome], treinada: CC.treinada(u, nome), bonus: CC.bonusPericia(u, nome) }));
  // Usos por dia de cada habilidade de classe, por nível.
  CC.usosMax = function (c, n) {
    const o = {}, t3 = n >= 9 ? 3 : n >= 5 ? 2 : 1;
    if (c === 'anao') o.duroDeMatar = 1;
    if (c === 'paladino') { o.curaMaos = t3; o.golpeDivino = t3; }
    if (c === 'meioorc') o.furia = n >= 10 ? 3 : n >= 6 ? 2 : 1;
    if (c === 'druida') o.metamorfose = n >= 9 ? 3 : n >= 6 ? 2 : n >= 3 ? 1 : 0;
    if (c === 'halfling') o.sorte = n >= 9 ? 3 : n >= 5 ? 2 : n >= 2 ? 1 : 0;
    if ((c === 'clerigo' || c === 'mago') && n >= 10) o.poder = 3;
    return o;
  };

  const XP_NIVEL = [0, 2000, 4000, 8000, 16000, 32000, 64000, 120000, 240000, 360000];
  CC.XP_NIVEL = XP_NIVEL;

  const ESC = ['anao', 'elfo', 'meioelfo', 'meioorc'];   // Visão no Escuro
  const ALC_ESC = { anao: 18, elfo: 18, meioelfo: 9, meioorc: 9 };   // alcance da Visão no Escuro, em metros
  CC.criarPersonagem = function (o) {
    const cl = CC.CLASSES[o.classe], lin = linhaClasse(o.classe, o.nivel);
    const attr = Object.assign({ for: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 }, o.attrs || {});
    const u = {
      id: o.id, nome: o.nome, lado: 'a', pj: true, principal: !!o.principal, classe: o.classe, nivel: o.nivel,
      attr, inv: (o.inv || []).slice(), ouro: o.ouro || 0, xp: o.xp || XP_NIVEL[o.nivel - 1], equip: Object.assign({ arma: 'desarmado', arma2: null, arm: 'nenhuma', esc: 'nenhum' }, o.equip || {}),
      magias: (o.magias || []).slice(), bloqueadas: new Set(), cond: {}, tamanho: cl.tam, vivo: true, inconsciente: false,
      usos: {}, cor: o.cor, tipoTxt: cl.nome,
      visaoEscuro: ESC.includes(o.classe) ? ALC_ESC[o.classe] : 0, luz: null,
      per: o.per ? { treinadas: o.per.treinadas.slice(), espec: (o.per.espec || []).slice() } : CC.perPadrao(o.classe, o.nivel)
    };
    let pv = 0;
    for (let i = 0; i < o.nivel; i++) pv += Math.max(1, d(cl.dado) + modTab(attr.con));
    u.pvMax = u.pv = o.pv || pv;
    CC.recalcular(u);
    return u;
  };

  // Limite de carga e faixa. cargaExtra são os 30 kg de cada Carregador: entram no limite e nas faixas seguintes.
  CC.aplicarCarga = function (u, forca) {
    const base = CC.cargaDe(forca), extra = u.cargaExtra || 0;
    u.carga = base + extra; u.faixaCarga = CC.faixaCarga(Math.max(0, u.peso - extra), base);
  };

  // Recalcula valores derivados (CA, ataque, resistências, deslocamento).
  CC.recalcular = function (u) {
    const cl = CC.CLASSES[u.classe], lin = linhaClasse(u.classe, u.nivel), a = u.attr, n = u.nivel, c = u.classe;
    const arm = CC.ARMADURAS[u.equip.arm], esc = CC.ESCUDOS[u.equip.esc];
    let ca = arm.ca + esc.ca + (arm.leve ? modTab(a.des) : 0);
    if (c === 'guerreiro') ca += (n >= 3 ? 1 : 0) + (n >= 8 ? 1 : 0);
    if (c === 'anao') ca += (n >= 5 ? 1 : 0) + (n >= 10 ? 1 : 0);
    if (c === 'paladino') ca += (n >= 3 ? 1 : 0) + (n >= 8 ? 1 : 0);
    if (c === 'meioorc') ca += (n >= 3 ? 1 : 0) + (n >= 8 ? 1 : 0);
    u.caBase = ca;
    u.atqBase = lin.atq;
    u.res = { fort: lin.for + 5 * modTab(a.con), ref: lin.ref + 5 * modTab(a.des), von: lin.von + 5 * modTab(a.sab) };
    u.peso = CC.pesoCarregado(u); CC.aplicarCarga(u, a.for);
    u.deslM = CC.deslCarga(cl.desl, u.faixaCarga);   // Efeito da carga
    u.dados = lin.dados !== undefined ? Math.max(1, lin.dados + modTab(a[cl.atrConj || 'int'])) : 0;
    u.nMagias = lin.magias || 0;
    u.usos = u.usos || {};
    u.usosMax = CC.usosMax(c, n);
    for (const k in u.usosMax) if (u.usos[k] === undefined) u.usos[k] = u.usosMax[k];
    return u;
  };

  // Armas equipadas utilizáveis no ataque (ordem: principal, secundária, arremesso).
  CC.opcoesAtaque = function (u) {
    const out = [];
    const prim = CC.ARMAS[u.equip.arma];
    if (prim) out.push({ arma: prim, modo: prim.cat === 'disparo' ? 'disparo' : 'corpo' });
    if (prim && prim.arr) out.push({ arma: prim, modo: 'arremesso' });
    return out;
  };

  // Bônus de ataque do personagem com uma arma num modo.
  CC.bonusAtaque = function (u, arma, modo) {
    let b = u.atqBase, c = u.classe, n = u.nivel;
    const a = u.attr;
    const forMod = modTab(a.for), desMod = modTab(a.des);
    if (modo === 'corpo') b += forMod;
    else b += desMod;
    if (c === 'elfo') {
      if (arma.espada || arma.arco) b += 1 + (n >= 6 ? 1 : 0);
      if (arma.espada && modo === 'corpo') b += Math.max(0, desMod - forMod);
    }
    if (c === 'halfling' && (modo === 'arremesso' || arma.funda)) b += n >= 6 ? 3 : n >= 3 ? 2 : 1;   // Arremesso Certeiro (decisão do Rafael, difere do livro): +1 no 1º nível, +2 no 3º, +3 no 6º
    if (u.cond.bencaoBraco) b += u.cond.bencaoBraco.valor;
    if (arma.sup) b += 1;   // arma de qualidade superior: +1 no ataque
    return b;
  };

  // Bônus fixo de dano com uma arma.
  CC.bonusDano = function (u, arma, modo) {
    let b = 0, c = u.classe, n = u.nivel;
    if (modo === 'corpo') b += modTab(u.attr.for);
    if (modo === 'corpo') {
      if (c === 'guerreiro') b += (n >= 2 ? 1 : 0) + (n >= 6 ? 1 : 0) + (n >= 9 ? 1 : 0);
      if (c === 'meioorc') b += (n >= 2 ? 1 : 0) + (n >= 5 ? 1 : 0) + (n >= 9 ? 1 : 0);
    }
    if (c === 'anao' && (arma.machado || arma.martelo)) b += (n >= 2 ? 1 : 0) + (n >= 6 ? 1 : 0) + (n >= 8 ? 1 : 0);   // Mão de Anão: vale também para a machadinha arremessada
    return b;
  };

  // Dados de Ataque Furtivo do Ladrão (nível -> nº de d6).
  CC.furtivoDados = n => n >= 10 ? 5 : n >= 8 ? 4 : n >= 5 ? 3 : n >= 3 ? 2 : 1;

  /* Habilidades de classe que o personagem tem no nível dele, com os valores daquele nível: [[nome, texto]].
     Os números seguem as mesmas regras de recalcular, bonusPericia, bonusAtaque, bonusDano e usosMax. */
  CC.habilidadesDe = function (c, n) {
    const l = [], add = (nome, txt) => l.push([nome, txt]), us = CC.usosMax(c, n), vez = k => k === 1 ? 'Uma vez por dia' : ['', '', 'Duas', 'Três'][k] + ' vezes por dia';
    const conta = (...ns) => ns.filter(x => n >= x).length, dado = CC.CLASSES[c].conj === 'divina' ? 'divinas' : 'arcanas';
    const escuro = m => add('Visão no Escuro', 'Enxerga na escuridão total até ' + m + ' m.');
    const ate3 = n >= 9 ? 3 : n >= 5 ? 2 : 1, cura = ['', '1d6+2', '2d6+4', '3d6+6'][ate3];
    if (c === 'guerreiro') {
      if (n >= 2) add('Golpe Firme', '+' + conta(2, 6, 9) + ' no dano dos ataques corpo a corpo.');
      if (n >= 3) add('Defesa Treinada', '+' + conta(3, 8) + ' na CA.');
      if (n >= 5) add('Ataque em Cadeia', 'Ao reduzir uma criatura a 0 PV em corpo a corpo, ataca de imediato outra ao alcance. Uma vez por rodada.');
      if (n >= 10) add('Veterano', 'Acerto crítico com 18, 19 ou 20 no d20.');
      if (n < 2) add('Armas e Armaduras', 'Usa qualquer arma, qualquer armadura e qualquer escudo. A primeira habilidade especial, Golpe Firme, chega no 2º nível.');
    }
    if (c === 'clerigo') {
      add('Magia Divina', 'Conjura magias divinas, com o símbolo sagrado na mochila.');
      add('Prece Diária', 'Depois de cada descanso longo, troca na estalagem uma magia que conhece por outra magia divina.');
      if (n >= 10) add('Poder Divino', vez(us.poder) + ', declara antes de conjurar que 4, 5 e 6 contam como sucesso.');
    }
    if (c === 'mago') {
      add('Magia Arcana', 'Conjura magias arcanas, sem armadura e com uma mão livre.');
      if (n >= 2) add('Pergaminhos', 'Lê pergaminhos de magias arcanas.');
      if (n >= 6) add('Escrita de Pergaminhos', 'Escreve pergaminhos das magias que conhece, nas Poções da Enell.');
      if (n >= 10) add('Poder Arcano', vez(us.poder) + ', declara antes de conjurar que 4, 5 e 6 contam como sucesso.');
    }
    if (c === 'ladrao') {
      add('Ataque Furtivo', '+' + CC.furtivoDados(n) + 'd6 de dano quando acerta um ataque com Vantagem. Uma vez por rodada.');
      if (n >= 5) add('Especialização', '+2 nos testes de ' + (n >= 9 ? 'duas perícias escolhidas.' : 'uma perícia escolhida.'));
      if (n >= 6) add('Evasão', 'Passando num teste de Reflexos que reduziria o dano à metade, não sofre dano. Falhando, sofre metade.');
    }
    if (c === 'anao') {
      escuro(18); add('Conhecimento da Pedra', '+1 em Percepção, Investigação e Manufatura ao lidar com pedra, e fabrica armas, armaduras e escudos na ferraria pela metade do preço.');
      add('Duro de Matar', 'Uma vez por dia, ao passar no teste de Fortitude feito a 0 PV, recupera 1 PV e continua de pé.');
      if (n >= 2) add('Mão de Anão', '+' + conta(2, 6, 8) + ' no dano com machados e martelos.');
      if (n >= 5) add('Defesa Anã', '+' + conta(5, 10) + ' na CA.');
    }
    if (c === 'elfo') {
      escuro(18); add('Magia Arcana', 'Conjura magias arcanas, mesmo com armadura e escudo, se tiver uma mão livre.');
      add('Sentidos Élficos', '+' + (n >= 8 ? 2 : 1) + ' em Percepção.');
      add('Treino Élfico', '+' + conta(1, 6) + ' no ataque com espadas e arcos. Com espadas, usa Destreza no ataque se ela for maior que a Força.');
    }
    if (c === 'halfling') {
      add('Furtividade Natural', '+1 em Furtividade.');
      add('Arremesso Certeiro', '+' + conta(1, 3, 6) + ' no ataque com armas de arremesso e com a funda.');
      add('Difícil de Acertar', '+2 na CA contra criaturas Grandes ou maiores.');
      if (n >= 2) add('Sorte do Halfling', vez(us.sorte) + ', ao falhar num teste de resistência, rola de novo.');
    }
    if (c === 'gnomo') {
      add('Magia Arcana', 'Conjura magias arcanas de uma lista própria, de ilusões, luz e sombra.');
      add('Difícil de Acertar', '+2 na CA contra criaturas Grandes ou maiores.');
      add('Olho de Artífice', '+1 em Percepção, Investigação e Manufatura ao lidar com mecanismos.');
      add('Experimentos', 'Fabrica nas Poções da Enell, pela metade do preço, poções Comuns' + (n >= 6 ? ', Incomuns e Raras' : n >= 3 ? ' e Incomuns' : '') + '. Também pode dar poções a um aliado.');
    }
    if (c === 'paladino') {
      add('Cura pelas Mãos', vez(us.curaMaos) + ', com um toque, cura ' + cura + ' PV e encerra Sangrando.');
      add('Golpe Divino', vez(us.golpeDivino) + ', um acerto corpo a corpo contra criatura maligna causa mais ' + (ate3 + 1) + 'd8 de dano. É automático.');
      if (n >= 2) add('Magia Divina', 'Conjura magias divinas de uma lista própria.');
      if (n >= 3) add('Armadura Sagrada', '+' + conta(3, 8) + ' na CA.');
      if (n >= 6) add('Coragem', '+10 no valor de resistência contra ficar Assustado ou Apavorado.');
    }
    if (c === 'druida') {
      add('Magia Divina', 'Conjura magias divinas de uma lista própria, da natureza.');
      add('Instinto Selvagem', '+' + (n >= 8 ? 2 : 1) + ' em Sobrevivência e Adestramento.');
      if (n >= 2) add('Passo Silvestre', 'Ignora o custo de terreno difícil.');
      if (n >= 3) add('Metamorfose', vez(us.metamorfose) + ', assume a forma de um animal ' + (n >= 6 ? 'Minúsculo, Pequeno, Médio ou Grande.' : 'Pequeno ou Médio.'));
    }
    if (c === 'meioelfo') {
      escuro(9); add('Magia Arcana', 'Conjura magias arcanas, mesmo com armadura, se tiver uma mão livre.');
      add('Sentidos Élficos', '+1 em Percepção.'); add('Voz Persuasiva', '+' + (n >= 8 ? 2 : 1) + ' em Persuasão e Atuação.');
      if (n >= 3) add('Pergaminhos', 'Lê pergaminhos de magias arcanas.');
    }
    if (c === 'meioorc') {
      escuro(9); add('Fúria', vez(us.furia) + ', sem gastar ação: +1d' + (n >= 10 ? 8 : n >= 6 ? 6 : 4) + ' de dano corpo a corpo, CA −2 e imunidade a medo por 6 rodadas.');
      add('Presença Brutal', 'Usa Força em Intimidação, com +' + (n >= 8 ? 2 : 1) + '.');
      if (n >= 2) add('Golpe Brutal', '+' + conta(2, 5, 9) + ' no dano dos ataques corpo a corpo.');
      if (n >= 3) add('Pele Dura', '+' + conta(3, 8) + ' na CA.');
    }
    return l;
  };

  /* ---------- testes ---------- */
  CC.d100 = () => d(10) - 1 + 10 * (d(10) - 1);       // 0 a 99
  CC.testeRes = function (valor) {
    const v = Math.min(94, valor), r = CC.d100();
    return { ok: r <= v && r < 95, r, v };
  };
  CC.conjuracao = function (dados, lim) {
    const rolls = []; let s = 0; lim = lim || 5;
    for (let i = 0; i < dados; i++) { const x = d(6); rolls.push(x); if (x >= lim) s++; }
    return { sucessos: s, rolls };
  };
  CC.rolarTxt = rolarN;
})(typeof window !== 'undefined' ? window : globalThis);

(function (root) {
  const CC = root.CC;
  /* ---------- inventário e equipamento (ficha) ---------- */
  CC.itemInfo = function (id) {
    const t = id[0], k = id.slice(2);
    if (t === 'A') return { id, tipo: 'arma', k, d: CC.ARMAS[k] };
    if (t === 'R') return { id, tipo: 'armadura', k, d: CC.ARMADURAS[k] };
    if (t === 'P') return { id, tipo: 'pocao', k, d: CC.POCOES[k] };
    if (t === 'O') return { id, tipo: 'objeto', k, d: CC.OBJETOS[k] };
    if (t === 'W') return { id, tipo: 'escrita', k, d: { nome: 'Escrever: ' + CC.MAGIAS[k].nome, preco: 100, desc: CC.MAGIAS[k].desc } };
    if (t === 'S') { const p = k.split(':'), m = p[0], n = Math.max(+p[1], CC.MAGIAS[m].min || 1);   // nenhum pergaminho vale menos que o mínimo da magia
      return { id, tipo: 'pergaminho', k: m, n: +n, d: { nome: 'Pergaminho: ' + CC.MAGIAS[m].nome + ' (' + n + ' suc.)', kg: CC.KG_PERGAMINHO, preco: CC.precoPergaminho(+n), desc: CC.MAGIAS[m].desc } }; }
    return { id, tipo: 'escudo', k, d: CC.ESCUDOS[k] };
  };
  // Pode a classe usar o item? Retorna null ou o motivo.
  CC.podeUsar = function (classe, id) {
    const it = CC.itemInfo(id), cl = CC.CLASSES[classe];
    if (it.tipo === 'pocao' || it.tipo === 'objeto') return null;
    if (it.tipo === 'escrita') return classe === 'mago' ? null : 'Só o Mago escreve pergaminhos.';
    if (it.tipo === 'pergaminho') return CC.lePergaminho(classe, 99) ? null : 'Só o Mago e o Meio-Elfo leem pergaminhos.';
    if (it.tipo === 'arma') return cl.armas(it.d) ? null : 'A classe ' + cl.nome + ' não sabe usar esta arma.';
    if (it.tipo === 'armadura') return cl.arm.includes(it.d.base || it.k) ? null : 'A classe ' + cl.nome + ' não usa esta armadura.';
    if (it.k === 'espelho') return null;   // qualquer classe empunha o espelho
    return cl.esc.includes(it.d.base || it.k) ? null : 'A classe ' + cl.nome + ' não usa escudo' + (cl.esc.length > 1 ? ' deste tipo.' : '.');
  };
  // Equipa um item do inventário de e (entrada do elenco). lado: 'D' ou 'E' para armas de uma mão. Retorna mensagem de erro ou null.
  CC.equipar = function (e, id, lado) {
    const i = e.inv.indexOf(id); if (i < 0) return 'Item não está na mochila.';
    const er = CC.podeUsar(e.classe, id); if (er) return er;
    const it = CC.itemInfo(id), q = e.equip, guarda = x => { if (x) e.inv.push(x); };
    e.inv.splice(i, 1);
    if (it.tipo === 'armadura') { if (q.arm !== 'nenhuma') guarda('R:' + q.arm); q.arm = it.k; return null; }
    const arma = k => k && k !== 'desarmado' ? 'A:' + k : null;
    if (it.tipo === 'escudo') {
      if (q.esc !== 'nenhum') guarda('E:' + q.esc);
      if (q.arma !== 'desarmado' && CC.ARMAS[q.arma].mao === 2) { guarda(arma(q.arma)); q.arma = 'desarmado'; }
      if (q.arma2) { guarda(arma(q.arma2)); q.arma2 = null; }
      q.esc = it.k; return null;
    }
    const a = it.d;
    if (a.mao === 2) { guarda(arma(q.arma)); guarda(arma(q.arma2)); if (q.esc !== 'nenhum') guarda('E:' + q.esc); q.arma = it.k; q.arma2 = null; q.esc = 'nenhum'; return null; }
    if (lado === 'E') {
      if (a.cat !== 'corpo') { e.inv.push(id); return 'Só armas corpo a corpo de uma mão podem ir na mão esquerda.'; }
      if (q.arma !== 'desarmado' && CC.ARMAS[q.arma].mao === 2) { guarda(arma(q.arma)); q.arma = 'desarmado'; }
      if (q.esc !== 'nenhum') { guarda('E:' + q.esc); q.esc = 'nenhum'; }
      guarda(arma(q.arma2)); q.arma2 = it.k; return null;
    }
    guarda(arma(q.arma)); q.arma = it.k; return null;
  };
  // Remove o item de um espaço ('arm', 'D', 'E') e o devolve à mochila.
  CC.desequipar = function (e, espaco) {
    const q = e.equip;
    if (espaco === 'arm' && q.arm !== 'nenhuma') { e.inv.push('R:' + q.arm); q.arm = 'nenhuma'; }
    else if (espaco === 'D') { if (q.arma !== 'desarmado') { e.inv.push('A:' + q.arma); q.arma = 'desarmado'; } else if (q.esc === 'nenhum') return; }
    else if (espaco === 'E') { if (q.arma2) { e.inv.push('A:' + q.arma2); q.arma2 = null; } else if (q.esc !== 'nenhum') { e.inv.push('E:' + q.esc); q.esc = 'nenhum'; } }
  };
  /* poções (Livro do Jogador, Equipamento; Livro do Mestre, Objetos Encantados). nivel = nível mínimo do Gnomo para fabricar. */
  CC.POCOES = {
    cura: { nome: 'Poção de cura', preco: 50, rar: 'comum', nivel: 1, desc: 'Recupera 2d4+2 PV. Beber exige uma ação.', cura: '2d4+2' },
    antidoto: { nome: 'Antídoto', preco: 30, rar: 'comum', nivel: 1, desc: 'Encerra a condição Envenenado.', tira: ['envenenado'] },
    olhos_coruja: { nome: 'Olhos da Coruja', preco: 150, rar: 'incomum', nivel: 3, desc: 'Por 1 hora, enxerga na escuridão completa até 36 m e tem Vantagem em testes de Percepção.', visaoEscuro: true },
    pele_dura: { nome: 'Essência da Pele Dura', preco: 200, rar: 'incomum', nivel: 3, desc: 'Por 10 minutos, a CA sobe 2.', ca: 2 },
    balsamo: { nome: 'Bálsamo do Samaritano', preco: 250, rar: 'incomum', nivel: 3, desc: 'Recupera 4d4+4 PV e encerra Sangrando.', cura: '4d4+4' },
    antidoto_mil: { nome: 'Antídoto dos Mil Males', preco: 300, rar: 'incomum', nivel: 3, desc: 'Encerra Envenenado ou Doente. Por 1 dia, soma 20 à Fortitude contra venenos e doenças.', tira: ['envenenado', 'doente'] },
    elixir_maior: { nome: 'Elixir de Cura Maior', preco: 600, rar: 'raro', nivel: 6, desc: 'Recupera 8d4+8 PV e encerra Sangrando.', cura: '8d4+8' },
    fenix: { nome: 'Fênix Líquida', preco: 4000, rar: 'lendario', nivel: 9, desc: 'Recupera todos os PV e encerra Sangrando, Envenenado, Doente, Fatigado ou Exausto.', cura: 'tudo', tira: ['envenenado', 'doente'] }
  };

  /* Objetos de uso comum e objetos especializados (Livro do Jogador, Equipamento). kg e mo da tabela do livro. */
  const O = (nome, kg, preco, cat, nota) => ({ nome, kg, preco, cat, desc: nota });
  CC.OBJETOS = {
    kit_escalada: O('Kit de escalada', 8, 10, 'comum', 'Você soma +1 em Atletismo para subir em rochas no combate e +1 em Sobrevivência nas viagens por trilhas de montanha.'),
    kit_sobrevivencia: O('Kit de sobrevivência', 20, 20, 'comum', 'O grupo precisa de um para fazer o descanso longo nos ermos e para acender luz no combate. Basta que um aventureiro o carregue.'),
    tochas: O('Tochas (cinco)', 1, 1, 'comum', 'Cada uma queima 1 hora e ilumina 9 m.'),
    lampiao: O('Lampião de furta-fogo', 1, 8, 'comum', 'Queima 6 horas por frasco de óleo e ilumina 9 m. Pode ser fechado.'),
    oleo: O('Frasco de óleo', .5, 1, 'comum', 'Alimenta o lampião. Arremessado e aceso, causa 1d6 de dano de Fogo e deixa o alvo Em Chamas.'),
    velas: O('Velas de sebo (dez)', .5, 1, 'comum', 'Cada uma queima 1 hora e ilumina 3 m.'),
    racoes: O('Rações de viagem (uma semana)', 3, 5, 'comum', 'Alimentam uma pessoa por sete dias.'),
    pe_cabra: O('Pé de cabra', 3, 2, 'comum', '+2 em Atletismo para forçar portas e tampas.'),
    papel_tinta: O('Papel, pena e tinta', .5, 8, 'comum', 'Necessários para escrever pergaminhos. Cada conjunto permite 10 tentativas.'),
    manto_la: O('Manto pesado de lã', 2, 5, 'comum', '+10 na Fortitude contra frio.'),
    gazuas: O('Gazuas', .3, 20, 'espec', 'Necessárias para Abrir fechadura (Ladinagem).'),
    maleta: O('Maleta de medicamentos', 2, 25, 'espec', 'Necessária para Medicina. Dá para dez usos.'),
    ferramentas: O('Ferramentas de ofício', 5, 15, 'espec', 'Necessárias para os usos só treinado de Manufatura.'),
    disfarces: O('Estojo de disfarces', 1, 25, 'espec', 'Necessário para Disfarçar (Atuação). Dá para dez usos.'),
    instrumento: O('Instrumento musical', 1.5, 20, 'espec', 'Necessário para tocar e para o Trabalho com música.'),
    livros: O('Coleção de livros', 8, 60, 'espec', '+2 em Erudição sobre o assunto dos livros, escolhido pelo dono.'),
    astrolabio: O('Astrolábio', 1, 80, 'espec', 'Necessário para orientar-se em alto-mar e ler os céus.'),
    mapa: O('Mapa de Allfrendfell', .2, 20, 'espec', 'Quem o carrega soma +1 em Sobrevivência nas viagens até dois dias de Allfrendfell.'),
    simbolo: O('Símbolo sagrado', .5, 10, 'espec', 'Um Clérigo precisa empunhá-lo para conjurar.'),
    ingredientes: O('Ingredientes comuns', 1, 5, 'espec', 'Velas, incenso, sal e ervas para uma magia de ingredientes. As magias que pedem mais listam o que precisam no capítulo Magia.'),
    agua_benta: O('Água benta', .5, 25, 'espec', 'Arremessada, causa 2d4 de dano Radiante em mortos-vivos e criaturas malignas.'),
    fogo_grego: O('Fogo grego', .5, 40, 'espec', 'Arremessado, causa 2d6 de dano de Fogo e deixa o alvo Em Chamas.'),
    jarro: O('Jarro de barro (5 L)', 6, 1, 'espec', 'Cheio de água e arremessado, deixa o alvo Encharcado. O jarro se quebra e a água se perde.'),
    veneno: O('Veneno de víbora', .2, 30, 'espec', 'Você gasta uma ação para aplicar numa arma empunhada. No próximo acerto, o alvo que falhar em Fortitude fica Envenenado e sofre 2d6 de dano de Veneno. Dá para três usos.'),
    ervas_sopor: O('Ervas soporíferas', .2, 20, 'espec', 'Você gasta uma ação para aplicar num inimigo adjacente que esteja Agarrado ou Preso. Se ele falhar em Fortitude, fica Inconsciente até o fim do combate.')
  };
  // Onde cada objeto se vende: o Mercado vende o resto; água benta e símbolo sagrado são do Templo; fogo grego, veneno e ervas, do Empório do Alquimista.
  CC.LOJA_DO_OBJETO = { agua_benta: 'templo', simbolo: 'templo', fogo_grego: 'emporio', veneno: 'emporio', ervas_sopor: 'emporio' };
  CC.lojaDoObjeto = k => CC.LOJA_DO_OBJETO[k] || 'mercado';
  // Objetos de vários usos: cada unidade comprada rende N usos (tabela do livro); o item some no último.
  // tochas: cinco tochas de 1 hora; velas: dez; maleta e disfarces: dez usos; oleo: um frasco alimenta o lampião por 6 horas.
  CC.CARGAS = { papel_tinta: 10, veneno: 3, tochas: 5, velas: 10, maleta: 10, disfarces: 10, oleo: 6 };
  CC.cargaRestante = function (e, k) { const n = (e.inv || []).filter(i => i === 'O:' + k).length; if (!n) return 0; const c = e.cargas && e.cargas[k] !== undefined ? e.cargas[k] : CC.CARGAS[k]; return c + (n - 1) * CC.CARGAS[k]; };
  CC.gastarCarga = function (e, k) {
    const id = 'O:' + k, i = e.inv.indexOf(id); if (i < 0 || !CC.CARGAS[k]) return false;
    e.cargas = e.cargas || {}; if (e.cargas[k] === undefined) e.cargas[k] = CC.CARGAS[k];
    e.cargas[k]--; if (e.cargas[k] <= 0) { e.inv.splice(i, 1); delete e.cargas[k]; }
    return true;
  };
  CC.USO_OBJETO = { tochas: 'luz em batalhas no escuro', lampiao: 'luz em batalhas no escuro (exige óleo)', velas: 'luz curta em batalhas no escuro', kit_sobrevivencia: 'descanso longo nos ermos e acender luz em combate', kit_escalada: '+1 para subir em rochas e em Sobrevivência nas montanhas', papel_tinta: 'escrever pergaminhos', mapa: '+1 em Sobrevivência perto de Allfrendfell', veneno: 'envenenar uma arma', ervas_sopor: 'derrubar um inimigo Agarrado ou Preso', oleo: 'combustível do lampião',
    maleta: 'Estancar sem Desvantagem; Trabalho de Medicina', ferramentas: 'Trabalho de Manufatura', instrumento: 'Trabalho de Atuação', livros: '+2 no Trabalho de Erudição', simbolo: 'o Clérigo precisa dele para conjurar',
    agua_benta: 'arremessar em combate', fogo_grego: 'arremessar em combate', jarro: 'arremessar em combate' };
  CC.temObjeto = (e, k) => !!(e && e.inv && e.inv.indexOf('O:' + k) >= 0);
  // Ferramentas que uma perícia exige para o Trabalho (Livro do Jogador, Perícias)
  CC.FERRAMENTA_TRABALHO = { Medicina: 'maleta', Manufatura: 'ferramentas', Atuação: 'instrumento' };
  for (const k in CC.POCOES) CC.POCOES[k].kg = k === 'antidoto' ? 0.2 : 0.5;   // 0,5 kg: Livro do Jogador e catálogo do Livro do Mestre
  CC.KG_PERGAMINHO = 0.1;   // o livro não informa o peso do pergaminho: valor adotado
  CC.KG_MOCHILA = 1;        // a mochila que todo personagem leva (Mochila, 1 kg)
  CC.KG_MOEDA = 0.0035;     // cem moedas pesam 0,35 kg
  CC.kgItem = id => { const d = CC.itemInfo(id).d; return (d && d.kg) || 0; };
  // Peso que o personagem leva: equipamento vestido e empunhado, mochila, itens guardados e moedas.
  CC.pesoCarregado = function (e) {
    const q = e.equip || {}; let p = CC.KG_MOCHILA;
    if (q.arma && CC.ARMAS[q.arma]) p += CC.ARMAS[q.arma].kg || 0;
    if (q.arma2 && CC.ARMAS[q.arma2]) p += CC.ARMAS[q.arma2].kg || 0;
    if (q.arm && CC.ARMADURAS[q.arm]) p += CC.ARMADURAS[q.arm].kg || 0;
    if (q.esc && CC.ESCUDOS[q.esc]) p += CC.ESCUDOS[q.esc].kg || 0;
    (e.inv || []).forEach(id => { p += CC.kgItem(id); });
    p += (e.ouro || 0) * CC.KG_MOEDA;
    return Math.round(p * 100) / 100;
  };
  CC.cargaDe = forca => 2 * forca;   // carrega sem esforço o dobro da Força, em kg
  // 0 até a carga, 1 até o dobro, 2 até o triplo, 3 além disso (não anda)
  CC.faixaCarga = (peso, carga) => peso <= carga ? 0 : peso <= 2 * carga ? 1 : peso <= 3 * carga ? 2 : 3;
  CC.deslCarga = function (base, faixa) {   // base 9 m (Médio) ou 7,5 m (Pequeno)
    const t = base <= 7.5 ? [7.5, 6, 3, 0] : [9, 7.5, 4.5, 0];
    return t[faixa];
  };
  // Áreas que mudam com o número de sucessos: raio (hexágonos) e cor de cada nível de sucesso
  CC.AREAS = {
    bola_de_fogo: { raios: [2, 3, 4], cores: ['#ff7a2a', '#ffd23a', '#ff3a6a'] },
    estrondo: { raios: [1, 2, 3], cores: ['#e0e0ff', '#6ab8ff', '#b07cff'] },
    chuva_laminas: { raios: [2, 3, 4], cores: ['#c8d0e0', '#4fe0b8', '#ffe27a'] },
    coluna_chamas: { raios: [1, 1, 2], cores: ['#ffb040', '#ffb040', '#ff5aa0'] }
  };
  // Faixas coloridas de uma área até o nível de sucesso s: [{r, cor, n}], só onde o raio cresce
  CC.faixasArea = function (magia, s) {
    const a = CC.AREAS[magia]; if (!a) return null; const out = [];
    for (let i = 0; i < Math.min(3, s); i++) if (i === 0 || a.raios[i] > a.raios[i - 1]) out.push({ r: a.raios[i], cor: a.cores[i], n: i + 1 });
    return out;
  };
  CC.ARC_PERG = ['dardo_arcano', 'faisca', 'sono', 'lanca_de_gelo', 'bola_de_fogo', 'cegar', 'chuva_laminas', 'escudo_arcano', 'toque_gelido'];   // magias.js completa a lista com todas as magias arcanas de combate
  CC.precoPergaminho = n => 200 * Math.pow(2, n - 1);   // 200, 400 e 800 mo (definido por Rafael; o livro não traz preço)
  CC.NIVEL_ESCRITA = 6;   // Escrita de Pergaminhos (Mago, 6º nível)
  CC.lePergaminho = (classe, nivel) => (classe === 'mago' && nivel >= 2) || (classe === 'meioelfo' && nivel >= 3);
  CC.precoItem = id => CC.itemInfo(id).d.preco;
  CC.todosItens = function () {
    const l = [];
    for (const k in CC.ARMAS) if (k !== 'desarmado' && CC.ARMAS[k].preco > 0 && k.indexOf('~') < 0) l.push('A:' + k);
    for (const k in CC.ARMADURAS) if (k !== 'nenhuma' && k.indexOf('~') < 0) l.push('R:' + k);
    for (const k in CC.ESCUDOS) if (k !== 'nenhum' && k !== 'espelho' && k.indexOf('~') < 0) l.push('E:' + k);
    return l;
  };
})(typeof window !== 'undefined' ? window : globalThis);
