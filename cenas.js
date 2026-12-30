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
  CC.porCena(document.getElementById('titulo'), 'titulo');
})();
