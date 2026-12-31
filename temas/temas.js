/* Visuais do site: lista, troca de visual e o motor que roda os fundos animados em canvas.
   Os desenhos de cada fundo ficam em temas/fundos.js (carregado depois deste arquivo, ele se registra com Temas.registra).
   As cores, letras e o véu sobre o fundo estão no temas.css.
   No site: Temas.inicial() no <head> aplica o visual guardado no aparelho (ou ?tema=id para ver sem salvar).
   Nomes de visuais antigos (como 'showroom', ainda guardados no banco ou no aparelho) caem no visual padrão. */
(function (raiz) {
  const lista = [
    { id: 'vidro-emblema', nome: 'Raio', descricao: 'Emblema vermelho em relevo com reflexos de metal', cor: '#0d080c' },
    { id: 'vidro-cristal', nome: 'Letras de cristal', descricao: 'Nome do modelo em cristal vermelho sobre uma base iluminada', cor: '#0d080c' },
    { id: 'vidro-estudio', nome: 'Estúdio do modelo', descricao: 'Garagem de exposição com luz nas portas', cor: '#0d080c', posicao: 'esquerda' },
    { id: 'vidro-rotor', nome: 'Disco de freio', descricao: 'Disco giratório e pinça da marca em vermelho', cor: '#0d080c' },
    { id: 'vidro-mural', nome: 'Mural dos modelos', descricao: 'Mural tipográfico que muda com a scooter', cor: '#0d080c' },
    {"id":"vidro-patio","nome":"Pátio de carga","descricao":"Contêineres com o nome do modelo e guindaste em movimento","base":"vidro-estudio","cor":"#0d080c","posicao":"esquerda"},
    {"id":"vidro-torii","nome":"Túnel tipográfico","descricao":"O nome da scooter percorre duas paredes que se encontram ao fundo.","base":"vidro-mural","cor":"#0d080c"},
    {"id":"vidro-forja","nome":"Aço em brasa","descricao":"Letras metálicas entre chapas de aço e faíscas","base":"vidro-cristal","cor":"#0d080c"},
    {"id":"vidro-autodromo","nome":"Eco de pista","descricao":"Letras em movimento deixam contornos vermelhos sobre o asfalto.","base":"vidro-mural","cor":"#0d080c"},
    {"id":"vidro-galeria","nome":"Parede de cartazes","descricao":"Cartazes do modelo sobem e descem em colunas de vermelho, preto e marfim.","base":"vidro-mural","cor":"#0d080c"},
    {"id":"vidro-alpino","nome":"Mural cruzado","descricao":"Duas faixas com o nome do modelo se cruzam em sentidos opostos.","base":"vidro-mural","cor":"#0d080c"},
    {"id":"vidro-painel","nome":"Giro máximo","descricao":"O ponteiro acelera, troca de marcha e desacelera junto à faixa do modelo.","base":"vidro-rotor","cor":"#0d080c"},
    {"id":"vidro-letreiro","nome":"Arena de LED","descricao":"O nome do modelo desliza por um painel curvo de LED vermelho.","base":"vidro-mural","cor":"#0d080c"},
    {"id":"vidro-tinta","nome":"Tinta vermelha","descricao":"Pinceladas de tinta sobre carvão e assinatura em branco","base":"vidro-mural","cor":"#0d080c"},
    {"id":"vidro-hangar","nome":"Hangar 09","descricao":"Portas industriais e faixas de segurança no piso","base":"vidro-estudio","cor":"#0d080c","posicao":"esquerda"},
  ];
  const PADRAO = 'vidro-cristal';
  const porId = Object.fromEntries(lista.map(t => [t.id, t]));
  const valido = id => (typeof id === 'string' && Object.hasOwn(porId, id) ? id : PADRAO);
  // Os estilos da campanha existem apenas na seção de ofertas e em suas miniaturas.
  const oferta = id => /^oferta-(ouro|etiqueta|podio|portal|pulso|sol|cromo|cofre)$/.test(id);
  const posicao = id => id === 'oferta-ouro' ? 'esquerda' : porId[valido(id)].posicao || 'direita';
  const fontesCarregadas = new Set();
  let previa = null;

  function carregaFonte(tema, doc) {
    if (!tema.fonte || fontesCarregadas.has(tema.fonte)) return;
    fontesCarregadas.add(tema.fonte);
    const l = doc.createElement('link');
    l.rel = 'stylesheet';
    l.href = `https://fonts.googleapis.com/css2?family=${tema.fonte}&display=swap`;
    doc.head.appendChild(l);
  }

  /* ---------- motor dos fundos em canvas ---------- */
  const movimento = raiz.matchMedia?.('(prefers-reduced-motion: reduce)');
  const fraco = () => (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;

  function motor(canvas, efeito, alvo, id, pausado) {
    const ctx = canvas.getContext('2d');
    /* resolução sempre inteira (1x ou 2x): nos testes, 1,5x chegou a ser 3 vezes mais lento que 2x, mesmo com menos pixels */
    let dpr = (raiz.devicePixelRatio || 1) > 1.1 ? 2 : 1;
    const central = canvas.parentElement.classList.contains('central');
    const mini = !!canvas.closest('.mini');
    const mostruario = alvo.classList?.contains('mostruario');
    const parado = () => pausado ?? movimento?.matches;
    let naTela = true, observador, tamanho, produto;
    const fator = fraco() ? 0.5 : 1;
    let w = 0, h = 0, estado = null, raf = 0, vivo = true, ultimo = 0, anterior = 0, espera = 0, tempo = 0;
    /* aparelho simples anima metade dos quadros; e o freio automático entra se os quadros começarem a atrasar */
    let metade = fator < 1, soma = 0, conta = 0, lentas = 0, aquece = 60;

    // Medimos a posição relativa uma vez por troca de modelo ou de tamanho.
    // O recuo da scooter nas ofertas deixa o letreiro no lugar original.
    function enquadramento(r) {
      const foto = alvo.querySelector('.vehicle');
      const b = foto?.getBoundingClientRect();
      const visivel = b && b.width && b.height;
      return {
        mini, posicao: posicao(id), marca: alvo.dataset.marca,
        simulador: !!foto?.closest('.simgrid'),
        x: visivel ? Math.round(b.left + b.width / 2 - r.left) : null,
        y: visivel ? Math.round(b.top + b.height / 2 - r.top) : null,
        altura: visivel ? Math.round(b.height) : null
      };
    }
    function mede(refaz) {
      const r = canvas.getBoundingClientRect();
      const nw = Math.round(r.width), nh = Math.round(r.height);
      if (!nw || !nh) return false;
      if (efeito.usaProduto && (mostruario || mini)) {
        const atual = enquadramento(r);
        if (!produto || Object.keys(atual).some(k => atual[k] !== produto[k])) refaz = true;
        produto = atual;
      }
      /* no celular a barra do navegador muda a altura ao rolar: só refaz se mudar de verdade */
      if (!refaz && estado && nw === w && (nh === h || (!central && !mini && !mostruario && Math.abs(nh - h) < 150))) return true;
      w = nw; h = nh;
      dpr = Math.min(dpr, Math.max(1, Math.sqrt((mini ? 420000 : 3300000) / (w * h))));
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      estado = efeito.cria(w, h, fator, central, { ...produto, dpr });
      return true;
    }
    /* freio automático: depois do primeiro segundo (a página ainda está carregando), vê o tempo médio entre os quadros
       a cada 90 quadros. Se ficar acima de 24 ms (menos de ~40 quadros por segundo) duas vezes seguidas, primeiro baixa
       a resolução para 1x; se ainda assim atrasar, passa a animar metade dos quadros. */
    function avalia(intervalo) {
      if (metade && dpr === 1) return;
      if (intervalo > 120 || document.hidden) return; /* pausa ou troca de aba não contam */
      if (aquece > 0) { aquece--; return; }
      soma += intervalo;
      if (++conta < 90) return;
      const media = soma / conta;
      soma = conta = 0;
      if (media < 24) { lentas = 0; return; }
      if (++lentas < 2) return;
      lentas = 0;
      if (dpr > 1) { dpr = 1; mede(true); } else metade = true;
    }
    function desenha(dt) {
      ctx.clearRect(0, 0, w, h);
      efeito.passo(ctx, estado, w, h, dt, tempo);
    }
    function quadro(t) {
      if (!vivo || !naTela || document.hidden || parado()) return;
      raf = requestAnimationFrame(quadro);
      if (anterior) avalia(t - anterior);
      anterior = t;
      // Luzes lentas não precisam acompanhar telas de 120 Hz. Miniaturas dividem o custo no painel.
      const fps = mini ? 12 : efeito.fps ? (metade ? 20 : efeito.fps) : (metade ? 30 : 60);
      if (ultimo && t - ultimo < 1000 / fps - 1.5) return;
      const intervalo = ultimo ? Math.min(120, t - ultimo) : 0;
      ultimo = t;
      tempo += intervalo;
      desenha(Math.min(3, intervalo / 16.67));
    }
    function sincroniza() {
      cancelAnimationFrame(raf);
      anterior = ultimo = 0;
      if (!vivo || !naTela || document.hidden || !mede()) return;
      desenha(0);
      if (!parado()) raf = requestAnimationFrame(quadro);
    }
    function aoMudarTamanho() {
      clearTimeout(espera);
      espera = setTimeout(sincroniza, 150);
    }
    raiz.addEventListener('resize', aoMudarTamanho);
    document.addEventListener('visibilitychange', sincroniza);
    movimento?.addEventListener?.('change', sincroniza);
    if ((mostruario || mini) && raiz.ResizeObserver) {
      tamanho = new raiz.ResizeObserver(sincroniza);
      tamanho.observe(canvas);
    }
    // A marca e a placa também devem usar a fonte local no primeiro quadro estático.
    const fonte = 'italic 900 120px Velo';
    if (efeito.usaProduto && document.fonts && !document.fonts.check(fonte)) {
      document.fonts.load(fonte).then(() => {
        if (vivo) { estado = null; sincroniza(); }
      }).catch(() => {});
    }
    // A vitrine e a faixa 360° só consomem quadros enquanto visíveis.
    if ((central || mostruario) && raiz.IntersectionObserver) {
      naTela = false;
      observador = new raiz.IntersectionObserver(([entrada]) => {
        naTela = entrada.isIntersecting;
        sincroniza();
      });
      observador.observe(canvas);
    } else {
      sincroniza();
    }
    return {
      id, canvas,
      atualiza(pausa = pausado) { pausado = pausa; sincroniza(); },
      get qualidade() { return { resolucao: dpr, metadeDosQuadros: metade }; },
      para() {
        vivo = false;
        cancelAnimationFrame(raf);
        clearTimeout(espera);
        raiz.removeEventListener('resize', aoMudarTamanho);
        document.removeEventListener('visibilitychange', sincroniza);
        movimento?.removeEventListener?.('change', sincroniza);
        observador?.disconnect();
        tamanho?.disconnect();
        ctx.clearRect(0, 0, w, h);
        if (mini) canvas.width = canvas.height = 1;
      }
    };
  }

  /* os desenhos chegam pelo temas/fundos.js; se a página já mostra um deles, ele começa a animar assim que chega */
  const efeitos = {};
  function registra(novos) {
    Object.assign(efeitos, novos);
    const raizDoc = document.documentElement;
    const id = raizDoc.getAttribute('data-tema');
    if (id && novos[id] && !raizDoc.__efeitoTema && !raizDoc.__semEfeito) ligaEfeito(id, raizDoc);
  }

  /* ---------- aplicar ---------- */
  function ligaEfeito(id, alvo, pausado) {
    const seletor = alvo === document.documentElement ? 'body > .fundo-tema > canvas' : '.fundo-tema > canvas';
    const canvas = alvo.querySelector(seletor);
    const atual = alvo.__efeitoTema;
    if (atual?.id === id && atual.canvas === canvas) return atual.atualiza(pausado);
    atual?.para();
    alvo.__efeitoTema = null;
    if (!canvas) {
      if (alvo.nodeType === 1 && document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
          if (alvo.getAttribute('data-tema') === id && !alvo.__efeitoTema && !alvo.__semEfeito) ligaEfeito(id, alvo, pausado);
        }, { once: true });
      }
      return;
    }
    const c = canvas.getContext('2d');
    if (!c) return;
    c.clearRect(0, 0, canvas.width, canvas.height);
    if (efeitos[id]) alvo.__efeitoTema = motor(canvas, efeitos[id], alvo, id, pausado);
  }

  function aplica(id, alvo = document.documentElement, opcoes = {}) {
    if (alvo === document.documentElement || !oferta(id)) id = valido(id);
    const tema = porId[id];
    alvo.setAttribute('data-tema', id);
    if (tema) carregaFonte(tema, document);
    if (alvo === document.documentElement) {
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', tema.cor);
    }
    alvo.__semEfeito = opcoes.efeito === false;
    if (alvo.__semEfeito) {
      alvo.__efeitoTema?.para();
      alvo.__efeitoTema = null;
    } else ligaEfeito(id, alvo, opcoes.pausado);
    return id;
  }

  function pausa(alvo, pausado) {
    alvo.__efeitoTema?.atualiza(pausado);
  }

  const cacheTema = 'cat_tema_rubi';
  function guarda(id) {
    try { localStorage.setItem(cacheTema, valido(id)); } catch (e) { /* aparelho sem espaço ou modo privado */ }
  }

  /* no site: ?tema=id mostra um visual sem salvar; senão, o último visual guardado neste aparelho (ou o padrão) */
  function inicial() {
    let id = null;
    try {
      const q = new URLSearchParams(location.search).get('tema');
      if (q && Object.hasOwn(porId, q)) { previa = q; id = q; }
      else id = localStorage.getItem(cacheTema);
    } catch (e) { /* sem acesso ao armazenamento */ }
    aplica(id || PADRAO);
  }

  raiz.Temas = { lista, padrao: PADRAO, aplica, pausa, posicao, guarda, inicial, valido, registra, get previa() { return previa; } };
})(window);
