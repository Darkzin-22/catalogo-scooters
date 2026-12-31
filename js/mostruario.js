/* O mostruário e os cards compartilham a seleção, o estoque e os preços.
   Só a simulação fica em memória. Todos os valores monetários são centavos. */
(function (raiz) {
  'use strict';
  const R = raiz ? raiz.Regras : require('./regras.js');
  const V = raiz ? raiz.Vitrine : require('./vitrine.js');
  const br = R.brl;
  const disponivel = m => !!m && !V.esgotado(m) && m.preco > 0;

  function emOferta(modelos, ofertas) {
    if (!Array.isArray(ofertas?.ids)) return [];
    return [...new Set(ofertas.ids)]
      .map(id => modelos.findIndex(m => m.id === id && m.visivel !== false && disponivel(m)))
      .filter(i => i >= 0);
  }

  function centavos(texto) {
    const t = String(texto).trim().replace(/^R\$\s*/i, '');
    if (/^0+([,.]0{1,2})?$/.test(t)) return 0;
    return R.paraCentavos(/^\d+\.\d{1,2}$/.test(t) ? t.replace('.', ',') : t);
  }

  function calcular(m, forma, n, entrada) {
    if (!disponivel(m)) return null;
    if (forma === 'vista') return { total: m.preco };
    if (forma === 'credito') {
      const valor = R.parcelaCartao(m.preco);
      return { parcelas: R.PARCELAS_CARTAO, valor, total: valor * R.PARCELAS_CARTAO };
    }
    if (forma !== 'carne' || !Number.isInteger(n) || n < 1 || n > m.crediario.parcelas ||
        !Number.isSafeInteger(entrada) || entrada < 0 || entrada > m.preco_prazo - n) return null;
    const saldo = m.preco_prazo - entrada;
    const valor = R.parcelaCarne(saldo, n);
    return { parcelas: n, valor, total: m.preco_prazo, saldo, entrada, diferenca: saldo - valor * n };
  }

  // O simulador e o WhatsApp compartilham o mesmo resumo de pagamento.
  function resumo(m, forma, conta) {
    const { parcelas, valor, total, saldo, entrada, diferenca } = conta;
    if (forma === 'vista') return [br(total), 'Pagamento à vista'];
    const parcela = parcelas + 'x de ' + br(valor);
    if (forma === 'credito') return [
      parcela, 'Total no cartão de ' + br(total),
      'À vista, ' + br(m.preco) + '.'
    ];
    const linhas = [parcela, 'Saldo de ' + br(saldo) + ' no carnê',
      'Total a prazo de ' + br(total) + '. Entrada de ' + br(entrada) + '.'];
    if (diferenca) linhas.push('Faltam ' + br(diferenca) + ' para fechar o total. Ajuste a confirmar com a loja.');
    return linhas;
  }

  const caminhos = {
    tag:'M3 3h9l9 9-9 9-9-9ZM7 8a1 1 0 1 1 2 0a1 1 0 1 1-2 0',
    bolt:'M13 2L4 14h7l-1 8 10-13h-8z',
    speed:'M3 18a10 10 0 1 1 18 0H3ZM12 15l5-5M6 11l1 1m5-6v1m5 10h1',
    power:'M8 2v5m8-5v5M5 7h14v2a7 7 0 1 1-14 0ZM12 16v6',
    arrow:'M4 12h16m-7-7 7 7-7 7',
    back:'M20 12H4m7-7-7 7 7 7',
    play:'M5 3Q5 1 7 2L22 11Q23 12 22 13L7 22Q5 23 5 21Z',
    pause:'M5 3h5v18H5ZM14 3h5v18h-5Z'
  };
  const icone = id => '<svg class="icone" aria-hidden="true" viewBox="0 0 24 24"><path d="' + caminhos[id] + '"/></svg>';

  function especificacoes(m) {
    const ficha = (m.especificacoes || []).join('\n');
    const potencia = ficha.match(/([\d.]+)\s*W\b/i);
    const velocidade = ficha.match(/(\d+(?:\s+a\s+\d+)?)\s*km\/h\b/i);
    const watts = potencia && Number(potencia[1].replaceAll('.', ''));
    const itens = [];
    if (watts) itens.push('<span>' + icone('power') + watts.toLocaleString('pt-BR') + ' W</span>');
    if (velocidade) itens.push('<span>' + icone('speed') + velocidade[1] + ' km/h</span>');
    return itens.length ? '<div class="spec">' + itens.join('') + '</div>' : '';
  }

  function rotulo(m) {
    const partes = m.nome.trim().split(/\s+/);
    const final = /^(triciclo\b|x\d+)/i.test(m.nome);
    const marca = final ? partes.pop() : partes.shift();
    return [marca, partes.join(' ')];
  }

  function adicionarFoto(alvo, m, k, principal) {
    const foto = V.capa(m, k);
    if (!foto?.src) {
      if (principal) alvo.textContent = 'Ver ficha técnica';
      return;
    }
    const img = new Image();
    img.alt = '';
    if (principal) img.fetchPriority = 'high';
    img.src = foto.src;
    const quadro = V.quadro(img, true, m);
    if (principal) {
      const sombra = document.createElement('span');
      sombra.className = 'shadebase';
      const reflexo = img.cloneNode();
      reflexo.className = 'reflection';
      if (quadro.classList.contains('espelhar')) reflexo.style.transform = 'scaleX(-1)';
      const proporcao = () => sombra.style.setProperty('--ar', img.naturalWidth / img.naturalHeight);
      if (img.naturalHeight) proporcao();
      else img.addEventListener('load', proporcao, { once:true });
      alvo.append(sombra, reflexo);
    }
    alvo.append(quadro);
  }

  function montar(el, modelos, { tema, ofertas, esc, corAtual, selecionar, detalhes, todos, mensagem, aoPausar }) {
    const T = raiz.Temas;
    const $ = sel => el.querySelector(sel);
    const caixa = $('.box'), rodape = $('.dock'), botao = $('.motion');
    const movimento = raiz.matchMedia('(prefers-reduced-motion: reduce)');
    const selecionados = emOferta(modelos, ofertas);
    const estilo = ['etiqueta','podio','portal','pulso','sol','cromo','cofre'].includes(ofertas?.estilo) ? ofertas.estilo : 'ouro';
    let pausado = movimento.matches, indice = 0, aba = 'loja', simulando = false;
    let forma = 'carne', n = modelos[0].crediario.parcelas, entrada = '0';

    function cores(m, k) {
      if (!m.cores.length) return '';
      const botoes = m.cores.map((c, j) =>
        `<button type="button" aria-label="${esc(c.nome)}" title="${esc(c.nome)}" aria-pressed="${j === k}" data-color="${j}"><i></i></button>`
      ).join('');
      return `<div class="paints"><div class="colors" role="group" aria-label="Cores do modelo">${botoes}</div>
        <span class="cname" aria-live="polite">${esc(m.cores[k]?.nome)}</span></div>`;
    }

    function destaque(m, k, posicao, veiculo) {
      const direita = posicao === 'direita';
      const triciclo = /^triciclo elétrico /i.test(m.nome);
      const titulo = triciclo ? m.nome.replace(/^triciclo elétrico /i,'').trim() : m.nome;
      const selo = !selecionados.includes(indice) ? '<div class="eyebrow">' + icone('bolt') + esc(triciclo ? 'Triciclo elétrico' : m.tipo) + '</div>'
        : '<div class="headline">' + (estilo === 'ouro' ? icone('bolt') + 'Oferta relâmpago' : icone('tag') + 'Oferta') + '</div>';
      const palavras = titulo.trim().split(/\s+/);
      const final = palavras.length > 1 ? ' <em>' + esc(palavras.pop()) + '</em>' : '';
      const tamanho = titulo.length > 12 ? 'long' : titulo.length > 6 ? 'med' : '';
      const categoria = triciclo && selecionados.includes(indice) ? '<span class="tipo-oferta">Triciclo elétrico</span>' : '';
      const preco = disponivel(m)
        ? `<div><div class="cash">${br(m.preco)} <small>à vista</small></div>
            <span class="remark">${esc(m.crediario.parcelas)}x de ${br(m.crediario.valor)} no carnê</span></div>
            <button type="button" class="action" data-view="sim">Simular ${icone('arrow')}</button>`
        : `<div class="cash">${V.esgotado(m) ? 'Esgotado' : 'Consulte a loja'}</div>
            <button type="button" class="action" data-view="todos">Ver modelos ${icone('arrow')}</button>`;
      return `<div class="hero">${veiculo}
        <div class="copy ${direita ? 'mobile-glass' : 'glass'}">
          <div>${selo}${categoria}<h2 aria-live="polite" class="name ${tamanho}">${esc(palavras.join(' '))}${final}</h2>
          ${especificacoes(m)}${cores(m, k)}</div>
          <div class="purchase ${direita ? 'glass' : ''}">${preco}</div>
        </div></div>`;
    }

    function simulador(m, k, veiculo) {
      const modos = [['carne','Carnê'], ['credito','Cartão 21x'], ['vista','À vista']].map(([id, label]) =>
        `<button type="button" aria-pressed="${id === forma}" data-pay="${id}">${label}</button>`).join('');
      const opcoes = Array.from({length:m.crediario.parcelas}, (_, j) =>
        `<option value="${j+1}" ${j+1 === n ? 'selected' : ''}>${j+1}x</option>`).join('');
      const campos = forma === 'carne' ? `
        <label class="field">Entrada<span>R$ <input class="amt" type="text" inputmode="decimal" autocomplete="off" aria-describedby="aviso-entrada" value="${esc(entrada)}"></span></label>
        <input class="slide" type="range" min="0" step="100" aria-label="Valor de entrada em reais">
        <div id="aviso-entrada" class="error" role="alert"></div>
        <label class="field">Parcelas no carnê<select class="times">${opcoes}</select></label>` : '';
      return `<div class="simgrid">
        <div class="offer">${veiculo}<h2>${esc(m.nome)}</h2>${cores(m, k)}</div>
        <div class="terms glass">
          <h3 tabindex="-1">Simular pagamento</h3>
          <div class="modes" role="group" aria-label="Forma de pagamento">${modos}</div>
          ${campos}<div class="res" aria-live="polite" aria-atomic="true"></div>
          <a id="v-simular" class="action" target="_blank" rel="noopener" hidden>Enviar pelo WhatsApp ${icone('arrow')}</a>
          <button type="button" class="return" data-view="${aba}">${icone('back')}${aba === 'ofertas' ? 'Voltar às ofertas' : 'Voltar à vitrine'}</button>
        </div></div>`;
    }

    function atualizarConta() {
      const m = modelos[indice], valor = centavos(entrada);
      const conta = calcular(m, forma, n, valor);
      if (forma === 'carne') {
        const limite = m.preco_prazo - n;
        // O limite é em centavos. A barra termina no último passo inteiro em reais.
        const barra = $('.slide'), passo = Number(barra.step);
        barra.max = Math.floor(limite / (100 * passo)) * passo;
        barra.value = (valor || 0) / 100;
        $('.amt').setAttribute('aria-invalid', !conta);
        $('.error').textContent = conta ? '' : 'Digite uma entrada de R$ 0,00 até ' + br(limite) + '.';
      }
      const link = $('#v-simular');
      link.hidden = !conta;
      if (!conta) {
        link.removeAttribute('href');
        $('.res').replaceChildren();
        return;
      }
      const [principal, descricao, ...avisos] = resumo(m, forma, conta);
      $('.res').innerHTML = `<strong class="cash">${esc(principal)}</strong>${esc(descricao)}` +
        avisos.map(a => '<span class="remark">' + esc(a) + '</span>').join('');
      link.href = mensagem(m, corAtual(indice), [principal, descricao, ...avisos].join('\n'));
    }

    function atalhos() {
      const indices = aba === 'ofertas' ? selecionados : modelos.slice(0, 4).map((_, i) => i);
      if (indices.length && !indices.includes(indice)) indices[indices.length - 1] = indice;
      rodape.hidden = indices.length < 2;
      rodape.replaceChildren();
      if (rodape.hidden) return;
      rodape.style.setProperty('--qtd', indices.length);
      rodape.setAttribute('aria-label', aba === 'ofertas' ? 'Modelos em oferta' : 'Modelos em destaque');
      for (const i of indices) {
        const m = modelos[i], [marca, modelo] = rotulo(m);
        const b = document.createElement('button');
        b.type = 'button';
        b.dataset.model = i;
        b.classList.toggle('promo', selecionados.includes(i));
        b.setAttribute('aria-pressed', i === indice);
        b.setAttribute('aria-label', m.nome + (selecionados.includes(i) ? ', em oferta' : '') + (V.esgotado(m) ? ', esgotado' : ''));
        adicionarFoto(b, m, corAtual(i), false);
        const texto = document.createElement('span');
        texto.className = 'rotulo';
        texto.innerHTML = esc(marca) + (modelo ? '<small>' + esc(modelo) + '</small>' : '');
        b.append(texto);
        rodape.append(b);
      }
    }

    function mostrarPausa() {
      botao.innerHTML = icone(pausado ? 'play' : 'pause');
      botao.setAttribute('aria-label', pausado ? 'Animar fundo' : 'Pausar fundo');
    }

    function desenhar() {
      const m = modelos[indice], k = corAtual(indice);
      const promocao = selecionados.includes(indice);
      const vazio = aba === 'ofertas' && !promocao;
      // Em Ver no site, permita comparar o fundo escolhido mesmo com uma campanha ativa.
      const campanha = promocao && !T.previa;
      const fundo = campanha ? 'oferta-' + estilo : tema;
      const posicao = T.posicao(fundo);
      el.classList.remove('centro', 'direita', 'esquerda');
      el.classList.add(posicao);
      el.classList.toggle('campaign', campanha);
      el.classList.toggle('offroad', m.id === 'moto-off-road');
      el.dataset.sale = campanha ? estilo : '';
      el.dataset.marca = vazio ? '' : m.nome.toUpperCase();
      $('nav [data-view="sim"]').hidden = vazio || !disponivel(m);
      el.querySelectorAll('nav [aria-pressed]').forEach(b =>
        b.setAttribute('aria-pressed', b.dataset.view === (simulando ? 'sim' : aba)));
      if (vazio) {
        caixa.innerHTML = `<div class="empty glass" role="status"><h2>Sem ofertas no momento</h2>
          <button type="button" class="action" data-view="todos">Ver todos os modelos ${icone('arrow')}</button></div>`;
      } else {
        const veiculo = `<button type="button" class="vehicle" aria-label="Fotos e ficha técnica de ${esc(m.nome)}"></button>`;
        caixa.innerHTML = simulando ? simulador(m, k, veiculo) : destaque(m, k, posicao, veiculo);
        adicionarFoto($('.vehicle'), m, k, true);
        el.querySelectorAll('[data-color] i').forEach((i,j) => i.style.setProperty('--s', m.cores[j].amostra));
        if (simulando) atualizarConta();
      }
      atalhos();
      mostrarPausa();
      el.hidden = false;
      T.aplica(fundo, el, { pausado });
    }

    function atualizar(i) {
      if (i !== indice) {
        indice = i;
        n = modelos[i].crediario.parcelas;
        entrada = '0';
        forma = 'carne';
        if (!selecionados.includes(i)) aba = 'loja';
        if (!disponivel(modelos[i])) simulando = false;
      }
      desenhar();
    }

    function revelar(alvo) {
      if (!alvo) return;
      const r = alvo.getBoundingClientRect();
      const altura = raiz.visualViewport?.height || raiz.innerHeight;
      if (r.top < 0 || r.bottom > altura - 10) {
        alvo.scrollIntoView({block:r.height > altura - 24 ? 'start' : 'center',
          behavior:movimento.matches || Math.abs(r.top)>altura*1.5 ? 'instant' : 'smooth'});
      }
      if (!movimento.matches) alvo.animate?.([{opacity:.78},{opacity:1}],{duration:260});
    }

    function abrir(view) {
      if (view === 'ofertas' && !selecionados.length) view = 'loja';
      if (view === 'todos') return todos();
      if (view === 'sim' && !disponivel(modelos[indice])) return;
      simulando = view === 'sim';
      if (!simulando) aba = view;
      else if (!selecionados.includes(indice)) aba = 'loja';
      if (view === 'ofertas' && selecionados.length && !selecionados.includes(indice)) {
        return selecionar(selecionados[0]);
      }
      desenhar();
      revelar(simulando ? $('.terms') : el);
    }

    function pausar(valor) {
      pausado = valor;
      mostrarPausa();
      T.pausa(el, pausado);
      aoPausar?.(pausado);
    }

    el.addEventListener('click', ev => {
      const b = ev.target.closest('button');
      if (!b) return;
      const {view, model, color, pay} = b.dataset;
      if (b === botao) return pausar(!pausado);
      if (b.classList.contains('vehicle')) return detalhes();
      const teclado = b.matches(':focus-visible');
      if (view) abrir(view);
      else if (model != null) selecionar(+model);
      else if (color != null) selecionar(indice, +color);
      else if (pay) { forma = pay; desenhar(); }
      if (pay) revelar($('.terms'));
      else if (model != null || color != null) revelar($('.vehicle'));
      if (teclado && view !== 'todos') {
        const alvo = view === 'sim' ? '.terms h3' : view ? 'nav [data-view="' + view + '"]'
          : model != null ? '[data-model="' + model + '"]' : pay ? '[data-pay="' + pay + '"]' : '[data-color="' + color + '"]';
        $(alvo)?.focus({ preventScroll:true });
      }
    });
    el.addEventListener('input', ({target}) => {
      if (!target.matches('.slide,.amt')) return;
      if (target.matches('.slide')) {
        entrada = target.valueAsNumber.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        $('.amt').value = entrada;
      } else entrada = target.value;
      atualizarConta();
    });
    el.addEventListener('change', ({target}) => {
      if (target.matches('.slide,.amt')) return revelar($('.error')?.textContent ? $('.error') : $('.res'));
      if (!target.matches('.times')) return;
      n = Number(target.value);
      atualizarConta();
      revelar($('.res'));
    });
    desenhar();
    movimento.addEventListener?.('change', () => pausar(movimento.matches));
    return { atualizar, abrir };
  }

  const api = { montar, emOferta, disponivel, calcular, centavos, resumo };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (raiz) raiz.Mostruario = api;
})(typeof window === 'undefined' ? null : window);
