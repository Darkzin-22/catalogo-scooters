const test = require('node:test');
const assert = require('node:assert/strict');
const { sequencia } = require('../js/giro.js');

const cor = (nome, ...arquivos) => ({ nome, fotos: arquivos.map(src => ({ src })) });

test('abre pela BOT azul e percorre as cores de cada modelo antes de passar ao próximo', () => {
  const modelos = [
    { id: 'moto', categoria: 'infantil', cor_capa: 1, cores: [cor('Preta', 'a'), cor('Prata', 'b')] },
    { id: 'oculto', visivel: false, cores: [cor('Amarela', 'fora')] },
    { id: 'bot-x26', cor_capa: 0, cores: [cor('Carbono', 'c'), cor('EUA', 'd', 'e')] },
    { id: 'vazio', cores: [cor('Branca')] },
    { id: 'patinete', categoria: 'patinetes', cores: [cor('Preto', 'f')] }
  ];
  const antes = structuredClone(modelos);
  const fila = sequencia(modelos);
  assert.deepEqual(fila.map(q => q.foto.src), ['d', 'e', 'c', 'b', 'a', 'f']);
  assert.deepEqual(modelos, antes);
  modelos[2].cores[1].nome = 'Azul';
  assert.equal(sequencia(modelos)[0].cor.nome, 'Azul');
  assert.deepEqual(sequencia([]), []);
});

test('organiza os ângulos sem descartar detalhes, fotos sem grau ou fotos de uma só vista', () => {
  const fotos = [{ src: 'guidão' }, { src: 'frente', graus: 0 }, { src: 'lado', graus: 270 }, { src: 'traseira', graus: 180 }];
  const fila = sequencia([{ id: 'mochi', cores: [{ fotos }] }, { id: 'mini', cores: [cor('Azul', 'única')] }]);
  assert.deepEqual(fila.map(q => q.foto.src), ['lado', 'frente', 'traseira', 'guidão', 'única']);
});

test('o giro inclui todas as fotos públicas da cópia e mantém cada modelo em um só grupo', () => {
  const produtos = require('../catalogo.json').produtos.filter(p => p.visivel !== false);
  const fila = sequencia(produtos);
  const fontes = produtos.flatMap(p => p.cores.flatMap(c => c.fotos.map(f => f.src).filter(Boolean)));
  assert.deepEqual(fila.map(q => q.foto.src).sort(), fontes.sort());
  const grupos = fila.filter((q, i) => q.modelo !== fila[i - 1]?.modelo);
  assert.equal(grupos.length, new Set(fila.map(q => q.modelo.id)).size);
});
