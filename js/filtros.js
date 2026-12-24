/* A busca usa o mesmo cadastro e mantém a ordem original dentro de cada grupo. */
(function (raiz) {
  const grupos = {scooters: 'Scooters', infantil: 'Infantis', patinetes: 'Patinetes'};
  const normaliza = valor => String(valor || '').toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '');

  function categoria(m) {
    if (/triciclo/i.test([m.nome, m.tipo, m.categoria].join(' '))) return 'Triciclos';
    return grupos[m.categoria] || 'Outros';
  }

  function categorias(modelos) {
    const ativas = new Set(modelos.map(categoria));
    return ['Todos', ...['Scooters', 'Triciclos', 'Infantis', 'Patinetes', 'Outros'].filter(c => ativas.has(c))];
  }

  function busca(modelos, filtro, termo) {
    const consulta = String(termo || '').trim().split(/\s+/).map(normaliza).filter(Boolean);
    const resultados = [];
    modelos.forEach((m, i) => {
      const grupo = categoria(m);
      if (filtro !== 'Todos' && filtro !== grupo) return;
      const nome = normaliza([m.nome, m.tipo, grupo].join(' '));
      const cores = (m.cores || []).map(c => normaliza(c.nome + (m.id === 'bot-x26' && /^eua$/i.test(c.nome) ? ' azul' : '')));
      const porCor = consulta.filter(p => !nome.includes(p));
      const cor = porCor.length ? cores.findIndex(c => porCor.every(p => c.includes(p))) : -1;
      if (porCor.length && cor === -1) return;
      resultados.push({ i, cor });
    });
    return resultados;
  }
  const api = { categorias, busca };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (raiz) raiz.Filtros = api;
})(typeof window === 'undefined' ? null : window);
