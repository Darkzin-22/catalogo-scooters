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
function fetchFalso({ supabase = 'ok', copia = novo, tema = 'aurora' } = {}) {
  const chamadas = [];
  const f = (url, opcoes = {}) => {
    chamadas.push({ url, opcoes });
    if (url.endsWith('catalogo.json')) return Promise.resolve(resposta(copia));
    if (supabase === 'pendura') return new Promise(() => {});
    if (supabase === 'erro') return Promise.resolve(resposta({ message: 'erro' }, 500));
    if (supabase === 'vazio') return Promise.resolve(resposta([]));
    if (url.includes('/rest/v1/produtos')) return Promise.resolve(resposta(novo.produtos));
    if (url.includes('/rest/v1/config')) return Promise.resolve(resposta([{ tema, taxa_cartao: 0.179, parcelas_cartao: 21 }]));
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
  assert.deepEqual(r.config.ofertas, { estilo: 'ouro', ids: [] });
});

test('tema simples e estilo sem produtos mantêm as escolhas do painel', () => {
  const visual = D.lerVisual({ tema: 'tunel-rubi' });
  assert.deepEqual(visual, { tema: 'tunel-rubi', ofertas: { estilo: 'ouro', ids: [] } });
  assert.equal(D.gravarVisual(visual.tema, visual.ofertas), 'tunel-rubi');
  const vazio = { estilo: 'etiqueta', ids: [] };
  const tema = D.gravarVisual(visual.tema, vazio);
  assert.deepEqual(D.lerVisual({ tema }), { tema: 'tunel-rubi', ofertas: vazio });
  assert.equal(D.temaDoCatalogo({ tema }), 'tunel-rubi');
});

test('trocar tema preserva as ofertas e trocar ofertas preserva o tema', () => {
  const ofertas = { estilo: 'etiqueta', ids: ['doska-dsk-7', 'bot-x26'] };
  const salva = D.gravarVisual('tunel-rubi', ofertas);
  assert.equal(salva, 'tunel-rubi|oferta:etiqueta|doska-dsk-7,bot-x26');
  const novoTema = D.gravarVisual('vidro-power', D.lerVisual({ tema: salva }).ofertas);
  const visual = D.lerVisual({ tema: novoTema });
  assert.deepEqual(visual, { tema: 'vidro-power', ofertas });
  const outra = { estilo: 'ouro', ids: ['bot-x26'] };
  const outraOferta = D.gravarVisual(visual.tema, outra);
  assert.deepEqual(D.lerVisual({ tema: outraOferta }), { tema: 'vidro-power', ofertas: outra });
  assert.deepEqual(D.lerVisual(visual), visual);
});

test('ofertas excluem IDs inválidos, ausentes, ocultos, esgotados, sem preço e repetidos', () => {
  const linhas = ['bot-x26', 'sy-jet', 'r-14', 'doska-dsk-7', 'mini-moto', 'sem-preco']
    .map(id => ({ id, preco: id === 'sem-preco' ? 0 : 1000, visivel: id !== 'mini-moto' }));
  const ids = ['doska-dsk-7', 'sy-jet', 'r-14', 'fora', 'mini-moto', 'sem-preco', 'bot-x26', 'bot-x26', 'a,b', 'a|b', '!', null, 7];
  const tema = D.gravarVisual('tunel-rubi', { estilo: 'ouro', ids }, linhas);
  assert.equal(tema, 'tunel-rubi|oferta:ouro|doska-dsk-7,bot-x26');
  const cfg = { tema: 'tunel-rubi|oferta:ouro|doska-dsk-7,sy-jet,fora,mini-moto,sem-preco,bot-x26,bot-x26,!' };
  const { config, origem } = D.monta(linhas, cfg, 'teste');
  assert.equal(origem, 'teste');
  assert.deepEqual(config.ofertas, { estilo: 'ouro', ids: ['doska-dsk-7', 'bot-x26'] });
  assert.equal(config.tema, 'tunel-rubi');
  assert.equal(D.gravarVisual('vidro-farois', { estilo: 'ouro', ids: ['bot-x26', 'r-14', 'sy-jet', 'a,b', 'a|b', null, 7] }), 'vidro-farois|oferta:ouro|bot-x26');
});

test('dados malformados não viram temas nem ativam campanhas', () => {
  for (const tema of ['tunel-rubi|oferta:outro|bot-x26', 'tunel-rubi|oferta:ouro|bot-x26|a', 'tunel-rubi|oferta:ouro']) {
    assert.deepEqual(D.lerVisual({ tema }), { tema: 'tunel-rubi', ofertas: { estilo: 'ouro', ids: [] } });
  }
  for (const valor of [null, 'oferta-ouro', 'a|oferta:ouro|bot-x26', '<tag>', ['a']]) {
    assert.equal(D.gravarVisual(valor), D.CONFIG_PADRAO.tema);
  }
  assert.equal(D.gravarVisual('tunel-rubi', { estilo: 'inválido', ids: ['bot-x26'] }), 'tunel-rubi');
});

test('Supabase e cópia carregam o tema e as mesmas ofertas separadamente', async () => {
  const tema = 'vidro-mural|oferta:etiqueta|x26-mochi';
  const copia = { config: { ...novo.config, tema }, produtos: novo.produtos };
  for (const supabase of ['ok', 'erro']) {
    const { config, origem } = await D.carregaCatalogo({ fetch: fetchFalso({ supabase, tema, copia }), cfg: CFG });
    assert.equal(origem, supabase === 'ok' ? 'supabase' : 'copia');
    assert.equal(config.tema, 'vidro-mural');
    assert.deepEqual(config.ofertas, { estilo: 'etiqueta', ids: ['x26-mochi'] });
  }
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
