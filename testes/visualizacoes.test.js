const test = require('node:test');
const assert = require('node:assert/strict');
const V = require('../painel/visualizacoes.js');

const agora = new Date(2026, 11, 10, 15, 30); // 10/12/2026 15:30, hora local

test('início de cada período (meia-noite, hora local)', () => {
  assert.equal(V.desdeDoPeriodo('hoje', agora).getTime(), new Date(2026, 11, 10).getTime());
  assert.equal(V.desdeDoPeriodo('7', agora).getTime(), new Date(2026, 11, 4).getTime());
  assert.equal(V.desdeDoPeriodo('30', agora).getTime(), new Date(2026, 10, 11).getTime());
  assert.equal(V.desdeDoPeriodo('tudo', agora), null);
});

test('dias sem visita entram com zero, em ordem', () => {
  const r = V.diasCompletos([{ dia: '2026-12-08', visitas: 5, visitantes: 4 }, { dia: '2026-12-10', visitas: 2, visitantes: 2 }],
    new Date(2026, 11, 7), agora);
  assert.deepEqual(r.map(d => [d.dia, d.visitas]), [['2026-12-07', 0], ['2026-12-08', 5], ['2026-12-09', 0], ['2026-12-10', 2]]);
  assert.equal(r[1].visitantes, 4);
  assert.deepEqual(V.diasCompletos([], null, agora), []);
  assert.deepEqual(V.diasCompletos([{ dia: '2026-12-09', visitas: 1, visitantes: 1 }], null, agora).map(d => d.dia), ['2026-12-09', '2026-12-10']);
});

test('escala do gráfico com números redondos', () => {
  assert.deepEqual(V.escala(57), { max: 60, passos: [0, 20, 40, 60] });
  assert.deepEqual(V.escala(4), { max: 4, passos: [0, 1, 2, 3, 4] });
  assert.deepEqual(V.escala(0), { max: 1, passos: [0, 1] });
  assert.deepEqual(V.escala(1340), { max: 1500, passos: [0, 500, 1000, 1500] });
});

test('só mostra fotos do próprio site', () => {
  const sb = 'https://abc.supabase.co';
  assert.equal(V.fotoSegura('fotos/x26/prata-1.webp', sb), '../fotos/x26/prata-1.webp');
  assert.equal(V.fotoSegura('https://abc.supabase.co/storage/v1/object/public/fotos/produtos/a/b/1.webp', sb), 'https://abc.supabase.co/storage/v1/object/public/fotos/produtos/a/b/1.webp');
  assert.equal(V.fotoSegura('https://espiao.com/x.png', sb), null);
  assert.equal(V.fotoSegura('fotos/../../x.webp', sb), null);
  assert.equal(V.fotoSegura('javascript:alert(1)', sb), null);
  assert.equal(V.fotoSegura(null, sb), null);
});

test('porcentagem e tempo em palavras', () => {
  assert.equal(V.pct(29, 100), 29);
  assert.equal(V.pct(2, 3), 67);
  assert.equal(V.pct(5, 0), 0);
  assert.equal(V.pct(120, 100), 100);
  assert.equal(V.tempo(96), '1 min 36 s');
  assert.equal(V.tempo(45), '45 s');
  assert.equal(V.tempo(120), '2 min');
  assert.equal(V.tempo(0), '0 s');
});

test('origens desconhecidas viram "Outro site"', () => {
  const r = V.juntaOrigens([{ origem: 'whatsapp', n: 10 }, { origem: '<script>', n: 2 }, { origem: 'outro', n: 1 }, { origem: 'google', n: 3 }]);
  assert.deepEqual(r, [{ chave: 'whatsapp', nome: 'WhatsApp', n: 10 }, { chave: 'outro', nome: 'Outro site', n: 3 }, { chave: 'google', nome: 'Google', n: 3 }]);
});
