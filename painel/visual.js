/* Painel: escolha do visual do site. Cada cartão mostra uma miniatura animada do visual (as mesmas regras de temas/temas.css),
   com "Ver no site" (abre o site com ?tema=id, sem salvar) e "Usar este" (salva no Supabase: todo mundo passa a ver). */
(function (raiz) {
  const Painel = raiz.Painel;
  const Temas = raiz.Temas;
  if (!Painel || !Temas) return;
  const esc = Painel.esc;
  let atual = null;
  let observador = null;

  function capaDoSite(produtos) {
    const visiveis = produtos.filter(p => p.visivel !== false).sort((a, b) => a.ordem - b.ordem);
    for (const p of visiveis) {
      const cor = (p.cores || [])[p.cor_capa || 0] || (p.cores || [])[0];
      const foto = cor && cor.fotos && cor.fotos[0];
      if (foto) return { src: Painel.srcFoto ? Painel.srcFoto(foto.src) : '../' + foto.src, nome: p.nome, preco: p.preco, parcelas: p.parcelas_carne, prazo: p.preco_prazo };
    }
    return null;
  }

  function cartao(t, exemplo) {
    const brl = raiz.Regras.brl;
    return `
      <li class="cartao tema-cartao${t.id === atual ? ' ativo' : ''}" data-id="${t.id}">
        <div class="mini" data-tema="${t.id}" aria-hidden="true">
          <div class="fundo-tema"><canvas></canvas></div>
          <div class="mini-nav"><b>Lojão do Queima</b><i></i><i></i><i></i></div>
          <div class="mini-corpo">
            <b class="h2 mini-titulo">Scooters elétricas</b>
            <div class="mini-produto">
              ${exemplo ? `<img src="${esc(exemplo.src)}" alt="" loading="lazy">` : '<span class="mini-sem-foto"></span>'}
              <span class="mini-novo">Novidade</span>
              <span class="mini-nome">${esc(exemplo ? exemplo.nome : 'Scooter')}</span>
              <span class="mini-preco">${exemplo ? brl(exemplo.preco) : 'R$ 8.999,99'}</span>
              <span class="mini-parcela">${exemplo ? `${exemplo.parcelas}x de ${brl(raiz.Regras.parcelaCarne(exemplo.prazo, exemplo.parcelas))}` : '18x no carnê'}</span>
            </div>
            <span class="pilula mini-botao">Chamar no WhatsApp</span>
          </div>
        </div>
        <div class="tema-texto">
          <h3>${esc(t.nome)} <span class="selo agora"${t.id === atual ? '' : ' hidden'}>No site agora</span></h3>
          <p class="fraco">${esc(t.descricao)}</p>
        </div>
        <div class="tema-acoes">
          <a class="botao claro pequeno" href="../?tema=${encodeURIComponent(t.id)}" target="_blank" rel="noopener">Ver no site</a>
          <button type="button" class="botao pequeno" data-usar${t.id === atual ? ' disabled' : ''}>${t.id === atual ? 'Em uso' : 'Usar este'}</button>
        </div>
      </li>`;
  }

  /* só anima as miniaturas que estão na tela, para não pesar no celular */
  function liga(mini, visivel) {
    mini.classList.toggle('parado', !visivel);
    if (visivel) { if (!mini.__efeitoTema) Temas.aplica(mini.dataset.tema, mini); }
    else if (mini.__efeitoTema) { mini.__efeitoTema.para(); mini.__efeitoTema = null; }
  }

  function marcaAtual(lista) {
    lista.querySelectorAll('.tema-cartao').forEach(li => {
      const ativo = li.dataset.id === atual;
      li.classList.toggle('ativo', ativo);
      li.querySelector('.agora').hidden = !ativo;
      const b = li.querySelector('[data-usar]');
      b.disabled = ativo;
      b.textContent = ativo ? 'Em uso' : 'Usar este';
    });
  }

  async function monta(secao) {
    secao.innerHTML = `
      <h2>Visual do site</h2>
      <p class="fraco">Escolha como o site aparece para os clientes. Muda só a aparência: os produtos, preços e fotos continuam os mesmos.
      Use "Ver no site" para olhar com calma antes de escolher.</p>
      <div data-corpo><p class="carregando">Carregando…</p></div>`;
    const corpo = secao.querySelector('[data-corpo]');
    try {
      const [config, produtos] = await Promise.all([Painel.api.leConfig(), Painel.api.listaProdutos()]);
      atual = Temas.valido(raiz.Dados.temaDoCatalogo(config));
      const exemplo = capaDoSite(produtos);
      corpo.innerHTML = `<ul class="temas-grade">${Temas.lista.map(t => cartao(t, exemplo)).join('')}</ul>`;
    } catch (e) {
      corpo.innerHTML = `<p class="erro">${esc(e.message || 'Não foi possível carregar.')}</p>`;
      return;
    }
    const lista = corpo.querySelector('.temas-grade');
    const minis = [...lista.querySelectorAll('.mini')];
    minis.forEach(m => Temas.aplica(m.dataset.tema, m, { efeito: false }));
    if ('IntersectionObserver' in raiz) {
      observador = new IntersectionObserver(itens => itens.forEach(i => liga(i.target, i.isIntersecting)), { rootMargin: '80px 0px' });
      minis.forEach(m => observador.observe(m));
    } else {
      minis.forEach(m => liga(m, true));
    }

    lista.addEventListener('click', async e => {
      const b = e.target.closest('[data-usar]');
      if (!b) return;
      const li = b.closest('[data-id]');
      const tema = Temas.lista.find(t => t.id === li.dataset.id);
      b.disabled = true;
      b.textContent = 'Salvando…';
      try {
        await Painel.api.salvaConfig({ tema: tema.id });
        atual = tema.id;
        if (Painel.config) Painel.config.tema = tema.id;
        Painel.aviso(Painel.demo ? `Pronto! (demonstração) O site abriria com o visual ${tema.nome}.` : `Pronto! O site já abre com o visual ${tema.nome}.`, 'ok');
      } catch (err) {
        Painel.aviso(err.message || 'Não foi possível salvar.', 'erro');
      }
      marcaAtual(lista);
    });
  }

  /* ao sair da aba, para as animações; ao voltar, o observador liga de novo as que aparecerem */
  function mostra(secao) {
    secao.querySelectorAll('.mini').forEach(m => { if (observador) { observador.unobserve(m); observador.observe(m); } });
  }
  function esconde(secao) {
    secao.querySelectorAll('.mini').forEach(m => liga(m, false));
  }

  Painel.abas.visual = { monta, mostra, esconde };
})(window);
