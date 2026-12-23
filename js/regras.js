/* Regras de preço do catálogo, usadas pelo site, pelo painel e pelos testes.
   Cartão: a maquininha fica com a taxa, então o total no cartão = à vista ÷ (1 − taxa), dividido nas parcelas.
   Carnê: preço a prazo ÷ parcelas, com os centavos cortados. Todos os valores em centavos. */
(function (raiz) {
  const TAXA_PADRAO = 0.179;
  const PARCELAS_CARTAO = 21;

  // O aviso vale para todas as cores dos modelos indicados.
  const semEstoque = new Set(['sy-jet', 'r-14']);
  function esgotado(modelo) {
    return semEstoque.has(modelo?.id);
  }

  // Os preços-base permanecem no cadastro para reposição. O site, o painel
  // e a cópia diária usam os preços de venda, antes de calcular as parcelas.
  function precosDeVenda(produto) {
    return esgotado(produto) ? { ...produto, preco: 0, preco_prazo: 0 } : produto;
  }

  function parcelaCartao(preco, taxa = TAXA_PADRAO, parcelas = PARCELAS_CARTAO) {
    return Math.round(preco / (1 - taxa) / parcelas);
  }

  function parcelaCarne(precoPrazo, parcelas) {
    return Math.floor(precoPrazo / parcelas);
  }

  /* "R$ 8.999,99", "8999,99" ou "8999" viram centavos; o que não for preço vira null */
  function paraCentavos(texto) {
    const t = String(texto ?? '').replace(/R\$/i, '').replace(/\s/g, '');
    if (!/^(\d{1,3}(\.\d{3})+|\d+)(,\d{1,2})?$/.test(t)) return null;
    const centavos = Math.round(Number(t.replace(/\./g, '').replace(',', '.')) * 100);
    return centavos > 0 ? centavos : null;
  }

  function brl(centavos) {
    return (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  function textoParaFicha(texto) {
    return String(texto ?? '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  }

  function fichaParaTexto(lista) {
    return (lista || []).join('\n');
  }

  function slug(texto) {
    return String(texto ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }

  /* linha do banco (ou da cópia catalogo.json) → modelo no formato que o site desenha */
  function normalizaProduto(linha, config) {
    const taxa = config && typeof config.taxa_cartao === 'number' ? config.taxa_cartao : TAXA_PADRAO;
    const nCartao = (config && config.parcelas_cartao) || PARCELAS_CARTAO;
    const nCarne = linha.parcelas_carne || 18;
    return {
      id: linha.id,
      nome: linha.nome,
      tipo: linha.tipo,
      categoria: linha.categoria,
      cor_capa: linha.cor_capa || 0,
      novidade: !!linha.novidade,
      preco: linha.preco,
      preco_prazo: linha.preco_prazo,
      crediario: { parcelas: nCarne, valor: parcelaCarne(linha.preco_prazo, nCarne) },
      cartao: { parcelas: nCartao, valor: parcelaCartao(linha.preco, taxa, nCartao) },
      cores: Array.isArray(linha.cores) ? linha.cores : [],
      especificacoes: Array.isArray(linha.especificacoes) ? linha.especificacoes : []
    };
  }

  function modeloDeVenda(linha, config) {
    return normalizaProduto(precosDeVenda(linha), config);
  }

  const Regras = { TAXA_PADRAO, PARCELAS_CARTAO, parcelaCartao, parcelaCarne, paraCentavos, brl, textoParaFicha, fichaParaTexto, slug, esgotado, precosDeVenda, modeloDeVenda, normalizaProduto };
  if (typeof module !== 'undefined' && module.exports) module.exports = Regras;
  if (raiz) raiz.Regras = Regras;
})(typeof window !== 'undefined' ? window : null);
