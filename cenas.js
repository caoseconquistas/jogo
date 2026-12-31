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
  /* ---------- cada estabelecimento de cada cidade tem a sua cena, com quem atende já pintado nela: arte/cenas/CIDADE_TIPO.webp ---------- */
  // ARTE.lojas: { CIDADE_TIPO: { dir: até onde a pintura aparece antes do painel, fil: fileiras de mercadoria [altura, [trechos livres]] } }, em frações da pintura. Enquanto a cena de uma cidade não existe, vale a comum do tipo.
  CC.cenaDe = tipo => { const c = CC.cidadeAtual && CC.cidadeAtual(), n = (c ? c.id : 'vila') + '_' + tipo; return (CC.VIS.A.lojas || {})[n] ? n : tipo; };
  CC.geoDe = tipo => (CC.VIS.A.lojas || {})[CC.cenaDe(tipo)] || null;
  CC.porCena(document.getElementById('titulo'), 'titulo');
})();
