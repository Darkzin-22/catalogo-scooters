/* Vídeo da X26 Mochi. */
(function (raiz) {
  'use strict';
  const $ = id => document.getElementById(id);
  function montarVideo(video) {
    video.muted = true;
    const reproduzir = () => {
      if (!document.hidden && video.paused && !video.error) video.play().catch(() => {});
    };
    video.addEventListener('pause', reproduzir);
    video.addEventListener('canplay', reproduzir);
    document.addEventListener('visibilitychange', reproduzir);
    window.addEventListener('pageshow', reproduzir);
    document.addEventListener('click', reproduzir, {passive:true});
    if ('IntersectionObserver' in raiz) {
      new IntersectionObserver(([item]) => {
        if (item.isIntersecting) reproduzir();
      }).observe(video);
    }
    reproduzir();
  }

  function montar(modelos) {
    const filme = $('filme');
    if (!filme || filme.dataset.montado) return;
    filme.dataset.montado = '1';
    const mochi = modelos?.find(m => m?.id === 'x26-mochi' && m.visivel !== false);
    if (!mochi) {
      filme.hidden = true;
      document.querySelectorAll('a[href="#filme"]').forEach(a => { a.hidden = true; });
      return;
    }
    montarVideo($('video'));
  }
  raiz.Passeio = { montar };
})(window);
