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

const VIDRO = ['farois', 'mola', 'power', 'setas', 'emblema', 'cristal', 'estudio', 'litoral', 'rotor', 'carga', 'serra', 'pneu', 'mural'].map(n => 'vidro-' + n);
const RUBI = ['box-grafite', 'tunel-rubi', 'asfalto', 'carbono-rubi', 'laminas', 'espelho'];
const IDS = [...VIDRO, ...RUBI, 'pista', 'comercio', 'carbono', 'viaduto', 'cruzamento', 'orla'];
const OFERTAS = ['oferta-ouro', 'oferta-etiqueta', 'oferta-podio', 'oferta-portal', 'oferta-pulso','oferta-sol','oferta-cromo','oferta-cofre'];

test('os 13 visuais de vidro aparecem antes dos 12 preservados, sem duplicações nem campanhas', () => {
  assert.deepEqual(Temas.lista.map(t => t.id), IDS);
  assert.equal(new Set(IDS).size, 25);
  for (const id of IDS) assert.equal(Temas.valido(id), id);
  for (const id of OFERTAS) assert.equal(Temas.valido(id), Temas.padrao);
});

test('cada desenho indica a posição da scooter', () => {
  const esquerda = ['vidro-power', 'vidro-estudio', 'vidro-carga', 'oferta-ouro'];
  const centro = ['vidro-farois', 'vidro-serra', 'vidro-pneu'];
  for (const id of [...IDS, ...OFERTAS]) {
    assert.equal(Temas.posicao(id), esquerda.includes(id) ? 'esquerda' : centro.includes(id) ? 'centro' : 'direita', id);
  }
});

