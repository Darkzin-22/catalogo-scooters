const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

/* temas.js é um arquivo de navegador: roda com um "window" mínimo, só para ler a lista */
globalThis.window = globalThis.window || globalThis;
require('../temas/temas.js');
const Temas = globalThis.window.Temas;
const css = fs.readFileSync(path.join(__dirname, '..', 'temas', 'temas.css'), 'utf8');

const NOVOS = ['inferno', 'lava', 'laser', 'hud', 'codigo', 'tempestade', 'eclipse', 'velocidade', 'fogo-azul', 'holograma'];

test('são 22 visuais, sem id repetido, e os 10 novos estão na lista', () => {
  const ids = Temas.lista.map(t => t.id);
  assert.equal(ids.length, 22);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of NOVOS) assert.ok(ids.includes(id), `falta o visual ${id}`);
});

test('todo visual tem nome, descrição e cor da barra do celular', () => {
  for (const t of Temas.lista) {
    assert.ok(t.nome && t.descricao, `${t.id} sem nome ou descrição`);
    assert.match(t.cor, /^#[0-9a-f]{6}$/i, `${t.id}: cor inválida`);
  }
});

test('todo visual (menos o Showroom, que é o padrão) tem cores e fundo no temas.css', () => {
  for (const t of Temas.lista.filter(t => t.id !== 'showroom')) {
    assert.ok(css.includes(`[data-tema="${t.id}"]{`), `${t.id}: falta o bloco de cores`);
    assert.ok(css.includes(`[data-tema="${t.id}"] .fundo-tema{`), `${t.id}: falta o fundo`);
  }
});

test('a fonte carregada de cada visual é a mesma usada nos títulos', () => {
  for (const t of Temas.lista.filter(t => t.fonte)) {
    const familia = t.fonte.split(':')[0].replace(/\+/g, ' ');
    const bloco = css.slice(css.indexOf(`[data-tema="${t.id}"]{`));
    const linha = bloco.slice(0, bloco.indexOf('}')).match(/--fonte-titulo:([^;]+);/);
    assert.ok(linha, `${t.id}: sem --fonte-titulo`);
    assert.ok(linha[1].startsWith(`'${familia}'`), `${t.id}: carrega ${familia} mas o título usa ${linha[1]}`);
  }
});

test('toda animação usada no temas.css existe', () => {
  const usadas = new Set();
  for (const m of css.matchAll(/animation:\s*([a-z0-9-]+)/gi)) if (m[1] !== 'none') usadas.add(m[1]);
  for (const nome of usadas) assert.ok(css.includes(`@keyframes ${nome}{`), `falta @keyframes ${nome}`);
});

test('um id desconhecido volta para o Showroom', () => {
  assert.equal(Temas.valido('nao-existe'), 'showroom');
  assert.equal(Temas.valido('inferno'), 'inferno');
});
