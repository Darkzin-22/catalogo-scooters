/* Carrega o catálogo: primeiro do Supabase (preços e fotos editados no painel aparecem na hora);
   se ele falhar, demorar ou não estiver configurado, usa a cópia catalogo.json guardada no GitHub. */
(function (raiz) {
  const Regras = raiz && raiz.Regras ? raiz.Regras : require('./regras.js');
  const CONFIG_PADRAO = { tema: 'showroom', taxa_cartao: Regras.TAXA_PADRAO, parcelas_cartao: Regras.PARCELAS_CARTAO };

  function comTempoLimite(promessa, ms) {
    let timer;
    const limite = new Promise((_, rejeita) => { timer = setTimeout(() => rejeita(new Error('tempo esgotado')), ms); });
    return Promise.race([promessa, limite]).finally(() => clearTimeout(timer));
  }

  async function lerJson(fetch, url, opcoes) {
    const r = await fetch(url, opcoes);
    if (!r.ok) throw new Error(`HTTP ${r.status} em ${url}`);
    return r.json();
  }

  // Migra somente a escolha anterior à vitrine Rubi. O banco atualiza
  // atualizado_em a cada escolha no painel, inclusive ao voltar ao Viaduto.
  function temaDoCatalogo(config) {
    const anterior = config?.tema === 'viaduto' &&
      Date.parse(config.atualizado_em) === Date.parse('2026-12-23T18:54:13.775Z');
    return anterior ? 'box-grafite' : config?.tema;
  }

  function monta(linhas, config, origem) {
    const cfg = { ...CONFIG_PADRAO, ...(config || {}) };
    cfg.tema = temaDoCatalogo(cfg);
    const modelos = linhas
      .filter(p => p.visivel !== false)
      .sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0))
      .map(p => Regras.modeloDeVenda(p, cfg));
    return { config: cfg, modelos, origem };
  }

  async function doSupabase(fetch, cfg, tempoLimite) {
    const base = cfg.supabaseUrl.replace(/\/+$/, '') + '/rest/v1/';
    const opcoes = { headers: { apikey: cfg.supabaseKey } };
    const [produtos, config] = await comTempoLimite(Promise.all([
      lerJson(fetch, base + 'produtos?select=*&visivel=eq.true&order=ordem', opcoes),
      lerJson(fetch, base + 'config?select=tema,atualizado_em,taxa_cartao,parcelas_cartao&id=eq.1', opcoes)
    ]), tempoLimite);
    if (!Array.isArray(produtos) || !produtos.length) throw new Error('Supabase sem produtos');
    const c = Array.isArray(config) && config[0] ? config[0] : {};
    return monta(produtos, { ...c, taxa_cartao: Number(c.taxa_cartao ?? CONFIG_PADRAO.taxa_cartao) }, 'supabase');
  }

  async function daCopia(fetch, base) {
    const dados = await lerJson(fetch, base + 'catalogo.json');
    /* formato antigo ({modelos}) já vem pronto para o site: pode aparecer por alguns minutos por causa do cache */
    if (Array.isArray(dados.modelos)) {
      const modelos = dados.modelos.map(m => {
        if (!Regras.esgotado(m)) return m;
        const venda = Regras.modeloDeVenda({ ...m, parcelas_carne: m.crediario?.parcelas }, CONFIG_PADRAO);
        return { ...m, preco: venda.preco, preco_prazo: venda.preco_prazo, crediario: venda.crediario, cartao: venda.cartao };
      });
      return { config: { ...CONFIG_PADRAO }, modelos, origem: 'copia' };
    }
    return monta(dados.produtos || [], dados.config, 'copia');
  }

  async function carregaCatalogo({ fetch = raiz && raiz.fetch ? raiz.fetch.bind(raiz) : globalThis.fetch, cfg = raiz && raiz.CATALOGO_CONFIG, tempoLimite = 4000, base = '' } = {}) {
    if (cfg && cfg.supabaseUrl && cfg.supabaseKey) {
      try { return await doSupabase(fetch, cfg, tempoLimite); } catch (e) { /* cai para a cópia */ }
    }
    return daCopia(fetch, base);
  }

  const Dados = { carregaCatalogo, CONFIG_PADRAO, temaDoCatalogo };
  if (typeof module !== 'undefined' && module.exports) module.exports = Dados;
  if (raiz) raiz.Dados = Dados;
})(typeof window !== 'undefined' ? window : null);
