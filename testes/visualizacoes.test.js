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

test('o ranking ordena por fotos vistas, usa a cor de capa e retém modelos antigos sem edição', () => {
  const produtos = [
    { id: 'a', nome: 'Modelo A', cor_capa: 1, cores: [
      { fotos: [{ src: 'fotos/a/preto.webp' }] }, { fotos: [{ src: 'fotos/a/prata.webp' }] }
    ] },
    { id: 'b', nome: 'Modelo B', cores: [{ fotos: [{ src: 'https://fora.com/foto.png' }] }] }
  ];
  const dados = [{ id: 'b', vistas: 9 }, { id: 'a', vistas: '12', cliques: 2 }, { id: 'antigo', vistas: 3 }];
  const r = V.modelosPorVistas(dados, produtos);
  assert.deepEqual(r.map(m => m.nome), ['Modelo A', 'Modelo B', 'antigo']);
  assert.deepEqual(r.map(m => m.foto), ['../fotos/a/prata.webp', null, null]);
  assert.deepEqual(r.map(m => m.cadastrado), [true, true, false]);
  assert.equal(r[0].vistas, 12);
  assert.equal(r[0].cliques, 2);
  assert.equal(dados[0].id, 'b');
});

test('a curva passa pelos dias medidos e mantém os controles dentro de cada intervalo', () => {
  assert.equal(V.curva([{ x: 1, y: 2 }]), 'M1 2');
  const pontos = [100, 5, 0, 35, 35, 60, 0].map((y, x) => ({ x: x * 3, y }));
  const [inicio, ...trechos] = V.curva(pontos).split('C');
  assert.equal(inicio, 'M0 100');
  assert.equal(trechos.length, pontos.length - 1);
  trechos.forEach((trecho, i) => {
    const [x1, y1, x2, y2, x, y] = trecho.split(' ').map(Number);
    const a = pontos[i], b = pontos[i + 1];
    assert.deepEqual({ x, y }, b);
    assert.ok(a.x < x1 && x1 < x2 && x2 < b.x);
    for (const valor of [y1, y2]) assert.ok(valor >= Math.min(a.y, b.y) && valor <= Math.max(a.y, b.y));
  });
});

test('CSV inclui o período, marca demonstração e neutraliza fórmulas e quebras de linha', () => {
  const relatorio = {
    totais: { visitantes: 3, visitas: 8, tempo_medio_s: 96, simulacoes: 2 },
    dias: [{ dia: '2026-12-01', visitas: 5 }, { dia: '2026-12-02', visitas: 3 }],
    modelos: [{ nome: '  \t=1+1;"X"\r\nabc', vistas: 7, cliques: 1, simulacoes: 0 }],
    aparelhos: [{ tipo: 'celular', n: 6 }], origens: [{ nome: 'WhatsApp', n: 5 }],
    secoes: new Map([['rodape', 2]]), fotos: [{ nome: '@teste', indicador: 'Toques', n: 2 }], demo: true
  };
  const csv = V.relatorioCsv(relatorio);
  assert.ok(csv.startsWith('\uFEFF"Início";"Fim"'));
  assert.ok(csv.includes('"2026-12-01";"2026-12-02";"Resumo";"Demonstração";"Tempo médio (s)";"96"'));
  assert.ok(csv.includes('"Modelo";"\'=1+1;""X""  abc";"Fotos vistas";"7"'));
  assert.ok(csv.includes('"Foto";"\'@teste";"Toques";"2"'));
  assert.ok(csv.includes('"Seção";"Fim da página";"Visitas";"2"'));
  assert.ok(csv.includes('"Dispositivo";"Celular";"Visitas";"6"'));
  assert.ok(csv.includes('"Origem";"WhatsApp";"Visitas";"5"'));
  assert.ok(!V.relatorioCsv({ ...relatorio, demo: false }).includes('Demonstração'));
});
