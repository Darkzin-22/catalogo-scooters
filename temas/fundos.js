/* Fundos em canvas do catálogo e das ofertas. As cenas de rua se estendem para os lados
   em telas largas. As partes estáticas dos desenhos são reaproveitadas entre os quadros. */
(function (raiz) {
  'use strict';
  const Temas = raiz.Temas;
  if (!Temas || !Temas.registra) return;

  const W = 480, H = 600, TAU = Math.PI * 2;
  const WHITE = '#fff7f8';
  const R = '255,31,61', B = '255,250,251', A = '255,190,144';
  const red = a => `rgba(${R},${a})`;
  const white = a => `rgba(${B},${a})`;
  const amber = a => `rgba(${A},${a})`;
  const wave = p => (1 + Math.sin(TAU * p)) / 2;
  const fade = p => Math.sin(Math.PI * p) ** 2;

  function aleatorio(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  function amostras(n, seed, cria) {
    const r = aleatorio(seed);
    return Array.from({ length: n }, (_, i) => cria(r, i));
  }

  /* ---------- desenho ---------- */
  function grad(ctx, x1, y1, x2, y2, stops) {
    const g = ctx.createLinearGradient(x1, y1, x2, y2);
    stops.forEach(([p, c]) => g.addColorStop(p, c));
    return g;
  }
  /* linha comprida é traçada em pedaços curtos: na placa de vídeo, um traço longo de uma vez chega a ser 7 vezes
     mais lento. Linha tracejada (o pulso do Neon) vai inteira, para o tracejado não recomeçar em cada pedaço. */
  const PEDACO = 12;
  function pass(ctx, pts, stroke, width = 1) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    const passo = pts.length > PEDACO + 1 && !ctx.getLineDash().length ? PEDACO : pts.length;
    for (let a = 0; a < pts.length - 1; a += passo) {
      const b = Math.min(a + passo, pts.length - 1);
      ctx.beginPath();
      ctx.moveTo(pts[a][0], pts[a][1]);
      for (let i = a + 1; i <= b; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.stroke();
    }
  }
  function poly(ctx, pts, fill) {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }
  function dot(ctx, x, y, r, fill) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  /* brilho redondo: degradê desenhado uma vez por cor e reaproveitado, esticado para o tamanho pedido */
  const sprites = new Map();
  function sprite(rgb, mid) {
    const chave = rgb + '|' + mid;
    let c = sprites.get(chave);
    if (c) return c;
    c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    const f = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    f.addColorStop(0, `rgba(${rgb},1)`);
    f.addColorStop(0.52, `rgba(${rgb},${mid})`);
    f.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = f;
    g.fillRect(0, 0, 256, 256);
    sprites.set(chave, c);
    return c;
  }
  function glow(ctx, x, y, rx, ry, rgb, alpha, mid = 0.2) {
    if (!(alpha > 0.004) || rx <= 0 || ry <= 0) return;
    const antes = ctx.globalAlpha;
    ctx.globalAlpha = antes * Math.min(1, alpha);
    ctx.drawImage(sprite(rgb, mid), x - rx, y - ry, rx * 2, ry * 2);
    ctx.globalAlpha = antes;
  }

  /* ---------- palco: como o quadro de 480×600 vira a tela ---------- */
  function palco(w, h, f) {
    const sy = h / H;
    const lado = Math.min(Math.max(w / W, sy * 0.72), sy * 1.18);
    const cena = Math.min(Math.max(w / W, sy * 0.75), sy);
    const metade = w / 2 / cena;
    return { w, h, f, sy, lado, cena, x0: W / 2 - metade, x1: W / 2 + metade, dpr: 1 };
  }
  function poe(ctx, P, sx, sy, tx, ty) {
    const d = P.dpr;
    ctx.setTransform(d * sx, 0, 0, d * sy, d * tx, d * ty);
  }
  const estica = (ctx, P) => poe(ctx, P, P.w / W, P.sy, 0, 0);
  const esq = (ctx, P) => poe(ctx, P, P.lado, P.sy, 0, 0);
  const dir = (ctx, P) => poe(ctx, P, P.lado, P.sy, P.w - W * P.lado, 0);
  const cena = (ctx, P) => poe(ctx, P, P.cena, P.sy, P.w / 2 - (W / 2) * P.cena, 0);
  const tela = (ctx, P) => poe(ctx, P, 1, 1, 0, 0);
  const unidade = P => Math.min(P.lado, P.sy);

  function base(ctx, P, top, bottom = '#080708') {
    estica(ctx, P);
    ctx.fillStyle = grad(ctx, 0, 0, 0, H, [[0, top], [1, bottom]]);
    ctx.fillRect(0, 0, W, H);
  }

  /* partes que não se mexem: desenhadas uma vez por tamanho de tela */
  function camada(P, nome, desenha) {
    const cw = Math.round(P.w * P.dpr), ch = Math.round(P.h * P.dpr);
    let c = P['_' + nome];
    if (!c || c.width !== cw || c.height !== ch) {
      c = document.createElement('canvas');
      c.width = cw;
      c.height = ch;
      desenha(c.getContext('2d'), P);
      P['_' + nome] = c;
    }
    return c;
  }
  function poeCamada(ctx, c) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(c, 0, 0);
  }

  /* cada fundo repete em ciclo: t vai de 0 a 1 a cada "duracao" ms. Com "menos movimento", fica parado na fase escolhida. */
  function fundo(desenha, duracao, fase) {
    return {
      cria(w, h, f) { return palco(w, h, f); },
      passo(ctx, P, w, h, dt, ms) {
        const m = ctx.getTransform();
        P.dpr = m.a || 1;
        const t = (fase + ms / duracao) % 1;
        ctx.save();
        ctx.lineJoin = 'round';
        desenha(ctx, P, t);
        ctx.restore();
        ctx.setTransform(m);
      }
    };
  }

  /* =============================== 01 · Faixas de pista =============================== */
  const pistaRiscos = amostras(27, 92, (r, i) => ({ place: r(), offset: r(), length: 22 + r() * 195, strong: i % 5 === 0 }));
  function pistaLado(ctx, t, lado) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    pistaRiscos.forEach(({ place, offset, length, strong }, i) => {
      if (i % 2 !== lado) return;
      const q = (t + offset) % 1;
      const y = q * 560 + 20;
      const x = lado ? 468 - place * 54 : 10 + place * 58;
      const size = length * 0.48;
      const x2 = x + size * 0.48, y2 = y - size;
      const cor = strong ? white : red;
      const forca = fade(q) * (strong ? 0.75 : 0.55);
      if (forca < 0.01) return;
      pass(ctx, [[x2, y2], [x, y]], grad(ctx, x2, y2, x, y, [[0, cor(0)], [0.7, cor(forca * 0.6)], [1, cor(forca)]]), strong ? 1.9 : 1.15);
    });
    ctx.lineCap = 'butt';
    ctx.globalCompositeOperation = 'source-over';
  }
  function pista(ctx, P, t) {
    base(ctx, P, '#151115');
    const slide = 13 * Math.sin(t * TAU);
    esq(ctx, P);
    poly(ctx, [[0, 0], [171, 0], [0, 378]], grad(ctx, 0, 0, 214, 620, [[0, '#e51b38'], [0.68, '#6b0c1e'], [1, '#16080d']]));
    poly(ctx, [[0, 0], [72, 0], [0, 162]], '#410a16');
    glow(ctx, 60, 120, 120, 160, R, 0.16);
    pass(ctx, [[184 + slide, 0], [0, 405 + slide]], white(0.88), 3);
    pistaLado(ctx, t, 0);
    dir(ctx, P);
    poly(ctx, [[480, 212], [480, 600], [288, 600]], '#aa142d');
    poly(ctx, [[480, 289], [480, 600], [337, 600]], '#350b15');
    pass(ctx, [[480, 187 + slide], [277 + slide, 600]], '#fc3c55', 3);
    pass(ctx, [[480, 208 + slide], [292 + slide, 600]], white(0.42));
    pistaLado(ctx, t, 1);
    estica(ctx, P);
    glow(ctx, 248, 461, 164, 79, R, 0.12);
  }

  /* =============================== 04 · Rua de comércio =============================== */
  const comercioBlocos = [
    { x: -26, width: 177, roof: 102, bottom: 422, floors: 2, front: '#2f1820', shift: 0.03 },
    { x: 149, width: 172, roof: 146, bottom: 414, floors: 1, front: '#26191f', shift: 0.34 },
    { x: 319, width: 164, roof: 123, bottom: 405, floors: 2, front: '#301921', shift: 0.63 }
  ];
  const comercioCarros = [
    { y: 476, direction: 1, speed: 1, offset: 0.04, width: 73 },
    { y: 453, direction: -1, speed: 1, offset: 0.39, width: 58 },
    { y: 521, direction: -1, speed: 1, offset: 0.83, width: 102 }
  ];
  const comercioPocas = amostras(23, 398, r => ({ x: r() * W, y: 437 + r() * 157, length: 6 + r() * 48, offset: r() }));
  const COMERCIO_DESCE = -16; /* a cada 480 de largura a rua desce 16 (perspectiva) */

  function loja(ctx, block, index, t) {
    const { x, width, roof, bottom, floors, front, shift } = block;
    const end = x + width;
    const light = wave(t + shift);
    const signY = bottom - 122;
    ctx.fillStyle = grad(ctx, x, roof, end, bottom, [[0, front], [0.54, '#22161c'], [1, '#120d11']]);
    ctx.fillRect(x, roof, width, bottom - roof);
    ctx.fillStyle = '#0e0a0e';
    ctx.fillRect(x, roof - 6, width, 8);
    pass(ctx, [[x, roof + 3], [end, roof + 3]], red(index === 1 ? 0.2 : 0.39), 1.4);
    for (let course = roof + 14; course < signY; course += 16) pass(ctx, [[x + 2, course], [end - 3, course]], white(0.065), 0.8);
    for (let floor = 0; floor < floors; floor++) {
      const wy = roof + 30 + floor * 60;
      for (let col = 0; col < 4; col++) {
        const wx = x + 14 + (col * (width - 13)) / 4;
        const pane = wave(t + index * 0.21 + col * 0.09 + floor * 0.17);
        ctx.fillStyle = '#110d12';
        ctx.fillRect(wx, wy, 23, 36);
        ctx.fillStyle = index !== 1 && (col + floor) % 3 === 0 ? amber(0.14 + pane * 0.14) : white(0.045 + pane * 0.035);
        ctx.fillRect(wx + 3, wy + 3, 17, 29);
        pass(ctx, [[wx + 11, wy], [wx + 11, wy + 35]], '#120e12', 1.65);
        pass(ctx, [[wx, wy + 18], [wx + 23, wy + 18]], '#120e12', 1.65);
        pass(ctx, [[wx - 1, wy + 36], [wx + 25, wy + 36]], white(0.2), 1.3);
      }
    }
    const doorX = x + width * (index === 2 ? 0.17 : 0.68);
    ctx.fillStyle = grad(ctx, x, signY, end, bottom, [[0, '#4c1727'], [0.44, '#1b151a'], [1, '#130f16']]);
    ctx.fillRect(x + 9, signY + 31, width - 17, bottom - signY - 33);
    ctx.fillStyle = '#100d12';
    ctx.fillRect(doorX - 2, signY + 33, 27, bottom - signY - 33);
    ctx.fillStyle = grad(ctx, doorX, signY + 34, doorX + 20, bottom, [[0, '#39232b'], [1, '#18141b']]);
    ctx.fillRect(doorX, signY + 37, 22, bottom - signY - 41);
    pass(ctx, [[doorX + 3, bottom - 36], [doorX + 3, bottom - 30]], amber(0.49), 1.4);
    for (let col = 0; col < 5; col++) {
      const paneX = x + 9 + (col * (width - 16)) / 5;
      if (paneX > doorX - 5 && paneX < doorX + 27) continue;
      pass(ctx, [[paneX, signY + 28], [paneX, bottom]], '#63243a', 1.5);
      pass(ctx, [[paneX + 1, signY + 56], [paneX + 25, signY + 36]], white(0.075), 2);
    }
    pass(ctx, [[x + 8, bottom - 22], [end - 8, bottom - 22]], '#512239', 2);
    ctx.fillStyle = '#1a1017';
    ctx.fillRect(x + 7, signY + 1, width - 13, 15);
    const accent = index === 1 ? red(0.36 + light * 0.12) : red(0.54 + light * 0.29);
    const signLength = index === 1 ? 28 : 59;
    glow(ctx, x + width * 0.48, signY + 10, signLength, 20, R, 0.23 + light * 0.22);
    pass(ctx, [[x + width / 2 - signLength / 2, signY + 8], [x + width / 2 + signLength / 2, signY + 8]], accent, 2.5);
    pass(ctx, [[x + width / 2 - 11, signY + 11], [x + width / 2 + 11, signY + 11]], white(0.23 + light * 0.23), 0.85);
    const awningEnd = end - 4;
    poly(ctx, [[x + 7, signY + 15], [awningEnd - 4, signY + 15], [awningEnd, signY + 32], [x + 3, signY + 32]], grad(ctx, x, signY + 12, x, signY + 32, [[0, '#521326'], [1, index === 1 ? '#9e2740' : '#ec3454']]));
    for (let col = 0; col < 7; col++) {
      const part = x + 9 + ((width - 15) * col) / 7;
      poly(ctx, [[part, signY + 15], [part + 6, signY + 15], [part + 9, signY + 32], [part - 2, signY + 32]], red(0.34));
    }
    pass(ctx, [[x + 3, signY + 33], [awningEnd, signY + 33]], amber(index === 1 ? 0.38 : 0.65), 1.4);
    glow(ctx, x + width / 2, bottom + 4, width * 0.5, 31, R, 0.24 + light * 0.24);
  }
  function carro(ctx, car, index, x) {
    const y = car.y - x * 0.039;
    const size = car.width, side = car.direction;
    const brake = x - side * (size * 0.39);
    const head = x + side * (size * 0.43);
    const contrast = index === 2 ? 0.73 : 0.92;
    glow(ctx, brake - side * 22, y + 11, size * 1.35, index === 2 ? 20 : 14, R, contrast * 0.7);
    glow(ctx, head + 25 * side, y + 8, size * 0.8, 9, A, 0.27);
    const trail = grad(ctx, brake - side * size * 1.7, y, brake, y, [[0, red(0)], [0.58, red(contrast * 0.2)], [1, red(contrast)]]);
    pass(ctx, [[brake - side * size * 1.7, y + 4], [brake, y]], trail, 2.7);
    poly(ctx, [
      [x - size * 0.46, y + 5], [x - size * 0.47, y - 2], [x - size * 0.31, y - 10],
      [x - size * 0.14, y - 18], [x + size * 0.23, y - 18], [x + size * 0.34, y - 10],
      [x + size * 0.48, y - 5], [x + size * 0.47, y + 4]
    ], '#160d15bf');
    pass(ctx, [[x - size * 0.27, y - 9], [x - size * 0.12, y - 15], [x + size * 0.22, y - 15]], white(0.22), 1);
    dot(ctx, brake, y, index === 2 ? 2.25 : 1.8, '#ff4364');
    dot(ctx, head, y - 1, index === 2 ? 1.8 : 1.5, '#ffd1ae');
    pass(ctx, [[brake - side * 42, y + 12], [brake + side * 9, y + 10]], trail, 1.4);
  }
  /* posições repetidas a cada "periodo" para cobrir de a até b */
  function repete(inicio, periodo, a, b, fn) {
    for (let x = inicio + Math.floor((a - inicio) / periodo) * periodo; x <= b; x += periodo) fn(x);
  }
  function porTrecho(ctx, P, desce, fn) {
    const k0 = Math.floor((P.x0 - 40) / W) - 1, k1 = Math.ceil((P.x1 + 40) / W);
    for (let k = k0; k <= k1; k++) {
      ctx.save();
      ctx.translate(k * W, k * desce);
      fn(k);
      ctx.restore();
    }
  }
  function comercio(ctx, P, t) {
    base(ctx, P, '#211019', '#100a11');
    cena(ctx, P);
    const a = P.x0 - 40, b = P.x1 + 40;
    const reta = (y0, y480) => x => y0 + ((y480 - y0) * x) / W;
    porTrecho(ctx, P, COMERCIO_DESCE, () => {
      glow(ctx, 266, 165, 267, 186, R, 0.22);
      poly(ctx, [[0, 102], [0, 64], [40, 64], [40, 83], [101, 83], [101, 121]], '#190e17');
      poly(ctx, [[167, 161], [167, 96], [203, 96], [203, 120], [252, 120], [252, 80], [286, 80], [286, 166]], '#150d15');
      poly(ctx, [[333, 160], [333, 97], [372, 97], [372, 69], [428, 69], [428, 86], [480, 86], [480, 158]], '#1b0f18');
    });
    const rua = reta(398, 383), calcadaTopo = reta(401, 385), calcadaPe = reta(452, 432);
    poly(ctx, [[a, rua(a)], [b, rua(b)], [b, H], [a, H]], grad(ctx, 0, 391, 0, 600, [[0, '#110d14'], [0.35, '#21131d'], [1, '#100d13']]));
    poly(ctx, [[a, calcadaTopo(a)], [b, calcadaTopo(b)], [b, calcadaPe(b)], [a, calcadaPe(a)]], grad(ctx, 0, 395, 0, 453, [[0, '#30232a'], [1, '#251920']]));
    porTrecho(ctx, P, COMERCIO_DESCE, k => comercioBlocos.forEach((bl, i) => loja(ctx, bl, i, t + k * 0.13)));
    const meioFio = reta(449, 430), meioFio2 = reta(453, 435);
    pass(ctx, [[a, meioFio(a)], [b, meioFio(b)]], '#7f4350', 2.1);
    pass(ctx, [[a, meioFio2(a)], [b, meioFio2(b)]], white(0.21), 1);
    repete(-72, 115, a - 60, b, x => {
      const y = 518 - x * 0.039;
      pass(ctx, [[x, y], [x + 48, y - 2]], white(0.27), 2.9);
    });
    porTrecho(ctx, P, COMERCIO_DESCE, k => {
      const tk = t + k * 0.21;
      pass(ctx, [[61, 436], [61, 208], [65, 201], [78, 199], [91, 201]], '#110d12', 5);
      pass(ctx, [[62, 433], [62, 208], [67, 202], [80, 201]], white(0.21), 1.25);
      pass(ctx, [[81, 203], [93, 203]], amber(0.92), 2.35);
      glow(ctx, 86, 217, 39, 34, A, 0.28 + 0.11 * wave(tk));
      pass(ctx, [[425, 426], [425, 382]], '#150e13', 4.8);
      ctx.fillStyle = '#26131d';
      ctx.fillRect(415, 355, 21, 30);
      pass(ctx, [[419, 361], [432, 361], [432, 379], [419, 379], [419, 361]], red(0.56), 1);
      pass(ctx, [[422, 371], [429, 371]], amber(0.46 + wave(tk + 0.76) * 0.42), 1.3);
      comercioPocas.forEach(({ x, y, length, offset }, i) => {
        const ripple = wave(t * 2 + offset);
        const light = i % 5 === 0 ? amber : red;
        pass(ctx, [[x - length / 2, y], [x + length / 2, y - length * 0.03]], light(0.06 + ripple * 0.2), 0.8 + ripple * 0.6);
      });
    });
    comercioCarros.forEach((car, index) => {
      const pos = (t * car.speed + car.offset) % 1;
      const x = car.direction > 0 ? -240 + pos * 960 : 720 - pos * 960;
      repete(x, 960, a - 260, b + 260, xx => carro(ctx, car, index, xx));
    });
    glow(ctx, 239, 364, 139, 128, '8,6,10', 0.31, 0.45);
  }

  /* =============================== 06 · Fibra de carbono =============================== */
  function carbono(ctx, P, t) {
    poeCamada(ctx, camada(P, 'trama', g => {
      base(g, P, '#17171a');
      tela(g, P);
      const s = unidade(P);
      g.translate(P.w / 2, P.h / 2);
      g.rotate(-0.42);
      g.scale(s, s);
      const raio = Math.hypot(P.w, P.h) / 2 / s;
      const rows = Math.ceil(raio / 12) + 1, cols = Math.ceil(raio / 26) + 1;
      for (let row = -rows; row <= rows; row++) {
        for (let col = -cols; col <= cols; col++) {
          const x = col * 26 + (row % 2) * 13, y = row * 12;
          g.fillStyle = (row + col) % 2 === 0 ? '#302d32' : '#1a191c';
          g.fillRect(x, y, 24, 10);
          g.fillStyle = white(0.12);
          g.fillRect(x, y + 1, 24, 1);
          g.fillStyle = '#110f13';
          g.fillRect(x, y + 7, 24, 2);
        }
      }
    }));
    estica(ctx, P);
    /* reflexo branco bem leve atravessando a trama */
    const brilhoX = -160 + ((t * 0.5) % 1) * 800;
    ctx.globalCompositeOperation = 'lighter';
    poly(ctx, [[brilhoX, 0], [brilhoX + 90, 0], [brilhoX - 130, H], [brilhoX - 220, H]], grad(ctx, brilhoX - 220, 0, brilhoX + 90, 0, [[0, white(0)], [0.5, white(0.035)], [1, white(0)]]));
    ctx.globalCompositeOperation = 'source-over';
    glow(ctx, 278 + 107 * Math.sin(t * TAU), 186, 180, 355, R, 0.54);
    glow(ctx, 233, 348, 224, 238, '6,5,7', 0.77, 0.62);
    poly(ctx, [[0, 521], [480, 429], [480, 448], [0, 540]], '#95142a');
    pass(ctx, [[0, 516], [480, 424]], white(0.49), 1.5);
  }

  /* =============================== 07 · Sob o viaduto =============================== */
  const viadutoPredios = [
    [103, 272, 28, 7], [127, 309, 29, 5], [150, 297, 21, 7], [171, 318, 27, 5],
    [195, 279, 32, 9], [224, 316, 28, 5], [251, 300, 35, 6], [282, 330, 20, 4],
    [302, 319, 27, 5], [327, 295, 19, 6], [346, 257, 38, 10], [379, 307, 52, 7]
  ];
  const viadutoReflexos = amostras(27, 92431, r => ({ x: r(), y: r(), length: r(), phase: r() }));
  function pilar(ctx, topX, topY, bottomX, bottomY, width, near) {
    const collar = width * 0.43;
    poly(ctx, [
      [topX - collar, topY], [topX + width + collar, topY], [topX + width, topY + 38],
      [bottomX + width + 3, bottomY], [bottomX, bottomY + 6], [topX, topY + 43]
    ], grad(ctx, topX - collar, topY, bottomX + width, topY, [[0, '#140e14'], [0.67, near ? '#28202a' : '#251b23'], [1, '#48313a']]));
    poly(ctx, [[topX - collar, topY], [topX, topY + 43], [bottomX, bottomY + 6], [bottomX - 11, bottomY - 3], [topX - 10, topY + 46]], '#100c11');
    pass(ctx, [[topX + width + collar, topY], [topX + width, topY + 38], [bottomX + width + 3, bottomY]], red(near ? 0.43 : 0.31), 1.8);
    pass(ctx, [[topX + 4, topY + 48], [bottomX + 4, bottomY - 1]], white(0.2), 1.05);
    const y = bottomY - (near ? 49 : 23);
    for (let i = 0; i < 3; i++) {
      const x = bottomX + 5 + i * width * 0.26;
      poly(ctx, [[x, y + 20], [x + 3, y + 21], [x + 9, y + 2], [x + 6, y + 1]], red(0.56 - i * 0.07));
    }
  }
  function viadutoTransito(ctx, t) {
    [
      { nearX: -29, farX: 226, offset: 0.14, speed: 1, cor: R },
      { nearX: 64, farX: 246, offset: 0.63, speed: 1, cor: R },
      { nearX: 500, farX: 301, offset: 0.23, speed: 1, cor: B },
      { nearX: 462, farX: 319, offset: 0.52, speed: 2, cor: B }
    ].forEach(({ nearX, farX, offset, speed, cor }, index) => {
      const color = a => `rgba(${cor},${a})`;
      const progress = (t * speed + offset) % 1;
      const distance = cor === R ? 1 - progress : progress;
      const strength = fade(progress);
      const point = d => [farX + (nearX - farX) * d, 402 + d * 232];
      const [x, y] = point(distance);
      const [tailX, tailY] = point(distance + (cor === R ? 0.19 : -0.2));
      ctx.globalCompositeOperation = 'lighter';
      pass(ctx, [[tailX, tailY], [x, y]], grad(ctx, tailX, tailY, x, y, [[0, color(0)], [0.76, color(strength * 0.59)], [1, color(strength * 0.99)]]), 1 + distance * 4.7);
      pass(ctx, [[tailX - 5, tailY + 15], [x, y + 14]], color(strength * 0.19), 1.1 + distance * 7);
      glow(ctx, x, y, 7 + distance * 19, 4 + distance * 11, cor, strength * 0.62, 0.27);
      const head = 1 + distance * 1.45, gap = 1.6 + distance * 4.3;
      dot(ctx, x - gap, y + (index % 2), head, color(strength));
      dot(ctx, x + gap, y + (index % 2), head, color(strength));
      ctx.globalCompositeOperation = 'source-over';
    });
  }
  function viaduto(ctx, P, t) {
    base(ctx, P, '#120c12', '#09080c');
    cena(ctx, P);
    const a = P.x0 - 30, b = P.x1 + 30;
    glow(ctx, 268, 328, 273, 195, R, 0.23 + 0.105 * wave(t), 0.56);
    glow(ctx, 451, 280, 118, 146, '111,91,133', 0.15, 0.43);
    /* a cidade ao fundo continua para os lados nas telas largas */
    for (let k = Math.floor((a - 431) / 340); k <= Math.ceil((b - 103) / 340); k++) {
      viadutoPredios.forEach(([x0, top0, width, floors], index) => {
        const x = x0 + k * 340;
        if (x + width < a || x > b) return;
        const top = top0 + (k ? ((index * 37 + k * 53) % 41 + 41) % 41 - 14 : 0);
        ctx.fillStyle = index % 3 ? '#1b141d' : '#241622';
        ctx.fillRect(x, top, width, 402 - top);
        if (index % 3 === 2) {
          pass(ctx, [[x + width * 0.42, top], [x + width * 0.42, top - 20]], red(0.44));
          dot(ctx, x + width * 0.42, top - 20, 1.55, red(0.45 + wave(t + index * 0.14 + k * 0.3) * 0.42));
        }
        pass(ctx, [[x, top], [x + width, top], [x + width, 400]], red(0.23 + (index % 3) * 0.084));
        for (let row = 0; row < floors; row++) {
          for (let column = 0; column < 3; column++) {
            const code = index * 31 + row * 11 + column * 3 + k * 7;
            if (((code % 7) + 7) % 7 < 2) continue;
            ctx.fillStyle = (index % 3 && row < 4 ? white : red)(0.15 + wave(t + code * 0.09) * 0.25);
            ctx.fillRect(x + ((column + 1) * width) / 4 - 1.5, top + 10 + row * ((388 - top) / floors), 3.2, 1.3);
          }
        }
      });
    }
    const chaoY = x => 405 - (x * 13) / 480;
    poly(ctx, [[a, chaoY(a)], [b, chaoY(b)], [b, H], [a, H]], grad(ctx, 0, 397, 0, H, [[0, '#19121a'], [0.29, '#171219'], [1, '#0b0a0e']]));
    poly(ctx, [[226, 405], [330, 403], [535, H], [-45, H]], grad(ctx, 0, 405, 0, H, [[0, '#110e14'], [1, '#171119']]));
    pass(ctx, [[-20, 590], [224, 408]], red(0.56), 2.2);
    pass(ctx, [[535, 599], [330, 405]], white(0.29), 2);
    pass(ctx, [[Math.min(0, a), 408 - (Math.min(0, a) * 4) / 235], [235, 404]], red(0.41), 1.8);
    pass(ctx, [[333, 402], [Math.max(479, b), 402 - ((Math.max(479, b) - 333) * 11) / 146]], red(0.36), 1.3);
    glow(ctx, 91, 495, 98, 71, R, 0.27 + 0.1 * wave(t + 0.36), 0.34);
    glow(ctx, 435, 516, 83, 67, R, 0.37 + 0.08 * wave(t), 0.34);
    for (let i = 0; i < 7; i++) {
      const d = ((i + 1) / 8) ** 2, end = d + 0.03 + d * 0.058;
      pass(ctx, [[274 - d * 23, 405 + d * 222], [274 - end * 23, 405 + end * 222]], white(0.13 + d * 0.37), 0.9 + 2.3 * d);
    }
    const esqA = Math.min(0, a), dirB = Math.max(W, b);
    viadutoReflexos.forEach(({ x, y, length, phase }, index) => {
      const flicker = wave(t * 2 + phase);
      const px = index % 2 === 0 ? esqA + (230 - esqA) * x : 317 + (dirB - 317) * x;
      const py = 424 + y * 172;
      const dx = 4 + length * 24 * y;
      pass(ctx, [[px - dx, py], [px + dx, py]], (index % 5 === 1 ? white : red)(0.08 + flicker * 0.19), 0.8 + y * 1.4);
    });
    viadutoTransito(ctx, t);
    /* pilares a cada 380, alternando perto e longe */
    for (let n = Math.floor((a - 80 - 22) / 380); 22 + n * 380 <= b + 80; n++) {
      const x = 22 + n * 380, near = n % 2 === 0;
      const topY = 150 + (x - 22) * 0.16;
      if (near) pilar(ctx, x, topY, x + 9, 448 - ((x - 22) * 13) / 480, 44, true);
      else pilar(ctx, x, topY, x - 4, 422 - ((x - 402) * 13) / 480, 33, false);
    }
    const reta = (x1, y1, x2, y2) => x => y1 + ((y2 - y1) * (x - x1)) / (x2 - x1);
    const u1 = reta(-17, 94, 496, 206), u2 = reta(-17, 153, 496, 244), d1 = reta(-17, 86, 496, 201), d2 = reta(-17, 112, 496, 215);
    const aa = Math.min(-17, a), bb = Math.max(496, b);
    poly(ctx, [[aa, u1(aa)], [bb, u1(bb)], [bb, u2(bb)], [aa, u2(aa)]], grad(ctx, 0, 118, 133, 258, [[0, '#201320'], [0.6, '#110d14'], [1, '#1b111a']]));
    poly(ctx, [[aa, d1(aa)], [bb, d1(bb)], [bb, d2(bb)], [aa, d2(aa)]], grad(ctx, 0, 77, 466, 217, [[0, '#362633'], [0.48, '#221b25'], [0.92, '#2d1c29'], [1, '#281826']]));
    const linha = (x1, y1, x2, y2, cor, lw) => { const f = reta(x1, y1, x2, y2); pass(ctx, [[aa, f(aa)], [bb, f(bb)]], cor, lw); };
    linha(-15, 111, 495, 215, white(0.29), 1.9);
    linha(-13, 153, 495, 245, red(0.49), 2.1);
    linha(-12, 142, 495, 237, red(0.21), 1.2);
    linha(-12, 121, 495, 223, white(0.09), 1);
    repete(13, 37, aa, bb, x => {
      const surfaceY = 88 + x * 0.223;
      pass(ctx, [[x, surfaceY - 14], [x, surfaceY + 1]], white(0.19), 1.65);
      pass(ctx, [[x, 122 + x * 0.2], [x - 9, 156 + x * 0.18]], red(0.24), 1.1);
    });
    linha(-15, 73, 495, 187, white(0.27), 1.3);
    [[0.07, R, 106], [0.4, B, 73], [0.68, R, 91], [0.88, R, 101]].forEach(([offset, cor, trailLength], index) => {
      const hue = al => `rgba(${cor},${al})`;
      const progress = (t + offset) % 1;
      const direction = index % 2 ? -1 : 1;
      const x0 = direction > 0 ? -20 + progress * 520 : 503 - progress * 520;
      const brightness = fade(progress) * 0.97;
      repete(x0, 520, aa - 120, bb + 120, x => {
        const y = 83 + x * 0.222 + (index % 2) * 7;
        const tailX = x - direction * trailLength, tailY = y - direction * trailLength * 0.222;
        ctx.globalCompositeOperation = 'lighter';
        pass(ctx, [[tailX, tailY], [x, y]], grad(ctx, tailX, tailY, x, y, [[0, hue(0)], [0.79, hue(brightness * 0.57)], [1, hue(brightness)]]), index % 2 ? 1.6 : 2.35);
        glow(ctx, x, y, 20, 10, cor, brightness * 0.55, 0.24);
        dot(ctx, x, y, 1.3, hue(brightness));
        ctx.globalCompositeOperation = 'source-over';
      });
    });
    repete(78, 121, aa - 40, bb + 40, x => {
      const y = 155 + x * 0.19;
      const current = 0.17 + wave(t + x * 0.0017) * 0.21;
      glow(ctx, x, y + 13, 34, 20, R, current, 0.36);
      pass(ctx, [[x - 7, y - 1.2], [x + 7, y + 1.2]], red(0.55 + current), 2);
    });
  }

  /* =============================== 14 · Cruzamento urbano =============================== */
  const LONGE = 1300; /* ruas e quarteirões vão longe para cobrir telas bem largas */
  const cruzQuarteiroes = [[-1, -1, '#2c242b', '#170e15'], [1, -1, '#241c23', '#160e14'], [-1, 1, '#29232a', '#170f16'], [1, 1, '#231b23', '#100d12']];
  const cruzPrediosOriginais = [
    [-227, 106, -138, 201, 81], [-322, 104, -237, 208, 112],
    [-194, -235, -110, -135, 125], [-298, -231, -213, -147, 116],
    [-86, -314, -145, -242, 119], [128, -200, 226, -117, 103],
    [243, -188, 313, -105, 63], [126, 164, 205, 252, 82]
  ];
  /* prédios a mais em volta, para as telas largas não mostrarem quarteirões vazios */
  const cruzPredios = (() => {
    const r = aleatorio(9187);
    const todos = cruzPrediosOriginais.map(p => p.slice());
    const ocupa = (u0, v0, u1, v1) => todos.some(([a, b, c, d]) => u0 < Math.max(a, c) + 14 && u1 > Math.min(a, c) - 14 && v0 < Math.max(b, d) + 14 && v1 > Math.min(b, d) - 14);
    for (const su of [-1, 1]) for (const sv of [-1, 1]) {
      for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) {
        const lu = 130 + i * 112 + r() * 10, lv = 130 + j * 112 + r() * 10;
        const wu = 70 + r() * 25, wv = 72 + r() * 24;
        const u0 = su > 0 ? lu : -lu - wu, v0 = sv > 0 ? lv : -lv - wv;
        if (ocupa(u0, v0, u0 + wu, v0 + wv) || r() < 0.18) continue;
        todos.push([u0, v0, u0 + wu, v0 + wv, Math.round(58 + r() * 70)]);
      }
    }
    return todos.sort((p, q) => (0.43 * (p[0] + p[2]) + 0.65 * (p[1] + p[3])) - (0.43 * (q[0] + q[2]) + 0.65 * (q[1] + q[3])));
  })();
  const cruzVeiculos = [
    { axis: 'u', direction: 1, lane: -30, offset: 0.11, lamps: 'front' },
    { axis: 'u', direction: -1, lane: 33, offset: 0.68, lamps: 'rear' },
    { axis: 'v', direction: 1, lane: 41, offset: 0.9, lamps: 'rear' },
    { axis: 'v', direction: -1, lane: -37, offset: 0.4, lamps: 'front' }
  ];
  const cp = (u, v, z = 0) => [241 + u - 0.8 * v, 318 + 0.43 * u + 0.65 * v - z];
  const cq = (u, v, eu, ev, z = 0) => [cp(u, v, z), cp(eu, v, z), cp(eu, ev, z), cp(u, ev, z)];
  function predio(ctx, b, t) {
    const [a, bb, c, d, height] = b;
    const u = Math.min(a, c), v = Math.min(bb, d), eu = Math.max(a, c), ev = Math.max(bb, d);
    const roof = cq(u, v, eu, ev, height), chao = cq(u, v, eu, ev);
    poly(ctx, [roof[1], roof[2], chao[2], chao[1]], '#211820');
    poly(ctx, [roof[2], roof[3], chao[3], chao[2]], '#1c161c');
    poly(ctx, roof, '#322a33');
    pass(ctx, [roof[3], roof[2], roof[1]], red(0.54), 1.2);
    pass(ctx, [roof[3], chao[3]], white(0.19), 1);
    pass(ctx, [roof[2], chao[2]], red(0.28), 1);
    poly(ctx, cq(u + 11, v + 13, eu - 12, ev - 12, height + 0.6), '#2a222a');
    pass(ctx, [chao[3], chao[2], chao[1]], '#0c090e', 4);
    /* janelas agrupadas por brilho: poucos traços por prédio, mesmo com muitos prédios */
    const grupos = new Map();
    const junta = (cor, p1, p2) => { if (!grupos.has(cor)) grupos.set(cor, []); grupos.get(cor).push(p1, p2); };
    for (let fy = 16; fy < height - 12; fy += 17) {
      for (let pos = 11; pos < eu - u - 9; pos += 16) {
        const br = Math.round((0.14 + 0.33 * wave(t + (pos + fy + u) * 0.039) ** 2) * 20) / 20;
        junta(pos % 3 === 0 ? red(Math.min(1, br + 0.16)) : white(br), cp(u + pos, ev, fy), cp(u + pos + 7, ev, fy));
      }
      for (let pos = 11; pos < ev - v - 9; pos += 17) {
        const br = Math.round((0.19 + 0.35 * wave(t * 2 + (pos + fy + v) * 0.018) ** 3) * 20) / 20;
        junta(red(br), cp(eu, v + pos, fy), cp(eu, v + pos + 7, fy));
      }
    }
    ctx.lineWidth = 2.15;
    grupos.forEach((pts, cor) => {
      ctx.beginPath();
      for (let i = 0; i < pts.length; i += 2) { ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[i + 1][0], pts[i + 1][1]); }
      ctx.strokeStyle = cor;
      ctx.stroke();
    });
  }
  function semaforo(ctx, u, v, direction, t) {
    const [x, y] = cp(u, v);
    const age = t + (direction > 0 ? 0.5 : 0);
    const redLight = 0.3 + 0.65 * wave(age) ** 2;
    const amberLight = 0.1 + 0.62 * wave(age + 0.5) ** 5;
    poly(ctx, [[x - 6, y - 1], [x + 4, y - 3], [x + 8, y + 2], [x - 2, y + 4]], '#37303a');
    pass(ctx, [[x, y], [x, y - 78], [x + 26 * direction, y - 83]], '#0c0a0d', 5);
    pass(ctx, [[x - 1, y - 10], [x - 1, y - 77], [x + 26 * direction, y - 82]], white(0.35), 1);
    const head = x + 26 * direction;
    ctx.fillStyle = '#0f0b11';
    ctx.fillRect(head - 6, y - 85, 12, 26);
    pass(ctx, [[head - 6, y - 59], [head - 6, y - 85], [head + 6, y - 85]], white(0.27));
    glow(ctx, head, y - 79, 15, 13, R, redLight * 0.62);
    dot(ctx, head, y - 79, 2.8, red(redLight));
    dot(ctx, head, y - 72, 2.5, `rgba(249,168,92,${amberLight})`);
    dot(ctx, head, y - 65, 2, '#30212a');
    glow(ctx, x, y + 2, 24, 11, R, redLight * 0.23);
  }
  function veiculo(ctx, vh, position, alpha) {
    const { axis, direction, lane, lamps } = vh;
    const onRoad = (length, cross = 0, z = 0) => axis === 'u'
      ? cp(position + length * direction, lane + cross, z)
      : cp(lane + cross, position + length * direction, z);
    const [lx, ly] = onRoad(20);
    if (lamps === 'front') glow(ctx, lx, ly + 7, 64, 30, B, alpha * 0.19);
    else glow(ctx, lx, ly + 7, 64, 30, R, alpha * 0.44);
    [-5, 5].forEach(side => {
      const s = onRoad(-90, side), e = onRoad(4, side);
      pass(ctx, [s, e], grad(ctx, s[0], s[1], e[0], e[1], [[0, red(0)], [0.65, red(alpha * 0.21)], [1, red(alpha * 0.75)]]), 3.6);
    });
    poly(ctx, [onRoad(-23, -9, 3), onRoad(16, -9, 3), onRoad(23, -5, 3), onRoad(23, 6, 3), onRoad(16, 9, 3), onRoad(-23, 9, 3)], '#211820');
    poly(ctx, [onRoad(-13, -6, 9), onRoad(7, -6, 9), onRoad(11, 6, 9), onRoad(-13, 6, 9)], '#3d2b36');
    pass(ctx, [onRoad(-20, -7, 5), onRoad(10, -7, 5)], red(alpha * 0.55), 1.2);
    [-5, 5].forEach(side => {
      const [x, y] = onRoad(lamps === 'front' ? 22 : -22, side, 4);
      dot(ctx, x, y, 1.9, (lamps === 'front' ? white : red)(alpha * 0.98));
    });
  }
  function cruzamento(ctx, P, t) {
    base(ctx, P, '#171017', '#0c0a0f');
    cena(ctx, P);
    const asfalto = grad(ctx, 0, 36, W, H, [[0, '#1a161e'], [0.58, '#261a24'], [1, '#151218']]);
    poly(ctx, cq(-LONGE, -74, LONGE, 74), asfalto);
    poly(ctx, cq(-74, -LONGE, 74, LONGE), asfalto);
    glow(ctx, 84, 319, 160, 121, R, 0.18);
    glow(ctx, 395, 454, 200, 148, R, 0.15 + 0.09 * wave(t));
    cruzQuarteiroes.forEach(([ru, rv, curb, interior]) => {
      const at = (u, v) => cp(u * ru, v * rv);
      poly(ctx, [at(77, 111), at(111, 77), at(LONGE, 77), at(LONGE, LONGE), at(77, LONGE)], curb);
      poly(ctx, [at(96, 123), at(123, 96), at(LONGE, 96), at(LONGE, LONGE), at(96, LONGE)], interior);
      pass(ctx, [at(77, LONGE), at(77, 111), at(111, 77), at(LONGE, 77)], white(0.24), 1.5);
      pass(ctx, [at(81, LONGE), at(81, 112), at(112, 81), at(LONGE, 81)], red(0.37), 1);
      ctx.beginPath();
      for (let piece = 120; piece < 900; piece += 22) {
        const [a1, a2] = [at(78, piece), at(95, piece)], [b1, b2] = [at(piece, 78), at(piece, 95)];
        ctx.moveTo(a1[0], a1[1]); ctx.lineTo(a2[0], a2[1]);
        ctx.moveTo(b1[0], b1[1]); ctx.lineTo(b2[0], b2[1]);
      }
      ctx.strokeStyle = white(0.12);
      ctx.lineWidth = 1;
      ctx.stroke();
    });
    [-1, 1].forEach(side => {
      for (let stripe = -62; stripe < 68; stripe += 15) {
        poly(ctx, cq(side * 108, stripe, side * 137, stripe + 7), white(side === 1 ? 0.49 : 0.39));
        poly(ctx, cq(stripe, side * 106, stripe + 7, side * 135), white(side === -1 ? 0.51 : 0.41));
      }
      pass(ctx, [cp(side * 150, -67), cp(side * 150, 67)], white(0.28), 1.8);
      pass(ctx, [cp(-67, side * 149), cp(67, side * 149)], white(0.31), 1.8);
      for (let lane = 166; lane < LONGE; lane += 49) {
        pass(ctx, [cp(side * lane, 0), cp(side * (lane + 24), 0)], white(0.3), 1.8);
        pass(ctx, [cp(0, side * lane), cp(0, side * (lane + 24))], white(0.3), 1.8);
      }
    });
    cruzVeiculos.forEach(vh => {
      const age = (t + vh.offset) % 1;
      const alpha = fade(age);
      [-1, 0, 1].forEach(m => veiculo(ctx, vh, vh.direction * (-570 + 1140 * age) + m * 1140 * vh.direction, alpha));
    });
    const [vx0, vx1] = [P.x0 - 60, P.x1 + 60];
    cruzPredios.forEach(b => {
      const xs = [cp(b[0], b[1])[0], cp(b[2], b[1])[0], cp(b[0], b[3])[0], cp(b[2], b[3])[0]];
      if (Math.max(...xs) < vx0 || Math.min(...xs) > vx1) return;
      const ys = cp(b[0], b[1], b[4])[1];
      if (ys > H + 40) return;
      predio(ctx, b, t);
    });
    semaforo(ctx, -96, 71, 1, t);
    semaforo(ctx, 94, -71, -1, t);
    estica(ctx, P);
    ctx.fillStyle = grad(ctx, 0, 464, 0, 600, [[0, '#130b1500'], [1, '#09070cd3']]);
    ctx.fillRect(0, 464, W, H - 464);
  }

  /* =============================== 19 · Orla noturna =============================== */
  const orlaPredios = [
    [0, 27, 74, 1], [22, 24, 101, 1], [41, 33, 131, 2], [67, 27, 95, 0],
    [86, 41, 106, 3], [113, 23, 70, 1], [131, 17, 91, 2], [145, 39, 61, 0],
    [175, 24, 45, 1], [197, 18, 34, 0], [212, 19, 26, 1], [228, 16, 19, 1],
    [243, 25, 23, 0], [263, 24, 13, 0], [284, 29, 19, 1], [313, 17, 24, 0],
    [328, 29, 31, 1], [351, 26, 62, 2], [368, 26, 54, 0], [389, 33, 74, 1],
    [415, 24, 91, 1], [437, 29, 75, 3], [460, 21, 57, 0]
  ];
  const orlaOndas = amostras(112, 71247, r => ({ x: r(), y: r(), length: r(), phase: r() }));
  const orlaLuzes = amostras(23, 2268, (r, i) => ({ x: i * 21 + r() * 12, width: 2.5 + r() * 9, phase: r() }));
  const orlaFolhas = [
    [-115, -12, -38, -57, 15], [-95, 33, -54, -24, 13], [-47, 62, -31, 4, 12],
    [-77, -59, -35, -55, 12], [-15, -78, 8, -53, 11], [44, -59, 30, -44, 12],
    [75, 2, 45, -34, 15], [54, 49, 45, -9, 14], [12, 67, 20, 9, 10]
  ];
  function palmeira(ctx, baseX, baseY, height, lean, t) {
    ctx.save();
    ctx.translate(baseX, baseY);
    ctx.scale(height / 280, height / 280);
    const sway = 5 * Math.sin(t * TAU), tip = lean + sway;
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.bezierCurveTo(-4, -106, tip * 0.34, -209, tip - 3, -280);
    ctx.lineTo(tip + 4, -280);
    ctx.bezierCurveTo(tip * 0.58 + 7, -194, 9, -113, 10, 0);
    ctx.closePath();
    ctx.fillStyle = '#0d0a13';
    ctx.fill();
    ctx.strokeStyle = '#772439';
    ctx.lineWidth = 0.85;
    ctx.stroke();
    ctx.translate(tip, -278);
    orlaFolhas.forEach(([x, y, cx, cy, width], i) => {
      const mov = 4 * Math.sin((t + i * 0.1) * TAU);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(cx, cy - width, x + sway, y + mov);
      ctx.quadraticCurveTo(cx - 2, cy + width, 0, 0);
      ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? '#0c0912' : '#140b16';
      ctx.fill();
      ctx.strokeStyle = red(i % 3 === 0 ? 0.35 : 0.17);
      ctx.lineWidth = 0.8;
      ctx.stroke();
    });
    ctx.restore();
  }
  function orla(ctx, P, t) {
    const horizon = 299;
    estica(ctx, P);
    ctx.fillStyle = grad(ctx, 0, 0, 0, horizon + 6, [[0, '#100d17'], [0.36, '#21111e'], [0.71, '#531827'], [1, '#b03248']]);
    ctx.fillRect(0, 0, W, horizon + 6);
    glow(ctx, 327, 269, 305, 123, R, 0.16 + 0.09 * wave(t), 0.46);
    const deriva = 24 * Math.sin(t * TAU);
    for (let i = 0; i < 8; i++) {
      const y = 132 + i * 19, x = -136 + i * 83 + (i % 2 ? deriva : -deriva), width = 300 - i * 9;
      ctx.beginPath();
      ctx.moveTo(x, y + 7);
      ctx.bezierCurveTo(x + width * 0.24, y - 16, x + width * 0.73, y + 3, x + width, y - 9);
      ctx.strokeStyle = grad(ctx, x, 0, x + width, 0, [[0, red(0)], [0.35, red(0.11 + i * 0.013)], [0.66, white(0.036 + i * 0.011)], [1, white(0)]]);
      ctx.lineWidth = 2 + i * 0.67;
      ctx.stroke();
    }
    cena(ctx, P);
    const a = P.x0 - 40, b = P.x1 + 40;
    porTrecho(ctx, P, 0, k => {
      orlaPredios.forEach(([x, width, height, roof], index) => {
        const top = horizon - height;
        const light = index % 4 === 0 ? '#281420' : '#190d19';
        if (roof === 2) poly(ctx, [[x, top + 8], [x + width * 0.55, top - 5], [x + width, top + 8]], light);
        if (roof === 3) {
          pass(ctx, [[x + width * 0.74, top], [x + width * 0.74, top - 14]], '#25111c', 1.4);
          dot(ctx, x + width * 0.74, top - 14, 1.1, red(0.28 + wave(t + x / W + k * 0.37) * 0.39));
        }
        ctx.fillStyle = light;
        ctx.fillRect(x, top, width, height + 1);
        pass(ctx, [[x + width - 1, top + 1], [x + width - 1, horizon]], red(0.19));
        for (let y = top + 11; y < horizon - 5; y += 10) {
          for (let column = 0; x + 8 + column * 8 < x + width - 2; column++) {
            const brightness = ((y * 61 + column * 7 + index * 31 + k * 13) % 19 + 19) % 19 / 19;
            if (brightness < 0.45) continue;
            ctx.fillStyle = (column + index) % 6 === 0 ? `rgba(255,187,152,${brightness * 0.7})` : red(brightness * (0.37 + wave(t + index / 13) * 0.24));
            ctx.fillRect(x + 5 + column * 8, y, 3.2, 2.3);
          }
        }
      });
    });
    estica(ctx, P);
    ctx.fillStyle = grad(ctx, 0, horizon, 0, 445, [[0, '#412030'], [0.23, '#291725'], [0.8, '#191222'], [1, '#11101a']]);
    ctx.fillRect(0, horizon, W, H - horizon);
    pass(ctx, [[0, horizon + 1], [W, horizon + 1]], red(0.46), 1.1);
    cena(ctx, P);
    porTrecho(ctx, P, 0, () => {
      orlaLuzes.forEach(({ x, width, phase }, index) => {
        const pulse = wave(t * 2 + phase);
        glow(ctx, x + (pulse - 0.5) * 7, horizon + 17, width * (1.3 + pulse * 0.34), 28 + pulse * 17, index % 5 === 0 ? B : R, index % 5 === 0 ? 0.45 : 0.61);
        dot(ctx, x, horizon, index % 4 === 0 ? 1.7 : 1, index % 5 === 0 ? white(0.78) : red(0.9));
      });
      orlaOndas.forEach(({ x, y, length, phase }, i) => {
        if (P.f < 1 && i % 2) return;
        const px = x * (W + 24) - 12 + 26 * Math.sin((t + phase) * TAU) * y;
        const py = horizon + 4 + y * 139 + 2.4 * Math.sin((t * 2 + phase) * TAU);
        const size = 2 + length * (8 + 46 * y);
        const alpha = (0.12 + 0.4 * wave(t * 2 + phase)) * (1 - y * 0.3);
        const color = i % 7 === 0 ? white(alpha * 0.53) : i % 5 === 0 ? `rgba(173,161,220,${alpha * 0.45})` : red(alpha);
        pass(ctx, [[px - size * 0.56, py], [px + size * 0.44, py]], color, 0.65 + y * 0.65);
      });
    });
    const reta = (y0, y480) => x => y0 + ((y480 - y0) * x) / W;
    const muro = reta(419, 388), calcada = reta(443, 413), linha2 = reta(451, 420), grade = reta(415, 383), corrimao = reta(413, 381);
    poly(ctx, [[a, muro(a)], [b, muro(b)], [b, H], [a, H]], '#18141c');
    poly(ctx, [[a, calcada(a)], [b, calcada(b)], [b, H], [a, H]], grad(ctx, 0, 416, 0, H, [[0, '#30202a'], [0.19, '#151018'], [1, '#100d12']]));
    pass(ctx, [[a, calcada(a)], [b, calcada(b)]], '#b04656', 1.7);
    pass(ctx, [[a, linha2(a)], [b, linha2(b)]], white(0.19), 1.1);
    pass(ctx, [[a, grade(a)], [b, grade(b)]], '#0a0911', 4.6);
    pass(ctx, [[a, corrimao(a)], [b, corrimao(b)]], '#d76d79', 1.25);
    repete(14, 38, a, b, x => {
      const y = 414 - (x / W) * 32;
      pass(ctx, [[x, y], [x, y + 16]], '#0e0b13', 3);
      pass(ctx, [[x + 1, y + 1], [x + 1, y + 16]], white(0.21));
    });
    /* as palmeiras ficam sempre nas bordas da tela */
    const pd = P.x1 - 16, pe = P.x0 + 4;
    palmeira(ctx, pd, grade(pd) + 34, 277, -25, t);
    palmeira(ctx, pe, grade(pe) + 26, 190, 12, t + 0.34);
    repete(70, 332, a - 40, b + 40, x => {
      const index = Math.round((x - 70) / 332) % 2 ? 1 : 0;
      const y = grade(x) - 20 - index * 4;
      const postHeight = index ? 45 : 57;
      const head = x + (index ? -13 : 15);
      pass(ctx, [[x, y + 37], [x, y - postHeight + 4], [head, y - postHeight]], '#110e14', 3.2);
      glow(ctx, head, y - postHeight + 2, 30 + index * 3, 16, R, 0.44);
      pass(ctx, [[head - 4, y - postHeight], [head + 5, y - postHeight]], WHITE, 1.6);
    });
    repete(-32, 66, a - 30, b, x => {
      const y = 502 - x * 0.094;
      pass(ctx, [[x, y], [x + 22, y - 2]], white(0.35), 1.65);
    });
    for (let i = 0; i < 6; i++) {
      const travel = (t + i * 0.173) % 1;
      const east = i % 2 === 0;
      const light = i % 3 === 0 ? white : red;
      const alpha = fade(travel);
      const x0 = -68 + (east ? travel : 1 - travel) * (W + 136);
      repete(x0, W + 136, a - 100, b + 100, x => {
        const y = (east ? 517 : 545) - x * 0.087;
        const tailX = x + (east ? -91 : 73), tailY = y - (tailX - x) * 0.087;
        ctx.globalCompositeOperation = 'lighter';
        pass(ctx, [[tailX, tailY], [x, y]], grad(ctx, tailX, tailY, x, y, [[0, light(0)], [1, light(alpha * 0.78)]]), 2.6);
        glow(ctx, x, y, 39, 13, R, alpha * 0.47);
        dot(ctx, x, y, 1.7, light(alpha));
        ctx.globalCompositeOperation = 'source-over';
      });
    }
  }

  /* Coleção rubi. As cenas partem do enquadramento de 1000 × 560 da prévia.
     Em telas altas, as bordas se fundem ao fundo para preservar os arcos e as laterais. */
  const rubi = (() => {
    function cena(desenha) {
      return {
        fps: 30,
        cria(w, h, fator, central = false) {
          const sx = Math.min(Math.max(w / 1000, h / 560), w / 630);
          const sy = central
            ? Math.max(sx * .68, Math.min(sx * 1.2, h / 560))
            : Math.min(sx * 1.28, Math.max(sx, h / 560));
          const foco = central ? 500 : 660;
          const x = Math.max(w - 1000 * sx, Math.min(0, w / 2 - foco * sx));
          const y = (h - sy * 560) * .48;
          return { x, y, sx, sy, central, compacto: fator < 1 || w < 500 };
        },
        passo(ctx, quadro, w, h, dt, ms) {
          const { x, y, sx, sy, central, compacto } = quadro;
          ctx.save();
          ctx.translate(x, y);
          ctx.scale(sx, sy);
          if (y > .5) {
            ctx.beginPath();
            ctx.rect(0, 0, 1000, 560);
            ctx.clip();
          }
          desenha(ctx, 1.72 + ms / 1000, central, compacto);
          if (y > .5) {
            if (!quadro.gradiente) {
              quadro.gradiente = grada(ctx.createLinearGradient(0, 0, 0, 560),
                [[0, '#000'], [.14, '#0000'], [.82, '#0000'], [1, '#000']]);
            }
            ctx.globalCompositeOperation = 'destination-out';
            ctx.fillStyle = quadro.gradiente;
            ctx.fillRect(0, 0, 1000, 560);
          }
          ctx.restore();
        }
      };
    }

    function portal(c,t,central){
      c.save();
      const X=central ? 500 : 661,Y=303;
      function stops(g,colors){
        colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
        return g;
      }
      function pool(x,y,w,h,rgb,a){
        c.save();c.translate(x,y);c.scale(w,h);
        const g=c.createRadialGradient(0,0,0,0,0,1);
        g.addColorStop(0,'rgba('+rgb+','+a+')');
        g.addColorStop(.34,'rgba('+rgb+','+a*.46+')');
        g.addColorStop(1,'rgba('+rgb+',0)');
        c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
      }
      function wire(path,ink,width,a){
        c.globalAlpha=a;c.lineWidth=width;c.strokeStyle=ink;c.stroke(path);
      }
      c.fillStyle=stops(c.createLinearGradient(0,0,0,560),['#0a0a0c','#120c0e','#0d0b0d','#130d10','#08080b']);
      c.fillRect(0,0,1000,560);
      pool(X,Y,475,321,'166,0,14',.28);
      c.translate(X,Y);
      c.lineCap='round';c.lineJoin='round';
      for(let i=-6;i<=6;i++){
        const u=i*.244;
        const beam=new Path2D();
        beam.moveTo(30*Math.sin(u),-25*Math.cos(u));
        beam.lineTo(960*Math.sin(u),-780*Math.cos(u));
        wire(beam,'#000002',i%3===0?7:3,.56);
        wire(beam,'#e8bcc0',.75,.1);
      }
      c.globalAlpha=1;
      c.fillStyle=stops(c.createLinearGradient(0,0,0,260),['#24090e','#1a0e12','#20191c','#131316','#060609']);
      c.fillRect(-X,0,1000,260);
      pool(0,61,355,117,'175,12,22',.19);
      const arc=new Path2D();
      arc.moveTo(-304,160);arc.lineTo(-304,0);
      arc.bezierCurveTo(-304,-144,-172,-266,0,-266);
      arc.bezierCurveTo(172,-266,304,-144,304,0);
      arc.lineTo(304,160);
      const frame=stops(c.createLinearGradient(-304,0,304,0),['#160e10','#0a090b','#241e20','#09080a','#211012']);
      // Perspectiva de arcos paralelos com espaçamento regular no eixo de profundidade.
      const tick=t*.194,shift=tick-Math.floor(tick);
      for(let j=9;j>=0;j--){
        const z=.13+.54*(j+1-shift),s=1/z;
        if(s>2.55)continue;
        const id=j-Math.floor(tick),pulse=(1+Math.cos(id*1.31+t*.92))/2;
        const f=Math.min(1,Math.max(0,(s-.196)*2.18),Math.max(0,(2.42-s)*1.25)),power=.75+.25*pulse;
        if(f<.002)continue;
        c.save();c.scale(s,s);
        wire(arc,'#050507',43,f);
        wire(arc,frame,39,f);
        wire(arc,'#d3a4a7',27,.15*f);
        wire(arc,'#100b0e',25,f);
        for(const [w,a] of [[55,.026],[43,.035],[30,.044],[21,.063],[13,.088],[9,.14],[6,.26]]){
          wire(arc,'#ef0012',w,a*f*power)
        }
        wire(arc,'#f70819',3.45,.95*f*power);
        wire(arc,'#ff6267',1.05,.7*f*power);
        c.save();c.scale(1.055,1.063);
        c.setLineDash([52,97,10,304]);
        c.lineDashOffset=16*t+id*18;
        wire(arc,'#fae6e8',1.9,.47*f);
        c.restore();
        for(const side of [-1,1]){
          c.globalAlpha=f;
          c.fillStyle='#0c0a0c';c.fillRect(side*304-22,145,44,15);
          c.fillStyle='#be1222';c.fillRect(side*304-16,148,32,2);
          pool(side*304,160,96,9,'255,32,42',.6);
          pool(side*306,173,44,117,'255,8,26',.38);
        }
        c.translate(0,320);c.scale(1,-1);
        wire(arc,'#ed0a22',50,.043*f);
        wire(arc,'#ff1e30',12,.082*f);
        wire(arc,'#fd3436',2,.17*f);
        c.restore();
      }
      for(const k of [-4,-2.75,-1.67,-1.47,-1,0,1,1.47,1.67,2.75,4]){
        const track=new Path2D();track.moveTo(k*23,23);track.lineTo(k*275,275);
        const led=Math.abs(k)===1.67;
        wire(track,'#090809',led?7:2,.73);
        if(led){
          wire(track,'#ff0c14',10,.09);wire(track,'#f41221',2.1,.61);
        }else wire(track,'#cbadb2',.85,.17);
      }
      c.globalAlpha=1;
      pool(-300,194,157,96,'237,0,16',.13);
      pool(300,194,157,96,'237,0,16',.13);
      pool(0,163,345,62,'217,211,213',.13);
      pool(0,12,169,128,'178,0,16',.24);
      pool(0,-21,233,228,'6,5,7',.58);
      c.restore();
    }

    function elipse(c,x,y,rx,ry,cor){
      c.beginPath(); c.ellipse(x,y,rx,ry,0,0,Math.PI*2); c.fillStyle=cor;c.fill()
    }
    function grada(g,colors){
      colors.forEach((v,i)=>Array.isArray(v)?g.addColorStop(...v):g.addColorStop(i/(colors.length-1),v)); return g
    }
    function halo(c,x,y,rx,ry,cor){
      c.save();c.translate(x,y);c.scale(rx,ry);
      elipse(c,0,0,1,1,grada(c.createRadialGradient(0,0,0,0,0,1),[cor,cor.slice(0,7)+'00']));
      c.restore()
    }
    function ruido(n){let x=Math.sin(n*173.372+25.3)*58435.723;return x-Math.floor(x)}
    function carbono(c,t){
      if(!carbono.tile){
        const a=document.createElement('canvas');a.width=a.height=48;
        const q=a.getContext('2d');
        q.fillStyle='#080809';q.fillRect(0,0,48,48);
        const tinta=grada(q.createLinearGradient(0,0,0,23),['#151518','#303136','#232327','#0c0c0e']);
        for(let i=-1;i<=4;i++)for(let j=-1;j<=4;j++){
          const mod=(i-j+8)%4;
          if(mod!==0&&mod!==2)continue;
          q.save();q.translate(12*i,12*j);
          if(mod===2){q.translate(12,0);q.rotate(Math.PI*.5);q.scale(1,-1);q.translate(0,-12);q.globalAlpha=.46}
          q.fillStyle=tinta;q.fillRect(0,0,11.8,23.7);
          q.fillStyle='#0000005c';for(let k=1;k<12;k+=2)q.fillRect(k,0,.7,24);
          q.restore()
        }
        carbono.tile=a;
      }
      c.fillStyle='#09090b';c.fillRect(0,0,1000,560);
      c.save();c.translate(638,274);c.rotate(.49);
      c.save();c.scale(.62,.62);c.fillStyle=c.createPattern(carbono.tile,'repeat');c.fillRect(-1380,-1250,2760,2500);c.restore();
      const spot=120*Math.sin(.43*t);
      c.fillStyle=grada(c.createLinearGradient(-560,-180+spot,525,210+spot),[[0,'#000000de'],[.32,'#0000003d'],[.54,'#000000b5'],[.86,'#00000028'],[1,'#000000ac']]);
      c.fillRect(-850,-800,1700,1600);
      const sheen=230*Math.sin(t*.51+.65);
      for(const [x,w,d] of [[-239,3,1],[-229,35,.85],[-187,7,.73],[205,84,.75],[293,4,1]]){
        c.save();c.translate(x,0);
        c.fillStyle='#030304';c.fillRect(-1.6,-700,w+3.2,1400);
        c.globalAlpha=d;c.fillStyle=grada(c.createLinearGradient(0,-620,w,605),[[0,'#110406'],[.28,'#6b030b'],[.5,'#bc0511'],[.68,'#50030b'],[1,'#130608']]);c.fillRect(0,-700,w,1400);
        c.fillStyle=grada(c.createLinearGradient(-1,0,w,0),[[0,'#ff52476e'],[.14,'#bd00060e'],[.96,'#1900014d'],[1,'#120204d8']]);
        c.fillRect(0,-700,w,1400);
        c.fillStyle=grada(c.createLinearGradient(0,sheen-200-x*.47,0,sheen+200-x*.47),['#f7081700','#ff35495f','#ff0b1600']);c.fillRect(0,-700,w,1400);
        c.fillStyle=grada(c.createLinearGradient(0,sheen-104-x*.47,0,sheen+104-x*.47),['#ffffff00','#ffeadead','#ffffff00']);c.fillRect(0,-700,1.6,1400);
        c.restore()
      }
      c.restore();
      halo(c,680,275,340,372,'#000000ad');
      c.fillStyle=grada(c.createLinearGradient(0,0,0,560),[[0,'#05040664'],[.19,'#05040600'],[.72,'#05040600'],[1,'#050406e8']]);
      c.fillRect(0,0,1000,560)
    }
    function espelho(c,t){
      const {sin,cos,PI}=Math,ox=658,oy=332;
      c.fillStyle=grada(c.createLinearGradient(0,0,0,560),[[0,'#060607'],[.42,'#110b0f'],[.58,'#281116'],[.64,'#0c080b'],[.79,'#1c1014'],[1,'#050506']]);c.fillRect(0,0,1000,560);
      const luz=653+238*cos(.55*t);
      halo(c,luz,oy-6,355,183,'#c800194d');
      halo(c,ox,oy,610,49,'#fa001657');
      const barra=grada(c.createLinearGradient(60,0,1040,0),['#bb000600','#e30719','#ec0314','#950416']);
      c.fillStyle=barra;c.fillRect(60,oy-1,980,2);
      halo(c,luz,oy,211,2.7,'#ffd8cfcc');halo(c,luz,oy,150,10,'#ff2b29b9');
      halo(c,luz,393,127,60,'#ea000f25');
      for(let i=0;i<180;i++){
        const y=ruido(i*21),r=ruido(i),p=ruido(i*3);
        const x=luz+337*(p-.5)+12*cos(20*y+1.6*t+8*p);
        c.globalAlpha=(.12+.3*r)*(1-y)*(.52+.48*sin(t*1.7+p*18+y*16));
        c.fillStyle='#ed2534';c.fillRect(x,oy+3+178*y*y,20+36*r,.55+2*y)
      }
      c.globalAlpha=1;
      halo(c,ox,465,369,90,'#bbb3b51c');
      for(let i=0;i<5;i++){
        let p=(i*.2+.062*t)%1;
        const rad=67+568*p,amp=sin(PI*p)**1.4;
        for(const s of [-1,1]){
          c.save();c.translate(ox,447);c.scale(s,1);
          const k=.65+.27*sin(.78*t+i);
          const g=grada(c.createLinearGradient(0,0,rad,0),[[0,'#ee001c00'],[.42,'#e6001679'],[.75,'#ff0809e8'],[1,'#d81a21']]);
          for(const [dy,w,a] of [[0,14,.055],[0,5,.15],[0,1.7,.85],[5,1,.23]]){
            c.lineWidth=w;c.beginPath();c.ellipse(0,dy,rad,rad*.208,0,-PI*.49,PI*.49);
            c.strokeStyle=g;c.globalAlpha=k*amp*a;c.stroke()
          }
          c.restore()
        }
      }
    }

    function boxGrafite(c,t){
      c.save();
      const g=(x,y,u,v,...s)=>{
        const a=c.createLinearGradient(x,y,u,v);
        s.forEach(([k,col])=>a.addColorStop(k,col));
        return a;
      };
      const poly=(col,...p)=>{
        c.beginPath();
        for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
        c.closePath();c.fillStyle=col;c.fill();
      };
      const glow=(x,y,w,h,a)=>{
        c.save();c.translate(x,y);c.scale(w,h);
        const z=c.createRadialGradient(0,0,0,0,0,1);
        z.addColorStop(0,'rgba(235,5,27,'+a+')');z.addColorStop(1,'rgba(166,0,15,0)');
        c.fillStyle=z;c.fillRect(-1,-1,2,2);c.restore();
      };
      const Y=401;
      c.fillStyle=g(0,0,0,Y,[0,'#09090b'],[.6,'#151519'],[1,'#27282d']);
      c.fillRect(0,0,1000,Y+1);
      const spot=c.createRadialGradient(664,406,0,664,406,355);
      spot.addColorStop(0,'#68656870');spot.addColorStop(1,'#34343900');
      c.fillStyle=spot;c.fillRect(0,0,1000,Y);
      c.fillStyle=g(0,Y,0,560,[0,'#19181c'],[.17,'#202024'],[.64,'#111014'],[1,'#060608']);
      c.fillRect(0,Y,1000,560-Y);
      for(const side of [-1,1]){
        c.save();c.translate(662,0);c.scale(side,1);
        const shift=side*1.12+Math.sin(t*.72)*.28;
        const pulse=.43+.33*Math.sin(t*.78+shift);
        const x=193;
        c.save();c.transform(1,0,-.406,1,163,0);
        c.fillStyle=g(x,0,x+199,0,[0,'#080709'],[.04,'#161015'],[.08,'#2d181e'],[.4,'#18171c'],[.64,'#07070a'],[1,'#0b0b10']);
        c.fillRect(x,0,720,Y);
        for(let i=0;i<4;i++){
          const z=x+25+i*85;
          c.fillStyle=g(z,0,z+81,0,[0,'#424046'],[.025,'#28282d'],[.48,'#1b1b1f'],[1,'#0b0a0f']);
          c.fillRect(z,0,81,Y);
          c.fillStyle=g(0,0,0,Y,[0,'#020206bb'],[.65,'#02020611'],[1,'#14040990']);
          c.fillRect(z,0,81,Y);
        }
        c.fillStyle=g(x-69,0,x+55,0,[0,'#ce031000'],[.42,'#c9051317'],[.54,'#f5082e4f'],[.65,'#a7041626'],[1,'#95021b00']);
        c.fillRect(x-69,0,124,Y);
        const q=(t*.146+shift*.07+.23)%1;
        const wave=g(0,-Y*q,0,Y*2-Y*q,[0,'#ff4856'],[.13,'#df061d'],[.34,'#610410'],[.5,'#ff4856'],[.63,'#df061d'],[.84,'#610410'],[1,'#ff4856']);
        c.fillStyle=wave;c.fillRect(x,0,3,Y);
        c.fillStyle='#ff919655';c.fillRect(x,0,.9,Y);
        glow(x,(1-q)*Y,33,103,.21);
        c.restore();
        poly('#08070a',x,Y,710,Y,710,560,x+319,560);
        for(let i=0;i<3;i++){
          const sep=x+26+i*85;
          poly('#45424847',sep,Y,sep+2,Y,sep+362,560,sep+359,560);
        }
        poly(g(0,Y,0,560,[0,'#e2172b88'],[.42,'#c7051e33'],[1,'#a3061100']),x,Y,x+4,Y,x+343,560,x+317,560);
        c.save();c.translate(x,Y);c.transform(1,.495,0,1,0,0);
        glow(40,0,255,21,.32+pulse*.25);c.restore();
        glow(x,Y,137,10,.33+pulse*.25);
        glow(x-4,Y,109,83,.13+pulse*.09);
        c.restore();
      }
      c.fillStyle=g(0,0,0,560,[0,'#02020580'],[.33,'#02020500'],[.75,'#02020500'],[1,'#04040653']);
      c.fillRect(0,0,1000,560);c.restore();
    }

    function laminas(c,t){
      c.save();
      const v=(x,y,u,w,...stops)=>{
        const g=c.createLinearGradient(x,y,u,w);
        stops.forEach(([s,k])=>g.addColorStop(s,k));
        return g;
      };
      c.fillStyle='#070608';c.fillRect(0,0,1000,560);
      const f=404;
      const u=337+156*Math.sin(.48*t),z=923+139*Math.sin(.48*t+.65);
      c.fillStyle=v(0,f,0,560,[0,'#0d0b0d'],[.24,'#161418'],[1,'#070608']);
      c.fillRect(0,f,1000,560-f);
      for(let i=-15;i<=9;i++){
        const x=645+i*43+.068*i*i*i;
        const w=43+.068*(3*i*i+3*i+1);
        const a=Math.exp(-(((x-u)/124)**2))+.86*Math.exp(-(((x-z)/110)**2));
        const gap=w*.17;
        const y=203+115*Math.sin(t*.42-.005*x);
        const red=alpha=>'rgba(242,5,28,'+a*alpha+')';
        c.fillStyle=v(0,y-328,0,y+328,[0,'#140709'],[.5,'#590813'],[1,'#170507']);
        c.fillRect(x,0,w,f);
        c.fillStyle=v(0,y-320,0,y+320,[0,red(.08)],[.5,red(.96)],[1,red(.09)]);
        c.fillRect(x,0,gap+1,f);
        c.fillStyle=v(x+gap,0,x+w,0,[0,'#55555b'],[.035,'#323237'],[.09,'#1f1f23'],[.26,'#141416'],[.29,'#070708'],[1,'#101013']);
        c.fillRect(x+gap,0,w-gap+.4,f);
        c.fillStyle=v(x+gap,0,x+w,0,[0,red(.77)],[.11,red(.28)],[.3,red(.09)],[.36,red(.005)],[1,red(.06)]);
        c.fillRect(x+gap,0,w-gap,f);
        c.fillStyle=v(0,y-241,0,y+241,[0,'#010103aa'],[.5,'#0101030b'],[1,'#010103b5']);
        c.fillRect(x,0,w+.5,f);
        c.save();c.translate(x,f);c.transform(1,0,(x-645)/658,1,0,0);
        c.fillStyle=v(0,0,0,135,[0,red(.29)],[.22,red(.1)],[1,red(0)]);
        c.beginPath();c.moveTo(0,0);c.lineTo(gap+3,0);c.lineTo(gap+24,135);c.lineTo(-22,135);c.closePath();c.fill();
        c.restore();
      }
      for(const [i,x] of [u,z].entries()){
        c.save();c.translate(x,249+57*Math.sin(.49*t+2.3*i));c.scale(235,350);
        const h=c.createRadialGradient(0,0,0,0,0,1);
        h.addColorStop(0,'#db051927');h.addColorStop(1,'#b0001200');
        c.fillStyle=h;c.fillRect(-1,-1,2,2);c.restore();
      }
      c.fillStyle=v(0,0,0,560,[0,'#04040785'],[.48,'#04040700'],[.75,'#04040735'],[1,'#04040778']);
      c.fillRect(0,0,1000,560);
      c.restore();
    }


    function asfalto(c,t){
      c.save();
      const H=331,pi=Math.PI,red='255,12,38',silver='208,213,222';
      let seed=7241;
      function rand(){seed=seed*16807%2147483647;return seed/2147483647}
      function glow(x,y,w,h,col,a){
        c.save();c.translate(x,y);c.scale(w,h);
        const g=c.createRadialGradient(0,0,0,0,0,1);
        g.addColorStop(0,'rgba('+col+','+a+')');
        g.addColorStop(.38,'rgba('+col+','+a*.37+')');
        g.addColorStop(1,'rgba('+col+',0)');
        c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
      }
      const sky=c.createLinearGradient(0,0,0,H);
      sky.addColorStop(0,'#040406');sky.addColorStop(.62,'#100c10');sky.addColorStop(1,'#24191c');
      c.fillStyle=sky;c.fillRect(0,0,1000,H+1);
      glow(635,265,424,231,silver,.085);
      for(let x=6;x<=1070;x+=47+rand()*80){
        const y=rand()*255-39;
        c.fillStyle='rgba(2,2,4,'+(.15+rand()*.35)+')';
        c.fillRect(x,y,35+rand()*92,H-y);
      }
      glow(416,270,224,221,red,.26);
      glow(930,302,170,255,red,.29);
      glow(610,320,420,42,silver,.09);
      const floor=c.createLinearGradient(0,H,0,560);
      floor.addColorStop(0,'#271a1e');floor.addColorStop(.14,'#131316');
      floor.addColorStop(.63,'#0d0c0e');floor.addColorStop(1,'#050508');
      c.fillStyle=floor;c.fillRect(0,H,1000,560-H);
      function bokeh(x,y,r,col,a){
        glow(x,y,5*r,5*r,col,.46*a);
        const g=c.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0,'rgba('+col+','+a*.85+')');
        g.addColorStop(.75,'rgba('+col+','+a+')');
        g.addColorStop(1,'rgba('+col+',0)');
        c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
      }
      for(let i=0;i<32;i++){
        const x=rand()*1080,y=250+rand()*69;
        bokeh(x,y,2+rand()*9,i%5?red:silver,.06+rand()*.24)
      }
      for(const [x,y,r,a,col] of [[204,177,20,.4,red],[316,263,11,.35,silver],
        [410,227,12,.64,red],[443,227,12,.76,red],[490,285,5,.48,silver],
        [556,252,8,.25,red],[769,213,9,.23,silver],[857,296,8,.67,red],
        [904,165,11,.44,silver],[933,248,16,.64,red],[977,248,16,.7,red]]){
        const power=a*(.91+.09*Math.cos(x+t*1.33));
        bokeh(x,y,r,col,power);
        glow(x,300,r*2.5,H-y,col,power*.15);
        glow(x,H+64,r*4.7,210,col,power*.34);
        glow(x,H+44,r*1.6,192,col,power*.32);
        c.fillStyle=col===red?'#ff1931':'#d1d0d5';
        for(let k=0;k<80;k++){
          const d=rand(),yy=H+230*d,dx=(rand()+rand()-1)*(r*4+46*d);
          const w=(2+rand()*22)*(.38+d);
          c.globalAlpha=power*(.08+rand()*.36)*(1-.83*d)*(.72+.28*Math.sin(t*2.3+yy*.57));
          c.fillRect(x+dx-w*.5+Math.sin(yy+t*1.7)*1.8,yy,w,.5+rand()*1.7)
        }
        c.globalAlpha=1
      }
      c.fillStyle='#070709';
      for(let i=0;i<760;i++){
        const d=rand();
        c.globalAlpha=.11+.45*rand();
        c.fillRect(rand()*1070-70,H+227*d,rand()*(21+64*d),.5+rand()*d*3)
      }
      c.lineWidth=.92;
      for(let i=0;i<35;i++){
        const p=(t*(.5+rand()*.29)+rand())%1;
        const x=rand()*1030,y=H+rand()*221,r=1+p*(9+(y-H)*.09);
        c.strokeStyle=i%3?'#f63a4e':'#cac8cd';c.globalAlpha=Math.pow(1-p,2)*.4;
        c.beginPath();c.ellipse(x,y,r,r*.132,0,0,2*pi);c.stroke()
      }
      for(let i=0;i<169;i++){
        const z=rand(),y=(rand()*655+t*(69+125*z))%655-46;
        const x=rand()*1180-42-y*.21,l=5+z*z*23;
        c.globalAlpha=(.045+.16*rand())*(y>H?.48:1);
        c.strokeStyle=i%4?'#fa6370':'#dddde2';c.lineWidth=.4+z*.84;
        c.beginPath();c.moveTo(x,y);c.lineTo(x-l*.21,y+l);c.stroke()
      }
      c.restore()
    }


    return {
      'box-grafite': cena(boxGrafite),
      'tunel-rubi': cena(portal),
      asfalto: cena(asfalto),
      'carbono-rubi': cena(carbono),
      laminas: cena(laminas),
      espelho: cena(espelho),
    };
  })();

  // Desenhos de vidro, agrupados por família de materiais.
  const vidro = (() => {
    const scenes = {};
    (()=>{
     const {PI,sin,cos,min,max}=Math;
     const g=(c,x,y,u,v,colors)=>{
       const m=c.createLinearGradient(x,y,u,v);
       colors.forEach((s,i)=>m.addColorStop(i/(colors.length-1),s));return m;
     };
     function box(c,col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h)}
     function light(c,x,y,w,h,col){
       c.save();c.translate(x,y);c.scale(w,h);
       const gg=c.createRadialGradient(0,0,0,0,0,1);gg.addColorStop(0,col);gg.addColorStop(1,col.slice(0,7)+'00');box(c,gg,-1,-1,2,2);c.restore();
     }
     function line(c,col,size,x,y,a,b){c.strokeStyle=col;c.lineWidth=size;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()}
     function oval(c,col,x,y,w,h,border,size=1){
       c.beginPath();c.ellipse(x,y,w,h,0,0,2*PI);c.fillStyle=col;c.fill();
       if(border){c.strokeStyle=border;c.lineWidth=size;c.stroke()}
     }
     function tex(c,w,h){
       const a=document.createElement('canvas');a.width=a.height=128;
       const b=a.getContext('2d'),data=b.createImageData(128,128);let seed=48;
       for(let k=0;k<data.data.length;k+=4){seed=(Math.imul(seed,16807)+57)>>>0;data.data[k]=data.data[k+1]=data.data[k+2]=seed&2048?0:250;data.data[k+3]=seed%19}
       b.putImageData(data,0,0);box(c,c.createPattern(a,'repeat'),0,0,w,h);
     }
     function tag(c,text,x,y,width,size,col){
      c.save();c.fillStyle=col;c.font='italic 900 '+size+'px Velo,Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(text,x,y,width);c.restore()
     }
     scenes.farois=(c,w,h,{x,y,r,thin})=>{
       const d=min(.317*w,2.06*r),R=min(.136*w,.78*r),Y=y-.155*r,F=Y+R*1.08;
       const group=(a,s)=>{a.translate(x+s*d,Y);a.scale(s*R/100,R/100)};
       const chrome=g0=>{
        const grad=g0.createConicGradient?.(-.64,0,0)||g0.createLinearGradient(-94,-94,94,94);
        const colors=['#a23643','#391d26','#110a12','#f1d3da','#843044','#14080b','#582628','#ffd4c9','#0c0711','#590716','#f8677b','#f1e6dd','#332231','#10040b','#d21130','#a23643'];
        colors.forEach((s,i)=>grad.addColorStop(i/(colors.length-1),s));return grad
       };
       const arc=(a,l,u,v,col,n)=>{
         a.beginPath();a.arc(0,0,l,u,v);a.lineWidth=n;a.strokeStyle=col;a.stroke()
       };
       const circle=(a,l,col,b,size=1)=>oval(a,col,0,0,l,l,b,size);
       box(c,g(c,0,0,0,F,['#040406','#120913','#310714','#770015']),0,0,w,h);
       light(c,x,y,r*2.57,r*1.42,'#ff1133e5');
       light(c,x,F,2.7*r,.71*r,'#ff8472ae');
       for(const s of [-1,1]){
         const lx=x+s*d;
         light(c,lx,Y,1.83*R,1.84*R,'#ff0428a9');
         c.save();group(c,s);
         const metal=chrome(c);
         const ring=g(c,-19,-94,21,96,['#f7676a','#32121f','#060509','#524755','#120f17','#32040e','#fc0d2b']);
         circle(c,103,'#060308',ring,3);
         circle(c,99,metal,'#050209',2);
         circle(c,94,'#12080d','#642734',1);
         for(let k=0;k<54;k++)arc(c,90,k*PI/27,k*PI/27+.085,k%3===0?'#a34953':'#592933',4);
         circle(c,85,metal,'#040304',2.6);
         circle(c,81,'#08070b','#ffbfc973',1);
         circle(c,74,'#36060d','#5d0318',8);
         circle(c,66,'#000107',metal,1.8);
         for(let k=0;k<18;k++){
           c.save();c.rotate(k*PI/9);
           const gl=g(c,-8,-63,8,-39,['#230e16','#8f7880','#1c141e','#413240','#070609']);
           c.beginPath();c.moveTo(-10.5,-62);c.lineTo(10.5,-62);c.lineTo(5,-39);c.lineTo(-6,-39);c.closePath();
           c.fillStyle=gl;c.fill();c.restore();
         }
         circle(c,47,'#190910',metal,4);circle(c,42,'#09050f',ring,2);
         const lens=c.createRadialGradient(-5,7,1,0,0,39);
         ['#fffcfa','#cbe9ff','#7f97b6','#2d3544','#090d19','#49566e','#090811'].forEach((v,i)=>lens.addColorStop(i/6,v));
         circle(c,39,lens,'#f1e1e162',1);circle(c,32,'#10111a6c','#cad7ed70',1);
         oval(c,'#f2f6ff61',-6,-19,23,8);
         oval(c,'#fff6f160',-13,-22,12,2);
         arc(c,34,1.06,2.22,'#fff0f0ba',1.4);
         for(let k=0;k<3;k++)arc(c,74,PI*(.48+k*.68),PI*(1.12+k*.68),'#dc0426',8);
         c.restore();
       }
       box(c,g(c,0,F,0,h,['#300811','#11090e','#060507','#08070c']),0,F,w,h-F);
       light(c,x,F,r*2.8,.24*r,'#f7163e9c');
       for(const s of [-1,1]){
         const a=x+s*d;
         light(c,a,F,.94*R,1.44*R,'#fd0c26a8');
         light(c,a,F,.92*R,.028*R,'#ffab8fed');
         for(const k of [-1,1])light(c,a+k*R*.61,F+.41*R,.22*R,1.07*R,'#f70b235c');
       }
       tex(c,w,h);
       return(a,t)=>{
         const p=.5+.5*sin(t*1.67),v=.5+.5*sin(t*1.67-1.5);
         for(const s of [-1,1]){
           a.save();group(a,s);a.globalCompositeOperation='screen';
           a.save();a.rotate(-t*.74);
           light(a,98,0,8,39,'#ffefdea5');light(a,-96,0,7,42,'#fe485480');a.restore();
           for(let k=0;k<3;k++){
            const u=(.48+k*.68)*PI,z=u+.64*PI;
            arc(a,74,u,z,'#fa001a3e',19);
            arc(a,74,u,z,'#ff2e3986',5);
            for(let i=0;i<14;i++){
             const m=u+.144*i;
             a.globalAlpha=.26+.74*min(1,max(0,1.38+cos(t*1.67-m*2+.22)));
             arc(a,74,m,m+.113,'#ff9b8c',4);
             arc(a,74,m,m+.113,'#fff3d9',1.9);
            }
           }
           a.globalAlpha=.36+.52*p;
           light(a,0,1,79,79,'#d9ecffaf');light(a,0,0,28,28,'#fff7f2fa');
           light(a,0,0,160,5.4,'#ebeeffbc');light(a,0,.2,74,1.9,'#f8f6fff9');
           a.globalAlpha=.15+.62*v;
           light(a,0,-71,98,14,'#ff375aac');a.restore();
           a.save();a.globalAlpha=.35+.47*p;
           light(a,x+s*d,F+.18*R,.28*R,.93*R,'#ccd5ef66');
           light(a,x+s*d,F+.14*R,.64*R,.04*R,'#ffdbd590');a.restore();
         }
       };
     };
     scenes.setas=(c,w,h,{x,y,r,thin})=>{
       const f=y+.58*r,z=min(r,w*(thin?.347:.209));
       box(c,g(c,x,0,x,f,['#090809','#211e24','#39131e','#600016']),0,0,w,h);
       light(c,x,y-.1*r,r*2.32,r*1.44,'#de143281');
       const path=new Path2D('M0 0 L.64 -.9 H1.04 L.41 0 1.04 .90 H.64 Z');
       const tr=(a,i)=>{a.translate(x+(i*.55-1.64)*z,y-.34*r);a.scale(z,r)};
       const strip=(a,i,hot)=>{
         a.save();tr(a,i);
         const side=g(a,0,-.91,0,.91,['#170e10','#31121e','#7a525e','#16090f','#41232b','#161318']);
         const metal=g(a,0,-1,.13,.93,['#3f1e29','#9f949a','#fceae5','#6c3c4b','#eb7076','#7e0b20','#ae8c92','#370914']);
         a.lineJoin='round';
         if(!hot){
          a.save();a.translate(.06,.027);a.lineWidth=.041;a.strokeStyle='#050407';a.stroke(path);a.fillStyle=side;a.fill(path);a.restore();
          a.save();a.translate(.022,.013);a.lineWidth=.035;a.strokeStyle=side;a.stroke(path);a.fillStyle=side;a.fill(path);a.restore();
          a.strokeStyle=metal;a.lineWidth=.019;a.stroke(path);
         }
         const front=hot?['#fa8b77','#fb092e','#ff243b','#ffb8a2','#ff2346','#d80722','#ff1736']:['#310411','#bb051e','#690619','#240813','#9c0e24','#410211','#16070c'];
         a.fillStyle=g(a,0,-.93,0,.96,front);a.fill(path);
         a.save();a.clip(path);
         box(a,'#0403082c',0,0,1.2,1);
         line(a,hot?'#ffefe9b5':'#ff82867a',.018,.048,0,.685,-.9);
         line(a,hot?'#ffedd485':'#ee586166',.008,.048,0,.685,.90);
         line(a,hot?'#fffcec88':'#f67c842b',.11,0,-.31,1,-.65);
         line(a,hot?'#ffe4d891':'#f6798630',.017,0,-.22,1,-.56);
         a.restore();a.restore();
       };
       for(let i=0;i<4;i++)strip(c,i,false);
       box(c,g(c,0,f,0,h,['#260c13','#10070b','#050508','#060509']),0,f,w,h-f);
       for(let i=0;i<4;i++){
         const xx=x+(i*.55-.79)*z;
         light(c,xx,f,.45*z,.7*r,'#e60a2861');
         line(c,'#ba374a44',1,xx,f,xx+.64*r,h);
       }
       light(c,x,f,2*r,.013*r,'#ffd1cecc');tex(c,w,h);
       return(a,t)=>{
         for(let i=0;i<4;i++){
           const energy=(.5+.5*cos(t*2.24+i*1.137))**2;
           a.save();a.globalAlpha=.16+.84*energy;
           strip(a,i,true);
           const xx=x+(i*.55-.79)*z;
           light(a,xx,f,.57*r,.44*r,'#ff0d27cb');light(a,xx,f,.25*r,.027*r,'#fff1c4cb');
           light(a,xx-.82*z,y-.34*r,.26*r,.08*r,'#ffd5caad');
           a.restore();
         }
       };
     };
     const goldFoil=['#bc6a09','#fff8d9','#ffb625','#ffec91','#bc5003','#fff384','#ffd02a'];
     function star(a,x,y,z,angle){
       a.save();a.translate(x,y);a.rotate(angle);a.scale(z,z);
       light(a,0,0,1.72,1.72,'#ffcb3690');
       a.beginPath();a.moveTo(0,-1.24);
       a.quadraticCurveTo(.035,-.06,1,0);a.quadraticCurveTo(.035,.06,0,1.24);
       a.quadraticCurveTo(-.035,.06,-1,0);a.quadraticCurveTo(-.035,-.06,0,-1.24);
       a.fillStyle='#fffff5';a.fill();a.restore();
     }
     function plate(a,t,x,y,unit){
       a.save();a.translate(x,y+unit*.012*sin(t*1.62));a.rotate(-.115+.015*sin(t*1.44));
       a.scale(unit/240,unit/240);
       light(a,0,0,189,122,'#fa60009d');
       const frame=(u,v,W,H,bg,edge,lineWidth=1,rr=15)=>{
         a.beginPath();a.roundRect(u,v,W,H,rr);
         a.fillStyle=bg;a.fill();
         if(edge){a.strokeStyle=edge;a.lineWidth=lineWidth;a.stroke()}
       };
       const rim=g(a,-108,-68,110,78,goldFoil);
       frame(-119,-62,242,143,'#3a0c04','#240a04',2,21);
       frame(-120,-67,242,144,g(a,-120,0,122,0,['#683208','#e6a126','#683504','#de8317','#a94e00','#fbb51a','#691901']),'#ffbf45',1.5,21);
       frame(-120,-71,240,144,g(a,0,-71,0,73,['#fffce5','#ffb826','#db7500','#ffdf39']),rim,3,21);
       frame(-115,-66,230,134,g(a,-88,-70,78,64,['#7d2704','#251508','#7e3406','#2b0f04']),'#502301',1,17);
       frame(-102,-53,204,108,g(a,-20,-56,16,56,['#2a1917','#0e090f','#1d0f12','#07080c']),rim,2,8);
       a.save();a.clip();
       const p=195*sin(.92*t-1.3);
       box(a,g(a,p-60,0,p+23,30,['#ffecb200','#ffecd536','#fffffa00']),-120,-62,241,132);
       a.restore();
       const dots=[];
       for(let j=0;j<13;j++)dots.push([-96+j*16,-59.5]);
       for(let j=0;j<7;j++)dots.push([108,-47+j*16]);
       for(let j=0;j<13;j++)dots.push([96-j*16,60]);
       for(let j=0;j<7;j++)dots.push([-108,49-j*16]);
       for(let i=0;i<dots.length;i++){
         const [u,v]=dots[i],q=.5+.5*sin(t*4.65-i*PI/4);
         a.save();a.globalAlpha=.52+.48*q;
         oval(a,'#fffece',u,v,3.1,3.1,'#ffbd00',1.3);
         if(q>.52)light(a,u,v,10,10,'#ffffc7e2');
         a.restore();
       }
       tag(a,'OFERTA',-1,-12,177,62,'#942e06');
       tag(a,'OFERTA',-1,-16,177,62,g(a,0,-45,0,7,['#ffffff','#fffde9','#ffeab6']));
       tag(a,'RELÂMPAGO',-1,29,178,35,'#6d2803');
       tag(a,'RELÂMPAGO',-1,27,178,35,g(a,1,10,-2,40,['#fff3b5','#ffde3a','#ffaa03']));
       star(a,105,-62,12+6*cos(2.55*t),.19);
       star(a,-113,53,9+5*sin(2.55*t),-.17);
       a.restore();
     }
     scenes.ouro=(c,w,h,{x,y,r,thin,promoHero})=>{
       const f=y+.53*r,px=x-.49*r,py=y-.28*r;
       const bolt=new Path2D('M.01 -1.03 L.77 -1.03 L.16 -.22 L.73 -.22 L-.77 1.05 L-.25 .11 L-.93 .11 Z');
       const gold=['#8d4803','#fff2a1','#a94b03','#ffc449','#fff3b1','#844510','#d3921e','#fff6c1','#8b500e'];
       const lit=['#fea811','#fff5b3','#ffc837','#ed8606','#ffcb37','#fffbba','#d27a04'];
       const stage=min(w*(thin?.45:.25),r*1.25),z=min(r,w*(thin?.334:.235));
       const tr=a=>{a.translate(px,py);a.scale(z,z);a.transform(1,-.04,-.11,1,0,0)};
       box(c,g(c,0,0,0,h,['#08070b','#1a0e12','#660719','#250611','#10090b']),0,0,w,h);
       light(c,x+.31*r,y,1.96*r,1.7*r,'#f50325ed');
       light(c,x-.62*r,y-.27*r,1.4*r,1.29*r,'#ff900477');
       c.save();c.translate(px,py);c.rotate(-.67);
       for(let j=-3;j<=3;j++){
         const v=j*r*.79;
         box(c,g(c,0,v,0,v+.79*r,['#0000005c','#07060a44','#40201a00','#fff9ec10']),-2*w,v,4*w,.79*r);
         line(c,'#f49b6b33',1.1,-2*w,v,2*w,v)
       }
       c.restore();
       c.save();tr(c);c.lineJoin='round';
       for(let j=19;j>=0;j--){
         c.save();c.translate(j*.0078,j*.006);
         const side=g(c,.14,-1,-.11,.92,gold);
         c.strokeStyle=side;c.lineWidth=.042;c.stroke(bolt);
         c.fillStyle=j===0?'#884707':side;c.fill(bolt);c.restore();
       }
       c.strokeStyle=g(c,.37,-1.1,-.64,1.03,['#fef7cd','#fffceb','#f5a703','#fff4c6','#ffbe00']);c.lineWidth=.024;c.stroke(bolt);
       c.fillStyle=g(c,-.68,-.94,.23,.53,lit);c.fill(bolt);
       c.save();c.clip(bolt);
       c.rotate(-.53);
       box(c,'#fffce67f',-2,-.66,4,.12);
       box(c,'#ffffe6ac',-2,-.51,4,.011);
       box(c,'#b562014c',-2,.13,4,.35);
       c.restore();c.restore();
       box(c,g(c,0,f,0,h,['#320e0c','#170a0e','#0b0809','#060609']),0,f,w,h-f);
       light(c,x-.69*r,f,r*1.28,r*.37,'#ff971565');light(c,x+.96*r,f,r,r*.47,'#ff1a31d7');
       const base=y+.49*r;
       const edge=g(c,x-stage,0,x+stage,0,gold);
       const gloss=g(c,x-stage,0,x+stage,0,['#190f09','#835427','#262120','#120908','#221916','#120b0a','#3a2718','#160c0a','#684228','#0d0504']);
       oval(c,'#060209',x,base+r*.119,stage*1.05,.51*r);
       oval(c,gloss,x,base+r*.102,stage,.51*r,edge,1.2);
       box(c,gloss,x-stage,base,stage*2,r*.105);
       oval(c,'#100c0b',x,base+.055*r,stage,.51*r,edge,.023*r);
       oval(c,g(c,0,base-.2*r,0,base+.2*r,['#492419','#261516','#141114','#080708']),x,base,stage,.51*r,edge,.009*r);
       oval(c,'#130e1188',x,base,stage*.95,.47*r,'#fff1ae36',.9);
       light(c,x-.6*r,base-.095*r,.61*r,.13*r,'#ffad2845');
       light(c,x+.4*r,base-.15*r,.81*r,.092*r,'#fc172576');
       contato(c,x,y,r);tex(c,w,h);
       return(a,t)=>{
         const phase=sin(t*.88-1.4),p=phase*1.31;
         a.save();tr(a);a.clip(bolt);
         const shine=g(a,p-.33,-.6,p+.33,-.27,['#fff4ce00','#fffbdc2b','#fffefa9c','#ffffefe3','#fdf7dd10','#fffea900']);
         box(a,shine,-2,-2,4,4);a.restore();
         const xp=x+phase*stage,yp=base+.055*r+.51*r*Math.sqrt(max(0,1-phase*phase));
         light(a,xp,yp,r*.44,r*.045,'#fffbbbba');
         light(a,xp,yp,r*.18,r*.01,'#ffffff');
         light(a,xp,yp+.037*r,r*.23,r*.24,'#ffd34049');
         for(let k=0;k<14;k++){
           const part=(t*.097+k*.267)%1;
           a.save();a.globalAlpha=sin(PI*part)**2;
           const xx=x+1.32*r*sin(k*117.26+t*.06),yy=f-part*1.84*r;
           const l=(k%3===0?.019:.011)*r;
           a.translate(xx,yy);a.rotate(k*12+t*.7);
           light(a,0,0,l*3,l*3,'#ffbd3e99');box(a,'#ffeaaf',-l*.52,-l,l*.6,2*l);
           a.restore();
         }
         if(promoHero){
           const end=(thin?w:w*.565)-x-6, W=min(r*.84,(end-r*.54)*.91);
           plate(a,t,x+min(end-.552*W,r*.68+.5*W),y-.68*r,W);
         }
       };
     };
     
     function contato(c,x,y,r){
       light(c,x,y+.51*r,.94*r,.39*r,'#000000b0');
       light(c,x-.42*r,y+.83*r,.35*r,.066*r,'#000000e5');
       light(c,x+.43*r,y+.14*r,.34*r,.061*r,'#000000db');
     }
     for(const tipo of ['podio','portal','pulso','sol','cromo','cofre']){
       scenes[tipo]=(c,w,h,{x,y,r,thin,promoHero})=>{
         const arco=tipo==='portal', rubi=tipo==='podio';
         const sol=tipo==='sol', cromo=tipo==='cromo', cofre=tipo==='cofre';
         const novo=sol||cromo||cofre;
         const cor=sol?'#ee1537':cromo?'#c3d3ea':cofre?'#efad3b':arco?'#ffbd49':rubi?'#ff1643':'#ff5425';
         const b=min(r*1.23,w*(thin?.46:.255)),base=y+.49*r;
         box(c,g(c,0,0,0,h,['#07060a',novo?'#101014':'#3c0713','#080608']),0,0,w,h);
         light(c,x,y,r*1.7,r*1.52,cor+'85');
         const metal=g(c,x-b,0,x+b,0,cromo?['#303540','#eefaff','#4b5364','#fff','#2d3643']:['#590917',cor,'#fff6bd','#ae521d',cor,'#ffeac4']);
         if(sol){
           oval(c,g(c,0,y-1.32*r,0,y,['#ff8750','#ec1532','#71011e']),x,y-.48*r,.84*r,.84*r);
           for(let i=0;i<9;i++)box(c,'#0c090d',x-r,y-r*.63+i*r*.079,2*r,r*(.007+i*.006));
         }else if(cromo){
           c.save();c.translate(x,y);c.rotate(.27);
           for(let i=-8;i<=8;i++){
             const u=i*.24*r;
             box(c,g(c,u,0,u+.24*r,0,['#060708','#252833','#626875','#111218']),u,-3*r,.24*r,5*r);
             if(i%4===0)box(c,'#ff2742',u,-3*r,.014*r,5*r);
           }
           c.restore();
         }else if(cofre){
           for(let i=-4;i<=4;i++){
             const u=x+i*.48*r;
             box(c,g(c,0,y-1.8*r,0,y,['#0000','#ffb84280','#fff3ae']),u,0,.005*r,y);
             light(c,u,y,.28*r,.87*r,'#ffb52570');
           }
         }else if(arco){
           for(const k of [1.14,1.09,.98,.96])
             oval(c,'transparent',x,y,r*k,r*k,metal,r*(k===.98?.036:.006));
         }else if(rubi){
           for(let i=-7;i<=7;i++){
             const u=x+i*r*.28,v=y-r*(1.28-.16*Math.abs(i));
             box(c,g(c,u,0,u+.28*r,0,['#200312','#910622','#380314']),u,v,.28*r,h);
             box(c,metal,u,v,.28*r,.012*r);
             box(c,'#ff456a',u,v,.006*r,r*1.5);
           }
         }else{
           for(let i=-30;i<=30;i++){
             const u=x+i*r*.085;
             const d=r*(.09+.68*Math.pow(Math.cos(i*.27),4)+.21*Math.sin(i*3)**2);
             box(c,g(c,0,y-d,0,y+d,['#ff182000','#ff1727','#fff4ac','#ff1727','#ff182000']),u,y-d,.022*r,d*2);
           }
         }
         box(c,g(c,0,y,0,h,['#160810','#060509']),0,y,w,h-y);
         light(c,x,y+.43*r,1.7*r,.64*r,cor+'99');
         for(const dy of [.072,.04,0])
           oval(c,g(c,0,y,0,y+r,[novo?'#26252a':'#491320','#170d15','#060507']),x,base+dy*r,b,.51*r,metal,.01*r);
         contato(c,x,y,r);tex(c,w,h);
         if(promoHero){
           c.save();c.translate(thin?w*.825:x-.85*r,y-.57*r);c.rotate(-.1);
           const z=min(.31*r,w*.143);
           box(c,'#170709',-z,-z*.32,2*z,.64*z);
           c.strokeStyle='#ffd576';c.lineWidth=z*.026;c.strokeRect(-z,-z*.32,2*z,.64*z);
           c.fillStyle='#fff1ad';c.textAlign='center';c.textBaseline='middle';
           c.font='900 '+z*.4+'px Arial';c.fillText('OFERTA',0,0);
           c.restore();
         }
         return(a,t)=>{
           const p=Math.sin(t*.92);
           if(cofre){
             for(let i=0;i<32;i++){
               const q=(i*.618+t*(.08+i%4*.023))%1;
               const u=x+r*1.33*Math.sin(i*32.12),v=y-r*(1-q)*1.65;
               light(a,u,v,r*.02,r*.044,'#ffe99fbb');
             }
           }
           if(sol)light(a,x+p*r*.78,y-.62*r,.45*r,.019*r,'#fff0b2cb');
           if(cromo)light(a,x+p*b,y-.56*r,.09*r,.87*r,'#ffffff80');
           light(a,x+p*b,base+.51*r*Math.sqrt(max(0,1-p*p)),.35*r,.04*r,'#fff4bcdd');
           light(a,x+p*r,y-(arco?Math.abs(Math.cos(t*.92)):.45)*r,.39*r,arco?.22*r:.64*r,cor+'92');
         };
       };
     }
     scenes.etiqueta=(c,w,h,{x,y,r,thin,promoHero})=>{
       const f=y+.535*r,z=min(r*.85,(w-x)*.51),cx=x+min((w-x)-.69*z,1.03*r),cy=y-.963*r;
       const ticket=new Path2D('M-.069 -.018 Q0 -.057 .069 -.018 L.43 .17 Q.48 .2 .48 .26 L.48 1.095 Q.48 1.175 .4 1.175 H-.40 Q-.48 1.175 -.48 1.095 V.26 Q-.48 .2 -.43 .17Z');
       box(c,g(c,0,0,0,f,['#09060a','#24070f','#88011a','#430818']),0,0,w,h);
       light(c,cx,y,1.51*r,1.85*r,'#fb0d30ed');
       light(c,x-.48*r,f-.28*r,1.49*r,1.34*r,'#ff725584');
       c.save();c.translate(x+.61*r,y-.21*r);
       for(let k=0;k<23;k++){
        c.rotate(PI*2/23);
        c.beginPath();c.moveTo(0,0);c.lineTo(r*2.74,-r*(.08+.17*sin(k*38)**2));c.lineTo(r*2.74,r*.12);c.closePath();
        c.fillStyle=g(c,0,0,2.55*r,0,['#ffcd7b37','#ff39451a','#ea022000']);c.fill();
       }
       c.restore();
       box(c,g(c,0,f,0,h,['#5b0114','#2f030f','#12070b','#09070c','#080709']),0,f,w,h-f);
       light(c,x+.54*z,f,.78*r,.59*r,'#fe1743bd');
       light(c,x,f,r*1.91,r*.025,'#ff998299');
       const base=y+.49*r,b=min(1.18*r,(w-x)*.85);
       const rim=g(c,x-b,0,x+b,0,['#7c0320','#ffc8be','#ff112b','#ff8696','#ff2636','#f70e28','#fff4a2','#f70a23']);
       oval(c,'#070105ad',x,base+.093*r,b*1.02,.51*r);
       for(let j=6;j>=1;j--)oval(c,'#33030b',x,base+j*r*.011,b,.51*r,rim,r*.009);
       oval(c,g(c,0,base-.23*r,0,base+.51*r,['#820417','#310a0d','#1d060e','#2b0816']),x,base,b,.51*r,rim,r*.014);
       oval(c,'#02050a44',x,base,b*.94,r*.47,'#ffb5b0c5',.85);
       light(c,x+.43*r,base-.12*r,b*.41,r*.144,'#ff032487');
       contato(c,x,y,r);tex(c,w,h);
       return(a,t)=>{
        const q=sin(t*1.68),u=cx+.047*z*q,v=cy+.009*r*cos(t*1.68);
        const p=sin(1.36*t);
        light(a,x+b*p,base+.034*r+.51*r*Math.sqrt(max(0,1-p*p)),b*.36,.041*r,'#ffcec0c2');
        light(a,u,f+.11*r,.53*r,.56*r,'#ff263667');
        if(!promoHero)return;
        for(let k=1;k<=18;k++){
          const f1=(k*.49+.083*t)%1,ang=k*3.731;
          const ex=u+cos(ang)*(.41+f1*.82)*z,ey=v+.49*z+sin(ang)*(.52+f1*.88)*z;
          a.save();a.globalAlpha=sin(f1*PI)**2;
          if(k%4===0)star(a,ex,ey,.055*z,.29*t);
          else{
            a.translate(ex,ey);a.rotate(t*.84+k*.68);
            box(a,k%3?'#ffcf5f':'#ff9797',0,0,z*.021,z*.069);
            line(a,'#fff2a9cc',.005*z,0,0,0,z*.061);
          }
          a.restore();
        }
        a.save();a.translate(u,v);a.scale(z,z);a.rotate(-.131-.046*q);
        a.lineJoin='round';
        light(a,0,.54,.95,.86,'#f90c1aaf');
        const gold=g(a,-.37,0,.36,1.18,goldFoil);
        for(let j=7;j>=0;j--){
         a.save();a.translate(.0034*j,.0063*j);
         a.lineWidth=.046;a.strokeStyle=j?g(a,-.1,0,.11,1.17,['#b15304','#ffe271','#7e2903','#ae5709','#5a0f04','#a35f0c','#6b2807']):gold;
         a.stroke(ticket);a.fillStyle='#a50719';a.fill(ticket);a.restore();
        }
        a.fillStyle=g(a,-.56,0,.45,1.02,['#cb0016','#ff4052','#fc0624','#d00021','#fc0e28','#9a0015']);a.fill(ticket);
        a.save();a.clip(ticket);
        a.save();a.rotate(-.32);
        const phase=.49+1.25*sin(t*1.16);
        box(a,g(a,0,phase-.30,0,phase+.19,['#fff0ef00','#fff9f44b','#fffbef0b','#fff9e600']),-2,-2,4,4);a.restore();
        box(a,'#a00319a2',-.49,.76,1,.44);
        a.save();a.translate(0,.565);a.scale(.945,.953);a.translate(0,-.565);
        a.strokeStyle='#ffbda6a1';a.lineWidth=.008;a.stroke(ticket);a.restore();a.restore();
        oval(a,'#6c0314',0,.128,.083,.083,'#ffc073',.008);oval(a,gold,0,.123,.076,.076);
        oval(a,'#260f18',0,.123,.046,.046,'#752505',.011);
        a.save();a.translate(0,.123);a.rotate(.131+.086*q);
        line(a,'#150407',.034,0,.007,0,-4);
        line(a,'#cf7a19',.02,0,.002,0,-4);
        line(a,'#fff7a6',.007,-.005,-.003,-.005,-4);a.restore();
        a.save();a.scale(.005,.005);
        tag(a,'OFERTA',0,95,172,66,'#800310');tag(a,'OFERTA',0,91,172,66,'#b3141c');
        tag(a,'OFERTA',0,89,172,66,g(a,0,61,0,116,['#fffbf2','#ffffff','#ffe7bd']));
        for(const s of [-1,1]){
          line(a,'#ffdc76',2,s*22,131,s*70,131);
          line(a,'#ff7b5c',1,s*28,136,s*65,136);
        }
        a.fillStyle='#ffe45e';a.fill(new Path2D('M-3 119 H10 L3 129 H11 L-9 145 L-3 134 H-11Z'));
        a.setLineDash([4,3]);line(a,'#ffd4c3ae',1,-94,153,94,153);a.setLineDash([]);
        for(let i=0;i<51;i++)box(a,'#fff1d7',-76+i*3,171,i%7===0||i%3===0?2.45:1,33+(i<2||i>48?6:0));
        a.restore();
        star(a,.468,.27,.085+.036*p,.14);
        star(a,-.48,.705,.052+.023*q,-.23);
        a.restore();
       };
     };

     scenes.emblema=(c,w,h,{x,y,r,brand,thin})=>{
       const f=y+.42*r;
       box(c,g(c,w,0,w,h,['#11080f','#210716','#790c24','#110915','#07070a']),0,0,w,h);
       light(c,x,y,2.38*r,1.7*r,'#f11838d9');light(c,x,f,r*1.8,r*.42,'#ff757887');
       const logo=new Path2D('M-.24 -1.10 L.51 -1.10 L.15 -.25 L.58 -.25 L-.27 1.04 L-.1 .15 L-.63 .15 Z');
       const bolt=(a,p,s,z)=>{
         a.save();a.translate(x+p*r,y-r*.235);a.scale(z*r*1.05,z*r*.92);a.transform(1,.04,-.13,1,0,0);
         a.lineJoin='round';
         for(let i=12;i>=0;i--){
           a.save();a.translate(.008*i,.009*i);
           const col=s?['#4e0f22','#ff4963','#740115','#f41228','#800619','#e82a42','#590717']:['#080912','#afaeb1','#3b3940','#ffffff','#06030a'];
           a.fillStyle=g(a,0,-1.1,.25,1,col);a.fill(logo);
           a.strokeStyle=a.fillStyle;a.lineWidth=.024;a.stroke(logo);a.restore();
         }
         a.strokeStyle=g(a,0,-1,.4,.8,['#a59399','#fff','#f22b4c','#fff','#5a0d16']);a.lineWidth=.012;a.stroke(logo);
         a.fillStyle=g(a,-.7,-.45,.47,.76,s?['#f8364b','#ff0040','#b10020','#ff515a','#eb001e','#a9011c']:['#22161e','#645760','#24151b','#bbb5b9','#48393e']);
         a.fill(logo);
         a.save();a.clip(logo);a.rotate(-.38);box(a,'#fff1dd23',-1,-.67,2,.13);box(a,'#fae0e141',-1,-.49,2,.012);a.restore();
         a.restore();
       };
       bolt(c,.71,0,.77);bolt(c,-.53,1,1.18);
       box(c,g(c,0,f,0,h,['#440818','#150c11','#040406']),0,f,w,h-f);
       light(c,x-.5*r,f,r*1.42,r*.67,'#ff082c8b');light(c,x+.77*r,f,r*.73,r*.31,'#f9dded4c');
       line(c,'#fdbeba7f',1,0,f,w,f);
       for(const a of [-1,1]){
        const l=x+a*r*.61;
        line(c,'#ba203a7a',2,l,f,l+a*r*1.2,h);
       }
       c.save();c.translate(x+(thin?.98:1.12)*r,y-r*.1);c.rotate(-PI/2);
       tag(c,brand,0,0,r*1.3,r*.23,'#fee9e8c7');c.restore();tex(c,w,h);
       return(a,t)=>{
        const q=sin(t*.85),k=cos(t*.85);
        light(a,x-r*.55+r*q,f,1.02*r,.17*r,'#ff61707c');
        light(a,x+r*.84+.15*r*k,y+r*q*.59-.29*r,.18*r,.42*r,'#fff2e765');
        a.save();a.translate(x-.74*r,y-.38*r+.8*r*q);a.rotate(-.79);
        light(a,0,0,r*.71,r*.061,'#ffe6e884');light(a,0,0,r*.39,r*.023,'#ffbcaac5');a.restore();
       };
     };
    })();

    (()=>{
    const {sin,cos,PI,min,max}=Math,tau=2*PI;
    function stops(a,p){p.forEach((s,j)=>a.addColorStop(j/(p.length-1),s));return a}
    const grad=(b,x,y,u,v,...cols)=>stops(b.createLinearGradient(x,y,u,v),cols);
    const box=(b,x,y,w,h,col)=>{b.fillStyle=col;b.fillRect(x,y,w,h)};
    function light(b,x,y,w,h,col){
     b.save();b.translate(x,y);b.scale(w,h);
     box(b,-1,-1,2,2,stops(b.createRadialGradient(0,0,0,0,0,1),[col,col.slice(0,7)+'00']));b.restore()
    }
    function circle(b,r,fill,col,sw=1){
     b.beginPath();b.arc(0,0,r,0,tau);
     if(fill){b.fillStyle=fill;b.fill()}
     if(col){b.strokeStyle=col;b.lineWidth=sw;b.stroke()}
    }
    const steel=['#181718','#a99fa1','#faf9f6','#6d6566','#28262e','#0b090e','#6b2937','#ff928a','#4b3036','#19191d','#656067','#d7ced1','#5b555c','#201d24','#cb8b97','#4c2128','#181718'];
    const con=(c,start,cols)=>stops(c.createConicGradient?.(start,0,0)||c.createLinearGradient(-194,-194,194,194),cols);
    function power(c,w,col,y=0){
     c.save();c.translate(0,y);c.beginPath();c.arc(0,4,123,-.997,PI+.997);
     c.moveTo(0,-141);c.lineTo(0,-11);c.lineWidth=w;c.lineCap='round';c.strokeStyle=col;c.stroke();c.restore()
    }
    scenes.power=(c,w,h,{x,y,r,thin})=>{
     const R=min(.968*r,(thin?.308:.216)*w),S=R/220;
     const X=x+min(.68*r,(thin?.49:.295)*w-.88*R),Y=y-.348*r,F=Y+.986*R;
     const tf=a=>{a.translate(X,Y);a.rotate(.122);a.scale(.871*S,S)};
     box(c,0,0,w,h,grad(c,x,0,x,F,'#0b080c','#130a10','#45050f','#a0081d'));
     light(c,X,Y,R*2.52,R*1.8,'#fc123a');
     c.save();c.beginPath();c.rect(0,0,w,F);c.clip();
     c.translate(X,Y);c.transform(1,0,-.55,1,0,0);
     for(let i=-3;i<=3;i++){
      const p=i*R*1.725;
      box(c,p,-h,1.725*R,h*2,grad(c,p,0,p+1.725*R,0,'#14070a8b','#07091192','#280a1653','#ed062126'));
      box(c,p,-h,1,h*2,'#ffa09b31')
     }
     const p=-1.95*R;
     box(c,p,-h,.35*R,h*2,grad(c,p,0,p+.35*R,0,'#670319','#d60c2e','#4a020e'));
     box(c,p,-h,1.2,h*2,'#fe626eaa');c.restore();
     c.save();tf(c);
     for(let k=-34;k<=0;k+=2){
      c.save();c.translate(k,-k*.315);
      circle(c,220,grad(c,0,-220,0,220,'#ff7777','#94031a','#35030b','#0e080c','#0b0307','#b00820','#0e070b'));c.restore()
     }
     const edge=con(c,.26,steel),silver=con(c,1.02,steel);
     circle(c,221,'#200414',edge,3);
     circle(c,217,edge,'#13060c',3);
     for(let j=0;j<46;j++)circle(c,216-j*.466,null,j%2?'#ffffff2c':'#13010a2d',.34);
     circle(c,194,silver,'#100810',2);
     circle(c,190,'#090608','#211015',2);
     circle(c,183,'#360513','#f20a2f',2.6);
     circle(c,179,con(c,-.3,['#211c20','#39353a','#211b21','#110f12','#1d1920','#38373b','#1e171f','#201b22','#211c20']),silver,2);
     c.save();c.clip();
     for(let j=0;j<250;j++){
      circle(c,178-j*.71,null,j%2?'#ffffff0c':'#05020824',.4)
     }
     light(c,-102,-132,174,179,'#d5d8ee26');c.restore();
     power(c,60,'#090004',6);power(c,55,'#bea5aa',2);
     power(c,53,'#17030a',1);power(c,47,'#6f0211',3);
     power(c,43,grad(c,-145,-145,115,142,'#b10611','#fff1db','#e4173e','#9a011a','#fd1838','#ffcfc3'));
     power(c,39,grad(c,-89,-140,85,152,'#fc0b2b','#b00024','#940017','#ff1637'));
     c.restore();
     box(c,0,F,w,h-F,grad(c,0,F,0,h,'#410716','#170a10','#070609','#070506'));
     light(c,X,F,2.03*R,.44*R,'#fd0a2da6');light(c,X,F,1.26*R,.012*R,'#ff9083d9');
     light(c,X,F+4,R*.65,r*.072,'#030207db');
     light(c,x-r*.8,F+r*.28,1.17*r,.44*r,'#ff102a4b');
     return(a,t)=>{
      const phase=.5+.5*sin(1.47*t),k=phase*phase,turn=t*.93-1.35;
      a.save();tf(a);
      a.globalCompositeOperation='screen';
      a.globalAlpha=.26+.74*k;
      power(a,100,'#ff001832');power(a,74,'#ff001a36');power(a,54,'#ff172839');
      power(a,34,'#ff183bce');power(a,29,'#ff1e395b');power(a,20,'#ff3b4159');
      a.globalAlpha=1;
      for(let i=0;i<2;i++){
       a.save();a.rotate(turn+PI*i);
       light(a,207,0,29,132,'#eeeaffac');
       light(a,219,0,5,45,'#fff8ecca');
       light(a,181,0,11,77,'#ff2839bb');a.restore()
      }
      a.restore();
      a.save();a.globalAlpha=.37+.63*k;
      light(a,X+.24*R,F+.31*r,.56*R,.83*r,'#f80d2aba');
      light(a,X-.21*R,F+.3*r,.25*R,.92*r,'#ff342952');
      light(a,X+.70*R*cos(turn),F+.24*r,.62*R,.048*r,'#ff35527a');
      a.restore()
     }
    };
    })();

    (()=>{
    const {PI,sin,cos,min}=Math;
    function faixa(c,x,y,u,v,cores){
     const g=c.createLinearGradient(x,y,u,v);
     cores.forEach((cor,i)=>g.addColorStop(i/(cores.length-1),cor));
     return g
    }
    function luz(c,x,y,w,h,cor){
     c.save();c.translate(x,y);c.scale(w,h);
     const g=c.createRadialGradient(0,0,0,0,0,1);
     g.addColorStop(0,cor);g.addColorStop(1,cor.slice(0,7)+'00');
     c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
    }
    const cromo=['#ffe5d9','#653739','#1c151a','#a58d8d','#fffaf3','#c1bfc6','#565463','#221f27','#0c090e','#36252e','#ab2536','#ff8d80','#44101c','#0b060c','#a399a1','#29151c'];
    const aco=['#fc968b','#631222','#110b0e','#8d7c82','#453f4b','#181621','#05040a','#11070f','#3f0b16','#ff2a32','#430713','#08060a'];
    scenes.mola=(c,w,h,{x,y,r,thin})=>{
     const S=min(2.72*r,w*(thin?.915:.547))/530;
     const X=x,Y=y-(thin?.435:.568)*r,F=y+.503*r;
     const eixo=b=>{b.translate(X,Y);b.rotate(thin?-.398:-.435);b.scale(S,S)};
     c.fillStyle=faixa(c,0,0,0,F,['#09080d','#140b12','#1c0912','#630015']);c.fillRect(0,0,w,h);
     luz(c,x,F-r*.12,r*2.6,r*1.33,'#fa032c');
     luz(c,X+1.03*r,Y-.21*r,1.1*r,1.12*r,'#ac011d');
     c.save();eixo(c);
     luz(c,-103,-20,354,149,'#db001d91');
     luz(c,81,16,374,92,'#08050df0');
     for(const j of [-1,1]){
      luz(c,j*143,j*82,397,21,'#ff06264d');
      luz(c,j*143,j*82,383,.92,'#ff685e97')
     }
     const metal=(d,m)=>faixa(c,0,-d,0,d,m);
     function tubo(a,b,d,m=aco){
      const e=.23*d;
      c.beginPath();c.moveTo(a,-d);c.lineTo(b,-d);
      c.bezierCurveTo(b-e,-d,b-e,d,b,d);
      c.lineTo(a,d);c.bezierCurveTo(a-e,d,a-e,-d,a,-d);
      c.fillStyle=metal(d,m);c.fill();
      c.lineWidth=.9;c.strokeStyle='#16090fa6';c.stroke();
      c.beginPath();c.ellipse(b,0,.173*d,d,0,0,PI*2);
      c.fillStyle=metal(d,['#85747c','#211319','#0b090d','#3e1419','#140e12']);c.fill();
      c.strokeStyle='#ffa6a15c';c.stroke()
     }
     function olhal(p){
      c.save();c.translate(p,0);c.scale(.94,1);
      function aro(d,cor,u=0){
       c.beginPath();c.arc(u,0,d,0,2*PI);c.fillStyle=cor;c.fill()
      }
      aro(31,metal(31,aco),-4);aro(31,faixa(c,-16,-28,16,28,cromo));
      aro(29.4,faixa(c,-17,-25,17,25,aco));aro(25,'#080709');
      aro(23,metal(23,['#32272a','#0c090d','#22191d']));
      aro(18,metal(18,cromo));aro(15,'#070407');
      aro(12.8,metal(13,aco));aro(11.7,'#11040a',-1.4);c.restore()
     }
     const passo=42,L=-147,R=56;
     c.lineJoin=c.lineCap='round';
     function espiras(lado,camadas){
      for(const [dx,d,cores] of camadas){
       c.beginPath();
       for(let j=0;j<7;j++){
        const p=L+dx+passo*j+(lado<0?21:0),q=lado*R;
        c.moveTo(p,q);
        c.bezierCurveTo(p+3.5-lado*5.8,q,p+7-lado*10.5,.552*q,p+10.5-lado*10.5,0);
        c.bezierCurveTo(p+14-lado*10.5,-.552*q,p+17.5-lado*5.8,-q,p+21,-q)
       }
       c.lineWidth=d;c.strokeStyle=typeof cores==='string'?cores:metal(R+8,cores);c.stroke()
      }
     }
     espiras(-1,[[0,17,'#26030b'],[0,14,['#ec101e','#6b000b','#23020a','#80020e','#d00619']],[-3,4,['#ff5b52','#a30213','#49000b','#f7272b']]]);
     tubo(-236,-148,18,cromo);tubo(-214,-154,32);
     for(let p=-211;p<-166;p+=4)tubo(p,p+3,34);
     tubo(-173,32,32);tubo(29,42,30,cromo);
     tubo(41,48,25);tubo(48,220,15,cromo);
     tubo(124,158,27);tubo(159,235,19,cromo);tubo(180,212,23);
     olhal(-236);olhal(236);
     for(let j=0;j<7;j++){
      const p=L+j*passo;
      luz(c,p+7,-6,23,j<5?49:22,'#12000ace')
     }
     espiras(1,[
      [0,18,'#3a0009'],
      [0,16.8,['#ff7563','#e91927','#9d030c','#f3111b','#620011','#330009','#ff302f']],
      [-1.4,13,['#ed1019','#ff483b','#ff101f','#ae010d','#ef0416','#98000d','#4b0008']],
      [-3.4,7,['#bb010f','#ffb399','#ff1825','#ff0615','#ff5546','#b90114','#690010']],
      [-4.6,2.6,['#ff4432','#fff2dc','#ff4937','#bf010d','#ff7e6b','#f80411','#790009']],
      [6.4,1.2,['#ef1329','#ff5740','#7b0012','#ff3525','#ff9785']]
     ]);
     for(const p of [-195,-177]){
      tubo(p,p+16,52,cromo);tubo(p+1,p+14,53);
      for(let k=-3;k<=3;k++){
       const v=sin(k*.42),d=cos(k*.42);
       c.fillStyle='#070408bc';c.fillRect(p-7*d,v*52-4*d,11,8*d);
       c.fillStyle='#ffc3b598';c.fillRect(p-7*d,v*52+4*d,11,1)
      }
     }
     tubo(-162,-151,65,cromo);tubo(-159,-153,65);
     tubo(150,166,65);tubo(164,168,63,cromo);tubo(168,178,42);
     luz(c,166,-34,9,38,'#ffb9a94a');
     c.restore();
     c.fillStyle=faixa(c,0,F,0,h,['#400914','#130910','#09070b','#08070b']);c.fillRect(0,F,w,h-F);
     luz(c,x,F,r*2.45,r*.28,'#fe0026a8');luz(c,x,F,r*2.1,1.6,'#ffb28dd9');
     for(let j=-3;j<=3;j++)luz(c,x+r*.38*j,F,.24*r,(.83+.22*cos(j*3))*r,'#ff123322');
     luz(c,x,F+.305*r,1.21*r,r*.197,'#06030cf2');
     return(a,t)=>{
      a.save();a.globalCompositeOperation='screen';
      luz(a,x+sin(.9*t)*r,F+r*.32,.48*r,.63*r,'#ff13212a');
      eixo(a);
      for(let j=0;j<7;j++){
       const k=1.14*t-j*.51,d=1.98+.68*sin(k);
       const u=L+j*passo+21*d/PI-10.5*sin(d)-4.5,v=R*cos(d);
       a.globalAlpha=.25+.7*cos(k)**2;
       luz(a,u,v,14,26,'#ff442b81');luz(a,u,v,3,11,'#fff2d6df')
      }
      a.globalAlpha=.48+.32*sin(t*1.31);
      luz(a,-162,-35,9,23,'#fff6e5bc');
      luz(a,230,-24,21,7,'#ffb596d2');luz(a,230,-24,56,1,'#ffe5d0ec');
      a.restore()
     }
    };
    })();

    (()=>{
     const G=(c,x,y,a,b,stops)=>{
      const g=c.createLinearGradient(x,y,a,b);
      stops.forEach((s,i)=>Array.isArray(s)?g.addColorStop(...s):g.addColorStop(i/(stops.length-1),s));return g;
     };
     const rect=(c,col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
     function shine(c,x,y,rx,ry,col) {
      c.save(); c.translate(x,y); c.scale(rx,ry);
      const g=c.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');rect(c,g,-1,-1,2,2);c.restore();
     }
     function fill(c,p,color){
      c.beginPath();c.moveTo(p[0],p[1]);
      for(let j=2;j<p.length;j+=2)c.lineTo(p[j],p[j+1]);c.closePath();c.fillStyle=color;c.fill();
     }
     function el(c,x,y,rx,ry,col,border,width){
      c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
      if(col){c.fillStyle=col;c.fill()}if(border){c.strokeStyle=border;c.lineWidth=width;c.stroke()}
     }
     function base(c,w,h,{x,y,r,floor:f},col) {
      rect(c,G(c,0,0,0,f,['#05060a','#130d15','#2f0a16','#850621']),0,0,w,h);
      shine(c,x,y,r*2.5,r*2,col);shine(c,x,f,r*2.3,r*.58,'#ff325572');
      rect(c,G(c,0,f,0,h,['#310a14','#140d15','#07080e','#060607']),0,f,w,h-f);
      shine(c,x,f,r*2,r*.88,'#e8214788');shine(c,x,f+1,r*2,.01*r,'#ffbdca88');
     }
     function stand(c,{x,y,r,floor:f}){
      const d=y+r*.66;
      shine(c,x,d+r*.17,r*1.4,r*.34,'#000000f8');
      const glass=G(c,x-r,d,x+r,d,['#2a000f','#e6385499','#60001788','#140812bb','#c53552c7','#ff7454','#37050a']);
      el(c,x,d+7,r*1.13,r*.35,glass,'#090207',2);
      el(c,x,d+3,r*1.13,r*.35,'#210b1677','#ff204b',2);
      el(c,x,d,r*1.13,r*.35,G(c,x-r,d-r*.2,x+r,d+r*.19,['#260b16','#ea0e3660','#150a10','#4f101a','#a20329']),G(c,x-r,d,x+r,d,['#fa385e','#ffcdeb','#fc2e4d','#fffafa','#ff2b4e']),1.25);
      shine(c,x-r*.4,d+r*.365,r*.64,r*.071,'#f61137a1');
     }
     function lettering(c,brand,X,Y,width,height,glow){
      c.save();c.translate(X,Y);c.font='italic 900 200px Velo, Arial, sans-serif';c.textAlign='center';c.textBaseline='alphabetic';
      const metrics=c.measureText(brand);c.scale(width/metrics.width,height/(metrics.actualBoundingBoxAscent||140));
      if(glow){
        c.fillStyle='#ff4f65';c.shadowColor='#ff0025';c.shadowBlur=30;c.fillText(brand,0,0);c.shadowBlur=0;
      }
      c.lineJoin='round';
      for(let i=15;i>0;i--){
       c.fillStyle=G(c,-100,-140,30,0,['#620011','#fa2440','#a3051e','#310314','#ec244c','#5c000a','#ff2d51','#510009']);
       c.fillText(brand,i*.6,i);
      }
      c.strokeStyle='#62051c';c.lineWidth=4;c.strokeText(brand,0,0);
      c.fillStyle=G(c,0,-142,17,8,[[0,'#ff4261'],[.05,'#f31331'],[.45,'#b40320'],[.46,'#fa1033'],[.52,'#d30328'],[.94,'#6e0717'],[1,'#fa3859']]);c.fillText(brand,0,0);
      c.strokeStyle=G(c,-140,-140,0,8,['#ff9caf','#fc3455','#fff1f1','#ea2442','#7c0315','#ffb5bb']);c.lineWidth=1.2;c.strokeText(brand,0,0);
      c.restore();
     }
     scenes.cristal=(c,w,h,e)=>{
      const {x,y,r,brand,thin,floor:f}=e;
      base(c,w,h,e,'#bc0e34cf');
      const wi=Math.min(w*(thin?.88:.533),r*3.25),top=y-.084*r,hi=wi*(brand.length<=4?.334:.227);
      const X=thin?x:x-.10*r;
      for(let k=0;k<6;k++){
       const l=x+(k-4)*r*.93;
       fill(c,[l,-2,l+r*.45,-2,l-r*.95,f,l-r*1.4,f],G(c,l,0,l-r*1.4,f,['#0d070c1a','#ff476210','#ffffff09','#ffffff00']));
      }
      const buf=document.createElement('canvas');buf.width=Math.ceil(w*1.6);buf.height=Math.ceil(f*1.6);
      const b=buf.getContext('2d');b.scale(1.6,1.6);
      lettering(b,brand,X,top,wi,hi,false);
      shine(c,X,top-hi*.45,wi*.77,hi*1.8,'#fa031e8a');
      c.drawImage(buf,0,0,w,f);
      c.save();c.translate(0,f);c.scale(1,-.43);c.globalAlpha=.12;c.filter='blur(4px)';c.drawImage(buf,0,0,w,f);c.restore();
      shine(c,x,f,r*1.75,r*.28,'#ff94a45a');
      stand(c,e);
      const glint=document.createElement('canvas');glint.width=buf.width;glint.height=buf.height;
      const g=glint.getContext('2d');g.scale(1.6,1.6);
      return (a,t)=>{
       const px=X+wi*((t*.174+.23)%1*1.64-.82);
       g.globalCompositeOperation='source-over';g.clearRect(0,0,w,f);
       g.drawImage(buf,0,0,w,f);g.globalCompositeOperation='source-in';
       const q=G(g,px-r*.5,top-hi,px+r*.42,top-hi+r*.3,[[0,'#fff3ef00'],[.27,'#fff3ef04'],[.56,'#ffdae780'],[.58,'#fff7e746'],[.76,'#fff4ff09'],[1,'#fff4ff00']]);
       rect(g,q,0,0,w,f);a.drawImage(glint,0,0,w,f);
       const tt=t*.86;shine(a,x+1.13*r*Math.sin(tt),y+r*.66+r*.35*Math.cos(tt),r*.22,r*.037,'#fff2dce0');
       shine(a,x-r*.4+.24*r*Math.sin(tt),f,r*1.18,r*.27,'#ff405d52');
      }
     };
     scenes.estudio=(c,w,h,e)=>{
      const {x,y,r,floor:f,brand,thin}=e;
      base(c,w,h,e,'#ff1e3fc0');
      const u=thin?r*1.51:r*1.45,j=y-r*.86;
      rect(c,G(c,0,0,0,f,['#0d0d10','#25232a','#100d12','#09090d']),0,0,w,f);
      for(let k=-6;k<7;k++){
        const p=x+k*r*.52;
        fill(c,[p-r*.1,0,p+r*.42,0,p+r*.52,f,p,f],G(c,p,f,p+r*.52,f-r*.096,['#1c1c22','#101117','#29272c','#15141a']));
        rect(c,'#09090a66',p,f*.96,r*.52,2);
      }
      const l=x-u,rt=x+u;
      fill(c,[l,j,rt,j,rt-r*.26,f,l+r*.26,f],G(c,0,j,0,f,['#110e16','#550315','#ed1430','#6f0919']));
      for(let i=0;i<21;i++){
        let yy=j+(f-j)*i/21;rect(c,'#0c060a40',l+i*r*.012,yy,u*2-i*r*.024,1.1);
        rect(c,'#ffcdda15',l+i*r*.012,yy+1,u*2-i*r*.024,1);
      }
      shine(c,x,f,r*2.3,r*1.2,'#ff29439e');
      c.save();c.font='italic 900 '+r*.36+'px Velo, Arial';c.textAlign='center';
      c.fillStyle='#ffdfecba';c.fillText(brand,x,j+.39*r,2*u-r*.32);c.restore();
      for(const sign of [-1,1]){
       const a=x+sign*u,b=a-sign*r*.26,o=sign*r;
       fill(c,[a,j,b,f,b+.25*o,f,a+.4*o,0,a-.02*o,0],G(c,a,0,b+.36*o,f,['#0b0c12','#383037','#08050a','#282129']));
       fill(c,[a,j,b,f,b+o*.036,f,a+o*.036,j],'#fb1536');
       fill(c,[a,j,b,f,b+o*.009,f,a+o*.009,j],'#ffddce');
       shine(c,b,f,r*.62,r*.16,'#fc1742');
       fill(c,[b,f,b+o*.036,f,b+1.3*o,h,b+1.2*o,h],G(c,0,f,0,h,['#ff2953d9','#ff032a00']));
       for(let n=1;n<=4;n++){
        const u1=b+o*n*.28;fill(c,[u1,f,u1+1,f,u1+o*1.8,h,u1+o*1.8+2,h],'#d9abac30');
       }
      }
      rect(c,G(c,0,0,0,j,['#09090a','#18191e','#0b0a0e']),0,0,w,j);
      rect(c,'#ff1132',l,j,2*u,2);
      for(let k=0;k<4;k++){
       let yy=j-9-k*k*6;rect(c,'#040409',0,yy,w,3);
      }
      shine(c,x,f+15,r*1.8,r*.24,'#ffacb75e');
      return (a,t)=>{
        const pos=.06+.89*(.5+.5*Math.sin(t*1.22));
        for(const s of [-1,1]) {
         const px=x+s*(u-.26*r*pos),py=j+(f-j)*pos;
         shine(a,px,py,.16*r,.57*r,'#ff294470');
         shine(a,px,py,.038*r,.12*r,'#ffeeecf8');
        }
        shine(a,x+r*Math.sin(t*.89),f,r*.54,.22*r,'#ff294dba');
      }
     };
     scenes.carga=(c,w,h,e)=>{
      const {x,y,r,floor:f,thin,brand}=e;
      base(c,w,h,e,'#600819f9');
      const span=Math.min(w*.97,r*3.22),a=x-span/2,b=y-r*.77,high=r*1.32;
      c.save();c.translate(x,y);c.rotate(-.11);c.translate(-x,-y);
      const frame=(left,top,wi,he,ra,col)=>{
        c.beginPath();c.roundRect(left,top,wi,he,ra);c.fillStyle=col;c.fill()
      };
      frame(a+span-25,b+high*.27,45,high*.47,r*.09,'#85828a');
      frame(a-6,b-4,span+12,high+12,r*.16,G(c,a,b,a+span*.65,b+high*1.18,['#140d11','#919195','#ffffff','#550211','#2b252d','#edecec','#120f13']));
      frame(a,b,span,high,r*.14,'#140d12');
      const cell=(span-r*.13)/9;
      for(let i=0;i<9;i++){
        const left=a+r*.065+i*cell;
        frame(left+3,b+r*.064,cell-6,high-r*.128,r*.058,G(c,left,b,left+cell,b,['#2f1722','#661020','#320915']));
      }
      c.restore();stand(c,e);
      return (d,t)=>{
       const n=(t*.21+.51)%1;
       d.save();d.translate(x,y);d.rotate(-.11);d.translate(-x,-y);
       for(let i=0;i<9;i++){
        const left=a+r*.065+i*cell;
        d.globalAlpha=Math.min(1,Math.max(0,n*14-i-.05))*Math.min(1,Math.max(0,(1-n)*7))*.95+.045;
        d.beginPath();d.roundRect(left+3,b+r*.064,cell-6,high-r*.128,r*.05);
        d.fillStyle=G(d,left,b,left+cell*.78,b+high,['#fff3dd','#ff2248','#ab0018','#ff0a31','#fc6574']);d.fill();
        shine(d,left+cell*.5,b+high,cell*1.47,r*.57,'#fb052ea0');
       }
       d.restore();
       shine(d,x+r*1.5*(n*2-1),f,r*.8,r*.26,'#ff102c99');
      }
     };
     scenes.mural=(c,w,h,e)=>{
      const {x,y,r,floor:f,brand}=e;
      base(c,w,h,e,'#89102d');
      rect(c,G(c,0,0,0,f,['#11090e','#220714','#090910']),0,0,w,f);
      return (a,t)=>{
       a.save();a.beginPath();a.rect(0,0,w,f);a.clip();
       a.translate(x,y);a.rotate(-.13);a.transform(1,0,-.15,1,0,0);
       const u=r*.53;
       const print=brand+'   /   ';
       a.font='italic 900 '+u+'px Velo, Arial';a.textBaseline='middle';a.textAlign='left';
       const step=Math.max(10,a.measureText(print).width);
       for(let i=-6;i<=4;i++){
         const off=i%2===0?1:-1;
         const Y=(i-.29)*u;
         if(i===0)rect(a,G(a,-w,0,w,0,['#8a001a','#ff173e','#e60429','#6f0412']),-w*2,Y-u*.49,w*4,u*.97);
         const base=(t*step*.083*off+step*i*.18)%step;
         for(let l=base-step*(Math.ceil(w/step)+1);l<w+step;l+=step){
           if(i===0||i===-2){a.fillStyle=i===0?'#fff8ede0':'#b30a2a';a.fillText(print,l,Y+u*.075)}
           else {a.strokeStyle='#fa315fd4';a.lineWidth=1.25;a.strokeText(print,l,Y+u*.075)}
         }
       }
       a.restore();rect(a,G(a,0,0,0,f,['#0a050cb5','#15010a21','#09060bbd']),0,0,w,f);
       shine(a,x,f,r*1.92,r*.36,'#ff132ca0');
       rect(a,'#f14455',0,f,w,1);
      };
     };
    })();
    (()=>{
      const PI=Math.PI,T=PI*2,{sin,cos,min,max}=Math;
      const off=(w,h=w)=>{
        const c=document.createElement('canvas');
        c.width=w;c.height=h;return c.getContext('2d');
      };
      function rng(s=12){return ()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)}
      const stops=(g,z)=>(z.forEach((v,i)=>g.addColorStop(i/(z.length-1),v)),g);
      const grad=(c,x,y,u,v,...z)=>stops(c.createLinearGradient(x,y,u,v),z);
      const fill=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
      const arc=(c,x,y,r,a=0,b=T)=>{c.beginPath();c.arc(x,y,r,a,b)};
      const ring=(c,r,col,size,a=0,b=T)=>{arc(c,0,0,r,a,b);c.lineWidth=size;c.strokeStyle=col;c.stroke()};
      const dot=(c,x,y,r,col)=>{arc(c,x,y,r);c.fillStyle=col;c.fill()};
      const halo=(c,x,y,w,h,col)=>{
        c.save();c.translate(x,y);c.scale(w,h);
        fill(c,stops(c.createRadialGradient(0,0,0,0,0,1),[col,col.slice(0,7)+'00']),-1,-1,2,2);
        c.restore();
      };
      const rect=(c,x,y,w,h,r,bg,line,lw=1)=>{
        c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=bg;c.fill();
        if(line){c.strokeStyle=line;c.lineWidth=lw;c.stroke()}
      };
      function grain(c,w,h,strength){
        const z=off(160),p=z.createImageData(160,160),rnd=rng();
        for(let j=0;j<p.data.length;j+=4){
          p.data[j]=p.data[j+1]=p.data[j+2]=rnd()>.45?0:230;
          p.data[j+3]=rnd()*strength;
        }
        z.putImageData(p,0,0);
        fill(c,c.createPattern(z.canvas,'repeat'),0,0,w,h);
      }
      const bolt=(c,x,y,s)=>{
        dot(c,x,y+1,s+2,'#180e12');
        dot(c,x,y,s,grad(c,x-s,y-s,x+s,y+s,'#fff','#737379','#191822','#ada3a5'));
        dot(c,x,y,s*.65,'#08080a');
        dot(c,x-1,y-1,s*.34,'#46454a');
      };
      function word(c,name,size,len,shadow,col){
        c.font='italic 900 '+size+'px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';
        c.fillStyle=shadow;c.fillText(name,1,2,len);c.fillStyle=col;c.fillText(name,0,0,len);
      }
      scenes.rotor=(b,w,h,{x,y,r,brand,thin})=>{
        const R=min(r*1.52,w*(thin?.48:.28),h*.44),q=R/400;
        fill(b,'#070709',0,0,w,h);
        halo(b,x-R*.14,y,R*1.72,R*1.44,'#e00921');
        halo(b,x+R*.43,y+R*.67,R*1.45,R*.61,'#ff1233');
        for(let i=0;i<80;i++)fill(b,'#09090914',0,i*h/80,w,1);
        grain(b,w,h,10);
        const d=off(840),m=off(840),rnd=rng(18);
        d.translate(420,420);m.translate(420,420);
        const steel=(c,cols)=>stops(c.createConicGradient?c.createConicGradient(.14,0,0):c.createLinearGradient(-400,-200,400,200),cols);
        const rim=steel(d,['#240908','#8b181d','#120b09','#21212a','#c2c1bc','#373438','#1a1013','#f42830','#5b111b','#240908']);
        const disc=steel(d,['#454047','#989498','#544d50','#302f32','#686568','#bcb9b3','#413c3f','#716665','#302e34','#78444a','#c5797d','#583b3c','#454047']);
        dot(d,0,0,399,'#101014');ring(d,397,rim,5);ring(d,390,'#030305',8);ring(d,385,'#83080e',2);
        for(let i=0;i<120;i++)ring(d,375,i%3?'#18181b':'#222026',11,i*T/120,i*T/120+.039);
        ring(d,361,'#050607',17);ring(d,355,'#db132b',3);
        ring(d,350,rim,4);ring(d,329,'#070708',35);
        for(let i=0;i<12;i++){
          d.rotate(T/12);
          const p=new Path2D('M98 -28 Q180 -93 279 -27 L261 54 Q200 -15 99 10Z');
          d.fillStyle=grad(d,140,-60,165,43,'#0a090d','#464147','#201d23','#100f13');
          d.fill(p);d.strokeStyle='#595659';d.lineWidth=2;d.stroke(p);
        }
        ring(d,269,'#080709',140);ring(d,268,disc,130);
        for(let i=0;i<350;i++){
          ring(d,204+rnd()*128,rnd()>.5?'#08080c24':'#fffff921',rnd()*1.65);
        }
        ring(d,334,'#b9b2b2',1.7);ring(d,326,'#18121599',3);
        ring(d,221,'#07060c77',4);ring(d,205,'#08080b',4);
        for(let i=0;i<28;i++){
          d.rotate(T/28);
          for(let j=0;j<5;j++){
            const a=234+j*19, v=(j-1)*6+j*j*.9;
            dot(d,a,v,7.9,'#a59c9b');dot(d,a,v-1,7,'#030406');dot(d,a-1,v-3,4.5,'#19171a');
          }
          if(i%2)bolt(d,205,0,11);
        }
        dot(d,0,0,122,rim);dot(d,0,0,113,'#07070b');ring(d,68,disc,16);
        for(let j=0;j<6;j++){d.rotate(T/6);bolt(d,93,0,15)}
        halo(m,-72,45,354,309,'#100e13b8');
        halo(m,-187,-240,240,150,'#fff2ed32');
        m.save();m.rotate(-.26);m.translate(328,0);
        const cal=new Path2D('M-62 -86 Q-101 -141 -45 -172 L-4 -172 Q40 -170 52 -100 Q80 8 51 115 Q40 164 8 170 L-40 170 Q-103 146 -64 91 L-50 70 Q-30 0 -62 -86 Z');
        m.shadowColor='#040303';m.shadowBlur=22;m.shadowOffsetY=18;m.fillStyle='#301114';m.fill(cal);
        m.shadowColor='transparent';m.shadowOffsetY=0;m.shadowBlur=0;
        m.translate(-5,-8);
        m.fillStyle=grad(m,-55,-167,48,173,'#ff5d57','#e30920','#520209','#fa1a2b','#7f030c','#280106');
        m.fill(cal);m.strokeStyle='#ff735d';m.lineWidth=2;m.stroke(cal);
        rect(m,-46,-118,92,238,35,grad(m,-56,0,54,0,'#510008','#ff3937','#c70312','#ec0e1d','#890112','#3c0006'),'#60050a',3);
        for(const s of [-1,1]){
          bolt(m,-35,s*136,12);
          rect(m,-25,s*111-5,47,10,4,'#390304','#ff4949',1);
        }
        m.rotate(PI/2);word(m,brand.toUpperCase(),39,175,'#460108','#ffe7de');m.restore();
        return (c,t)=>{
          c.save();c.translate(x,y);c.scale(q,q);
          c.save();c.rotate(-.09*t);c.drawImage(d.canvas,-420,-420);c.restore();
          c.drawImage(m.canvas,-420,-420);
          halo(c,310,-210+sin(t*.83)*126,96,65,'#ff827c60');
          halo(c,-208,105,347,224,'#0b090869');
          c.restore();
        };
      };
      scenes.pneu=(b,w,h,{x,y,r,thin})=>{
        const rnd=rng(127),W=thin?w*.71:min(h*.73,w*.49),u=W/500;
        fill(b,grad(b,0,0,w,h,'#151214','#3d3839','#151518','#29282b','#08080a'),0,0,w,h);
        halo(b,x,y,r*2.8,r*2.2,'#9e091b');
        grain(b,w,h,36);
        for(let i=0;i<1320;i++)fill(b,rnd()>.65?'#08070ac9':'#02020268',rnd()*w,rnd()*h,rnd()*4,rnd()*1.4);
        const block=off(500,360),ink=off(500,360);
        const profiles=[
          'M4 4L94 4Q111 4 121 14L176 65L153 81L131 55L81 23L4 29Z',
          'M4 47L81 37L143 80L169 118L122 87L62 66L4 74Z',
          'M4 85L65 79L119 105L135 111L4 112Z',
          'M126 3L200 3L244 44L244 116L194 88L207 80L153 38Z'
        ].map(p=>new Path2D(p));
        for(const c of [block,ink]){
          const mark=c===ink;
          if(!mark)fill(c,'#08070a',0,0,500,360);
          for(const dir of [-1,1])for(let j=-1;j<4;j++){
            c.save();c.translate(dir===1?0:500,j*120+(dir===1?0:50));c.scale(dir,1);
            for(const path of profiles){
              c.fillStyle=mark?'#e20a1f':grad(c,0,0,250,4,'#1a191c','#242426','#464449','#39363b','#262529');
              c.fill(path);
              if(!mark){
                c.strokeStyle='#050406';c.lineWidth=4;c.stroke(path);
                c.translate(0,2);c.strokeStyle='#d9d3da56';c.lineWidth=1.75;c.stroke(path);
                c.translate(0,-2);
              }
            }
            c.restore();
          }
          if(mark){
            c.globalCompositeOperation='destination-out';
            for(let i=0;i<6500;i++)fill(c,'#000000a9',rnd()*500,rnd()*360,rnd()*4,rnd()*7);
          }else grain(c,500,360,17);
        }
        const len=Math.hypot(w,h)/u,angle=thin?.55:.87;
        b.save();b.translate(x,y);b.rotate(angle);b.scale(u,u);
        for(let i=0;i<460;i++){
          const a=rnd();
          fill(b,'#ce082ca3',-295-a*522,rnd()*len*2-len,rnd()*3,rnd()*34);
        }
        b.restore();
        return(c,t)=>{
          c.save();c.translate(x,y);c.rotate(angle);c.scale(u,u);
          const f=(t*62)%360;
          for(let j=-Math.ceil(len/360)-1;j<=Math.ceil(len/360);j++){
            c.drawImage(ink.canvas,-799,j*360+f,500,361);
            c.drawImage(block.canvas,-250,j*360+f,500,361);
          }
          fill(c,grad(c,-328,0,309,0,'#00000000','#050307c4','#19191c2c','#ffffff20','#08050900','#0606095e','#0c080cc0','#04040600'),-328,-len,637,len*2);
          const l=210*sin(t*.63);
          halo(c,179,l,152,760,'#fc0d204a');
          halo(c,-259,-l,32,699,'#ff1c3570');
          halo(c,-140,l,72,546,'#fffbeb22');
          c.restore();
          fill(c,grad(c,0,0,0,h,'#040308ad','#08070914','#0b080d34','#07050be0'),0,0,w,h);
        };
      };
    })();
    (()=>{
    const {sin,cos,PI,abs,pow,min,max}=Math, tau=2*PI;
    function seed(n){return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)}
    function grad(c,x,y,X,Y,...a){
     const g=c.createLinearGradient(x,y,X,Y);
     a.forEach((s,i)=>g.addColorStop(i/(a.length-1),s));return g
    }
    function rect(c,k,x,y,w,h){c.fillStyle=k;c.fillRect(x,y,w,h)}
    function path(c,k,...p){
     c.fillStyle=k;c.beginPath();c.moveTo(p[0],p[1]);
     for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
     c.closePath();c.fill()
    }
    function line(c,k,d,x,y,u,v){
     c.strokeStyle=k;c.lineWidth=d;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
    }
    function glow(c,k,x,y,w,h){
     c.save();c.translate(x,y);c.scale(w,h);
     const g=c.createRadialGradient(0,0,0,0,0,1);
     g.addColorStop(0,k);g.addColorStop(1,k.slice(0,7)+'00');
     rect(c,g,-1,-1,2,2);c.restore()
    }
    function sky(c,w,h,x,y,d,R){
     rect(c,grad(c,0,0,0,y,'#08060b','#220912','#641022','#ce1b2f','#ff7356'),0,0,w,h);
     glow(c,'#ff342ddd',x,y,w*.58,d*.65);
     glow(c,'#ff9856e0',x,y,.41*w,d*.33);
     for(let i=0;i<64;i++){
      const a=R()*w,b=y*(.22+R()*.72),l=w*(.074+R()*.18);
      glow(c,R()>.65?'#ff887932':'#11061530',a,b,l,d*(.002+.022*R()))
     }
     for(let i=0;i<700;i++){
      const a=R()*w,b=y*(.55+R()*.44);
      rect(c,R()>.45?'#ffdad30b':'#56091d12',a,b,w*R()*.06,.4+R())
     }
    }
    function grain(c,w,h,R){
     for(let i=0;i<w*h/28;i++)rect(c,i%2?'#fff0e60c':'#08020a16',R()*w,R()*h,1,.85)
    }
    function ridge(c,w,y,h,x,o,k,l,R,trees){
     const knots=[...Array(90)].map(()=>R()-.5);
     function height(u){
      const r=u*88,j=Math.floor(r);
      return y-h*(.08+pow(abs(u-x),.8)+sin(17*u+o)*.105+.06*sin(31*u-o)+.025*sin(u*106+o)+.055*(knots[j]*(j+1-r)+knots[j+1]*(r-j)))
     }
     c.fillStyle=grad(c,0,y-h*.7,0,y,k,l);c.beginPath();c.moveTo(0,y);
     for(let j=0;j<=w;j++){
      const a=height(j/w)+h*(R()-.5)*.012;
      if(trees&&R()<.23){
       const b=R()*R()*h*.081;
       c.lineTo(j-b*.19,a+b*.13);c.lineTo(j,a-b);c.lineTo(j+b*.19,a+b*.13)
      }else c.lineTo(j,a)
     }
     c.lineTo(w,y);c.fill()
    }
    function palm(c,x,y,s,flip,R){
     c.save();c.translate(x,y);c.scale(flip*s,s);
     const k='#0c060b';
     c.fillStyle=k;c.beginPath();c.moveTo(-.032,0);
     c.quadraticCurveTo(-.015,-.64,.165,-1);c.lineTo(.196,-.99);
     c.quadraticCurveTo(.026,-.63,.041,0);c.fill();
     c.translate(.185,-.98);
     for(let i=0;i<17;i++){
      const f=i%2?1:-1,a=f*(.06+R()*.46),b=R()*.58-.19,m=f*(.12+R()*.24),n=-.09-R()*.34;
      const pt=t=>[2*m*(1-t)*t+a*t*t,2*n*(1-t)*t+b*t*t];
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(m,n,a,b);c.strokeStyle=k;c.lineWidth=.006;c.stroke();
      for(let j=1;j<42;j++){
       const t=j/42,[u,v]=pt(t),[U,V]=pt(t+.034),d=sin(PI*t)**.62*(.041+R()*.089);
       path(c,k,u,v,U,V,u+d*f*(.22+.37*R()),v+d);
       if(R()<.75)path(c,k,u,v,U,V,u+d*f*.46,v-d*.35)
      }
     }
     c.restore()
    }
    scenes.litoral=(c,w,h,{x,y:mid,r,floor,thin})=>{
     const R=seed(71),d=min(h,w*1.17),beach=min(floor,mid+.47*r)+.022*d,y=beach-.163*d;
     const a=min(x+r*.72,w*.818),rad=d*.085;
     sky(c,w,h,a,y,d,R);
     glow(c,'#ffb54bad',a,y-rad,d*.22,d*.22);
     c.beginPath();c.arc(a,y-rad*1.12,rad,0,tau);
     c.fillStyle=grad(c,0,y-2.12*rad,0,y,'#fff4db','#ffd590','#ff8054');c.fill();
     for(let i=0;i<9;i++)rect(c,'#ff60402c',a-rad*R()*2,y-rad*(.2+R()*.7),rad*(.7+R()),1+R());
     ridge(c,w,y+d*.024,d*.26,a/w,.2,'#792034','#e946397e',R);
     ridge(c,w,y+d*.025,d*.2,a/w,2,'#240e21','#812137',R);
     ridge(c,w,y+d*.008,d*.11,a/w,5,'#231022','#560f22',R,true);
     rect(c,grad(c,0,y,0,beach,'#f2453a','#972031','#480e24','#250b19'),0,y,w,beach-y+1);
     glow(c,'#ff7b47cc',a,y,d*.23,d*.25);
     for(let i=0;i<1300;i++){
      const u=R(),p=R()*w;
      rect(c,R()<.56?'#21041151':'#ff825e40',p,y+u*(beach-y),(.002+R()*.04)*(u+.26)*d,.3+u*R()*1.7)
     }
     const glints=Array.from({length:185},()=>{
      const u=R(),b=(R()+R()+R()-1.5)*(u*.14+.045);
      return [a+d*b,y+u*(beach-y-7),(.004+.034*R())*d,(.4+R())*(u+.4),R()*tau]
     });
     rect(c,grad(c,0,beach,0,h,'#390b1b','#180a10','#0a080d','#06060a'),0,beach,w,h-beach);
     glow(c,'#ff3e2b63',a,beach,d*.32,d*.31);
     for(let i=0;i<w*2.3;i++)rect(c,i%2?'#ff939512':'#19021633',R()*w,beach+R()*(h-beach),d*R()*.033,.35+R());
     rect(c,'#130814',0,beach-4,w,6);
     rect(c,'#ff72517a',0,beach-5,w,1.5);
     rect(c,'#990c23',0,beach+d*.046,w,d*.008);
     rect(c,'#ff393dd1',0,beach+d*.046,w,1);
     palm(c,w*1.012,beach,d*.37,-1,seed(231));palm(c,w*1.045,beach,d*.504,-1,seed(455));
     palm(c,-w*.026,beach,d*.47,1,seed(382));palm(c,.059*w,beach,d*.291,1,seed(38));
     rect(c,grad(c,0,0,w,0,thin?'#05030a64':'#06050af5',thin?'#09030e19':'#09050bc9','#14061012','#06030a09','#07030a4c'),0,0,w,h);
     grain(c,w,h,R);
     return (g,t)=>{
      g.save();
      for(const [u,v,q,z,b] of glints){
       g.globalAlpha=.39+.33*sin(t*2.4+b);
       rect(g,'#ffdda2',u+d*.009*sin(t*1.38+b),v,q*(1+.48*sin(t*1.75+b)),z)
      }
      g.globalAlpha=.78;
      const px=x-d*((thin?.20:.305)+.044*sin(t*.145)),py=y+d*.025+.7*sin(t*2);
      for(let i=0;i<5;i++)rect(g,'#ffb99786',px-d*.022-i*d*.011,py+d*(.009+i*.001),.013*d*(1+.33*sin(2*t+i)),.6);
      path(g,'#260717',px-d*.021,py,px+d*.017,py,px+.013*d,py+.005*d,px-.016*d,py+.005*d);
      path(g,'#330b1c',px,py-d*.048,px,py-d*.003,px-.016*d,py-d*.003);
      path(g,'#741126',px+d*.002,py-d*.034,px+d*.002,py-d*.003,px+d*.013,py-d*.003);
      for(let j=0;j<4;j++){
       const u=a+d*((j-1)*.036-.078+.047*sin(.13*t+j*.45)),v=y-d*(.22+.056*sin(t*.23+j)),z=d*.012;
       g.beginPath();g.moveTo(u-z,v-z*.38*cos(3*t+j));g.quadraticCurveTo(u-z*.35,v-z*.45,u,v);g.quadraticCurveTo(u+z*.28,v-z*.47,u+z,v-z*.38*cos(3*t+j));
       g.strokeStyle='#2b0e18';g.lineWidth=1.05;g.stroke()
      }
      g.restore()
     }
    };
    scenes.serra=(c,w,h,{x,y:mid,r,floor,thin})=>{
     const R=seed(327),d=min(h,w*1.2),y=min(floor,mid+.48*r)-d*.123,a=x+d*.258,H=h-y;
     sky(c,w,h,a,y-.17*d,d,R);
     for(let i=0;i<6;i++){
      const k=['#8b132c','#700f26','#540c22','#350c20','#1d0a18','#090810'][i];
      const l=['#ff8261','#eb443d','#c32836','#87122a','#511126','#260810'][i];
      ridge(c,w,y-(5-i)*d*.032,d*(.295+.053*sin(i)),.58-sin(i*1.3)*.134,1.4+i*2.1,k,l,R,i>=3);
      glow(c,i<2?'#ff996588':'#ff3d2f59',a,y-d*(.19-i*.035),w*.43,d*.126)
     }
     glow(c,'#ffcf85e8',a,y-.208*d,d*.067,d*.067);
     glow(c,'#ffb473a3',a,y-.208*d,d*.33,d*.009);
     rect(c,grad(c,0,y,0,y+d*.56,'#740e23','#240c18','#0b080e','#05060a'),0,y,w,H);
     glow(c,'#ff554663',x,y,w*.35,d*.27);
     for(const s of [-1,1]){
      const X=t=>x+s*t*H;
      path(c,'#0d080ee0',x,y-1,X(2.3),h,X(7),h,X(7),y-1);
      for(const [p,q,k] of [[1.91,2.2,'#d21124'],[1.79,1.83,'#ff6259'],[2.16,2.25,'#980724'],[1.44,1.47,'#ffa58d']])
        path(c,k,x,y,X(p),h,X(q),h);
      glow(c,'#ff001d66',x+s*w*.41,y+w*.197,d*.37,d*.166);
      for(let i=0;i<470;i++){
       const u=R(),z=x+s*u*w*.5,ht=d*(.002+R()**3*.1)*u**2;
       const g=y+u*d*.02;
       path(c,'#0d070d',z,g-ht,z+ht*.072,g-ht*.49,z+ht*.048,g-ht*.53,z+ht*.15,g-ht*.27,z+ht*.093,g-ht*.29,z+ht*.2,g+ht*.18,z-ht*.19,g+ht*.18,z-ht*.104,g-ht*.29,z-ht*.13,g-ht*.27,z-ht*.039,g-ht*.53,z-ht*.067,g-ht*.49)
      }
     }
     for(let i=0;i<w*10;i++){
      const p=R()*w,u=R();
      line(c,i%3?'#07050a41':'#ffdad51c',.23+u*R(),p,y+H*u,p+(p-x)*.016*R(),y+H*(u+.007*R()*u))
     }
     grain(c,w,h,R);
     const pebbles=Array.from({length:124},()=>[R(),(R()-.5)*3,R()]);
     return (g,t)=>{
      g.save();
      for(const [f,p,j] of pebbles){
       const z=H*((f+t*.17)%1)**2;
       line(g,j>.5?'#ffe6df1a':'#06061358',.7,x+p*z,y+z,x+p*z*1.036,y+z*1.036)
      }
      for(const s of [-1,1]){
       for(let i=21;i>=0;i--){
        const u=.05+i+1-(t*.78%1),z=w*.142/u,Z=w*.142/(u+.18),X=x+s*2.66*z;
        if(z<w*.22){
         path(g,'#0b070e',X,y+z,X+s*.12*z,y+1.042*z,X+s*.12*z,y+.49*z,X,y+.47*z);
         path(g,'#802034',X,y+z,X-s*.047*z,y+.98*z,X-s*.047*z,y+.45*z,X,y+.47*z);
         path(g,'#fb6050',X,y+z*.5,X+s*.1*z,y+.519*z,X+s*.1*z,y+.45*z,X,y+.428*z);
         glow(g,'#ff132578',X,y+z*.48,.15*z,.15*z)
        }
        path(g,'#ffebd18a',x+s*z*.948,y+z,x+s*z*.984,y+z,x+s*Z*.984,y+Z,x+s*Z*.948,y+Z)
       }
       const X=x+s*w*.52,b=w*.52/2.66;
       for(const [p,q,k] of [[.5,.76,'#230815'],[.5,.524,'#ff8a69'],[.524,.59,'#951629'],[.64,.69,'#c12130'],[.69,.72,'#5c111e']])
        path(g,k,x,y,X,y+p*b,X,y+q*b);
      }
      g.restore()
     }
    }
    })();

    // O desenho é dividido em uma camada estática e outra de reflexos e movimento.
    // O modelo troca de posição na vitrine, na miniatura e ao abrir o simulador.
    const fundos = {};
    for (const [nome, desenha] of Object.entries(scenes)) {
      const oferta = ['ouro','etiqueta','podio','portal','pulso','sol','cromo','cofre'].includes(nome);
      const id = (oferta ? 'oferta-' : 'vidro-') + nome;
      fundos[id] = {
        fps: 24,
        usaProduto: true,
        cria(w, h, fator, central, produto = {}) {
          const { mini, simulador, dpr = 1, altura, marca } = produto;
          const lado = produto.posicao || Temas.posicao(id);
          const thin = mini ? w < h : w <= 700;
          const promoHero = oferta && !simulador;
          const centro = thin || lado === 'centro' ? .5 : lado === 'esquerda' ? .285 : .705;
          const x = produto.x ?? w * centro;
          const y = produto.y ?? h * (thin ? .35 : .48);
          const r = altura ? Math.min(altura / 2, w * .404) : Math.min(w * (thin ? .4 : .26), h * .34);
          const brand = marca?.trim().toUpperCase() || 'BOT';
          const base = document.createElement('canvas');
          base.width = Math.round(w * dpr);
          base.height = Math.round(h * dpr);
          const ctx = base.getContext('2d');
          ctx.scale(dpr, dpr);
          const passo = desenha(ctx, w, h, { x, y, r, thin, brand, floor: y + r * .30, promoHero });
          return { base, passo };
        },
        passo(ctx, estado, w, h, dt, ms) {
          ctx.drawImage(estado.base, 0, 0, w, h);
          ctx.save();
          estado.passo(ctx, ms / 1000);
          ctx.restore();
        }
      };
    }
    return fundos;
  })();

  /* id do visual → desenho, duração do ciclo (ms) e fase inicial (a mesma do pacote aprovado) */
  const ciclo = i => 5700 + (i % 4) * 420;
  Temas.registra({
    ...vidro,
    ...rubi,
    pista: fundo(pista, ciclo(0), 0.49),
    comercio: fundo(comercio, ciclo(3), 0.42),
    carbono: fundo(carbono, ciclo(5), 0.13),
    viaduto: fundo(viaduto, ciclo(6), 0.29),
    cruzamento: fundo(cruzamento, ciclo(13), 0.33),
    orla: fundo(orla, ciclo(18), 0.31),
  });
})(window);
