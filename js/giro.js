/* Galeria automática. A ordem do mostrador não altera o cadastro nem a galeria de compra. */
(function (raiz) {
  // A BOT não tem graus e a ordem do cadastro varia entre as cores.
  // Do perfil esquerdo ao direito, depois traseira e painel, sem alterar a galeria.
  const ordemBot = new Map();
  for (const serie of [
    ['1797367504591','1797367461511','1797367396912','1797367329396','1797367258684','1797367547003','1797367577245'],
    ['1797527153164','1797527173765','1797527193340','1797527213275','1797527233356','1797527257009','1797527280873'],
    ['1797616681015','1797616658762','1797616637283','1797616614907','1797616592142','1797616704916','1797616727717']
  ]) serie.forEach((id, i) => ordemBot.set(id, i));

  function ordemFoto(foto) {
    // Começa pelo perfil esquerdo, passa pela frente e termina nos detalhes.
    if (Number.isFinite(foto.graus)) return (foto.graus + 90) % 360;
    const id = foto.src.match(/(\d+)\.webp(?:[?#]|$)/i)?.[1];
    return ordemBot.get(id) ?? Infinity;
  }

  function sequencia(modelos) {
    const lista = [];
    const publicados = modelos.filter(m => m.visivel !== false);
    const bot = publicados.find(m => m.id === 'bot-x26');
    if (bot) publicados.unshift(...publicados.splice(publicados.indexOf(bot), 1));
    for (const modelo of publicados) {
      const cores = (modelo.cores || []).filter(c => c.fotos?.some(f => f?.src));
      // A BOT azul está cadastrada como EUA. Funciona também na cópia com capa Carbono.
      const azul = modelo === bot && cores.find(c => /\bazul\b|^eua$/i.test(c.nome?.trim()));
      const primeira = azul || modelo.cores?.[modelo.cor_capa];
      if (cores.includes(primeira)) cores.unshift(...cores.splice(cores.indexOf(primeira), 1));
      for (const cor of cores) {
        const fotos = cor.fotos.filter(f => f?.src).sort((a, b) => ordemFoto(a) - ordemFoto(b));
        for (const foto of fotos) lista.push({ modelo, cor, foto, quantidade: fotos.length });
      }
    }
    return lista;
  }

  function montar(modelos) {
    const fila = sequencia(modelos);
    const secao = document.getElementById('giro');
    const palco = document.getElementById('giro-palco');
    const fotos = document.getElementById('giro-fotos');
    const titulo = document.getElementById('giro-titulo');
    function ocultar() {
      secao.hidden = true;
      document.querySelector('.nav a[href="#giro"]')?.parentElement.remove();
    }
    if (!fila.length) return ocultar();

    // A grade reserva a altura do maior título, inclusive no celular.
    const nomes = new Map();
    for (const { modelo } of fila) {
      if (nomes.has(modelo)) continue;
      const nome = document.createElement('span');
      nome.textContent = modelo.nome;
      if (modelo.cores.some(c => c.fotos?.length >= 5)) {
        const giro = document.createElement('em');
        giro.textContent = 'em 360°';
        nome.append(' ', giro);
      }
      if (nome.textContent.length > 23) nome.className = 'extenso';
      nome.setAttribute('aria-hidden', 'true');
      titulo.append(nome);
      nomes.set(modelo, nome);
    }
    const movimento = matchMedia('(prefers-reduced-motion: reduce)');
    let pausado = movimento.matches, visivel = false;
    let indice = 0, atual, proxima, carregando = false, venceu = false, timer;
    const ativo = () => visivel && !pausado && !document.hidden;
    function atualizarRotulo() {
      palco.disabled = fila.length < 2;
      const acao = pausado ? 'Continuar apresentação' : 'Pausar apresentação';
      const descricao = atual ? [atual.modelo.nome, atual.cor.nome, raiz.Vitrine?.esgotado(atual.modelo) && 'esgotado'].filter(Boolean).join(', ') : '';
      palco.setAttribute('aria-label', palco.disabled ? descricao : acao + ' · ' + descricao);
    }

    function exibir() {
      const anterior = atual;
      atual = proxima;
      proxima = null;
      if (anterior?.modelo !== atual.modelo) {
        nomes.get(anterior?.modelo)?.setAttribute('aria-hidden', 'true');
        nomes.get(atual.modelo).setAttribute('aria-hidden', 'false');
      }
      // Duas camadas durante a fusão. A foto anterior só sai depois da transição.
      fotos.querySelector('.saindo')?.remove();
      anterior?.img.classList.add('saindo');
      fotos.append(atual.img);
      indice = (indice + 1) % fila.length;
      atualizarRotulo();
      agendar();
    }

    // Prepara apenas a próxima imagem. Se a rede atrasar, a foto atual permanece.
    function preparar() {
      if (carregando || proxima || (atual && fila.length < 2)) return;
      carregando = true;
      const item = fila[indice];
      const img = new Image();
      if (!raiz.Vitrine) img.className = 'livre';
      img.alt = '';
      img.decoding = 'async';
      img.onerror = () => {
        carregando = false;
        fila.splice(indice, 1);
        if (!fila.length) return ocultar();
        indice %= fila.length;
        if (atual && fila.length === 1) return atualizarRotulo();
        if (!atual || ativo()) preparar();
      };
      img.onload = async () => {
        try { await img.decode?.(); } catch { /* alguns navegadores já exibem a imagem */ }
        if (!img.naturalWidth) return img.onerror();
        carregando = false;
        const quadro = raiz.Vitrine ? raiz.Vitrine.quadro(img, item.quantidade === 1, item.modelo) : img;
        proxima = { ...item, img: quadro };
        if (!atual || (venceu && ativo())) exibir();
      };
      img.src = item.foto.src;
    }

    function agendar() {
      clearTimeout(timer);
      venceu = false;
      if (!atual || !ativo() || fila.length < 2) return;
      preparar();
      timer = setTimeout(() => {
        venceu = true;
        if (proxima && ativo()) exibir();
      }, atual.quantidade === 1 ? 3000 : 1850);
    }

    // A própria foto permite pausar e retomar com toque, clique ou teclado.
    function pausa(valor) {
      pausado = valor;
      atualizarRotulo();
      agendar();
    }
    palco.onclick = () => pausa(!pausado);
    movimento.addEventListener?.('change', e => pausa(e.matches));
    document.addEventListener('visibilitychange', agendar);
    if ('IntersectionObserver' in raiz) {
      new IntersectionObserver(([entrada]) => {
        visivel = entrada.isIntersecting;
        agendar();
      }).observe(palco);
    } else visivel = true;
    preparar();
  }

  const Giro = { sequencia, montar };
  if (typeof module !== 'undefined' && module.exports) module.exports = Giro;
  if (raiz) raiz.Giro = Giro;
})(typeof window === 'undefined' ? null : window);
