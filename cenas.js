/* Cenário pintado atrás das telas fora de combate. Não contém regras. */
(function () {
  'use strict';
  const CC = window.CC;
  const PINTURA = { titulo: 'abertura' };
  CC.porCena = function (el, nome) {   // põe (ou troca) a pintura atrás do conteúdo de uma tela; se o arquivo faltar, fica o fundo liso
    const velho = el.querySelector(':scope > .cena'), arq = PINTURA[nome] || nome;
    if (velho && velho.dataset.arq === arq) return; if (velho) velho.remove();
    const d = document.createElement('div'); d.className = 'cena palco'; d.dataset.arq = arq; d.innerHTML = '<img class="pintura" alt="" draggable="false" src="arte/cenas/' + arq + '.webp">';
    d.firstChild.onerror = () => d.remove();
    el.insertBefore(d, el.firstChild);
  };
  /* ---------- cada estabelecimento de cada cidade tem a sua cena: arte/cenas/CIDADE_TIPO.webp ---------- */
  // Enquanto a cena de uma cidade não existe, vale a comum do tipo. Lista das prontas: ARTE.lojas.
  CC.cenaDe = tipo => { const c = CC.cidadeAtual && CC.cidadeAtual(), n = (c ? c.id : 'vila') + '_' + tipo; return ((CC.VIS.A.lojas || []).includes(n)) ? n : tipo; };
  // Geometria comum às cenas novas do mesmo tipo, em frações da pintura. fil: fileiras de mercadoria [altura, [trechos livres]]; borda: onde a pessoa some atrás do balcão; dono: centro dela.
  const GEO = {
    ferraria: { dono: .381, borda: .6655, fil: [[.21, [[.085, .70]]], [.375, [[.085, .315], [.45, .70]]], [.55, [[.085, .265], [.50, .70]]]] }
  };
  CC.geoDe = tipo => CC.cenaDe(tipo) !== tipo ? GEO[tipo] || null : null;
  // O proprietário, separado da cena: arte/donos/CIDADE_TIPO.webp; medidas em ARTE.donos: [largura, altura, quanto a mão passa da borda do balcão].
  CC.donoHTML = function (tipo) {
    const g = CC.geoDe(tipo), n = CC.cenaDe(tipo), m = (CC.VIS.A.donos || {})[n]; if (!g || !m) return '';
    return '<img class="dono" alt="" draggable="false" src="' + CC.VIS.U('arte/donos/' + n + '.webp') + '" style="left:' + 100 * (g.dono - m[0] / 2) + '%;top:' + 100 * (g.borda + m[2] - m[1]) + '%;width:' + 100 * m[0] + '%;height:' + 100 * m[1] + '%">';
  };
  CC.porCena(document.getElementById('titulo'), 'titulo');
})();
