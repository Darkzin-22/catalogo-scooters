/* Vídeo e detalhes da BOT X26. O giro do catálogo continua independente. */
(function (raiz) {
  'use strict';
  const $ = id => document.getElementById(id);
  const reduzir = raiz.matchMedia('(prefers-reduced-motion: reduce)');
  const vertical = raiz.matchMedia('(max-width: 900px) and (orientation: portrait), (max-width: 900px) and (min-height: 501px)');

  // Os pontos de cada peça estão calibrados para os recortes locais de cada cor.
  // A ordem das fotos (perfil, freio, frente, painel) independe da ordem do cadastro.
  const cores = [
    { nome: 'EUA', amostra: '#1a47dd', prefixo: 'bot-x26-cor-', fotos: ['1797527233356', '1797527153164', '1797527193340', '1797527280873'] },
    { nome: 'Preto', amostra: '#141418', prefixo: 'bot-x26-preto-', fotos: ['1797616592142', '1797616681015', '1797616637283', '1797616727717'] },
    { nome: 'Carbono', amostra: '#87888a', prefixo: 'novo-nova-cor-', fotos: ['1797367258684', '1797367504591', '1797367396912', '1797367577245'] }
  ];
  const partes = [
    { rotulo: 'Suspensão', grupo: 'Conforto', nome: 'Suspensão traseira', texto: 'Dois amortecedores, um de cada lado da roda, suavizam os impactos do caminho.',
      foto: 0, xy: [[.209,.72], [.198,.717], [.215,.72]], escala: 1.8 },
    { rotulo: 'Freios', grupo: 'Frenagem', nome: 'Freio a disco', texto: 'Ao acionar o freio, as pastilhas pressionam o disco da roda dianteira e reduzem a velocidade.',
      foto: 1, xy: [[.162,.813], [.13,.82], [.15,.808]], escala: 1.88 },
    { rotulo: 'Pneus', grupo: 'Rodas', nome: 'Pneus largos', texto: 'Os sulcos em V se estendem do centro às laterais da banda de rodagem.',
      foto: 2, xy: [[.49,.89], [.5,.89], [.51,.88]], escala: 2.37 },
    { rotulo: 'Farol', grupo: 'Iluminação', nome: 'Farol central', texto: 'Logo abaixo do guidão, duas luzes laterais acompanham o farol redondo.',
      foto: 2, xy: [[.486,.353], [.496,.398], [.506,.396]], escala: 2.14 },
    { rotulo: 'Painel', grupo: 'Instrumentos', nome: 'Painel digital', texto: 'Acompanhe a velocidade e a carga da bateria no visor central do guidão.',
      foto: 3, xy: [[.5,.313], [.50,.36], [.50,.271]], escala: 1.87 },
    { rotulo: 'Banco', grupo: 'Conforto', nome: 'Banco e encosto', texto: 'O banco alongado termina em um encosto acolchoado para apoiar as costas.',
      foto: 0, xy: [[.26,.51], [.26,.51], [.23,.495]], escala: 1.27 }
  ];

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

  function montarDetalhes(area, tons) {
    const palco = area.querySelector('.pinned');
    const legenda = area.querySelector('.caption');
    const nav = document.querySelector('.nav');
    const trechos = partes.length - .5;
    let tom = tons[0], ativo = -1, visivel = false, quadro = 0;
    const limitar = p => Math.max(0, Math.min(1, p));
    function agendar() {
      if (visivel && !quadro) quadro = requestAnimationFrame(desenhar);
    }
    function ir(i) {
      if (i < 0 || i >= partes.length) {
        $(i < 0 ? 'filme' : 'giro')?.scrollIntoView({ behavior: 'instant' });
        return;
      }
      const inicio = area.getBoundingClientRect().top + raiz.scrollY - nav.offsetHeight;
      const top = inicio + (area.offsetHeight - palco.offsetHeight) * (i + .25) / trechos;
      // Seleção direta não precisa atravessar as peças intermediárias.
      raiz.scrollTo({ top, behavior: 'instant' });
      agendar();
    }
    function botao(grupo, nome, acao) {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', nome);
      b.onclick = acao;
      $(grupo).append(b);
      return b;
    }
    const passos = partes.map((parte, i) => {
      const b = botao('stops', parte.nome, () => ir(i));
      b.textContent = parte.rotulo;
      return b;
    });
    const fotos = cores[tom].fotos.map(() => {
      const img = new Image();
      img.alt = '';
      img.style.opacity = '0';
      img.decoding = 'async';
      img.onload = agendar;
      img.onerror = () => { img.style.opacity = '0'; agendar(); };
      $('zoom').append(img);
      return img;
    });
    const amostras = tons.map(i => {
      const b = botao('paint', cores[i].nome, () => escolher(i));
      b.title = cores[i].nome;
      b.style.setProperty('--pintura', cores[i].amostra);
      return b;
    });
    function escolher(i) {
      if (i === tom && fotos[0].src) return;
      tom = i;
      const cor = cores[tom];
      $('tom-bot').textContent = tom === 0 ? 'Azul EUA' : cor.nome;
      amostras.forEach((b, n) => b.setAttribute('aria-pressed', tons[n] === tom));
      fotos.forEach((img, n) => { img.src = 'fotos/enviadas/' + cor.prefixo + cor.fotos[n] + '.webp'; });
      agendar();
    }
    $('vejaBOT')?.addEventListener('click', () => {
      const nome = $('s-cor').textContent.trim().toLowerCase();
      const i = tons.find(k => cores[k].nome.toLowerCase() === nome || (k === 0 && nome.includes('azul')));
      escolher(i ?? tons[0]);
    });
    $('prevPart').onclick = () => ir(ativo - 1);
    $('nextPart').onclick = () => ir(ativo + 1);

    function desenhar() {
      quadro = 0;
      if (!visivel) return;
      const w = palco.clientWidth, h = palco.clientHeight;
      const progresso = (nav.offsetHeight - area.getBoundingClientRect().top) / Math.max(1, area.offsetHeight - h);
      const posicao = limitar(progresso) * trechos - .25;
      const indice = Math.min(partes.length - 1, Math.max(0, Math.round(posicao)));
      const parte = partes[indice];
      if (ativo !== indice) {
        ativo = indice;
        const [inicio, ...final] = parte.nome.split(' ');
        const destaque = document.createElement('span');
        destaque.textContent = final.join(' ');
        $('peca').replaceChildren(inicio + ' ', destaque);
        $('texto').textContent = parte.texto;
        $('tema').textContent = parte.grupo;
        passos.forEach((b, i) => b.setAttribute('aria-pressed', i === indice));
        if (!reduzir.matches) {
          legenda.getAnimations?.().forEach(a => a.cancel());
          legenda.animate?.([{opacity:.42,translate:'0 10px'}, {opacity:1,translate:'0 0'}],
            { duration:390, easing:'cubic-bezier(.2,.65,.3,1)' });
        }
      }
      // Somente a peça escolhida permanece em foco, mesmo com a rolagem parada a meio caminho.
      const img = fotos[parte.foto];
      if (!img.naturalWidth) return;
      const movel = vertical.matches;
      const ax = w * (movel ? .5 : .696), ay = h * (movel ? .314 : .465);
      const base = movel ? Math.min(h * .69, w * 1.22) : Math.min(h * 1.04, w * .72);
      const [x,y] = parte.xy[tom];
      const altura = base * parte.escala;
      const largura = altura * img.naturalWidth / img.naturalHeight;
      const deslocar = 'translate3d(' + (ax - x*largura) + 'px,' + (ay - y*altura) + 'px,0)';
      const mudar = img.style.opacity !== '1';
      img.style.height = base + 'px';
      img.style.width = 'auto';
      // Quando a vista frontal continua a mesma, a câmera desliza do pneu ao farol.
      img.style.transitionProperty = mudar ? 'opacity' : 'opacity, transform';
      img.style.transform = deslocar + ' scale(' + parte.escala + ')';
      if (mudar) {
        fotos.forEach(outro => { outro.style.opacity = outro === img ? '1' : '0'; });
      }
    }
    function mostrar(valor) {
      visivel = valor;
      if (visivel && !fotos[0].src) escolher(tom);
      agendar();
    }
    if ('IntersectionObserver' in raiz) {
      new IntersectionObserver(([entrada]) => mostrar(entrada.isIntersecting), { rootMargin: '65% 0px' }).observe(area);
    } else mostrar(true);
    raiz.addEventListener('scroll', agendar, { passive: true });
    raiz.addEventListener('resize', agendar);
    reduzir.addEventListener?.('change', agendar);
  }

  function montar(modelos) {
    const filme = $('filme'), area = $('partes');
    if (!filme || !area || filme.dataset.montado) return;
    filme.dataset.montado = '1';
    const bot = modelos?.find(m => m?.id === 'bot-x26' && m.visivel !== false);
    if (!bot) {
      filme.hidden = area.hidden = true;
      document.querySelectorAll('a[href="#filme"]').forEach(a => { a.hidden = true; });
      return;
    }
    montarVideo($('video'));
    const tons = cores.map((_, i) => i).filter(i => bot.cores?.some(cor =>
      cor?.fotos?.some(f => cores[i].fotos.some(id => f?.src?.includes(id)))
    ));
    if (tons.length) montarDetalhes(area, tons);
    else {
      area.hidden = true;
      document.querySelectorAll('a[href="#partes"]').forEach(a => { a.hidden = true; });
    }
  }
  raiz.Passeio = { montar };
})(window);
