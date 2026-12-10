const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../js/regras.js');

test('cartão reproduz as parcelas dos 8 produtos de hoje', () => {
  for (const [preco, valor] of [[899999, 52201], [799999, 46401], [499999, 29001], [249999, 14500], [219999, 12760], [149999, 8700]])
    assert.equal(R.parcelaCartao(preco), valor, `preço ${preco}`);
});

test('cartão usa a taxa e as parcelas recebidas', () => {
  assert.equal(R.parcelaCartao(100000, 0, 10), 10000);
  assert.equal(R.parcelaCartao(949999, 0.179, 21), 55101);
});

test('carnê corta os centavos', () => {
  for (const [prazo, n, valor] of [[1199999, 18, 66666], [1099999, 18, 61111], [699999, 18, 38888], [329999, 10, 32999], [264999, 10, 26499], [179999, 10, 17999]])
    assert.equal(R.parcelaCarne(prazo, n), valor, `prazo ${prazo} em ${n}x`);
});

test('paraCentavos aceita os jeitos comuns de digitar preço', () => {
  assert.equal(R.paraCentavos('8.999,99'), 899999);
  assert.equal(R.paraCentavos('R$ 8.999,99'), 899999);
  assert.equal(R.paraCentavos('8999,99'), 899999);
  assert.equal(R.paraCentavos('8999'), 899900);
  assert.equal(R.paraCentavos(' 12.499,9 '), 1249990);
});

test('paraCentavos recusa o que não é preço', () => {
  for (const ruim of ['', '   ', 'abc', '0', '0,00', '-5', '1,2,3', '8.99.9,99x'])
    assert.equal(R.paraCentavos(ruim), null, JSON.stringify(ruim));
});

test('brl formata em reais', () => {
  assert.equal(R.brl(899999).replace(/\s/g, ' '), 'R$ 8.999,99');
});

test('ficha técnica vai e volta do texto', () => {
  assert.deepEqual(R.textoParaFicha(' Potência: 1.000 W \n\nAlarme\n'), ['Potência: 1.000 W', 'Alarme']);
  assert.equal(R.fichaParaTexto(['A: 1', 'B']), 'A: 1\nB');
  assert.deepEqual(R.textoParaFicha(''), []);
});

test('slug tira acentos e símbolos', () => {
  assert.equal(R.slug('Doska DSK-7 Verde-sálvia'), 'doska-dsk-7-verde-salvia');
  assert.equal(R.slug('  Mini  Moto!! '), 'mini-moto');
});

test('normalizaProduto monta o formato do site com as parcelas calculadas', () => {
  const linha = { id: 'x26-mochi', nome: 'X26 Mochi', tipo: 'Scooter elétrica', categoria: 'scooters', ordem: 0, visivel: true, novidade: false, cor_capa: 0, preco: 899999, preco_prazo: 1199999, parcelas_carne: 18, cores: [{ nome: 'Prata', amostra: '#ddd', fotos: [] }], especificacoes: ['Potência: 1.000 W'] };
  const m = R.normalizaProduto(linha, { tema: 'showroom', taxa_cartao: 0.179, parcelas_cartao: 21 });
  assert.deepEqual(m.cartao, { parcelas: 21, valor: 52201 });
  assert.deepEqual(m.crediario, { parcelas: 18, valor: 66666 });
  assert.equal(m.novidade, false);
  assert.equal(m.cores[0].nome, 'Prata');
  assert.deepEqual(m.especificacoes, ['Potência: 1.000 W']);
});

test('normalizaProduto aguenta campos faltando', () => {
  const m = R.normalizaProduto({ id: 'n', nome: 'N', tipo: 'T', categoria: 'infantil', preco: 100000, preco_prazo: 120000, parcelas_carne: 10 }, {});
  assert.deepEqual(m.cores, []);
  assert.deepEqual(m.especificacoes, []);
  assert.equal(m.cor_capa, 0);
  assert.deepEqual(m.cartao, { parcelas: 21, valor: R.parcelaCartao(100000) });
});
