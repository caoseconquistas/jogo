/* Onde os inimigos começam em cada batalha das aventuras.
   Cada disposição foi pensada para a cena: se faz sentido as criaturas estarem juntas, se elas têm inteligência ou instinto
   para se dispor de forma tática e que situação o combate representa. Batalha fora da lista conserva as posições do desenho dela.

   Formato, na ordem em que as criaturas entram na batalha:  quantas@avanço,lateral+intervalo
     avanço     hexágonos à frente do grupo
     lateral    linhas para cima (negativo) ou para baixo (positivo)
     intervalo  distância mínima entre as criaturas daquela parte (1 = lado a lado)
     ^          de preferência no alto de uma rocha          ~          de preferência na água */
(function (root) {
  'use strict';
  const CC = root.CC;
  const D = {
    /* Perdidos na Floresta */
    fl1: '1@7,-5 1@11,-1 1@7,7 1@12,4',            // as formigas surgem de pontos diferentes da mata
    fl2: '1@8,-4 1@8,6 1@8,1',                     // as aranhas descem uma de cada lado; a planta está presa ao lado do caminho
    fl3: '3@11,0+3^ 1@3,9',                        // harpias em galhos separados; o tigre vem pelo flanco
    fl5: '1@13,1 3@9,1+2',                         // os centauros formam a linha de piques diante da dríade
    /* Malditos goblinoides: o bando da trilha (1) e a passagem fechada (3) ficam juntos */
    gb2: '2@9,-2+2 1@9,4 1@12,1 1@12,3',           // sentinelas à frente, o hobgoblin atrás
    gb4: '1@13,1 3@10,0+2 2@9,6+2 1@13,3',         // o hobgoblin comanda de trás; as hienas andam soltas
    gb5: '1@10,-4^ 1@10,5^ 1@11,1 1@11,3 1@13,1',  // um hobgoblin em cada lado do desfiladeiro
    gb6: '1@8,-4 1@8,6 1@10,1 3@12,1+2',           // os worgs correm pelos lados enquanto o bugbear segura o vau
    gb8: '1@13,1 4@11,0+2 1@9,6',                  // os goblins em volta das carroças, o worg solto
    gb7: '1@12,1 2@10,1+3 1@11,-3 1@10,5 1@13,3',  // acampamento com tropa em ordem
    /* Bandidos na estrada: os cães soltos do acampamento (3) correm juntos */
    ba1: '2@9,-4+2 1@9,5 1@12,1',                  // saem de trás das árvores, dos dois lados do tronco
    ba2: '1@9,1 1@13,0^ 1@10,5',                   // o arqueiro no alto da ruína
    /* Noites do Terror: a proteção do altar (5) já era fechada */
    nt1: '1@7,-6 1@7,7 1@11,-1 1@10,3',            // a matilha cerca o grupo
    nt2: '5@9,1+4 2@12,2+3',                       // cada um se levanta da própria cova
    nt3: '5@12,1+2 2@9,1+3 1@8,6',                 // os cultistas juntos no rito, os zumbis na nave, o carniçal entre os bancos
    nt4: '2@9,-3+2 3@10,3+2 1@12,4',               // carniçais de um lado, esqueletos do outro
    /* O predador do pântano */
    pa1: '4@8,1+5 1@10,4',                         // serpentes não caçam em grupo
    pa2: '1@9,-4 1@10,0 1@9,5 1@12,3',             // cada um sai da sua cabana
    pa3: '2@8,0+4~ 2@9,3+3~',
    pa4: '3@10,1+4 2@8,5+3',
    /* Montanhas Sanguinárias: os orcs que dividem o saque (3) e os trolls da ponte (4) ficam juntos */
    mo1: '5@9,-3+2 4@12,2+2 3@9,6+2',              // kobolds em três bandos, na mina que conhecem
    mo2: '4@9,-5+2 4@9,6+2',                       // surgem das fendas dos dois paredões
    mo5: '1@12,2 2@10,-3+2 2@10,6+2',              // os kobolds acorrem de dois lados
    /* Reabrindo o caminho alto */
    al1: '4@12,1+2 1@9,-3 1@9,5',                  // patrulha em linha, worgs adiantados
    al2: '1@9,-3^ 1@9,5^ 1@13,1^',                 // as estátuas ladeiam o viaduto
    al3: '1@10,-4^ 1@10,6^',                       // uma mantícora em cada paredão
    al4: '1@13,1 2@10,1+4',
    /* As galerias caladas: os quaggoths feridos (4) ficam no acampamento, juntos */
    minas1: '3@9,1+4 1@12,-4^ 1@12,6^',            // os pescadores lançam os filamentos do alto
    minas2: '5@11,-1+2 3@10,6+2',                  // dois quartos de catres
    minas3: '3@10,-4+2 3@10,6+2',                  // caçadores: vêm por duas galerias
    minas4: '7@11,1+2',
    minas5: '1@11,2 1@12,-4^ 1@12,7^',
    /* As Agulhas */
    agulhas1: '3@10,1+5^',                         // cada águia no seu ninho
    agulhas2: '3@11,-4+2^ 2@11,6+2^',              // dos dois lados do desfiladeiro
    agulhas3: '2@12,1+2^ 1@9,-3',                  // o casal no pilar, a águia escravizada adiante
    /* As cinzas de Oldtown */
    cinzas1: '2@10,-4+2 2@11,1+2 2@10,6+2',        // saqueiam casas diferentes
    cinzas2: '4@11,1+2',                           // a matilha segue o mesmo cheiro
    cinzas3: '2@11,-3+2 3@10,3+2',
    cinzas4: '1@9,-3 1@10,6 4@12,1+2',             // as cocatrizes ciscam pelo jardim; os kobolds não chegam perto
    cinzas5: '1@13,1 4@10,1+2',                    // os kobolds entre o grupo e o filhote
    /* O forte do leste */
    forte1: '4@10,1+2 1@13,0^',                    // o arco atrás da carroça
    forte2: '2@11,-3+2 2@11,5+2',                  // soldados de ofício não esperam amontoados
    forte3: '1@12,1 2@10,1+3 1@13,3',
    /* A enseada dos contrabandistas: quem descarrega o bote (3) está junto */
    enseada1: '3@10,-4+2 2@10,6+2',                // saem de fendas diferentes
    enseada2: '2@11,-2+2 2@11,4+2 1@13,1',
    enseada3: '3@11,1+2 1@13,2',
    /* A praia das carapaças */
    caranguejos1: '3@11,1+5',
    caranguejos2: '3@11,1+2',
    caranguejos3: '3@12,1+3 1@9,3',                // os sahuagins vêm da água, atrás do homem-caranguejo
    /* A ilha das estátuas */
    ilha1: '3@10,-4+2 3@10,6+2 2@13,1+3',          // levantam-se dos cascos; os ghasts atrás
    ilha2: '3@11,1+6',                             // basiliscos são solitários
    ilha3: '1@13,1 1@10,-3^ 1@10,5^ 1@10,1',       // o assento ao fundo, as estátuas dos lados
    /* A ponte sobre o estuário */
    ponte1: '3@10,-4+2 2@10,6+2 1@9,1~',           // quem mora no brejo cerca o vau
    ponte2: '3@11,1+5',                            // cada ogro dorme num pilar
    /* As Dunas Brancas: a gente da tenda (5) está junta */
    dunas1: '6@11,2+2 2@12,-4+2',                  // as hienas nas carcaças, os gnolls à parte
    dunas2: '5@11,1+3',                            // a linha dos homens de véu
    dunas3: '4@10,1+6',                            // um escorpião em cada funil
    dunas4: '4@10,1+5 2@13,1+2',                   // leões soltos em volta, os homens no poço
    dunas5: '1@13,1 3@11,1+2 2@12,1+3',
    /* Os celeiros de Colmeal */
    celeiros1: '4@10,-2+2 4@10,5+2',
    celeiros2: '3@10,1+5 2@12,1+7',                // buracos em toda parte
    celeiros3: '2@11,-1+2 1@10,5',
    /* A lua sobre as colinas: o redil (1) e a mesa da cabana (2) prendem todos no mesmo lugar */
    lua1: '4@11,1+2',
    lua2: '3@11,1+2',
    lua3: '1@13,1^ 3@10,1+5',                      // o pastor no alto, os lobos em volta
    /* A mata que fecha: a mesa do banquete (2) reúne os convivas */
    fadas1: '6@10,1+4',                            // as risadas vêm de todas as árvores
    fadas2: '5@11,1+2',
    fadas3: '3@12,1+5',                            // a linha de arqueiros atrás das flechas
    fadas4: '4@11,1+4 2@9,1+7 1@13,1',             // cada lenhador no seu toco, os bárbaros de guarda
    fadas5: '1@10,1 1@12,-4 1@12,6',               // cada dríade junto da própria árvore
    /* O outeiro dos reis: o corredor (3) não deixa espalhar */
    tumulos1: '8@11,-1+4 3@10,7+2',                // zumbis pelo campo inteiro
    tumulos2: '6@11,1+3 2@13,1+2',                 // um esqueleto por pedra do anel
    tumulos8: '1@13,1 5@10,1+3',                   // o lavrador na boca do túmulo, os ossos adiante
    tumulos3: '4@11,1+1',
    tumulos4: '5@8,1+5',                           // cada sombra se solta da de um aventureiro
    tumulos5: '2@11,1+2',                          // cruzam as lanças diante da porta
    tumulos6: '2@12,1+5 1@13,1 4@10,1+3',
    tumulos7: '1@13,1 2@11,1+5',
    /* As torres de vigia */
    torres1: '4@9,-4+2 4@10,6+2',                  // a tinta fresca era aviso
    torres2: '2@12,-2+2^ 2@10,5+2 2@11,1+2',
    torres3: '3@11,1+2 1@9,-3 1@9,5 1@6,-5 1@6,6', // os goblins ficaram escondidos nos flancos
    torres4: '3@10,1+3 2@13,-1+2^ 2@11,7+2',
    torres5: '1@13,1 3@11,1+2 1@10,-4 1@10,7',
    /* A trilha das correntes: o carcereiro (5) tem os homens ao lado */
    cativos1: '2@11,-4+2 2@11,6+2 4@10,1+2',       // batedores nos lados, hienas adiante
    cativos2: '4@11,1+2 1@9,-4 1@9,6',             // hobgoblins na barreira de carros, worgs por fora
    cativos3: '4@11,0+2 1@9,6',                    // o assassino longe dos feitores
    cativos4: '1@11,-3 1@11,5 2@12,-3+2 2@11,6+2', // duas fogueiras
    /* A porta de bronze */
    porta1: '1@9,-2 1@12,-2 1@9,4 1@12,4',         // duas de cada lado da escada
    porta2: '1@10,-4^ 1@10,5^ 1@13,2^ 1@11,1',
    porta3: '1@10,1 1@12,-3 1@12,5',
    /* Os poços de Vezhar */
    estepe1: '6@12,0+2 4@10,6+2',
    estepe2: '4@12,1+5',                           // cavaleiros que atiram mantêm distância
    estepe3: '3@9,-5+2 1@7,7 1@9,6 1@11,7',        // o capim se abre dos dois lados
    estepe4: '4@10,1+5',
    estepe5: '1@11,1 1@10,-5 1@10,7',
    /* A forja no basalto */
    forja1: '3@11,0+4',
    forja2: '1@11,-3 1@11,5',                      // um lagarto em cada fole
    /* O inverno do Ogro-mago: o conselho em volta do fogo (5) e a guarda do salão (6) ficam juntos */
    covil1: '2@13,1+3 4@11,1+2 2@9,-4+2 2@9,6+2',
    covil2: '2@10,-5+2 1@12,1 2@10,7+2',
    covil8: '2@10,0+3 2@12,-4+2 2@12,6+2',         // os trolls puxam, os homens andam dos dois lados da fila
    covil3: '2@11,-2+2 2@11,4+2 2@13,1+3',
    covil4: '3@13,1+3 1@10,-4 1@10,6',             // os homens nos currais, os brutos soltos
    covil5: '5@12,1+1',
    covil6: '1@11,1 2@11,1+2',
    covil7: '1@13,1 2@10,1+4 1@11,6',
    /* A escada do moleiro: a guarda da escada (2) está em formação */
    moinho1: '3@11,1+4~',
    moinho2: '6@11,1+2',
    moinho3: '2@10,-3+4 2@11,5+4',                 // o limo desce de paredes diferentes
    moinho4: '2@10,1+5 2@12,1+4',
    moinho5: '1@12,1 1@10,-3 1@10,5',
    /* A estrada dos tributos: os soldados sem soldo (2) andam juntos */
    tributos1: '4@10,1+2 1@13,-2^ 1@13,4^',
    tributos2: '4@11,1+2',
    tributos3: '2@10,1+3 1@12,-4^ 1@12,6^',        // gente da serra: arcos no alto
    tributos5: '2@13,0+2 1@11,1 3@10,-1+2',        // os cobradores atrás da arca e da escolta
    tributos4: '1@9,1 4@12,1+2',                   // o campeão espera à frente dos guardas
    /* O sino de São Orven */
    sino1: '1@13,1^ 2@11,0+2 2@10,6+2',
    sino2: '3@10,-3+3 3@10,5+3',                   // nichos nas duas paredes
    sino3: '1@13,1 1@11,2 1@11,0 2@12,1+4',        // Oswin fala de trás dos outros
    /* Os túmulos de Asteran: o corredor (3) é estreito */
    asteran1: '4@10,1+4 2@13,1+5',
    asteran2: '8@11,1+4 2@13,1+3',                 // procuram, espalhados entre as caixas
    asteran3: '5@11,1+1',
    asteran4: '1@13,-1 4@12,-1+2 4@10,6+2',        // o culto pela passagem nova, os mortos pela galeria
    asteran5: '1@13,1 3@11,1+2',
    /* A encosta proibida: os que rezam (3) estão ajoelhados juntos */
    encosta1: '3@11,1+3 2@9,-5+2 2@9,7+2',
    encosta2: '1@10,-3 1@11,6',
    encosta5: '3@9,1+4 1@12,1',                    // cada um pendurado sobre um trecho do caminho
    encosta3: '2@10,1+5 6@12,1+1 1@14,1',
    encosta4: '1@13,2 4@10,1+3',
    /* A torre sem barão: cozinha (2) e quarto (4) são cômodos pequenos */
    torre1: '1@13,1 5@11,1+2',
    torre2: '3@11,1+2 1@9,3',                      // o mímico é um móvel mais perto da porta
    torre5: '1@12,1 5@9,1+2',                      // os ratos fogem do poço para cima do grupo
    torre3: '3@11,1+5^',
    torre4: '1@11,1 3@13,2+1 1@11,4',
    /* A barca do Eren */
    barcas1: '3@10,1+5~',
    barcas2: '1@9,1 2@11,1+4~',                    // um cavalo à vista, dois atrás dos juncos
    barcas3: '1@11,1 1@9,-4~ 1@9,6~',
    barcas5: '6@10,1+3~ 1@13,1',                   // em pé na água rasa, espaçados
    barcas4: '1@11,1 1@10,7~',
    /* As ruas sob a mata */
    ithren1: '2@9,1+7 2@12,1+6',
    ithren2: '8@10,1+4 1@13,1',                    // cada sentinela no seu posto
    ithren4: '2@12,1+3 3@10,1+3',
    /* As três do brejo: o chão esfregado (3) e a discussão (4) reúnem todos */
    brejo1: '3@9,-4+2 3@9,6+2 2@12,1+5~',
    brejo2: '6@9,1+3 2@12,1+4',                    // espantalhos espaçados pelo campo
    brejo5: '1@11,1 1@9,5',
    brejo3: '3@11,1+2',
    brejo4: '3@11,1+2',
    /* A oficina dos enxertos */
    oficina1: '1@11,-4 1@11,6 2@10,1+4',
    oficina2: '2@12,1+4 3@10,1+3',
    oficina3: '1@13,1 1@10,-1 1@10,3 1@12,3',
    oficina4: '1@11,1 1@10,4 3@12,1+3',
    oficina5: '1@11,-1 1@11,5',
    /* As noites de Ostren: os vultos curvados do beco (1), as noivas à porta (6) e o barão (7) ficam como estavam */
    ostren2: '4@11,1+2 4@9,1+2',                   // os homens-rato no buraco, os ratos adiante
    ostren3: '1@9,-5 1@9,6 1@12,1 2@11,1+3',       // um uivo responde a outro
    ostren4: '1@10,1 4@10,1+3',
    ostren5: '3@12,1+5 4@10,1+4'
  };

  const px = p => ({ x: Math.sqrt(3) * (p.q + p.r / 2), y: 1.5 * p.r }), DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]], K = c => c.q + ',' + c.r;
  CC.DISPOSICAO = D;
  CC.lerDisposicao = txt => txt.split(' ').map(t => { const m = /^(\d+)@(-?\d+),(-?\d+)(?:\+(\d+))?([\^~]?)$/.exec(t); if (!m) throw new Error('disposição inválida: ' + t); return { n: +m[1], a: +m[2], l: +m[3], gap: +(m[4] || 1), onde: m[5] }; });
  // Põe os inimigos de b nos lugares descritos. O mapa manda: sem espaço, vale o hexágono livre mais próximo.
  CC.dispor = function (b, txt) {
    const H = b.unidades.filter(u => u.pj && u.pos), I = b.unidades.filter(u => !u.pj && u.lado !== 'a' && u.pos), partes = CC.lerDisposicao(txt);
    if (!H.length || partes.reduce((s, p) => s + p.n, 0) !== I.length) return b;
    const antes = new Map(I.map(u => [u, u.pos])), cels = [...b.mapa.cel.values()], cent = H.reduce((s, u) => { const p = px(u.pos); return { x: s.x + p.x / H.length, y: s.y + p.y / H.length }; }, { x: 0, y: 0 });
    const armadas = new Set((b.armadilhas || []).flatMap(a => a.hexes.map(K)));
    // só valem hexágonos aonde se chega a pé a partir do grupo
    const chega = new Set([K(H[0].pos)]), fila = [H[0].pos];
    while (fila.length) { const p = fila.pop(); for (const [dq, dr] of DIRS) { const c = b.mapa.cel.get((p.q + dq) + ',' + (p.r + dr)); if (c && c.t !== 'pedra' && !chega.has(K(c))) { chega.add(K(c)); fila.push(c); } } }
    const vaga = (u, p, alto) => b.cels(u, p).every(c => { const x = b.mapa.cel.get(K(c)); if (!x || b.quemOcupa(c.q, c.r, u) || armadas.has(K(c))) return false;
      return alto ? x.t === 'pedra' && !x.barreira && DIRS.some(([dq, dr]) => chega.has((c.q + dq) + ',' + (c.r + dr))) : x.t !== 'pedra' && chega.has(K(c)); }) && (alto || CC.lugarServe(b, u, p));
    for (const u of I) u.pos = null;
    let i = 0;
    for (const t of partes) {
      const alvo = { x: cent.x + t.a * Math.sqrt(3), y: cent.y + t.l * 1.5 }, longe = c => { const p = px(c); const f = t.gap >= 3 ? .55 : 1; return Math.hypot((p.x - alvo.x) / f * (f < 1 ? .8 : 1), (p.y - alvo.y) * f) / Math.sqrt(3); }, postos = [];   // quem se espalha ocupa a largura do campo
      const ordem = cels.map(c => ({ p: { q: c.q, r: c.r }, t: c.t, v: longe(c) })).sort((x, y) => x.v - y.v);
      for (let k = 0; k < t.n; k++) {
        const u = I[i++]; let e = null;
        const boa = (o, gap, alto) => { if (H.some(h => CC.hd(h.pos, o.p) < 5) || !vaga(u, o.p, alto)) return false; u.pos = o.p; const ok = postos.every(x => b.dist(u, x) >= gap); u.pos = null; return ok; };
        if (t.onde === '^') e = ordem.find(o => o.v <= 4 && o.t === 'pedra' && boa(o, t.gap, true));
        if (t.onde === '~') e = ordem.find(o => o.v <= 5 && (o.t === 'agua' || o.t === 'mar') && boa(o, t.gap, false));
        for (let gap = t.gap; !e && gap >= 1; gap--) e = ordem.find(o => o.v <= 4 + gap * 2 && boa(o, gap, false));
        e = e || ordem.find(o => boa(o, 1, false));
        if (!e) { for (const [x, p] of antes) x.pos = p; return b; }   // não coube: fica o desenho original
        u.pos = e.p; postos.push(u);
      }
    }
    return b;
  };
  for (const v of CC.PONTOS.flatMap(p => p.batalhas).concat(CC.NOITES.batalhas)) {
    if (!D[v.id]) continue; const nova = v.nova;
    v.nova = function () { return CC.dispor(nova.apply(this, arguments), D[v.id]); };
  }
})(typeof window !== 'undefined' ? window : globalThis);
