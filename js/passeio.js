/* Vídeo e detalhes da BOT X26. O giro do catálogo continua independente. */
(function (raiz) {
  'use strict';
  const $ = id => document.getElementById(id);
  const reduzir = raiz.matchMedia('(prefers-reduced-motion: reduce)');
  // Perfil, freio, frente, painel e vista em três quartos, independentemente
  // da posição das fotos no cadastro. Para a azul temos também os PNGs de origem.
  const cores = [
    { nome: 'EUA', amostra: '#1a47dd', prefixo: 'bot-x26-cor-', fotos: ['1797527233356', '1797527153164', '1797527193340', '1797527280873', '1797527173765'],
      originais: ['perfil', 'freio', 'frente', 'painel'] },
    { nome: 'Preto', amostra: '#141418', prefixo: 'bot-x26-preto-', fotos: ['1797616592142', '1797616681015', '1797616637283', '1797616727717', '1797616658762'] },
    { nome: 'Carbono', amostra: '#87888a', prefixo: 'novo-nova-cor-', fotos: ['1797367258684', '1797367504591', '1797367396912', '1797367577245', '1797367461511'] }
  ];
  // Em cada cor: centro horizontal, centro vertical e diâmetro do recorte
  // em frações da foto. A última medida é relativa à altura do arquivo.
  const partes = [
    { rotulo: 'Suspensão', grupo: 'Conforto', nome: 'Suspensão traseira', texto: 'A dupla de amortecedores traseiros ajuda a suavizar os impactos do caminho.',
      foto: 0, recorte: [[.265,.672,.315], [.212,.717,.352], [.203,.72,.336]] },
    { rotulo: 'Freios', grupo: 'Frenagem', nome: 'Freio a disco', texto: 'Na roda dianteira, as pastilhas pressionam o disco quando você aperta o manete.',
      foto: 1, recorte: [[.22,.736,.302], [.132,.809,.339], [.133,.804,.323]] },
    { rotulo: 'Pneus', grupo: 'Rodas', nome: 'Pneus largos', texto: 'O desenho em V dos sulcos vai do centro do pneu até as laterais.',
      foto: 2, recorte: [[.486,.815,.257], [.482,.874,.25], [.452,.865,.25]] },
    { rotulo: 'Farol', grupo: 'Iluminação', nome: 'Farol central', texto: 'Logo abaixo do guidão, duas luzes laterais acompanham o farol redondo.',
      foto: 2, recorte: [[.51,.416,.25], [.496,.398,.291], [.506,.396,.28]] },
    { rotulo: 'Painel', grupo: 'Instrumentos', nome: 'Painel digital', texto: 'Acompanhe a velocidade e a carga da bateria no visor central do guidão.',
      foto: 3, recorte: [[.506,.539,.237], [.50,.36,.28], [.50,.376,.295]] },
    { rotulo: 'Banco', grupo: 'Conforto', nome: 'Banco e encosto', texto: 'O banco alongado tem um encosto acolchoado para apoiar as costas.',
      foto: 0, recorte: [[.303,.463,.572], [.27,.49,.59], [.276,.488,.636]] }
  ];

  function caminho(cor, n) {
    return cor.originais?.[n] ? 'assets/bot/' + cor.originais[n] + '.png'
      : 'fotos/enviadas/' + cor.prefixo + cor.fotos[n] + '.webp';
  }

  // O navegador rasteriza a foto uma única vez, no tamanho final. Evita
  // esticar a camada já reduzida pelo navegador em monitores grandes.
  function enquadrar(img, diametro, [x, y, proporcao]) {
    const altura = Math.min(img.naturalHeight, Math.round(diametro / proporcao));
    const largura = Math.round(altura * img.naturalWidth / img.naturalHeight);
    img.style.width = largura + 'px';
    img.style.height = altura + 'px';
    img.style.left = Math.round(diametro/2 - x*largura) + 'px';
    img.style.top = Math.round(diametro/2 - y*altura) + 'px';
  }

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
    const visor = $('zoom');
    const moto = $('bot-inteira');
    const ampla = raiz.matchMedia('(min-width: 701px), (max-height: 600px) and (orientation: landscape)');
    let exibida, alvo = '', capa = '';
    function fotoInteira() {
      const src = caminho(cores[tom], 4);
      if (!ampla.matches || src === capa) return;
      capa = src;
      const img = new Image();
      img.alt = '';
      img.onload = () => {
        if (capa !== src) return;
        const camada = raiz.Vitrine.quadro(img, true);
        moto.replaceChildren(camada);
        if (!reduzir.matches) camada.animate?.([{opacity:0}, {opacity:1}], {duration:340});
      };
      img.onerror = () => { if (capa === src) moto.replaceChildren(); };
      img.src = src;
    }
    function exibirDetalhe() {
      const parte = partes[ativo];
      if (!visivel || !parte) return;
      fotoInteira();
      const chave = tom + '-' + ativo;
      if (alvo === chave) return;
      alvo = chave;
      const img = new Image();
      const recorte = parte.recorte[tom];
      img.alt = '';
      img.decoding = 'async';
      img.onload = () => {
        if (alvo !== chave) return;
        enquadrar(img, visor.clientWidth, recorte);
        exibida = { img, recorte };
        const velha = visor.lastElementChild;
        visor.replaceChildren(img);
        if (!reduzir.matches && velha) {
          visor.prepend(velha);
          velha.animate([{opacity:1}, {opacity:0}], {duration:300,fill:'forwards'}).onfinish = () => {
            if (velha !== exibida?.img) velha.remove();
          };
          img.animate([{opacity:0}, {opacity:1}], {duration:340});
        }
      };
      img.onerror = () => {
        if (alvo !== chave) return;
        visor.replaceChildren();
        exibida = null;
        visor.textContent = 'Foto indisponível';
      };
      img.src = caminho(cores[tom], parte.foto);
    }
    function ajustar() {
      if (exibida) enquadrar(exibida.img, visor.clientWidth, exibida.recorte);
      if (visivel) fotoInteira();
      agendar();
    }
    if ('ResizeObserver' in raiz) new ResizeObserver(ajustar).observe(visor);
    ampla.addEventListener?.('change', ajustar);
    $('stops').addEventListener('keydown', e => {
      if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      const i = (passos.indexOf(e.target) + (e.key === 'ArrowLeft' ? -1 : 1) + partes.length) % partes.length;
      passos[i].focus({ preventScroll: true });
      ir(i);
    });
    const amostras = tons.map(i => {
      const b = botao('paint', cores[i].nome, () => escolher(i));
      b.title = cores[i].nome;
      b.style.setProperty('--pintura', cores[i].amostra);
      return b;
    });
    function escolher(i) {
      tom = i;
      const cor = cores[tom];
      $('tom-bot').textContent = tom === 0 ? 'Azul EUA' : cor.nome;
      amostras.forEach((b, n) => b.setAttribute('aria-pressed', tons[n] === tom));
      exibirDetalhe();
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
      const h = palco.clientHeight;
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
        $('numero-peca').textContent = String(indice+1).padStart(2,'0');
        palco.style.setProperty('--angulo', (indice * 60) + 'deg');
        passos.forEach((b, i) => b.setAttribute('aria-pressed', i === indice));
        if (!reduzir.matches) {
          legenda.getAnimations?.().forEach(a => a.cancel());
          legenda.animate?.([{opacity:.42,translate:'0 10px'}, {opacity:1,translate:'0 0'}],
            { duration:390, easing:'cubic-bezier(.2,.65,.3,1)' });
        }
      }
      exibirDetalhe();
    }
    function mostrar(valor) {
      visivel = valor;
      agendar();
    }
    escolher(tom);
    if ('IntersectionObserver' in raiz) {
      new IntersectionObserver(([entrada]) => mostrar(entrada.isIntersecting), { rootMargin: '65% 0px' }).observe(area);
    } else mostrar(true);
    raiz.addEventListener('scroll', agendar, { passive: true });
    raiz.addEventListener('resize', ajustar);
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
