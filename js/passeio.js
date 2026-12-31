/* Vídeo da BOT X26. */
(function (raiz) {
  'use strict';
  const $ = id => document.getElementById(id);
  const reduzir = raiz.matchMedia('(prefers-reduced-motion: reduce)');
  function montarVideo(filme) {
    const botao = $('playFilm');
    let visivel = false, pausado = false;
    function reproduzir() {
      filme.play().catch(() => { if (visivel && filme.paused) botao.hidden = false; });
    }
    function sincronizar() {
      if (!visivel || document.hidden) return filme.pause();
      if (!pausado && !reduzir.matches) reproduzir();
      else botao.hidden = !filme.paused;
    }
    botao.onclick = reproduzir;
    filme.addEventListener('play', () => { pausado = false; botao.hidden = true; });
    filme.addEventListener('pause', () => { if (visivel && !document.hidden) pausado = true; });
    document.addEventListener('visibilitychange', sincronizar);
    document.querySelectorAll('a[href="#filme"]').forEach(a => a.addEventListener('click', reproduzir));
    if ('IntersectionObserver' in raiz) {
      new IntersectionObserver(([entrada]) => {
        visivel = entrada.intersectionRatio >= .43;
        sincronizar();
      }, { threshold: [0, .43] }).observe(filme);
    }
  }

  function montar(modelos) {
    const filme = $('filme');
    if (!filme || filme.dataset.montado) return;
    filme.dataset.montado = '1';
    const bot = modelos?.find(m => m?.id === 'bot-x26' && m.visivel !== false);
    if (!bot) {
      filme.hidden = true;
      document.querySelectorAll('a[href="#filme"]').forEach(a => { a.hidden = true; });
      return;
    }
    montarVideo($('video'));
  }
  raiz.Passeio = { montar };
})(window);
