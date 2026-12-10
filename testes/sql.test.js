const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const R = require('../js/regras.js');
const G = require('../ferramentas/gera-sql.js');

/* o catálogo no formato antigo ({modelos}) fica guardado nos testes, para não depender do catalogo.json atual */
const antigo = JSON.parse(fs.readFileSync(path.join(__dirname, 'catalogo-antigo.json'), 'utf8'));

test('paraLinhas converte os 8 produtos mantendo ordem, parcelas e novidade', () => {
  const linhas = G.paraLinhas(antigo);
  assert.equal(linhas.length, 8);
  const porId = Object.fromEntries(linhas.map(l => [l.id, l]));
  assert.equal(porId['r-14'].novidade, true);
  assert.equal(porId['x26-mochi'].novidade, false);
  assert.equal(porId['x26-mochi'].parcelas_carne, 18);
  assert.equal(porId['patinete-mr3'].parcelas_carne, 10);
  assert.deepEqual(linhas.map(l => l.ordem), [0, 10, 20, 30, 40, 50, 60, 70]);
  assert.ok(linhas.every(l => l.visivel === true));
});

test('a conversão não muda nenhum preço nem parcela do site', () => {
  const novo = G.catalogoNovo(antigo);
  assert.deepEqual(novo.config, { tema: 'showroom', taxa_cartao: 0.179, parcelas_cartao: 21 });
  for (const velho of antigo.modelos) {
    const linha = novo.produtos.find(p => p.id === velho.id);
    const m = R.normalizaProduto(linha, novo.config);
    assert.equal(m.preco, velho.preco, velho.id);
    assert.equal(m.preco_prazo, velho.preco_prazo, velho.id);
    assert.deepEqual(m.crediario, velho.crediario, velho.id);
    assert.deepEqual(m.cartao, velho.cartao, velho.id);
    assert.deepEqual(m.cores, velho.cores, velho.id);
  }
});

test('o SQL cria as tabelas, liga as regras de acesso e insere os 8 produtos', () => {
  const sql = G.geraSql(antigo);
  for (const t of ['admins', 'config', 'produtos', 'eventos']) {
    assert.match(sql, new RegExp(`create table if not exists public\\.${t}\\b`), t);
    assert.match(sql, new RegExp(`alter table public\\.${t} enable row level security`), t);
  }
  assert.equal((sql.match(/insert into public\.produtos/g) || []).length, 8);
  assert.match(sql, /create or replace function public\.registrar_eventos\(lote jsonb\)/);
  assert.match(sql, /create or replace function public\.painel_estatisticas\(desde timestamptz/);
  assert.match(sql, /insert into storage\.buckets/);
  assert.doesNotMatch(sql, /grant[^;]*(insert|update|delete)[^;]*to anon/i);
});

test('aspas simples nos textos são escapadas', () => {
  const um = { modelos: [{ ...antigo.modelos[0], id: 'teste', nome: "Scooter d'Ouro" }] };
  const sql = G.geraSql(um);
  assert.match(sql, /'Scooter d''Ouro'/);
});
