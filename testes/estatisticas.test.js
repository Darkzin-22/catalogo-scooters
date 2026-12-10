const test = require('node:test');
const assert = require('node:assert/strict');
const { criaEstat } = require('../js/estatisticas.js');

const CFG = { supabaseUrl: 'https://exemplo.supabase.co', supabaseKey: 'sb_publishable_teste' };
function armazem(inicial = {}) {
  const m = new Map(Object.entries(inicial));
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), m };
}
function montagem({ dono = false, falha = false, cfg = CFG } = {}) {
  let agora = Date.parse('2026-12-10T12:00:00Z');
  const envios = [];
  const fetch = (url, opcoes) => { envios.push({ url, opcoes, lote: JSON.parse(opcoes.body).lote }); return falha ? Promise.reject(new Error('sem rede')) : Promise.resolve({ ok: true }); };
  const storage = armazem(dono ? { cat_dono: '1' } : {});
  const est = criaEstat({ fetch, storage, cfg, agora: () => agora, ambiente: { referrer: 'https://l.instagram.com/', busca: '', celular: true } });
  return { est, envios, storage, avanca: ms => { agora += ms; } };
}
const eventos = envios => envios.flatMap(e => e.lote);

test('iniciar registra a visita com origem, aparelho e visual', () => {
  const { est, envios } = montagem();
  est.iniciar({ tema: 'aurora' });
  est.enviar();
  const [v] = eventos(envios);
  assert.equal(v.tipo, 'visita');
  assert.deepEqual(v.detalhe, { origem: 'instagram', dispositivo: 'celular', novo: true, tema: 'aurora' });
  assert.match(envios[0].url, /\/rest\/v1\/rpc\/registrar_eventos$/);
  assert.equal(envios[0].opcoes.headers.apikey, CFG.supabaseKey);
  assert.equal(envios[0].opcoes.keepalive, true);
});

test('a mesma foto vista duas vezes na mesma visita conta uma vez', () => {
  const { est, envios } = montagem();
  est.iniciar({ tema: 'showroom' });
  est.fotoVista('fotos/x26/prata-1.webp', { produto: 'x26-mochi', cor: 'Prata' });
  est.fotoVista('fotos/x26/prata-1.webp', { produto: 'x26-mochi', cor: 'Prata' });
  est.enviar();
  assert.equal(eventos(envios).filter(e => e.tipo === 'foto_vista').length, 1);
});

test('no aparelho do dono nada é registrado', () => {
  const { est, envios } = montagem({ dono: true });
  est.iniciar({ tema: 'showroom' });
  est.evento('modelo', 'r-14');
  est.fotoVista('a.webp', {});
  est.enviar();
  assert.equal(envios.length, 0);
});

test('sem projeto configurado nada é enviado', () => {
  const { est, envios } = montagem({ cfg: { supabaseUrl: '', supabaseKey: '' } });
  est.iniciar({ tema: 'showroom' });
  est.enviar();
  assert.equal(envios.length, 0);
});

test('120 eventos vão em 3 envios de no máximo 50', () => {
  const { est, envios } = montagem();
  for (let i = 0; i < 120; i++) est.evento('secao', 'inicio');
  est.enviar();
  assert.deepEqual(envios.map(e => e.lote.length), [50, 50, 20]);
});

test('falha da internet não quebra o site', async () => {
  const { est } = montagem({ falha: true });
  est.evento('modelo', 'r-14');
  assert.doesNotThrow(() => est.enviar());
  await new Promise(r => setTimeout(r, 10));
});

test('depois de 31 minutos parado começa uma visita nova', () => {
  const { est, envios, avanca } = montagem();
  est.iniciar({ tema: 'showroom' });
  est.evento('modelo', 'r-14');
  avanca(31 * 60 * 1000);
  est.evento('modelo', 'sy-jet');
  est.enviar();
  const ev = eventos(envios);
  const primeira = ev.find(e => e.alvo === 'r-14').visita;
  const segunda = ev.find(e => e.alvo === 'sy-jet').visita;
  assert.notEqual(primeira, segunda);
  assert.equal(ev.filter(e => e.tipo === 'visita').length, 2);
  assert.equal(new Set(ev.map(e => e.visitante)).size, 1);
});

test('umaVez evita repetir a mesma parte do site na visita', () => {
  const { est, envios } = montagem();
  est.evento('secao', 'giro', null, { umaVez: true });
  est.evento('secao', 'giro', null, { umaVez: true });
  est.enviar();
  assert.equal(eventos(envios).length, 1);
});

test('origem pelo utm_source ou pelo site de onde veio', () => {
  const { origem } = require('../js/estatisticas.js');
  assert.equal(origem('', '?utm_source=whatsapp'), 'whatsapp');
  assert.equal(origem('https://www.google.com.br/', ''), 'google');
  assert.equal(origem('https://m.facebook.com/', ''), 'facebook');
  assert.equal(origem('https://exemplo.com/', ''), 'outro');
  assert.equal(origem('', ''), 'direto');
  assert.equal(origem('https://scooters.grupolojaodoqueima.com.br/', '', 'scooters.grupolojaodoqueima.com.br'), 'direto');
});
