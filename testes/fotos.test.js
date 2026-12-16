const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../painel/imagem.js');
const F = require('../painel/fotos.js');

test('tamanho reduzido mantém a proporção e não aumenta foto pequena', () => {
  assert.deepEqual(I.tamanhoAlvo(4000, 3000, 1600), { w: 1600, h: 1200 });
  assert.deepEqual(I.tamanhoAlvo(1000, 2000, 1600), { w: 800, h: 1600 });
  assert.deepEqual(I.tamanhoAlvo(800, 600, 1600), { w: 800, h: 600 });
});

test('recorte acha a parte com desenho e deixa uma margem', () => {
  const w = 10, h = 8, alfa = new Uint8ClampedArray(w * h * 4);
  for (let y = 2; y <= 5; y++) for (let x = 3; x <= 6; x++) alfa[(y * w + x) * 4 + 3] = 255;
  assert.deepEqual(I.caixaVisivel(alfa, w, h, 1), { x: 2, y: 1, w: 6, h: 6 });
  assert.equal(I.caixaVisivel(new Uint8ClampedArray(w * h * 4), w, h, 1), null);
});

test('caminho da foto no Storage', () => {
  assert.equal(I.caminhoFoto('doska-dsk-7', 'Verde-sálvia', 1765000000000, 'image/webp'), 'produtos/doska-dsk-7/verde-salvia/1765000000000.webp');
  assert.equal(I.caminhoFoto(null, '', 5, 'image/png'), 'produtos/novo/cor/5.png');
});

test('mover foto para a esquerda e a direita', () => {
  const cor = { fotos: [{ src: 'a' }, { src: 'b' }, { src: 'c' }] };
  F.moveFoto(cor, 2, -1);
  assert.deepEqual(cor.fotos.map(f => f.src), ['a', 'c', 'b']);
  F.moveFoto(cor, 0, -1);
  assert.deepEqual(cor.fotos.map(f => f.src), ['a', 'c', 'b']);
  F.moveFoto(cor, 0, 1);
  assert.deepEqual(cor.fotos.map(f => f.src), ['c', 'a', 'b']);
});

test('apagar cor ajusta a cor da capa', () => {
  const p = { cor_capa: 2, cores: [{ nome: 'A' }, { nome: 'B' }, { nome: 'C' }] };
  F.apagaCor(p, 0);
  assert.equal(p.cor_capa, 1);
  assert.deepEqual(p.cores.map(c => c.nome), ['B', 'C']);
  F.apagaCor(p, 1);
  assert.equal(p.cor_capa, 0);
  F.apagaCor(p, 0);
  assert.equal(p.cor_capa, 0);
  assert.deepEqual(p.cores, []);
});

test('foto nova ganha o próximo nome de ângulo', () => {
  assert.equal(F.proximoAngulo({ fotos: [] }), 'Foto 1');
  assert.equal(F.proximoAngulo({ fotos: [{ angulo: 'Frente' }, { angulo: 'Foto 2' }] }), 'Foto 3');
});

test('a nova cor pertence ao mesmo modelo e preserva a capa, a ficha e os valores', () => {
  const P = require('../painel/produtos.js');
  const R = require('../js/regras.js');
  const base = {
    id: 'r-14', ordem: 10, cor_capa: 1,
    cores: [
      { nome: 'Branca', amostra: '#ffffff', fotos: [{ angulo: 'Frente', graus: 0, src: 'a.webp' }] },
      { nome: 'Carbono', amostra: 'linear-gradient(45deg,#333,#111)', fotos: [{ angulo: 'Lado', src: 'b.webp' }] }
    ]
  };
  const originais = structuredClone(base.cores);
  const campos = { nome: 'R-14', tipo: 'Scooter', categoria: 'scooters', preco: '7.999,99', preco_prazo: '10.999,99', parcelas_carne: 18, visivel: true, ficha: 'Banco com encosto' };
  const antes = structuredClone(P.lerFormulario(campos, base));
  const nova = F.adicionaCor(base);
  nova.nome = 'Azul';
  nova.amostra = F.amostraPixel([0, 17, 148, 255]);
  for (const src of ['c.webp', 'd.webp']) nova.fotos.push({ src, angulo: F.proximoAngulo(nova), recorte: true });
  assert.equal(F.erroCor(base.cores, nova, true), '');
  F.moveFoto(nova, 1, -1);
  const depois = P.lerFormulario(campos, base);
  assert.deepEqual(depois, { ...antes, cores: [...originais, nova] });
  const publico = R.normalizaProduto(depois, {});
  assert.equal(publico.cor_capa, 1);
  assert.equal(publico.cores[2].amostra, '#001194');
  assert.deepEqual(publico.cores[2].fotos.map(f => f.src), ['d.webp', 'c.webp']);
  F.apagaCor(base, 2);
  assert.deepEqual(P.lerFormulario(campos, base), antes);
});

test('cor nova exige nome único no modelo e ao menos uma foto', () => {
  const p = { cores: [{ nome: 'Verde sálvia', fotos: [{ src: 'antiga.webp' }] }] };
  const cor = F.adicionaCor(p);
  assert.match(F.erroCor(p.cores, cor, true), /nome/);
  cor.nome = '  VERDE   SÁLVIA  ';
  assert.match(F.erroCor(p.cores, cor, true), /já existe/);
  cor.nome = 'Azul';
  assert.match(F.erroCor(p.cores, cor, true), /foto/);
  cor.fotos.push({ src: 'nova.webp' });
  assert.equal(F.erroCor(p.cores, cor, true), '');
});

test('a amostra ignora pontos transparentes e mantém os zeros do código da cor', () => {
  assert.equal(F.amostraPixel([255, 255, 255, 0]), null);
  assert.equal(F.amostraPixel([1, 0, 255, 255]), '#0100ff');
});
