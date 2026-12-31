const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../ferramentas/copia-catalogo.js');

const SB = 'https://abc.supabase.co';
const URL_FOTO = SB + '/storage/v1/object/public/fotos/produtos/doska-dsk-7/verde-salvia/1765000000000.webp';

const linha = (id, extra = {}) => ({
  id, nome: id.toUpperCase(), tipo: 'Scooter elétrica', categoria: 'scooters', ordem: 0, visivel: true, novidade: false, cor_capa: 0,
  preco: 499999, preco_prazo: 699999, parcelas_carne: 18, especificacoes: ['Alarme'],
  cores: [{ nome: 'Verde', amostra: '#a5b796', fotos: [{ angulo: 'Principal', src: URL_FOTO, recorte: true }, { angulo: 'Lado', src: 'fotos/recorte/a.webp' }] }],
  criado_em: '2026-12-10T10:00:00Z', atualizado_em: '2026-12-10T11:00:00Z', ...extra
});

test('nome local da foto enviada', () => {
  assert.equal(C.nomeLocal(URL_FOTO, SB), 'fotos/enviadas/doska-dsk-7-verde-salvia-1765000000000.webp');
  assert.equal(C.nomeLocal('fotos/recorte/a.webp', SB), null);
  assert.equal(C.nomeLocal('https://outro.com/storage/v1/object/public/fotos/produtos/a/b/1.webp', SB), null);
  assert.equal(C.nomeLocal(SB + '/storage/v1/object/public/fotos/produtos/../../x.webp', SB), null);
});

test('foto do Storage vira o caminho local e caminho relativo fica igual', () => {
  const locais = new Map([[URL_FOTO, 'fotos/enviadas/doska-dsk-7-verde-salvia-1765000000000.webp']]);
  const r = C.montaCopia([linha('dsk')], { tema: 'aurora', taxa_cartao: 0.179, parcelas_cartao: 21 }, locais);
  assert.deepEqual(r.produtos[0].cores[0].fotos.map(f => f.src), ['fotos/enviadas/doska-dsk-7-verde-salvia-1765000000000.webp', 'fotos/recorte/a.webp']);
  assert.deepEqual(r.config, { tema: 'aurora', taxa_cartao: 0.179, parcelas_cartao: 21 });
});

test('foto que não baixou continua com o endereço do Storage', () => {
  const r = C.montaCopia([linha('dsk')], null, new Map());
  assert.equal(r.produtos[0].cores[0].fotos[0].src, URL_FOTO);
  assert.deepEqual(r.config, { tema: 'showroom', taxa_cartao: 0.179, parcelas_cartao: 21 });
});

test('escondidos ficam fora, ordem do site e só os campos do catálogo', () => {
  const r = C.montaCopia([linha('b', { ordem: 20 }), linha('x', { visivel: false }), linha('a', { ordem: 10 })], null, new Map());
  assert.deepEqual(r.produtos.map(p => p.id), ['a', 'b']);
  assert.deepEqual(Object.keys(r.produtos[0]), ['id', 'nome', 'tipo', 'categoria', 'ordem', 'visivel', 'novidade', 'cor_capa', 'preco', 'preco_prazo', 'parcelas_carne', 'cores', 'especificacoes']);
});

test('cópia guarda o estilo e a ordem das ofertas sem IDs de produtos indisponíveis', () => {
  const produtos = [linha('a'), linha('b'), linha('x', { visivel: false }), linha('r-14')];
  const config = { tema: 'tunel-rubi|oferta:etiqueta|b,x,ausente,r-14,a,b' };
  const copia = C.montaCopia(produtos, config, new Map());
  assert.equal(copia.config.tema, 'tunel-rubi|oferta:etiqueta|b,a');
  const { monta } = require('../js/dados.js');
  const recarregado = monta(copia.produtos, copia.config, 'copia');
  assert.equal(recarregado.config.tema, 'tunel-rubi');
  assert.deepEqual(recarregado.config.ofertas, { estilo: 'etiqueta', ids: ['b', 'a'] });
  assert.deepEqual(C.montaCopia(produtos, recarregado.config, new Map()), copia);
  assert.equal(C.montaCopia(produtos, { tema: 'tunel-rubi' }, new Map()).config.tema, 'tunel-rubi');
});

test('lê endereço e chave pública do config.js', () => {
  const texto = "window.CATALOGO_CONFIG = {\n  supabaseUrl: 'https://abc.supabase.co',\n  supabaseKey: 'sb_publishable_123'\n};";
  assert.deepEqual(C.leConfigJs(texto), { supabaseUrl: 'https://abc.supabase.co', supabaseKey: 'sb_publishable_123' });
  assert.deepEqual(C.leConfigJs("supabaseUrl: '', supabaseKey: ''"), { supabaseUrl: '', supabaseKey: '' });
});
