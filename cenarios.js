/* Cenários de teste do protótipo. */
(function (root) {
  'use strict';
  const CC = root.CC;
  /* Humanos que usam a ficha do papel (Livro dos Monstros, Humanoides). Os humanos têm compleição Normal (d6): PV médios = DV × 3,5. */
  const PAPEL = (id, nome, dv, ca, res, moral, xp, atq) => ({ id, nome, grupo: 'Humanoides', tipo: 'Humanoide', tamanho: 'Médio', desl_m: 9.0, desl_txt: 'Médio, 9 m', dv, dado: 6, pv: Math.floor(dv * 3.5), ca, ataques: [atq], res: { for: res, ref: res, von: res }, moral, xp, imunidades: 'Nenhuma.', habilidades: 'Nenhuma.' });
  const PAPEIS = [
    PAPEL('campones', 'Camponês', 1, 10, 35, 40, 40, { nome: 'Forcado', n: 1, bonus: 0, alc_m: 1.5, dano: '1d6 Perfurante' }),
    PAPEL('mercenario', 'Mercenário', 4, 16, 45, 60, 230, { nome: 'Espada longa', n: 1, bonus: 2, alc_m: 1.5, dano: '1d8+1 Cortante' }),
    PAPEL('cultista', 'Cultista', 2, 12, 35, 70, 70, { nome: 'Adaga', n: 1, bonus: 1, alc_m: 1.5, dano: '1d4 Perfurante' })
  ];
  // Hobgoblin Líder (criado pelo Livro dos Monstros, Criar uma Criatura): linha do nível 2, DV 6d6 (21 PV), CA 17, Espada longa +5, 1d8+2.
  // DV efetivo: PV 21/3,5 = 6; CA 17 → 14; ataque +5 → 12; dano médio 6,5 → 11; média 10,75 × 25 XP/DV = 270 XP.
  PAPEIS.push({ id: 'hobgoblin_lider', nome: 'Hobgoblin Líder', grupo: 'Humanoides', tipo: 'Humanoide Maligno', tamanho: 'Médio', desl_m: 7.5, dv: 6, dado: 6, pv: 21, ca: 17, ataques: [{ nome: 'Espada longa', n: 1, bonus: 5, alc_m: 1.5, dano: '1d8+2 Cortante' }], res: { for: 50, ref: 50, von: 50 }, moral: 70, xp: 270, imunidades: 'Nenhuma.', habilidades: 'Sentidos (visão no escuro).', posses: 'Espada longa, escudo de guerra e brigantina.' });
  // Sacerdote negro (Livro dos Monstros, Humanoides): DV 15, CA 18, Resistências 50, Moral 70, XP 550. PV médios = 15 × 3,5. Magias escolhidas para o combate: quatro, com quatro dados de conjuração.
  PAPEIS.push(Object.assign(PAPEL('sacerdote_negro', 'Sacerdote negro', 15, 18, 50, 70, 550, { nome: 'Maça', n: 1, bonus: 7, alc_m: 1.5, dano: '1d6+2 Contusão' }),
    { habilidades: 'Conjura Magia Divina (4 magias/4 dados de conjuração); Aura de medo.', posses: 'Maça, meia-armadura e símbolo profano.', magias: ['infligir_ferimentos', 'bencao_braco', 'bencao_fortaleza', 'oracao_cura'] }));
  const mon = id => PAPEIS.find(m => m.id === id) || root.DADOS_MONSTROS.find(m => m.id === id);
  CC.mon = mon;

  /* Elenco da Taverna (provisório: atributos fixos para teste; a primeira entrada é o personagem principal). */
  CC.ELENCO = [
    { id: 'thorin', sexo: 'M', nome: 'Thorin', classe: 'guerreiro', nivel: 3, principal: true, cor: '#b8863b', attrs: { for: 17, des: 13, con: 15, int: 8, sab: 12, car: 10 }, equip: { arma: 'espada_longa', arm: 'cota', esc: 'guerra' } },
    { id: 'ilaris', sexo: 'F', nome: 'Ilaris', classe: 'clerigo', nivel: 3, cor: '#e6e0c8', attrs: { for: 13, des: 8, con: 15, int: 10, sab: 17, car: 12 }, equip: { arma: 'maca', arm: 'cota', esc: 'guerra' }, magias: ['imposicao_maos', 'oracao_cura', 'arma_espiritual', 'ordem', 'bencao_braco', 'castigo', 'infligir_ferimentos'] },
    { id: 'aldor', sexo: 'M', nome: 'Aldor', classe: 'mago', nivel: 3, cor: '#4a64b8', attrs: { for: 8, des: 15, con: 13, int: 17, sab: 12, car: 10 }, equip: { arma: 'adaga', arm: 'nenhuma', esc: 'nenhum' }, magias: ['dardo_arcano', 'faisca', 'sono', 'bola_de_fogo', 'lanca_de_gelo'] },
    { id: 'vess', sexo: 'F', nome: 'Vess', classe: 'ladrao', nivel: 3, cor: '#4a4a52', attrs: { for: 8, des: 17, con: 13, int: 15, sab: 12, car: 10 }, equip: { arma: 'espada_curta', arm: 'couro', esc: 'nenhum' } },
    { id: 'borin', sexo: 'M', nome: 'Borin', classe: 'anao', nivel: 3, cor: '#a8602a', attrs: { for: 17, des: 12, con: 15, int: 10, sab: 13, car: 8 }, equip: { arma: 'martelo_guerra', arm: 'cota', esc: 'guerra' } },
    { id: 'lyriel', sexo: 'F', nome: 'Lyriel', classe: 'elfo', nivel: 3, cor: '#4f9a5a', attrs: { for: 8, des: 17, con: 13, int: 15, sab: 12, car: 10 }, equip: { arma: 'espada_longa', arm: 'camisao', esc: 'nenhum' }, magias: ['dardo_arcano', 'chuva_laminas', 'sono', 'faisca'] },
    { id: 'nilo', sexo: 'M', nome: 'Nilo', classe: 'gnomo', nivel: 3, cor: '#3fa3a8', attrs: { for: 8, des: 15, con: 13, int: 17, sab: 12, car: 10 }, equip: { arma: 'adaga', arm: 'couro', esc: 'nenhum' }, inv: ['A:besta_leve'], magias: ['espelho_falso', 'invisibilidade'] },
    { id: 'aldric', sexo: 'M', nome: 'Aldric', classe: 'paladino', nivel: 3, cor: '#d8cfa0', attrs: { for: 17, des: 10, con: 13, int: 8, sab: 12, car: 15 }, equip: { arma: 'espada_longa', arm: 'cota', esc: 'guerra' }, magias: ['bencao_braco', 'bencao_fortaleza'] },
    { id: 'maeve', sexo: 'M', nome: 'Ronan', classe: 'druida', nivel: 3, cor: '#6b8f3a', attrs: { for: 8, des: 13, con: 15, int: 12, sab: 17, car: 10 }, equip: { arma: 'bordao', arm: 'couro', esc: 'nenhum' }, magias: ['coluna_chamas', 'estrondo', 'neutralizar_veneno'] },
    { id: 'kael', sexo: 'M', nome: 'Kael', classe: 'meioelfo', nivel: 3, cor: '#7a9ec2', attrs: { for: 8, des: 15, con: 12, int: 13, sab: 10, car: 17 }, equip: { arma: 'espada_curta', arm: 'camisao', esc: 'nenhum' }, magias: ['dardo_arcano', 'cegar', 'sono'] },
    { id: 'grosh', sexo: 'M', nome: 'Grosh', classe: 'meioorc', nivel: 3, cor: '#7c8a52', attrs: { for: 17, des: 13, con: 15, int: 10, sab: 12, car: 8 }, equip: { arma: 'machado_batalha', arm: 'couro', esc: 'nenhum' } },
    { id: 'pip', sexo: 'F', nome: 'Fav', classe: 'halfling', nivel: 3, cor: '#b07a9a', attrs: { for: 8, des: 17, con: 15, int: 10, sab: 13, car: 12 }, equip: { arma: 'funda', arm: 'couro', esc: 'nenhum' } }
  ];
  const pvFixo = {};
  // Mochila e ouro iniciais (provisório, para teste; o livro prevê 3d6 x 10 mo).
  const MOCHILA = { thorin: ['A:espada_curta', 'E:broquel'], vess: ['A:adaga'], borin: ['A:machadinha'], kael: ['S:faisca:2'], pip: ['A:besta_leve'] };
  CC.ELENCO.forEach(e => { e.inv = (MOCHILA[e.id] || []).slice(); e.ouro = 200; });
  const ELENCO0 = JSON.parse(JSON.stringify(CC.ELENCO));
  CC.ELENCO0 = ELENCO0; CC.PV_FIXO = pvFixo;
  // Um nome masculino e um feminino para cada classe inicial.
  CC.NOMES_CLASSE = {
    guerreiro: { M: 'Thorin', F: 'Brenna' }, clerigo: { M: 'Ansel', F: 'Ilaris' }, mago: { M: 'Aldor', F: 'Selene' },
    ladrao: { M: 'Corvin', F: 'Vess' }, anao: { M: 'Borin', F: 'Dagna' }, elfo: { M: 'Faelar', F: 'Lyriel' },
    halfling: { M: 'Pip', F: 'Fav' }, gnomo: { M: 'Nilo', F: 'Fizzra' }, paladino: { M: 'Aldric', F: 'Adelina' },
    druida: { M: 'Ronan', F: 'Maeve' }, meioelfo: { M: 'Kael', F: 'Eirian' }, meioorc: { M: 'Grosh', F: 'Gruna' }
  };
  const NOMES_PADRAO = {};
  CC.novoJogo = function (classe, nome, sexo) {
    CC.ELENCO.length = 0; ELENCO0.forEach(e => CC.ELENCO.push(JSON.parse(JSON.stringify(e))));
    for (const k in pvFixo) delete pvFixo[k];
    CC.ELENCO.forEach(e => { e.principal = false; });
    let p = CC.ELENCO.find(e => e.classe === classe) || CC.ELENCO[0];
    p.principal = true;
    if (sexo) { p.sexo = sexo; p.nome = CC.NOMES_CLASSE[p.classe][sexo]; }
    if (nome) p.nome = nome;
    CC.grupoIds = [p.id];
    return p;
  };
  CC.grupoIds = ['thorin'];   // grupo escolhido na Taverna (o primeiro é o principal)
  CC.criarDoElenco = function (id, idx) {
    const e = CC.ELENCO.find(x => x.id === id);
    if (e.classe === 'clerigo' && !e.simboloDado) { e.simboloDado = true; e.inv = e.inv || []; if (!CC.temObjeto(e, 'simbolo')) e.inv.push('O:simbolo'); }   // o Clérigo começa com o símbolo sagrado
    if (!e.per) e.per = CC.perPadrao(e.classe, e.nivel);   // perícias treinadas (ocultas por enquanto)
    const o = Object.assign({}, e, { id: 'p' + (idx + 1), equip: Object.assign({}, e.equip) });
    if (pvFixo[id] === undefined) pvFixo[id] = CC.criarPersonagem(o).pvMax;   // os PV são sorteados uma vez
    o.pv = pvFixo[id];
    if (e.drenos) {   // atributos drenados, até a Restauração
      o.attrs = Object.assign({}, e.attrs); for (const k in e.drenos) o.attrs[k] = Math.max(0, o.attrs[k] - e.drenos[k]);
      o.pv = Math.max(1, o.pv + (CC.mod(o.attrs.con) - CC.mod(e.attrs.con)) * e.nivel);
    }
    const u = CC.criarPersonagem(o); u.elenco = e;
    // estado que o grupo carrega de uma batalha para a outra
    if (e.pvAtual !== undefined && e.pvAtual !== null) u.pv = Math.max(1, Math.min(u.pvMax, e.pvAtual));
    if (e.doente) { u.cond.doente = Object.assign({}, e.doente); CC.efeitoDoenca(u.cond, CC.doencaDe(e)); }
    if (e.cego) u.cond.cego = { rodadas: 0, perm: true };   // cegueira permanente, até a Restauração
    if (e.encharcado) u.cond.encharcado = true;
    if (CC.semAtributo(u)) u.inconsciente = true;
    if (e.licantropia) u.licantropia = Object.assign({}, e.licantropia);
    if (e.usos) Object.assign(u.usos, e.usos);
    if (e.bloqueadas) u.bloqueadas = new Set(e.bloqueadas);
    return u;
  };
  // Magias bloqueadas e habilidades diárias gastas dos membros do grupo (só voltam num descanso longo)
  const NOME_USO = { duroDeMatar: 'Duro de Matar', sorte: 'Sorte do Halfling', curaMaos: 'Cura pelas Mãos', golpeDivino: 'Golpe Divino', furia: 'Fúria', metamorfose: 'Metamorfose', poder: 'Poder Arcano/Divino' };
  CC.bloqueiosDoGrupo = function () {
    const out = [];
    for (const id of CC.grupoIds) {
      const e = CC.ELENCO.find(x => x.id === id); if (!e || e.morto) continue;
      const it = [], max = CC.usosMax(e.classe, e.nivel);
      (e.bloqueadas || []).forEach(m => { if (CC.MAGIAS[m]) it.push('magia ' + CC.MAGIAS[m].nome + ' bloqueada'); });
      for (const k in max) if (e.usos && e.usos[k] !== undefined && e.usos[k] < max[k]) it.push((NOME_USO[k] || k) + ': ' + e.usos[k] + ' de ' + max[k] + ' uso(s) restante(s)');
      if (e.classe === 'clerigo' && e.precePronta === false) it.push('Prece Diária já usada');
      if (it.length) out.push({ nome: e.nome, itens: it });
    }
    return out;
  };
  CC.guardarEstado = function (u) {   // fim da batalha: o personagem fica como terminou (PV, doença, licantropia, usos e magias bloqueadas)
    const e = u.elenco; if (!e) return;
    for (const x of (u.drenos || []).filter(x => x.fica && x.n > 0)) { e.drenos = e.drenos || {}; e.drenos[x.attr] = (e.drenos[x.attr] || 0) + x.n; }
    if (u.drenos) u.drenos = u.drenos.filter(x => !x.fica);
    if (u.cond.cego && u.cond.cego.perm) e.cego = true;
    e.pvAtual = Math.max(1, u.pv);   // quem terminou inconsciente volta a si com 1 PV
    e.doente = u.cond.doente ? Object.assign({}, u.cond.doente) : null;
    e.licantropia = u.licantropia ? Object.assign({}, u.licantropia) : null;
    e.usos = Object.assign({}, u.usos); e.bloqueadas = [...u.bloqueadas];
    e.encharcado = !!u.cond.encharcado;   // só seca num descanso longo ou numa viagem
  };

  /* ---------- Estalagem: descanso longo (Livro do Jogador, Aventura e Combate) ----------
     Cada personagem paga 1 a 3 mo e recupera 1 a 3 PV por nível (descanso, ou convalescença paga a mais). Magias e usos diários sempre voltam.
     Doente não recupera PV por descanso; no fim do dia repete a Fortitude e a doença acaba ao passar ou ao fim da duração. */
  // Trabalho (Livro do Jogador, Entre Aventuras): perícia treinada, teste CD 10; passando, o ganho inteiro; falhando, metade (arredondada para baixo).
  // O jogo ignora o tempo de uma semana e permite um Trabalho por personagem entre combates (ver DIFERENCAS_JOGO_X_LIVROS.txt).
  CC.TRABALHOS = [
    { tipo: 'Braçal', mo: 7, per: [['Atletismo', 'carregador'], ['Condução', 'carroceiro']] },
    { tipo: 'De ofício', mo: 14, per: [['Manufatura', 'artesão'], ['Atuação', 'artista'], ['Adestramento', 'tratador'], ['Sobrevivência', 'caçador']] },
    { tipo: 'Especializado', mo: 21, per: [['Medicina', 'físico'], ['Erudição', 'copista ou tutor'], ['Persuasão', 'mercador'], ['Religião', 'sacristão']] }
  ];
  CC.opcoesTrabalho = function (id) {   // só as perícias em que o personagem é treinado
    const e = CC.ELENCO.find(x => x.id === id), u = CC.criarDoElenco(id, 0), r = [];
    for (const t of CC.TRABALHOS) for (const [per, ofi] of t.per) if (CC.treinada(u, per)) { const f = CC.FERRAMENTA_TRABALHO[per]; r.push({ tipo: t.tipo, mo: t.mo, per, ofi, falta: f && !CC.temObjeto(e, f) ? CC.OBJETOS[f].nome : null, ferr: f || null }); }
    return r;
  };
  CC.trabalhar = function (id, per) {
    const e = CC.ELENCO.find(x => x.id === id);
    if (!e || e.morto) return { ok: false, txt: 'Esse personagem não pode trabalhar.' };
    if (e.trabalhou) return { ok: false, txt: e.nome + ' já trabalhou desde o último combate.' };
    const op = CC.opcoesTrabalho(id).find(o => o.per === per);
    if (!op) return { ok: false, txt: e.nome + ' não é treinado em ' + per + '.' };
    if (op.falta) return { ok: false, txt: e.nome + ' precisa de ' + op.falta.toLowerCase() + ' para trabalhar com ' + per + '.' };
    let usoTxt = ''; if (op.ferr === 'maleta') { CC.gastarCarga(e, 'maleta'); usoTxt = ' (maleta: ' + CC.cargaRestante(e, 'maleta') + ' uso(s) restante(s))'; }
    const u = CC.criarDoElenco(id, 0), d = CC.Batalha.prototype.rolarPericia(e, per), bn = CC.bonusPericia(u, per) + (per === 'Erudição' && CC.temObjeto(e, 'livros') ? 2 : 0), tot = d + bn;   // a coleção de livros dá +2 em Erudição
    const passou = tot >= 10, ganho = passou ? op.mo : Math.floor(op.mo / 2);
    e.trabalhou = true; e.ouro = (e.ouro || 0) + ganho;
    return { ok: true, passou, ganho, txt: e.nome + ' trabalhou como ' + op.ofi + ' (' + per + '): ' + d + (bn >= 0 ? '+' : '') + bn + ' = ' + tot + ' contra CD 10. ' + (passou ? 'Recebeu ' + ganho + ' mo.' : 'Falhou e recebeu só ' + ganho + ' mo.') + usoTxt };
  };
  CC.descansar = function (planos) {
    planos = planos.map(p => p.merey ? { id: p.id, mo: CC.PRECO_MEREY, merey: true } : p);
    const rel = [], feitos = planos.filter(p => p.mo > 0);
    if (!feitos.length) return rel;
    for (const p of feitos) {
      const e = CC.ELENCO.find(x => x.id === p.id); if (!e || e.morto) continue;
      if ((e.ouro || 0) < p.mo) { rel.push({ id: e.id, nome: e.nome, txt: 'não tem ' + p.mo + ' mo.' }); continue; }
      e.ouro -= p.mo;
      const u = CC.criarDoElenco(e.id, 0), l = [];
      let pv = u.pv; const doente = !!e.doente;
      if (doente) l.push('Doente: o descanso não devolve PV');
      else { const g = p.merey ? u.pvMax - pv : Math.min(u.pvMax - pv, u.nivel * p.mo); pv += g; l.push((p.merey ? 'passa a noite na Casa de Merey e ' : '') + 'recupera ' + g + ' PV'); }
      e.pvAtual = pv;
      if (doente) l.push(...CC.diaDoente(e)); e.usos = null; e.bloqueadas = []; e.precePronta = true; delete e.tempera; delete e.vidaExtra;
      l.push('magias e usos diários renovados');
      rel.push({ id: e.id, nome: e.nome, txt: l.join('; ') + '.', pagou: p.mo });
    }
    CC.contarMortos().forEach(x => rel.push(x));
    return rel;
  };
  // O fim do dia de um doente: o que a doença tira, e o teste de Fortitude (−10 por estar Doente, mais a penalidade da doença). Vale na estalagem e no acampamento.
  CC.diaDoente = function (e) {
    const l = [], dh = CC.doencaDe(e) || {}, u = CC.criarDoElenco(e.id, 0);
    if (/ferida podre/i.test(e.doente.nome)) { e.pvAtual = Math.max(1, u.pv - 1); l.push('perde 1 PV pela ' + e.doente.nome); }
    if (dh.persistente) { l.push('a ' + e.doente.nome + ' não termina sozinha'); return l; }
    const t = CC.testeRes(u.res.fort - 10 + (dh.fort || 0) - (dh.cond === 'fatigado' ? 10 : 0));
    e.doente.dias = (e.doente.dias || 1) - 1;
    if (t.ok || e.doente.dias <= 0) { l.push('a doença ' + e.doente.nome + ' acaba' + (t.ok ? ' (Fortitude ' + t.r + ' ≤ ' + t.v + ')' : ' (fim da duração)')); e.doente = null; }
    else l.push('segue Doente (Fortitude ' + t.r + ' > ' + t.v + '; faltam até ' + e.doente.dias + ' dia(s))');
    return l;
  };
  CC.contarMortos = function () {
    const rel = [];
    CC.ELENCO.filter(e => e.morto && !e.perdido).forEach(e => { e.mortoDias = (e.mortoDias || 0) + 1; if (e.mortoDias >= 3) { e.perdido = true; rel.push({ nome: e.nome, txt: 'passou o terceiro descanso longo e está morto definitivamente.' }); } });
    return rel;
  };

  /* ---------- Templo ---------- */
  // Prece Diária (Clérigo): depois de cada descanso longo, troca uma magia divina conhecida por outra à escolha.
  CC.divinasTodas = () => Object.keys(CC.MAGIAS).filter(k => CC.MAGIAS[k].tipo === 'divina' && k !== 'cura_maos');
  CC.trocarMagia = function (id, velha, nova) {
    const e = CC.ELENCO.find(x => x.id === id);
    if (!e || e.classe !== 'clerigo' || e.precePronta === false) return { ok: false, txt: 'A Prece Diária já foi usada depois do último descanso longo.' };
    if (!(e.magias || []).includes(velha) || (e.magias || []).includes(nova) || !CC.divinasTodas().includes(nova)) return { ok: false, txt: 'Escolha de magia inválida.' };
    e.magias = e.magias.map(m => m === velha ? nova : m); e.precePronta = false;
    return { ok: true, txt: e.nome + ' troca ' + CC.MAGIAS[velha].nome + ' por ' + CC.MAGIAS[nova].nome + ' (Prece Diária).' };
  };
  CC.PRECOS_TEMPLO = { doenca: 30, maldicao: 100, ressurreicao: 1000 };   // maldição: 100 mo por sucesso que ela carrega
  CC.custoTemplo = function (tipo, e) { return tipo === 'cegueira' ? 200 : tipo === 'objeto' ? 100 * ((e.equip || {}).maldito || []).reduce((s, k) => s + CC.forcaMaldicao(k), 0) : tipo === 'restauracao' ? CC.custoRestauracao(e) : tipo === 'doenca' ? ((CC.doencaDe(e) || {}).persistente ? 200 : 30) :   // a Podridão da múmia é maldição de 2 sucessos
    tipo === 'maldicao' ? 100 * ((e.licantropia && e.licantropia.sucessos) || 2) : 1000; };
  /* Restauração (Livro do Jogador, Magia): 1 sucesso devolve 1 ponto drenado, 2 devolvem até 2, e 3 devolvem todos. Uma vez por mês em cada pessoa.
     O templo só oferece o rito nas cidades, a 100 mo por sucesso necessário, como na quebra de maldição (preço do jogo). */
  const NOME_AT = { for: 'Força', des: 'Destreza', con: 'Constituição', int: 'Inteligência', sab: 'Sabedoria', car: 'Carisma' };
  CC.pontosDrenados = e => Object.values(e.drenos || {}).reduce((s, x) => s + x, 0);
  CC.txtDrenos = e => Object.keys(e.drenos || {}).map(k => NOME_AT[k] + ' −' + e.drenos[k]).join(', ');
  CC.temRestauracao = () => { const c = CC.cidadeAtual ? CC.cidadeAtual() : null; return !!c && /^cidade/.test(c.porte || ''); };
  CC.esperaRestauracao = e => e.restauradoDia ? Math.max(0, e.restauradoDia + 30 - (CC.dia || 1)) : 0;
  CC.custoRestauracao = e => 100 * Math.min(3, CC.pontosDrenados(e));
  CC.restaurar = function (e, s) {   // devolve o texto do que voltou; os PV perdidos pela Constituição voltam como máximo, não como cura
    let n = s >= 3 ? 99 : s; const l = [];
    for (const k of Object.keys(e.drenos || {}).sort((a, b) => (e.attrs[a] - e.drenos[a]) - (e.attrs[b] - e.drenos[b]))) { const v = Math.min(n, e.drenos[k]); if (!v) continue; n -= v; e.drenos[k] -= v; if (!e.drenos[k]) delete e.drenos[k]; l.push(v + ' de ' + NOME_AT[k]); }
    if (!CC.pontosDrenados(e)) delete e.drenos;
    e.restauradoDia = CC.dia || 1; return l.join(' e ');
  };
  CC.curarCegueira = e => { e.cego = false; e.restauradoDia = CC.dia || 1; return e.nome + ' volta a enxergar.'; };
  CC.servicoTemplo = function (tipo, alvoId, pagadorId, dividir) {
    const e = CC.ELENCO.find(x => x.id === alvoId), p = CC.ELENCO.find(x => x.id === pagadorId);
    if (!e || !p) return { ok: false, txt: 'Escolha quem paga.' };
    if (tipo === 'doenca' && !e.doente) return { ok: false, txt: e.nome + ' não está Doente.' };
    if (tipo === 'objeto' && !((e.equip || {}).maldito || []).length) return { ok: false, txt: e.nome + ' não está preso a nenhum objeto.' };
    if (tipo === 'maldicao' && !e.licantropia) return { ok: false, txt: e.nome + ' não está amaldiçoado.' };
    if (tipo === 'ressurreicao' && !(e.morto && !e.perdido && (e.mortoDias || 0) <= 2)) return { ok: false, txt: e.nome + ' não pode ser ressuscitado.' };
    if (tipo === 'restauracao' || tipo === 'cegueira') {
      if (tipo === 'cegueira' && !e.cego) return { ok: false, txt: e.nome + ' enxerga bem.' };
      if (tipo === 'restauracao' && !CC.pontosDrenados(e)) return { ok: false, txt: e.nome + ' não tem atributo drenado.' };
      if (!CC.temRestauracao()) return { ok: false, txt: 'Só o templo de uma cidade conhece o rito da Restauração.' };
      if (CC.esperaRestauracao(e)) return { ok: false, txt: 'A Restauração só vale uma vez por mês em cada pessoa. Faltam ' + CC.esperaRestauracao(e) + ' dia(s) para ' + e.nome + '.' };
    }
    const c = CC.custoTemplo(tipo, e);
    let aviso = '';
    if (dividir) {
      const mem = CC.grupoIds.map(id => CC.ELENCO.find(x => x.id === id)).filter(x => x && !x.morto), parte = Math.floor(c / mem.length), resto = c - parte * mem.length;
      const deve = x => parte + (x === p ? resto : 0);
      const falta = mem.find(x => (x.ouro || 0) < deve(x)); if (falta) return { ok: false, txt: falta.nome + ' não tem ' + deve(falta) + ' mo para a parte dele.' };
      mem.forEach(x => { x.ouro -= deve(x); });
      aviso = ' Pagamento dividido: ' + parte + ' mo para cada um dos ' + mem.length + (resto ? ', e ' + p.nome + ' cobre os ' + resto + ' mo que sobram' : '') + '.';
    } else {
      if ((p.ouro || 0) < c) return { ok: false, txt: p.nome + ' não tem ' + c + ' mo.' };
      p.ouro -= c;
    }
    if (tipo === 'objeto') { const l = CC.quebrarMaldicaoItens(e); return { ok: true, txt: 'O sacerdote quebra a maldição de ' + e.nome + ' por ' + c + ' mo. ' + l.join(' e ') + (l.length > 1 ? ' se soltam e vão' : ' se solta e vai') + ' para a mochila. O objeto continua amaldiçoado: quem o receber ou o usar de novo fica preso a ele.' }; }
    if (tipo === 'cegueira') return { ok: true, txt: 'Com o rito da Restauração, por ' + c + ' mo, ' + CC.curarCegueira(e) };
    if (tipo === 'restauracao') return { ok: true, txt: 'O rito da Restauração devolve a ' + e.nome + ' ' + CC.restaurar(e, 3) + ', por ' + c + ' mo.' };
    if (tipo === 'doenca') { const n = e.doente.nome; e.doente = null; return { ok: true, txt: 'O sacerdote cura a doença ' + n + ' de ' + e.nome + ' por ' + c + ' mo.' }; }
    if (tipo === 'maldicao') { const n = e.licantropia.tipo; e.licantropia = null; return { ok: true, txt: 'O sacerdote quebra a maldição de licantropia (' + n + ') de ' + e.nome + ' por ' + c + ' mo.' }; }
    e.morto = false; e.perdido = false; e.mortoDias = null; e.pvAtual = 1; e.doente = null; e.licantropia = null;
    return { ok: true, txt: e.nome + ' volta à vida com 1 PV, por ' + c + ' mo. Ele espera na Taverna para ser contratado de novo.' + aviso };
  };

  /* ---------- Recrutas da Taverna: 4 novos a cada volta de batalha ---------- */
  const PRINC = { guerreiro: 'for', clerigo: 'sab', mago: 'int', ladrao: 'des', anao: 'for', elfo: 'des', halfling: 'des', gnomo: 'int', paladino: 'for', druida: 'sab', meioelfo: 'car', meioorc: 'for' };
  const ATR = ['for', 'des', 'con', 'int', 'sab', 'car'];
  const NOMES_M = ['Arlen', 'Cael', 'Edric', 'Gorm', 'Ivo', 'Kellan', 'Merek', 'Orrin', 'Quill', 'Rurik', 'Torvin', 'Vance', 'Xan', 'Zeno', 'Brannoc', 'Dunmar', 'Fargo', 'Hadrik', 'Jarek', 'Lothar', 'Nolan', 'Osric', 'Soren', 'Ulric', 'Wendel'];
  const NOMES_F = ['Bruna', 'Dara', 'Fenna', 'Hilda', 'Jora', 'Liora', 'Nessa', 'Perla', 'Sabra', 'Ulda', 'Wilda', 'Yara', 'Cora', 'Elda', 'Greta', 'Isolde', 'Kira', 'Mira', 'Petra', 'Rhosyn', 'Tamsin', 'Vesna', 'Ysolt'];
  const POOL_MAGIA = {
    mago: () => Object.keys(CC.MAGIAS).filter(k => CC.MAGIAS[k].tipo === 'arcana'),
    elfo: () => Object.keys(CC.MAGIAS).filter(k => CC.MAGIAS[k].tipo === 'arcana'),
    meioelfo: () => Object.keys(CC.MAGIAS).filter(k => CC.MAGIAS[k].tipo === 'arcana'),
    // Gnomo, Druida e Paladino escolhem de uma lista própria, a do texto da classe (o que saiu do jogo é filtrado em preparo.js)
    gnomo: () => ['consertar', 'destrancar', 'disfarce_ilusorio', 'escuridao', 'espelho_falso', 'ilusao_menor', 'invisibilidade', 'luz', 'mao_invisivel', 'nevoa', 'silencio'],
    clerigo: () => Object.keys(CC.MAGIAS).filter(k => CC.MAGIAS[k].tipo === 'divina'),
    druida: () => ['acalmar_a_tempestade', 'andar_sem_rastro', 'arma_espiritual', 'chamar_os_animais', 'coluna_chamas', 'criar_agua_e_alimento', 'estrondo', 'folego_de_boi', 'lar_provisorio', 'neutralizar_veneno', 'passo_do_peregrino', 'quebrar_a_febre', 'tempera', 'vinculo_animal'],
    paladino: () => ['bencao_fortaleza', 'bencao_braco', 'consagrar_a_lamina', 'discernir', 'escudo_dos_justos', 'guarda', 'neutralizar_veneno', 'protecao', 'voto_de_ferro']
  };
  CC.POOL_MAGIA = POOL_MAGIA; CC.PRINC = PRINC; CC.ATR = ATR;
  let contR = 0;
  const pick = l => l[Math.floor(Math.random() * l.length)];
  const embaralha = l => l.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  CC.rolarAtributos = function (classe) {   // 4d6 descartando o menor, seis vezes; o maior valor vai ao atributo principal e o resto segue na ordem
    const r = []; for (let i = 0; i < 6; i++) { const x = [CC.d(6), CC.d(6), CC.d(6), CC.d(6)].sort((a, b) => a - b); r.push(x[1] + x[2] + x[3]); }
    const im = r.indexOf(Math.max(...r)), prin = PRINC[classe], resto = r.filter((_, i) => i !== im), at = {};
    at[prin] = r[im]; ATR.filter(k => k !== prin).forEach((k, i) => { at[k] = resto[i]; });
    return at;
  };
  CC.gerarRecrutas = function (qtd, cidade) {
    cidade = cidade || 'vila';
    const manter = CC.ELENCO.filter(e => !e.recruta || CC.grupoIds.includes(e.id) || e.morto || (CC.ficaNoJogo && CC.ficaNoJogo(e)) || (e.cidade || 'vila') !== cidade);   // os que ninguém contratou vão embora
    CC.ELENCO.length = 0; manter.forEach(e => CC.ELENCO.push(e));
    const usados = new Set(CC.ELENCO.map(e => e.nome));
    for (let i = 0; i < (qtd || 4); i++) {
      const classe = cidade === 'colmeal' && i < (qtd || 4) && Math.random() < .8 ? 'halfling' : pick(Object.keys(CC.CLASSES)), nivel = CC.d(4);
      const sexo = Math.random() < .5 ? 'M' : 'F', NOMES_S = sexo === 'M' ? NOMES_M : NOMES_F;
      const livres = NOMES_S.filter(n => !usados.has(n)); const nome = pick(livres.length ? livres : NOMES_S); usados.add(nome);
      const id = 'r' + (++contR) + '_' + Math.floor(Math.random() * 1e6);
      const e = CC.criarRecruta({ id, nome, sexo, classe, nivel });   // construção e avanço de nível automáticos (progressao.js)
      if (cidade !== 'vila') e.cidade = cidade;
      CC.ELENCO.push(e);
    }
  };
  CC.grupoDemo = function () { return CC.grupoIds.map((id, i) => CC.criarDoElenco(id, i)); };

  /* ---------- tamanho dos mapas do jogo: 20 x 20 hexágonos ----------
     O desenho de cada cena fica no centro. A faixa nova recebe rochas (árvores, ruínas, qualquer obstáculo) e terreno difícil.
     O sorteio usa uma semente fixa por cena, para o mapa não mudar a cada partida. */
  const LADO = 20;
  CC.ampliarMapa = function (b, semente, tema) {
    let s = semente >>> 0;
    const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const velho = b.mapa, dc = Math.floor((LADO - velho.largura) / 2), dr = 2 * Math.floor((LADO - velho.altura) / 4), dq = dc - dr / 2;   // deslocamento com linhas pares: a forma do desenho não muda
    const mapa = CC.criarMapa(LADO, LADO, {}); mapa.luz = velho.luz; mapa.tema = tema;
    const meio = new Set();
    for (const c of velho.cel.values()) { const k = (c.q + dq) + ',' + (c.r + dr), n = mapa.cel.get(k); if (n) { n.t = c.t; meio.add(k); } }
    for (const u of b.unidades) if (u.pos) u.pos = { q: u.pos.q + dq, r: u.pos.r + dr };
    const fora = [...mapa.cel.entries()].filter(([k]) => !meio.has(k)), viz = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
    const mancha = (tipo, total, max) => {
      let feitos = 0, tentativas = 0;
      while (feitos < total && tentativas++ < 500) {
        let [k, c] = fora[Math.floor(rnd() * fora.length)];
        for (let i = 1 + Math.floor(rnd() * max); i > 0 && c && !meio.has(k) && c.t === 'chao'; i--) {
          c.t = tipo; feitos++;
          const [a, z] = viz[Math.floor(rnd() * 6)]; k = (c.q + a) + ',' + (c.r + z); c = mapa.cel.get(k);
        }
      }
    };
    const n = fora.length;
    mancha('pedra', Math.round(n * .13), 4);
    if (tema === 'pantano') { mancha('agua', Math.round(n * .10), 6); mancha('lama', Math.round(n * .12), 5); } else mancha('lama', Math.round(n * .12), 4);
    // Nenhum canto fica isolado: a rocha que fecha uma bolsa vira chão.
    const origem = b.unidades.find(u => u.pos).pos;
    for (;;) {
      const visto = new Set([origem.q + ',' + origem.r]), fila = [origem];
      while (fila.length) { const p = fila.pop(); for (const [a, z] of viz) { const k = (p.q + a) + ',' + (p.r + z), c = mapa.cel.get(k); if (c && c.t !== 'pedra' && !visto.has(k)) { visto.add(k); fila.push(c); } } }
      const abre = fora.find(([, c]) => c.t === 'pedra' && viz.some(([a, z]) => visto.has((c.q + a) + ',' + (c.r + z))) && viz.some(([a, z]) => { const k = (c.q + a) + ',' + (c.r + z), x = mapa.cel.get(k); return x && x.t !== 'pedra' && !visto.has(k); }));
      if (!abre) break; abre[1].t = 'chao';
    }
    b.mapa = mapa; return b;
  };

  CC.batalhaDemo = function () {
    const tipos = {};
    // algumas rochas e lama
    [[5, 2], [5, 3], [6, 3], [8, 6], [9, 6], [7, 7]].forEach(([c, r]) => { tipos[(c - Math.floor(r / 2)) + ',' + r] = 'pedra'; });
    [[6, 4], [7, 4], [6, 5], [7, 5], [8, 5], [8, 2], [9, 2]].forEach(([c, r]) => { tipos[(c - Math.floor(r / 2)) + ',' + r] = 'lama'; });
    const mapa = CC.criarMapa(14, 9, tipos);
    mapa.luz = (root.location && /escuro/.test(root.location.search)) ? 'escuro' : 'plena';
    const pc = (c, r) => ({ q: c - Math.floor(r / 2), r });
    const heróis = CC.grupoDemo();
    const pos = [[2, 4], [1, 5], [1, 3], [2, 6]];
    heróis.forEach((u, i) => { u.pos = pc(pos[i][0], pos[i][1]); });
    const inim = [];
    const add = (id, c, r, nome) => { const m = CC.criarMonstro(mon(id), 'm' + (inim.length + 1), pc(c, r)); if (nome) m.nome = nome; inim.push(m); };
    add('goblin', 11, 3, 'Goblin 1'); add('goblin', 11, 5, 'Goblin 2'); add('goblin', 12, 4, 'Goblin 3');
    add('orc', 10, 6, 'Orc 1'); add('orc', 10, 2, 'Orc 2');
    add('ogro', 12, 6, 'Ogro');
    const b = CC.ampliarMapa(new CC.Batalha(mapa, heróis.concat(inim)), 11);
    return b;
  };

  /* Segundo cenário: caverna do basilisco, com aranhas gigantes (Veneno, Teia e Olhar petrificante). */
  CC.batalhaBasilisco = function () {
    const tipos = {}, pc = (c, r) => ({ q: c - Math.floor(r / 2), r });
    const k = (c, r) => (c - Math.floor(r / 2)) + ',' + r;
    [[5, 3], [5, 4], [6, 7], [7, 4], [4, 7], [8, 5], [9, 8], [10, 1], [7, 9]].forEach(([c, r]) => { tipos[k(c, r)] = 'pedra'; });
    [[7, 2], [7, 3], [8, 6], [9, 6], [6, 5], [3, 8]].forEach(([c, r]) => { tipos[k(c, r)] = 'lama'; });
    const mapa = CC.criarMapa(13, 10, tipos);
    mapa.luz = (root.location && /escuro/.test(root.location.search)) ? 'escuro' : 'plena';
    const heróis = CC.grupoDemo(), pos = [[2, 4], [1, 5], [1, 3], [2, 6]];
    heróis.forEach((u, i) => { u.pos = pc(pos[i][0], pos[i][1]); });
    const inim = [];
    const add = (id, c, r, nome) => { const m = CC.criarMonstro(mon(id), 'm' + (inim.length + 1), pc(c, r)); if (nome) m.nome = nome; inim.push(m); };
    add('basilisco', 11, 5, 'Basilisco');
    add('aranha_gigante', 9, 2, 'Aranha 1'); add('aranha_gigante', 9, 8, 'Aranha 2');
    add('aranha_gigante', 11, 2, 'Aranha 3'); add('aranha_gigante', 11, 8, 'Aranha 4');
    return CC.ampliarMapa(new CC.Batalha(mapa, heróis.concat(inim)), 13);
  };

  /* Terceiro cenário: o salão de um culto, onde uma súcubo comanda cultistas, mercenários e camponeses. */
  CC.batalhaSucubo = function () {
    const tipos = {}, pc = (c, r) => ({ q: c - Math.floor(r / 2), r });
    const k = (c, r) => (c - Math.floor(r / 2)) + ',' + r;
    [[6, 1], [6, 2], [6, 7], [6, 8], [9, 0], [9, 9], [10, 4], [10, 5], [4, 4], [4, 5]].forEach(([c, r]) => { tipos[k(c, r)] = 'pedra'; });   // colunas do salão
    [[7, 4], [7, 5], [8, 4], [8, 5], [5, 3], [5, 6]].forEach(([c, r]) => { tipos[k(c, r)] = 'lama'; });   // sangue e cera derretida
    const mapa = CC.criarMapa(14, 10, tipos);
    mapa.luz = (root.location && /escuro/.test(root.location.search)) ? 'escuro' : 'plena';
    const heróis = CC.grupoDemo(), pos = [[2, 4], [1, 5], [1, 3], [2, 6]];
    heróis.forEach((u, i) => { u.pos = pc(pos[i][0], pos[i][1]); });
    const inim = [];
    const add = (id, c, r, nome) => { const m = CC.criarMonstro(mon(id), 'm' + (inim.length + 1), pc(c, r)); if (nome) m.nome = nome; inim.push(m); };
    add('sucubo', 12, 5, 'Súcubo');
    add('cultista', 11, 3, 'Cultista 1'); add('cultista', 11, 7, 'Cultista 2');
    add('mercenario', 9, 3, 'Mercenário 1'); add('mercenario', 9, 7, 'Mercenário 2');
    add('campones', 8, 2, 'Camponês 1'); add('campones', 8, 8, 'Camponês 2'); add('campones', 7, 6, 'Camponês 3');
    return CC.ampliarMapa(new CC.Batalha(mapa, heróis.concat(inim)), 14);
  };

  /* Quarto cenário: o covil de uma wyvern, criatura Enorme que ocupa sete hexágonos. */
  CC.batalhaWyvern = function () {
    const tipos = {}, pc = (c, r) => ({ q: c - Math.floor(r / 2), r });
    const k = (c, r) => (c - Math.floor(r / 2)) + ',' + r;
    [[5, 1], [6, 2], [4, 8], [5, 9], [7, 10], [8, 1], [9, 9], [10, 0], [11, 10], [14, 1], [14, 10], [6, 5], [7, 6], [3, 4]].forEach(([c, r]) => { tipos[k(c, r)] = 'pedra'; });   // estalagmites e blocos caídos
    [[10, 4], [10, 5], [10, 6], [11, 3], [11, 7], [12, 8], [12, 2], [9, 5], [4, 6], [4, 7], [8, 8]].forEach(([c, r]) => { tipos[k(c, r)] = 'lama'; });   // ossos, esterco e restos do ninho
    const mapa = CC.criarMapa(16, 12, tipos);
    mapa.luz = (root.location && /escuro/.test(root.location.search)) ? 'escuro' : 'plena';
    const heróis = CC.grupoDemo(), pos = [[2, 5], [1, 6], [1, 4], [2, 7]];
    heróis.forEach((u, i) => { u.pos = pc(pos[i][0], pos[i][1]); });
    const m = CC.criarMonstro(mon('wyvern'), 'm1', pc(12, 5)); m.nome = 'Wyvern';
    return CC.ampliarMapa(new CC.Batalha(mapa, heróis.concat([m])), 21);
  };

  /* Quinto cenário: os esgotos, com dois Homens-rato (Convocação, Mudança de forma, Licantropia) e os Ratos Gigantes que eles chamam (Doença). */
  CC.batalhaEsgoto = function () {
    const tipos = {}, pc = (c, r) => ({ q: c - Math.floor(r / 2), r });
    const k = (c, r) => (c - Math.floor(r / 2)) + ',' + r;
    for (let r = 0; r < 12; r++) for (const c of [7, 8, 9]) if (r !== 2 && r !== 3 && r !== 8 && r !== 9) tipos[k(c, r)] = 'lama';   // canal de água suja, com duas passarelas de pedra batida
    [[4, 2], [4, 9], [5, 5], [5, 6], [11, 1], [11, 10], [12, 5], [12, 6], [13, 3], [13, 8], [2, 0], [2, 11]].forEach(([c, r]) => { tipos[k(c, r)] = 'pedra'; });   // pilares e entulho
    [[3, 4], [3, 7], [10, 5], [10, 6], [14, 5], [14, 6], [6, 1], [6, 10]].forEach(([c, r]) => { tipos[k(c, r)] = 'lama'; });   // poças de lodo
    const mapa = CC.criarMapa(16, 12, tipos);
    mapa.luz = (root.location && /escuro/.test(root.location.search)) ? 'escuro' : 'plena';
    const heróis = CC.grupoDemo(), pos = [[1, 5], [0, 6], [0, 4], [1, 7]];
    heróis.forEach((u, i) => { u.pos = pc(pos[i][0], pos[i][1]); });
    const inim = [];
    const add = (id, c, r, nome) => { const m = CC.criarMonstro(mon(id), 'm' + (inim.length + 1), pc(c, r)); if (nome) m.nome = nome; inim.push(m); };
    add('homem_rato', 13, 4, 'Homem-rato 1'); add('homem_rato', 13, 7, 'Homem-rato 2');
    const b = CC.ampliarMapa(new CC.Batalha(mapa, heróis.concat(inim)), 22);
    b.msg('Os Homens-rato são Amaldiçoados: só armas de prata ou magias os ferem. Os Ratos Gigantes que eles convocam são animais comuns.', 'info');
    return b;
  };

  /* ---------- Malditos goblinoides: três batalhas, a última com o Hobgoblin Líder ---------- */
  CC.batalhaGoblinoides = function (etapa) {
    const tipos = {};
    const pt = (c, r) => (c - Math.floor(r / 2)) + ',' + r;
    [[5, 2], [5, 3], [8, 6], [9, 6], [7, 7], [8, 1]].forEach(([c, r]) => { tipos[pt(c, r)] = 'pedra'; });
    [[6, 4], [7, 4], [6, 5], [7, 5]].forEach(([c, r]) => { tipos[pt(c, r)] = 'lama'; });
    const mapa = CC.criarMapa(14, 9, tipos);
    mapa.luz = 'plena';
    const pc = (c, r) => ({ q: c - Math.floor(r / 2), r });
    const herois = CC.grupoDemo();
    const pos = [[2, 4], [1, 5], [1, 3], [2, 6], [1, 7], [2, 2], [1, 1]];
    herois.forEach((u, i) => { u.pos = pc(pos[i % pos.length][0], pos[i % pos.length][1]); });
    const lugares = [[11, 4], [11, 2], [11, 6], [12, 3], [12, 5], [12, 7], [10, 3], [10, 5]];
    const grupos = [['goblin', 'goblin', 'goblin', 'goblin', 'goblin', 'goblin'],
      ['goblin', 'goblin', 'goblin', 'hobgoblin', 'goblin'],
      ['goblin', 'goblin', 'hobgoblin', 'worg', 'goblin'],
      ['hobgoblin', 'gnoll', 'gnoll', 'gnoll', 'hiena', 'hiena', 'goblin'],
      ['hobgoblin', 'hobgoblin', 'bugbear', 'worg', 'goblin'],
      ['worg', 'worg', 'bugbear', 'goblin', 'goblin', 'goblin'],
      ['hobgoblin_lider', 'hobgoblin', 'hobgoblin', 'bugbear', 'worg', 'goblin']][etapa];
    const cont = {}, tot = {}; grupos.forEach(g => { tot[g] = (tot[g] || 0) + 1; });
    const inim = grupos.map((id, i) => {
      const m = CC.criarMonstro(mon(id), 'm' + (i + 1), pc(lugares[i][0], lugares[i][1]));
      cont[id] = (cont[id] || 0) + 1; if (tot[id] > 1) m.nome = mon(id).nome + ' ' + cont[id];
      return m;
    });
    const b = CC.ampliarMapa(new CC.Batalha(mapa, herois.concat(inim)), 100 + etapa);
    b.msg(['Seis goblins esperam na trilha, em bando.', 'Quatro goblins e um hobgoblin guardam o posto avançado.', 'Três goblins, um hobgoblin e um worg fecham a passagem.', 'Um hobgoblin lidera três gnolls, duas hienas e um goblin.', 'Dois hobgoblins, um bugbear, um worg e um goblin vigiam o desfiladeiro.', 'Dois worgs, um bugbear e três goblins atacam o grupo no vau do rio.', 'No acampamento, o Hobgoblin Líder comanda a tropa: hobgoblins, um bugbear, um worg e um goblin.'][etapa], 'info');
    return b;
  };
  /* ---------- Noites do Terror: cinco batalhas para o nível 2 ou 3, a última com o Sacerdote negro ---------- */
  const NOITES = [
    { nome: 'A estrada', w: 16, h: 10,
      pedra: [[4, 1], [4, 2], [7, 2], [8, 2], [5, 7], [5, 8], [8, 7], [9, 7], [10, 3], [11, 8], [3, 4], [12, 1], [13, 5]],
      lama: [[6, 4], [7, 4], [6, 5], [7, 5], [10, 5], [10, 6], [2, 8]],
      grupo: ['lobo', 'lobo', 'lobo', 'lobo_atroz'], lugares: [[11, 4], [11, 6], [12, 3], [12, 7]],
      msg: 'Uivos cortam a noite na estrada. Três lobos e um lobo atroz cercam o grupo.' },
    { nome: 'O cemitério', w: 16, h: 10,
      pedra: [[4, 2], [4, 4], [4, 6], [4, 8], [6, 1], [6, 3], [6, 5], [6, 7], [8, 2], [8, 4], [8, 6], [8, 8], [10, 1], [10, 3], [10, 7], [10, 9], [12, 2], [12, 8]],
      lama: [[7, 4], [7, 5], [9, 5], [9, 6]],
      grupo: ['esqueleto', 'esqueleto', 'esqueleto', 'esqueleto', 'esqueleto', 'zumbi', 'zumbi'], lugares: [[11, 4], [11, 6], [12, 3], [12, 5], [12, 7], [13, 4], [13, 6]],
      msg: 'Entre as lápides, cinco esqueletos se levantam das covas. Dois zumbis se arrastam atrás deles.' },
    { nome: 'A capela abandonada', w: 14, h: 10, tesouro: true,
      pedra: [[4, 2], [5, 2], [6, 2], [4, 3], [5, 3], [4, 6], [5, 6], [4, 7], [5, 7], [6, 7], [8, 2], [9, 2], [8, 7], [9, 7], [11, 5], [11, 4]],
      lama: [],
      grupo: ['cultista', 'cultista', 'cultista', 'cultista', 'cultista', 'zumbi', 'zumbi', 'carnical'], lugares: [[10, 3], [10, 6], [11, 2], [11, 7], [12, 4], [12, 5], [9, 4], [9, 5]],
      msg: 'Na capela em ruínas, cinco cultistas recitam um rito profano. Dois zumbis guardam a nave e um carniçal espreita entre os bancos.' },
    { nome: 'A cripta', w: 14, h: 9,
      pedra: [[4, 1], [4, 2], [4, 6], [4, 7], [6, 3], [6, 4], [6, 5], [8, 1], [8, 2], [8, 6], [8, 7], [10, 3], [10, 5]],
      lama: [[5, 4], [7, 4]],
      grupo: ['carnical', 'carnical', 'esqueleto', 'esqueleto', 'esqueleto', 'zumbi'], lugares: [[9, 4], [9, 5], [11, 2], [11, 4], [11, 6], [12, 3]],
      msg: 'Na cripta, dois carniçais disputam o lugar com três esqueletos e um zumbi. Os carniçais são Amaldiçoados: só armas de prata ou magia os ferem. A Garra deles pode paralisar.' },
    { nome: 'O altar', w: 16, h: 11,
      pedra: [[4, 2], [4, 5], [4, 8], [7, 1], [7, 3], [7, 7], [7, 9], [10, 4], [11, 4], [10, 6], [11, 6], [13, 1], [13, 9]],
      lama: [],
      grupo: ['sacerdote_negro', 'cultista', 'cultista', 'esqueleto', 'esqueleto'], lugares: [[12, 5], [11, 3], [11, 7], [13, 4], [13, 6]],
      msg: 'Diante do altar, o Sacerdote negro ergue o símbolo profano. Dois cultistas e dois esqueletos o protegem. A Aura de medo atinge quem chegar perto.' }
  ];
  CC.batalhaNoitesTerror = function (etapa) {
    const N = NOITES[etapa], tipos = {};
    const pc = (c, r) => ({ q: c - Math.floor(r / 2), r });
    const kk = (c, r) => pc(c, r).q + ',' + pc(c, r).r;
    N.pedra.forEach(([c, r]) => { tipos[kk(c, r)] = 'pedra'; });
    N.lama.forEach(([c, r]) => { tipos[kk(c, r)] = 'lama'; });
    const mapa = CC.criarMapa(N.w, N.h, tipos);
    mapa.luz = 'plena';
    const herois = CC.grupoDemo();
    const pos = [[2, 4], [1, 5], [1, 3], [2, 6], [1, 7], [2, 2], [1, 1]];
    herois.forEach((u, i) => { u.pos = pc(pos[i % pos.length][0], pos[i % pos.length][1]); });
    const cont = {}, tot = {}; N.grupo.forEach(g => { tot[g] = (tot[g] || 0) + 1; });
    const inim = N.grupo.map((id, i) => {
      const m = CC.criarMonstro(mon(id), 'm' + (i + 1), pc(N.lugares[i][0], N.lugares[i][1]));
      cont[id] = (cont[id] || 0) + 1; if (tot[id] > 1) m.nome = mon(id).nome + ' ' + cont[id];
      return m;
    });
    const b = CC.ampliarMapa(new CC.Batalha(mapa, herois.concat(inim)), 200 + etapa);
    b.msg(N.msg, 'info');
    return b;
  };
  /* ---------- O predador do pântano: cinco batalhas para o nível 2 ou 3, a última com o Dragão Negro Filhote ---------- */
  const PANTANO = [
    { nome: 'A trilha', w: 16, h: 10,
      pedra: [[3, 1], [4, 7], [5, 3], [6, 8], [8, 1], [9, 8], [11, 2], [12, 7], [13, 4], [7, 5]],
      lama: [[5, 5], [6, 5], [6, 4], [8, 4], [9, 4], [9, 5], [10, 6], [10, 7], [4, 3], [12, 4], [12, 5]], agua: [[7, 8], [8, 8], [8, 9], [11, 0], [12, 0]],
      grupo: ['serpente_venenosa', 'serpente_venenosa', 'serpente_venenosa', 'serpente_venenosa', 'serpente_constritora'], lugares: [[7, 3], [8, 6], [9, 3], [10, 5], [11, 6]],
      msg: 'A trilha atravessa o brejo. Entre as raízes e a lama, quatro serpentes venenosas e uma serpente constritora esperam o grupo.' },
    { nome: 'A aldeia dos homens-lagarto', w: 16, h: 10,
      pedra: [[7, 2], [8, 2], [7, 7], [8, 7], [11, 3], [11, 4], [10, 6], [11, 6], [5, 5], [13, 1], [13, 8]],
      lama: [[4, 3], [4, 4], [6, 4], [6, 5], [9, 4], [9, 5]], agua: [[7, 4], [7, 5], [8, 4], [8, 5], [3, 7], [3, 8], [12, 5], [12, 4]],
      grupo: ['homem_lagarto', 'homem_lagarto', 'homem_lagarto', 'homem_lagarto'], lugares: [[10, 3], [10, 5], [12, 2], [12, 7]],
      msg: 'Os juncos escondem uma aldeia de lama e palha. Quatro homens-lagarto saem das cabanas com as garras à mostra.' },
    { nome: 'A lagoa', w: 16, h: 11, tesouro: true,
      pedra: [[4, 2], [4, 8], [7, 0], [8, 10], [12, 1], [13, 9], [14, 5]],
      lama: [[5, 4], [5, 6], [11, 3], [12, 6], [12, 4]], agua: [[6, 3], [7, 3], [8, 3], [6, 4], [7, 4], [8, 4], [9, 4], [6, 5], [7, 5], [8, 5], [9, 5], [10, 5], [6, 6], [7, 6], [8, 6], [9, 6], [7, 7], [8, 7], [9, 7], [10, 4], [10, 6], [9, 3]],
      grupo: ['crocodilo', 'crocodilo', 'sanguessuga_gigante', 'sanguessuga_gigante'], lugares: [[8, 4], [9, 6], [7, 5], [10, 5]],
      msg: 'Uma lagoa de água parada bloqueia o caminho. Dois crocodilos e duas sanguessugas gigantes espreitam sob a superfície.' },
    { nome: 'O charco dos sapos', w: 16, h: 10,
      pedra: [[4, 1], [5, 8], [8, 0], [9, 9], [12, 2], [13, 7], [7, 4]],
      lama: [[4, 4], [5, 4], [5, 5], [6, 6], [8, 3], [8, 4], [9, 5], [10, 4], [10, 5], [11, 6], [6, 2], [9, 7]], agua: [[11, 3], [12, 3], [12, 4], [7, 7], [8, 7], [13, 5]],
      grupo: ['sapo_gigante', 'sapo_gigante', 'sapo_gigante', 'serpente_venenosa', 'serpente_venenosa'], lugares: [[10, 3], [11, 6], [12, 5], [9, 8], [13, 3]],
      msg: 'O charco ferve de coaxares. Três sapos gigantes saltam da lama, com duas serpentes venenosas entre os juncos.' },
    { nome: 'O covil do dragão negro', w: 16, h: 11,
      pedra: [[5, 2], [5, 8], [7, 4], [7, 6], [9, 1], [9, 9], [10, 5], [13, 2], [13, 8], [14, 5]],
      lama: [[6, 5], [8, 5], [8, 2], [8, 8], [11, 3], [11, 7]], agua: [[9, 4], [9, 5], [9, 6], [10, 4], [10, 6], [12, 4], [12, 6], [4, 5], [4, 4]],
      grupo: ['dragao_negro_filhote', 'homem_lagarto', 'homem_lagarto'], lugares: [[12, 5], [11, 2], [11, 8]],
      msg: 'Entre ruínas encharcadas e ossos cobertos de vegetação, o Dragão Negro Filhote espera na água turva. Dois homens-lagarto o servem. O Sopro dele é de ácido.' }
  ];
  CC.batalhaPantano = function (etapa) {
    const N = PANTANO[etapa], tipos = {};
    const pc = (c, r) => ({ q: c - Math.floor(r / 2), r });
    const kk = (c, r) => pc(c, r).q + ',' + pc(c, r).r;
    N.agua.forEach(([c, r]) => { tipos[kk(c, r)] = 'agua'; });
    N.lama.forEach(([c, r]) => { tipos[kk(c, r)] = 'lama'; });
    N.pedra.forEach(([c, r]) => { tipos[kk(c, r)] = 'pedra'; });
    const mapa = CC.criarMapa(N.w, N.h, tipos);
    mapa.luz = 'plena';
    const herois = CC.grupoDemo();
    const pos = [[2, 4], [1, 5], [1, 3], [2, 6], [1, 7], [2, 2], [1, 1]];
    herois.forEach((u, i) => { u.pos = pc(pos[i % pos.length][0], pos[i % pos.length][1]); });
    const cont = {}, tot = {}; N.grupo.forEach(g => { tot[g] = (tot[g] || 0) + 1; });
    const inim = N.grupo.map((id, i) => {
      const m = CC.criarMonstro(mon(id), 'm' + (i + 1), pc(N.lugares[i][0], N.lugares[i][1]));
      cont[id] = (cont[id] || 0) + 1; if (tot[id] > 1) m.nome = mon(id).nome + ' ' + cont[id];
      return m;
    });
    const b = CC.ampliarMapa(new CC.Batalha(mapa, herois.concat(inim)), 300 + etapa, 'pantano');
    b.msg(N.msg, 'info');
    return b;
  };
  /* ---------- Bandidos na estrada: três batalhas para o nível 1 ou 2 ---------- */
  // Cão de guerra com a ficha do ajudante (PV 6, CA 12, +1, 1d6). Resistências 40 e Moral 50, como o ajudante; o XP é o do Salteador.
  PAPEIS.push({ id: 'cao_de_guerra', nome: 'Cão de guerra', grupo: 'Animais', tipo: 'Animal', tamanho: 'Médio', desl_m: 9, dv: 2, dado: 6, pv: 6, ca: 12, ataques: [{ nome: 'Mordida', n: 1, bonus: 1, alc_m: 1.5, dano: '1d6 Perfurante' }], res: { for: 40, ref: 40, von: 40 }, moral: 50, xp: 100, imunidades: 'Nenhuma.', habilidades: 'Nenhuma.', posses: 'Nenhuma.', encontro: '' });
  const BANDIDOS = [
    { pedra: [[4, 1], [5, 1], [4, 8], [5, 8], [8, 2], [8, 7], [10, 0], [10, 9], [13, 3], [13, 6]], lama: [[6, 4], [6, 5], [7, 4], [7, 5]],
      grupo: ['salteador', 'salteador', 'salteador', 'ladrao_de_guilda'], lugares: [[10, 3], [10, 6], [11, 4], [12, 5]],
      msg: 'Um tronco atravessado fecha a estrada. Três salteadores e um ladrão de guilda saem de trás das árvores.' },
    { pedra: [[5, 3], [5, 6], [7, 1], [7, 8], [9, 3], [9, 4], [9, 6], [12, 2], [12, 7]], lama: [[4, 4], [4, 5], [8, 5], [11, 5]],
      grupo: ['mercenario', 'cacador', 'ladrao_de_guilda'], lugares: [[10, 3], [13, 5], [11, 7]],
      msg: 'O posto dos bandidos fica numa ruína à beira da estrada: um mercenário, um caçador com arco longo e um ladrão de guilda.' },
    { pedra: [[5, 2], [6, 2], [5, 7], [6, 7], [8, 0], [8, 9], [11, 2], [11, 7], [14, 4], [14, 5]], lama: [[7, 4], [7, 5], [9, 2], [9, 7]],
      grupo: ['mercenario_veterano', 'cao_de_guerra', 'cao_de_guerra', 'cao_de_guerra', 'cao_de_guerra', 'cao_de_guerra', 'cao_de_guerra'], lugares: [[12, 5], [10, 3], [10, 4], [10, 5], [10, 6], [11, 4], [11, 5]],
      msg: 'No acampamento, o líder dos bandidos, um mercenário veterano, solta seis cães de guerra.' }
  ];
  CC.batalhaBandidos = function (etapa) {
    const N = BANDIDOS[etapa], tipos = {};
    const pc = (c, r) => ({ q: c - Math.floor(r / 2), r });
    const kk = (c, r) => pc(c, r).q + ',' + pc(c, r).r;
    N.lama.forEach(([c, r]) => { tipos[kk(c, r)] = 'lama'; });
    N.pedra.forEach(([c, r]) => { tipos[kk(c, r)] = 'pedra'; });
    const mapa = CC.criarMapa(16, 10, tipos);
    mapa.luz = 'plena';
    const herois = CC.grupoDemo();
    const pos = [[2, 4], [1, 5], [1, 3], [2, 6], [1, 7], [2, 2], [1, 1]];
    herois.forEach((u, i) => { u.pos = pc(pos[i % pos.length][0], pos[i % pos.length][1]); });
    const cont = {}, tot = {}; N.grupo.forEach(g => { tot[g] = (tot[g] || 0) + 1; });
    const inim = N.grupo.map((id, i) => {
      const m = CC.criarMonstro(mon(id), 'm' + (i + 1), pc(N.lugares[i][0], N.lugares[i][1]));
      cont[id] = (cont[id] || 0) + 1; if (tot[id] > 1) m.nome = mon(id).nome + ' ' + cont[id];
      if (id === 'mercenario_veterano') m.nome = 'Líder dos bandidos';
      return m;
    });
    const b = CC.ampliarMapa(new CC.Batalha(mapa, herois.concat(inim)), 400 + etapa);
    b.msg(N.msg, 'info');
    return b;
  };
  /* ---------- Perdidos na Floresta: cinco batalhas para o nível 2 ou 3, a última com a Dríade e os Centauros ---------- */
  const FLORESTA = [
    { nome: 'A mata fechada', w: 16, h: 10,
      pedra: [[4, 1], [5, 1], [4, 8], [6, 3], [7, 6], [7, 7], [9, 1], [9, 8], [12, 2], [13, 7]], lama: [[6, 6], [8, 3], [9, 5]], agua: [],
      grupo: ['formiga_gigante', 'formiga_gigante', 'formiga_gigante', 'formiga_gigante'], lugares: [[7, 0], [13, 3], [9, 9], [12, 7]],
      msg: 'A trilha desaparece entre as árvores, e o grupo está perdido. Quatro formigas gigantes surgem de pontos diferentes da mata.' },
    { nome: 'As teias', w: 16, h: 11,
      pedra: [[4, 2], [4, 8], [6, 0], [6, 10], [7, 4], [8, 8], [14, 1], [14, 9]], lama: [[6, 5], [7, 6], [8, 3], [9, 7]], agua: [],
      grupo: ['aranha_gigante', 'aranha_gigante', 'plantas_carnivoras'], lugares: [[12, 3], [12, 8], [10, 6]],
      msg: 'Fios grossos cobrem os galhos. Duas aranhas gigantes descem das copas, e uma planta carnívora se abre ao lado do caminho.' },
    { nome: 'O riacho', w: 16, h: 11,
      pedra: [[4, 1], [5, 9], [6, 2], [6, 3], [11, 1], [11, 9], [13, 5], [5, 5]], lama: [[7, 1], [7, 9], [9, 2], [9, 8]], agua: [[8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 7], [8, 8], [8, 9], [8, 10], [7, 4], [7, 7]],
      grupo: ['harpia', 'harpia', 'harpia', 'tigre'], lugares: [[12, 2], [11, 5], [12, 8], [3, 9]],
      flanco: { i: 3, col: 6, lin: 18 },   // o tigre embosca pela lateral do mapa ampliado
      msg: 'O grupo segue um riacho para se orientar. Três harpias cantam nos galhos, e um tigre salta do mato pelo flanco.' },
    { nome: 'As tocas', w: 16, h: 11, tesouro: 'A',
      pedra: [[4, 2], [4, 3], [4, 7], [4, 8], [8, 1], [8, 2], [8, 8], [8, 9], [14, 3], [14, 7], [13, 1], [13, 9]], lama: [[6, 4], [6, 5], [6, 6], [9, 5]], agua: [],
      grupo: ['urso_coruja', 'urso_coruja'], lugares: [[11, 3], [11, 7]],
      msg: 'Ossos e restos de acampamentos cercam duas tocas. Dois ursos-coruja defendem o território. Há pertences de viajantes na toca.' },
    { nome: 'O bosque da dríade', w: 16, h: 11,
      pedra: [[4, 1], [4, 9], [6, 3], [6, 7], [9, 0], [9, 10], [11, 2], [11, 8], [14, 3], [14, 7]], lama: [], agua: [[14, 4], [14, 5], [14, 6], [15, 5]],
      grupo: ['driade', 'centauro', 'centauro', 'centauro'], lugares: [[13, 5], [11, 4], [11, 6], [12, 9]],
      msg: 'Uma dríade sai do tronco de um carvalho antigo. “Vocês mataram os animais desta mata”, ela acusa. Três centauros baixam os piques.' }
  ];
  /* ---------- Montanhas Sanguinárias: cinco batalhas para o nível 4 ou 5, a última com a Wyvern ---------- */
  const MONTANHAS = [
    { nome: 'As minas infestadas', w: 16, h: 11,
      pedra: [[4, 1], [4, 2], [4, 8], [4, 9], [7, 3], [7, 4], [7, 6], [7, 7], [9, 1], [9, 9], [13, 2], [13, 8], [12, 5]], lama: [[6, 5], [8, 5]], agua: [],
      grupo: ['kobold', 'kobold', 'kobold', 'kobold', 'kobold', 'kobold', 'kobold', 'kobold', 'kobold', 'kobold', 'kobold', 'kobold'],
      lugares: [[10, 2], [10, 4], [10, 6], [10, 8], [11, 3], [11, 5], [11, 7], [12, 2], [12, 8], [13, 4], [13, 6], [14, 5]],
      msg: 'A velha mina no sopé da serra está tomada por kobolds. Uma dúzia deles guincha e arremessa azagaias. O chão esconde armadilhas.' },
    { nome: 'O desfiladeiro', w: 16, h: 10,
      pedra: [[3, 1], [4, 1], [5, 1], [6, 1], [7, 1], [8, 1], [9, 1], [10, 1], [11, 1], [12, 1], [3, 8], [4, 8], [5, 8], [6, 8], [7, 8], [8, 8], [9, 8], [10, 8], [11, 8], [12, 8], [8, 4]], lama: [[7, 5], [9, 3]], agua: [],
      grupo: ['troglodita', 'troglodita', 'troglodita', 'troglodita', 'troglodita', 'troglodita', 'troglodita', 'troglodita'],
      lugares: [[10, 3], [10, 5], [11, 4], [11, 6], [12, 3], [12, 5], [13, 2], [13, 7]],
      msg: 'A trilha se aperta entre paredões. Oito trogloditas surgem das fendas, e o fedor deles chega antes.' },
    { nome: 'O acampamento orc', w: 16, h: 11, tesouro: 'A',
      pedra: [[5, 2], [5, 8], [7, 1], [7, 9], [8, 4], [8, 6], [14, 2], [14, 8]], lama: [[10, 5], [11, 5], [6, 5]], agua: [],
      grupo: ['ogro', 'orc', 'orc', 'orc'], lugares: [[12, 5], [10, 2], [10, 8], [13, 3]],
      msg: 'Num platô, três orcs e um ogro dividem o saque das caravanas.' },
    { nome: 'A ponte de pedra', w: 16, h: 11,
      pedra: [[5, 0], [5, 1], [5, 9], [5, 10], [9, 2], [9, 8], [13, 1], [13, 9]], lama: [], agua: [[7, 0], [7, 1], [7, 2], [7, 3], [7, 7], [7, 8], [7, 9], [7, 10], [8, 0], [8, 1], [8, 3], [8, 7], [8, 9], [8, 10]],
      grupo: ['troll', 'troll'], lugares: [[11, 3], [11, 7]],
      msg: 'Uma torrente corta a subida, com uma única passagem de pedra. Dois trolls cobram o pedágio em carne. As feridas deles se fecham, salvo as de fogo e ácido.' },
    { nome: 'O ninho da wyvern', w: 17, h: 12,
      pedra: [[5, 1], [6, 2], [4, 9], [5, 10], [7, 11], [8, 1], [9, 10], [10, 0], [15, 2], [15, 9], [6, 5], [7, 6]], lama: [[11, 4], [11, 7], [10, 6], [14, 4], [14, 8]], agua: [],
      grupo: ['wyvern', 'kobold', 'kobold', 'kobold', 'kobold'], lugares: [[13, 6], [10, 2], [10, 9], [11, 3], [11, 8]],
      msg: 'No pico, entre ossos e escudos amassados, a wyvern se ergue. Quatro kobolds que a servem correm para defendê-la.' }
  ];
  /* ---------- Reabrindo o caminho alto: cinco batalhas para o nível 5 ou 6, a última com o Dragão Vermelho Jovem ---------- */
  const ALTO = [
    { nome: 'A estrada velha', w: 17, h: 11,
      pedra: [[4, 1], [5, 1], [4, 9], [5, 9], [7, 2], [7, 8], [9, 4], [9, 6], [11, 0], [11, 10], [15, 2], [15, 8]], lama: [[6, 5], [8, 5], [10, 5]], agua: [],
      grupo: ['hobgoblin', 'hobgoblin', 'hobgoblin', 'hobgoblin', 'worg', 'worg'],
      lugares: [[12, 3], [12, 7], [13, 4], [13, 6], [10, 2], [10, 8]],
      msg: 'Além do ninho, o calçamento da estrada antiga reaparece. Uma patrulha de hobgoblins o vigia, com dois worgs à frente.' },
    { nome: 'As estátuas do viaduto', w: 17, h: 11,
      pedra: [[4, 2], [4, 8], [6, 0], [6, 10], [8, 2], [8, 8], [10, 2], [10, 8], [12, 2], [12, 8]], lama: [], agua: [[7, 0], [7, 1], [9, 0], [9, 1], [7, 9], [7, 10], [9, 9], [9, 10]],
      grupo: ['gargula', 'gargula', 'gargula'], lugares: [[10, 4], [11, 7], [13, 5]],
      msg: 'Um viaduto cruza o desfiladeiro, ladeado por estátuas. Três delas abrem as asas: são gárgulas.' },
    { nome: 'Os paredões dos espinhos', w: 17, h: 12,
      pedra: [[5, 1], [5, 2], [5, 9], [5, 10], [8, 0], [8, 4], [8, 7], [8, 11], [11, 1], [11, 10], [14, 5], [14, 6]], lama: [[10, 5], [10, 6]], agua: [],
      grupo: ['manticora', 'manticora'], lugares: [[12, 3], [12, 8]],
      msg: 'Ossos e arreios cobrem a estrada entre dois paredões. Um casal de mantícoras arma as caudas e dispara espinhos.' },
    { nome: 'A torre do caminho alto', w: 17, h: 11, tesouro: 'B',
      pedra: [[5, 2], [5, 8], [7, 4], [7, 6], [10, 0], [10, 1], [10, 9], [10, 10], [14, 2], [14, 3], [14, 7], [14, 8]], lama: [], agua: [],
      grupo: ['gigante_da_colina', 'hobgoblin', 'hobgoblin'], lugares: [[12, 5], [11, 3], [11, 7]],
      msg: 'Uma torre de guarda em ruínas fecha a passagem. Um gigante da colina cobra pedágio ali, servido por dois hobgoblins, e arranca pedras da muralha para arremessar.' },
    { nome: 'O covil do dragão', w: 18, h: 13,
      pedra: [[5, 2], [5, 3], [5, 9], [5, 10], [8, 1], [8, 11], [9, 6], [10, 0], [10, 12], [16, 2], [16, 10], [6, 6]], lama: [], agua: [],
      grupo: ['dragao_vermelho_jovem'], lugares: [[13, 6]],
      msg: 'No alto do passo, a rocha está negra e vitrificada. Sobre um monte de moedas e cargas de caravanas, um dragão vermelho jovem ergue a cabeça. A estrada para o leste passa por ele.' }
  ];
  function montar(N, semente, tema, etapa) {
    const tipos = {};
    const pc = (c, r) => ({ q: c - Math.floor(r / 2), r });
    const kk = (c, r) => pc(c, r).q + ',' + pc(c, r).r;
    N.agua.forEach(([c, r]) => { tipos[kk(c, r)] = 'agua'; });
    N.lama.forEach(([c, r]) => { tipos[kk(c, r)] = 'lama'; });
    N.pedra.forEach(([c, r]) => { tipos[kk(c, r)] = 'pedra'; });
    const mapa = CC.criarMapa(N.w, N.h, tipos);
    mapa.luz = 'plena';
    const herois = CC.grupoDemo();
    const pos = [[2, 4], [1, 5], [1, 3], [2, 6], [1, 7], [2, 2], [1, 1]];
    herois.forEach((u, i) => { u.pos = pc(pos[i % pos.length][0], pos[i % pos.length][1]); });
    const cont = {}, tot = {}; N.grupo.forEach(g => { tot[g] = (tot[g] || 0) + 1; });
    const inim = N.grupo.map((id, i) => {
      const m = CC.criarMonstro(mon(id), 'm' + (i + 1), pc(N.lugares[i][0], N.lugares[i][1]));
      cont[id] = (cont[id] || 0) + 1; if (tot[id] > 1) m.nome = mon(id).nome + ' ' + cont[id];
      return m;
    });
    const b = CC.ampliarMapa(new CC.Batalha(mapa, herois.concat(inim)), semente + etapa, tema);
    if (N.flanco) {   // posição dada no mapa já ampliado, com o chão limpo ao redor
      const u = inim[N.flanco.i], alvo = pc(N.flanco.col, N.flanco.lin);
      u.pos = alvo;
      for (const [a, z] of [[0, 0], [1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]]) { const c = b.mapa.cel.get((alvo.q + a) + ',' + (alvo.r + z)); if (c) c.t = 'chao'; }
    }
    CC.abrirCaminho(b);   // rochas não podem encurralar as criaturas grandes
    b.msg(N.msg, 'info');
    return b;
  }
  CC.batalhaFloresta = function (etapa) {
    const b = montar(FLORESTA[etapa], 500, 'floresta', etapa);
    if (etapa === 4) {   // no covil, com a líder: Moral +10
      b.unidades.forEach(u => { if (!u.pj && u.moral !== null && u.moral !== undefined) u.moral += 10; });
    }
    return b;
  };
  CC.batalhaAlto = function (etapa) {
    const b = montar(ALTO[etapa], 700, 'montanha', etapa);
    if (etapa === 4) b.unidades.forEach(u => { if (!u.pj && u.moral !== null && u.moral !== undefined) u.moral += 10; });   // no covil, com o líder
    return b;
  };
  CC.batalhaMontanhas = function (etapa) {
    const b = montar(MONTANHAS[etapa], 600, 'montanha', etapa);
    if (etapa === 4) b.unidades.forEach(u => { if (!u.pj && u.moral !== null && u.moral !== undefined) u.moral += 10; });   // no covil, com a líder
    return b;
  };
  CC.AVENTURAS = [
    { id: 'teste_ogro', sexo: 'M', nome: 'Teste Ogro', resumo: 'Três goblins, dois orcs e um ogro num campo aberto com rochas e lama.', nova: () => CC.batalhaDemo() },
    { id: 'teste_basilisco', sexo: 'M', nome: 'Teste Basilisco', resumo: 'Um basilisco e quatro aranhas gigantes numa caverna. Teia, Veneno e Olhar petrificante.', nova: () => CC.batalhaBasilisco() },
    { id: 'teste_sucubo', sexo: 'M', nome: 'Teste Súcubo', resumo: 'Uma súcubo, dois cultistas, dois mercenários e três camponeses num salão de colunas. Enfeitiçar, Beijo, Mudança de forma e Voo.', nova: () => CC.batalhaSucubo() },
    { id: 'teste_wyvern', sexo: 'M', nome: 'Teste Wyvern', resumo: 'O covil de uma wyvern, criatura Enorme de sete hexágonos. Voo, Mordida, Ferrão com veneno Mortal.', nova: () => CC.batalhaWyvern() },
    { id: 'teste_esgoto', sexo: 'M', nome: 'Teste Esgoto', resumo: 'Dois Homens-rato nos esgotos, com Convocação de 2d6 Ratos Gigantes, Licantropia e Doença (Ferida podre). Amaldiçoados: só prata ou magia os ferem.', nova: () => CC.batalhaEsgoto() }
  ];
  // Cada ponto do mapa é uma aventura; cada batalha da lista é uma etapa, na ordem em que acontece.
  CC.PONTOS = [
    { id: 'floresta', nome: 'Perdidos na Floresta', x: 604.3, y: 354.6, nivel: '2 ou 3', tesouro: 'A',
      resumo: 'A leste do cemitério, a mata engole as trilhas. Sobreviva às feras e descubra quem comanda a floresta.',
      batalhas: [
        { id: 'fl1', nome: 'Batalha 1: A mata fechada', resumo: 'Quatro formigas gigantes.', nova: () => CC.batalhaFloresta(0) },
        { id: 'fl2', nome: 'Batalha 2: As teias', resumo: 'Duas aranhas gigantes e uma planta carnívora.', nova: () => CC.batalhaFloresta(1) },
        { id: 'fl3', nome: 'Batalha 3: O riacho', resumo: 'Três harpias e um tigre.', nova: () => CC.batalhaFloresta(2) },
        { id: 'fl4', nome: 'Batalha 4: As tocas', tesouro: 'A', resumo: 'Dois ursos-coruja. Há tesouro na toca.', nova: () => CC.batalhaFloresta(3) },
        { id: 'fl5', nome: 'Batalha 5: O bosque da dríade', resumo: 'Uma dríade e três centauros cobram os animais mortos.', nova: () => CC.batalhaFloresta(4) }
      ] },
    { id: 'alto', nome: 'Reabrindo o caminho alto', x: 618.6, y: 353.2, nivel: '5 ou 6', tesouro: 'C',
      resumo: 'A velha estrada de Allfrendfell para Oldtown segue pelas montanhas, tomada por criaturas malignas. Limpe o trecho seguinte.',
      batalhas: [
        { id: 'al1', nome: 'Batalha 1: A estrada velha', resumo: 'Quatro hobgoblins e dois worgs.', nova: () => CC.batalhaAlto(0) },
        { id: 'al2', nome: 'Batalha 2: As estátuas do viaduto', resumo: 'Três gárgulas.', nova: () => CC.batalhaAlto(1) },
        { id: 'al3', nome: 'Batalha 3: Os paredões dos espinhos', resumo: 'Duas mantícoras, que voam e disparam espinhos.', nova: () => CC.batalhaAlto(2) },
        { id: 'al4', nome: 'Batalha 4: A torre do caminho alto', tesouro: 'B', resumo: 'Um gigante da colina e dois hobgoblins. Há tesouro na torre.', nova: () => CC.batalhaAlto(3) },
        { id: 'al5', nome: 'Batalha 5: O covil do dragão', resumo: 'Um dragão vermelho jovem, com Sopro de fogo e Aura de medo.', nova: () => CC.batalhaAlto(4) }
      ] },
    { id: 'montanhas', nome: 'Montanhas Sanguinárias', x: 611.3, y: 351.3, nivel: '4 ou 5', tesouro: 'B',
      resumo: 'Kobolds descem das minas, e coisas piores os seguem. Suba a serra, da mina ao ninho no pico.',
      batalhas: [
        { id: 'mo1', nome: 'Batalha 1: As minas infestadas', resumo: 'Doze kobolds e as armadilhas deles.', nova: () => CC.batalhaMontanhas(0) },
        { id: 'mo2', nome: 'Batalha 2: O desfiladeiro', resumo: 'Oito trogloditas entre os paredões.', nova: () => CC.batalhaMontanhas(1) },
        { id: 'mo3', nome: 'Batalha 3: O acampamento orc', tesouro: 'A', resumo: 'Três orcs e um ogro. Há tesouro com eles.', nova: () => CC.batalhaMontanhas(2) },
        { id: 'mo4', nome: 'Batalha 4: A ponte de pedra', resumo: 'Dois trolls. Só fogo e ácido impedem a regeneração.', nova: () => CC.batalhaMontanhas(3) },
        { id: 'mo5', nome: 'Batalha 5: O ninho da wyvern', resumo: 'A Wyvern e quatro kobolds. O ferrão dela tem veneno Mortal.', nova: () => CC.batalhaMontanhas(4) }
      ] },
    { id: 'bandidos', nome: 'Bandidos na estrada', x: 601.2, y: 340.3, nivel: '1 ou 2', tesouro: 'A',
      resumo: 'Um bando assalta quem viaja para o norte. Vença as três batalhas para chegar ao líder e ao tesouro dele.',
      batalhas: [
        { id: 'ba1', nome: 'Batalha 1: A barreira', resumo: 'Três salteadores e um ladrão de guilda fecham a estrada.', nova: () => CC.batalhaBandidos(0) },
        { id: 'ba2', nome: 'Batalha 2: O posto na ruína', resumo: 'Um mercenário, um caçador e um ladrão de guilda.', nova: () => CC.batalhaBandidos(1) },
        { id: 'ba3', nome: 'Batalha 3: O acampamento', tesouro: 'A', resumo: 'O líder, um mercenário veterano, e seis cães de guerra. Há tesouro com eles.', nova: () => CC.batalhaBandidos(2) }
      ] },
    { id: 'goblinoides', nome: 'Malditos goblinoides', x: 596.4, y: 334.6, nivel: '1 ou 2', tesouro: 'A',
      resumo: 'Uma tropa de goblinoides saqueia a região. O Hobgoblin Líder a comanda.',
      batalhas: [
        { id: 'gb1', nome: 'Batalha 1: A trilha', resumo: 'Seis goblins emboscam o grupo na trilha, entre rochas e lama.', nova: () => CC.batalhaGoblinoides(0) },
        { id: 'gb2', nome: 'Batalha 2: O posto avançado', resumo: 'Quatro goblins e um hobgoblin guardam o posto avançado.', nova: () => CC.batalhaGoblinoides(1) },
        { id: 'gb3', nome: 'Batalha 3: A passagem', tesouro: 'A', resumo: 'Três goblins, um hobgoblin e um worg fecham a passagem. Há tesouro com eles.', nova: () => CC.batalhaGoblinoides(2) },
        { id: 'gb4', nome: 'Batalha 4: A clareira dos gnolls', resumo: 'Um hobgoblin lidera três gnolls, duas hienas e um goblin.', nova: () => CC.batalhaGoblinoides(3) },
        { id: 'gb5', nome: 'Batalha 5: O desfiladeiro', resumo: 'Dois hobgoblins, um bugbear, um worg e um goblin vigiam o desfiladeiro.', nova: () => CC.batalhaGoblinoides(4) },
        { id: 'gb6', nome: 'Batalha 6: O vau', resumo: 'Dois worgs, um bugbear e três goblins atacam o grupo no vau do rio.', nova: () => CC.batalhaGoblinoides(5) },
        { id: 'gb7', nome: 'Batalha 7: O acampamento', resumo: 'O Hobgoblin Líder, dois hobgoblins, um bugbear, um worg e um goblin defendem o acampamento.', nova: () => CC.batalhaGoblinoides(6) }
      ] },
    { id: 'terror', nome: 'Noites do Terror', x: 596.8, y: 354.6, nivel: '2 ou 3', tesouro: 'A',
      resumo: 'Os mortos deixam as covas e um culto profano ronda a região. Vença as cinco batalhas, da estrada ao altar do Sacerdote negro.',
      batalhas: [
        { id: 'nt1', nome: 'Batalha 1: A estrada', resumo: 'Três lobos e um lobo atroz atacam o grupo na estrada, à noite.', nova: () => CC.batalhaNoitesTerror(0) },
        { id: 'nt2', nome: 'Batalha 2: O cemitério', resumo: 'Cinco esqueletos e dois zumbis se erguem entre as lápides.', nova: () => CC.batalhaNoitesTerror(1) },
        { id: 'nt3', nome: 'Batalha 3: A capela abandonada', tesouro: 'A', resumo: 'Cinco cultistas, dois zumbis e um carniçal na capela em ruínas. O carniçal é Amaldiçoado: só prata ou magia o fere. Há tesouro com eles.', nova: () => CC.batalhaNoitesTerror(2) },
        { id: 'nt4', nome: 'Batalha 4: A cripta', resumo: 'Dois carniçais, três esqueletos e um zumbi. Os carniçais são Amaldiçoados e a Garra deles paralisa.', nova: () => CC.batalhaNoitesTerror(3) },
        { id: 'nt5', nome: 'Batalha 5: O altar', resumo: 'O Sacerdote negro, dois cultistas e dois esqueletos defendem o altar. Aura de medo e magia divina.', nova: () => CC.batalhaNoitesTerror(4) }
      ] },
    { id: 'pantano', nome: 'O predador do pântano', x: 598.8, y: 330, nivel: '2 ou 3', tesouro: 'A',
      resumo: 'Algo caça nos brejos do norte: cobras, homens-lagarto, crocodilos e sapos gigantes fogem de um predador maior. Siga o rastro até o covil.',
      batalhas: [
        { id: 'pa1', nome: 'Batalha 1: A trilha', resumo: 'Quatro serpentes venenosas e uma serpente constritora emboscam o grupo no brejo.', nova: () => CC.batalhaPantano(0) },
        { id: 'pa2', nome: 'Batalha 2: A aldeia dos homens-lagarto', resumo: 'Quatro homens-lagarto defendem a aldeia de lama e palha.', nova: () => CC.batalhaPantano(1) },
        { id: 'pa3', nome: 'Batalha 3: A lagoa', tesouro: 'A', resumo: 'Dois crocodilos e duas sanguessugas gigantes na lagoa. A água atrasa quem não nada. Há tesouro com eles.', nova: () => CC.batalhaPantano(2) },
        { id: 'pa4', nome: 'Batalha 4: O charco dos sapos', resumo: 'Três sapos gigantes e duas serpentes venenosas no charco.', nova: () => CC.batalhaPantano(3) },
        { id: 'pa5', nome: 'Batalha 5: O covil do dragão negro', resumo: 'O Dragão Negro Filhote e dois homens-lagarto. Sopro de ácido, magia inata e voo.', nova: () => CC.batalhaPantano(4) }
      ] }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
