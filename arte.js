/* Escolha dos ícones por classe, criatura e condição, e funções para desenhá-los no canvas e no HTML. Não contém regras. */
(function () {
  'use strict';
  const CC = window.CC, ICO = CC.ICO;

  // A primeira expressão que casar com o nome ou o identificador da criatura decide o ícone.
  const CRIATURAS = [
    [/drag[aã]o/, 'dragao'], [/wyvern/, 'wyvern'], [/hidra/, 'hidra'], [/quimera|mant[ií]cora|leucrotta/, 'quimera'], [/minotauro/, 'minotauro'], [/harpia/, 'harpia'], [/g[aá]rgula/, 'gargula'], [/medusa|l[aâ]mia|naga/, 'medusa'], [/basilisco|cocatriz|anfisbena/, 'basilisco'],
    [/grifo|hipogrifo/, 'grifo'], [/p[eé]gaso|hipocampo/, 'cavaloalado'], [/unic[oó]rnio/, 'unicornio'], [/f[eê]nix/, 'fenix'], [/esfinge/, 'esfinge'],
    [/esqueleto|skeleton/, 'esqueleto'], [/zumbi/, 'zumbi'], [/carni[cç]al|ghast|wight/, 'carnical'], [/m[uú]mia/, 'mumia'], [/vampiro/, 'vampiro'], [/cavaleiro da morte/, 'cavaleiromorte'], [/apari|espectro|sombra|fantasma|banshee|poltergeist/, 'fantasma'], [/lich/, 'lich'],
    [/s[uú]cubo|erinyes|marilith/, 'sucubo'], [/imp\b|quasit|lemure|manes/, 'imp'], [/balor|vrock|barbazu|cornugon|pit fiend|efreet|dao\b/, 'demonio'], [/deva|planetar|solar|couatl/, 'anjo'], [/djinni|marid|predador invis/, 'genio'],
    [/elemental do ar/, 'elar'], [/elemental da terra/, 'elterra'], [/elemental do fogo/, 'elfogo'], [/elemental da [aá]gua/, 'elagua'], [/golem|hom[uú]nculo/, 'golem'], [/armadura animada/, 'armadura'],
    [/necromante|mago/, 'mago'], [/sacerdote|inquisidor/, 'sacerdote'], [/cultista/, 'cultista'], [/bruxa|annis|hag/, 'bruxa'], [/homem-rato|homem_rato/, 'rato'], [/lobisomem|homem-urso|homem-tigre|homem-javali/, 'lican'],
    [/kobold|goblin|gibberling/, 'goblin'], [/hobgoblin|^orc|meio-orc/, 'orc'], [/bugbear|troll|scrag/, 'bugbear'], [/gnoll/, 'gnoll'], [/troglodita|homem-lagarto|grimlock|quaggoth/, 'reptil'], [/sahuagin|trit[aã]o|merman|merrow|nixie|selkie/, 'tritao'], [/ogro|ettin/, 'ogro'], [/gigante (da|do|das)|ciclope/, 'gigante'],
    [/pixie|sprite|grig|brownie|leprechaun/, 'fada'], [/dr[ií]ade|ninfa/, 'driade'], [/s[aá]tiro/, 'satiro'], [/centauro/, 'centauro'],
    [/campon|pescador ou|lenhador|peregrino|saltimbanco|campones/, 'campones'], [/mercador|cobrador/, 'mercador'], [/guarda|sargento|cavaleiro|mercen|mercenario|hobgoblin/, 'guarda'], [/salteador|ladr[aã]o|assassino|escravagista/, 'bandido'], [/ca[cç]ador/, 'cacador'], [/b[aá]rbaro|n[oô]made/, 'barbaro'], [/pirata/, 'pirata'],
    [/c[aã]o infernal/, 'caoinfernal'], [/c[aã]o|hiena|cao_de/, 'cao'], [/lobo|worg/, 'lobo'], [/tigre/, 'tigre'], [/le[aã]o/, 'felino'], [/urso/, 'urso'], [/javali/, 'javali'], [/touro|gorgon|catoblepas/, 'touro'], [/cavalo|kelpie/, 'cavalo'], [/elefante/, 'elefante'], [/rinoceronte|bulette/, 'rino'],
    [/ssauro|-sauro|raptor|r[aá]tops|d[aá]ctilo|donte/, 'dino'], [/crocodilo|remorhaz/, 'crocodilo'], [/lagarto|salamandra/, 'lagarto'], [/tartaruga/, 'tartaruga'], [/sapo/, 'sapo'], [/sanguessuga/, 'sanguessuga'], [/serpente marinha/, 'serpentemar'], [/serpente|cobra/, 'cobra'],
    [/aranha/, 'aranha'], [/escorpi/, 'escorpiao'], [/enxame de morcegos|morcego|estirge/, 'morcego'], [/enxame/, 'enxame'], [/centopeia|besouro|formiga|ankheg/, 'inseto'], [/rato/, 'rato'], [/[aá]guia|roca|abutre/, 'aguia'], [/urso-coruja|coruja|corvo/, 'ave'], [/gorila|macaco|yeti/, 'macaco'],
    [/tubar/, 'tubarao'], [/polvo|lula|kraken/, 'polvo'], [/caranguejo/, 'caranguejo'], [/peixe|enguia|arraia|ixitx/, 'peixe'], [/verme/, 'verme'], [/cubo|gelatin|gosma|lodo|pudim/, 'gelatina'], [/m[ií]mico/, 'mimico'], [/fungo|gritador/, 'fungo'], [/[aá]rvore|mont[ií]culo|planta/, 'arvore'],
    [/roper|otyugh|pescador das|manto|perfurador/, 'tentaculo'], [/olho|observador/, 'olho']
  ];
  const cache = {};
  function chaveDe(u) {
    if (u.temporario) return u.ilusao ? 'c_' + u.imagem : chaveNome(u.nome, u.monstroId);
    if (u.ajudante) { const t = (u.ficha && u.ficha.tipo) || ''; return /servo/.test(t) ? 'm_esqueleto' : /animal/.test(t) ? 'm_cao' : 'c_ajudante'; }
    if (u.forma) return chaveNome(u.forma.nome);
    if (u.pj && ICO['c_' + u.classe]) return 'c_' + u.classe;
    return chaveNome((u.nome || '') + ' ' + (u.monstroId || ''), u.monstroId);
  }
  function chaveNome(nome, id) {
    const n = String(nome).toLowerCase(), k = id || n; if (cache[k]) return cache[k];
    // o nome vem antes do identificador, para "Hobgoblin Líder" não cair em "goblin"
    const exato = /hobgoblin/.test(n) ? 'orc' : (CRIATURAS.find(x => x[0].test(n)) || [])[1];
    return cache[k] = ICO['m_' + exato] ? 'm_' + exato : 'm_monstro';
  }
  CC.iconeDe = chaveDe;
  CC.iconeNome = chaveNome;
  CC.svg = (k, cls, cor) => '<svg class="ico' + (cls ? ' ' + cls : '') + '" viewBox="0 0 512 512" aria-hidden="true"><path fill="' + (cor || 'currentColor') + '" d="' + (ICO[k] || ICO.m_monstro) + '"/></svg>';
  const paths = {};
  CC.path = k => paths[k] || (paths[k] = new Path2D(ICO[k] || ICO.m_monstro));
  // ícone centrado em (x, y) com o lado dado
  CC.desIcone = function (cx, k, x, y, lado, cor, contorno) {
    cx.save(); cx.translate(x - lado / 2, y - lado / 2); cx.scale(lado / 512, lado / 512);
    if (contorno) { cx.strokeStyle = contorno; cx.lineWidth = 34; cx.lineJoin = 'round'; cx.stroke(CC.path(k)); }
    cx.fillStyle = cor; cx.fill(CC.path(k)); cx.restore();
  };
})();
