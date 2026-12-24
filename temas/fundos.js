/* Os 20 fundos originais do catálogo (pacote "Fundos para scooters", em preto e vermelho), desenhados em canvas.
   Cada fundo foi criado num quadro de 480×600 (retrato 4:5). Aqui ele se ajusta a qualquer tela sem cortar o que importa:
   - o que fica nas laterais (raios, chamas, LEDs, trilhas…) acompanha a borda esquerda ou a direita;
   - o que fica no meio (túnel, estrelas, arcos) acompanha o centro;
   - as cenas (rua, viaduto, cruzamento, metrópole, orla) se estendem para os lados nas telas largas.
   Os brilhos usam uma imagem pronta (bem mais leve que criar um degradê a cada quadro) e as partes paradas de alguns
   fundos são desenhadas uma vez só. O temas.js cuida do resto: tamanho da tela, aparelho simples e "menos movimento". */
(function (raiz) {
  'use strict';
  const Temas = raiz.Temas;
  if (!Temas || !Temas.registra) return;

  const W = 480, H = 600, TAU = Math.PI * 2;
  const RED = '#ff2947', WHITE = '#fff7f8';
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
  function arco(ctx, x, y, r, a0, a1, cor, width = 1) {
    ctx.beginPath();
    ctx.arc(x, y, r, a0, a1);
    ctx.strokeStyle = cor;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function dot(ctx, x, y, r, fill) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  function comprimento(pts) {
    let L = 0;
    for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    return L;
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
  /* bolinha cheia com borda suave (os pontos da Retícula) */
  function disco(rgb) {
    const chave = 'disco|' + rgb;
    let c = sprites.get(chave);
    if (c) return c;
    c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = `rgb(${rgb})`;
    g.beginPath();
    g.arc(32, 32, 31, 0, TAU);
    g.fill();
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
  const meio = (ctx, P) => poe(ctx, P, P.lado, P.sy, P.w / 2 - (W / 2) * P.lado, 0);
  const cena = (ctx, P) => poe(ctx, P, P.cena, P.sy, P.w / 2 - (W / 2) * P.cena, 0);
  const tela = (ctx, P) => poe(ctx, P, 1, 1, 0, 0);
  function canto(ctx, P, ax, ay) {
    const s = Math.min(P.lado, P.sy);
    poe(ctx, P, s, s, ax ? P.w - W * s : 0, ay ? P.h - H * s : 0);
  }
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

  /* =============================== 02 · Tempestade de plasma =============================== */
  const plasmaCorrentes = amostras(8, 288, (r, i) => ({ phase: r(), slope: 12 + r() * 22, shake: 6 + r() * 14, offset: i * 16 }));
  const plasmaPoeira = amostras(42, 119, r => ({ x: r(), y: r(), age: r(), radius: 0.5 + r() * 2 }));
  function plasmaLado(ctx, P, t, right) {
    ctx.save();
    if (right) {
      ctx.translate(W, H);
      ctx.rotate(Math.PI);
    }
    const sidePhase = right ? t + 0.29 : t;
    const arcLight = grad(ctx, 0, 32, 0, 581, [[0, red(0)], [0.13, red(0.68)], [0.32, white(0.96)], [0.63, red(0.93)], [0.84, white(0.81)], [1, red(0)]]);
    const arcGlow = grad(ctx, 0, 30, 0, 578, [[0, red(0)], [0.12, red(0.35)], [0.56, red(0.77)], [0.9, red(0.41)], [1, red(0)]]);
    const halo = grad(ctx, 0, 30, 0, 578, [[0, red(0)], [0.2, red(0.13)], [0.56, red(0.2)], [0.9, red(0.12)], [1, red(0)]]);
    plasmaCorrentes.forEach(({ phase, slope, shake, offset }, i) => {
      if ((i >= 4) !== right) return;
      const points = [];
      for (let y = 27; y <= 578; y += 14) {
        const flow = (y - 27) / 551;
        const bend = Math.sin(flow * TAU * 1.35 + (sidePhase + phase) * TAU) * slope;
        const ripple = Math.cos(flow * TAU * 7.25 - sidePhase * TAU * 2 + i * 1.9) * shake;
        points.push([23 + (offset % 64) + Math.sin(flow * Math.PI) * (30 + (i % 4) * 5) + bend + ripple, y]);
      }
      const forte = i % 4 === 0;
      ctx.globalCompositeOperation = 'lighter';
      pass(ctx, points, halo, forte ? 26 : 13);
      ctx.globalCompositeOperation = 'source-over';
      pass(ctx, points, arcGlow, forte ? 11 : 4);
      ctx.globalCompositeOperation = 'lighter';
      pass(ctx, points, arcLight, forte ? 2.4 : 1.15);
      ctx.globalCompositeOperation = 'source-over';
      const [x, y] = points[6 + (i % 4) * 7];
      const stretch = 21 + 34 * wave(sidePhase * 2 + phase);
      const d = i % 2 ? -1 : 1;
      const branch = [[x, y], [x + stretch * 0.45, y + 11 * d], [x + stretch * 0.67, y - 2 * d], [x + stretch, y + 28 * d]];
      pass(ctx, branch, red(0.35 + 0.4 * wave(sidePhase + phase)), 2.2);
      pass(ctx, branch, white(0.39 + 0.31 * wave(sidePhase + phase)), 0.75);
    });
    ctx.globalCompositeOperation = 'lighter';
    plasmaPoeira.forEach(({ x, y, age, radius }, i) => {
      if (i % 2 === Number(right)) return;
      if (P.f < 1 && i % 4 > 1) return;
      const life = (age + sidePhase * (i % 3 === 0 ? 2 : 1)) % 1;
      const px = 14 + 128 * x + Math.sin((life + y) * TAU) * 17;
      const py = 41 + life * 541;
      const alpha = fade(life) * 0.85;
      const color = i % 5 === 0 ? white(alpha) : red(alpha);
      dot(ctx, px, py, radius, color);
      if (radius > 1.75) pass(ctx, [[px, py - 9], [px, py]], color, 0.8);
    });
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();
  }
  function plasma(ctx, P, t) {
    base(ctx, P, '#180d14', '#0e080d');
    const pulse = wave(t * 2);
    estica(ctx, P);
    glow(ctx, 235, 528, 259, 73, R, 0.24);
    esq(ctx, P);
    glow(ctx, 23, 206, 168, 313, R, 0.38 + pulse * 0.15, 0.57);
    poly(ctx, [[0, 39], [71, 114], [39, 407], [0, 475]], '#4b102754');
    plasmaLado(ctx, P, t, false);
    dir(ctx, P);
    glow(ctx, 463, 371, 182, 312, R, 0.44 + (1 - pulse) * 0.18, 0.59);
    poly(ctx, [[W, 161], [408, 216], [422, 490], [W, 544]], '#4b102767');
    plasmaLado(ctx, P, t, true);
  }

  /* =============================== 03 · Túnel de luz =============================== */
  function chao(ctx, forca, y) {
    ctx.fillStyle = grad(ctx, 0, y - 6, 0, H, [[0, '#07060700'], [0.12, '#080609c4'], [1, '#10090c']]);
    ctx.fillRect(0, y - 6, W, H - y + 6);
    glow(ctx, W / 2, y + 38, 258, 66, R, forca);
    pass(ctx, [[24, y + 1], [456, y + 1]], grad(ctx, 24, 0, 456, 0, [[0, white(0)], [0.5, white(0.17)], [1, white(0)]]));
  }
  function tunel(ctx, P, t) {
    base(ctx, P, '#170d12');
    estica(ctx, P);
    glow(ctx, 240, 331, 222, 226, R, 0.26);
    tela(ctx, P);
    const ay = P.sy, ax = Math.min(Math.max(P.w / W, ay * 0.7), ay * 1.6), k = Math.min(ax, ay);
    const M = ([x, y]) => [P.w / 2 + (x - 240) * ax, y * ay];
    for (let i = 0; i < 8; i++) {
      const p = (i + t) / 8;
      const width = 17 + 306 * p ** 2, height = 14 + 278 * p ** 2;
      const c = 240, y = 318;
      const op = Math.sin(p * Math.PI) ** 0.6;
      const pts = [[c - width, y + height * 0.8], [c - width, y - height * 0.57], [c - width * 0.81, y - height], [c + width * 0.81, y - height], [c + width, y - height * 0.57], [c + width, y + height * 0.8]].map(M);
      const lw = (2.6 + p * 3.5) * k;
      ctx.globalCompositeOperation = 'lighter';
      pass(ctx, pts, red(op * 0.12), lw * 4);
      ctx.globalCompositeOperation = 'source-over';
      pass(ctx, pts, red(op * 0.9), lw);
      ctx.globalCompositeOperation = 'lighter';
      pass(ctx, pts, white(op * 0.62), k);
      ctx.globalCompositeOperation = 'source-over';
      pass(ctx, [M([c - width, y + height]), M([c + width, y + height])], red(op * 0.31), (2 + p * 4) * k);
    }
    estica(ctx, P);
    chao(ctx, 0.19, 466);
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

  /* =============================== 05 · Chamas de arrancada =============================== */
  const chamasLinguas = [
    [12, 532, 330, 83, 34, 0.22], [56, 550, 292, 105, 63, 0.61],
    [115, 575, 188, 86, 43, 0.35], [169, 626, 114, 118, -49, 0.85],
    [451, 541, 263, 81, -66, 0.09], [424, 577, 297, 102, -39, 0.56],
    [380, 616, 185, 118, -37, 0.21], [317, 626, 99, 108, 31, 0.49],
    [-13, 585, 234, 121, 51, 0.91], [480, 593, 158, 116, -65, 0.72]
  ];
  const chamasFaiscas = amostras(68, 712, (r, i) => ({
    side: i % 2 === 0 ? 1 : -1, origin: 8 + r() ** 1.5 * 134, drift: 10 + r() * 61, rise: 142 + r() * 401,
    offset: r(), size: 0.47 + r() * 2.9, speed: i % 7 === 0 ? 2 : 1
  }));
  function lingua(ctx, x, y, height, width, bend, phase, heat) {
    const tipX = x + bend + Math.sin(TAU * phase) * width * 0.24;
    const tipY = y - height;
    const shoulder = Math.cos(TAU * (phase + 0.13)) * width * 0.27;
    const fill = grad(ctx, 0, tipY, 0, y, heat
      ? [[0, red(0)], [0.24, '#ff3e53b3'], [0.63, '#ffe2e8e6'], [0.94, '#fff4f7fa'], [1, '#ff6981']]
      : [[0, red(0.06)], [0.14, '#df143cb3'], [0.56, '#fe2149d9'], [0.83, '#ff5676'], [1, '#c4153f']]);
    ctx.beginPath();
    ctx.moveTo(x - width * 0.54, y);
    ctx.bezierCurveTo(x - width * 0.64, y - height * 0.27, x + shoulder - width * 0.12, y - height * 0.44, tipX - width * 0.23, y - height * 0.65);
    ctx.bezierCurveTo(tipX - width * 0.43, y - height * 0.78, tipX + width * 0.16, y - height * 0.89, tipX, tipY);
    ctx.bezierCurveTo(tipX + width * 0.4, y - height * 0.84, tipX - width * 0.01, y - height * 0.75, tipX + width * 0.28, y - height * 0.61);
    ctx.bezierCurveTo(x + shoulder + width * 0.54, y - height * 0.39, x + width * 0.5, y - height * 0.27, x + width * 0.6, y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }
  function chamasLado(ctx, P, t, lado) {
    const naLado = x => (x < 240) === !lado;
    for (let i = 0; i < 5; i++) {
      const side = i % 2 ? -1 : 1;
      if ((side === 1) !== !lado) continue;
      const phase = t + i * 0.27;
      const x = side === 1 ? 30 : 444;
      const y = 302 + i * 33 + Math.sin(TAU * phase) * 29;
      glow(ctx, x + side * (17 + 16 * Math.sin(TAU * phase)), y, 88 + i * 8, 105, R, 0.037 + wave(phase) * 0.061, 0.34);
    }
    chamasLinguas.forEach(([x, y, height, width, bend, offset]) => {
      if (!naLado(x)) return;
      const phase = 2 * t + offset;
      const shift = Math.sin(TAU * phase) * 15;
      lingua(ctx, x + shift, y + 37, height * (0.84 + wave(phase + 0.1) * 0.31), width, bend + Math.cos(TAU * (t + offset)) * 23, phase, false);
    });
    chamasLinguas.forEach(([x, y, height, width, bend, offset]) => {
      if (!naLado(x)) return;
      const phase = 2 * t + offset;
      const shift = Math.sin(TAU * phase) * 15;
      lingua(ctx, x + shift * 0.87, y + 28, height * 0.63 * (0.81 + wave(phase + 0.07) * 0.35), width * 0.49, (bend + Math.cos(TAU * (t + offset)) * 18) * 0.76, phase + 0.07, true);
    });
    ctx.globalCompositeOperation = 'lighter';
    chamasFaiscas.forEach((e, i) => {
      if ((e.side === 1) !== !lado) return;
      if (P.f < 1 && i % 4 > 1) return;
      const p = (e.offset + t * e.speed) % 1;
      const wing = e.origin + e.drift * p + 15 * Math.sin(TAU * (p + e.offset)) * p;
      const x = e.side === 1 ? wing : W - wing;
      const y = H + 18 - p * e.rise;
      const intensity = fade(p) * (0.56 + 0.44 * wave(p * 3 + e.offset));
      if (intensity < 0.017) return;
      if (e.size > 2.35) glow(ctx, x, y, 10, 12, R, intensity * 0.83);
      pass(ctx, [[x - e.side * 1.8, y + e.size * 4.3], [x, y]], red(intensity * 0.8), e.size * 0.62);
      dot(ctx, x, y, e.size * 0.63, e.size > 2.3 ? white(intensity * 0.95) : red(intensity));
    });
    ctx.globalCompositeOperation = 'source-over';
  }
  function chamas(ctx, P, t) {
    base(ctx, P, '#110a0e', '#23070f');
    estica(ctx, P);
    glow(ctx, 243, 610, 267, 176, R, 0.36, 0.57);
    /* no celular as chamas ficam mais finas (não mais baixas), para as dos dois cantos não se juntarem no meio da tela */
    const fino = Math.min(P.lado, P.w / W);
    poe(ctx, P, fino, P.sy, 0, 0);
    glow(ctx, 64, 489, 216, 295, R, 0.39 + wave(2 * t + 0.1) * 0.1, 0.44);
    chamasLado(ctx, P, t, 0);
    poe(ctx, P, fino, P.sy, P.w - W * fino, 0);
    glow(ctx, 434, 522, 209, 276, R, 0.4 + wave(2 * t + 0.6) * 0.13, 0.48);
    chamasLado(ctx, P, t, 1);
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

  /* =============================== 08 · Circuito em pulso =============================== */
  function trilha(points, offset, weight) {
    const segments = [];
    let length = 0;
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1];
      const dx = points[i][0] - x, dy = points[i][1] - y, distance = Math.hypot(dx, dy);
      segments.push({ x, y, dx, dy, start: length, end: length + distance, distance });
      length += distance;
    }
    return { points, segments, length, offset, weight };
  }
  const circuitoRotas = [
    [[-8, 69], [53, 69], [82, 98], [82, 161], [126, 205], [161, 205]],
    [[-8, 91], [42, 91], [61, 110], [61, 172], [110, 221], [147, 221]],
    [[-8, 114], [33, 114], [41, 123], [41, 200], [73, 232], [73, 285]],
    [[73, -8], [73, 50], [108, 85], [108, 144], [160, 196]],
    [[96, -8], [96, 41], [133, 78], [133, 131], [177, 175]],
    [[-8, 256], [24, 256], [40, 273], [40, 365], [77, 402], [108, 402]],
    [[-8, 299], [19, 299], [25, 305], [25, 389], [69, 433], [117, 433]],
    [[-8, 443], [43, 443], [68, 469], [119, 469], [172, 522], [172, 610]],
    [[-8, 468], [28, 468], [65, 505], [108, 505], [145, 542], [145, 610]],
    [[-8, 498], [20, 498], [49, 527], [92, 527], [122, 557], [122, 610]],
    [[61, 610], [61, 564], [35, 538], [-8, 538]]
  ].map((points, i) => {
    const weight = i % 3 === 0 ? 2.4 : 1.2;
    return { esq: trilha(points, i * 0.147, weight), dir: trilha(points.map(([x, y]) => [W - x, H - y]), i * 0.137 + 0.42, weight) };
  });
  const circuitoMetais = amostras(38, 553, (r, i) => ({ x: i % 2 ? 372 + r() * 100 : 10 + r() * 93, y: 8 + r() * 584, w: 6 + r() * 10 }));
  function chip(ctx, x, y, side, time) {
    const light = wave(time) ** 2, size = side * 2;
    ctx.fillStyle = '#211117';
    ctx.fillRect(x - side, y - side, size, size);
    ctx.strokeStyle = red(0.43 + light * 0.31);
    ctx.lineWidth = 1;
    ctx.strokeRect(x - side + 0.5, y - side + 0.5, size - 1, size - 1);
    ctx.fillStyle = '#150d11';
    ctx.fillRect(x - side + 5, y - side + 5, size - 10, size - 10);
    for (let i = -side + 4; i < side - 2; i += 5) {
      ctx.fillStyle = i % 3 ? white(0.34) : red(0.72);
      ctx.fillRect(x + i, y - side - 4, 1.5, 6);
      ctx.fillRect(x + i, y + side - 2, 1.5, 6);
    }
    glow(ctx, x, y, side * 1.1, side * 1.1, R, light * 0.35);
    ctx.fillStyle = red(0.28 + light * 0.66);
    ctx.fillRect(x - 2, y - 2, 4, 4);
  }
  function pulso(ctx, trace, t) {
    const head = ((t + trace.offset) % 1) * (trace.length + 81) - 12;
    const tail = head - 53;
    for (const s of trace.segments) {
      const start = Math.max(tail, s.start), end = Math.min(head, s.end);
      if (end <= start) continue;
      const first = (start - s.start) / s.distance, last = (end - s.start) / s.distance;
      const a = [s.x + s.dx * first, s.y + s.dy * first], b = [s.x + s.dx * last, s.y + s.dy * last];
      pass(ctx, [a, b], red(0.24 + ((end - tail) / 53) * 0.64), trace.weight + 1.2);
      if (head <= s.end) {
        glow(ctx, b[0], b[1], 14, 14, R, 0.72);
        dot(ctx, b[0], b[1], 1.4 + trace.weight * 0.26, WHITE);
      }
    }
  }
  function circuitoBase(ctx, trace) {
    pass(ctx, trace.points, '#0b070b', trace.weight + 4.4);
    pass(ctx, trace.points, trace.weight > 2 ? red(0.55) : white(0.28), trace.weight);
    for (const [x, y] of [trace.points[0], trace.points[trace.points.length - 1]]) {
      if (x < 0 || x > W || y < 0 || y > H) continue;
      dot(ctx, x, y, 3.3, trace.weight > 2 ? red(0.68) : white(0.39));
      dot(ctx, x, y, 1.65, '#170a10');
    }
  }
  function circuito(ctx, P, t) {
    base(ctx, P, '#150d12', '#0a080b');
    esq(ctx, P);
    glow(ctx, 64, 253, 227, 325, R, 0.19 + wave(t) * 0.07);
    dir(ctx, P);
    glow(ctx, 397, 436, 208, 262, R, 0.2 + wave(t + 0.33) * 0.1);
    poeCamada(ctx, camada(P, 'placa', g => {
      tela(g, P);
      const passo = 13 * unidade(P);
      const niveis = new Map();
      for (let x = passo / 2; x < P.w; x += passo) {
        const forca = Math.round((0.012 + 0.038 * (Math.abs(x - P.w / 2) / (P.w / 2)) ** 2) * 200) / 200;
        if (!niveis.has(forca)) niveis.set(forca, []);
        niveis.get(forca).push(x);
      }
      g.lineWidth = 1;
      niveis.forEach((xs, forca) => {
        g.beginPath();
        xs.forEach(x => { g.moveTo(x, 0); g.lineTo(x, P.h); });
        g.strokeStyle = white(forca);
        g.stroke();
      });
      g.beginPath();
      for (let y = passo / 2; y < P.h; y += passo) { g.moveTo(0, y); g.lineTo(P.w, y); }
      g.strokeStyle = white(0.027);
      g.stroke();
      for (const lado of [0, 1]) {
        lado ? dir(g, P) : esq(g, P);
        g.lineJoin = 'round';
        circuitoMetais.forEach((m, i) => {
          if (i % 4 === 0 || (m.x < 240) === !!lado) return;
          g.fillStyle = white(0.038);
          g.fillRect(m.x, m.y, m.w, 2);
        });
        circuitoRotas.forEach(r => circuitoBase(g, lado ? r.dir : r.esq));
      }
      meio(g, P);
      pass(g, [[133, 101], [165, 101], [183, 83], [205, 83]], red(0.62), 1.5);
      pass(g, [[133, 117], [172, 117], [191, 98], [205, 98]], white(0.43));
      pass(g, [[257, 83], [280, 83], [305, 108], [389, 108]], white(0.28));
      pass(g, [[257, 97], [269, 97], [297, 125], [394, 125]], red(0.54), 1.5);
      pass(g, [[232, 510], [209, 510], [176, 477], [131, 477]], white(0.31));
      pass(g, [[280, 510], [304, 510], [335, 479], [373, 479]], red(0.61), 1.5);
    }));
    for (const lado of [0, 1]) {
      lado ? dir(ctx, P) : esq(ctx, P);
      circuitoMetais.forEach((m, i) => {
        if (i % 4 !== 0 || (m.x < 240) === !!lado) return;
        ctx.fillStyle = red(0.13 + 0.14 * wave(t + i * 0.16));
        ctx.fillRect(m.x, m.y, m.w, 2);
      });
      ctx.globalCompositeOperation = 'lighter';
      circuitoRotas.forEach(r => pulso(ctx, lado ? r.dir : r.esq, t));
      ctx.globalCompositeOperation = 'source-over';
      if (lado) chip(ctx, 412, 274, 16, t + 0.47);
      else chip(ctx, 66, 322, 16, t + 0.72);
    }
    meio(ctx, P);
    chip(ctx, 231, 90, 26, t * 2);
    chip(ctx, 256, 510, 24, t * 2 + 0.32);
  }

  /* =============================== 09 · Neon de contorno =============================== */
  function neon(ctx, P, t) {
    base(ctx, P, '#180c12');
    esq(ctx, P);
    glow(ctx, 18, 268, 181, 320, R, 0.34);
    dir(ctx, P);
    glow(ctx, 465, 432, 169, 287, R, 0.28);
    tela(ctx, P);
    const k = unidade(P);
    const E = ([x, y]) => [x * P.lado, y * P.sy];
    const D = ([x, y]) => [P.w - (W - x) * P.lado, y * P.sy];
    const tracos = [
      [[177, 59], [59, 59], [37, 82], [37, 398], [73, 439]].map(E),
      [[304, 541], [419, 541], [443, 517], [443, 201], [403, 159]].map(D)
    ];
    ctx.lineCap = 'round';
    tracos.forEach((pts, index) => {
      const vibra = 0.88 + 0.12 * wave(t * 3 + index * 0.37);
      ctx.globalCompositeOperation = 'lighter';
      pass(ctx, pts, red(0.07 * vibra), 26 * k);
      pass(ctx, pts, red(0.15 * vibra), 12 * k);
      ctx.globalCompositeOperation = 'source-over';
      pass(ctx, pts, `rgba(255,37,71,${vibra})`, 4.4 * k);
      pass(ctx, pts, '#ffd7dd', 0.9 * k);
      const L = comprimento(pts), dash = 69 * k;
      const q = (t + index * 0.49) % 1;
      ctx.setLineDash([dash, L + dash]);
      ctx.lineDashOffset = dash - q * (L + dash);
      ctx.globalCompositeOperation = 'lighter';
      pass(ctx, pts, red(0.35), 9 * k);
      pass(ctx, pts, WHITE, 2.9 * k);
      ctx.globalCompositeOperation = 'source-over';
      ctx.setLineDash([]);
    });
    ctx.lineCap = 'butt';
    pass(ctx, [E([194, 59]), E([247, 59])], red(0.52), k);
    pass(ctx, [D([234, 541]), D([288, 541])], red(0.52), k);
  }

  /* =============================== 10 · Salto estelar =============================== */
  const estelarRastros = amostras(98, 2381, (r, i) => ({
    angle: r() * TAU, phase: r(), depth: 470 + r() * 270, length: 0.16 + r() * 0.34,
    width: 0.36 + r() ** 2 * 3.1, energy: 0.37 + r() * 0.63, speed: i % 5 === 0 ? 4 : 2 + (i % 2), primary: i % 4 !== 0
  }));
  const estelarFundo = amostras(118, 421, r => ({ x: r() * W, y: r() * H, size: 0.27 + r() ** 3, phase: r() }));
  function estelar(ctx, P, t) {
    const time = t * TAU;
    const cx = W / 2 + 43 * Math.sin(time), cy = 294 + 34 * Math.cos(time);
    const turn = 0.15 * Math.sin(time + 0.7);
    base(ctx, P, '#180b13', '#09060a');
    estica(ctx, P);
    glow(ctx, cx, cy, 314, 315, R, 0.22, 0.38);
    glow(ctx, 28, 61, 173, 187, R, 0.29 + 0.17 * wave(t * 2), 0.47);
    glow(ctx, 442, 543, 192, 184, R, 0.49 + 0.15 * wave(t * 2 + 0.6), 0.48);
    tela(ctx, P);
    const ky = P.sy;
    const kx = ky * Math.min(1.6, Math.max(0.75, Math.sqrt((P.w / P.h) / (W / H))));
    const k = Math.sqrt(kx * ky);
    const CX = P.w / 2 + (cx - W / 2) * (P.w / W), CY = cy * ky;
    const M = (x, y) => [CX + (x - cx) * kx, CY + (y - cy) * ky];
    ctx.globalCompositeOperation = 'lighter';
    for (const s of estelarFundo) {
      const focus = Math.min(1, Math.hypot((s.x - W / 2) / 180, (s.y - H / 2) / 182));
      const alpha = focus * (0.16 + 0.31 * wave(t + s.phase));
      dot(ctx, (s.x + 6 * Math.sin(time + s.phase)) * (P.w / W), (s.y + 5 * Math.cos(time + s.phase)) * ky, s.size * k, s.phase > 0.7 ? red(alpha) : white(alpha));
    }
    ctx.lineCap = 'round';
    estelarRastros.forEach((s, i) => {
      if (P.f < 1 && i % 3 === 2) return;
      const position = (s.phase + s.speed * t) % 1;
      const travel = position ** 2.5;
      const tail = Math.max(0, position - s.length) ** 2.5;
      const angle = s.angle + turn;
      const beam = 0.4 + 0.6 * Math.abs(Math.sin(angle));
      const near = 72 + s.length * 40;
      const tip = near + travel * s.depth, root = near + tail * s.depth;
      const drift = 0.15 * Math.sin(time * 2 + s.angle * 3);
      const ra = angle + tail * drift, ta = angle + travel * drift;
      const axd = cx + Math.cos(ra) * root * 0.8, ayd = cy + Math.sin(ra) * root;
      const bxd = cx + Math.cos(ta) * tip * 0.8, byd = cy + Math.sin(ta) * tip;
      const region = Math.min(1, Math.hypot((bxd - 240) / 190, (byd - 329) / 166));
      const opacity = s.energy * fade(position) * beam * (0.15 + region * 0.85);
      const [ax, ay] = M(axd, ayd), [bx, by] = M(bxd, byd);
      if (Math.hypot(bx - ax, by - ay) < 4 * k || opacity < 0.029) return;
      const color = s.primary ? red : white;
      const width = s.width * (0.45 + travel * 1.3) * k;
      if (width > 2.5 * k) pass(ctx, [[ax, ay], [bx, by]], red(opacity * 0.22), width * 5.5);
      pass(ctx, [[ax, ay], [bx, by]], grad(ctx, ax, ay, bx, by, [[0, color(0)], [0.44, color(opacity * 0.33)], [1, color(opacity)]]), width);
      if (s.width > 1.82 && opacity > 0.22) pass(ctx, [[ax * 0.23 + bx * 0.77, ay * 0.23 + by * 0.77], [bx, by]], white(opacity * 0.67), width * 0.29);
    });
    ctx.lineCap = 'butt';
    ctx.globalCompositeOperation = 'source-over';
  }

  /* =============================== 11 · Fumaça de estúdio =============================== */
  const fumacaNuvens = amostras(15, 23, r => ({ x: r() * 520 - 20, y: 399 + r() * 124, bulk: 36 + r() * 92, phase: r() }));
  function fumaca(ctx, P, t) {
    base(ctx, P, '#1c171b', '#100a0d');
    esq(ctx, P);
    glow(ctx, 81, 404, 219, 199, R, 0.57, 0.57);
    dir(ctx, P);
    glow(ctx, 421, 351, 162, 255, B, 0.14);
    estica(ctx, P);
    /* faixa de luz de estúdio caindo do alto, bem suave */
    ctx.globalCompositeOperation = 'lighter';
    const luz = 0.035 + 0.025 * wave(t);
    poly(ctx, [[60, 0], [140, 0], [250, 470], [10, 470]], grad(ctx, 0, 0, 0, 470, [[0, red(luz * 1.4)], [1, red(0)]]));
    poly(ctx, [[350, 0], [420, 0], [470, 430], [250, 430]], grad(ctx, 0, 0, 0, 430, [[0, white(luz)], [1, white(0)]]));
    ctx.globalCompositeOperation = 'source-over';
    fumacaNuvens.forEach(({ x, y, bulk, phase }, i) => {
      const o = t + phase;
      const intensity = 0.07 + 0.14 * wave(o);
      glow(ctx, x + 45 * Math.sin(TAU * o), y + 25 * Math.cos(TAU * o), bulk * 1.52, bulk * 0.55, i % 4 === 0 ? R : B, i % 4 === 0 ? intensity * 1.5 : intensity, 0.47);
    });
    glow(ctx, 260, 463, 170, 43, R, 0.19);
  }

  /* =============================== 12 · Faixa de chegada =============================== */
  function chegada(ctx, P, t) {
    base(ctx, P, '#191518', '#10090d');
    canto(ctx, P, 1, 1);
    glow(ctx, 386, 519, 275, 235, R, 0.49);
    const slide = 9 * Math.sin(TAU * t);
    ctx.save();
    ctx.translate(320, 485 + slide);
    ctx.rotate(-0.48);
    const size = 29, anda = ((t * 2) % 1) * size * 2;
    ctx.beginPath();
    ctx.rect(-190, 0, 430, size * 6);
    ctx.clip();
    for (let row = 0; row < 6; row++) {
      for (let col = -8; col < 9; col++) {
        ctx.fillStyle = (row + col) % 2 === 0 ? (row < 2 ? '#e6223d' : '#e3dadc') : '#21151b';
        ctx.fillRect(col * size + anda, row * size, size, size);
      }
    }
    ctx.restore();
    ctx.save();
    ctx.translate(320, 485 + slide);
    ctx.rotate(-0.48);
    pass(ctx, [[-190, -9], [240, -9]], '#ff7182', 1.7);
    pass(ctx, [[-190, -16], [240, -16]], white(0.48));
    ctx.globalCompositeOperation = 'lighter';
    pass(ctx, [[-190, -9], [240, -9]], red(0.18), 7);
    ctx.restore();
    canto(ctx, P, 0, 0);
    poly(ctx, [[0, 0], [212, 0], [0, 86]], '#b41b35');
    glow(ctx, 50, 20, 120, 50, R, 0.18);
    pass(ctx, [[235, 0], [0, 97]], white(0.65), 1.4);
  }

  /* =============================== 13 · Ondas topográficas =============================== */
  function ondas(ctx, P, t) {
    base(ctx, P, '#190e14');
    estica(ctx, P);
    glow(ctx, 365, 428, 212, 258, R, 0.45, 0.45);
    for (let line = 0; line < 25; line++) {
      const pts = [];
      for (let x = -32; x <= 512; x += 6) {
        const bend = Math.sin(x / 87 + line * 0.072 + t * TAU) * 27 + Math.cos(x / 52 - t * TAU) * 9;
        pts.push([x, 540 + line * 7 - x * 0.52 + bend]);
      }
      const destaque = line % 6 === 0;
      if (destaque) {
        ctx.globalCompositeOperation = 'lighter';
        pass(ctx, pts, red(0.12), 4);
        ctx.globalCompositeOperation = 'source-over';
      }
      pass(ctx, pts, destaque ? white(0.54) : red(0.39 + 0.23 * wave(t + line / 15)), destaque ? 1.1 : 0.75);
    }
    esq(ctx, P);
    for (let i = 0; i < 8; i++) {
      const pts = [];
      for (let x = -20; x < 313; x += 7) pts.push([x, 72 - i * 6 - x * 0.31 + Math.sin(x / 55 + t * TAU + i * 0.16) * 15]);
      pass(ctx, pts, i % 3 === 0 ? white(0.37) : red(0.47), 1);
    }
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

  /* =============================== 15 · Metrópole futurista =============================== */
  const metroTorres = [
    [
      { x: 168, y: 218, w: 30, bottom: 421, depth: 9, floors: 6, roof: 0 },
      { x: 127, y: 163, w: 47, bottom: 424, depth: 11, floors: 9, roof: 1 },
      { x: 80, y: 72, w: 56, bottom: 429, depth: 18, floors: 12, roof: 2 },
      { x: 18, y: 134, w: 75, bottom: 444, depth: 15, floors: 9, roof: 0 },
      { x: -18, y: 44, w: 70, bottom: 466, depth: 19, floors: 14, roof: 1 }
    ],
    [
      { x: 175, y: 187, w: 24, bottom: 419, depth: 9, floors: 7, roof: 2 },
      { x: 124, y: 209, w: 55, bottom: 427, depth: 12, floors: 7, roof: 0 },
      { x: 75, y: 122, w: 55, bottom: 434, depth: 17, floors: 10, roof: 1 },
      { x: 31, y: 54, w: 53, bottom: 446, depth: 18, floors: 12, roof: 2 },
      { x: -29, y: 121, w: 71, bottom: 469, depth: 25, floors: 10, roof: 0 }
    ]
  ];
  const metroTrafego = [
    { end: -42, offset: 0.07, speed: 1, cor: R, width: 4.2 },
    { end: 47, offset: 0.61, speed: 2, cor: B, width: 3.4 },
    { end: 119, offset: 0.87, speed: 1, cor: R, width: 4.3 },
    { end: 350, offset: 0.42, speed: 1, cor: B, width: 3.2 },
    { end: 443, offset: 0.15, speed: 1, cor: R, width: 5.1 },
    { end: 521, offset: 0.25, speed: 2, cor: R, width: 3.8 }
  ];
  const metroAereo = [
    { x: -20, span: 161, y: 192, incline: -27, offset: 0.06, cor: B },
    { x: 548, span: -173, y: 223, incline: -50, offset: 0.32, cor: R },
    { x: 514, span: -189, y: 119, incline: -28, offset: 0.66, cor: B },
    { x: -21, span: 117, y: 317, incline: 18, offset: 0.83, cor: R }
  ];
  function torre(ctx, tower, index, side, t) {
    const { x, y, w, bottom, depth, floors, roof } = tower;
    const right = x + w, height = bottom - y;
    const face = grad(ctx, x, y, right, bottom, [[0, index < 2 ? '#29131e' : '#1f1820'], [0.55, index < 2 ? '#130f15' : '#161217'], [1, '#090709']]);
    const flank = grad(ctx, right, 0, right + depth, 0, [[0, '#170e15'], [1, index < 2 ? '#32111e' : '#431522']]);
    poly(ctx, [[right, y], [right + depth, y + depth * 1.55], [right + depth, bottom - depth / 2], [right, bottom]], flank);
    if (roof === 2) {
      poly(ctx, [[x, bottom], [x, y + 19], [x + w * 0.56, y + 19], [x + w * 0.79, y], [right, y], [right, bottom]], face);
      pass(ctx, [[x, y + 19], [x + w * 0.56, y + 19], [x + w * 0.79, y], [right, y], [right + depth, y + depth * 1.55]], red(0.58), 1.7);
    } else {
      ctx.fillStyle = face;
      ctx.fillRect(x, y, w, height);
      pass(ctx, [[x, y], [right, y], [right + depth, y + depth * 1.55]], red(0.72), 1.7);
    }
    pass(ctx, [[right, y + 9], [right, bottom - 4]], white(index > 1 ? 0.29 : 0.18), 1);
    pass(ctx, [[right + depth, y + depth * 1.55], [right + depth, bottom - depth / 2]], red(0.51), 1.2);
    if (roof === 1) {
      const mast = right - w * 0.28, tip = y - 17 - index * 3;
      pass(ctx, [[mast, y], [mast, tip]], white(0.48));
      const piscar = wave(t + index * 0.2);
      glow(ctx, mast, tip, 9, 9, R, piscar * 0.5);
      dot(ctx, mast, tip, 1.5 + index * 0.14, red(0.48 + piscar * 0.46));
    }
    for (let row = 0; row < floors; row++) {
      const wy = y + 28 + row * ((height - 53) / floors);
      for (let column = 0; column < 3; column++) {
        const seed = row * 23 + column * 13 + index * 7 + side * 17;
        const accent = seed % 7 < 3;
        const lit = wave(t + row / floors + index * 0.16 + side * 0.31);
        ctx.fillStyle = (accent ? red : white)(seed % 11 < 3 ? 0.09 : 0.21 + lit * 0.46);
        ctx.fillRect(x + 7 + ((w - 11) * column) / 3, wy, w * (seed % 4 ? 0.13 : 0.19), index > 1 ? 2.6 : 1.65);
      }
      if (row % 3 === 0) pass(ctx, [[right + 3, wy - 1], [right + depth - 2, wy + 2]], red(0.15 + 0.3 * wave(t + index * 0.22 + row * 0.09)), 1.5);
    }
    if (index === 3) {
      const signY = y + height * 0.37, signX = x + w * 0.18, active = wave(t + side * 0.5);
      ctx.fillStyle = '#1b0a11';
      ctx.fillRect(signX - 3, signY - 3, w * 0.34 + 6, 43);
      glow(ctx, signX + w * 0.17, signY + 18, w * 0.4, 34, R, 0.2 + active * 0.2);
      for (let i = 0; i < 3; i++) {
        const bar = signX + w * 0.1 * i;
        poly(ctx, [[bar, signY + 6], [bar + w * 0.047, signY + 4], [bar + w * 0.1, signY + 28], [bar + w * 0.055, signY + 30]], red(0.62 + active * 0.3));
      }
    }
  }
  function metropole(ctx, P, t) {
    const horizon = 424;
    base(ctx, P, '#160d17', '#080609');
    estica(ctx, P);
    glow(ctx, 240, 282, 270, 325, R, 0.2, 0.53);
    glow(ctx, 232, 407, 214, 135, R, 0.35, 0.6);
    meio(ctx, P);
    [[188, 398], [200, 372], [211, 409], [225, 392], [238, 407], [248, 385], [263, 397], [276, 368], [286, 404], [299, 381]].forEach(([x, y], i) => {
      ctx.fillStyle = i % 2 ? '#211019' : '#2c111d';
      ctx.fillRect(x, y, 9 + (i % 4) * 3, horizon - y);
      if (i % 2 === 1) pass(ctx, [[x + 4, y + 8], [x + 9, y + 8]], red(0.3));
    });
    /* chão: cada metade acompanha a sua borda; o meio é preenchido reto */
    const chao = grad(ctx, 0, horizon, 0, H, [[0, '#0c080c'], [0.35, '#140a11'], [1, '#090609']]);
    esq(ctx, P);
    metroTorres[0].forEach((tw, i) => torre(ctx, tw, i, 0, t));
    poly(ctx, [[208, horizon], [W, horizon], [W, H], [0, H], [0, 477]], chao);
    dir(ctx, P);
    ctx.save();
    ctx.translate(W, 0);
    ctx.scale(-1, 1);
    metroTorres[1].forEach((tw, i) => torre(ctx, tw, i, 1, t));
    poly(ctx, [[208, horizon], [W, horizon], [W, H], [0, H], [0, 477]], chao);
    ctx.restore();
    meio(ctx, P);
    const L = 240 - P.w / 2 / P.lado - 5, Rr = 240 + P.w / 2 / P.lado + 5;
    ctx.fillStyle = chao;
    ctx.fillRect(160, horizon, 160, H - horizon);
    const yE = x => Math.min(H, 424 + ((211 - x) * 121) / 211), yD = x => Math.min(H, 424 + ((x - 270) * 121) / 210);
    poly(ctx, [[211, horizon], [222, horizon], [64, H], [Math.min(0, L), H], [Math.min(0, L), yE(Math.min(0, L))]], '#221018');
    poly(ctx, [[258, horizon], [270, horizon], [Math.max(W, Rr), yD(Math.max(W, Rr))], [Math.max(W, Rr), H], [416, H]], '#221018');
    [[211, -56, red(0.69), 2], [220, 61, white(0.3), 1.4], [232, 172, red(0.33), 1], [248, 308, red(0.33), 1], [260, 419, white(0.3), 1.4], [269, 536, red(0.69), 2]]
      .forEach(([start, end, color, width]) => pass(ctx, [[start, horizon], [end, 616]], color, width));
    const ponto = (end, p) => [240 + (end - 240) * p ** 1.51, 425 + 209 * p ** 1.83];
    ctx.lineCap = 'round';
    metroTrafego.forEach(({ end, offset, speed, cor, width }) => {
      const color = a => `rgba(${cor},${a})`;
      const p = (t * speed + offset) % 1;
      const intensity = fade(p) * (0.33 + 0.67 * p);
      const back = ponto(end, Math.max(0, p - 0.31)), head = ponto(end, p);
      ctx.globalCompositeOperation = 'lighter';
      pass(ctx, [back, head], red(intensity * 0.3), width * (1 + p * 1.8));
      pass(ctx, [back, head], grad(ctx, back[0], back[1], head[0], head[1], [[0, color(0)], [0.55, color(intensity * 0.27)], [1, color(intensity * 0.94)]]), width * (p + 0.12));
      dot(ctx, head[0], head[1], 1.4 + 3.5 * p, white(intensity * 0.86));
      ctx.globalCompositeOperation = 'source-over';
    });
    ctx.lineCap = 'butt';
    estica(ctx, P);
    metroAereo.forEach(({ x, span, y, incline, offset, cor }) => {
      const color = a => `rgba(${cor},${a})`;
      const p = (t + offset) % 1;
      const strength = fade(p);
      const head = [x + span * p, y + incline * p + 8 * Math.sin(TAU * p)];
      const tail = [head[0] - span * 0.41, head[1] - incline * 0.41 + 3];
      ctx.globalCompositeOperation = 'lighter';
      pass(ctx, [tail, head], red(0.22 * strength), 7);
      pass(ctx, [tail, head], grad(ctx, tail[0], tail[1], head[0], head[1], [[0, color(0)], [0.54, color(strength * 0.29)], [1, color(strength)]]), 2.7);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = white(0.81 * strength);
      ctx.fillRect(head[0] - 2.5, head[1] - 1, 6, 2);
    });
    meio(ctx, P);
    glow(ctx, 239, 418, 95, 71, R, 0.21, 0.37);
  }

  /* =============================== 16 · Retícula vermelha =============================== */
  function reticula(ctx, P, t) {
    base(ctx, P, '#21131a');
    const pulse = wave(t);
    canto(ctx, P, 1, 0);
    glow(ctx, 441, 88, 255, 277, R, 0.48);
    canto(ctx, P, 0, 1);
    glow(ctx, 28, 568, 186, 211, R, 0.45);
    tela(ctx, P);
    const k = unidade(P), step = 17 * k;
    const ax = P.w - 14 * k, ay = k, bx = 5 * k, by = P.h - 19 * k;
    const grupos = new Map();
    for (let y = 11 * k; y < P.h + step; y += step) {
      for (let x = 13 * k; x < P.w + step; x += step) {
        const d = Math.min(Math.hypot(x - ax, y - ay), Math.hypot(x - bx, y - by) * 1.14) / k;
        const radius = 6.8 - d / (31 + pulse * 8);
        if (radius <= 0.35) continue;
        const chave = d < 105 ? 'v' : Math.round((0.24 + 0.34 * (radius / 7)) * 25);
        if (!grupos.has(chave)) grupos.set(chave, [chave === 'v' ? [R, 0.89] : [B, chave / 25], []]);
        grupos.get(chave)[1].push(x, y, radius * k);
      }
    }
    /* cada ponto é a mesma bolinha pronta, só que em outro tamanho: bem mais leve que centenas de círculos */
    grupos.forEach(([[rgb, alfa], v]) => {
      const img = disco(rgb);
      ctx.globalAlpha = alfa;
      for (let i = 0; i < v.length; i += 3) ctx.drawImage(img, v[i] - v[i + 2], v[i + 1] - v[i + 2], v[i + 2] * 2, v[i + 2] * 2);
    });
    ctx.globalAlpha = 1;
    canto(ctx, P, 0, 0);
    pass(ctx, [[25, 69], [25, 31], [67, 31]], WHITE, 1.6);
    canto(ctx, P, 1, 1);
    pass(ctx, [[411, 570], [450, 570], [450, 532]], WHITE, 1.6);
  }

  /* =============================== 17 · Brasas no escuro =============================== */
  const brasasFaiscas = amostras(62, 77, r => ({ x: r(), y: r(), size: r(), twist: r() }));
  function brasas(ctx, P, t) {
    base(ctx, P, '#170c12');
    estica(ctx, P);
    glow(ctx, 248, 591, 306, 188, R, 0.52 + 0.06 * wave(t * 2), 0.67);
    for (const lado of [0, 1]) {
      lado ? dir(ctx, P) : esq(ctx, P);
      ctx.globalCompositeOperation = 'lighter';
      brasasFaiscas.forEach(({ x, y, size, twist }, i) => {
        const left = i % 4 < 2;
        if (left === !!lado) return;
        if (P.f < 1 && i % 3 === 1) return;
        const progress = (y + t * (1 + (i % 2))) % 1;
        const side = left ? 22 + x * 91 : 459 - x * 91;
        const px = side + 19 * Math.sin((progress + twist) * TAU);
        const py = 605 - 501 * progress;
        const alpha = fade(progress) * (0.42 + 0.58 * size);
        if (i % 3 === 0) glow(ctx, px, py, 11, 17, R, alpha * 0.6);
        dot(ctx, px, py, 0.63 + size * 2.23, i % 7 === 0 ? white(alpha) : red(alpha));
        if (i % 3 === 0) pass(ctx, [[px, py + 1], [px - 3, py + 9 + size * 10]], red(alpha * 0.71), 1);
      });
      ctx.globalCompositeOperation = 'source-over';
    }
  }

  /* =============================== 18 · Traço técnico =============================== */
  function tecnico(ctx, P, t) {
    base(ctx, P, '#1b181b');
    estica(ctx, P);
    glow(ctx, 240, 301, 221, 250, R, 0.12);
    tela(ctx, P);
    const k = unidade(P);
    const xe = x => x * P.lado, xd = x => P.w - (W - x) * P.lado, Y = y => y * P.sy;
    const Le = xe(42), Ld = xd(438);
    [Le, Ld].forEach(x => pass(ctx, [[x, Y(53)], [x, Y(547)]], white(0.3), k));
    [59, 541].forEach(y => pass(ctx, [[xe(31), Y(y)], [xd(449), Y(y)]], white(0.23), k));
    ctx.beginPath();
    for (let i = 0; i < 23; i++) {
      const y = Y(77 + i * 20), mark = (i % 5 ? 6 : 17) * P.lado;
      ctx.moveTo(Le, y); ctx.lineTo(Le + mark, y);
      ctx.moveTo(Ld - mark, y); ctx.lineTo(Ld, y);
    }
    ctx.strokeStyle = white(0.49);
    ctx.lineWidth = k;
    ctx.stroke();
    /* marcador correndo nas réguas */
    const my = Y(77 + wave(t) * 440), my2 = Y(77 + wave(t + 0.5) * 440);
    ctx.globalCompositeOperation = 'lighter';
    pass(ctx, [[Le, my], [Le + 26 * P.lado, my]], red(0.85), 1.6 * k);
    glow(ctx, Le + 8 * P.lado, my, 18 * k, 8 * k, R, 0.5);
    pass(ctx, [[Ld - 26 * P.lado, my2], [Ld, my2]], red(0.85), 1.6 * k);
    glow(ctx, Ld - 8 * P.lado, my2, 18 * k, 8 * k, R, 0.5);
    ctx.globalCompositeOperation = 'source-over';
    const c = Math.min(P.w / W, P.sy) * 0.98, cx = P.w / 2, cy = Y(297);
    ctx.lineCap = 'round';
    [139, 173, 207].forEach((r, i) => {
      arco(ctx, cx, cy, r * c, 0, TAU, white(0.11 + i * 0.032), k);
      const a0 = TAU * (t + i * 0.16);
      ctx.globalCompositeOperation = 'lighter';
      arco(ctx, cx, cy, r * c, a0, a0 + 0.7, red(0.22), 6 * k);
      ctx.globalCompositeOperation = 'source-over';
      arco(ctx, cx, cy, r * c, a0, a0 + 0.7, red(0.81), 1.7 * k);
    });
    ctx.lineCap = 'butt';
    [[Le, Y(59)], [Ld, Y(59)], [Le, Y(541)], [Ld, Y(541)]].forEach(([x, y]) => {
      pass(ctx, [[x - 11 * k, y], [x + 11 * k, y]], '#ff3b56', 2 * k);
      pass(ctx, [[x, y - 11 * k], [x, y + 11 * k]], '#ff3b56', 2 * k);
    });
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

  /* =============================== 20 · Fios de LED =============================== */
  function ledLado(ctx, P, t, side) {
    ctx.globalCompositeOperation = 'lighter';
    for (let col = 0; col < 5; col++) {
      for (let row = 0; row < 15; row++) {
        const direction = side ? -1 : 1;
        const x = (side ? 450 : 30) + direction * (col * 13 + 10 * Math.sin(row / 2.4));
        const y = (side ? 53 : 220) + row * 22;
        const intensity = wave(t + direction * (row / 13 + col / 23)) ** 6;
        if (intensity > 0.6) glow(ctx, x, y, 15, 17, R, intensity * 0.47);
        ctx.fillStyle = col === 0 || col === 4 ? white(0.18 + intensity * 0.72) : red(0.23 + intensity * 0.77);
        ctx.fillRect(x - 1.2, y - 3.3, 2.7 + intensity * 1.6, 6.6 + intensity * 3.1);
      }
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  function led(ctx, P, t) {
    base(ctx, P, '#120d12');
    esq(ctx, P);
    glow(ctx, 105, 448, 155, 278, R, 0.29);
    ledLado(ctx, P, t, 0);
    dir(ctx, P);
    glow(ctx, 397, 192, 155, 264, R, 0.29);
    ledLado(ctx, P, t, 1);
    meio(ctx, P);
    pass(ctx, [[141, 528], [346, 528]], white(0.2));
  }


  /* Coleção rubi. As cenas partem do enquadramento de 1000 × 560 da prévia.
     Em telas altas, as bordas se fundem ao fundo para preservar os arcos e as laterais. */
  const rubi = (() => {
    function cena(desenha) {
      return {
        fps: desenha === seda ? 24 : 30,
        cria(w, h, fator, central = false) {
          const sx = Math.min(Math.max(w / 1000, h / 560), w / 630);
          const sy = central
            ? Math.max(sx * .68, Math.min(sx * 1.2, h / 560))
            : Math.min(sx * (desenha === anel ? 1 : 1.28), Math.max(sx, h / 560));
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
    function anel(c,t){
      const {PI,sin,cos}=Math, cx=670,cy=261,r=217;
      const ang=3.18+.33*t;
      c.fillStyle=grada(c.createLinearGradient(0,0,0,560),['#070708','#190b0d','#0e0d10']);c.fillRect(0,0,1000,560);
      c.save();c.translate(cx,cy);
      const anel=grada(c.createRadialGradient(0,0,r-2,0,0,r+160),[[0,'#e01420'],[.03,'#a00914'],[.09,'#70080e'],[.28,'#4a050b'],[.61,'#2c050a8a'],[1,'#19090b00']]);
      c.fillStyle=anel;c.fillRect(-420,-350,840,690);
      elipse(c,0,0,r,r,grada(c.createRadialGradient(0,0,0,0,0,r),[[0,'#222326'],[.76,'#0b0a0c'],[.958,'#13080b'],[.99,'#300406'],[1,'#85030b']]));
      c.save();c.rotate(ang);
      const friso=grada(c.createLinearGradient(-r,0,r,0),[[0,'#ec1528'],[.35,'#65050b'],[.57,'#9c0813'],[.91,'#f90714'],[1,'#ffcec3']]);
      c.strokeStyle=friso;c.lineWidth=2.6;c.beginPath();c.arc(0,0,r,0,2*PI);c.stroke();
      c.globalCompositeOperation='lighter';
      halo(c,r,0,87,98,'#ad05167a');halo(c,r,0,34,55,'#e110228c');
      halo(c,r,0,3.5,22,'#ff92849c');
      halo(c,-r,0,42,94,'#e0001547');
      c.restore();c.restore();
      c.fillStyle=grada(c.createLinearGradient(0,354,0,560),[[0,'#09090a00'],[.31,'#0a090b'],[.55,'#1c1619'],[1,'#050506']]);c.fillRect(0,354,1000,206);
      for(const s of [-1,1]){
        const x=cx+s*214;
        c.globalAlpha=.63+.31*s*cos(ang);
        halo(c,x,434,164,23,'#b10416a3');halo(c,x+12*s,503,75,103,'#da0b1936');
        halo(c,x,421,126,3,'#ff18168a');
      }
      c.globalAlpha=1;halo(c,667,455,263,56,'#efefe921');
    }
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
    function seda(c,t,central,compacto){
      const lado=compacto?248:430;
      if(!seda.map||seda.map.a.width!==lado){
        const a=document.createElement('canvas');a.width=lado;a.height=Math.round(lado*.56);
        const g=a.getContext('2d'),pix=g.createImageData(a.width,a.height),buf=new Uint32Array(pix.data.buffer);
        const cor=[[0,5,5,7],[.2,13,9,13],[.32,41,6,11],[.475,130,4,17],[.51,146,7,19],[.56,86,6,11],[.66,21,4,7],[.75,6,5,7],[.81,15,14,17],[.843,37,33,37],[.9,12,11,14],[1,5,5,7]];
        const pal=new Uint32Array(1024);
        for(let n=0,k=0;n<1024;n++){
          const z=n/1024;while(z>cor[k+1][0])k++;
          const x=cor[k],y=cor[k+1],p=(z-x[0])/(y[0]-x[0]);
          const v=j=>Math.round(x[j]+(y[j]-x[j])*p*p*(3-2*p));
          pal[n]=(255<<24)|(v(3)<<16)|(v(2)<<8)|v(1)
        }
        seda.map={a,g,pix,buf,pal};
      }
      const {a,g,pix,buf,pal}=seda.map,{sin,cos}=Math;
      const vib=.26*t, amp=sin(vib)*.142;
      let n=0;
      for(let j=0;j<a.height;j++){
        const y=(j*240/a.height-121)/128,m=.16*cos(y*2.4-vib);
        for(let i=0;i<a.width;i++){
          const x=(i*430/a.width-275)/159, u=x+.47*y+.29*sin(1.2*x-1.7*y+.71*vib);
          const v=.83*u+.35*y+.18*sin(2.1*u+1.8*y+vib)+.27*cos(1.6*x-2.4*y-.88*vib)+m+amp;
          buf[n++]=pal[(16384+1024*(v+.11*sin(4*v+1.2*y+vib)))&1023]
        }
      }
      g.putImageData(pix,0,0);c.drawImage(a,0,0,1000,560);
      halo(c,680,274,310,372,'#030305b0');
      c.fillStyle=grada(c.createLinearGradient(0,128,0,560),[[0,'#08060900'],[.61,'#08060915'],[1,'#070709f7']]);c.fillRect(0,128,1000,432);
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

    function feixes(c,t){
      c.save();
      const haze=(x,y,w,h,rgb,a,rot=0)=>{
        c.save();c.translate(x,y);c.rotate(rot);c.scale(w,h);
        const g=c.createRadialGradient(0,0,0,0,0,1);
        g.addColorStop(0,'rgba('+rgb+','+a+')');
        g.addColorStop(.48,'rgba('+rgb+','+(a*.44)+')');
        g.addColorStop(1,'rgba('+rgb+',0)');
        c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
      };
      const red='222,7,23',mist='141,135,143';
      c.fillStyle='#050507';c.fillRect(0,0,1000,560);
      haze(644,367,431,344,mist,.17);
      haze(692,440,493,86,mist,.11);
      c.globalCompositeOperation='lighter';
      const light=(sx,target,strength,width)=>{
        const tilt=(target-sx)/542;
        c.save();c.translate(sx,-101);
        c.transform(1,0,tilt,1,0,0);
        for(let j=0;j<19;j++){
          const w=width*(.17+j*.084);
          const lin=c.createLinearGradient(0,0,0,547);
          const k=strength*.038*(1-j*.045);
          lin.addColorStop(0,'rgba(243,10,26,'+k+')');
          lin.addColorStop(.58,'rgba(227,5,24,'+k*.55+')');
          lin.addColorStop(1,'rgba(193,4,21,0)');
          c.fillStyle=lin;
          c.beginPath();c.moveTo(-8,0);c.lineTo(8,0);c.lineTo(w,547);c.lineTo(-w,547);c.closePath();c.fill();
        }
        c.restore();
        haze(sx+101*tilt,0,width*1.51,107,red,strength*.19);
        haze(target,430,1.9*width,24,red,strength*.25);
        haze(target,445,2.45*width,72,red,strength*.14);
      };
      const p=Math.sin(.44*t),q=Math.cos(.54*t+.3);
      light(243,632+119*p,.89,105);
      light(332,713+118*p,.45,47);
      light(1055,749+127*q,1,135);
      light(1002,665+112*q,.42,47);
      for(let i=0;i<23;i++){
        const y=341+54*Math.sin(i*53+t*.24),x=559+451*Math.cos(i*44+.088*t);
        haze(x,y,185+82*Math.cos(i),23+17*Math.cos(i*3.2),i%3?red:mist,.034,Math.sin(i+t*.23)*.15);
      }
      for(let i=0;i<99;i++){
        const x=495+486*Math.sin(i*16.72)+27*Math.sin(t*.21+i);
        const y=(i*81.652+t*(4+2*Math.sin(i*4)))%400;
        const k=.17*Math.sin(Math.PI*y/400)*(.62+.38*Math.sin(i+t*.89));
        c.fillStyle='rgba(246,179,177,'+k+')';
        c.beginPath();c.arc(x,y,.9+.65*Math.cos(i*97.8),0,2*Math.PI);c.fill();
      }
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

    function curva(c,t){
      c.save();
      const sky=c.createLinearGradient(0,0,0,560);
      for(const [p,k] of [[0,'#040405'],[.26,'#11090c'],[.38,'#300b12'],[.46,'#100b0e'],[.75,'#0a090b'],[1,'#050506']])sky.addColorStop(p,k);
      c.fillStyle=sky;c.fillRect(0,0,1000,560);
      function glow(x,y,w,h,a){
        c.save();c.translate(x,y);c.scale(w,h);
        const g=c.createRadialGradient(0,0,0,0,0,1);
        g.addColorStop(0,'rgba(254,13,39,'+a+')');g.addColorStop(1,'rgba(219,5,24,0)');
        c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
      }
      glow(489,204,406,145,.16);
      for(let j=0;j<3;j++){
        c.beginPath();c.moveTo(-20,230);
        for(let x=-20;x<=1030;x+=11){
          const h=25+8*j+22*Math.cos(x*.009+j*1.4)+8*Math.sin(x*.021+j)+3*Math.sin(x*.061+j)+2*Math.sin(x*.12+j);
          c.lineTo(x,180+j*24-h*Math.min(1,Math.abs(x-664)*.003))
        }
        c.lineTo(1030,235);c.lineTo(-20,235);
        c.fillStyle=['#130b10','#0f090d','#0c090c'][j];c.fill()
      }
      glow(686,205,318,23,.21);
      // Bordas projetadas do mesmo traçado com largura decrescente até a linha do horizonte.
      function lane(d){
        const path=new Path2D();
        path.moveTo(52+d*491,628);
        path.bezierCurveTo(174+d*339,350+d*96,922+d*67,412+d*64,922+d*67,305);
        path.bezierCurveTo(922+d*67,223-d*37,427-d*30,273-d*27,427-d*30,228);
        path.bezierCurveTo(427-d*30,202+d*11,666,205,685,202);
        return path
      }
      function line(path,col,width,a){
        c.lineWidth=width;c.strokeStyle=col;c.globalAlpha=a;c.stroke(path)
      }
      const track=new Path2D();
      track.moveTo(-439,628);track.bezierCurveTo(-165,254,855,348,855,305);
      track.bezierCurveTo(855,260,457,300,457,228);track.bezierCurveTo(457,191,666,205,685,202);
      track.bezierCurveTo(666,205,397,213,397,228);track.bezierCurveTo(397,246,989,186,989,305);
      track.bezierCurveTo(989,476,513,446,543,628);track.closePath();
      const base=c.createLinearGradient(0,196,0,560);
      base.addColorStop(0,'#180d11');base.addColorStop(.42,'#20191e');base.addColorStop(1,'#0c0c0e');
      c.fillStyle=base;c.fill(track);
      for(const d of [-1,1]){
        line(lane(d),'#978f92',1.36,.44);
        line(lane(d*.92),'#736065',.67,.28);
        line(lane(d*.87),'#4b373b',2,.34)
      }
      c.setLineDash([29,21]);line(lane(.21),'#b6a4a7',1.35,.34);c.setLineDash([]);
      c.globalAlpha=1;
      glow(410,392,315,113,.22+.032*Math.sin(t*1.7));
      glow(904,306,110,103,.22+.038*Math.cos(t*1.4));
      glow(443,228,113,46,.2);
      c.lineCap='round';c.globalCompositeOperation='lighter';
      const taper=c.createLinearGradient(0,192,0,522);
      taper.addColorStop(0,'#45020b');taper.addColorStop(.18,'#8a0310');taper.addColorStop(.64,'#dd0017');taper.addColorStop(1,'#900012');
      const a=lane(-.43),b=lane(.01);
      for(const path of [a,b]){
        for(const w of [32,15,7,2])line(path,taper,w,1.07/w);
        line(path,'#ef1d2a',.96,.33)
      }
      for(const d of [-.56,-.37,.07,.52,.61]){
        const path=lane(d);
        line(path,taper,.94,.31);
        c.setLineDash([220,246,107,112,12,164]);
        c.lineDashOffset=-t*(d>.3?69:95)+311*d;
        line(path,taper,6,.12);line(path,taper,1.6,.5);
        c.setLineDash([48,205,2,138,27,333,17,91]);
        line(path,'#ff4446',1.2,.56);c.setLineDash([])
      }
      c.restore()
    }

    return {
      'box-grafite': cena(boxGrafite),
      'tunel-rubi': cena(portal),
      'eclipse-rubi': cena(anel),
      asfalto: cena(asfalto),
      'carbono-rubi': cena(carbono),
      seda: cena(seda),
      curva: cena(curva),
      laminas: cena(laminas),
      espelho: cena(espelho),
      feixes: cena(feixes)
    };
  })();

  /* id do visual → desenho, duração do ciclo (ms) e fase inicial (a mesma do pacote aprovado) */
  const ciclo = i => 5700 + (i % 4) * 420;
  Temas.registra({
    ...rubi,
    pista: fundo(pista, ciclo(0), 0.49),
    plasma: fundo(plasma, ciclo(1), 0.24),
    tunel: fundo(tunel, ciclo(2), 0.33),
    comercio: fundo(comercio, ciclo(3), 0.42),
    chamas: fundo(chamas, ciclo(4), 0.3),
    carbono: fundo(carbono, ciclo(5), 0.13),
    viaduto: fundo(viaduto, ciclo(6), 0.29),
    circuito: fundo(circuito, ciclo(7), 0.31),
    neon: fundo(neon, ciclo(8), 0.35),
    estelar: fundo(estelar, ciclo(9), 0.4),
    fumaca: fundo(fumaca, ciclo(10), 0.51),
    chegada: fundo(chegada, ciclo(11), 0.38),
    ondas: fundo(ondas, ciclo(12), 0.43),
    cruzamento: fundo(cruzamento, ciclo(13), 0.33),
    metropole: fundo(metropole, ciclo(14), 0.46),
    reticula: fundo(reticula, ciclo(15), 0.18),
    brasas: fundo(brasas, ciclo(16), 0.21),
    tecnico: fundo(tecnico, ciclo(17), 0.6),
    orla: fundo(orla, ciclo(18), 0.31),
    led: fundo(led, ciclo(19), 0.52)
  });
})(window);
