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

const RUBI = ['box-grafite', 'tunel-rubi', 'eclipse-rubi', 'asfalto', 'carbono-rubi', 'seda', 'curva', 'laminas', 'espelho', 'feixes'];
const IDS = [...RUBI, 'pista', 'plasma', 'tunel', 'comercio', 'chamas', 'carbono', 'viaduto', 'circuito', 'neon', 'estelar',
  'fumaca', 'chegada', 'ondas', 'cruzamento', 'metropole', 'reticula', 'brasas', 'tecnico', 'orla', 'led'];

test('os dez visuais rubi aparecem primeiro, seguidos dos 20 anteriores sem repetir ids', () => {
  assert.deepEqual(Temas.lista.map(t => t.id), IDS);
  assert.equal(new Set(IDS).size, 30);
  for (const id of IDS) assert.equal(Temas.valido(id), id);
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

test('id desconhecido ou de visual antigo (como o Showroom, ainda no banco) cai no Box grafite', () => {
  assert.equal(Temas.padrao, 'box-grafite');
  assert.equal(Temas.valido('nao-existe'), Temas.padrao);
  assert.equal(Temas.valido('constructor'), Temas.padrao);
  assert.equal(Temas.valido('showroom'), Temas.padrao);
  assert.equal(Temas.valido(undefined), Temas.padrao);
  assert.equal(Temas.valido('orla'), 'orla');
});

test('celular mostra os dois lados do estúdio, a faixa 360° centraliza o túnel e o eclipse permanece circular', () => {
  for (const id of RUBI) {
    const e = registrados[id];
    const celular = e.cria(390, 844, .5);
    assert.ok(Math.abs(celular.x + 660 * celular.sx - 195) < 1, id);
    assert.ok(celular.sx * 600 <= 390, id);
    if (id === 'eclipse-rubi') assert.equal(celular.sx, celular.sy);
    for (const [w, h] of [[1280, 450], [390, 600]]) {
      const faixa = e.cria(w, h, 1, true);
      assert.ok(Math.abs(faixa.x + 500 * faixa.sx - w / 2) < 1, id);
    }
  }
});

test('motor pausa em outra aba e com movimento reduzido, volta a animar e encerra sem listeners', () => {
  const vm = require('node:vm');
  const eventos = new EventTarget();
  const movimento = new EventTarget();
  movimento.matches = true;
  const quadros = new Map();
  let id = 0, desenhos = 0;
  const ctx = { clearRect() {}, setTransform() {} };
  const canvas = {
    parentElement: { classList: { contains: () => false } },
    closest: () => null,
    getBoundingClientRect: () => ({ width: 390, height: 844 }),
    getContext: () => ctx
  };
  const html = { getAttribute() {}, setAttribute() {}, querySelector: () => canvas };
  const doc = Object.assign(new EventTarget(), { documentElement: html, querySelector: () => null, hidden: false });
  const ambiente = {
    document: doc, window: Object.assign(eventos, { matchMedia: () => movimento }),
    navigator: {}, clearTimeout,
    requestAnimationFrame(fn) { quadros.set(++id, fn); return id; },
    cancelAnimationFrame(i) { quadros.delete(i); }
  };
  vm.runInNewContext(fs.readFileSync(path.join(raiz, 'temas', 'temas.js'), 'utf8'), ambiente);
  const temas = ambiente.window.Temas;
  temas.registra({ 'box-grafite': { cria: () => ({}), passo: () => desenhos++ } });
  temas.aplica('box-grafite');
  assert.equal(desenhos, 1);
  assert.equal(quadros.size, 0);
  movimento.matches = false;
  movimento.dispatchEvent(new Event('change'));
  assert.equal(quadros.size, 1);
  doc.hidden = true;
  doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(quadros.size, 0);
  doc.hidden = false;
  doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(quadros.size, 1);
  movimento.matches = true;
  movimento.dispatchEvent(new Event('change'));
  assert.equal(quadros.size, 0);
  html.__efeitoTema.para();
  movimento.matches = false;
  movimento.dispatchEvent(new Event('change'));
  doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(quadros.size, 0);
});

test('o site e o painel carregam os desenhos depois do temas.js', () => {
  const site = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
  const painel = fs.readFileSync(path.join(raiz, 'painel', 'index.html'), 'utf8');
  for (const [html, base] of [[site, ''], [painel, '../']]) {
    const lista = html.indexOf('src="' + base + 'temas/temas.js');
    const desenhos = html.indexOf('src="' + base + 'temas/fundos.js');
    assert.ok(lista !== -1 && desenhos > lista, base || 'site');
  }
  assert.doesNotMatch(site, /fundo-vitrine|atualizaLuzVitrine/, 'sobrou o fundo antigo do Showroom no site');
});
