const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../painel/produtos.js');

const CONFIG = { tema: 'showroom', taxa_cartao: 0.179, parcelas_cartao: 21 };
const lista = [
  { id: 'x26-mochi', nome: 'X26 Mochi', categoria: 'scooters', ordem: 0 },
  { id: 'r-14', nome: 'R-14', categoria: 'scooters', ordem: 10 },
  { id: 'sy-jet', nome: 'SY-Jet', categoria: 'scooters', ordem: 20 },
  { id: 'mini-moto', nome: 'Mini Moto', categoria: 'infantil', ordem: 50 },
  { id: 'carrinho-drift', nome: 'Drift', categoria: 'infantil', ordem: 70 }
];

test('prévia das parcelas da X26 com os preços novos', () => {
  const p = P.previa('9.499,99', '12.499,99', 18, CONFIG);
  assert.equal(p.ok, true);
  assert.equal(p.cartao.replace(/\s/g, ' '), '21x de R$ 551,01 no cartão');
  assert.equal(p.carne.replace(/\s/g, ' '), '18x de R$ 694,44 no carnê');
});

test('prévia avisa quando o preço não é válido', () => {
  const p = P.previa('9.499,9x', '12.499,99', 18, CONFIG);
  assert.equal(p.ok, false);
  assert.equal(p.erro, 'Digite um valor como 8.999,99');
  assert.equal(P.previa('9.499,99', '', 18, CONFIG).ok, false);
  assert.equal(P.previa('9.499,99', '12.499,99', 0, CONFIG).ok, false);
});

test('id novo vem do nome e não repete', () => {
  assert.equal(P.idUnico('Scooter Turbo', lista), 'scooter-turbo');
  assert.equal(P.idUnico('X26 Mochi', lista), 'x26-mochi-2');
  assert.equal(P.idUnico('X26 Mochi', [...lista, { id: 'x26-mochi-2' }]), 'x26-mochi-3');
  assert.equal(P.idUnico('!!!', lista), 'produto');
});

test('item novo vai para o fim da categoria', () => {
  assert.equal(P.ordemNoFim('scooters', lista), 30);
  assert.equal(P.ordemNoFim('infantil', lista), 80);
  assert.equal(P.ordemNoFim('patinetes', lista), 80);
});

test('subir troca a ordem com o vizinho da mesma categoria', () => {
  const mud = P.trocaVizinho(lista, 'r-14', -1);
  const porId = Object.fromEntries(mud.map(p => [p.id, p.ordem]));
  assert.deepEqual(porId, { 'r-14': 0, 'x26-mochi': 10 });
});

test('descer o último da categoria não muda nada', () => {
  assert.deepEqual(P.trocaVizinho(lista, 'sy-jet', 1), []);
  assert.deepEqual(P.trocaVizinho(lista, 'mini-moto', -1), []);
});

test('ordens repetidas são renumeradas antes de trocar', () => {
  const iguais = [{ id: 'a', categoria: 'scooters', ordem: 5 }, { id: 'b', categoria: 'scooters', ordem: 5 }, { id: 'c', categoria: 'scooters', ordem: 5 }];
  const mud = P.trocaVizinho(iguais, 'c', -1);
  const final = iguais.map(p => ({ ...p, ...(mud.find(m => m.id === p.id) || {}) })).sort((x, y) => x.ordem - y.ordem).map(p => p.id);
  assert.deepEqual(final, ['a', 'c', 'b']);
});

test('lerFormulario monta a linha do banco com os centavos e a ficha', () => {
  const linha = P.lerFormulario({ nome: ' Scooter Turbo ', tipo: 'Scooter elétrica', categoria: 'scooters', preco: '7.999,99', preco_prazo: '10.999,99', parcelas_carne: '18', visivel: true, novidade: true, ficha: 'Potência: 1.000 W\n\nAlarme' }, { id: 'scooter-turbo', ordem: 30, cor_capa: 0, cores: [] });
  assert.deepEqual(linha, { id: 'scooter-turbo', nome: 'Scooter Turbo', tipo: 'Scooter elétrica', categoria: 'scooters', ordem: 30, visivel: true, novidade: true, cor_capa: 0, preco: 799999, preco_prazo: 1099999, parcelas_carne: 18, cores: [], especificacoes: ['Potência: 1.000 W', 'Alarme'] });
});
