/* Visuais do site: lista, troca de visual e o motor que roda os fundos animados em canvas.
   Os desenhos de cada fundo ficam em temas/fundos.js (carregado depois deste arquivo, ele se registra com Temas.registra).
   As cores, letras e o véu sobre o fundo estão no temas.css.
   No site: Temas.inicial() no <head> aplica o visual guardado no aparelho (ou ?tema=id para ver sem salvar).
   Nomes de visuais antigos (como 'showroom', ainda guardados no banco ou no aparelho) caem no visual padrão. */
(function (raiz) {
  const lista = [
    { id: 'box-grafite', nome: 'Box grafite', descricao: 'Duas faixas de luz vermelha percorrem as paredes inclinadas do estúdio.', cor: '#09090b' },
    { id: 'tunel-rubi', nome: 'Túnel rubi', descricao: 'Arcos finos avançam devagar e deixam reflexos no piso escuro.', cor: '#0a0a0c' },
    { id: 'eclipse-rubi', nome: 'Eclipse', descricao: 'Um brilho vermelho contorna um disco preto ao fundo.', cor: '#070708' },
    { id: 'asfalto', nome: 'Asfalto', descricao: 'A garoa e os reflexos no asfalto dão movimento às luzes da rua.', cor: '#040406' },
    { id: 'carbono-rubi', nome: 'Carbono', descricao: 'Um reflexo prateado desliza pelas faixas vermelhas sobre a fibra de carbono.', cor: '#09090b' },
    { id: 'seda', nome: 'Seda', descricao: 'Dobras de tecido preto ondulam com reflexos em vermelho escuro.', cor: '#080609' },
    { id: 'curva', nome: 'Curva', descricao: 'Rastros de lanternas vermelhas acompanham as curvas de uma estrada à noite.', cor: '#040405' },
    { id: 'laminas', nome: 'Lâminas', descricao: 'Luzes vermelhas passam entre lâminas verticais de metal preto.', cor: '#070608' },
    { id: 'espelho', nome: 'Espelho', descricao: 'Uma linha de luz vermelha se reflete nas ondulações de um espelho de água.', cor: '#060607' },
    { id: 'feixes', nome: 'Feixes', descricao: 'Fachos de luz vermelha atravessam a névoa do estúdio.', cor: '#050507' },
    { id: 'pista', nome: 'Faixas de pista', descricao: 'Riscos de velocidade deslizam entre as diagonais vermelhas e os filetes brancos.', cor: '#151115', fonte: 'Saira:ital,wght@1,600;1,700;1,800;1,900' },
    { id: 'plasma', nome: 'Tempestade de plasma', descricao: 'Descargas brancas e vermelhas percorrem as laterais e se dividem em novos raios.', cor: '#180d14', fonte: 'Oxanium:wght@500;600;700;800' },
    { id: 'tunel', nome: 'Túnel de luz', descricao: 'Pórticos vermelhos e brancos avançam em perspectiva, criando profundidade.', cor: '#170d12', fonte: 'Tomorrow:wght@500;600;700;800' },
    { id: 'comercio', nome: 'Rua de comércio', descricao: 'Vitrines e marquises iluminam a calçada enquanto carros espalham reflexos pelo asfalto.', cor: '#211019', fonte: 'Barlow+Condensed:wght@500;600;700;800;900' },
    { id: 'chamas', nome: 'Chamas de arrancada', descricao: 'Chamas vermelhas se erguem dos cantos enquanto faíscas sobem pelas bordas.', cor: '#110a0e', fonte: 'Teko:wght@500;600;700' },
    { id: 'carbono', nome: 'Fibra de carbono', descricao: 'Uma faixa de luz vermelha percorre a trama preta em relevo.', cor: '#0c0b0d', fonte: 'Rajdhani:wght@500;600;700' },
    { id: 'viaduto', nome: 'Sob o viaduto', descricao: 'Faróis e lanternas deixam rastros no asfalto e no viaduto, com a cidade iluminada ao fundo.', cor: '#120c12', fonte: 'Oswald:wght@500;600;700' },
    { id: 'circuito', nome: 'Circuito em pulso', descricao: 'Pulsos brancos e vermelhos percorrem as trilhas de uma placa eletrônica.', cor: '#150d12', fonte: 'Chakra+Petch:wght@500;600;700' },
    { id: 'neon', nome: 'Neon de contorno', descricao: 'Um pulso branco percorre os traços de neon vermelho nas laterais.', cor: '#180c12', fonte: 'Sarpanch:wght@500;600;700;800' },
    { id: 'estelar', nome: 'Salto estelar', descricao: 'Rastros de estrelas avançam em perspectiva e passam pelas bordas em alta velocidade.', cor: '#180b13', fonte: 'Sora:wght@500;600;700;800' },
    { id: 'fumaca', nome: 'Fumaça de estúdio', descricao: 'Névoa suave se move pela base com luz vermelha de um lado e branca do outro.', cor: '#1c171b', fonte: 'Outfit:wght@500;600;700;800;900' },
    { id: 'chegada', nome: 'Faixa de chegada', descricao: 'O xadrez inspirado na bandeira de corrida se desloca perto da base.', cor: '#191518', fonte: 'Kanit:wght@500;600;700;800' },
    { id: 'ondas', nome: 'Ondas topográficas', descricao: 'Curvas finas ondulam em sequência e sobem pelas laterais.', cor: '#190e14', fonte: 'Space+Grotesk:wght@500;600;700' },
    { id: 'cruzamento', nome: 'Cruzamento urbano', descricao: 'Carros deixam rastros de luz entre faixas de pedestres e semáforos acesos.', cor: '#171017', fonte: 'Antonio:wght@500;600;700' },
    { id: 'metropole', nome: 'Metrópole futurista', descricao: 'Luzes de tráfego atravessam o céu entre arranha-céus iluminados em vermelho.', cor: '#160d17', fonte: 'Exo+2:wght@500;600;700;800;900' },
    { id: 'reticula', nome: 'Retícula vermelha', descricao: 'Pontos vermelhos e brancos crescem e diminuem em cantos opostos.', cor: '#21131a', fonte: 'Manrope:wght@500;600;700;800' },
    { id: 'brasas', nome: 'Brasas no escuro', descricao: 'Partículas quentes sobem devagar pelas laterais sobre um brilho vermelho.', cor: '#170c12', fonte: 'Saira+Condensed:wght@500;600;700;800;900' },
    { id: 'tecnico', nome: 'Traço técnico', descricao: 'Arcos vermelhos giram entre marcas de medição e linhas brancas.', cor: '#1b181b', fonte: 'JetBrains+Mono:wght@500;600;700;800' },
    { id: 'orla', nome: 'Orla noturna', descricao: 'Luzes dos prédios ondulam na água enquanto faróis passam pela avenida da orla.', cor: '#0d0c16', fonte: 'Playfair+Display:wght@600;700;800;900' },
    { id: 'led', nome: 'Fios de LED', descricao: 'Pequenas luzes acendem em sequência e criam duas ondas verticais.', cor: '#120d12', fonte: 'Orbitron:wght@500;600;700;800;900' }
  ];
  const PADRAO = 'box-grafite';
  const porId = Object.fromEntries(lista.map(t => [t.id, t]));
  const valido = id => (Object.hasOwn(porId, id) ? id : PADRAO);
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

  function motor(canvas, efeito) {
    const ctx = canvas.getContext('2d');
    /* resolução sempre inteira (1x ou 2x): nos testes, 1,5x chegou a ser 3 vezes mais lento que 2x, mesmo com menos pixels */
    let dpr = (raiz.devicePixelRatio || 1) > 1.1 ? 2 : 1;
    const central = canvas.parentElement.classList.contains('central');
    const mini = !!canvas.closest('.mini');
    let naTela = true, observador;
    const fator = fraco() ? 0.5 : 1;
    let w = 0, h = 0, estado = null, raf = 0, vivo = true, ultimo = 0, anterior = 0, espera = 0, tempo = 0;
    /* aparelho simples anima metade dos quadros; e o freio automático entra se os quadros começarem a atrasar */
    let metade = fator < 1, soma = 0, conta = 0, lentas = 0, aquece = 60;

    function mede(refaz) {
      const r = canvas.getBoundingClientRect();
      const nw = Math.round(r.width), nh = Math.round(r.height);
      if (!nw || !nh) return false;
      /* no celular a barra do navegador muda a altura ao rolar: só refaz se mudar de verdade */
      if (!refaz && estado && nw === w && (nh === h || (!central && !mini && Math.abs(nh - h) < 150))) return true;
      w = nw; h = nh;
      if (mini || w * h > 550000) dpr = 1;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      estado = efeito.cria(w, h, fator, central);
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
      if (!vivo || !naTela || document.hidden || movimento?.matches) return;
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
      if (!movimento?.matches) raf = requestAnimationFrame(quadro);
    }
    function aoMudarTamanho() {
      clearTimeout(espera);
      espera = setTimeout(sincroniza, 150);
    }
    raiz.addEventListener('resize', aoMudarTamanho);
    document.addEventListener('visibilitychange', sincroniza);
    movimento?.addEventListener?.('change', sincroniza);
    // A faixa 360° só consome quadros enquanto está visível. O painel já observa suas miniaturas.
    if (central && raiz.IntersectionObserver) {
      observador = new raiz.IntersectionObserver(([entrada]) => {
        naTela = entrada.isIntersecting;
        sincroniza();
      });
      observador.observe(canvas);
    } else {
      sincroniza();
    }
    return {
      get qualidade() { return { resolucao: dpr, metadeDosQuadros: metade }; },
      para() {
        vivo = false;
        cancelAnimationFrame(raf);
        clearTimeout(espera);
        raiz.removeEventListener('resize', aoMudarTamanho);
        document.removeEventListener('visibilitychange', sincroniza);
        movimento?.removeEventListener?.('change', sincroniza);
        observador?.disconnect();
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
    if (id && novos[id] && !raizDoc.__efeitoTema) ligaEfeito(id, raizDoc);
  }

  /* ---------- aplicar ---------- */
  function ligaEfeito(id, alvo) {
    if (alvo.__efeitoTema) { alvo.__efeitoTema.para(); alvo.__efeitoTema = null; }
    const canvas = alvo.querySelector && alvo.querySelector('.fundo-tema canvas');
    if (!canvas) {
      if (alvo.nodeType === 1 && document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => { if (alvo.getAttribute('data-tema') === id && !alvo.__efeitoTema) ligaEfeito(id, alvo); }, { once: true });
      }
      return;
    }
    const c = canvas.getContext('2d');
    c.clearRect(0, 0, canvas.width, canvas.height);
    if (efeitos[id]) alvo.__efeitoTema = motor(canvas, efeitos[id]);
  }

  function aplica(id, alvo = document.documentElement, opcoes = {}) {
    id = valido(id);
    const tema = porId[id];
    alvo.setAttribute('data-tema', id);
    carregaFonte(tema, document);
    if (alvo === document.documentElement) {
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', tema.cor);
    }
    if (opcoes.efeito !== false) ligaEfeito(id, alvo);
    return id;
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

  raiz.Temas = { lista, padrao: PADRAO, aplica, guarda, inicial, valido, registra, get previa() { return previa; } };
})(window);
