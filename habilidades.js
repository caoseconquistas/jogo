/* Habilidades das criaturas (Livro dos Monstros, capítulo Habilidades; Livro do Mestre, Tipos e Naturezas, Venenos e Doenças).
   Este arquivo estende o motor de batalha.js. As magias das criaturas ficam em magias.js. */
(function (root) {
  const CC = root.CC, B = CC.Batalha.prototype, d = CC.d;
  const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  const hd = (a, b) => { const dq = a.q - b.q, dr = a.r - b.r; return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2; };
  const rolar = (txt) => { const m = /(\d+)d(\d+)(?:\+(\d+))?/.exec(txt); return m ? CC.rolarTxt(+m[1], +m[2]) + (+(m[3] || 0)) : +txt || 0; };
  const FISICO = /^(Contusão|Cortante|Perfurante)$/i;
  const METAL = ['camisao', 'cota', 'brigantina', 'meia', 'completa', 'placas'];
  const armBase = u => (CC.ARMADURAS[u.equip.arm] || {}).base || u.equip.arm;
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const def_ = id => (root.DADOS_MONSTROS || []).find(x => x.id === id);

  CC.VENENOS['peçonha branda'] = { nome: 'Peçonha branda', fort: 0, dano: '1d4' };
  CC.VENENOS['sonífero'] = { nome: 'Sonífero', fort: -10, dano: null, cond: 'sono' };
  CC.VENENOS['paralisante'] = { nome: 'Veneno paralisante', fort: -10, dano: null, cond: 'paralisado' };
  CC.DOENCAS['podridão da múmia'] = { nome: 'Podridão da múmia', fort: -10, dur: '99d1', persistente: true, efeito: 'Não termina sozinha: só Restauração ou Quebrar a Maldição a encerram.' };
  // O que a doença impõe além de Doente. A ficha do personagem guarda só o nome, e a tabela dá o resto.
  CC.doencaDe = e => (e && e.doente && Object.values(CC.DOENCAS).find(x => x.nome === e.doente.nome)) || null;
  CC.efeitoDoenca = (c, dh) => { if (dh && dh.cond === 'fatigado') c.fatigado = true; if (dh && dh.cond === 'lento' && !c.lento) c.lento = { doenca: true }; };

  /* ---------- leitura das habilidades ---------- */
  const lerBase = CC.lerHabilidades;
  CC.lerHabilidades = function (txt) {
    const h = lerBase(txt), t = txt.toLowerCase();
    let m;
    if ((m = t.match(/abraço \((\d+d\d+)\)/))) h.abraco = m[1];
    if (/aderência/.test(t)) h.aderencia = true;
    h.agarra = []; const rg = /agarrar \(([^)]+)\)/g; while ((m = rg.exec(t))) h.agarra.push(m[1]);
    if (/(^|[;,] ?)agarrar[,.;]/.test(t)) h.agarra.push('');
    if (!h.agarra.length) delete h.agarra;
    if ((m = t.match(/afogar(?: \(([^)]+)\))?/))) h.afogar = { ataque: m[1] || '' };
    if (/alerta/.test(t)) h.alerta = true;
    if (/animar árvores/.test(t)) h.animar = true;
    if ((m = t.match(/arremessar rochas \((\d+d\d+)\)/))) h.rochas = m[1];
    if (/aura de fogo/.test(t)) h.auraFogo = true;
    if ((m = t.match(/cabeças \((\d+)–(\d+)\)/))) h.cabecas = { min: +m[1], max: +m[2] };
    if (/canto enfeitiçante/.test(t)) h.canto = true;
    const conj = t.match(/conjura magia (arcana|divina) \((\d+) magias?\/(\d+) dados/);
    if (conj) h.conjura = { tipo: conj[1], magias: +conj[2], dados: +conj[3] };
    if (/(^|[;.] ?)líder/.test(t)) h.lider = true;
    if (/difícil de acertar/.test(t)) h.dificil = true;
    if (/corrosão/.test(t)) h.corrosao = true;
    if (/cuspir/.test(t)) h.cuspir = true;
    if (/atravessar a terra|\(escavar\)/.test(t)) h.terra = true;
    if (/deslocamento especial \(nadar\)/.test(t)) h.nada = true;
    if (/dividir/.test(t)) h.dividir = true;
    const rd = /doença \(([^;)]+)(?:;\s*([^)]+))?\)/.exec(t); if (rd && CC.DOENCAS[rd[1].trim()]) h.doenca = Object.assign({}, CC.DOENCAS[rd[1].trim()], rd[2] ? { ataque: rd[2].trim() } : {});
    h.drenos = []; const rda = /drenagem de atributo \(([^,]+), (\d+), ([^,;)]+)(?:, ([^;)]+))?(?:; ([^)]+))?\)/g;
    while ((m = rda.exec(t))) h.drenos.push({ attr: { 'constituição': 'con', 'força': 'for', 'destreza': 'des', 'sabedoria': 'sab', 'inteligência': 'int', 'carisma': 'car' }[m[1]], nome: m[1], n: +m[2], res: { fortitude: 'fort', vontade: 'von', reflexos: 'ref' }[m[3].trim()], dur: m[4] || '', ataque: (m[5] || '').trim() });
    if (!h.drenos.length) delete h.drenos;
    if (/engolir/.test(t)) h.engolir = { ataque: (t.match(/engolir \(([^)]+)\)/) || [])[1] || '' };
    if (/envelhecimento/.test(t)) h.envelhecer = true;
    if (/\benxame\b/.test(t)) h.enxame = true;
    if (/fedor/.test(t)) h.fedor = true;
    if (/ferrugem/.test(t)) h.ferrugem = true;
    if ((m = t.match(/filamentos \((\d+)\)/))) h.filamentos = +m[1];
    if (/flauta mágica/.test(t)) h.flauta = true;
    if (/frenesi/.test(t)) h.frenesi = true;
    if (/(^|[;,] ?)fúria/.test(t)) h.furia = true;
    if ((m = t.match(/furtividade \+(\d+)/))) h.furtiva = +m[1];
    if ((m = t.match(/garras traseiras \((?:2 × )?(\d+d\d+(?:\+\d+)?)/))) h.traseiras = { dano: m[1], vezes: /2 ×/.test(t) ? 2 : 1 };
    if (/(^|[;,] ?)grito/.test(t)) h.grito = true;
    if (/implacável/.test(t)) h.implacavel = true;
    h.impores = []; const ri = /impor condição \(([^;)]+)(?:;\s*([^)]+))?\)/g;
    while ((m = ri.exec(t))) h.impores.push({ cond: m[1].trim(), ataque: (m[2] || '').trim() });
    delete h.impor; if (!h.impores.length) delete h.impores;
    if (/incorpóreo/.test(t)) h.incorporeo = true;
    if (/investida/.test(t)) h.investida = true;
    if (/invisibilidade/.test(t) && !/magia inata[^)]*invisibilidade/.test(t)) h.invisivel = true;
    if (/\bjato\b/.test(t)) h.jato = true;
    if (/lamento mortal/.test(t)) h.lamento = true;
    if (/mergulho/.test(t)) h.mergulho = true;
    if (/mudança de cor/.test(t)) h.camuflagem = true;
    if (/nuvem ácida/.test(t)) h.nuvem = true;
    if (/olhar de beleza/.test(t)) h.olharBeleza = true;
    if (/olhar mortal/.test(t)) h.olharMortal = true;
    if (/olhar paralisante/.test(t)) h.olharParalisante = true;
    if ((m = t.match(/regeneração \((\d+)(?:\/([^)]+))?\)/))) h.regen = { n: +m[1], tipos: m[2] ? m[2].split(',').map(x => cap(x.trim())) : null };
    if (/renascer/.test(t)) h.renascer = true;
    if (/vingança das águas/.test(t)) h.vinganca = 'elemental_da_agua';
    if (/sentidos \((às cegas|ecolocalização)\)/.test(t)) h.cegas = true;
    if (/sentidos \((faro|rastrear)\)/.test(t)) h.faro = true;
    if (/sopro petrificante/.test(t)) h.soproPedra = true;
    if (/telecinese/.test(t)) h.telecinese = true;
    if (/teletransporte/.test(t)) h.teletransporte = true;
    if (/tinta/.test(t)) h.tinta = true;
    if (/toque petrificante/.test(t)) h.toquePedra = true;
    if (/turbilhão/.test(t)) h.turbilhao = true;
    if ((m = txt.match(/Magia inata \(([^)]*)\)/i))) {
      const partes = m[1].split(';').map(x => x.trim()), num = /^(\d+) magias?$/i.exec(partes[0]), dia = /(\d+) por dia/i.exec(partes[1] || '');
      h.inata = { n: num ? +num[1] : 0, usos: dia ? +dia[1] : 99, nomes: num ? [] : partes[0].split(',').map(x => x.trim()) };
    }
    if ((m = txt.match(/Veneno \(([^;)]+)(?:;\s*([^)]+))?\)/))) { const v = CC.VENENOS[m[1].trim().toLowerCase()]; if (v) h.veneno = Object.assign({}, v, m[2] ? { ataque: m[2].trim().toLowerCase() } : {}); }
    return h;
  };

  /* ---------- imunidades, resistências e vulnerabilidades ---------- */
  const DANOS = ['contusão', 'cortante', 'perfurante', 'fogo', 'frio', 'elétrico', 'ácido', 'veneno', 'necrótico', 'radiante', 'energético', 'trovejante'];
  CC.imunidadesDe = function (def) {
    const im = { dano: new Set(), resist: new Set(), vuln: new Set(), cond: new Set(), cura: new Set(), semEncanto: false, prata: false, unico: false, semCuraMagica: false, semMoral: false };
    const txt = (def.imunidades || '').toLowerCase(), tipo = def.tipo || '', cond = a => a.forEach(x => im.cond.add(x));
    const COND = { 'enfeitiçado': 'enfeiticado', 'confuso': 'confuso', 'apavorado': 'apavorado', 'petrificado': 'petrificado' };
    for (const frase of txt.split(/\.\s*/)) {
      const alvo = /^vulnerável/.test(frase) ? im.vuln : /^resistente/.test(frase) ? im.resist : /^imune/.test(frase) ? im.dano : null;
      if (!alvo) continue;
      for (const x of DANOS) if (new RegExp('(^|[ ,])' + x + '($|[ ,(])').test(frase)) alvo.add(x);
      for (const k in COND) if (frase.includes(k)) im.cond.add(COND[k]);
      if (frase.includes('armas não encantadas')) { im.semEncanto = true; if (frase.includes('prata')) im.prata = true; }
      if (frase.includes('magia sono')) im.cond.add('dormindo');
      if (frase.includes('cura-se com ele')) { im.dano.delete('elétrico'); im.cura.add('elétrico'); }
      if (frase.includes('alvo único')) im.unico = true;
    }
    if (/cegueira/.test(txt)) im.cond.add('cego');
    if (/Morto-vivo/.test(tipo)) { im.dano.add('necrótico'); im.dano.add('veneno'); cond(['envenenado', 'doente', 'fatigado', 'exausto', 'dormindo']); im.semCuraMagica = true; im.semMoral = true; }
    if (/Espírito/.test(tipo)) { im.dano.add('veneno'); cond(['envenenado', 'doente', 'fatigado', 'exausto', 'dormindo']); }
    if (/Constructo/.test(tipo)) { im.dano.add('veneno'); cond(['envenenado', 'doente', 'fatigado', 'exausto', 'dormindo', 'assustado', 'apavorado', 'confuso']); im.semCuraMagica = true; im.semMoral = true; }
    if (/enxame|cardume/i.test(def.nome) && /enxame/i.test(def.habilidades || '')) { im.unico = true; cond(['cego', 'lento', 'enfeiticado', 'paralisado', 'caido', 'preso', 'agarrado', 'assustado', 'apavorado', 'confuso', 'atordoado']); }
    if (/incorpóreo/i.test(def.habilidades || '')) { im.semEncanto = true; cond(['agarrado', 'preso', 'caido']); }
    return im;
  };
  B.imune = function (alvo, tipo) {
    if (!tipo) return false;
    if (alvo.imu) return alvo.imu.dano.has(tipo.toLowerCase());
    const m = /imune a ([^.]*)/i.exec(alvo.imunidades || ''); if (!m) return false;
    return m[1].toLowerCase().split(/,| e /).map(x => x.trim()).includes(tipo.toLowerCase());
  };
  const NOME_COND = { envenenado: 'Envenenado', doente: 'Doente', fatigado: 'Fatigado', exausto: 'Exausto', dormindo: 'ao Sono', assustado: 'Assustado', apavorado: 'Apavorado', confuso: 'Confuso', enfeiticado: 'Enfeitiçado', petrificado: 'Petrificado', cego: 'à cegueira', lento: 'Lento', paralisado: 'Paralisado', caido: 'Caído', preso: 'Preso', agarrado: 'Agarrado', atordoado: 'Atordoado' };
  B.aplicarImunidades = function () {
    for (const u of this.unidades) {
      if (!u.imu || !u.vivo) continue;
      if (u.cond.emChamas && u.imu.dano.has('fogo')) delete u.cond.emChamas;
      for (const k of u.imu.cond) {
        if (k === 'dormindo') { if (u.dormindo) { u.dormindo = false; u.inconsciente = false; this.msg('  ' + u.nome + ' é imune ao sono.', 'info'); this.ev({ tipo: 'estado', id: u.id }); } continue; }
        if (k === 'preso' && u.cond.preso && u.cond.preso.grilhao) continue;   // Grilhões Etéreos seguram também Incorpóreos
        if (u.cond[k]) { delete u.cond[k]; this.msg('  ' + u.nome + ' é imune ' + (/^(à|ao)/.test(NOME_COND[k]) ? '' : 'à condição ') + NOME_COND[k] + '.', 'info'); this.ev({ tipo: 'estado', id: u.id }); }
      }
    }
  };

  /* ---------- criação da criatura ---------- */
  const criarBase = CC.criarMonstro;
  CC.criarMonstro = function (def, id, pos) {
    const m = criarBase(def, id, pos), h = m.hab;
    m.imu = CC.imunidadesDe(def);
    if (h.enxame) { m.imu.unico = true; }
    if (m.moral !== null && m.imu.semMoral) m.moral = null;
    if (h.cabecas) { m.cabecas = Math.max(h.cabecas.min, Math.min(h.cabecas.max, def.dv || h.cabecas.min)); m.ataques.forEach(a => { a.nome = a.nome.replace(/\s*\(.*\)/, ''); if (a.nome === 'Mordida') a.n = m.cabecas; }); }
    // ataques sem dano (Toque, Antena, Corda...): acertam e aplicam só o efeito
    if (!h.sucubo) for (const a of def.ataques || []) if (a.bonus !== undefined && /sem dano/i.test(a.dano || '')) m.ataques.push({ nome: a.nome, n: a.n || 1, bonus: a.bonus, dano: { n: 0, f: 1, bonus: 0, tipo: 'Contusão' }, alcM: a.alc_m || 1.5, semDano: true });
    // ataques em Área de Efeito (enxames, cardumes, mofos)
    for (const a of def.ataques || []) if (a.txt && /área de efeito/i.test(a.txt)) { const x = /(\d+d\d+) (\S+?),/.exec(a.txt); if (x) m.area = { nome: a.txt.split(',')[0], dano: x[1], tipo: x[2] }; }
    const maior = m.ataques.length ? Math.max.apply(null, m.ataques.map(a => a.bonus)) : (def.dv || 1);
    if (h.rochas) m.ataques.push({ nome: 'Arremessar rocha', n: 1, bonus: maior, dano: CC.lerDano(h.rochas + ' Contusão'), alcM: 45, alt: true });
    if (h.telecinese) m.ataques.push({ nome: 'Telecinese (objeto arremessado)', n: 1, bonus: maior, dano: CC.lerDano('1d6 Contusão'), alcM: 9, alt: true });
    if (h.cuspir) { const md = m.ataques.find(a => a.nome === 'Mordida'); if (md) m.ataques.push({ nome: 'Cuspir', n: 1, bonus: md.bonus, dano: md.dano, alcM: 9, alt: true }); }
    if (h.voo && !m.deslVoo) m.deslVoo = m.deslM;
    if (h.voo) m.alto = false;
    if (h.cegas) m.visaoEscuro = true;
    for (const a of def.ataques || []) { if (a.reserva) m.ataques = m.ataques.filter(x => x.nome !== a.nome); else if (a.alt) { const o = m.ataques.find(x => x.nome === a.nome); if (o) o.alt = true; } }
    m.usosEsp = {};
    return m;
  };

  /* ---------- ataques disponíveis ---------- */
  const ataquesBase = B.ataquesDe;
  B.ataquesDe = function (u) {
    let l = ataquesBase.call(this, u);
    if (u.pj || u.forma) return l;
    for (const a of l) { const o = u.ataques.find(x => x.nome === a.nome); if (o && o.semDano) a.semDano = true; if (o && o.alt) a.alt = true; }
    if (l.some(a => a.alt)) {
      const alc = Math.max(1, Math.max(0, ...l.filter(a => !a.alt).map(a => a.alcHex)));
      const perto = this.inimigos(u).some(x => this.ativo(x) && this.dist(u, x) <= alc && this.alturaOk(alc, this.nivel(u), this.nivel(x)));
      l = l.filter(a => (perto ? !a.alt : true));
    }
    if (u.cabecas) { const porCabeca = u.pvMax / u.cabecas, vivas = Math.max(1, Math.ceil(u.pv / porCabeca)); l.forEach(a => { if (a.nome === 'Mordida') a.n = vivas; }); }
    return l;
  };

  /* ---------- dano ---------- */
  const fontesB = B.fontesDano;
  B.fontesDano = function (alvo, tipo) {
    const f = fontesB.call(this, alvo, tipo), im = alvo.imu, t = (tipo || '').toLowerCase();
    if (im) { if (im.resist.has(t)) f.res.push('ficha'); if (im.vuln.has(t)) f.vul.push('ficha'); if (this.emArea && im.unico) f.vul.push('enxame em área'); }
    return f;
  };
  const danoB = B.dano;
  B.dano = function (alvo, n, tipo, fonte) {
    const im = alvo.imu, t = (tipo || '').toLowerCase();
    if (im && alvo.vivo) {
      if (this.magiaUnica && im.unico) { this.msg('  ' + alvo.nome + ' é imune a magias e habilidades de alvo único.', 'info'); return false; }
      if (im.cura.has(t)) { const g = Math.min(n, alvo.pvMax - alvo.pv); alvo.pv += g; this.msg('  O dano ' + t + ' cura ' + alvo.nome + ': +' + g + ' PV.', 'info'); this.ev({ tipo: 'cura', id: alvo.id, n: g }); return false; }
    }
    const h = alvo.hab;
    if (h && h.regen && h.regen.tipos && h.regen.tipos.includes(tipo)) { alvo.regenParada = 1; alvo.ultimoDanoFatal = true; } else alvo.ultimoDanoFatal = false;
    const antes = alvo.pv;
    const r = danoB.call(this, alvo, n, tipo, fonte);
    if (h && alvo.vivo && !alvo.pj && antes > alvo.pv) {
      if (h.tinta && !alvo.usosEsp.tinta && this.cels(alvo).some(c => /^(agua|mar)$/.test(this.tipoCel(c.q, c.r)))) {
        alvo.usosEsp.tinta = 1; this.msg(alvo.nome + ' solta uma nuvem de tinta.', 'erro'); this.fx('onda', null, null, '#202030', { ponto: alvo.pos, raio: 2 });
        for (const x of this.inimigos(alvo)) if (this.ativo(x) && this.dist(alvo, x) <= 2) x.cond.ofuscado = { rodadas: 2 };
        alvo.cond.oculto = true; alvo.cond.emboscada = true;
      }
      if (h.dividir && (tipo === 'Cortante' || tipo === 'Perfurante') && antes - alvo.pv >= 10 && alvo.pv > 1) this.dividir(alvo);
    }
    return r;
  };
  const danoBaseB = B.danoBase;
  B.danoBase = function (alvo, n, tipo, fonte) {
    const h = alvo.hab; if (fonte && fonte.id && fonte !== alvo) alvo.feridoPor = fonte.id;
    if (alvo.pj || !h || !alvo.vivo || alvo.pv - n > 0) return danoBaseB.call(this, alvo, n, tipo, fonte);
    if (h.implacavel && !alvo.usosEsp.implacavel) { alvo.usosEsp.implacavel = 1; this.ev({ tipo: 'dano', id: alvo.id, n }); alvo.pv = 1; this.flutuar(alvo, 'Implacável!'); this.msg(alvo.nome + ' é Implacável: fica com 1 PV.', 'erro'); return false; }
    if (h.regen && h.regen.tipos && !alvo.ultimoDanoFatal) {
      alvo.pv = 0; if (!alvo.inconsciente) { alvo.inconsciente = true; this.msg(alvo.nome + ' cai com 0 PV, Inconsciente, e continua a regenerar. Só ' + h.regen.tipos.join(' ou ').toLowerCase() + ' o mata.', 'erro'); this.ev({ tipo: 'estado', id: alvo.id }); this.baixa(alvo); }
      return true;
    }
    return danoBaseB.call(this, alvo, n, tipo, fonte);
  };
  const curarB = B.curar;
  B.curar = function (u, n) {
    if (this.emMagia && u.imu && u.imu.semCuraMagica) { this.msg('  A cura mágica não funciona em ' + u.nome + '.', 'info'); return 0; }
    return curarB.call(this, u, n);
  };
  B.novaCriatura = function (def, base, pos, sufixo) {
    this.contConv = (this.contConv || 0) + 1;
    const m = CC.criarMonstro(def, 'c' + this.contConv + '_' + base.id, pos);
    m.lado = base.lado; m.nome = sufixo || def.nome; m.mov = 0; m.acao = false; m.convocado = true; m.usosConv = 0;
    this.unidades.push(m); this.tamGrupo[m.grupo] = (this.tamGrupo[m.grupo] || 0) + 1;
    this.fx('burst', m, null, '#c9b27a');
    return m;
  };
  B.livresPerto = function (u, alc) {
    const out = [];
    for (const [, c] of this.mapa.cel) { if (c.t === 'pedra' || this.quemOcupa(c.q, c.r)) continue; const dist = this.distPonto(u, c); if (dist <= alc) out.push({ q: c.q, r: c.r, dist }); }
    return out.sort((a, b) => a.dist - b.dist);
  };
  B.dividir = function (u) {
    const op = this.livresPerto(u, 2)[0]; if (!op) return;
    const def = def_(u.monstroId); if (!def) return;
    const metade = Math.floor(u.pv / 2); if (metade < 1) return;
    const m = this.novaCriatura(def, u, { q: op.q, r: op.r }, u.nome + ' (parte)');
    m.pv = metade; m.pvMax = metade; u.pv = u.pv - metade; u.pvMax = u.pv; m.xp = 0; m.grupo = u.grupo;
    this.msg(u.nome + ' se divide em dois!', 'erro');
  };

  /* ---------- moral (criaturas sem moral, em Frenesi ou Fúria não testam) ---------- */
  // Líder: os aliados a 9 m somam +1 nos ataques e +10 na moral.
  B.temLider = function (u) { return this.unidades.some(x => x !== u && x.lado === u.lado && !x.pj && x.hab && x.hab.lider && this.ativo(x) && this.dist(u, x) <= 6); };
  B.semMoralAgora = function (x) {
    if (x.hab && x.hab.furia && x.pv <= x.pvMax / 2) return true;
    if (x.hab && x.hab.frenesi && this.emFrenesi(x)) return true;
    return !!(x.imu && x.imu.semMoral);
  };
  B.emFrenesi = function (u) { return this.inimigos(u).some(x => this.ativo(x) && this.dist(u, x) <= 12 && (x.cond.sangrando || x.pv < x.pvMax / 2)); };
  B.baixa = function (u) {
    if (u.pj || u.lado === 'a') return;
    // conta quem está morto ou fora de combate agora: a criatura que dorme e depois morre é uma baixa só
    const g = u.grupo; this.baixas[g] = this.unidades.filter(x => !x.pj && x.grupo === g && x.lado === u.lado && (!x.vivo || x.inconsciente || (x.cond && x.cond.petrificado))).length;
    const total = this.tamGrupo[g], moral = u.moral;
    if (moral === null || moral === undefined) return;
    const t1 = this.baixas[g] >= 1 && !this.testouMoral[g + '1'], t2 = this.baixas[g] * 2 >= total && !this.testouMoral[g + '2'];
    if (!t1 && !t2) return;
    this.testouMoral[g + (t1 ? '1' : '2')] = true; if (t1 && t2) this.testouMoral[g + '2'] = true;
    const vivos = this.unidades.filter(x => !x.pj && x.grupo === g && this.ativo(x) && !this.semMoralAgora(x));
    if (!vivos.length) return;
    const t = CC.testeRes(moral + (vivos.some(x => this.temLider(x)) ? 10 : 0));
    this.msg('Teste de moral de ' + u.nome + ' (' + (t1 ? 'primeira baixa' : 'metade do grupo') + '): ' + t.r + ' vs ' + t.v + (t.ok ? ' — resistem.' : ' — FOGEM!'), 'info');
    if (!t.ok) for (const x of vivos) { x.fugiu = true; this.ev({ tipo: 'fuga', id: x.id }); }
  };

  /* ---------- morte ---------- */
  // Vingança das águas (Ninfa): ao morrer, três Elementais da Água surgem perto do corpo e perseguem quem a matou. Sem aviso, por decisão do Rafael.
  // Vale também para quem morre transformado em ovelha. Se a morte não veio de ninguém, o alvo é quem a feriu por último ou, na falta, o inimigo mais próximo.
  B.vingar = function (u) {
    const h = u.ovelha ? u.ovelha.hab : u.hab, def = h && h.vinganca && u.pos && !u.vingada && def_(h.vinganca); if (!def) return;
    u.vingada = true;
    const vivos = this.unidades.filter(x => x.lado !== u.lado && x.vivo && !x.fugiu && x.pos), perto = vivos.slice().sort((a, b) => this.dist(u, a) - this.dist(u, b))[0];
    const culpado = vivos.find(x => x.id === u.feridoPor) || perto;
    const cels = [...this.mapa.cel.values()].map(c => ({ q: c.q, r: c.r, d: this.distPonto(u, c) })).sort((a, b) => a.d - b.d);
    for (let i = 1; i <= 3; i++) {
      const m = this.novaCriatura(def, u, { q: u.pos.q, r: u.pos.r }, def.nome + ' ' + i);
      const cabe = c => this.nivelPos(m, c) !== null && this.cels(m, c).every(p => { const t = this.tipoCel(p.q, p.r), o = this.quemOcupa(p.q, p.r, m); return t && t !== 'pedra' && !o; });
      m.pos = null; const l = cels.find(cabe);
      if (!l) { this.unidades.splice(this.unidades.indexOf(m), 1); this.tamGrupo[m.grupo]--; break; }
      m.pos = { q: l.q, r: l.r }; if (culpado) m.vinga = culpado.id;
    }
  };
  const morrerB = B.morrer;
  B.morrer = function (u, como) {
    morrerB.call(this, u, como);
    for (const x of this.unidades) if (x.cond.engolido && x.cond.engolido.por === u.id) { delete x.cond.engolido; delete x.cond.agarrado; this.msg(x.nome + ' sai de dentro da criatura.', 'info'); }
    if (u.monstroId === 'manes' && !u.estourou) {
      u.estourou = true; this.msg(u.nome + ' libera um vapor ácido.', 'erro'); this.fx('onda', null, null, '#8fe05a', { ponto: u.pos, raio: 2 });
      const dano = d(6);
      for (const x of this.unidades.filter(x => x !== u && this.naMesa(x) && this.distPonto(x, u.pos) <= 2)) { const t = this.salvar(x, 'ref'), v = this.metadeRef(x, dano, t.ok); if (v) this.dano(x, v, 'Ácido', null); }
    }
    this.vingar(u);
    if (u.hab && u.hab.renascer) this.msg(u.nome + ' vira cinzas. Se ninguém as dispersar, renascerá em alguns dias.', 'info');
  };

  /* ---------- vantagens e ataque ---------- */
  const vantB = B.vantagens;
  B.vantagens = function (u, alvo, atq, extra) {
    const v = vantB.call(this, u, alvo, atq, extra);
    if (u.cond.fedor) v.dis.push('Fedor');
    if (u.cond.engolido) v.dis.push('dentro da criatura');
    return v;
  };
  const podeB = B.podeAtacar;
  B.podeAtacar = function (u, alvo, atq, o) {
    const eng = u.cond.engolido;
    if (eng) { if (alvo.id !== eng.por) return 'engolido: só pode atacar a criatura que o engoliu'; if (u.pj && atq.arma && atq.arma.mao === 2) return 'engolido: só com arma de uma mão'; }
    return podeB.call(this, u, alvo, atq, o);
  };
  const livrarB = B.livrarSe;
  B.livrarSe = function (u) { if (u.cond.engolido) { this.msg(u.nome + ' está engolido e não pode se livrar: precisa ferir a criatura por dentro.', 'info'); return false; } return livrarB.call(this, u); };

  const d20B = B.d20;
  B.d20 = function (adv, dis) { const r = d20B.call(this, adv, dis); this.ultimoD20 = r.nat; return r; };

  const ehArmaEncantada = atq => !!(atq.arma && atq.arma.magica) || /Arma Espiritual/.test(atq.nome) || !!atq.magica;
  B.agarrarPor = function (u, alvo, atq, extra) {
    if (alvo.cond.agarrado || !alvo.vivo || (alvo.imu && alvo.imu.cond.has('agarrado'))) return false;
    alvo.cond.agarrado = { por: u.id }; alvo.mov = 0; if (!u.agarrando) { u.agarrando = alvo.id; u.segAtq = extra || null; }
    this.msg('  ' + alvo.nome + ' fica Agarrado por ' + u.nome + '.', 'erro'); this.ev({ tipo: 'estado', id: alvo.id }); return true;
  };
  B.petrificarToque = function (u, alvo, causa) {
    if (!alvo.vivo || alvo.cond.petrificado) return;
    const t = this.salvar(alvo, 'fort');
    if (t.ok) { this.msg('  ' + alvo.nome + ' resiste (' + causa + '). [Fort ' + t.r + ' ≤ ' + t.v + ']', 'info'); return; }
    if (alvo.cond.lento) { alvo.cond.petrificado = true; alvo.acao = false; alvo.mov = 0; delete alvo.cond.oculto; this.msg('  ' + alvo.nome + ' é PETRIFICADO!', 'morte'); }
    else { alvo.cond.lento = { rodadas: d(4) }; this.msg('  ' + alvo.nome + ' fica Lento (' + causa + ').', 'erro'); }
    this.ev({ tipo: 'estado', id: alvo.id });
  };
  B.atordoar = function (alvo, n) { alvo.cond.atordoado = { rodadas: n }; alvo.acao = false; this.msg('  ' + alvo.nome + ' fica Atordoado por ' + n + ' rodada(s).', 'erro'); this.flutuar(alvo, '💫 Atordoado', '#ffd0ff'); this.ev({ tipo: 'estado', id: alvo.id }); };
  B.impor = function (u, alvo, cond) {
    if (!alvo.vivo || alvo.cond[cond]) return;
    const res = /assustado|apavorado|enfeiticado|confuso/.test(cond) ? 'von' : 'fort';
    const t = this.salvar(alvo, res, 0, cond === 'assustado' || cond === 'apavorado');
    const nomeR = res === 'von' ? 'Vontade' : 'Fortitude';
    if (t.ok) { this.msg('  ' + alvo.nome + ' resiste (' + cap(cond) + '). [' + nomeR + ' ' + t.r + ' ≤ ' + t.v + ']', 'info'); return; }
    this.msg('  ' + alvo.nome + ' falha em ' + nomeR + '. [' + t.r + ' > ' + t.v + ']', 'erro');
    if (cond === 'paralisado') this.paralisar(alvo, d(4));
    else if (cond === 'assustado') this.assustar(alvo, u, d(4));
    else if (cond === 'atordoado') this.atordoar(alvo, d(4));
    else if (cond === 'sangrando') { alvo.cond.sangrando = (+alvo.cond.sangrando || 0) + 1; this.msg('  ' + alvo.nome + ' fica Sangrando.', 'erro'); }
    else if (cond === 'lento') alvo.cond.lento = { rodadas: d(4) };
    else if (cond === 'cego') { if (!(alvo.cond.cego && alvo.cond.cego.perm)) alvo.cond.cego = { rodadas: d(4) }; }
    this.ev({ tipo: 'estado', id: alvo.id });
  };
  B.drenarAtributo = function (u, alvo, h) {
    if (!alvo.pj || !alvo.vivo || !alvo.attr) return;
    const t = this.salvar(alvo, h.res);
    if (t.ok) { this.msg('  ' + alvo.nome + ' resiste à drenagem. [' + t.r + ' ≤ ' + t.v + ']', 'info'); return; }
    const rod = /rodadas/.test(h.dur) ? rolar(h.dur) : 0, perda = CC.tirarAtributo(alvo, h.attr, h.n);
    (alvo.drenos = alvo.drenos || []).push({ attr: h.attr, n: perda, rod, fica: !rod });
    this.msg('  ' + alvo.nome + ' perde ' + h.n + ' de ' + h.nome + ' (agora ' + alvo.attr[h.attr] + ')' + (rod ? ' por ' + rod + ' rodadas.' : ', até a magia Restauração.'), 'erro');
    if (alvo.attr[h.attr] <= 0 && !alvo.inconsciente) { alvo.inconsciente = true; this.msg(alvo.nome + ' chega a 0 de ' + h.nome + ' e fica Inconsciente.', 'erro'); this.baixa(alvo); }
    this.ev({ tipo: 'estado', id: alvo.id });
  };
  B.devolverDreno = function (u, todos) {
    if (!u.drenos) return;
    u.drenos = u.drenos.filter(x => {
      if (!todos && !(x.rod > 0 && --x.rod <= 0)) return true;
      CC.tirarAtributo(u, x.attr, -x.n);
      if (u.inconsciente && u.pv > 0 && !u.dormindo && !CC.semAtributo(u)) { u.inconsciente = false; this.msg(u.nome + ' recobra a consciência.', 'info'); }
      this.msg(u.nome + ' recupera o atributo drenado.', 'info'); return false;
    });
  };
  /* Corrosão e Ferrugem: perdas permanentes de CA da armadura de metal e de dano da arma de metal, guardadas no personagem */
  B.corroer = function (alvo, qual) {
    if (!alvo.pj || alvo.forma || !alvo.elenco) return;
    const c = alvo.elenco.corrosao = alvo.elenco.corrosao || {};
    if (qual !== 'arma' && METAL.includes(armBase(alvo)) && !(CC.ARMADURAS[alvo.equip.arm] || {}).magica) { c[alvo.equip.arm] = (c[alvo.equip.arm] || 0) + 1; this.msg('  A armadura de ' + alvo.nome + ' é corroída: −1 de CA, para sempre.', 'erro'); }
    else if (qual !== 'armadura') { const a = CC.ARMAS[alvo.equip.arma]; if (a && alvo.equip.arma !== 'desarmado' && !a.magica && !/bordao|funda|arco|besta/.test(alvo.equip.arma)) { c[alvo.equip.arma] = (c[alvo.equip.arma] || 0) + 1; this.msg('  A arma de ' + alvo.nome + ' é corroída: −1 de dano, para sempre.', 'erro'); } }
  };
  const caB = B.ca;
  B.ca = function (u, atac) {
    let ca = caB.call(this, u, atac);
    if (u.pj && !u.forma && u.elenco && u.elenco.corrosao) ca -= Math.min(u.elenco.corrosao[u.equip.arm] || 0, Math.max(0, (CC.ARMADURAS[u.equip.arm] || {}).ca || 8));
    if (u.cond.mergulho) ca -= 2;
    return ca;
  };
  B.engolir = function (u, alvo, atq) {
    if (!alvo.vivo || alvo.cond.engolido || this.tamIdx(alvo) >= this.tamIdx(u)) return;
    delete alvo.cond.agarrado; u.agarrando = null;
    if (!this.agarrarPor(u, alvo, atq, atq)) return;
    u.segAtq = atq; alvo.cond.engolido = { por: u.id }; alvo.cond.preso = { engolido: true };
    this.msg('  ' + u.nome + ' ENGOLE ' + alvo.nome + '!', 'morte'); this.flutuar(alvo, 'Engolido!', '#ff9090');
  };

  const atacarB = B.atacar1core;
  B.atacar1core = function* (u, alvo, atq, o) {
    o = o || {};
    const im = alvo.imu, h = !u.pj && !u.forma ? u.hab : null;
    if (im && im.semEncanto && !ehArmaEncantada(atq) && !(im.prata && atq.arma && atq.arma.prata)) {
      this.msg(u.nome + ' ataca ' + alvo.nome + ' com ' + atq.nome + ', mas armas não encantadas' + (im.prata ? ' (salvo as de prata)' : '') + ' não ferem essa criatura.', 'erro');
      this.ev({ tipo: 'ataque', de: u.id, para: alvo.id, acertou: false, modo: atq.modo, imune: true });
      return { acertou: false, imune: true };
    }
    if (alvo.hab && alvo.hab.aderencia && u.pj && atq.arma && atq.arma.id === 'desarmado') this.agarrarPor(alvo, u, null, null);
    atq = Object.assign({}, atq);
    if (u.cond.fraqueza && atq.modo === 'corpo') { atq.bonus -= 2; atq.bonusDano = (atq.bonusDano || 0) - 2; }
    if (u.pj && u.elenco && u.elenco.corrosao) { const k = atq.armaId || (atq.arma && atq.arma.id); if (k && u.elenco.corrosao[k]) atq.bonusDano = (atq.bonusDano || 0) - u.elenco.corrosao[k]; }
    if (h) {
      if (h.furia && u.pv <= u.pvMax / 2) { atq.bonus += 2; atq.bonusDano = (atq.bonusDano || 0) + 2; }
      if (h.frenesi && this.emFrenesi(u)) atq.bonus += 2;
    }
    if (!u.pj && this.temLider(u)) atq.bonus += 1;
    const emboscada = h && h.emboscador && u.cond.oculto;
    const mergulho = h && h.mergulho && u.mergulhou;
    if (atq.semDano) {
      const v = this.vantagens(u, alvo, atq), r = this.d20(v.adv.length > 0 && !v.dis.length, v.dis.length > 0 && !v.adv.length), ca = this.ca(alvo, u), ok = r.nat === 20 || (r.nat !== 1 && r.nat + atq.bonus + this.modAltura(u, alvo) >= ca);
      this.msg(u.nome + ' usa ' + atq.nome + ' em ' + alvo.nome + (ok ? ' e acerta.' : ' e erra.') + ' [d20 ' + r.nat + '+' + atq.bonus + ' vs CA ' + ca + ']', ok ? 'acerto' : 'erro');
      this.ev({ tipo: 'ataque', de: u.id, para: alvo.id, acertou: ok, modo: atq.modo });
      if (ok) this.efeitosDoAcerto(u, alvo, atq, { acertou: true, dano: 0 });
      return { acertou: ok, dano: 0 };
    }
    const pvAntes = alvo.pv;
    const r = yield* atacarB.call(this, u, alvo, atq, o);
    if (!r.acertou || r.imune) return r;
    // engolido que causa 1/4 dos PV de uma vez é expelido
    if (u.cond.engolido && u.cond.engolido.por === alvo.id && pvAntes - alvo.pv >= alvo.pvMax / 4) { delete u.cond.engolido; delete u.cond.preso; delete u.cond.agarrado; alvo.agarrando = null; this.msg(u.nome + ' rasga o caminho para fora!', 'info'); this.ev({ tipo: 'estado', id: u.id }); }
    if (alvo.vivo && r.dano > 0) {
      const bonus = [];
      if (emboscada) bonus.push(['Emboscada', r.dano, atq.dano.tipo]);
      if (mergulho) bonus.push(['Mergulho', Math.ceil(r.dano / 2), atq.dano.tipo]);
      if (o.investida && h && h.investida) bonus.push(['Investida', Math.ceil(r.dano / 2), atq.dano.tipo]);
      for (const [nome, n, tipo] of bonus) if (alvo.vivo) { this.msg('  ' + nome + ': +' + n + ' de dano.', 'acerto'); this.dano(alvo, n, tipo, u); }
      if (o.investida && h && h.investida && alvo.vivo) { alvo.cond.caido = true; this.msg('  ' + alvo.nome + ' cai.', 'erro'); }
    }
    if (mergulho) { u.mergulhou = false; u.cond.mergulho = true; }
    this.efeitosDoAcerto(u, alvo, atq, r);
    return r;
  };
  B.efeitosDoAcerto = function (u, alvo, atq, r) {
    const h = !u.pj && !u.forma ? u.hab : null, nome = atq.nome.toLowerCase();
    const serve = a => !a || nome.indexOf(a.toLowerCase()) >= 0 || !this.ataquesDe(u).some(q => q.nome.toLowerCase().indexOf(a.toLowerCase()) >= 0);
    // armas de metal que acertam gosmas e o Monstro da Ferrugem se corroem
    if (u.pj && alvo.hab && (alvo.hab.corrosao || alvo.hab.ferrugem)) this.corroer(u, 'arma');
    if (!h || !alvo.vivo) return;
    if (atq.semDano && h.veneno && serve(h.veneno.ataque)) this.envenenar(u, alvo, h.veneno);
    if (h.impores) for (const i of h.impores) if (serve(i.ataque)) this.impor(u, alvo, i.cond);
    if (h.drenos && !h.sucubo) for (const x of h.drenos) if (serve(x.ataque)) this.drenarAtributo(u, alvo, x);
    if (h.agarra && h.agarra.some(a => serve(a)) && alvo.vivo) this.agarrarPor(u, alvo, atq, null);
    if (h.afogar && serve(h.afogar.ataque) && this.agarrarPor(u, alvo, atq, null)) alvo.cond.agarrado.afoga = 1;
    if (h.aderencia) this.agarrarPor(u, alvo, atq, null);
    if (h.toquePedra) this.petrificarToque(u, alvo, 'Toque petrificante');
    if (h.corrosao) this.corroer(alvo, 'armadura');
    if (h.ferrugem) this.corroer(alvo, null);
    if (h.envelhecer) { const t = this.salvar(alvo, 'fort'); if (!t.ok) { const anos = d(4) * 10; alvo.envelhecido = (alvo.envelhecido || 0) + anos; if (alvo.elenco) alvo.elenco.envelhecido = alvo.envelhecido; this.msg('  ' + alvo.nome + ' envelhece ' + anos + ' anos.', 'erro'); } }
    if (h.engolir && serve(h.engolir.ataque) && this.ultimoD20 === 20) this.engolir(u, alvo, atq);
    if (/balor|planetar|solar/.test(u.monstroId) && this.ultimoD20 === 20 && /espada/.test(nome)) {
      const t = this.salvar(alvo, 'fort'); if (!t.ok) { this.msg('  Vorpal! ' + alvo.nome + ' fica com 0 PV.', 'morte'); this.dano(alvo, alvo.pv, '', u); }
    }
    if (u.monstroId === 'deva_movanico' && /espada/.test(nome) && alvo.vivo) { const n = d(6); this.msg('  +' + n + ' de fogo (Espada).', 'acerto'); this.dano(alvo, n, 'Fogo', u); }
    if (u.monstroId === 'deva_monadico' && /bast/.test(nome) && alvo.vivo && ((alvo.imu && /Constructo/.test(alvo.tipoTxt || '')) || (alvo.pj && METAL.includes(armBase(alvo))))) { const n = d(8); this.msg('  +' + n + ' de contusão (Bastão contra armadura de metal).', 'acerto'); this.dano(alvo, n, 'Contusão', u); }
    // golpes combinados na mesma vez
    const cont = u.golpes = u.golpes || {}, k = alvo.id + '|' + atq.nome.replace(/\s*\(.*/, ''); cont[k] = (cont[k] || 0) + 1;
    if (!alvo.vivo) return;
    if (h.abraco && /^garra/.test(nome) && cont[k] === 2) { const n = rolar(h.abraco); this.msg('  ' + u.nome + ' aperta ' + alvo.nome + ' num Abraço: ' + n + ' de contusão.', 'acerto'); this.dano(alvo, n, 'Contusão', u); }
    if (h.traseiras && /^garra/.test(nome) && cont[k] === 2) for (let i = 0; i < h.traseiras.vezes && alvo.vivo; i++) { const n = rolar(h.traseiras.dano); this.msg('  Garras traseiras: ' + n + ' de cortante.', 'acerto'); this.dano(alvo, n, 'Cortante', u); }
    if (u.monstroId === 'deva_astral' && /^ma/.test(nome) && cont[k] === 2) this.impor(u, alvo, 'atordoado');
    if (u.monstroId === 'manto_sombrio' && /^cauda/.test(nome) && cont[k] === 2) this.agarrarPor(u, alvo, atq, { nome: 'Aperto', dano: CC.lerDano('1d6 Contusão') });
    if (u.monstroId === 'annis' && Object.keys(cont).filter(x => x.indexOf(alvo.id + '|') === 0).reduce((s, x) => s + cont[x], 0) === 3) this.agarrarPor(u, alvo, atq, { nome: 'Aperto', dano: CC.lerDano('2d6 Contusão') });
  };
  const envenenarB = B.envenenar;
  B.envenenar = function (u, alvo, v) {
    if (alvo.imu && alvo.imu.dano.has('veneno')) { this.msg('  ' + alvo.nome + ' é imune a veneno.', 'info'); return; }
    if (!v.cond || alvo.imuneVeneno) return envenenarB.call(this, u, alvo, v);
    const t = this.salvar(alvo, 'fort', v.fort);
    if (t.ok) { this.msg('  ' + alvo.nome + ' resiste ao veneno (' + v.nome + ').', 'info'); return; }
    this.msg('  ' + alvo.nome + ' falha contra o veneno (' + v.nome + '). [' + t.r + ' > ' + t.v + ']', 'erro');
    if (v.cond === 'sono') { alvo.inconsciente = true; alvo.dormindo = true; this.msg('  ' + alvo.nome + ' adormece.', 'erro'); }
    else this.paralisar(alvo, d(4));
    this.ev({ tipo: 'estado', id: alvo.id });
  };

  /* ---------- início da batalha: criaturas que começam ocultas ---------- */
  const iniciarB = B.iniciar;
  B.iniciar = function () {
    iniciarB.call(this);
    this.emboscadas();
  };
  B.emboscadas = function () {
    const herois = this.unidades.filter(x => x.pj && this.ativo(x));
    let perc = null;
    for (const u of this.unidades) {
      const h = u.hab; if (u.pj || !h || u.cond.oculto || !(h.invisivel || h.emboscador || h.furtiva || h.camuflagem)) continue;
      if (h.invisivel) { u.cond.oculto = true; u.cond.emboscada = true; this.ev({ tipo: 'oculto', id: u.id, v: true }); continue; }
      if (perc === null) perc = Math.max(0, ...herois.map(x => this.rolar3d6(this.modoPericia(x, 'Percepção')) + (CC.bonusPericia ? CC.bonusPericia(x, 'Percepção') : 0)));
      const t = this.rolar3d6(false) + (h.furtiva || 0) + (h.camuflagem ? 4 : 0);
      if (t > perc) { u.cond.oculto = true; u.cond.emboscada = true; this.ev({ tipo: 'oculto', id: u.id, v: true }); }
    }
  };
  const revisarB = B.revisarOcultos;
  B.revisarOcultos = function (lado) {
    const guard = this.unidades.filter(u => u.cond.oculto && u.cond.emboscada && this.naMesa(u));
    guard.forEach(u => { u.cond.invisivel = u.cond.invisivel || { s: 1, emb: true }; });   // não se revela só por linha de visão
    revisarB.call(this, lado);
    for (const u of guard) {
      if (u.cond.invisivel && u.cond.invisivel.emb) delete u.cond.invisivel;
      const perto = this.unidades.some(x => x.lado !== u.lado && this.ativo(x) && this.dist(x, u) <= (u.hab && u.hab.invisivel ? 1 : 2));
      if (perto) { delete u.cond.emboscada; this.revelar(u, 'é descoberto'); }
    }
    for (const u of this.unidades) {   // Faro, ecolocalização e Sentidos às cegas descobrem quem está oculto por perto
      if (!u.cond.oculto || !this.naMesa(u)) continue;
      const x = this.unidades.find(q => q.lado !== u.lado && this.ativo(q) && q.hab && (q.hab.faro || q.hab.cegas) && this.dist(q, u) <= (q.hab.cegas ? 6 : 3));
      if (x) { delete u.cond.invisivel; delete u.cond.emboscada; this.revelar(u, 'é farejado por ' + x.nome); }
    }
  };
  const veB = B.ve;
  B.ve = function (obs, alvo) { if (obs.hab && obs.hab.cegas && this.dist(obs, alvo) <= 6) return true; return veB.call(this, obs, alvo); };
  B.esconder = function (u) {
    if (!this.podeEsconder(u)) return false;
    u.acao = false;
    const f = this.furtividade(u), quem = this.observadoresPotenciais(u), alerta = quem.some(x => x.hab && x.hab.alerta), mf = this.modoPericia(u, 'Furtividade', f.desv);
    const rp = this.rolar3d6(this.modoPercebem(quem)) + (alerta ? 4 : 0), t = this.osvald(u, this.rolar3d6(mf) + f.bonus, rp + 1, mf, f.bonus);
    if (t > rp) { u.furtTotal = t; u.cond.oculto = true; this.fx('aura', u, null, '#6a6a90'); this.msg(u.nome + ' se esconde e fica Oculto. [Furtividade ' + t + ' vs Percepção ' + rp + ']', 'info'); this.ev({ tipo: 'oculto', id: u.id, v: true }); }
    else this.msg(u.nome + ' tenta se esconder, mas é notado. [Furtividade ' + t + ' vs Percepção ' + rp + ']', 'erro');
    return true;
  };
  B.observadoresPotenciais = function (u) { return this.unidades.filter(x => x.lado !== u.lado && this.ativo(x)); };

  /* ---------- deslocamento ---------- */
  const alcanceB = B.alcance;
  B.alcance = function (u, orc) {
    if (!(u.hab && u.hab.terra)) return alcanceB.call(this, u, orc);
    const tc = this.tipoCel; this.tipoCel = function (q, r) { const t = tc.call(this, q, r); return t ? 'chao' : null; };
    let m; try { m = alcanceB.call(this, u, orc); } finally { delete this.tipoCel; if (this.tipoCel !== tc) this.tipoCel = tc; }
    for (const [k, v] of [...m]) if (this.cels(u, v.pos).some(c => this.tipoCel(c.q, c.r) === 'pedra')) m.delete(k);
    return m;
  };

  /* ---------- início e fim das vezes ---------- */
  const faseB = B.comecarFase;
  B.comecarFase = function () {
    const lado = this.ordem[this.idxFase];
    // Regeneração: antes de tudo, no início da vez da criatura
    for (const u of this.unidades) {
      if (u.lado !== lado || !u.vivo || u.fugiu || !u.pos) continue;
      u.golpes = {}; delete u.cond.mergulho;
      const h = u.hab; if (!h || !h.regen) continue;
      if (u.regenParada) { u.regenParada--; continue; }
      if (u.pv < u.pvMax) { const g = Math.min(h.regen.n, u.pvMax - u.pv); u.pv += g; this.msg(u.nome + ' regenera ' + g + ' PV.', 'info'); this.ev({ tipo: 'cura', id: u.id, n: g }); if (u.inconsciente && u.pv > 0 && !u.dormindo) { u.inconsciente = false; this.msg(u.nome + ' se levanta.', 'erro'); this.ev({ tipo: 'estado', id: u.id }); } }
    }
    faseB.call(this);
    if (this.fim) return;
    for (const u of this.unidades) if (u.lado === lado && this.naMesa(u) && u.cond.esporos > 0) { u.cond.esporos--; const n = d(2); this.msg(u.nome + ' sofre com os esporos: ' + n + '.', 'erro'); this.dano(u, n, 'Veneno', null); if (!u.cond.esporos) delete u.cond.esporos; }
    this.aplicarImunidades();
    for (const u of this.unidades) if (u.lado === lado && u.pj && u.forma && u.agarrando && u.segAtq && this.ativo(u)) this.constringir(u);   // Druida em forma de serpente
    for (const u of this.unidades) {
      if (u.lado !== lado || !this.naMesa(u)) continue;
      if (u.cond.atordoado) { u.acao = false; u.reacao = false; }
      if (u.cond.confuso && this.confusao) this.confusao(u);
    }
    // olhares, fedor e aura de fogo atingem quem começa a vez
    for (const u of this.unidades) {
      const h = u.hab; if (!h || u.lado !== lado || !this.ativo(u)) continue;
      if (h.olharParalisante || h.olharMortal || h.olharBeleza) this.olhar(u);
    }
    for (const x of this.unidades) if (x.lado === lado && x.inconsciente && this.naMesa(x)) for (const u of this.unidades) {   // a Aura de fogo fere também quem está Inconsciente
      if (u.lado === lado || !u.hab || !u.hab.auraFogo || !this.ativo(u) || !x.vivo || this.dist(x, u) > 1) continue;
      const n = d(6); this.msg(x.nome + ' queima na Aura de fogo de ' + u.nome + ': ' + n + '.', 'erro'); this.dano(x, n, 'Fogo', u);
    }
    for (const x of this.unidades) {
      if (x.lado !== lado || !this.ativo(x)) continue;
      for (const u of this.inimigos(x)) {
        const h = u.hab; if (!h || !this.ativo(u)) continue;
        if (h.auraFogo && this.dist(x, u) <= 1) { const n = d(6); this.msg(x.nome + ' queima na Aura de fogo de ' + u.nome + ': ' + n + '.', 'erro'); this.dano(x, n, 'Fogo', u); }
        if (h.fedor && this.dist(x, u) <= 2 && !x.cond.fedor && !(x.imuneFedor || {})[u.id]) {
          const t = this.salvar(x, 'fort');
          if (t.ok) { (x.imuneFedor = x.imuneFedor || {})[u.id] = 1; this.msg(x.nome + ' suporta o Fedor de ' + u.nome + '.', 'info'); }
          else { x.cond.fedor = { rodadas: d(4) }; this.msg(x.nome + ' passa mal com o Fedor de ' + u.nome + ' (Desvantagem nos ataques).', 'erro'); this.ev({ tipo: 'estado', id: x.id }); }
        }
        if (u.monstroId === 'bruxa_do_mar' && x.pj && !(x.viuBruxa) && this.dist(x, u) <= 12 && this.veAlvo(x, u)) { x.viuBruxa = true; this.drenarAtributo(u, x, { attr: 'for', nome: 'força', n: d(4), res: 'von', dur: '600 rodadas' }); }
      }
    }
    this.checarFim();
  };
  const NOMES_F = /^(Maren|Gude|Lise|Oda|Nilda|Sela|Ivete|Pia|Berta)\b/;   // ajudantes mulheres, como em visual.js
  const ehMulher = x => (x.elenco || x).sexo === 'F' || !!(x.ajudante && NOMES_F.test(x.nome || ''));
  B.olhar = function (u) {
    const h = u.hab;
    for (const x of this.unidades) {
      if (x.lado === u.lado || !this.ativo(x) || this.dist(u, x) > 6 || !this.veAlvo(u, x)) continue;
      if (x.cond.desviaOlhar || x.cond.cego || (x.imu && x.imu.cond.has('cego')) || this.imunePoder(x, u, 'olhar')) continue;   // quem já passou no teste está imune por 1 dia
      this.fx('raio', u, x, '#d8b0d8');
      const passou = () => this.resistiuPoder(x, u, 'olhar');
      if (h.olharParalisante && !x.cond.paralisado) { const t = this.salvar(x, 'von'); if (!t.ok) this.paralisar(x, d(4)); else { passou(); this.msg(x.nome + ' resiste ao olhar de ' + u.nome + '.', 'info'); } }
      if (h.olharMortal && this.temEspelho(x)) this.msg('  ' + x.nome + ' acompanha ' + u.nome + ' pelo reflexo no espelho e não sofre o Olhar mortal.', 'info');
      else if (h.olharMortal && !x.cond.atordoado) { const t = this.salvar(x, 'fort'); if (!t.ok) { this.msg(x.nome + ' falha diante do Olhar mortal de ' + u.nome + '.', 'morte'); this.atordoar(x, d(4)); const n = Math.floor(x.pv / 2); if (n) this.dano(x, n, '', u); } else { passou(); this.msg(x.nome + ' resiste ao olhar de ' + u.nome + '.', 'info'); } }
      if (h.olharBeleza && !x.cond.cego && !ehMulher(x)) {   // Olhar de beleza: mulheres não são afetadas
        const t = this.salvar(x, 'fort'); if (t.ok) passou(); else { x.cond.cego = { rodadas: 0, perm: true }; this.msg(x.nome + ' fica Cego diante da beleza de ' + u.nome + '.', 'erro'); this.ev({ tipo: 'estado', id: x.id }); } }
    }
  };
  const fimVezB = B.fimVez;
  B.fimVez = function (u) {
    fimVezB.call(this, u);
    if (!this.naMesa(u)) return;
    for (const k of ['atordoado', 'fedor', 'ofuscado']) { const c = u.cond[k]; if (c && typeof c === 'object' && --c.rodadas <= 0) { delete u.cond[k]; this.msg(u.nome + ' se recupera (' + (NOME_COND[k] || cap(k)) + ').', 'info'); this.ev({ tipo: 'estado', id: u.id }); } }
    const ag = u.cond.agarrado;
    if (ag && ag.afoga && u.vivo) {   // Afogamento e sufocamento, sem a folga de seis rodadas
      const t = this.salvar(u, 'fort');
      if (!t.ok) { const n = CC.rolarTxt(ag.afoga, 4); ag.afoga++; this.msg(u.nome + ' se afoga: ' + n + ' de dano.', 'erro'); this.dano(u, n, '', null); }
    }
    this.devolverDreno(u);
    this.aplicarImunidades();
  };
  const checarB = B.checarFim;
  B.checarFim = function () {
    if (this.aplicarImunidades) this.aplicarImunidades();
    checarB.call(this);
    if (this.fim === 'vitoria' && !this.avisouRegen && this.unidades.some(x => !x.pj && x.vivo && x.inconsciente && x.hab && x.hab.regen && x.hab.regen.tipos)) { this.avisouRegen = true; this.msg('O grupo queima os corpos que ainda se regeneravam.', 'info'); }
  };

  /* ---------- ações especiais das criaturas ---------- */
  B.alvosPerto = function (u, raio) { return this.inimigos(u).filter(x => this.ativo(x) && this.dist(u, x) <= raio); };
  const NA_ACAO = (b, u, txt, cor) => { u.acao = false; b.revelar(u, 'age'); b.msg(u.nome + ' ' + txt, 'magia'); b.fx('aura', u, null, cor || '#d0a0ff'); b.fx('burst', u, null, cor || '#d0a0ff'); };
  B.testarArea = function (u, lista, res, falha, medo) {   // medo: teste contra Assustado ou Apavorado (Coragem do Paladino, itens, Libertar a Mente)
    for (const x of lista) {
      const t = this.salvar(x, res, 0, medo);
      if (t.ok) this.msg('  ' + x.nome + ' resiste. [' + t.r + ' ≤ ' + t.v + ']', 'info');
      else { this.msg('  ' + x.nome + ' falha. [' + t.r + ' > ' + t.v + ']', 'erro'); falha.call(this, x); }
    }
  };
  /* Habilidades próprias de uma criatura, descritas na ficha dela. `usos` é por combate, salvo indicação. */
  const ESPECIAIS = {
    esfinge: [{ usos: 3, raio: 6, min: 1, f(u) {
      const n = u.usosEsp.rugido = (u.usosEsp.rugido || 0) + 1;
      if (n === 1) { NA_ACAO(this, u, 'solta o primeiro rugido.', '#ffd86b'); this.testarArea(u, this.alvosPerto(u, 12), 'von', x => this.assustar(x, u, d(4)), true); }
      else if (n === 2) { NA_ACAO(this, u, 'solta o segundo rugido.', '#ffd86b'); this.testarArea(u, this.alvosPerto(u, 6), 'fort', x => this.atordoar(x, d(4))); }
      else { NA_ACAO(this, u, 'solta o terceiro rugido.', '#ffd86b'); this.testarArea(u, this.alvosPerto(u, 6), 'fort', x => this.drenarSem(x, 'for', d(4))); }
    } }],
    fenix: [{ usos: 1, raio: 6, min: 1, f(u) { NA_ACAO(this, u, 'grita.'); this.testarArea(u, this.alvosPerto(u, 6), 'von', x => this.assustar(x, u, d(4)), true); } }],
    erinyes: [{ usos: 1, raio: 12, min: 1, f(u) { NA_ACAO(this, u, 'mostra a sua presença terrível.'); this.testarArea(u, this.alvosPerto(u, 12), 'von', x => this.assustar(x, u, d(4)), true); } }],
    manto_sombrio: [{ usos: 1, raio: 6, min: 1, f(u) { NA_ACAO(this, u, 'geme.'); this.testarArea(u, this.alvosPerto(u, 6), 'von', x => this.atordoar(x, d(4))); } }],
    vrock: [
      { usos: 1, raio: 1, min: 1, f(u) { NA_ACAO(this, u, 'solta esporos.', '#8fe05a'); for (const x of this.alvosPerto(u, 1)) { const n = d(8); this.dano(x, n, 'Veneno', u); if (!(x.imu && x.imu.dano.has('veneno'))) x.cond.esporos = 10; } } },
      { usos: 1, raio: 6, min: 2, f(u) { NA_ACAO(this, u, 'grita.'); this.testarArea(u, this.alvosPerto(u, 6), 'fort', x => this.atordoar(x, 1)); } }],
    golem_de_pedra: [{ usos: 1, raio: 2, min: 1, f(u) { NA_ACAO(this, u, 'lança a lentidão.'); this.testarArea(u, this.alvosPerto(u, 2), 'fort', x => { x.cond.lento = { rodadas: d(4) }; this.ev({ tipo: 'estado', id: x.id }); }); } }],
    solar: [{ usos: 1, raio: 30, min: 1, f(u) { NA_ACAO(this, u, 'dispara a flecha da justiça.', '#fff3b0'); const x = this.alvosPerto(u, 30).sort((a, b) => b.pv - a.pv)[0]; this.fx('proj', u, x, '#fff3b0'); this.testarArea(u, [x], 'fort', y => this.dano(y, y.pv, '', u)); } }],
    bruxa_verde: [{ usos: 99, raio: 6, min: 1, chance: 40, f(u) { const x = this.alvosPerto(u, 6).find(y => !y.cond.fraqueza); if (!x) return false; NA_ACAO(this, u, 'enfraquece ' + x.nome + '.'); this.testarArea(u, [x], 'von', y => { y.cond.fraqueza = true; this.ev({ tipo: 'estado', id: y.id }); }); } }],
    driade: [{ usos: 3, raio: 6, min: 1, chance: 70, f(u) { const x = this.alvosPerto(u, 6).find(y => !y.cond.enfeiticado); if (!x) return false; NA_ACAO(this, u, 'encanta ' + x.nome + '.'); if (this.semEncanto(x, u)) return true; this.ctxMente = true; const t = this.salvar(x, 'von', -10); this.ctxMente = false; if (!t.ok) { x.cond.enfeiticado = { por: u.id }; this.msg('  ' + x.nome + ' fica Enfeitiçado.', 'erro'); this.ev({ tipo: 'estado', id: x.id }); } else this.msg('  ' + x.nome + ' resiste.', 'info'); } }]
  };
  B.drenarSem = function (alvo, attr, n) {   // perda temporária de atributo sem teste próprio (o teste já foi feito)
    if (!alvo.pj) return; n = CC.tirarAtributo(alvo, attr, n); (alvo.drenos = alvo.drenos || []).push({ attr, n, rod: 600 });
    this.msg('  ' + alvo.nome + ' perde ' + n + ' de Força.', 'erro');
  };

  B.habilidadeAtiva = function (u) {   // devolve true se a criatura gastou a ação
    const h = u.hab; if (!h || !u.acao || u.cond.assustado || u.cond.apavorado) return false;
    const herois = this.inimigos(u).filter(x => this.ativo(x)); if (!herois.length) return false;
    const perto = n => herois.filter(x => this.dist(u, x) <= n);
    u.cdEsp = u.cdEsp || {};
    for (const [i, e] of (ESPECIAIS[u.monstroId] || []).entries()) {
      const k = 'e' + i; if ((u.usosEsp[k] || 0) >= e.usos || perto(e.raio).length < e.min || (e.chance && d(100) > e.chance)) continue;
      if (e.f.call(this, u) === false) continue; u.usosEsp[k] = (u.usosEsp[k] || 0) + 1; this.checarFim(); return true;
    }
    if (h.lamento && !u.usosEsp.lamento && perto(6).length) {
      u.usosEsp.lamento = 1; NA_ACAO(this, u, 'solta o Lamento mortal!', '#a0c0ff');
      for (const x of perto(6)) { const t = this.salvar(x, 'fort'); if (!t.ok) { const n = Math.floor(x.pv / 2); if (n) this.dano(x, n, '', u); x.cond.apavorado = { rodadas: d(4), fonte: u.id }; this.msg('  ' + x.nome + ' fica Apavorado.', 'erro'); } else this.assustar(x, u, d(4)); }
      this.checarFim(); return true;
    }
    if (h.animar && !u.usosEsp.animar) {
      const def = def_(u.monstroId), vagas = this.livresPerto(u, 12).slice(1, 3);
      if (vagas.length) {
        u.usosEsp.animar = 1; NA_ACAO(this, u, 'anima duas árvores.', '#7acb6a');
        vagas.forEach((v, i) => { const m = this.novaCriatura(def, u, { q: v.q, r: v.r }, 'Árvore animada ' + (i + 1)); m.hab.animar = false; m.deslM = 3; m.xp = 0; m.ataques = m.ataques.filter(a => /punho/i.test(a.nome)).concat(m.ataques.some(a => /punho/i.test(a.nome)) ? [] : m.ataques.slice(0, 1)); });
        return true;
      }
    }
    if (h.grito && !u.usosEsp.grito && perto(6).length) { u.usosEsp.grito = 1; u.acao = false; this.msg(u.nome + ' grita, e o grito se ouve a 300 m.', 'erro'); this.fx('onda', null, null, '#ffd0d0', { ponto: u.pos, raio: 6 }); return true; }
    if (h.canto && !u.usosEsp.canto) {
      const alvos = herois.filter(x => !x.cond.enfeiticado && !this.semEncanto(x, u));
      if (alvos.length) { u.usosEsp.canto = 1; NA_ACAO(this, u, 'canta.', '#ff8fc0'); this.ctxMente = true; this.testarArea(u, alvos, 'von', x => { x.cond.enfeiticado = { por: u.id }; x.cond.ordem = 'venha'; x.ordemPor = u.id; this.msg('  ' + x.nome + ' fica Enfeitiçado e se aproxima.', 'erro'); this.ev({ tipo: 'estado', id: x.id }); }); this.ctxMente = false; this.checarFim(); return true; }
    }
    if (h.enfeiticar && !h.sucubo && !this.unidades.some(x => x.cond.enfeiticado && x.cond.enfeiticado.por === u.id) && d(100) <= 60) {
      const x = perto(6).filter(y => !y.cond.enfeiticado && this.veAlvo(u, y))[0]; if (x && this.enfeiticar(u, x)) return true;
    }
    if (u.soproCd === undefined) u.soproCd = 0;
    if (h.soproPedra && !(u.soproCd > 0)) {
      const sp = this.melhorSopro(u);
      if (sp) { u.soproCd = d(4); NA_ACAO(this, u, 'sopra o Sopro petrificante.', '#b0b0a0'); for (const x of this.alvosCone(u, sp.mira).filter(x => x.lado !== u.lado && this.ativo(x))) this.petrificarToque(u, x, 'Sopro petrificante'); this.checarFim(); return true; }
    }
    if (h.nuvem && !(u.cdEsp.nuvem > 0) && perto(2).length) {
      u.cdEsp.nuvem = d(4); NA_ACAO(this, u, 'solta uma Nuvem ácida.', '#8fe05a'); const dano = CC.rolarTxt(3, 4); this.emArea = true;
      this.fx('onda', null, null, '#8fe05a', { ponto: u.pos, raio: 2 });
      for (const x of this.unidades.filter(x => x !== u && this.naMesa(x) && this.dist(u, x) <= 2 && this.veAlvo(u, x))) { const t = this.salvar(x, 'ref'), v = this.metadeRef(x, dano, t.ok); if (v) this.dano(x, v, 'Ácido', u); }
      this.emArea = false; this.checarFim(); return true;
    }
    if (h.turbilhao && !(u.cdEsp.turbilhao > 0) && perto(1).filter(x => this.tamIdx(x) <= 2).length) {
      u.cdEsp.turbilhao = d(4); NA_ACAO(this, u, 'gira em Turbilhão.', '#c0e0ff');
      this.testarArea(u, perto(1).filter(x => this.tamIdx(x) <= 2), 'fort', x => {
        const op = this.livresPerto(x, 4).filter(v => hd(v, x.pos) === 4 && hd(v, u.pos) > hd(x.pos, u.pos))[0];
        if (op) { const ant = { q: x.pos.q, r: x.pos.r }, h = this.nivel(x); x.pos = { q: op.q, r: op.r }; this.ev({ tipo: 'mover', id: x.id, caminho: [ant, x.pos] }); this.queda(x, h); }
        x.cond.caido = true; this.ev({ tipo: 'estado', id: x.id });
      });
      this.verificarAgarrar(); return true;
    }
    if (h.filamentos && !(u.cdEsp.fil > 0)) {
      const alvos = perto(10).filter(x => this.dist(u, x) > 1 && !x.cond.agarrado && this.veAlvo(u, x)).slice(0, h.filamentos);
      if (alvos.length) {
        u.cdEsp.fil = 2; u.acao = false; const bonus = Math.max(1, ...u.ataques.map(a => a.bonus));
        for (const x of alvos) { const r = this.d20(false, false), ok = r.nat === 20 || (r.nat !== 1 && r.nat + bonus + this.modAltura(u, x) >= this.ca(x, u)); this.msg(u.nome + ' lança um filamento em ' + x.nome + (ok ? ' e o prende.' : ' e erra.'), ok ? 'acerto' : 'erro'); if (ok && this.agarrarPor(u, x, null, null)) { x.cond.agarrado.filamento = true; if (h.drenos) this.drenarAtributo(u, x, h.drenos[0]); } }
        return true;
      }
    }
    return false;
  };
  const verAgarrarB = B.verificarAgarrar;
  B.verificarAgarrar = function () {   // o filamento segura à distância
    const fil = this.unidades.filter(x => x.cond.agarrado && x.cond.agarrado.filamento);
    const guard = fil.map(x => [x, x.cond.agarrado]); fil.forEach(x => delete x.cond.agarrado);
    verAgarrarB.call(this);
    for (const [x, c] of guard) { const h = this.u(c.por); if (h && this.ativo(h)) x.cond.agarrado = c; }
  };
  B.puxarFilamentos = function (u) {
    for (const x of this.unidades) {
      const c = x.cond.agarrado; if (!c || !x.pos || !x.vivo || !c.filamento || c.por !== u.id || this.dist(u, x) <= 1) continue;
      for (let i = 0; i < 2 && this.dist(u, x) > 1; i++) {
        const op = DIRS.map(([q, r]) => ({ q: x.pos.q + q, r: x.pos.r + r })).filter(p => this.tipoCel(p.q, p.r) && this.tipoCel(p.q, p.r) !== 'pedra' && !this.quemOcupa(p.q, p.r, x)).sort((a, b) => hd(a, u.pos) - hd(b, u.pos))[0];
        if (!op || hd(op, u.pos) >= hd(x.pos, u.pos)) break;
        const ant = { q: x.pos.q, r: x.pos.r }, h = this.nivel(x); x.pos = op; this.ev({ tipo: 'mover', id: x.id, caminho: [ant, op] }); this.queda(x, h);
      }
      this.msg(u.nome + ' puxa ' + x.nome + ' pelo filamento.', 'erro');
    }
  };
  B.atacarEmArea = function (u) {   // enxames, cardumes e mofos: quem está no espaço ou adjacente sofre o dano, com Reflexos para metade
    const herois = this.inimigos(u).filter(x => this.ativo(x)); if (!herois.length) return;
    let alvo = herois.slice().sort((a, b) => this.dist(u, a) - this.dist(u, b))[0];
    if (this.dist(u, alvo) > 1) this.iaAproximar(u, alvo, 1);
    const at = herois.filter(x => this.dist(u, x) <= 1 && this.nivel(u) === this.nivel(x)); if (!at.length || !u.acao) return;
    u.acao = false; const dano = rolar(u.area.dano);
    this.msg(u.nome + ' ataca em área (' + u.area.nome + '): ' + dano + ' de ' + u.area.tipo.toLowerCase() + ', Reflexos para metade.', 'acerto');
    for (const x of at) { const t = this.salvar(x, 'ref'), n = this.metadeRef(x, dano, t.ok); this.msg('  ' + x.nome + (t.ok ? ' resiste' : ' falha') + ': ' + n + '.', t.ok ? 'info' : 'erro'); if (n) this.dano(x, n, u.area.tipo, u); if (u.hab.veneno && x.vivo) this.envenenar(u, x, u.hab.veneno); }
    this.checarFim();
  };
  B.teletransportar = function (u) {
    const herois = this.inimigos(u).filter(x => this.ativo(x)); if (!herois.length || u.moveu || u.mov <= 0) return;
    const alvo = herois.sort((a, b) => this.dist(u, a) - this.dist(u, b))[0]; if (this.dist(u, alvo) <= 1) return;
    for (const [, no] of this.alcance(u)) if (this.distPonto2(u, no.pos, alvo) <= 1) return;
    const op = this.livresPerto(u, 6).filter(v => this.distPonto2(u, v, alvo) === 1 && this.cels(u, v).every(c => this.tipoCel(c.q, c.r) && this.tipoCel(c.q, c.r) !== 'pedra' && !this.quemOcupa(c.q, c.r, u)))[0];
    if (!op) return;
    this.fx('burst', u, null, '#c080ff'); u.pos = { q: op.q, r: op.r }; u.mov = 0; u.moveu = true; this.ev({ tipo: 'mover', id: u.id, caminho: [u.pos, u.pos] }); this.fx('burst', u, null, '#c080ff');
    this.msg(u.nome + ' se teletransporta.', 'info');
  };
  /* frascos e sopros são efeitos de área: valem contra enxames em dobro */
  for (const k of ['arremessarFrasco', 'sopro']) {
    const f = B[k];
    B[k] = function () { this.emArea = true; try { return f.apply(this, arguments); } finally { this.emArea = false; } };
  }

  /* Texto de cada habilidade para o Bestiário (Livro dos Monstros, capítulo Habilidades) e avisos sobre o que não atua no combate. */
  CC.SEM_EFEITO = {
    'Imitar voz': 'sem efeito no combate do jogo',
    'Mudança de forma': 'no jogo, só a forma de combate é usada (salvo Súcubo e Homem-rato)',
    'Renascer': 'no jogo, a criatura vira cinzas e não volta na mesma batalha',
    'Jato': 'efeito não implementado',
    'Língua': ''
  };
})(typeof window !== 'undefined' ? window : globalThis);
