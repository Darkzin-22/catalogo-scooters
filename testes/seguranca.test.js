/* Confere, contra o projeto real do Supabase e só com a chave pública, que um visitante não consegue
   mudar nada nem ler as estatísticas. Pula sozinho enquanto o config.js estiver vazio. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const cfgTexto = fs.readFileSync(path.join(__dirname, '..', 'config.js'), 'utf8');
const URL_ = (cfgTexto.match(/supabaseUrl:\s*'([^']*)'/) || [])[1] || '';
const KEY = (cfgTexto.match(/supabaseKey:\s*'([^']*)'/) || [])[1] || '';
const pular = !URL_ || !KEY ? 'config.js ainda sem o projeto do Supabase' : false;

const h = (extra = {}) => ({ apikey: KEY, 'Content-Type': 'application/json', ...extra });
const rest = (caminho, opcoes = {}) => fetch(`${URL_}/rest/v1/${caminho}`, { ...opcoes, headers: h(opcoes.headers) });
const evento = (tipo, extra = {}) => ({ tipo, visitante: 'teste-seguranca', visita: 'teste-seguranca', alvo: 'teste', ...extra });

test('visitante lê os produtos visíveis', { skip: pular }, async () => {
  const r = await rest('produtos?select=id,preco&order=ordem');
  assert.equal(r.status, 200);
  assert.ok((await r.json()).length >= 1);
});

test('visitante não cria produto', { skip: pular }, async () => {
  const r = await rest('produtos', { method: 'POST', body: JSON.stringify({ id: 'invasor', nome: 'x', tipo: 'x', categoria: 'scooters', preco: 1, preco_prazo: 1 }) });
  assert.ok(r.status === 401 || r.status === 403, `status ${r.status}`);
});

test('visitante não muda preço', { skip: pular }, async () => {
  const r = await rest('produtos?id=eq.x26-mochi', { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ preco: 1 }) });
  const linhas = r.status === 200 ? await r.json() : [];
  assert.ok(r.status === 401 || r.status === 403 || linhas.length === 0, `status ${r.status}`);
});

test('visitante não muda o visual do site', { skip: pular }, async () => {
  const r = await rest('config?id=eq.1', { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ tema: 'invasor' }) });
  const linhas = r.status === 200 ? await r.json() : [];
  assert.ok(r.status === 401 || r.status === 403 || linhas.length === 0, `status ${r.status}`);
});

test('visitante não lê os eventos', { skip: pular }, async () => {
  const r = await rest('eventos?select=*&limit=1');
  const linhas = r.status === 200 ? await r.json() : [];
  assert.ok(r.status === 401 || r.status === 403 || linhas.length === 0, `status ${r.status}`);
});

test('visitante não vê o resumo das estatísticas', { skip: pular }, async () => {
  const r = await rest('rpc/painel_estatisticas', { method: 'POST', body: '{}' });
  assert.ok(r.status === 401 || r.status === 403 || r.status === 404, `status ${r.status}`);
});

test('registrar_eventos aceita um evento válido', { skip: pular }, async () => {
  const r = await rest('rpc/registrar_eventos', { method: 'POST', body: JSON.stringify({ lote: [evento('visita', { detalhe: { origem: 'teste' } })] }) });
  assert.equal(r.status, 200);
  assert.equal(await r.json(), 1);
});

test('registrar_eventos aceita no máximo 50 por vez e ignora o inválido', { skip: pular }, async () => {
  const lote = Array.from({ length: 60 }, () => evento('secao'));
  let r = await rest('rpc/registrar_eventos', { method: 'POST', body: JSON.stringify({ lote }) });
  assert.equal(await r.json(), 50);
  r = await rest('rpc/registrar_eventos', { method: 'POST', body: JSON.stringify({ lote: [evento('apagar_tudo'), evento('foto_vista', { detalhe: 'texto' }), { tipo: 'visita' }, 'x'] }) });
  assert.equal(await r.json(), 0);
});

test('visitante não envia foto', { skip: pular }, async () => {
  const r = await fetch(`${URL_}/storage/v1/object/fotos/teste-seguranca.webp`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'image/webp' }, body: new Uint8Array([1, 2, 3]) });
  assert.ok(r.status >= 400, `status ${r.status}`);
});
