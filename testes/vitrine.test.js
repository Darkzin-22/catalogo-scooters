const test = require('node:test');
const assert = require('node:assert/strict');
const { ordenar, capa, lente, colocar } = require('../js/vitrine.js');
const { sequencia } = require('../js/giro.js');

test('as ofertas lideram na ordem da campanha e os esgotados ficam no fim', () => {
  const lista = ['r-14','bot','doska','mochi','patinete'].map(id => ({
    id, categoria: id === 'patinete' ? 'patinetes' : 'scooters', preco: 100
  }));
  const ordem = ids => ordenar(lista, {ids}).map(m => m.id);
  assert.deepEqual(ordem(['patinete','r-14','doska']), ['patinete','doska','bot','mochi','r-14']);
  assert.deepEqual(ordem(['mochi']), ['mochi','bot','doska','patinete','r-14']);
  assert.deepEqual(ordem([]), ['bot','doska','mochi','patinete','r-14']);
});

test('a vitrine preserva os dados e coloca as duas categorias menores no fim', () => {
  const lista = [
    { id: 'moto', categoria: 'infantil', preco: 249999 },
    { id: 'bot', categoria: 'scooters', preco_prazo: 1249999 },
    { id: 'patinete', categoria: 'patinetes', parcelas_carne: 10 },
    { id: 'doska', categoria: 'scooters', cores: [] }
  ];
  const antes = structuredClone(lista);
  const exibidos = ordenar(lista);
  assert.deepEqual(exibidos.map(m => m.id), ['bot', 'doska', 'moto', 'patinete']);
  assert.deepEqual(lista, antes);
  for (const modelo of lista) assert.ok(exibidos.includes(modelo));
  assert.deepEqual(ordenar([]), []);
});

test('escolhe a diagonal esquerda pela foto ou pelo ângulo e respeita a cor pedida', () => {
  const cores = ['1797527173765','1797367461511','1797616658762','1797610760274','1797613656488'].map(id =>
    ({ fotos: [{ src: 'perfil.webp' }, { src: 'fotos/enviadas/modelo-' + id + '.webp' }] }));
  cores.push({ fotos: [{ src: 'frente.webp' }, { src: 'azul-1.webp', graus: 315 }] });
  const antes = structuredClone(cores);
  cores.forEach((cor, k) => assert.equal(capa({ cores }, k), cor.fotos[1]));
  assert.deepEqual(cores, antes);
  const unica = { src: 'nova.webp' };
  assert.equal(capa({ cores: [{ fotos: [unica] }] }, 0), unica);
  assert.equal(capa({ cores: [] }, 0), undefined);
});

test('a luz segue a mesma lente no cadastro e na cópia e não aparece em fotos desconhecidas', () => {
  for (const id of ['1797616658762','1797527173765','1797367461511']) {
    const dados = lente('fotos/enviadas/bot-x26-cor-' + id + '.webp');
    assert.ok(dados && dados.every(Number.isFinite));
    assert.deepEqual(lente('https://loja.test/cor/' + id + '.webp?v=1#foto'), dados);
  }
  assert.equal(lente('fotos/sem-farol.webp'), null);
  assert.equal(lente('fotos/1cd395fe-8e64-44df-908b-fc.webp'), null);
});

test('ao trocar de cor, espelha somente a capa voltada à direita e descarta a luz anterior', () => {
  const camada = {
    classList: { toggle(nome, ativo) { assert.equal(nome, 'espelhar'); this.ativo = ativo; } },
    replaceChildren(img) { if (this.img) this.img.parentNode = null; this.img = img; img.parentNode = this; }
  };
  const foto = src => ({ src, addEventListener(_, fn) { this.carregou = fn; } });
  const r14 = foto('fotos/5cd67e0d-7821-4b92-94a5-66.webp');
  colocar(camada, r14, true);
  assert.equal(camada.classList.ativo, true);
  colocar(camada, foto('prata-1.webp'), true);
  assert.equal(camada.classList.ativo, false);
  r14.naturalWidth = 600;
  r14.carregou();
  assert.equal(camada.img.src, 'prata-1.webp');
  colocar(camada, r14);
  assert.equal(camada.classList.ativo, false);
});

test('a BOT gira na mesma direção em todas as cores sem perder as fotos de detalhe', () => {
  const ids = ['1797616592142','1797616614907','1797616637283','1797616658762','1797616681015'];
  const fotos = ids.map(id => ({ src: 'bot-preto-' + id + '.webp' }));
  const detalhe = { src: 'detalhe.webp' };
  const fila = sequencia([{ id: 'bot-x26', cores: [{ nome: 'PRETO', fotos: [detalhe, ...fotos] }] }]);
  assert.deepEqual(fila.map(item => item.foto), [...fotos.reverse(), detalhe]);
});
