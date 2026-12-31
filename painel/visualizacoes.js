/* Painel: visualizações do catálogo (quantos clientes entraram, até onde foram, fotos mais vistas e clicadas...).
   Os números vêm da função painel_estatisticas do Supabase. Tudo que vem dos eventos é texto de fora: sempre escapado,
   e só mostramos fotos do próprio site. */
(function (raiz) {
  const meiaNoite = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const chaveDia = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const deChave = k => { const [a, m, d] = k.split('-').map(Number); return new Date(a, m - 1, d); };

  function desdeDoPeriodo(periodo, agora = new Date()) {
    const hoje = meiaNoite(agora);
    if (periodo === 'hoje') return hoje;
    if (periodo === '7' || periodo === '30') return new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - (Number(periodo) - 1));
    return null;
  }

  /* um item por dia, do início do período (ou do primeiro dia com visita) até hoje */
  function diasCompletos(porDia, inicio, agora = new Date()) {
    const mapa = new Map(porDia.map(d => [d.dia, d]));
    const chaves = [...mapa.keys()].sort();
    let d = inicio ? meiaNoite(inicio) : (chaves.length ? deChave(chaves[0]) : null);
    if (!d) return [];
    const fim = meiaNoite(agora);
    const r = [];
    for (; d <= fim; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
      const k = chaveDia(d);
      const v = mapa.get(k);
      r.push({ dia: k, visitas: v ? Number(v.visitas) || 0 : 0, visitantes: v ? Number(v.visitantes) || 0 : 0 });
    }
    return r;
  }

  /* topo do gráfico com no máximo 4 faixas de 1, 2 ou 5 × 10^n */
  function escala(maior) {
    if (!(maior > 0)) return { max: 1, passos: [0, 1] };
    let passo = 1;
    for (let p = 1; ; p *= 10) {
      const achou = [1, 2, 5].map(k => k * p).find(s => Math.ceil(maior / s) <= 4);
      if (achou) { passo = achou; break; }
    }
    const faixas = Math.ceil(maior / passo);
    return { max: faixas * passo, passos: Array.from({ length: faixas + 1 }, (_, i) => i * passo) };
  }

  function fotoSegura(src, supabaseUrl) {
    if (typeof src !== 'string') return null;
    if (/^fotos\/(?:[\w-]+\/)*[\w-]+\.(?:webp|png|jpe?g)$/i.test(src)) return '../' + src;
    const prefixo = supabaseUrl ? supabaseUrl.replace(/\/+$/, '') + '/storage/v1/object/public/fotos/' : null;
    if (prefixo && src.startsWith(prefixo) && /^(?:[\w-]+\/)*[\w-]+\.(?:webp|png|jpe?g)$/i.test(src.slice(prefixo.length))) return src;
    return null;
  }

  const pct = (n, total) => (total > 0 ? Math.min(100, Math.round((n / total) * 100)) : 0);
  function tempo(s) {
    s = Math.max(0, Math.round(Number(s) || 0));
    const m = Math.floor(s / 60), r = s % 60;
    if (!m) return `${r} s`;
    return r ? `${m} min ${r} s` : `${m} min`;
  }

  const ORIGENS = { whatsapp: 'WhatsApp', instagram: 'Instagram', facebook: 'Facebook', google: 'Google', direto: 'Link direto', outro: 'Outro site' };
  function juntaOrigens(origens) {
    const r = [];
    for (const o of origens || []) {
      const chave = Object.hasOwn(ORIGENS, o.origem) ? o.origem : 'outro';
      const ja = r.find(x => x.chave === chave);
      if (ja) ja.n += Number(o.n) || 0; else r.push({ chave, nome: ORIGENS[chave], n: Number(o.n) || 0 });
    }
    return r.sort((a, b) => b.n - a.n);
  }

  const PARTES = [['inicio', 'Scooters (começo)'], ['carne', 'Carnê'], ['giro', '360°'], ['infantil', 'Infantil e patinete'], ['comprar', 'Como comprar'], ['rodape', 'Fim da página']];
  const APARELHOS = { celular: ['Celular', 'var(--v-serie-1)'], computador: ['Computador', 'var(--v-serie-2)'] };

  function modelosPorVistas(dados, produtos, supabaseUrl) {
    const cadastro = new Map(produtos.map(p => [p.id, p]));
    return dados.map(item => {
      const p = cadastro.get(item.id);
      const cores = p?.cores || [];
      const capa = cores[p?.cor_capa] || cores[0];
      const foto = fotoSegura(capa?.fotos?.[0]?.src, supabaseUrl);
      return {
        id: item.id, nome: p?.nome || String(item.id || 'Produto'), cadastrado: !!p, foto,
        vistas: Number(item.vistas) || 0, cliques: Number(item.cliques) || 0, simulacoes: Number(item.simulacoes) || 0
      };
    }).sort((a, b) => b.vistas - a.vistas);
  }

  /* Preserva os pontos medidos. A inclinação de cada trecho fica limitada
     pelas variações vizinhas, evitando picos ou vales artificiais. */
  function curva(pontos) {
    const inclinacao = pontos.map(({ y }, i) => {
      if (!i) return (pontos[1]?.y ?? y) - y;
      const antes = y - pontos[i - 1].y;
      if (i === pontos.length - 1) return antes;
      const depois = pontos[i + 1].y - y;
      return antes * depois > 0 ? Math.sign(antes) * Math.min(Math.abs(antes), Math.abs(depois)) : 0;
    });
    return pontos.map(({ x, y }, i) => {
      if (!i) return `M${x} ${y}`;
      const a = pontos[i - 1], terco = (x - a.x) / 3;
      return `C${a.x + terco} ${a.y + inclinacao[i - 1] / 3} ${x - terco} ${y - inclinacao[i] / 3} ${x} ${y}`;
    }).join('');
  }

  /* O CSV abre em planilhas pt-BR. Nomes vindos do catálogo ou dos eventos
     não podem virar fórmulas, quebrar uma linha ou criar outra coluna. */
  function celula(valor) {
    const texto = String(valor ?? '').replace(/[\x00-\x1f\x7f]/g, ' ').trim();
    const prefixo = /^[=+@\-＝＋＠－]/.test(texto) ? "'" : '';
    return `"${prefixo}${texto.replace(/"/g, '""')}"`;
  }

  function relatorioCsv({ totais, dias, modelos, secoes, origens, aparelhos, fotos, demo }) {
    const linhas = [['Início', 'Fim', 'Grupo', 'Referência', 'Indicador', 'Valor']];
    const periodo = [dias[0]?.dia, dias.at(-1)?.dia];
    const inclui = (grupo, item, indicador, valor) => linhas.push([...periodo, grupo, item, indicador, Number(valor) || 0]);
    const fonte = demo ? 'Demonstração' : 'Catálogo';
    inclui('Resumo', fonte, 'Visitantes', totais.visitantes);
    inclui('Resumo', fonte, 'Visitas', totais.visitas);
    inclui('Resumo', fonte, 'Pedidos de simulação', totais.simulacoes);
    inclui('Resumo', fonte, 'Tempo médio (s)', totais.tempo_medio_s);
    for (const d of dias) {
      inclui('Dia', d.dia, 'Visitas', d.visitas);
      inclui('Dia', d.dia, 'Visitantes', d.visitantes);
    }
    for (const m of modelos) {
      inclui('Modelo', m.nome, 'Fotos vistas', m.vistas);
      inclui('Modelo', m.nome, 'Toques em fotos', m.cliques);
      inclui('Modelo', m.nome, 'Pedidos no WhatsApp', m.simulacoes);
    }
    for (const [id, nome] of PARTES) inclui('Seção', nome, 'Visitas', secoes.get(id));
    for (const o of origens) inclui('Origem', o.nome, 'Visitas', o.n);
    for (const d of aparelhos) inclui('Dispositivo', APARELHOS[d.tipo][0], 'Visitas', d.n);
    for (const f of fotos) inclui('Foto', f.nome, f.indicador, f.n);
    return '\uFEFF' + linhas.map(linha => linha.map(celula).join(';')).join('\r\n') + '\r\n';
  }

  const logica = { desdeDoPeriodo, diasCompletos, escala, fotoSegura, pct, tempo, juntaOrigens, modelosPorVistas, curva, relatorioCsv };
  if (typeof module !== 'undefined' && module.exports) module.exports = logica;
  if (typeof window === 'undefined' || !raiz.Painel) return;

  /* ---------- tela ---------- */
  const Painel = raiz.Painel;
  const esc = Painel.esc;
  const cfg = raiz.CATALOGO_CONFIG || {};
  const num = n => Number(n || 0).toLocaleString('pt-BR');
  const PERIODOS = [['hoje', 'Hoje'], ['7', 'Últimos 7 dias'], ['30', 'Últimos 30 dias'], ['tudo', 'Todo o período']];
  const SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const diaCurto = k => { const d = deChave(k); return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`; };
  const diaLongo = k => `${SEMANA[deChave(k).getDay()]}, ${diaCurto(k)}/${deChave(k).getFullYear()}`;

  let periodo = '30';
  let pedido = 0;
  let relatorio = null;
  let observador = null;

  const ICONES = {
    calendario: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7.5 3v4m9-4v4M3 10h18M8 15h.1M12 15h.1M16 15h.1"/>',
    abaixo: '<path d="m6 9 6 6 6-6"/>',
    seta: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
    atualizar: '<path d="M20 10a8 8 0 0 0-14-3L3 10m0-6v6h6m-5 4a8 8 0 0 0 14 3l3-3m0 6v-6h-6"/>',
    baixar: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
    visitantes: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20v-1a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v1M16 4.5a3.5 3.5 0 0 1 0 7M18 14a5 5 0 0 1 3.5 5v1"/>',
    visitas: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    simulacoes: '<path d="M21 11.5a9 9 0 0 1-13 8L3 21l1.3-5A9 9 0 1 1 21 11.5Z"/><path d="M8 10h8m-8 4h5"/>',
    tempo: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    tabela: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 14.5h18M9 9v11"/>',
    foto: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m4 18 4-4 2 2 5-5 6 6"/>'
  };
  const icone = id => `<svg class="v-icone" width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">${ICONES[id]}</svg>`;

  function stat(id, rotulo, valor, nota) {
    return `<div class="cartao stat">
      <span class="stat-rotulo">${rotulo}</span><span class="v-simbolo">${icone(id)}</span>
      <b class="stat-valor">${valor}</b><span class="stat-nota">${nota}</span>
    </div>`;
  }

  /* Um único ponto de entrada pelo teclado, mesmo para períodos longos. */
  function grafico(caixa, dias) {
    const largura = Math.max(200, caixa.clientWidth);
    const altura = largura < 380 ? 188 : 212;
    const { max, passos } = escala(Math.max(...dias.map(d => d.visitas)));
    const esq = 14 + num(max).length * 7, dir = 18, topo = 14, base = altura - 32;
    const w = largura - esq - dir, h = base - topo;
    const y = v => topo + h - v * h / max;
    const faixa = w / Math.max(1, dias.length - 1);
    const pontos = dias.map((d, i) => ({ x: esq + (dias.length === 1 ? w / 2 : i * faixa), y: y(d.visitas) }));
    const linha = curva(pontos);
    const ultimo = pontos.at(-1);
    const marcas = Math.min(dias.length, 7, Math.floor(w / 60) + 1);
    const indices = Array.from({ length: marcas }, (_, i) => Math.round(i * (dias.length - 1) / Math.max(1, marcas - 1)));
    const dica = caixa.parentElement.querySelector('.dica');
    dica.hidden = true;
    caixa.innerHTML = `
      <svg width="${largura}" height="${altura}" viewBox="0 0 ${largura} ${altura}" aria-hidden="true">
        <defs><linearGradient id="v-area" x1="0" y1="0" x2="0" y2="1">
          <stop stop-color="currentColor" stop-opacity=".33"/>
          <stop offset="1" stop-color="currentColor" stop-opacity="0"/>
        </linearGradient></defs>
        ${passos.map(p => `<line class="${p ? 'grade' : 'eixo'}" x1="${esq}" x2="${largura - dir}" y1="${y(p)}" y2="${y(p)}"/>
          <text class="tique" x="${esq - 10}" y="${y(p) + 4}" text-anchor="end">${num(p)}</text>`).join('')}
        ${indices.map(i => `<text class="tique" x="${pontos[i].x}" y="${altura - 7}" text-anchor="middle">${diaCurto(dias[i].dia)}</text>`).join('')}
        <path fill="url(#v-area)" d="${linha}V${base}H${pontos[0].x}Z"/>
        <path stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" fill="none" d="${linha}"/>
        <g class="v-ponto" transform="translate(${ultimo.x},${ultimo.y})">
          <line class="v-guia" y1="${topo - ultimo.y}" y2="${base - ultimo.y}"/>
          <circle r="9" fill="currentColor" opacity=".23"/>
          <circle r="4" fill="currentColor" stroke="#fff" stroke-width="1.6"/>
        </g>
      </svg>`;
    const ponto = caixa.querySelector('.v-ponto');
    const guia = ponto.querySelector('.v-guia');
    let indice = dias.length - 1;
    function mostra(i, ativa) {
      indice = Math.max(0, Math.min(dias.length - 1, i));
      const { x, y } = pontos[indice];
      const d = dias[indice];
      const visitas = d.visitas === 1 ? '1 visita' : `${num(d.visitas)} visitas`;
      const visitantes = d.visitantes === 1 ? '1 visitante' : `${num(d.visitantes)} visitantes`;
      caixa.setAttribute('aria-valuenow', indice + 1);
      caixa.setAttribute('aria-valuetext', `${diaLongo(d.dia)}, ${visitas}, ${visitantes}`);
      ponto.setAttribute('transform', `translate(${x},${y})`);
      guia.setAttribute('y1', topo - y);
      guia.setAttribute('y2', base - y);
      ponto.classList.toggle('ativo', ativa);
      dica.hidden = !ativa;
      if (!ativa) return;
      dica.innerHTML = `<span class="dica-dia">${diaLongo(d.dia)}</span><b>${visitas}</b><span>${visitantes}</span>`;
      const meio = dica.offsetWidth / 2;
      dica.style.left = Math.min(Math.max(meio, x), largura - meio) + 'px';
      dica.style.top = (y < altura / 2 ? y + 14 : y - dica.offsetHeight - 14) + 'px';
    }
    mostra(indice, caixa.matches(':focus-visible'));
    caixa.onpointermove = caixa.onpointerdown = e => {
      const x = e.clientX - caixa.getBoundingClientRect().left;
      const i = Math.round((x - esq) / faixa);
      if (i !== indice || dica.hidden) mostra(i, true);
    };
    caixa.onpointerleave = e => {
      if (e.pointerType !== 'touch' && !caixa.matches(':focus-visible')) mostra(dias.length - 1, false);
    };
    caixa.onpointercancel = () => mostra(dias.length - 1, false);
    caixa.onfocus = () => mostra(indice, true);
    caixa.onblur = () => mostra(dias.length - 1, false);
    caixa.onkeydown = e => {
      const teclas = { ArrowLeft: indice - 1, ArrowDown: indice - 1, ArrowRight: indice + 1, ArrowUp: indice + 1, Home: 0, End: dias.length - 1, Escape: indice };
      if (!Object.hasOwn(teclas, e.key)) return;
      e.preventDefault();
      mostra(teclas[e.key], e.key !== 'Escape');
    };
  }

  function modelo(m, conteudo) {
    if (!m.cadastrado || typeof Painel.editarProduto !== 'function') return `<span class="v-modelo">${conteudo}</span>`;
    return `<button class="v-modelo" type="button" data-editar-modelo="${esc(m.id)}" title="Editar ${esc(m.nome)}"><span class="v-leitor">Editar </span>${conteudo}</button>`;
  }

  function ranking(modelos) {
    const primeiros = modelos.filter(m => m.vistas > 0).slice(0, 4);
    if (!primeiros.length) return '<p class="fraco">Nenhuma foto de modelo foi vista neste período.</p>';
    return `<ol class="v-ranking">${primeiros.map((m, i) => `<li>${modelo(m, `
      <span class="v-ordem" aria-hidden="true">0${i + 1}</span>
      <span class="rank-img">${m.foto ? `<img src="${esc(m.foto)}" alt="">` : icone('foto')}</span>
      <b>${esc(m.nome)}</b>
      <span class="v-vistas" title="Fotos vistas">${icone('visitas')}${num(m.vistas)}<span class="v-leitor"> fotos vistas</span></span>`)}</li>`).join('')}</ol>`;
  }

  /* lista com nome, barra e um número por linha */
  function lista(itens, { total, mostra = i => i.n, nota } = {}) {
    const maior = Math.max(1, ...itens.map(i => i.n));
    return `<ul class="medidores">${itens.map(i => `
      <li><span class="med-nome">${i.nomeHtml || esc(i.nome)}${nota ? `<span class="med-nota">${nota(i)}</span>` : ''}</span>
        <span class="med-trilho"><i style="width:${Math.max(i.n > 0 ? 1.5 : 0, (i.n / (total || maior)) * 100)}%"></i></span>
        <b class="med-valor">${mostra(i)}</b></li>`).join('')}</ul>`;
  }

  function fotosLista(fotos, nomes) {
    if (!fotos.length) return '<p class="fraco">Nenhuma ainda.</p>';
    const maior = Math.max(1, ...fotos.map(f => Number(f.n) || 0));
    return `<ol class="fotos-rank">${fotos.map(f => {
      const src = fotoSegura(f.src, cfg.supabaseUrl);
      const n = Number(f.n) || 0;
      return `<li>
        <span class="rank-img">${src ? `<img src="${esc(src)}" alt="" loading="lazy">` : ''}</span>
        <span class="rank-texto"><b>${esc(nomes(f.produto))}</b><span>${esc(f.cor || '')}</span>
          <span class="med-trilho fino"><i style="width:${Math.max(n > 0 ? 2 : 0, (n / maior) * 100)}%"></i></span></span>
        <b class="med-valor">${num(n)}</b></li>`;
    }).join('')}</ol>`;
  }

  function desenha(corpo, est, produtos, desde) {
    const t = est.totais || {};
    if (!(Number(t.visitas) > 0)) {
      corpo.innerHTML = '<div class="cartao vazio"><b>Ainda não há visitas neste período.</b><p class="fraco">Quando os clientes abrirem o catálogo, os números aparecem aqui.</p></div>';
      return;
    }
    const nomePorId = new Map(produtos.map(p => [p.id, p.nome]));
    const nomes = id => nomePorId.get(id) || String(id || 'Produto');
    const dias = diasCompletos(est.por_dia || [], desde);
    const secoes = new Map((est.secoes || []).map(s => [s.secao, Number(s.visitas) || 0]));
    const origens = juntaOrigens(est.origens);
    const totalOrigens = origens.reduce((s, o) => s + o.n, 0);
    const aparelhos = (est.dispositivos || []).filter(d => Object.hasOwn(APARELHOS, d.tipo)).map(d => ({ tipo: d.tipo, n: Number(d.n) || 0 }))
      .sort((a, b) => Object.keys(APARELHOS).indexOf(a.tipo) - Object.keys(APARELHOS).indexOf(b.tipo));
    const totalAparelhos = aparelhos.reduce((s, a) => s + a.n, 0);
    const modelos = modelosPorVistas(est.produtos || [], produtos, cfg.supabaseUrl);

    corpo.innerHTML = `
      <div class="stats">
        ${stat('visitas', 'Visitas', num(t.visitas), 'Acessos ao catálogo')}
        ${stat('visitantes', 'Visitantes', num(t.visitantes), 'Pessoas diferentes')}
        ${stat('simulacoes', 'Simulações', num(t.simulacoes), 'Toques no WhatsApp')}
        ${stat('tempo', 'Tempo médio', tempo(t.tempo_medio_s), 'Por visita')}
      </div>
      <div class="v-destaques">
        <section class="cartao bloco-v v-trafego">
          <div class="v-cabecalho">
            <h3>Visitas por dia</h3><span class="v-serie">Visitas</span>
          </div>
          ${dias.length ? `
          <div class="grafico-caixa">
            <div class="grafico" data-grafico role="slider" tabindex="0" aria-label="Visitas por dia" aria-valuemin="1" aria-valuemax="${dias.length}"></div>
            <div class="dica" role="tooltip" hidden></div>
          </div>
          <details class="tabela-ver">
            <summary>${icone('tabela')} Ver em tabela ${icone('abaixo')}</summary>
            <div class="tabela-rola"><table class="tabela">
              <thead><tr><th>Dia</th><th>Visitas</th><th>Visitantes</th></tr></thead>
              <tbody>${dias.slice().reverse().map(d => `<tr><td>${diaLongo(d.dia)}</td><td>${num(d.visitas)}</td><td>${num(d.visitantes)}</td></tr>`).join('')}</tbody>
            </table></div>
          </details>` : '<p class="fraco">Sem dados diários para este período.</p>'}
        </section>
        <section class="cartao bloco-v v-modelos">
          <div class="v-cabecalho">
            <h3>Modelos mais vistos</h3>
            ${modelos.length ? `<button type="button" data-ver-modelos aria-controls="tabela-modelos">Ver todos ${icone('seta')}</button>` : ''}
          </div>
          ${ranking(modelos)}
        </section>
      </div>
      <div class="duas">
        <section class="cartao bloco-v">
          <h3>Até onde foram</h3>
          <p class="fraco pequeno-texto">De cada 100 visitas, quantas chegaram a cada parte do catálogo.</p>
          ${lista(PARTES.map(([k, nome]) => ({ nome, n: pct(secoes.get(k) || 0, Number(t.visitas)) })), { total: 100, mostra: i => `${i.n}%` })}
        </section>
        <section class="cartao bloco-v">
          <h3>De onde vieram</h3>
          ${origens.length ? lista(origens, { mostra: i => `${pct(i.n, totalOrigens)}%`, nota: i => `${num(i.n)} visitas` }) : '<p class="fraco">Nenhuma ainda.</p>'}
          <h3 class="sub">Celular ou computador</h3>
          ${totalAparelhos ? `
          <div class="segmentos" role="img" aria-label="${aparelhos.map(a => `${APARELHOS[a.tipo][0]}: ${pct(a.n, totalAparelhos)}%`).join(', ')}">
            ${aparelhos.filter(a => a.n > 0).map(a => `<span style="flex-grow:${a.n};background:${APARELHOS[a.tipo][1]}" title="${APARELHOS[a.tipo][0]}: ${num(a.n)} visitas">${pct(a.n, totalAparelhos) >= 12 ? `${pct(a.n, totalAparelhos)}%` : ''}</span>`).join('')}
          </div>
          <ul class="legenda">${aparelhos.map(a => `<li><i style="background:${APARELHOS[a.tipo][1]}"></i>${APARELHOS[a.tipo][0]} <span class="fraco">${num(a.n)}</span></li>`).join('')}</ul>` : '<p class="fraco">Nenhuma ainda.</p>'}
        </section>
      </div>
      <div class="duas">
        <section class="cartao bloco-v">
          <h3>Fotos mais vistas</h3>
          <p class="fraco pequeno-texto">Quantas vezes cada foto apareceu na tela.</p>
          ${fotosLista((est.fotos_vistas || []).slice(0, 8), nomes)}
        </section>
        <section class="cartao bloco-v">
          <h3>Fotos mais clicadas</h3>
          <p class="fraco pequeno-texto">Quantas vezes tocaram na foto para ver de perto.</p>
          ${fotosLista((est.fotos_clicadas || []).slice(0, 8), nomes)}
        </section>
      </div>
      <section class="cartao bloco-v" id="tabela-modelos" tabindex="-1" aria-labelledby="v-titulo-modelos">
        <h3 id="v-titulo-modelos">Modelos mais procurados</h3>
        ${modelos.length ? `<div class="tabela-rola"><table class="tabela">
          <thead><tr><th>Modelo</th><th>Fotos vistas</th><th>Toques em fotos</th><th>Pedidos no WhatsApp</th></tr></thead>
          <tbody>${modelos.map(m => `<tr><td>${modelo(m, esc(m.nome))}</td><td>${num(m.vistas)}</td><td>${num(m.cliques)}</td><td>${num(m.simulacoes)}</td></tr>`).join('')}</tbody>
        </table></div>` : '<p class="fraco">Nenhum ainda.</p>'}
      </section>`;

    const caixa = corpo.querySelector('[data-grafico]');
    if (caixa) {
      grafico(caixa, dias);
      let largura = caixa.clientWidth;
      observador = new ResizeObserver(() => {
        if (!caixa.clientWidth || largura === caixa.clientWidth) return;
        largura = caixa.clientWidth;
        grafico(caixa, dias);
      });
      observador.observe(caixa);
    }
    const fotos = [['fotos_vistas', 'Visualizações'], ['fotos_clicadas', 'Toques']].flatMap(([chave, indicador]) =>
      (est[chave] || []).slice(0, 8).map(f => ({
        nome: [nomes(f.produto), f.cor, fotoSegura(f.src, cfg.supabaseUrl)?.split('/').pop()].filter(Boolean).join(' · '),
        indicador, n: f.n
      })));
    relatorio = { totais: t, dias, modelos, secoes, origens, aparelhos, fotos, demo: Painel.demo };
  }

  function exporta() {
    if (!relatorio) return;
    const arquivo = new Blob([relatorioCsv(relatorio)], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(arquivo);
    link.download = `desempenho${relatorio.demo ? '-demo' : ''}-${periodo}-${chaveDia(new Date())}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  async function carrega(secao) {
    const corpo = secao.querySelector('[data-corpo]');
    const atualizar = secao.querySelector('[data-atualizar]');
    const baixar = secao.querySelector('[data-exportar]');
    const meu = ++pedido;
    const desde = desdeDoPeriodo(periodo);
    relatorio = null;
    observador?.disconnect();
    atualizar.disabled = baixar.disabled = true;
    corpo.classList.add('recarregando');
    corpo.setAttribute('aria-busy', 'true');
    try {
      const [est, produtos] = await Promise.all([Painel.api.estatisticas(desde), Painel.api.listaProdutos()]);
      if (meu !== pedido) return;
      desenha(corpo, est || {}, produtos || [], desde);
      baixar.disabled = !relatorio;
    } catch (e) {
      if (meu !== pedido) return;
      corpo.innerHTML = `<p class="erro" role="alert">Não foi possível carregar as visualizações. ${esc(e.message || '')}</p>`;
    } finally {
      if (meu === pedido) {
        atualizar.disabled = false;
        corpo.classList.remove('recarregando');
        corpo.setAttribute('aria-busy', 'false');
      }
    }
  }

  function monta(secao) {
    secao.innerHTML = `
      <div class="v-barra">
        <h2>Desempenho</h2>
        <div class="v-acoes">
          <label class="v-periodo">${icone('calendario')}
            <select data-periodo aria-label="Período">
              ${PERIODOS.map(([v, t]) => `<option value="${v}"${v === periodo ? ' selected' : ''}>${t}</option>`).join('')}
            </select>
            ${icone('abaixo')}
          </label>
          <button type="button" data-atualizar aria-label="Atualizar dados" title="Atualizar dados">${icone('atualizar')}</button>
          <button type="button" data-exportar disabled aria-label="Exportar CSV" title="Exportar CSV">${icone('baixar')}<span>Exportar CSV</span></button>
        </div>
      </div>
      <div data-corpo><p class="carregando">Carregando…</p></div>`;
    secao.querySelector('[data-periodo]').addEventListener('change', e => {
      periodo = e.target.value;
      carrega(secao);
    });
    secao.querySelector('[data-atualizar]').addEventListener('click', () => carrega(secao));
    secao.querySelector('[data-exportar]').addEventListener('click', exporta);
    secao.querySelector('[data-corpo]').addEventListener('click', e => {
      if (e.target.closest('[data-ver-modelos]')) {
        const tabela = secao.querySelector('#tabela-modelos');
        tabela.focus({ preventScroll: true });
        tabela.scrollIntoView({ block: 'start' });
      }
      const botao = e.target.closest('[data-editar-modelo]');
      if (botao) Painel.editarProduto(botao.dataset.editarModelo);
    });
  }

  /* toda vez que abre a aba, busca os números de novo */
  Painel.abas.visualizacoes = { monta, mostra: carrega };
})(typeof window !== 'undefined' ? window : globalThis);
