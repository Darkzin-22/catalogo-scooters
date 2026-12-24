const test = require('node:test');
const assert = require('node:assert/strict');
const { busca, categorias } = require('../js/filtros.js');
const lista = [
  { id:'bot-x26', nome:'BOT X26', tipo:'Scooter elétrica', categoria:'scooters', cores:[{nome:'Carbono'}, {nome:'EUA'}] },
  { nome:'R-14', categoria:'scooters', cores:[{nome:'Vermelha'}, {nome:'Branca'}] },
  { nome:'TRICICLO ELÉTRICO SY-DOSKA', categoria:'scooters', cores:[{nome:'Prata'}] },
  { nome:'Mini Moto', categoria:'infantil' }, { nome:'Audisat', categoria:'patinetes', cores:[] }
];

test('grupos refletem o cadastro sem repetir triciclos nas scooters', () => {
  assert.deepEqual(categorias(lista),['Todos','Scooters','Triciclos','Infantis','Patinetes']);
  assert.deepEqual(categorias(lista.slice(2,3)),['Todos','Triciclos']);
  assert.deepEqual(busca(lista,'Scooters','').map(r=>r.i),[0,1]);
  assert.deepEqual(busca(lista,'Triciclos','').map(r=>r.i),[2]);
  assert.deepEqual(busca(lista,'Infantis','').map(r=>r.i),[3]);
  assert.deepEqual(busca(lista,'Patinetes','').map(r=>r.i),[4]);
  assert.equal(busca(lista,'Todos','').length, lista.length);
});

test('uma busca por modelo e cor destaca a foto certa sem mudar o cadastro', () => {
  const anterior=structuredClone(lista);
  assert.deepEqual(busca(lista,'Todos','r14 branca'),[{i:1,cor:1}]);
  assert.deepEqual(busca(lista,'Todos','bot x26 azul'),[{i:0,cor:1}]);
  assert.deepEqual(busca(lista,'Todos','eletrico prata'),[{i:2,cor:0}]);
  assert.deepEqual(busca(lista,'Infantis','azul'),[]);
  assert.deepEqual(busca(lista,'Todos','x26 violeta'),[]);
  assert.deepEqual(busca(lista,'Todos','vermelha branca'),[]);
  assert.deepEqual(lista,anterior);
});
