const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

/* temas.js e fundos.js são arquivos de navegador: rodam com um "window" mínimo, só para ler a lista e os desenhos */
globalThis.window = globalThis.window || globalThis;
require('../temas/temas.js');
const Temas = globalThis.window.Temas;
const raiz = path.join(__dirname, '..');
const css = fs.readFileSync(path.join(raiz, 'temas', 'temas.css'), 'utf8');

/* o fundos.js entrega os desenhos com Temas.registra; aqui só guardamos o que ele entregou */
let registrados = null;
const registraDeVerdade = Temas.registra;
Temas.registra = novos => { registrados = novos; };
require('../temas/fundos.js');
Temas.registra = registraDeVerdade;

const IDS = ['pista', 'plasma', 'tunel', 'comercio', 'chamas', 'carbono', 'viaduto', 'circuito', 'neon', 'estelar',
  'fumaca', 'chegada', 'ondas', 'cruzamento', 'metropole', 'reticula', 'brasas', 'tecnico', 'orla', 'led'];

test('são os 20 fundos do pacote, na ordem do pacote, sem id repetido', () => {
  assert.deepEqual(Temas.lista.map(t => t.id), IDS);
});

test('todo visual tem nome, descrição e cor da barra do celular', () => {
  for (const t of Temas.lista) {
    assert.ok(t.nome && t.descricao, `${t.id} sem nome ou descrição`);
    assert.match(t.cor, /^#[0-9a-f]{6}$/i, `${t.id}: cor inválida`);
  }
});

test('todo visual tem o desenho animado no fundos.js', () => {
  assert.ok(registrados, 'o fundos.js não chamou Temas.registra');
  for (const t of Temas.lista) {
    const e = registrados[t.id];
    assert.ok(e, `${t.id}: falta o desenho`);
    assert.equal(typeof e.cria, 'function', `${t.id}: sem cria()`);
    assert.equal(typeof e.passo, 'function', `${t.id}: sem passo()`);
  }
  assert.deepEqual(Object.keys(registrados).sort(), [...IDS].sort(), 'o fundos.js tem desenho que não está na lista');
});

test('todo visual tem bloco de cores no temas.css', () => {
  for (const t of Temas.lista) assert.ok(css.includes(`[data-tema="${t.id}"]{`), `${t.id}: falta o bloco de cores`);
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

test('id desconhecido ou de visual antigo (como o Showroom, ainda no banco) cai no visual padrão', () => {
  assert.ok(IDS.includes(Temas.padrao), 'o padrão precisa ser um dos 20');
  assert.equal(Temas.valido('nao-existe'), Temas.padrao);
  assert.equal(Temas.valido('showroom'), Temas.padrao);
  assert.equal(Temas.valido(undefined), Temas.padrao);
  assert.equal(Temas.valido('orla'), 'orla');
});

test('o site e o painel carregam os desenhos depois do temas.js', () => {
  const site = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
  const painel = fs.readFileSync(path.join(raiz, 'painel', 'index.html'), 'utf8');
  assert.ok(site.indexOf('src="temas/fundos.js"') > site.indexOf('src="temas/temas.js"'), 'site');
  assert.ok(painel.indexOf('src="../temas/fundos.js"') > painel.indexOf('src="../temas/temas.js"'), 'painel');
  assert.doesNotMatch(site, /fundo-vitrine|atualizaLuzVitrine/, 'sobrou o fundo antigo do Showroom no site');
});
