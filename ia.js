/* Inteligência dos inimigos: tudo o que decide o que uma criatura faz na própria vez.
   Os efeitos das habilidades continuam em habilidades.js, magias.js e batalha.js; aqui só se escolhe.
   Três níveis de mente: 0 (mortos-vivos sem mente, constructos, limos) vai ao herói mais próximo; 1 (animais e carniçais) caça em bando,
   prefere presas feridas ou isoladas e procura o flanco; 2 (os demais) pesa dano, ameaça, posição, aliados e manobras.
   Heróis Ocultos não entram em B.inimigos: a criatura os ignora. */
(function (root) {
  'use strict';
  const CC = root.CC, B = CC.Batalha.prototype, d = CC.d, DIRS = CC.DIRS, K = CC.K, hd = CC.hd;

  /* ---------- caminho ----------
     Passos que faltam, de cada posição da criatura, até uma posição de onde ela "serve" (em geral, de onde pode atacar o alvo).
     Segue as regras do movimento: tamanho do corpo, rochas (escalar custa 3), lama e água, voo e toca. Aliados não fecham o caminho, porque saem da frente. */
  // O terreno visto pela criatura: onde o corpo cabe, a altura e o custo de cada posição. Vale enquanto ninguém se move.
  B.iaTerreno = function (u) {
    const porAltura = !u.alto && !(u.cond && u.cond.escalando && u.cond.escalando.expulsa), toca = !!(u.hab && u.hab.terra);
    const inicio = K(u.pos.q, u.pos.r), nos = new Map(), ocup = new Map();
    for (const o of this.unidades) if (o !== u && this.naMesa(o)) for (const x of this.cels(o)) { const k = K(x.q, x.r); if (ocup.has(k)) ocup.get(k).push(o); else ocup.set(k, [o]); }
    const nada = [], em = x => ocup.get(K(x.q, x.r)) || nada;
    for (const c of this.mapa.cel.values()) {
      const p = { q: c.q, r: c.r }, cs = this.cels(u, p), k = K(p.q, p.r);
      const cabe = cs.every(x => this.tipoCel(x.q, x.r) && em(x).every(o => this.podeEntrar(u, o)));
      const nivel = porAltura && !toca ? this.nivelPos(u, p) : 0;
      if (k !== inicio && (!cabe || nivel === null || (this.evitaArmadilha && this.evitaArmadilha(u, p)))) continue;
      const lento = !u.alto && !toca && !(u.cond && (u.cond.ignoraTerreno || u.cond.tapete)) && cs.some(x => this.tipoCel(x.q, x.r) === 'lama' || (/^(agua|mar)$/.test(this.tipoCel(x.q, x.r)) && !(u.hab && u.hab.nada)));
      const ocupado = k !== inicio && cs.some(x => em(x).some(o => o.lado === u.lado));
      const vaga = cs.every(x => this.podeTerminar(u, em(x))) && !(toca && cs.some(x => this.tipoCel(x.q, x.r) === 'pedra'));
      nos.set(k, { p, nivel: nivel || 0, lento, cs, ocupado, vaga });
    }
    return { nos, porAltura };
  };
  B.iaRota = function (u, serve, terreno) {
    const { nos, porAltura } = terreno || this.iaTerreno(u), grande = this.cels(u).length > 1;
    const viz = DIRS.slice();
    if (grande && porAltura) for (let q = -3; q <= 3; q++) for (let r = -3; r <= 3; r++) { const n = hd({ q: 0, r: 0 }, { q, r }); if (n >= 2 && n <= 3) viz.push([q, r]); }
    const encosta = (a, b) => Math.min(...a.map(i => Math.min(...b.map(j => hd(i, j))))) === 1;
    const rota = new Map(), baldes = [[]], passo = this.deslHex(u);
    const metas = [...nos].filter(([, no]) => serve(no.p));
    let livres = metas.filter(([, no]) => no.vaga);
    if (!livres.length) livres = metas;   // as vagas estão tomadas por outros: aproxima-se mesmo assim e espera a vez
    for (const [k, no] of livres) { rota.set(k, 0); baldes[0].push(no); }
    for (let v = 0; v < baldes.length; v++) for (const no of baldes[v] || []) {
      if (rota.get(K(no.p.q, no.p.r)) !== v) continue;
      for (const [dq, dr] of viz) {
        const k = K(no.p.q + dq, no.p.r + dr), de = nos.get(k); if (!de) continue;
        const muda = de.nivel !== no.nivel;
        if (Math.max(Math.abs(dq), Math.abs(dr), Math.abs(dq + dr)) > 1 && (!muda || !encosta(no.cs, de.cs))) continue;
        if (muda && passo > 0 && passo < 3) continue;   // nunca conseguiria pagar essa subida ou descida
        const n = v + (muda ? 3 : 1) + (de.lento ? 1 : 0) + (no.ocupado ? 3 : 0);   // passar onde há um companheiro pesa: se houver volta livre, contorna
        if (rota.has(k) && rota.get(k) <= n) continue;
        rota.set(k, n); (baldes[n] = baldes[n] || []).push(de);
      }
    }
    return rota;
  };
  // Anda, nesta vez, o quanto puder na direção de um lugar a até `meta` hexágonos do alvo.
  B.iaAproximar = function (u, alvo, meta) {
    const rota = this.iaRota(u, p => this.distPonto2(u, p, alvo) <= meta && (meta > 1 ? this.linhaLivre(p, this.centro(alvo), this.nivelPos(u, p) || 0, this.nivel(alvo)) : true));
    let melhor = null, mv = 1e9;
    for (const [k, no] of this.alcance(u)) { const v = rota.has(k) ? rota.get(k) * 100 + no.custo : 1e6 + this.distPonto2(u, no.pos, alvo) * 100 + no.custo; if (v < mv) { mv = v; melhor = no; } }
    if (melhor && melhor.custo > 0) this.mover(u, melhor.pos);
  };

  B.atacarProximo = function (u, lista) {
    const atq = this.ataquesDe(u)[0], alvo = lista.sort((a, b) => this.dist(u, a) - this.dist(u, b))[0];
    if (!atq || !alvo) { u.acao = false; u.mov = 0; return; }
    if (this.dist(u, alvo) > atq.alcHex) this.iaAproximar(u, alvo, atq.alcHex);
    u.acao = false; u.mov = 0;
    if (this.dist(u, alvo) <= atq.alcHex && this.alturaOk(atq.alcHex, this.nivel(u), this.nivel(alvo))) for (let i = 0; i < (atq.n || 1) && this.ativo(alvo); i++) this.atacar1(u, alvo, atq, { semReacao: true });
    this.checarFim();
  };

  B.turnoInimigo = function (u) { return this.rodarSync(this.turnoInimigoG(u)); };
  B.turnoInimigoG = function* (u) {   // quem voa e só ataca de perto desce para atacar e, ferido, sobe ao fim da vez
    if (!this.ativo(u)) return;
    const voador = u.hab && u.hab.todos && u.hab.voo;
    if (u.cond.agarrado && u.acao) this.livrarSe(u);
    this.agressor = u;
    try { yield* this.turnoInimigo0G(u); yield* this.resolverQuedasG(); } finally { this.agressor = null; }
    if (voador && this.ativo(u) && !u.alto && u.pv <= u.pvMax / 2 && !this.fim && this.inimigos(u).some(x => this.ativo(x) && (this.ataquesDe(x).some(q => q.modo !== 'corpo') || (x.magias || []).length))) this.subir(u);
  };
  B.turnoInimigo0 = function (u) { return this.rodarSync(this.turnoInimigo0G(u)); };
  const ARMA_RX = CC.ARMA_RX;
  B.cumprirOrdemMovimento = function (u) {   // Ordem "Fuja" ou "Venha": a criatura gasta a vez se movendo
    const por = this.u(u.ordemPor), heroes = this.inimigos(u).filter(x => this.ativo(x));
    if (u.acao && !u.moveu && !heroes.some(x => this.dist(u, x) <= 1)) this.correr(u);
    u.acao = false;
    const al = this.alcance(u); let melhor = null, ms = -1e9;
    for (const [k, no] of al) {
      let sc;
      if (u.ordemAtual === 'fuja') sc = Math.min(...heroes.map(h => this.distPonto2(u, no.pos, h))) * 100 - no.custo;
      else sc = por && this.naMesa(por) ? -this.distPonto2(u, no.pos, por) * 100 - no.custo : -no.custo;
      if (sc > ms) { ms = sc; melhor = no; }
    }
    if (melhor && melhor.custo > 0) this.mover(u, melhor.pos);
  };
  /* ---- Inteligência dos inimigos ----
     Três níveis: 0 (mortos-vivos sem mente, constructos, limos) vai ao herói mais próximo; 1 (animais e carniçais) caça em bando,
     prefere presas feridas ou isoladas e procura o flanco; 2 (os demais) pesa dano, ameaça, posição, aliados e manobras. */
  B.mente = function (u) {
    if (u.hab && u.hab.conjura) return 2;
    if (/Constructo|Planta|Limo|Gosma|Fungo|Enxame|esqueleto|zumbi/i.test((u.tipoTxt || '') + ' ' + (u.nome || ''))) return 0;
    return /Animal|^Morto-vivo/.test(u.tipoTxt || '') ? 1 : 2;
  };
  B.iaAmeaca = function (h) {
    if (h.ajudante) return 0.8;
    const conj = h.pj && CC.CLASSES[h.classe] && CC.CLASSES[h.classe].conj;
    if (conj) return 4;
    return this.ataquesDe(h).some(q => q.modo !== 'corpo') || h.classe === 'ladrao' ? 2.5 : 2;
  };
  B.iaPlano = function (u) {
    return (u.ataques || []).filter(a => !(a.so === 'animal' && u.aspecto === 'humana')).map(a => ({ nome: a.nome, n: a.n, bonus: a.bonus, dano: a.dano, modo: a.alcM > 6 ? 'disparo' : 'corpo', alcHex: Math.floor(a.alcM / 1.5), mon: true }));
  };
  B.iaPrefereDistancia = function (atqs) {   // fica longe quando o ataque à distância rende pelo menos o mesmo que o corpo a corpo
    const rende = l => Math.max(0, ...l.map(q => q.dano ? (q.n || 1) * ((q.dano.n || 0) * ((q.dano.f || 0) + 1) / 2 + (q.dano.bonus || 0)) : 0));
    const longe = atqs.filter(q => q.modo !== 'corpo');
    return longe.length > 0 && rende(longe) >= rende(atqs.filter(q => q.modo === 'corpo'));
  };
  B.iaFlanca = function (u, pos, alvo) {
    return this.flancoDe(u, pos, alvo);
  };
  B.iaDano = function (u, alvo, atqs) {   // dano esperado de uma ação de ataque contra o alvo
    const ca = this.ca(alvo, u); let t = 0;
    for (const q of atqs) {
      if (!q.dano) continue;
      const p = Math.max(0.05, Math.min(0.95, (21 - (ca - (q.bonus || 0))) / 20));
      t += (q.n || 1) * p * Math.max(1, (q.dano.n || 0) * ((q.dano.f || 0) + 1) / 2 + (q.dano.bonus || 0));
    }
    return t;
  };
  // Distância a pé (contornando rochas; lama e água custam o dobro) de cada hexágono até as células dadas.
  B.iaCampo = function (origens) {
    const dist = new Map(), baldes = [[]];
    for (const c of origens) { dist.set(K(c.q, c.r), 0); baldes[0].push(c); }
    for (let d0 = 0; d0 < baldes.length; d0++) for (const c of baldes[d0] || []) {
      if (dist.get(K(c.q, c.r)) !== d0) continue;
      for (const [dq, dr] of DIRS) {
        const q = c.q + dq, r = c.r + dr, t = this.tipoCel(q, r), k = K(q, r);
        if (!t || t === 'pedra') continue;
        const n = d0 + (t === 'lama' || t === 'agua' || t === 'mar' ? 2 : 1);
        if (dist.has(k) && dist.get(k) <= n) continue;
        dist.set(k, n); (baldes[n] = baldes[n] || []).push({ q, r });
      }
    }
    return dist;
  };
  const noCampo = (campo, p, alt) => { const v = campo.get(K(p.q, p.r)); return v === undefined ? alt + 20 : v; };
  B.iaPontuarAlvo = function (u, x, atqs, rota) {
    const m = this.mente(u), alc = Math.max(...atqs.map(a => a.alcHex)), d0 = this.dist(u, x);
    const cam = rota.get(K(u.pos.q, u.pos.r));   // passos até um lugar de onde possa atacar este alvo
    const dCam = cam === undefined ? d0 + 20 : cam;
    const passo = Math.max(1, this.deslHex(u)), turnos = Math.ceil(dCam / passo);
    let s = (x.inconsciente ? -30 : 0) - (cam === undefined ? 200 : 0);
    if (m === 0) return s - d0 * 10 - x.pv * 0.01;
    const meus = this.aliados(u).filter(a => a !== u && this.ativo(a) && this.dist(a, x) <= 1).length;
    s += -turnos * 6 - dCam * 0.4 + 5 * (1 - x.pv / Math.max(1, x.pvMax));
    if (x.cond.caido || x.cond.preso || x.cond.agarrado) s += 2.5;
    if (x.cond.santuario) s -= 5;
    if (m === 1) s += 2.5 * Math.min(3, meus) - 1.2 * Math.min(3, this.unidades.filter(a => a !== x && a.lado === x.lado && this.ativo(a) && this.dist(a, x) <= 2).length);
    else s += 9 * Math.min(1, this.iaDano(u, x, atqs) / Math.max(1, x.pv)) + 1.5 * this.iaAmeaca(x) + 2 * Math.min(3, meus);
    if (u.iaAlvo === x.id) s += 1.5;
    return s;
  };
  // Quem cerca por onde: os combatentes corpo a corpo do mesmo lado se dividem entre frente, esquerda e direita.
  B.iaDesvio = function (u, alvo) {
    if (u.iaLado === undefined) { this.iaContador = this.iaContador || {}; const n = this.iaContador[u.lado] || 0; this.iaContador[u.lado] = n + 1; u.iaLado = [0, 1, -1][n % 3]; }
    if (!u.iaLado) return null;
    const px = p => ({ x: p.q + p.r / 2, y: p.r * Math.sqrt(3) / 2 });
    const meus = this.aliados(u).filter(x => this.ativo(x)).map(x => px(x.pos)), t = px(alvo.pos);
    if (meus.length < 2) return null;
    const cx = meus.reduce((a, p) => a + p.x, 0) / meus.length, cy = meus.reduce((a, p) => a + p.y, 0) / meus.length;
    const vx = t.x - cx, vy = t.y - cy, nv = Math.hypot(vx, vy); if (nv < 4) return null;
    const gx = t.x - vy / nv * 6 * u.iaLado, gy = t.y + vx / nv * 6 * u.iaLado;
    let melhor = null, md = 1e9;
    for (const c of this.mapa.cel.values()) { if (c.t === 'pedra') continue; const p = px(c), d2 = Math.hypot(p.x - gx, p.y - gy); if (d2 < md) { md = d2; melhor = { q: c.q, r: c.r }; } }
    return melhor;
  };
  // Escolhe onde terminar o movimento, pesando ataque, flanco, altura, exposição e a posição dos aliados.
  B.iaCasa = function (u, alvo, atqs, ctx) {
    const m = this.mente(u), { rota, acerta, afasta, reachC } = ctx;
    const herois = this.inimigos(u).filter(x => this.ativo(x)), aliados = this.aliados(u).filter(x => x !== u && this.ativo(x));
    const distante = this.iaPrefereDistancia(atqs);
    const perigo = m >= 1 ? herois.map(h => ({ h, campo: this.iaCampo(this.cels(h)), passo: this.deslHex(h) + 1, longe: !!(h.pj && (this.ataquesDe(h).some(q => q.modo !== 'corpo') || (CC.CLASSES[h.classe] && CC.CLASSES[h.classe].conj))) })) : [];
    const temArea = m === 2 && herois.some(h => h.pj && CC.CLASSES[h.classe] && CC.CLASSES[h.classe].conj === 'arcana' && (h.magias || []).length);
    const al = this.alcance(u);
    const chegaAlgum = [...al.values()].some(no => acerta(no.pos, this.distPonto2(u, no.pos, alvo)));
    // Flanqueio de longe: nas primeiras rodadas, parte do bando se desvia por um dos lados antes de fechar sobre o alvo.
    let guia = rota;
    const aqui = rota.get(K(u.pos.q, u.pos.r));
    if (!chegaAlgum && m >= 1 && !distante && this.rodada <= 4 && this.cels(u).length === 1 && aqui !== undefined && aqui > this.deslHex(u) + 2) {
      const w = this.iaDesvio(u, alvo);
      if (w) { const desvio = this.iaRota(u, p => hd(p, w) <= 1); if (desvio.has(K(u.pos.q, u.pos.r))) guia = desvio; }
    }
    // Cautela de aproximação: só vale enquanto o combate começa, para nunca deixar uma criatura parada do lado de fora.
    const cauteloso = this.rodada <= 3;
    const naMagia = p => (this.zonas || []).length && this.cels(u, p).some(c => this.zonasEm(c, 'teia').length || this.zonasEm(c, 'piso').length);
    let melhor = null, ms = -1e9;
    for (const [, no] of al) {
      const p = no.pos, dd = this.distPonto2(u, p, alvo), pode = acerta(p, dd);
      let s = -no.custo * 0.15;
      if (pode) {
        s += 100;
        if (afasta) s -= Math.max(0, reachC - dd) * 20;
        if (!distante) {
          if (reachC) { if (dd <= reachC && this.alturaOk(reachC, this.nivelPos(u, p) || 0, this.nivel(alvo))) s += 20; else s -= Math.min(dd, 20); }   // corpo a corpo rende mais que arremessar de longe
          if (m === 0) s -= dd;
          else {
            const junto = aliados.filter(a => this.dist(a, alvo) <= 1);
            if (this.iaFlanca(u, p, alvo)) s += 14;
            for (const a of junto) s += Math.min(2, hd(p, a.pos)) * 1.5;   // abre espaço para o próximo flanquear
          }
        } else {
          s += Math.min(dd, 8) * 1.5 + (this.nivelPos(u, p) === 2 && this.nivel(alvo) !== 2 ? 7 : 0);
        }
      } else {
        const v = guia.get(K(p.q, p.r));
        s -= (v === undefined ? this.distPonto2(u, p, alvo) + 60 : v) * 10 + dd * 0.5;
      }
      if (m >= 1 && (pode || cauteloso)) {
        let ameacam = 0, miram = 0;
        for (const z of perigo) {
          if (noCampo(z.campo, p, 40) <= z.passo) ameacam++;
          if (m === 2 && distante && z.longe && this.linhaLivre(this.centro(z.h), p, this.nivel(z.h), this.nivelPos(u, p) || 0)) miram++;
        }
        const colados = herois.filter(h => h !== alvo && this.distPonto2(u, p, h) <= 1).length;
        if (distante) s -= 5 * ameacam + 25 * herois.filter(h => this.distPonto2(u, p, h) <= 1).length + 1.5 * miram;
        else {
          s -= (m === 2 ? 3 : 1.5) * colados;   // não se deixa cercar
          // Não chega sozinho: nas primeiras rodadas, espera os companheiros um passo fora do alcance dos heróis.
          if (!pode && ameacam && aliados.length && !aliados.some(a => this.distPonto2(u, p, a) <= 3)) s -= 25;
        }
        if (temArea && !pode) s -= 2.5 * aliados.filter(a => this.distPonto2(u, p, a) <= 1).length;
        else if (temArea) s -= 1 * aliados.filter(a => this.distPonto2(u, p, a) <= 1).length;
      }
      if (no.custo && naMagia(p)) s -= 40;
      if (s > ms) { ms = s; melhor = no; }
    }
    return melhor;
  };
  // Manobra no lugar do ataque, quando ela ajuda o bando mais que o dano. Só criaturas de nível 2.
  B.iaManobra = function (u, alvo, atqs) {
    if (this.mente(u) < 2 || !/Humanoide/.test(u.tipoTxt || '') || !alvo.pj || this.dist(u, alvo) > 1 || alvo.inconsciente) return null;
    const pode = t => !this.podeManobra(u, alvo, t) && this.chanceDisputa(u, alvo);
    const depois = this.aliados(u).filter(a => a !== u && this.ativo(a) && a.acao && this.dist(a, alvo) <= 3).length;
    const furaria = this.iaDano(u, alvo, atqs) >= alvo.pv * 0.8;   // se o golpe tende a derrubar o alvo, ataca
    if (furaria) return null;
    if (this.nivel(alvo) === 2 && pode('empurrar') >= 0.4) return 'empurrar';
    this.iaUsou = this.iaUsou || {};
    if (depois >= 1 && !this.iaUsou['derrubar' + alvo.id + ':' + this.rodada] && pode('derrubar') >= 0.45 && d(100) <= 70) { this.iaUsou['derrubar' + alvo.id + ':' + this.rodada] = 1; return 'derrubar'; }
    const conj = CC.CLASSES[alvo.classe] && CC.CLASSES[alvo.classe].conj;
    if (!this.iaUsou[u.lado + 'desarmar'] && !conj && depois >= 1 && pode('desarmar') >= 0.55 && d(100) <= 35) { this.iaUsou[u.lado + 'desarmar'] = 1; return 'desarmar'; }
    return null;
  };
  // Ordem em que os inimigos agem: quem conjura, depois quem está mais perto (abre o flanco para os seguintes); os lentos por último.
  B.ordemInimigos = function (lado) {
    const l = this.unidades.filter(x => x.lado === lado && this.ativo(x));
    const chave = x => (x.hab && x.hab.lentoAgir ? 1000 : 0) + (x.magias && x.magias.length ? -100 : 0) + Math.min(99, ...this.inimigos(x).filter(h => this.ativo(h)).map(h => this.dist(x, h)));
    const k = new Map(l.map(x => [x, chave(x)]));
    return l.sort((a, b) => k.get(a) - k.get(b));
  };
  /* ---------- a vez de uma criatura, na ordem em que as decisões são tomadas ---------- */
  B.turnoInimigo0G = function* (u) {
    // 1. Quem não decide nada nesta vez
    if (!this.ativo(u) || u.confusoAgiu || u.cond.fascinado || u.cond.sugestao || u.cond.atordoado) return;
    if (u.cond.polimorfo) {   // ovelha: só se afasta dos inimigos
      u.acao = false; const l = this.inimigos(u).filter(x => this.ativo(x)); if (!l.length || u.mov <= 0) return;
      let m = null, ms = -1; for (const [, no] of this.alcance(u)) { const s = Math.min(...l.map(h => this.distPonto2(u, no.pos, h))) * 10 - no.custo; if (s > ms) { ms = s; m = no; } }
      if (m && m.custo > 0) this.mover(u, m.pos); return;
    }
    // 2. Sob o comando de um herói
    if (u.cond.marionete) {
      this.msg(u.nome + ' age sob o comando da Marionete.', 'cura');
      const dono = this.u(u.cond.marionete.por);
      if (this.escolheAlvos && dono && dono.pj) yield* this.marioneteG(dono, u);
      else this.atacarProximo(u, this.unidades.filter(x => x !== u && x.lado === u.lado && this.ativo(x)));
      return;
    }
    // Quem está Enfeitiçado não ataca nem escolhe como alvo quem o enfeitiçou.
    const enc = u.cond.enfeiticado;
    if (!enc) { yield* this.iaVezG(u); return; }
    const orig = this.inimigos;
    this.inimigos = function (x) { const l = orig.call(this, x); return x === u ? l.filter(y => y.id !== enc.por) : l; };
    try { yield* this.iaVezG(u); } finally { delete this.inimigos; }
  };
  B.iaVezG = function* (u) {
    // 3. O que acontece em toda vez: recargas, filamentos, quedas, recargas do Sopro
    if (u.cdEsp) for (const k in u.cdEsp) if (u.cdEsp[k] > 0) u.cdEsp[k]--;
    if (u.soproCd > 0) u.soproCd--;
    this.puxarFilamentos(u);
    yield* this.resolverQuedasG();
    if (!this.ativo(u)) return;
    // 4. Ordem de movimento ("Fuja" ou "Venha") ocupa a vez inteira
    if (u.ordemAtual === 'fuja' || u.ordemAtual === 'venha') { this.cumprirOrdemMovimento(u); return; }
    // 5. Livrar-se do que a atrapalha
    const colado = () => this.inimigos(u).some(x => this.ativo(x) && this.dist(u, x) <= 1);
    if (u.cond.preso && u.cond.preso.res && u.acao && !colado()) this.escapar(u);
    if (u.cond.emChamas && u.acao) this.rolarAoChao(u);
    this.recuperarArmaMonstro(u);
    if (u.hab && u.agarrando) this.constringir(u);
    if (u.cond.lento && u.cond.lento.lanca && u.acao) { u.acao = false; delete u.cond.lento; u.mov = this.deslHex(u); this.msg(u.nome + ' arranca a lança de gelo e deixa de estar Lento.', 'info'); this.ev({ tipo: 'estado', id: u.id }); }
    // 6. Formas especiais de agir: magia, ataque em área, habilidade própria
    if (u.hab && u.hab.sucubo) { yield* this.turnoSucuboG(u); return; }
    if (!u.ordemAtual) {
      if (u.acao && (yield* this.magiaInimigaG(u))) return;
      if (u.area) { if (u.acao) this.atacarEmArea(u); return; }
      if (this.habilidadeAtiva(u)) return;
    }
    // 7. Sopro de onde está, quando já vale a pena
    if (this.iaSopro(u, false)) return;
    // 8. Alvo, movimento e ataque
    yield* this.iaAtacarG(u);
    // 9. Se a ação sobrou, a habilidade própria pode servir de onde a criatura parou
    if (u.acao && !u.ordemAtual && this.ativo(u)) this.habilidadeAtiva(u);
  };
  // Sopro (e gás dos dragões metálicos). Antes de andar, só sopra se atingir 2 ou mais, ou na maioria das vezes; depois de andar, sempre que atingir alguém.
  B.iaSopro = function (u, depoisDeAndar) {
    const h = u.hab; if (!h || !u.acao || u.soproCd > 0) return false;
    if (h.soproGas && !depoisDeAndar) {
      const gs = this.melhorGas(u), sp = h.sopro && this.melhorSopro(u);
      if (gs && (!sp || gs.n > sp.n || (gs.n === sp.n && d(2) === 1))) { this.soproGas(u, gs.mira); return true; }
    }
    if (!h.sopro) return false;
    const sp = this.melhorSopro(u);
    if (!sp || (!depoisDeAndar && sp.n < 2 && d(100) > 70)) return false;
    this.sopro(u, sp.mira); return true;
  };
  // Investida: +2 de dano, CA −2. Quem tem a habilidade investe sempre que o alvo está fora do alcance; os outros, só com um ataque único e a vida em ordem.
  B.iaInvestidaG = function* (u, alvo, atqs, reach, reachC) {
    const atq = atqs.find(q => q.modo === 'corpo'); if (!atq || !u.acao || u.moveu || this.dist(u, alvo) <= reach) return false;
    const propria = !!(u.hab && u.hab.investida);
    if (!propria) {
      const multi = atqs.length > 1 || atqs[0].n > 1, soCorpo = atqs.every(q => q.modo === 'corpo');
      const usaAlcance = reachC >= 2 && reachC > this.alcanceCorpo(alvo);   // a investida termina colada no alvo: quem tem vantagem de alcance não a usa
      if (!soCorpo || multi || usaAlcance || (u.hab && (u.hab.teia || u.hab.todos)) || u.pv < u.pvMax * 0.5 || d(100) > 75) return false;
      if (this.nivel(alvo) !== this.nivel(u) && !(u.hab && u.hab.voo)) return false;
    }
    const ops = this.investidaPara(u, alvo); if (!ops.length) return false;
    // se andando dá para flanquear e nenhuma investida flanqueia, prefere andar
    if (!propria && [...this.alcance(u).values()].some(no => this.iaFlanca(u, no.pos, alvo)) && !ops.some(o => this.iaFlanca(u, o.fim, alvo))) return false;
    const nota = o => (this.iaFlanca(u, o.fim, alvo) ? -100 : 0) + (o.custo || 0);
    return !!(yield* this.investirg(u, alvo, atq, ops.sort((x, y) => nota(x) - nota(y))[0]));
  };
  B.iaAtacarG = function* (u) {
    const h = u.hab || {};
    if (h.teletransporte) this.teletransportar(u);
    if (h.mergulho && h.voo && u.alto) u.mergulhou = true;
    const alvos = this.inimigos(u).filter(x => this.ativo(x) || (x.inconsciente && x.vivo));
    if (!alvos.length) {   // os heróis Ocultos são ignorados: sem ninguém à vista, a criatura espera
      if (this.unidades.some(x => x.lado !== u.lado && this.ativo(x) && x.cond.oculto)) this.msg(u.nome + ' não vê ninguém e espera.', 'info');
      return;
    }
    if (u.aspecto === 'humana' && u.acao) { this.mudarAspecto(u, 'hibrida'); }
    if (u.hab && u.hab.convocacao && u.usosConv > 0 && u.acao && !u.convocando) this.convocar(u);   // covarde sozinho, ataca em grupo: chama os ratos na primeira vez
    let atqs = this.ataquesDe(u);
    if (u.ordemAtual === 'largue') { atqs = atqs.filter(a => !ARMA_RX.test(a.nome)); if (!atqs.length) { this.msg(u.nome + ' largou a arma e não tem como atacar nesta vez.', 'info'); u.acao = false; return; } }
    if (!atqs.length) return;
    const plano = u.ordemAtual === 'largue' ? atqs : this.iaPlano(u); if (plano.length) atqs = plano;   // planeja com tudo o que sabe fazer
    let reachC = Math.max(0, ...atqs.filter(q => q.modo === 'corpo').map(q => q.alcHex)), aDist = atqs.some(q => q.modo !== 'corpo');
    const podeMirar = x => aDist || !x.alto || u.alto || !!(u.hab && u.hab.voo);   // sem ataque à distância, quem não voa não alcança o que voa
    const jurado = u.vinga && alvos.find(x => x.id === u.vinga), candidatos = jurado && podeMirar(jurado) ? [jurado] : alvos.filter(podeMirar); if (!candidatos.length) return;   // quem vinga só procura quem matou, até matá-lo
    // Pode atacar x a partir de pos? (alcance, altura e linha de visão)
    const nivelDe = (pos, x) => u.alto ? (atqs.every(q => q.modo === 'corpo') && !x.alto ? this.nivelPos(u, pos) : 6) : this.nivelPos(u, pos);   // quem voa e só morde desce para atacar
    const serve = (pos, x) => { const dd = this.distPonto2(u, pos, x), n = nivelDe(pos, x); return atqs.some(q => dd <= q.alcHex && (q.modo === 'corpo' ? n !== null && this.alturaOk(q.alcHex, n, this.nivel(x)) : this.linhaLivre(pos, this.centro(x), n || 0, this.nivel(x)))); };
    const terreno = this.iaTerreno(u), rotas = new Map(), rotaDe = x => { if (!rotas.has(x)) rotas.set(x, this.iaRota(u, p => serve(p, x), terreno)); return rotas.get(x); };
    const nota = x => this.iaPontuarAlvo(u, x, atqs, rotaDe(x));
    const melhorDe = l => { const n = new Map(l.map(x => [x, nota(x)])); return l.slice().sort((a, b) => n.get(b) - n.get(a))[0]; };
    let alvo = melhorDe(candidatos);
    let reach = Math.max(...atqs.map(a => a.alcHex));
    if (u.hab && u.hab.lingua && u.acao) {   // Língua: alvo de tamanho menor a até 4,5 m
      const lg = candidatos.filter(x => this.dist(u, x) > 1 && this.dist(u, x) <= 3 && this.tamIdx(x) < this.tamIdx(u) && !x.cond.agarrado && this.veAlvo(u, x)).sort((x, y) => this.dist(u, x) - this.dist(u, y))[0];
      if (lg && !u.agarrando) { this.lingua(u, lg); return; }
    }
    if (u.hab && u.hab.salto && u.acao && !u.moveu && !u.alto && this.dist(u, alvo) > reach && this.dist(u, alvo) <= 5) {   // Salto: só quando andar não basta
      let mn = 99; for (const [k2, no] of this.alcance(u)) mn = Math.min(mn, this.distPonto2(u, no.pos, alvo));
      if (mn > reach && this.saltar(u, alvo)) { /* pousou ao alcance */ }
    }
    /* Ações comuns a todos: Investida, Ataque concentrado e Correr. A criatura escolhe uma delas quando ela rende mais que a ação normal. */
    if (yield* this.iaInvestidaG(u, alvo, atqs, reach, reachC)) return;
    if (u.acao && !u.moveu) {
      const soCorpo = atqs.every(q => q.modo === 'corpo'), simples = !(h.teia || h.todos), multi = atqs.length > 1 || atqs[0].n > 1;   // todos os ataques da ficha numa só ação
      const dst = this.dist(u, alvo), a1 = atqs.find(q => q.alcHex >= dst);
      if (soCorpo && simples && !multi && dst <= reach && this.nivel(alvo) === this.nivel(u) && a1 && a1.n === 1 && !this.podeAtacar(u, alvo, a1)) {   // Ataque concentrado: um ataque só, parado, crítico em 18–20
        this.msg(u.nome + ' faz um Ataque concentrado.', 'info'); u.mov = 0;
        yield* this.atacarg(u, alvo, a1, { concentrado: true }); return;
      }
      if (soCorpo && simples && dst > reach && !u.alto && !this.inimigos(u).some(x => this.ativo(x) && this.dist(u, x) <= 1)) {   // Correr: se nem andando dá para alcançar o alvo, anda o dobro
        if (![...this.alcance(u).values()].some(no => serve(no.pos, alvo))) this.correr(u);
      }
    }
    // Se não dá para atacar o alvo escolhido nesta vez, mas dá para atacar outro, não se larga um golpe certo.
    const al0 = [...this.alcance(u).values()];
    if (!al0.some(no => serve(no.pos, alvo))) {
      const outros = candidatos.filter(x => !x.inconsciente && al0.some(no => serve(no.pos, x)));
      if (outros.length) alvo = melhorDe(outros);
    }
    u.iaAlvo = alvo.id;
    // Quem voa levanta voo quando a pé não há caminho, ou quando voando chega bem antes.
    if (h.voo && !u.alto && !al0.some(no => serve(no.pos, alvo))) {
      const cam = rotaDe(alvo).get(K(u.pos.q, u.pos.r));
      if (cam === undefined || (cam > 2 * this.deslHex(u) && (u.deslVoo || 0) > u.deslM)) this.subir(u);
    }
    // Movimento. Quem tem alcance longo ataca da maior distância que o alcance permite, fora do alcance do alvo.
    const afasta = reachC >= 2 && reachC > this.alcanceCorpo(alvo) && !u.alto;
    const reserva = (u.alto && !alvo.alto && atqs.every(q => q.modo === 'corpo')) ? Math.min(1, u.mov) : 0;   // guarda o movimento que o pouso custa
    u.mov -= reserva;
    if (u.mov > 0) {
      const melhor = this.iaCasa(u, alvo, atqs, { rota: rotaDe(alvo), acerta: p => serve(p, alvo), afasta: afasta && u.acao, reachC });
      if (melhor && melhor.custo > 0) this.mover(u, melhor.pos);
    }
    u.mov += reserva;
    if (!this.ativo(u) || !alvo.pos) return;
    atqs = this.ataquesDe(u).filter(a => u.ordemAtual !== 'largue' || !ARMA_RX.test(a.nome)); if (!atqs.length) return;   // o que de fato pode usar de onde parou
    reach = Math.max(...atqs.map(a => a.alcHex));
    if (u.hab && u.hab.teia && u.acao && this.dist(u, alvo) > reach) {
      const livres = alvos.filter(x => !x.cond.preso && this.ativo(x) && this.dist(u, x) <= 6 && this.veAlvo(u, x));
      if (livres.length) this.teia(u, livres.sort((a, b) => this.dist(u, a) - this.dist(u, b))[0]);
    }
    { const aoAlcance = candidatos.filter(x => (this.ativo(x) || (x.inconsciente && x.vivo)) && atqs.some(q => q.alcHex >= this.dist(u, x) && !this.podeAtacar(u, x, q)));
      if (aoAlcance.length) alvo = melhorDe(aoAlcance); }
    if (!this.ativo(u) || !alvo.pos) return;   // caiu numa armadilha, ou o alvo era uma ilusão que se desfez
    if (this.iaSopro(u, true) || !alvo.pos) return;
    if (this.dist(u, alvo) <= reach && u.acao) {
      if (u.alto && !alvo.alto && atqs.some(q => q.modo === 'corpo')) this.descer(u);   // mergulha para atacar de perto
      if (!atqs.some(a => a.alcHex >= this.dist(u, alvo) && !this.podeAtacar(u, alvo, a))) return;   // fora de altura ou de visão: não ataca
      const man = this.iaManobra(u, alvo, atqs);
      if (man) { this.manobra(u, alvo, man); yield* this.resolverQuedasG(); return; }
      u.acao = false;
      if (this.santuarioBloqueia(u, alvo)) { this.checarFim(); return; }
      for (const a of atqs) {
        if (a.alcHex < this.dist(u, alvo) || this.podeAtacar(u, alvo, a)) continue;
        for (let i = 0; i < a.n; i++) { if (!this.ativo(alvo) && !(alvo.inconsciente && alvo.vivo)) break; yield* this.atacar1g(u, alvo, a, {}); }
      }
      this.checarFim();
    }
    // Sem ninguém ao alcance e dentro do alcance dos heróis, quem raciocina se defende.
    else if (u.acao && this.mente(u) === 2 && !(u.magias && u.magias.length) && this.inimigos(u).some(x => this.ativo(x) && this.dist(u, x) <= this.deslHex(x) + 1) && !this.inimigos(u).some(x => this.ativo(x) && this.dist(u, x) <= reach)) this.defesaTotal(u);
  };
})(typeof window !== 'undefined' ? window : globalThis);