test('todo visual tem nome, descrição e cor da barra do celular', () => {
  for (const t of Temas.lista) {
    assert.ok(t.nome && t.descricao, `${t.id} sem nome ou descrição`);
    assert.match(t.cor, /^#[0-9a-f]{6}$/i, `${t.id}: cor inválida`);
  }
});

test('todo visual tem o desenho animado no fundos.js', () => {
  assert.ok(registrados, 'o fundos.js não chamou Temas.registra');
  for (const id of [...IDS, ...OFERTAS]) {
    const e = registrados[id];
    assert.ok(e, `${id}: falta o desenho`);
    assert.equal(typeof e.cria, 'function', `${id}: sem cria()`);
    assert.equal(typeof e.passo, 'function', `${id}: sem passo()`);
  }
  assert.deepEqual(Object.keys(registrados).sort(), [...IDS, ...OFERTAS].sort(), 'o fundos.js tem desenho que não está na lista');
});

test('todo visual tem bloco de cores no temas.css', () => {
  for (const t of Temas.lista) {
    const seletor = VIDRO.includes(t.id) ? '[data-tema^="vidro-"]' : '[data-tema="' + t.id + '"]';
    assert.ok(css.includes(seletor + '{--fundo:' + t.cor), t.id + ': falta o bloco de cores');
  }
  for (const id of OFERTAS) assert.ok(css.includes('[data-tema="' + id + '"]{--fundo:'));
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

test('celular mostra os dois lados do estúdio e a faixa 360° centraliza o túnel', () => {
  for (const id of RUBI) {
    const e = registrados[id];
    const celular = e.cria(390, 844, .5);
    assert.ok(Math.abs(celular.x + 660 * celular.sx - 195) < 1, id);
    assert.ok(celular.sx * 600 <= 390, id);
    for (const [w, h] of [[1280, 450], [390, 600]]) {
      const faixa = e.cria(w, h, 1, true);
      assert.ok(Math.abs(faixa.x + 500 * faixa.sx - w / 2) < 1, id);
    }
  }
});

test('os 33 fundos desenham em miniatura, celular e tela larga, com as placas fora do simulador', () => {
  const vm = require('node:vm');
  const textos = [];
  function traco(...args) {
    for (const n of args) if (typeof n === 'number') assert.ok(Number.isFinite(n), 'coordenada inválida');
  }
  const metodos = { get: (alvo, chave) => alvo[chave] || traco };
  const gradiente = () => ({ addColorStop: traco });
  function criaCanvas() {
    const canvas = { getContext: () => ctx };
    const ctx = new Proxy({
      canvas, getLineDash: () => [], getTransform: () => ({ a: 1 }),
      createLinearGradient: gradiente, createRadialGradient: gradiente, createConicGradient: gradiente,
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      measureText: texto => ({ width: texto.length * 15, actualBoundingBoxAscent: 12 }),
      fillText: texto => textos.push(texto)
    }, metodos);
    return canvas;
  }
  const fundos = {};
  const ambiente = {
    document: { createElement: criaCanvas },
    Path2D: class { constructor() { return new Proxy({}, metodos); } },
    window: { Temas: { posicao: Temas.posicao, registra: novos => Object.assign(fundos, novos) } }
  };
  vm.runInNewContext(fs.readFileSync(path.join(raiz, 'temas', 'fundos.js'), 'utf8'), ambiente);
  for (const [id, e] of Object.entries(fundos)) {
    for (const [w, h, mini, simulador] of [[280, 175, true], [360, 720], [1080, 624], [384, 730, false, true]]) {
      textos.length = 0;
      const ctx = criaCanvas().getContext('2d');
      const estado = e.cria(w, h, 1, false, { mini, simulador, marca: 'Doska' });
      e.passo(ctx, estado, w, h, 0, 0);
      e.passo(ctx, estado, w, h, 1, 1500);
      if (id === 'vidro-cristal') assert.ok(textos.includes('DOSKA'));
      assert.equal(textos.includes('OFERTA'), OFERTAS.includes(id) && !simulador, id);
      assert.equal(textos.includes('RELÂMPAGO'), id === 'oferta-ouro' && !simulador, id);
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
  temas.pausa(html, true);
  assert.equal(quadros.size, 0);
  temas.pausa(html, false);
  assert.equal(quadros.size, 1);
  doc.hidden = true;
  doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(quadros.size, 0);
  doc.hidden = false;
  doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(quadros.size, 1);
  temas.aplica('box-grafite', html, { efeito: false });
  assert.equal(quadros.size, 0);
  assert.equal(html.__efeitoTema, null);
  temas.aplica('box-grafite', html);
  movimento.matches = true;
  movimento.dispatchEvent(new Event('change'));
  assert.equal(quadros.size, 0);
  html.__efeitoTema.para();
  movimento.matches = false;
  movimento.dispatchEvent(new Event('change'));
  doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(quadros.size, 0);
});

test('vitrine e miniatura mantêm efeitos isolados e atualizam a marca e as medidas do modelo', () => {
  const vm = require('node:vm');
  const doc = Object.assign(new EventTarget(), {
    documentElement: { getAttribute() { return 'tunel-rubi'; } }
  });
  const ambiente = { window: new EventTarget(), document: doc, navigator: {}, clearTimeout, cancelAnimationFrame() {} };
  vm.runInNewContext(fs.readFileSync(path.join(raiz, 'temas', 'temas.js'), 'utf8'), ambiente);
  const temas = ambiente.window.Temas;
  const criacoes = [];
  const efeito = {
    usaProduto: true,
    cria(w, h, fator, central, produto) { criacoes.push(produto); return {}; },
    passo() {}
  };
  temas.registra({ 'oferta-ouro': efeito, 'oferta-etiqueta': efeito });
  let simulando = false;
  const foto = {
    getBoundingClientRect: () => ({ left: 75, top: 40, width: 200, height: 160 }),
    closest: seletor => simulando && seletor === '.simgrid'
  };
  function alvo(mini) {
    const canvas = {
      parentElement: { classList: { contains: () => false } },
      closest: seletor => mini && seletor === '.mini',
      getBoundingClientRect: () => ({ left: 25, top: 10, width: 400, height: 300 }),
      getContext: () => ({ clearRect() {}, setTransform() {} })
    };
    return {
      dataset: { marca: 'BOT' },
      classList: { contains: classe => !mini && classe === 'mostruario' },
      querySelector: seletor => seletor === '.vehicle' ? foto : canvas,
      setAttribute(chave, valor) { this[chave] = valor; }
    };
  }
  const vitrine = alvo(false), mini = alvo(true);
  temas.aplica('oferta-ouro', vitrine, { pausado: true });
  temas.aplica('oferta-etiqueta', mini, { pausado: true });
  assert.equal(vitrine['data-tema'], 'oferta-ouro');
  assert.equal(mini['data-tema'], 'oferta-etiqueta');
  assert.equal(criacoes[0].x, 150);
  assert.equal(criacoes[0].y, 110);
  assert.equal(criacoes[0].altura, 160);
  assert.equal(criacoes[0].mini, false);
  assert.equal(criacoes[1].mini, true);
  const motor = vitrine.__efeitoTema;
  temas.aplica('oferta-ouro', vitrine);
  assert.equal(criacoes.length, 2);
  vitrine.dataset.marca = 'DOSKA';
  simulando = true;
  temas.aplica('oferta-ouro', vitrine);
  assert.equal(vitrine.__efeitoTema, motor);
  assert.equal(criacoes[2].marca, 'DOSKA');
  assert.equal(criacoes[2].simulador, true);
  assert.equal(doc.documentElement.__efeitoTema, undefined);
  temas.aplica('oferta-ouro', vitrine, { efeito: false });
  assert.equal(vitrine.__efeitoTema, null);
  assert.ok(mini.__efeitoTema);
  mini.__efeitoTema.para();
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
