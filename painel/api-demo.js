/* Versão de demonstração da conversa com o banco, para testar o painel no computador (localhost com ?demo=1).
   Usa os produtos do catalogo.json e números de visita inventados. Nada sai do navegador. */
window.criaApiDemo = function () {
  const espera = (ms = 250) => new Promise(r => setTimeout(r, ms));
  const copia = o => JSON.parse(JSON.stringify(o));
  let logado = false;
  let produtos = null;
  let config = { id: 1, tema: 'showroom', taxa_cartao: 0.179, parcelas_cartao: 21 };

  async function carrega() {
    if (produtos) return;
    const r = await fetch('../catalogo.json', { cache: 'no-store' });
    const dados = await r.json();
    produtos = (dados.produtos || []).map(p => ({ ...p }));
    if (dados.config) config = { id: 1, ...dados.config };
  }

  function estatisticasFalsas(desde) {
    const hoje = new Date();
    const dia = d => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
    const dias = desde ? Math.max(1, 1 + (dia(hoje) - dia(desde)) / 86400000) : 60;
    const fotos = produtos.flatMap(p => p.cores.flatMap(c => (c.fotos || []).slice(0, 2).map(f => ({ src: f.src, produto: p.id, cor: c.nome }))));
    let semente = 7;
    const sorte = () => (semente = (semente * 9301 + 49297) % 233280) / 233280;
    const porDia = Array.from({ length: Math.min(dias, 60) }, (_, i) => {
      const d = new Date(dia(hoje) - (Math.min(dias, 60) - 1 - i) * 86400000);
      const visitas = Math.round(18 + sorte() * 40 + (d.getUTCDay() === 6 ? 25 : 0));
      return { dia: d.toISOString().slice(0, 10), visitas, visitantes: Math.round(visitas * 0.8) };
    });
    const visitas = porDia.reduce((s, d) => s + d.visitas, 0);
    const ordem = fotos.map(f => ({ ...f, n: Math.round(sorte() * visitas * 0.6) })).sort((a, b) => b.n - a.n);
    return {
      totais: { visitantes: Math.round(visitas * 0.8), visitas, simulacoes: Math.round(visitas * 0.07), tempo_medio_s: 96 },
      por_dia: porDia,
      secoes: [['inicio', 1], ['carne', 0.74], ['giro', 0.58], ['infantil', 0.41], ['comprar', 0.29], ['rodape', 0.17]].map(([secao, k]) => ({ secao, visitas: Math.round(visitas * k) })),
      fotos_vistas: ordem.slice(0, 12),
      fotos_clicadas: ordem.slice(3, 15).map(f => ({ ...f, n: Math.round(f.n * 0.18) })).sort((a, b) => b.n - a.n),
      produtos: produtos.map(p => ({ id: p.id, vistas: Math.round(sorte() * visitas), cliques: Math.round(sorte() * visitas * 0.2), simulacoes: Math.round(sorte() * visitas * 0.04) })).sort((a, b) => b.vistas - a.vistas),
      origens: [{ origem: 'whatsapp', n: Math.round(visitas * 0.52) }, { origem: 'instagram', n: Math.round(visitas * 0.21) }, { origem: 'direto', n: Math.round(visitas * 0.14) }, { origem: 'facebook', n: Math.round(visitas * 0.08) }, { origem: 'google', n: Math.round(visitas * 0.05) }],
      dispositivos: [{ tipo: 'celular', n: Math.round(visitas * 0.86) }, { tipo: 'computador', n: Math.round(visitas * 0.14) }]
    };
  }

  return {
    demo: true,
    async entrar(email, senha) {
      await espera(400);
      if (senha === 'errada') return { ok: false, erro: 'E-mail ou senha incorretos.' };
      logado = true;
      return { ok: true };
    },
    async sair() { logado = false; },
    async sessao() { return logado ? { email: 'dono@exemplo.com' } : null; },
    async ehAdmin() { return logado; },
    async listaProdutos() { await carrega(); await espera(); return copia(produtos).sort((a, b) => a.ordem - b.ordem); },
    async salvaProduto(p) { await carrega(); await espera(); const i = produtos.findIndex(x => x.id === p.id); if (i < 0) throw new Error('Produto não encontrado.'); produtos[i] = copia(p); },
    async criaProduto(p) { await carrega(); await espera(); if (produtos.some(x => x.id === p.id)) throw new Error('Já existe um produto com esse nome. Troque o nome um pouco.'); produtos.push(copia(p)); },
    async apagaProduto(id) { await carrega(); await espera(); produtos = produtos.filter(x => x.id !== id); },
    async leConfig() { await carrega(); return copia(config); },
    async salvaConfig(parcial) { await espera(); config = { ...config, ...parcial }; },
    async estatisticas(desde) { await carrega(); await espera(500); return estatisticasFalsas(desde); },
    async enviaFoto(caminho, arquivo) { await espera(600); return URL.createObjectURL(arquivo); },
    async apagaFoto() { await espera(); }
  };
};
