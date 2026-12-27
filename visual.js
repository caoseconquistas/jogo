/* Imagens do jogo: criaturas animadas, retratos, itens e cenários. Só aparência, nenhuma regra. */
(function () {
  'use strict';
  const CC = window.CC, A = window.ARTE || { spr: {}, pred: {}, proj: {}, pedra: null };
  const imgs = {}, U = s => (window.PACOTE || {})[s] || s;   // a edição para celular embute parte das imagens em PACOTE
  // Devolve a imagem quando ela já está pronta; antes disso, pede o arquivo e devolve null.
  function img(src) {
    let i = imgs[src];
    if (!i) { i = imgs[src] = new Image(); i.onload = () => { i.pronta = true; }; i.onerror = () => { i.falhou = true; }; i.src = U(src); }
    return i;
  }
  const carregar = src => new Promise(res => { const i = img(src); if (i.pronta || i.falhou) return res(i); const f = () => res(i); i.addEventListener('load', f, { once: true }); i.addEventListener('error', f, { once: true }); });

  /* ---------- qual modelo desenha cada criatura: [modelo, filtro de cor] ---------- */
  const M = {
    worg: ['worg', 'brightness(1.5)'], lobo_do_inverno: 'lobo_inverno', leucrotta: 'hiena', cao_infernal: 'caoinfernal', cao_intermitente: ['cao', 'hue-rotate(20deg) saturate(1.6)'], cao_de_guerra: 'cao',
    rinoceronte: 'rino', triceratops: 'rino', trice_ratops: 'rino', tiranos_sauro: 'dino', veloci_raptor: ['dino', 'hue-rotate(40deg)'], estegos_sauro: ['bulette', 'hue-rotate(60deg)'], elasmos_sauro: 'serpente_mar', pterano_donte: ['estirge', 'saturate(.5) brightness(1.2)'],
    lagarto_gigante: 'lagarto', salamandra_gigante: ['lagarto', 'hue-rotate(-60deg) saturate(1.4)'], tartaruga_gigante: 'tartaruga', sapo_gigante: 'sapo', sanguessuga_gigante: 'sanguessuga', serpente_venenosa: 'cobra', serpente_cuspidora: ['cobra', 'hue-rotate(50deg)'], serpente_constritora: 'constritora', serpente_marinha_gigante: 'serpente_mar', anfisbena: ['cobra', 'hue-rotate(-40deg)'],
    aranha_gigante: 'aranha', aranha_de_emboscada: ['aranha', 'sepia(.6) brightness(1.1)'], aranha_colossal: ['aranha', 'brightness(.8)'], aranha_de_fase: 'aranha_fase', escorpiao_gigante: 'escorpiao', centopeia_gigante: 'centopeia', besouro_gigante: 'besouro', formiga_gigante: 'formiga', enxame_de_insetos: 'enxame', enxame_de_morcegos: 'morcego', remorhaz: ['centopeia', 'hue-rotate(170deg) saturate(1.3)'],
    rato_gigante: 'rato', aguia_gigante: 'aguia', roca: ['aguia', 'brightness(.85)'], fenix: ['aguia', 'sepia(.7) saturate(5) hue-rotate(-25deg)'], hipogrifo: ['grifo', 'saturate(.6)'], baleia: ['tubarao', 'hue-rotate(20deg) brightness(.8)'], polvo_gigante: 'polvo', lula_gigante: ['polvo', 'hue-rotate(-50deg)'], kraken: ['polvo', 'brightness(.75) saturate(1.3)'], cardume_de_piranhas: ['tubarao', 'saturate(1.6)'], ixitxachitl: ['tubarao', 'hue-rotate(-40deg)'], caranguejo_gigante: 'caranguejo',
    svirfneblin: ['mineiro', ''], gibberling: ['goblin', 'saturate(.35) brightness(.85)'], tritao: ['sahuagin', 'hue-rotate(60deg)'], merman: ['sahuagin', 'hue-rotate(90deg) saturate(.8)'], selkie: 'driade', brownie: ['sprite', 'sepia(.6)'], leprechaun: ['sprite', 'hue-rotate(40deg)'], nixie: ['pixie', 'hue-rotate(120deg)'], ninfa: ['driade', 'saturate(.8) brightness(1.15)'],
    ciclope: ['ettin1', ''], gigante_da_colina: 'gigante_colina', gigante_da_pedra: ['gigante_colina', 'grayscale(.85) brightness(.95)'], gigante_do_gelo: 'gigante_gelo', gigante_do_fogo: 'gigante_fogo', gigante_das_nuvens: ['gigante_gelo', 'brightness(1.15) saturate(.7)'], gigante_da_tempestade: ['gigante_gelo', 'hue-rotate(40deg) brightness(.85)'],
    lagarto_de_fogo: 'lagartofogo', troll_do_deserto: ['troll', 'sepia(.75) saturate(1.2)'], monticulo_ambulante: 'planta', plantas_carnivoras: ['planta', 'hue-rotate(-40deg) saturate(1.3)'], mofo_marrom: ['fungo', 'sepia(.8) brightness(.8)'], gritador: ['fungo', 'saturate(.5)'], fungo_violeta: ['fungo', 'hue-rotate(260deg) saturate(1.4)'], arvore_ambulante: 'arvore', kelpie: ['cavalo', 'hue-rotate(90deg) saturate(1.5)'], hipocampo: ['cavalo', 'hue-rotate(160deg) saturate(1.4)'], naga_d_agua: ['constritora', 'hue-rotate(110deg)'], couatl: ['constritora', 'hue-rotate(60deg) saturate(1.8) brightness(1.2)'],
    gorgon: ['touro', 'grayscale(.8) brightness(.9)'], catoblepas: ['touro', 'hue-rotate(50deg)'], quimera: 'manticora', esfinge: ['manticora', 'brightness(1.15)'], urso_coruja: 'ursocoruja', verme_purpura: 'verme', manto_sombrio: ['estirge', 'brightness(.5)'], mimico: 'mimico', monstro_da_ferrugem: 'ferrugem', otyugh: ['roper', 'hue-rotate(40deg)'], pescador_das_cavernas: 'pescador', perfurador: ['roper', 'grayscale(.7)'],
    cubo_gelatinoso: 'gelatina', gelatina_ocre: ['gelatina', 'sepia(1) saturate(3)'], gosma_cinzenta: ['gelatina', 'grayscale(1)'], lodo_verde: ['gelatina', 'hue-rotate(-60deg) saturate(1.5)'], pudim_negro: ['gelatina', 'grayscale(1) brightness(.35)'],
    doppelganger: ['zumbi', 'grayscale(.9) brightness(1.4)'], bruxa_verde: 'bruxa', annis: ['bruxa', 'hue-rotate(160deg)'], bruxa_do_mar: ['bruxa', 'hue-rotate(90deg)'], espectro: ['aparicao', 'hue-rotate(60deg)'], fantasma: 'poltergeist', banshee: ['aparicao', 'brightness(1.35) saturate(.6)'], cavaleiro_da_morte: 'cavaleiro_morte',
    elemental_do_ar: 'elar', elemental_da_terra: 'elterra', elemental_do_fogo: 'elfogo', elemental_da_agua: 'elagua', predador_invisivel: ['elar', 'opacity(.6)'], djinni: 'genio', efreeti: ['genio', 'hue-rotate(160deg) saturate(1.6)'], dao: ['genio', 'sepia(.8)'], marid: ['genio', 'hue-rotate(-30deg) brightness(.9)'],
    manes: ['zumbi', 'hue-rotate(-70deg) saturate(1.4)'], quasit: ['imp', 'hue-rotate(110deg)'], vrock: ['harpia', 'saturate(.5) brightness(.8)'], marilith: ['lamia', 'hue-rotate(-20deg) saturate(1.4)'], balor: ['demonio', 'saturate(1.5) brightness(.9)'], lemure: ['ghast', 'hue-rotate(-60deg)'], barbazu: ['demonio', 'hue-rotate(90deg)'], erinyes: ['sucubo', 'brightness(1.12) saturate(.8)'], cornugon: ['demonio', 'hue-rotate(40deg) brightness(.85)'], pit_fiend: ['demonio', 'saturate(1.8)'],
    deva_movanico: 'anjo', deva_monadico: ['anjo', 'hue-rotate(20deg)'], deva_astral: ['anjo', 'hue-rotate(60deg)'], planetar: ['anjo', 'hue-rotate(90deg)'], solar: ['anjo', 'brightness(1.15)'], golem_de_carne: 'golem_carne', golem_de_argila: ['golem', ''], golem_de_pedra: 'golem_pedra', golem_de_ferro: 'golem_ferro', homunculo: ['imp', 'sepia(.7)'], armadura_animada: 'armadura',
    pescador: 'campones', sargento_guarda: 'veterano', mercenario_veterano: 'veterano', cavaleiro_errante: ['veterano', 'brightness(1.15)'], nomade_do_deserto: 'nomade', ladrao_de_guilda: 'ladrao', saltimbanco: ['campones', 'hue-rotate(150deg) saturate(1.6)'], cobrador_de_impostos: 'mercador', peregrino: ['campones', 'grayscale(.4)'], inquisidor: ['sacerdote', 'hue-rotate(20deg)'], sacerdote_negro: 'sacerdote', mago_errante: 'mago', necromante: ['mago', 'hue-rotate(60deg) brightness(.8)'],
    patrulheiro_elfico: 'elfo_m', mago_elfico: 'meioelfo_m', guardiao_elfico: 'elfo_f', guerreiro_anao: 'anao_m', mineiro_anao: 'anao_m', clerigo_anao: 'anao_f', capitao_anao: 'anao_m', artifice_gnomo: 'gnomo_m', ilusionista_gnomo: 'gnomo_f'
  };
  M.svirfneblin = ['gnomo_m', 'grayscale(.7)']; M.ciclope = 'gigante_colina'; M.mimico = 'mimico';
  const DRG = { vermelho: 'dragao_verm', azul: 'dragao_azul', verde: 'dragao_verde', negro: 'dragao_negro', branco: 'dragao_branco', dourado: 'dragao_ouro', bronze: 'dragao_bronze', prata: ['dragao_branco', 'grayscale(.8) brightness(.9)'], latao: ['dragao_bronze', 'hue-rotate(15deg) brightness(1.2)'], cobre: ['dragao_bronze', 'hue-rotate(-18deg) saturate(1.4)'] };
  // Sem modelo próprio, vale o do ícone que a criatura já usava.
  const DINO = { tiranossauro: 'tiranos_sauro', velociraptor: 'veloci_raptor', triceratops: 'trice_ratops', estegossauro: 'estegos_sauro', elasmossauro: 'elasmos_sauro', pteranodonte: 'pterano_donte' };   // nome corrente -> id da ficha
  const POR_ICONE = { dragao: 'dragao_verm', cavaleiromorte: 'cavaleiro_morte', carnical: 'carnical', fantasma: 'poltergeist', lican: 'lobisomem', reptil: 'homem_lagarto', tritao: 'sahuagin', gigante: 'gigante_colina', fada: 'pixie', cavaloalado: 'pegaso', bandido: 'salteador', felino: 'leao', elefante: 'elefante', inseto: 'besouro', ave: 'ave', macaco: 'yeti', peixe: 'tubarao', serpentemar: 'serpente_mar', tentaculo: 'roper', cao: 'cao', monstro: 'demonio', ajudante: 'guarda', armadura: 'armadura' };
  const cacheM = {};
  const feito = v => Array.isArray(v) ? v : [v, ''];
  function porId(id, nome) {
    const k = (id || '') + '|' + (nome || ''); if (cacheM[k]) return cacheM[k];
    let v = null; const i = String(id || '');
    if (i && M[i]) v = M[i]; else if (i && A.spr[i]) v = i;
    if (!v) { const d = /drag[aã]o[ _]([a-z]+)/i.exec((i + ' ' + (nome || '')).replace(/latão/ig, 'latao')); if (d && DRG[d[1].toLowerCase()]) v = DRG[d[1].toLowerCase()]; }
    if (!v && nome) { const n0 = nome.toLowerCase().replace(/\s*\d+$/, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]+/g, '_'); const n = DINO[n0] || n0; v = M[n] || (A.spr[n] ? n : null); }
    if (!v) { const ic = CC.iconeNome(nome || i, i || undefined).replace(/^m_/, ''); v = A.spr[ic] ? ic : POR_ICONE[ic] || 'goblin'; }
    v = feito(v); if (!A.spr[v[0]]) { const ic = CC.iconeNome(nome || i, i || undefined).replace(/^m_/, ''); v = [A.spr[ic] ? ic : A.spr[POR_ICONE[ic]] ? POR_ICONE[ic] : null, v[1]]; }
    return cacheM[k] = v;
  }
  const heroi = (classe, sexo) => classe + (sexo === 'F' ? '_f' : '_m');
  // Cada classe e sexo tem duas aparências; companheiros iguais recebem uma de cada. A escolha fica gravada com o personagem.
  function heroiE(e) {
    const b = heroi(e.classe, e.sexo); if (!A.spr[b + '2']) return b;
    if (e.aparencia2 === undefined) { const n = [0, 0]; for (const x of CC.ELENCO) if (x !== e && x.classe === e.classe && x.sexo === e.sexo && x.aparencia2 !== undefined) n[x.aparencia2 ? 1 : 0]++; e.aparencia2 = n[1] < n[0]; }
    return e.aparencia2 ? b + '2' : b;
  }
  // Ajudantes: o corpo segue o nome de quem foi contratado.
  const NOMES_F = /^(Maren|Gude|Lise|Oda|Nilda|Sela|Ivete|Pia|Berta)\b/;
  const ajudante = (t, nome) => t === 'servo_embalsamado' ? ['mumia', ''] : /servo/.test(t) ? ['zumbi', ''] : t === 'animal' ? ['lobo', ''] : t === 'cao' ? ['cao', ''] : [(/^(carregador|guia|soldado|besteiro)$/.test(t) ? t : 'soldado') + (NOMES_F.test(nome || '') ? '_f' : '_m'), ''];
  function modeloDe(u) {
    if (u.temporario) return u.ilusao ? [heroi(u.imagem || 'guerreiro', u.sexo), 'saturate(.7) opacity(.85)'] : porId(u.monstroId, u.nome);
    if (u.ajudante) return ajudante((u.ficha && u.ficha.tipo) || u.ajudante.tipo || '', u.nome);
    if (u.forma) return porId(null, u.forma.nome);
    if (u.pj && CC.CLASSES[u.classe]) { const e = u.elenco || CC.ELENCO.find(x => x.id === u.id); return [e && e.classe === u.classe ? heroiE(e) : heroi(u.classe, (e && e.sexo) || u.sexo), '']; }
    if (u.hab && u.hab.sucubo && u.aparencia === 'humana') return ['driade', ''];
    return porId(u.monstroId, u.nome);
  }

  /* ---------- folhas de quadros ---------- */
  const tintas = {}, limpar = () => { for (const k in tintas) delete tintas[k]; };
  function folha(m, filtro) {   // imagem do modelo, já com o filtro de cor aplicado uma única vez
    const i = img('arte/spr/' + m + '.webp'); if (!i.pronta) return i.falhou ? false : null;
    if (!filtro) return i;
    const k = m + filtro; if (tintas[k]) return tintas[k];
    const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.filter = filtro; g.drawImage(i, 0, 0); return tintas[k] = c;
  }
  const ALVO = { 'Minúsculo': [.5, .9], 'Pequeno': [.95, 1.75], 'Médio': [1.45, 2.9], 'Grande': [2.5, 3.9], 'Enorme': [4.0, 5.4], 'Colossal': [5.8, 7.4] };
  const esc = {};
  function escala(m, tam) {   // metros do modelo -> metros na mesa, conforme a categoria de tamanho
    const k = m + tam; if (esc[k]) return esc[k];
    const J = A.spr[m], p = J.p[0], d = Math.max(p[2], p[3]) / J.e, a = ALVO[tam] || ALVO['Médio'];
    return esc[k] = d < a[0] ? a[0] / d : d > a[1] ? a[1] / d : 1;
  }
  const T = document.createElement('canvas'), tg = T.getContext('2d');
  /* Desenha um quadro com os pés em (x, y). o: {an, f, dir, costas, clarao, pedra, alfa}. Devolve a altura desenhada, ou 0 se a imagem ainda não chegou. */
  function quadro(cx, m, filtro, tam, x, y, ppm, o) {
    const J = A.spr[m], fl = folha(m, filtro); if (!J || !fl) return fl === false ? -1 : 0;
    let an = o.an || 'p', L = o.costas && J['v' + an] || J[an], cair = false;
    if (!L) { if (an === 'm') cair = true; L = o.costas && J.vp || J.p; }
    const q = L[Math.max(0, Math.min(L.length - 1, o.f || 0))], k = ppm * escala(m, tam) / J.e, w = q[2] * k, h = q[3] * k;
    cx.save(); cx.translate(x, y); if (o.dir < 0) cx.scale(-1, 1);
    if (cair) { cx.translate(h * .1, 0); cx.rotate(1.45); cx.scale(.9, .78); cx.translate(0, h * .28); }
    let src = fl, sx = q[0], sy = q[1];
    if (o.clarao || o.pedra || cair) {
      T.width = q[2]; T.height = q[3]; tg.globalCompositeOperation = 'source-over'; if (o.pedra) tg.filter = 'grayscale(1) contrast(.85) brightness(1.1)'; else if (cair) tg.filter = 'brightness(.62) saturate(.7)'; else tg.filter = 'none';
      tg.drawImage(fl, q[0], q[1], q[2], q[3], 0, 0, q[2], q[3]); tg.filter = 'none';
      if (o.clarao) { tg.globalCompositeOperation = 'source-atop'; tg.fillStyle = 'rgba(255,240,225,.72)'; tg.fillRect(0, 0, q[2], q[3]); }
      src = T; sx = sy = 0;
    }
    if (o.alfa !== undefined) cx.globalAlpha *= o.alfa;
    cx.drawImage(src, sx, sy, q[2], q[3], -q[4] * k, -q[5] * k, w, h);
    cx.restore();
    return q[5] * k;
  }
  /* ---------- imagens para as telas em HTML ---------- */
  const svgDe = k => CC.svg(k);
  const ret = (m, filtro, icone) => m ? '<img class="ret-img" draggable="false" alt="" src="' + U('arte/ret/' + m + '.webp') + '"' + (filtro ? ' style="filter:' + filtro + '"' : '') + ' onerror="this.replaceWith(CC.VIS.troca(\'' + icone + '\'))">' : svgDe(icone);
  const retratoU = u => { const v = modeloDe(u); return ret(v[0], v[1], CC.iconeDe(u)); };
  const retratoE = e => ret(heroiE(e), '', 'c_' + e.classe);
  function troca(k) { const d = document.createElement('span'); d.innerHTML = svgDe(k); return d.firstChild; }
  // figura de corpo inteiro (quadro parado) num <canvas> para as telas de cidade
  function figura(m, alt, o) {
    const c = document.createElement('canvas'), J = A.spr[m]; if (!J) return c; o = o || {};
    const q = J.p[0], dpr = Math.min(2, window.devicePixelRatio || 1); const k = alt / q[3];
    c.width = q[2] * k * dpr; c.height = alt * dpr; c.style.width = q[2] * k + 'px'; c.style.height = alt + 'px'; c.className = 'figura';
    carregar('arte/spr/' + m + '.webp').then(i => { if (i.falhou) return; const g = c.getContext('2d'); if (o.dir < 0) { g.translate(c.width, 0); g.scale(-1, 1); } g.imageSmoothingQuality = 'high'; g.drawImage(i, q[0], q[1], q[2], q[3], 0, 0, c.width, c.height); });
    return c;
  }
  const alturaM = m => { const J = A.spr[m]; return J ? J.p[0][3] / J.e : 1.8; };

  /* ---------- item -> ilustração ---------- */
  const ITENS = A.itens || [];
  function itemImg(id) {
    const p = String(id).split(':'), t = p[0]; let b = (p[1] || '').split('~')[0]; const enc = String(id).includes('~x') || t === 'M';
    if (t === 'S' || t === 'W') return 'pergaminho';
    const direto = t + '_' + b; if (ITENS.includes(direto)) return direto;
    let n = ''; try { n = CC.itemInfo(id).d.nome.toLowerCase(); } catch (e) { }
    let tipo = ''; try { const e = CC.encDe(id); tipo = (e && (e.tipo || '')) + ' ' + (e && e.base || ''); } catch (e) { }
    n += ' ' + tipo;
    const R = [[/anel/, 'anel'], [/varinha/, 'varinha'], [/cajado|bast[aã]o/, 'cajado'], [/amuleto|colar|medalh|broche|talism|s[ií]mbolo|estrela|olho/, 'amuleto'], [/botas|sand[aá]li/, 'botas'], [/elmo|capacete|coroa|tiara|chap[eé]u/, 'elmo'], [/luvas|manopla|braçad|bracelete/, 'luvas'], [/cinto|cintur/, 'cinto'], [/manto|capa|robe|t[uú]nica/, 'manto'], [/estatueta|figura/, 'estatueta'], [/livro|tomo|manual|grim/, 'livro'], [/mochila|bolsa|saco/, 'mochila3'], [/gema|pedra|p[eé]rola|orbe|cristal|dado/, 'gema'], [/corda/, 'O_kit_escalada'], [/alaúde|flauta|trompa|harpa|instrumento/, 'O_instrumento'],
      [/adaga|punhal/, 'A_adaga'], [/cimitarra/, 'A_cimitarra'], [/espada longa/, 'A_espada_longa'], [/espada curta/, 'A_espada_curta'], [/montante/, 'A_montante'], [/espada|l[aâ]mina/, 'A_espada_bastarda'], [/machad/, 'A_machado_batalha'], [/martelo|marreta/, 'A_martelo_guerra'], [/ma[cç]a|mangual/, 'A_maca'], [/arco/, 'A_arco_longo'], [/besta/, 'A_besta_leve'], [/funda/, 'A_funda'], [/lan[cç]a|azagaia|tridente|pique/, 'A_azagaia'], [/alabarda/, 'A_alabarda'], [/bord[aã]o/, 'A_bordao'],
      [/pav[eê]s/, 'E_paves'], [/broquel/, 'E_broquel'], [/escudo/, 'E_guerra'], [/meia/, 'R_meia'], [/brigantina/, 'R_brigantina'], [/cota/, 'R_cota'], [/camis[aã]o|malha/, 'R_camisao'], [/gib[aã]o/, 'R_gibao'], [/armadura|couro|couraça/, 'R_couro'], [/po[cç][aã]o|elixir|[oó]leo|frasco/, 'P_gota'], [/tapete/, 'O_mapa'], [/lampi|lanterna/, 'O_lampiao'], [/jarro/, 'O_jarro']];
    const a = R.find(x => x[0].test(n)); return a ? a[1] : 'amuleto';
  }
  const itemHTML = (id, cls) => { const x = String(id); return '<img draggable="false" alt="" class="it-img' + (cls ? ' ' + cls : '') + (/~q?p/.test(x) ? ' prata' : '') + '" src="' + U('arte/itens/' + itemImg(id) + '.webp') + '">'; };

  CC.VIS = { A, U, limpar, img, carregar, modeloDe, porId, heroi, heroiE, ajudante, folha, escala, quadro, retratoU, retratoE, ret, troca, figura, alturaM, itemImg, itemHTML };
})();
