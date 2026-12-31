/* Painel do dono: entrada, confirmação de que é o dono, abas e avisos.
   Cada aba vem de um arquivo próprio que se registra em Painel.abas[id] = { monta(secao), mostra?() }. */
(function () {
  const $ = id => document.getElementById(id);
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  const demo = local && new URLSearchParams(location.search).get('demo') === '1';
  const cfg = window.CATALOGO_CONFIG || {};
  const titulos = {visualizacoes:'Visão geral', produtos:'Produtos', novo:'Novo produto', ofertas:'Ofertas', visual:'Aparência'};
  const ABAS = Object.keys(titulos);
  const icones = {
    grade:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
    caixa:'M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5M12 12v10M7.5 4.5l9 5',
    tag:'M3 3h9l10 10-9 9L3 12z M9 7.5a1.5 1.5 0 1 1-3 0a1.5 1.5 0 1 1 3 0',
    camadas:'M2 7l10-5 10 5-10 5z M2 12l10 5 10-5M2 17l10 5 10-5',
    mais:'M5 12h14M12 5v14', busca:'M17 10a7 7 0 1 1-14 0a7 7 0 1 1 14 0M15 15l6 6',
    externo:'M15 4h6v6M11 14L21 4M10 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-5',
    sair:'M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5M9 12h13M17 7l5 5-5 5',
    olho:'M2 12Q12-5 22 12Q12 29 2 12ZM15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
    editar:'M4 16l12-12q2-2 4 0t0 4L8 20l-5 1z M14 6l4 4', cima:'M6 15l6-6 6 6', baixo:'M6 9l6 6 6-6',
    ok:'M4 12l5 5L20 6', estrela:'M12 3l2.9 5.9 6.6.9-4.8 4.6 1.2 6.5L12 18l-5.9 2.9 1.2-6.5-4.8-4.6 6.6-.9z',
    fechar:'M6 6l12 12M6 18L18 6', copiar:'M8 8h12v13H8z M4 15V3h11'
  };
  const icone = tipo => `<svg class="icone-p" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icones[tipo]}"/></svg>`;
  document.querySelectorAll('[data-icone]').forEach(el=>el.insertAdjacentHTML('afterbegin',icone(el.dataset.icone)));
  $('revelar').addEventListener('click',()=>{
    const oculto = $('ent-senha').type === 'password';
    $('ent-senha').type = oculto ? 'text' : 'password';
    $('revelar').setAttribute('aria-label', oculto ? 'Ocultar senha' : 'Mostrar senha');
    $('revelar').classList.toggle('revelada', oculto);
  });
  const montadas = new Set();

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function aviso(texto, tipo = '') {
    const el = document.createElement('div');
    el.className = 'aviso ' + tipo;
    el.textContent = texto;
    $('avisos').appendChild(el);
    setTimeout(() => el.remove(), tipo === 'erro' ? 7000 : 3500);
  }

  const Painel = { abas: {}, api: null, demo, aviso, esc, icone, irPara: id => { location.hash = id; },
    editarProduto(id) { Painel.abas.produtos.pendente = id; Painel.irPara('produtos'); }
  };
  window.Painel = Painel;

  function mostraEntrada(erro) {
    $('app').hidden = true;
    $('entrada').hidden = false;
    $('ent-erro').hidden = !erro;
    $('ent-erro').textContent = erro || '';
  }

  async function confirmaDono() {
    let dono = false;
    try { dono = await Painel.api.ehAdmin(); } catch (e) { dono = false; }
    if (dono) {
      try { localStorage.setItem('cat_dono', '1'); } catch (e) { /* sem armazenamento */ }
      return true;
    }
    try { await Painel.api.sair(); } catch (e) { /* já saiu */ }
    mostraEntrada('Acesso negado. Este painel é só do dono do catálogo.');
    return false;
  }

  let abaAtual = null;
  function podeSair() {
    if (['produtos','novo'].includes(abaAtual)) return Painel.podeSairDoFormulario?.() !== false;
    return Painel.abas[abaAtual]?.podeSair?.() !== false;
  }
  function rota() {
    if ($('app').hidden) return;
    let id = location.hash.replace('#', '');
    if (!ABAS.includes(id)) id = 'visualizacoes';
    /* formulário com mudanças não salvas: pergunta antes de trocar de aba */
    if (abaAtual && abaAtual !== id && !podeSair()) {
      history.replaceState(null, '', '#' + abaAtual);
      return;
    }
    const anterior = abaAtual;
    if (anterior && anterior !== id && Painel.abas[anterior] && Painel.abas[anterior].esconde) Painel.abas[anterior].esconde($('aba-' + anterior));
    abaAtual = id;
    $('titulo-painel').textContent=titulos[id];
    document.title=titulos[id]+' · Painel do Lojão do Queima';
    document.querySelectorAll('.abas a[data-aba]').forEach(a => {
      if (a.dataset.aba === id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    document.querySelectorAll('.aba').forEach(s => { s.hidden = s.dataset.aba !== id; });
    const secao = $('aba-' + id);
    const aba = Painel.abas[id];
    if (!aba) { secao.innerHTML = '<p class="carregando">Esta parte ainda está sendo construída.</p>'; return; }
    if (!montadas.has(id)) { montadas.add(id); aba.monta(secao); }
    if (aba.mostra) aba.mostra(secao);
    window.scrollTo(0, 0);
  }

  function abre() {
    $('entrada').hidden = true;
    $('app').hidden = false;
    rota();
  }

  async function iniciar() {
    if (demo) {
      Painel.api = window.criaApiDemo();
      $('demo-faixa').hidden = false;
      document.body.classList.add('modo-demo');
    } else if (!cfg.supabaseUrl || !cfg.supabaseKey) {
      mostraEntrada('O painel ainda não foi ligado ao banco de dados (Supabase).');
      $('ent-botao').disabled = true;
      return;
    } else if (!window.supabase || !window.criaApiSupabase) {
      mostraEntrada('Não foi possível carregar o painel. Confira a internet e atualize a página.');
      $('ent-botao').disabled = true;
      return;
    } else {
      Painel.api = window.criaApiSupabase(cfg);
    }
    let sessao = null;
    try { sessao = await Painel.api.sessao(); } catch (e) { sessao = null; }
    if (sessao && await confirmaDono()) abre();
    else if (!sessao) mostraEntrada();
  }

  $('form-entrada').addEventListener('submit', async e => {
    e.preventDefault();
    const botao = $('ent-botao');
    botao.disabled = true;
    botao.textContent = 'Entrando…';
    $('ent-erro').hidden = true;
    try {
      const r = await Painel.api.entrar($('ent-email').value.trim(), $('ent-senha').value);
      if (!r.ok) { mostraEntrada(r.erro); return; }
      $('ent-senha').value = '';
      if (await confirmaDono()) abre();
    } finally {
      botao.disabled = false;
      botao.textContent = 'Entrar';
    }
  });

  $('sair').addEventListener('click', async () => {
    if (!podeSair()) return;
    Painel.abas[abaAtual]?.esconde?.($('aba-'+abaAtual));
    try { await Painel.api.sair(); } catch (e) { /* segue saindo */ }
    history.replaceState(null, '', location.pathname + location.search);
    abaAtual = null;
    $('ent-senha').value = '';
    $('ent-senha').type = 'password';
    $('revelar').setAttribute('aria-label','Mostrar senha');
    $('revelar').classList.remove('revelada');
    mostraEntrada();
  });

  addEventListener('hashchange', rota);
  document.addEventListener('DOMContentLoaded', iniciar);
})();
