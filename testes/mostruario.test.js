const test = require('node:test');
const assert = require('node:assert/strict');
const {modeloDeVenda} = require('../js/regras.js');
const {emOferta, calcular, centavos, resumo} = require('../js/mostruario.js');

const produto = {id:'teste', preco:899999, preco_prazo:1249999, parcelas_carne:18};
const modelo = modeloDeVenda(produto);

test('a oferta depende de seleção explícita e não inclui produtos invisíveis, repetidos ou esgotados', () => {
  const modelos = [modelo, {...modelo,id:'r-14'}, {...modelo,id:'sy-jet'},
    {...modelo,id:'outro'}, {...modelo,id:'oculto',visivel:false}, {...modelo,id:'sem-preco',preco:0}];
  assert.deepEqual(emOferta(modelos), []);
  assert.deepEqual(emOferta(modelos,{ids:'teste'}), []);
  const ids = ['outro','oculto','r-14','sy-jet','inexistente','teste','outro','sem-preco'];
  assert.deepEqual(emOferta(modelos,{ids}), [3,0]);
  for (const forma of ['vista','carne','credito']) {
    assert.equal(calcular(modelos[1],forma,18,0), null);
    assert.equal(calcular(modelos[2],forma,18,0), null);
  }
});

test('entrada aceita reais com centavos e recusa valores inválidos', () => {
  for (const texto of ['0','0,00','0.00']) assert.equal(centavos(texto), 0);
  for (const texto of ['R$ 1.200,07','1200.07','1200,07']) assert.equal(centavos(texto), 120007);
  for (const texto of ['','-10','1,992','1e4','abc']) assert.equal(centavos(texto), null);
  for (const [n,valor] of [[0,0],[19,0],[1.5,0],[18,-1],[18,1249982],[18,1.5],[18,null]]) {
    assert.equal(calcular(modelo,'carne',n,valor), null);
  }
  assert.equal(calcular(modelo,'carne',18,1249981).valor, 1);
});

test('carnê desconta a entrada do total a prazo e informa a diferença sem alterar parcelas', () => {
  const conta = calcular(modelo,'carne',18,90000);
  assert.deepEqual(conta, {parcelas:18,valor:64444,total:1249999,saldo:1159999,entrada:90000,diferenca:7});
  assert.match(resumo(modelo,'carne',conta).join(' '), /Faltam R\$\s0,07/);
  const exata = calcular(modelo,'carne',18,90007);
  assert.equal(exata.diferenca,0);
  assert.doesNotMatch(resumo(modelo,'carne',exata).join(' '), /Faltam/);
});

test('só o cartão em 21x recebe a taxa, com arredondamento ao fim e sem descontar entrada', () => {
  assert.deepEqual(calcular(modelo,'credito',8,750000),{parcelas:21,valor:52201,total:1096221});
  assert.deepEqual(calcular(modelo,'vista',8,750000),{total:899999});
});

test('o resumo do cartão na tela e no WhatsApp mostra apenas parcelas, total e preço à vista', () => {
  const linhas = resumo(modelo,'credito',calcular(modelo,'credito'));
  assert.deepEqual(linhas.map(l=>l.replace(/\s/g,' ')), [
    '21x de R$ 522,01', 'Total no cartão de R$ 10.962,21', 'À vista, R$ 8.999,99.'
  ]);
});

test('a simulação sem entrada reproduz todas as condições da cópia sem alterar o cadastro', () => {
  const { produtos, config } = require('../catalogo.json');
  for (const p of produtos) {
    const m = modeloDeVenda(p,config);
    const antes = structuredClone(m);
    if (!m.preco) continue;
    assert.equal(calcular(m,'credito').valor,m.cartao.valor);
    assert.equal(calcular(m,'carne',m.crediario.parcelas,0).valor,m.crediario.valor);
    for (let n=1; n<=m.crediario.parcelas; n++) {
      const c = calcular(m,'carne',n,12345);
      assert.equal(c.valor*n+c.diferenca+c.entrada,m.preco_prazo);
      assert.ok(c.diferenca>=0 && c.diferenca<n);
    }
    assert.deepEqual(m,antes);
  }
});
