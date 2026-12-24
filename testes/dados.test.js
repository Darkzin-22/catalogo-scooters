const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const D = require('../js/dados.js');
const G = require('../ferramentas/gera-sql.js');

test('A vitrine usa Box grafite sem sobrescrever escolhas futuras do painel', () => {
  const anterior = { tema: 'viaduto', atualizado_em: '2026-12-23T18:54:13.775473+00:00' };
  assert.equal(D.temaDoCatalogo(anterior), 'box-grafite');
  assert.equal(D.temaDoCatalogo({ ...anterior, tema: 'tunel-rubi' }), 'tunel-rubi');
  assert.equal(D.temaDoCatalogo({ ...anterior, atualizado_em: '2026-12-23T18:55:00Z' }), 'viaduto');
  assert.equal(D.temaDoCatalogo({ tema: 'viaduto' }), 'viaduto');
});

const antigo = JSON.parse(fs.readFileSync(path.join(__dirname, 'catalogo-antigo.json'), 'utf8'));
const novo = G.catalogoNovo(antigo);
const CFG = { supabaseUrl: 'https://exemplo.supabase.co', supabaseKey: 'sb_publishable_teste' };
const resposta = (corpo, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => corpo });

/* fetch falso: o Supabase responde como mandarem; catalogo.json devolve a cópia (formato novo ou antigo) */
function fetchFalso({ supabase = 'ok', copia = novo } = {}) {
  const chamadas = [];
  const f = (url, opcoes = {}) => {
    chamadas.push({ url, opcoes });
    if (url.endsWith('catalogo.json')) return Promise.resolve(resposta(copia));
    if (supabase === 'pendura') return new Promise(() => {});
    if (supabase === 'erro') return Promise.resolve(resposta({ message: 'erro' }, 500));
    if (supabase === 'vazio') return Promise.resolve(resposta([]));
    if (url.includes('/rest/v1/produtos')) return Promise.resolve(resposta(novo.produtos));
    if (url.includes('/rest/v1/config')) return Promise.resolve(resposta([{ tema: 'aurora', taxa_cartao: 0.179, parcelas_cartao: 21 }]));
    return Promise.resolve(resposta(null, 404));
  };
  f.chamadas = chamadas;
  return f;
}

test('lê do Supabase quando ele responde', async () => {
  const fetch = fetchFalso();
  const r = await D.carregaCatalogo({ fetch, cfg: CFG });
  assert.equal(r.origem, 'supabase');
  assert.equal(r.config.tema, 'aurora');
  assert.equal(r.modelos.length, 8);
  assert.equal(r.modelos[0].id, 'x26-mochi');
  assert.equal(r.modelos[0].cartao.valor, 52201);
  const chamada = fetch.chamadas.find(c => c.url.includes('/rest/v1/produtos'));
  assert.equal(chamada.opcoes.headers.apikey, CFG.supabaseKey);
  assert.match(chamada.url, /visivel=eq\.true/);
  assert.match(chamada.url, /order=ordem/);
});

test('usa a cópia quando o Supabase dá erro', async () => {
  const r = await D.carregaCatalogo({ fetch: fetchFalso({ supabase: 'erro' }), cfg: CFG });
  assert.equal(r.origem, 'copia');
  assert.equal(r.modelos.length, 8);
  assert.equal(r.config.tema, 'showroom');
});

test('usa a cópia quando o Supabase não responde a tempo', async () => {
  const inicio = Date.now();
  const r = await D.carregaCatalogo({ fetch: fetchFalso({ supabase: 'pendura' }), cfg: CFG, tempoLimite: 50 });
  assert.equal(r.origem, 'copia');
  assert.ok(Date.now() - inicio < 1000);
});

test('usa a cópia quando o Supabase volta sem produtos', async () => {
  const r = await D.carregaCatalogo({ fetch: fetchFalso({ supabase: 'vazio' }), cfg: CFG });
  assert.equal(r.origem, 'copia');
});

test('sem projeto configurado vai direto para a cópia', async () => {
  const fetch = fetchFalso();
  const r = await D.carregaCatalogo({ fetch, cfg: { supabaseUrl: '', supabaseKey: '' } });
  assert.equal(r.origem, 'copia');
  assert.ok(fetch.chamadas.every(c => !c.url.includes('supabase')));
});

test('a cópia no formato antigo também funciona', async () => {
  const r = await D.carregaCatalogo({ fetch: fetchFalso({ supabase: 'erro', copia: antigo }), cfg: CFG });
  assert.equal(r.origem, 'copia');
  assert.equal(r.modelos.length, 8);
  assert.deepEqual(r.modelos[0].cartao, antigo.modelos[0].cartao);
});

test('produtos escondidos e a ordem são respeitados na cópia', async () => {
  const copia = { config: novo.config, produtos: novo.produtos.map((p, i) => ({ ...p, ordem: 100 - i, visivel: p.id !== 'drift' && p.id !== 'carrinho-drift' })) };
  const r = await D.carregaCatalogo({ fetch: fetchFalso({ supabase: 'erro', copia }), cfg: CFG });
  assert.equal(r.modelos.length, 7);
  assert.equal(r.modelos[0].id, novo.produtos[novo.produtos.length - 2].id);
});

test('produto sem cores não quebra', async () => {
  const copia = { config: novo.config, produtos: [{ ...novo.produtos[0], cores: [] }] };
  const r = await D.carregaCatalogo({ fetch: fetchFalso({ supabase: 'erro', copia }), cfg: CFG });
  assert.deepEqual(r.modelos[0].cores, []);
});

test('o preço publicado segue o estoque no cadastro, na cópia diária e no formato antigo', async () => {
  const R = require('../js/regras.js');
  const { montaCopia } = require('../ferramentas/copia-catalogo.js');
  const antes = structuredClone(novo.produtos);
  const copia = montaCopia(novo.produtos, novo.config, new Map());
  const fontes = [
    await D.carregaCatalogo({ fetch: fetchFalso(), cfg: CFG }),
    await D.carregaCatalogo({ fetch: fetchFalso({ copia }), cfg: null }),
    await D.carregaCatalogo({ fetch: fetchFalso({ copia: antigo }), cfg: null })
  ];
  for (const base of antes) {
    const esperado = R.esgotado(base) ? { ...base, preco: 0, preco_prazo: 0 } : base;
    const gravado = copia.produtos.find(p => p.id === base.id);
    assert.equal(gravado.preco, esperado.preco);
    assert.equal(gravado.preco_prazo, esperado.preco_prazo);
    for (const fonte of fontes) {
      const m = fonte.modelos.find(p => p.id === base.id);
      assert.equal(m.preco, esperado.preco);
      assert.equal(m.preco_prazo, esperado.preco_prazo);
      assert.deepEqual(m.cartao, { parcelas: 21, valor: Math.round(esperado.preco / 0.821 / 21) });
      assert.deepEqual(m.crediario, { parcelas: base.parcelas_carne, valor: Math.floor(esperado.preco_prazo / base.parcelas_carne) });
    }
  }
  assert.deepEqual(novo.produtos, antes);
});
