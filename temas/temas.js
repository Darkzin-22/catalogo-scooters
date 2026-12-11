/* Os 22 visuais do site: lista, troca de visual e os efeitos animados desenhados em canvas
   (partículas, estrelas, brasas, bolhas, poeira dourada, circuitos, fogo, chuva de código, rastros de luz e tempestade).
   As cores e o resto do fundo estão no temas.css.
   No site: Temas.inicial() no <head> aplica o visual guardado no aparelho (ou ?tema=id para ver sem salvar). */
(function (raiz) {
  const lista = [
    { id: 'showroom', nome: 'Showroom Preto', descricao: 'O visual original: fundo preto, palco iluminado e detalhes em vermelho.', cor: '#000000' },
    { id: 'aurora', nome: 'Aurora', descricao: 'Escuro e cinematográfico, com degradês em vermelho, roxo e azul, feixes de luz e partículas flutuando.', cor: '#05040c', fonte: 'Sora:wght@500;600;700;800' },
    { id: 'neon', nome: 'Neon Cyber', descricao: 'Preto com grade em perspectiva magenta e ciano, brilho neon e linhas de varredura.', cor: '#04000c', fonte: 'Tomorrow:wght@500;600;700;800' },
    { id: 'carbono', nome: 'Fibra de Carbono', descricao: 'Trama de carbono, faixas de corrida vermelhas e reflexo metálico passando.', cor: '#0a0a0b', fonte: 'Rajdhani:wght@500;600;700' },
    { id: 'galaxia', nome: 'Galáxia', descricao: 'Estrelas cintilando, nebulosa roxa e azul e estrela cadente de vez em quando.', cor: '#02020a', fonte: 'Space+Grotesk:wght@500;600;700' },
    { id: 'asfalto', nome: 'Asfalto Noturno', descricao: 'Estrada escura com as faixas passando e luz de farol.', cor: '#0b0c0e', fonte: 'Barlow+Condensed:wght@500;600;700;800;900' },
    { id: 'brasa', nome: 'Brasa', descricao: 'Grafite com brasas laranja subindo e ar quente ondulando.', cor: '#100b09', fonte: 'Oswald:wght@500;600;700' },
    { id: 'oceano', nome: 'Oceano', descricao: 'Azul profundo com reflexos de luz se mexendo e bolhas subindo.', cor: '#021627', fonte: 'Outfit:wght@500;600;700;800;900' },
    { id: 'ouro', nome: 'Ouro Black', descricao: 'Preto e dourado, brilho de joia passando, poeira dourada e títulos elegantes.', cor: '#060504', fonte: 'Playfair+Display:wght@600;700;800;900' },
    { id: 'eletrico', nome: 'Elétrico', descricao: 'Verde-limão com circuitos acendendo e pequenos raios.', cor: '#040704', fonte: 'Chakra+Petch:wght@500;600;700' },
    { id: 'synthwave', nome: 'Synthwave', descricao: 'Pôr do sol retrô roxo e rosa, sol listrado e grade no chão.', cor: '#13002e', fonte: 'Exo+2:ital,wght@0,600;0,700;0,800;0,900;1,700;1,800;1,900' },
    { id: 'inferno', nome: 'Inferno', descricao: 'Preto com chamas vermelhas subindo do pé da tela, faíscas e brilho de fogo.', cor: '#070302', fonte: 'Teko:wght@500;600;700' },
    { id: 'lava', nome: 'Lava', descricao: 'Rocha preta com rachaduras de lava vermelha pulsando e calor se mexendo.', cor: '#080303', fonte: 'Antonio:wght@500;600;700' },
    { id: 'laser', nome: 'Laser', descricao: 'Preto futurista com feixes de laser vermelho cruzando a tela.', cor: '#030203', fonte: 'Orbitron:wght@500;600;700;800;900' },
    { id: 'hud', nome: 'HUD Vermelho', descricao: 'Tela de nave: radar vermelho girando, anéis, mira, grade fina e linha de varredura.', cor: '#040203', fonte: 'Oxanium:wght@500;600;700;800' },
    { id: 'codigo', nome: 'Código Vermelho', descricao: 'Chuva de código vermelho caindo no fundo preto, estilo hacker.', cor: '#020202', fonte: 'JetBrains+Mono:wght@500;600;700;800' },
    { id: 'tempestade', nome: 'Tempestade', descricao: 'Nuvens escuras, chuva fina e raios vermelhos iluminando o céu.', cor: '#050506', fonte: 'Saira+Condensed:wght@500;600;700;800;900' },
    { id: 'eclipse', nome: 'Eclipse', descricao: 'Eclipse com coroa vermelha brilhando no alto, raios de luz girando e estrelas.', cor: '#020102', fonte: 'Syne:wght@500;600;700;800' },
    { id: 'velocidade', nome: 'Velocidade', descricao: 'Rastros de luz vermelha passando rápido, como faróis numa estrada à noite.', cor: '#040304', fonte: 'Saira:ital,wght@1,500;1,600;1,700;1,800;1,900' },
    { id: 'fogo-azul', nome: 'Fogo Azul', descricao: 'Chamas azuis subindo no fundo escuro, com faíscas claras.', cor: '#01040a', fonte: 'Kanit:wght@500;600;700;800' },
    { id: 'holograma', nome: 'Holograma', descricao: 'Grade hexagonal ciano, anéis de projeção e varredura de holograma.', cor: '#010708', fonte: 'Sarpanch:wght@500;600;700;800' },
    { id: 'claro', nome: 'Claro Premium', descricao: 'Fundo claro com sombras suaves, estilo vitrine de loja de tecnologia, detalhes em vermelho.', cor: '#f5f5f7' }
  ];
  const porId = Object.fromEntries(lista.map(t => [t.id, t]));
  const valido = id => (porId[id] ? id : 'showroom');
  const fontesCarregadas = new Set();
  let previa = null;

  function carregaFonte(tema, doc) {
    if (!tema.fonte || fontesCarregadas.has(tema.fonte)) return;
    fontesCarregadas.add(tema.fonte);
    const l = doc.createElement('link');
    l.rel = 'stylesheet';
    l.href = `https://fonts.googleapis.com/css2?family=${tema.fonte}&display=swap`;
    doc.head.appendChild(l);
  }

  /* ---------- motor dos efeitos em canvas ---------- */
  const reduzido = () => !!(raiz.matchMedia && raiz.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const fraco = () => (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  const sorteia = (a, b) => a + Math.random() * (b - a);
  const brilhos = new Map();

  /* bolinha com brilho desenhada uma vez e reaproveitada (bem mais leve que sombra no canvas) */
  function brilho(cor) {
    if (brilhos.has(cor)) return brilhos.get(cor);
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, `rgba(${cor},1)`);
    r.addColorStop(0.18, `rgba(${cor},.85)`);
    r.addColorStop(0.45, `rgba(${cor},.25)`);
    r.addColorStop(1, `rgba(${cor},0)`);
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
    brilhos.set(cor, c);
    return c;
  }

  /* traço de luz com a ponta forte à esquerda e a cauda sumindo à direita (rastros do visual Velocidade) */
  const tracos = new Map();
  function traco(cor) {
    if (tracos.has(cor)) return tracos.get(cor);
    const c = document.createElement('canvas');
    c.width = 256; c.height = 8;
    const g = c.getContext('2d');
    const l = g.createLinearGradient(0, 0, 256, 0);
    l.addColorStop(0, `rgba(${cor},1)`);
    l.addColorStop(0.12, `rgba(${cor},.7)`);
    l.addColorStop(1, `rgba(${cor},0)`);
    g.fillStyle = l;
    g.fillRect(0, 2, 256, 4);
    g.globalAlpha = 0.35;
    g.fillRect(0, 0, 256, 8);
    tracos.set(cor, c);
    return c;
  }

  /* fogo: chamas que nascem no pé da tela, sobem, mudam de cor e somem; faíscas sobem mais rápido.
     As medidas acompanham a altura da tela, para a miniatura do painel ficar igual ao site. */
  function fogo(cores) {
    return {
      cria(w, h, f) {
        const base = Math.min(h, 1000);
        const chama = (vida = 0) => {
          const p = { x: sorteia(-30, w + 30), y: h + sorteia(0.02, 0.05) * base, r: sorteia(0.02, 0.045) * base, vy: sorteia(0.002, 0.0045) * base, dura: sorteia(55, 115), vida };
          p.y -= p.vy * p.dura * vida;
          return p;
        };
        const faisca = (y) => ({ x: sorteia(0, w), y: y ?? h + sorteia(0, 0.04) * base, r: sorteia(0.0012, 0.003) * base, vy: sorteia(0.0015, 0.0038) * base, fase: sorteia(0, 6.3) });
        const n = Math.round(Math.max(60, Math.min(220, w / 6)) * f);
        return {
          chama, faisca,
          chamas: Array.from({ length: n }, () => chama(Math.random())),
          faiscas: Array.from({ length: Math.round(n / 4) }, () => faisca(sorteia(h * 0.3, h)))
        };
      },
      passo(ctx, e, w, h, dt, t) {
        ctx.globalCompositeOperation = 'lighter';
        for (const p of e.chamas) {
          p.vida += dt / p.dura;
          p.y -= p.vy * dt;
          /* o balanço depende da posição: chamas vizinhas se mexem juntas e formam línguas de fogo */
          p.x += Math.sin(t / 420 + p.x * 0.012) * 0.7 * p.vida * dt;
          if (p.vida >= 1) Object.assign(p, e.chama());
          const v = p.vida;
          ctx.globalAlpha = Math.pow(Math.max(0, 1 - v), 0.8) * 0.6;
          const s = p.r * (3.2 - v * 2.2) * 2;
          ctx.drawImage(brilho(v < 0.25 ? cores.centro : v < 0.6 ? cores.meio : cores.borda), p.x - s / 2, p.y - s / 2, s, s);
        }
        for (const p of e.faiscas) {
          p.y -= p.vy * dt;
          p.x += Math.sin(t / 260 + p.fase) * 0.7 * dt;
          if (p.y < h * 0.2) Object.assign(p, e.faisca());
          const sobe = Math.min(1, (h - p.y) / (h * 0.8));
          ctx.globalAlpha = Math.max(0, (1 - sobe) * (0.55 + 0.45 * Math.sin(t / 90 + p.fase)));
          const s = p.r * 5;
          ctx.drawImage(brilho(cores.faisca), p.x - s / 2, p.y - s / 2, s, s);
        }
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
      }
    };
  }

  function motor(canvas, efeito) {
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(raiz.devicePixelRatio || 1, 1.5);
    const fator = fraco() ? 0.5 : 1;
    let w = 0, h = 0, estado = null, raf = 0, vivo = true, ultimo = 0, pula = false, espera = 0;

    function mede() {
      const r = canvas.getBoundingClientRect();
      const nw = Math.round(r.width), nh = Math.round(r.height);
      if (!nw || !nh) return false;
      /* no celular a barra do navegador muda a altura ao rolar: só refaz se mudar de verdade */
      if (estado && nw === w && Math.abs(nh - h) < 150) return true;
      w = nw; h = nh;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      estado = efeito.cria(w, h, fator);
      return true;
    }
    function quadro(t) {
      if (!vivo) return;
      raf = requestAnimationFrame(quadro);
      if (fator < 1 && (pula = !pula)) return; /* aparelho simples: metade dos quadros */
      const dt = ultimo ? Math.min(3, (t - ultimo) / 16.67) : 1;
      ultimo = t;
      ctx.clearRect(0, 0, w, h);
      efeito.passo(ctx, estado, w, h, dt, t);
    }
    function aoMudarTamanho() {
      clearTimeout(espera);
      espera = setTimeout(() => { if (vivo && mede() && reduzido()) { ctx.clearRect(0, 0, w, h); efeito.passo(ctx, estado, w, h, 0, 0); } }, 200);
    }
    raiz.addEventListener('resize', aoMudarTamanho);
    if (mede()) {
      if (reduzido()) efeito.passo(ctx, estado, w, h, 0, 0);
      else raf = requestAnimationFrame(quadro);
    }
    return {
      para() {
        vivo = false;
        cancelAnimationFrame(raf);
        clearTimeout(espera);
        raiz.removeEventListener('resize', aoMudarTamanho);
        ctx.clearRect(0, 0, w, h);
      }
    };
  }

  /* ---------- os efeitos ---------- */
  const efeitos = {
    aurora: {
      cria(w, h, f) {
        const cores = ['255,77,122', '167,110,255', '90,150,255', '255,255,255'];
        return Array.from({ length: Math.round(70 * f) }, () => ({
          x: sorteia(0, w), y: sorteia(0, h), r: sorteia(2, 7), vy: sorteia(0.1, 0.4), fase: sorteia(0, 6.3), cor: cores[Math.floor(Math.random() * cores.length)]
        }));
      },
      passo(ctx, ps, w, h, dt, t) {
        for (const p of ps) {
          p.y -= p.vy * dt;
          p.x += Math.sin(t / 2400 + p.fase) * 0.25 * dt;
          if (p.y < -20) { p.y = h + 20; p.x = sorteia(0, w); }
          ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t / 900 + p.fase);
          const s = p.r * 4;
          ctx.drawImage(brilho(p.cor), p.x - s / 2, p.y - s / 2, s, s);
        }
        ctx.globalAlpha = 1;
      }
    },

    galaxia: {
      cria(w, h, f) {
        return {
          estrelas: Array.from({ length: Math.round(170 * f) }, () => ({ x: sorteia(0, w), y: sorteia(0, h), r: sorteia(0.4, 1.5), fase: sorteia(0, 6.3), vel: sorteia(600, 1800) })),
          cadente: null,
          proxima: sorteia(1500, 4000)
        };
      },
      passo(ctx, e, w, h, dt, t) {
        ctx.fillStyle = '#fff';
        for (const s of e.estrelas) {
          ctx.globalAlpha = 0.25 + 0.75 * Math.abs(Math.sin(t / s.vel + s.fase));
          ctx.fillRect(s.x, s.y, s.r, s.r);
        }
        ctx.globalAlpha = 1;
        if (!dt) return;
        if (!e.cadente && t > e.proxima) e.cadente = { x: sorteia(w * 0.3, w), y: sorteia(-20, h * 0.35), vida: 0 };
        const c = e.cadente;
        if (c) {
          c.vida += dt;
          c.x -= 9 * dt; c.y += 4.5 * dt;
          const a = Math.max(0, 1 - c.vida / 55);
          const g = ctx.createLinearGradient(c.x, c.y, c.x + 140, c.y - 70);
          g.addColorStop(0, `rgba(255,255,255,${a})`);
          g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.strokeStyle = g; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(c.x + 140, c.y - 70); ctx.stroke();
          if (a <= 0) { e.cadente = null; e.proxima = t + sorteia(4000, 9000); }
        }
      }
    },

    brasa: {
      cria(w, h, f) {
        const nova = (y) => ({ x: sorteia(0, w), y: y ?? h + sorteia(0, 60), r: sorteia(1.5, 4.5), vy: sorteia(0.5, 1.6), fase: sorteia(0, 6.3), cor: Math.random() < 0.7 ? '255,120,30' : '255,200,80' });
        return { nova, ps: Array.from({ length: Math.round(60 * f) }, () => nova(sorteia(0, h))) };
      },
      passo(ctx, e, w, h, dt, t) {
        for (const p of e.ps) {
          p.y -= p.vy * dt;
          p.x += Math.sin(t / 500 + p.fase) * 0.5 * dt;
          if (p.y < h * 0.15) Object.assign(p, e.nova());
          const sobe = Math.min(1, (h - p.y) / (h * 0.85));
          ctx.globalAlpha = Math.max(0, (1 - sobe) * (0.6 + 0.4 * Math.sin(t / 120 + p.fase)));
          const s = p.r * 4;
          ctx.drawImage(brilho(p.cor), p.x - s / 2, p.y - s / 2, s, s);
        }
        ctx.globalAlpha = 1;
      }
    },

    oceano: {
      cria(w, h, f) {
        return Array.from({ length: Math.round(38 * f) }, () => ({ x: sorteia(0, w), y: sorteia(0, h), r: sorteia(2, 7), vy: sorteia(0.3, 0.9), fase: sorteia(0, 6.3) }));
      },
      passo(ctx, ps, w, h, dt, t) {
        ctx.lineWidth = 1;
        for (const p of ps) {
          p.y -= p.vy * dt;
          const x = p.x + Math.sin(t / 700 + p.fase) * 6;
          if (p.y < -12) { p.y = h + 12; p.x = sorteia(0, w); }
          ctx.globalAlpha = 0.55;
          ctx.strokeStyle = 'rgba(170,230,255,.6)';
          ctx.beginPath(); ctx.arc(x, p.y, p.r, 0, 6.283); ctx.stroke();
          ctx.fillStyle = 'rgba(220,245,255,.8)';
          ctx.beginPath(); ctx.arc(x - p.r * 0.35, p.y - p.r * 0.35, p.r * 0.25, 0, 6.283); ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    },

    ouro: {
      cria(w, h, f) {
        return Array.from({ length: Math.round(70 * f) }, () => ({ x: sorteia(0, w), y: sorteia(0, h), r: sorteia(1.5, 4), vx: sorteia(-0.15, 0.15), vy: sorteia(-0.2, 0.05), fase: sorteia(0, 6.3) }));
      },
      passo(ctx, ps, w, h, dt, t) {
        const img = brilho('240,199,94');
        for (const p of ps) {
          p.x += p.vx * dt; p.y += p.vy * dt;
          if (p.x < -10) p.x = w + 10; else if (p.x > w + 10) p.x = -10;
          if (p.y < -10) p.y = h + 10; else if (p.y > h + 10) p.y = -10;
          ctx.globalAlpha = 0.2 + 0.6 * Math.max(0, Math.sin(t / 1100 + p.fase));
          const s = p.r * 4;
          ctx.drawImage(img, p.x - s / 2, p.y - s / 2, s, s);
        }
        ctx.globalAlpha = 1;
      }
    },

    eletrico: {
      cria(w, h, f) {
        const caminho = () => {
          const passo = 40;
          let x = Math.round(sorteia(0, w) / passo) * passo, y = Math.round(sorteia(0, h) / passo) * passo;
          const pts = [[x, y]];
          let horizontal = Math.random() < 0.5;
          for (let i = 0, n = 3 + Math.floor(Math.random() * 4); i < n; i++) {
            const d = passo * (1 + Math.floor(Math.random() * 4)) * (Math.random() < 0.5 ? -1 : 1);
            if (horizontal) x += d; else y += d;
            horizontal = !horizontal;
            pts.push([x, y]);
          }
          let total = 0;
          const seg = pts.slice(1).map((p, i) => { const l = Math.abs(p[0] - pts[i][0]) + Math.abs(p[1] - pts[i][1]); total += l; return l; });
          return { pts, seg, total, pos: -sorteia(0, 400), vel: sorteia(2.5, 5) };
        };
        return { caminho, trilhas: Array.from({ length: Math.round(12 * f) }, caminho), raio: null, proximo: sorteia(1500, 3500) };
      },
      ponto(tr, d) {
        d = Math.max(0, Math.min(tr.total, d));
        for (let i = 0; i < tr.seg.length; i++) {
          if (d <= tr.seg[i]) { const a = tr.pts[i], b = tr.pts[i + 1], k = tr.seg[i] ? d / tr.seg[i] : 0; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
          d -= tr.seg[i];
        }
        return tr.pts[tr.pts.length - 1];
      },
      passo(ctx, e, w, h, dt, t) {
        const img = brilho('190,255,40');
        ctx.lineWidth = 1.5;
        for (let i = 0; i < e.trilhas.length; i++) {
          const tr = e.trilhas[i];
          tr.pos += tr.vel * dt;
          ctx.strokeStyle = 'rgba(182,255,0,.12)';
          ctx.beginPath(); tr.pts.forEach((p, j) => (j ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
          if (tr.pos > 0) {
            const cauda = 70;
            ctx.strokeStyle = 'rgba(200,255,61,.7)';
            ctx.beginPath();
            for (let d = Math.max(0, tr.pos - cauda); d <= tr.pos; d += 6) { const [x, y] = this.ponto(tr, d); d === Math.max(0, tr.pos - cauda) ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
            ctx.stroke();
            const [x, y] = this.ponto(tr, tr.pos);
            ctx.drawImage(img, x - 12, y - 12, 24, 24);
          }
          if (tr.pos - 70 > tr.total) e.trilhas[i] = e.caminho();
        }
        if (!dt) return;
        if (!e.raio && t > e.proximo) {
          const x = sorteia(w * 0.1, w * 0.9), y = sorteia(h * 0.1, h * 0.9), pts = [[x, y]];
          for (let k = 1; k <= 6; k++) pts.push([x + sorteia(-14, 14), y + k * sorteia(8, 14)]);
          e.raio = { pts, fim: t + 260 };
        }
        if (e.raio) {
          if (t > e.raio.fim) { e.raio = null; e.proximo = t + sorteia(2500, 6000); return; }
          ctx.globalAlpha = Math.sin(((e.raio.fim - t) / 260) * Math.PI * 2) > 0 ? 1 : 0.35;
          ctx.strokeStyle = '#e8ff9a'; ctx.lineWidth = 2;
          ctx.beginPath(); e.raio.pts.forEach((p, j) => (j ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
          const f = e.raio.pts[e.raio.pts.length - 1];
          ctx.drawImage(img, f[0] - 20, f[1] - 20, 40, 40);
          ctx.globalAlpha = 1;
        }
      }
    },

    inferno: fogo({ centro: '255,214,120', meio: '255,110,20', borda: '215,28,8', faisca: '255,170,70' }),
    'fogo-azul': fogo({ centro: '200,240,255', meio: '60,150,255', borda: '40,60,215', faisca: '130,205,255' }),

    /* chuva de código: cada coluna desce com um rastro de letras que vai apagando; a primeira letra é mais clara */
    codigo: {
      cria(w, h, f) {
        const tam = w < 600 ? 13 : 16;
        const linhas = Math.ceil(h / tam) + 1;
        const simbolos = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホ0123456789ABCDEF<>/{}[]=+*#$';
        const letra = () => simbolos[Math.floor(Math.random() * simbolos.length)];
        const coluna = (x, espalha) => ({ x, y: espalha ? sorteia(-linhas * 0.5, linhas) : -sorteia(1, linhas * 0.5), vel: sorteia(0.12, 0.36), len: Math.floor(sorteia(8, 24)), letras: Array.from({ length: 32 }, letra) });
        const colunas = [];
        for (let x = 3, i = 0; x < w; x += tam + 3, i++) if (f === 1 || i % 2 === 0) colunas.push(coluna(x, true));
        return { tam, linhas, letra, coluna, colunas };
      },
      passo(ctx, e, w, h, dt) {
        ctx.font = `${e.tam}px 'JetBrains Mono',ui-monospace,Consolas,monospace`;
        ctx.textBaseline = 'top';
        for (const c of e.colunas) {
          c.y += c.vel * dt;
          if (Math.random() < 0.05 * dt) c.letras[Math.floor(Math.random() * c.letras.length)] = e.letra();
          const cabeca = Math.floor(c.y);
          ctx.fillStyle = '#ff2a2a';
          for (let k = 1; k < c.len; k++) {
            const linha = cabeca - k;
            if (linha < 0 || linha > e.linhas) continue;
            ctx.globalAlpha = (1 - k / c.len) * 0.75;
            ctx.fillText(c.letras[linha % c.letras.length], c.x, linha * e.tam);
          }
          if (cabeca >= 0 && cabeca <= e.linhas) {
            ctx.globalAlpha = 0.85;
            ctx.fillStyle = '#ffd0d0';
            ctx.fillText(c.letras[cabeca % c.letras.length], c.x, cabeca * e.tam);
          }
          if (cabeca - c.len > e.linhas) Object.assign(c, e.coluna(c.x, false));
        }
        ctx.globalAlpha = 1;
      }
    },

    /* rastros de luz correndo da direita para a esquerda, mais juntos no meio da tela (como uma estrada vista de lado) */
    velocidade: {
      cria(w, h, f) {
        const cores = ['255,40,40', '255,40,40', '255,40,40', '255,95,60', '255,235,235'];
        const rastro = (x) => ({
          x: x ?? w + sorteia(0, w * 0.4),
          y: h * 0.5 + (Math.random() < 0.5 ? -1 : 1) * Math.pow(Math.random(), 1.7) * h * 0.55,
          len: sorteia(0.06, 0.24) * w, esp: sorteia(1, 3), vel: sorteia(0.008, 0.022) * w,
          cor: cores[Math.floor(Math.random() * cores.length)]
        });
        return { rastro, rs: Array.from({ length: Math.round(64 * f) }, () => rastro(sorteia(-w * 0.2, w))) };
      },
      passo(ctx, e, w, h, dt) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.6;
        for (const r of e.rs) {
          r.x -= r.vel * dt;
          if (r.x + r.len < 0) Object.assign(r, e.rastro());
          ctx.drawImage(traco(r.cor), r.x, r.y - r.esp, r.len, r.esp * 2);
        }
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
      }
    },

    /* chuva fina caindo inclinada e, de vez em quando, um raio vermelho com galho e clarão */
    tempestade: {
      cria(w, h, f) {
        const gota = (y) => ({ x: sorteia(-w * 0.2, w), y: y ?? -sorteia(0, h * 0.3), vel: sorteia(0.012, 0.02) * h, len: sorteia(0.012, 0.03) * h });
        return { gota, gotas: Array.from({ length: Math.round(Math.max(40, Math.min(160, w / 8)) * f) }, () => gota(sorteia(0, h))), atual: null, proximo: sorteia(1200, 3000) };
      },
      faz(w, h) {
        const passo = h / 22;
        let x = sorteia(w * 0.1, w * 0.9), y = 0;
        const fim = sorteia(h * 0.45, h * 0.8), pts = [[x, y]];
        while (y < fim) { x += sorteia(-0.8, 0.8) * passo; y += passo * sorteia(0.6, 1.2); pts.push([x, y]); }
        const i = 2 + Math.floor(Math.random() * Math.max(1, pts.length - 4));
        const galho = [pts[i]], dir = Math.random() < 0.5 ? -1 : 1;
        let [gx, gy] = pts[i];
        for (let k = 0; k < 5; k++) { gx += dir * sorteia(0.3, 1) * passo; gy += passo * sorteia(0.5, 1); galho.push([gx, gy]); }
        return { pts, galho };
      },
      passo(ctx, e, w, h, dt, t) {
        ctx.strokeStyle = 'rgba(200,205,220,.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (const g of e.gotas) {
          g.y += g.vel * dt; g.x += g.vel * 0.25 * dt;
          if (g.y > h) Object.assign(g, e.gota());
          ctx.moveTo(g.x, g.y); ctx.lineTo(g.x - g.len * 0.25, g.y - g.len);
        }
        ctx.stroke();
        if (!dt) return;
        if (!e.atual && t > e.proximo) e.atual = { ...this.faz(w, h), ini: t };
        const r = e.atual;
        if (!r) return;
        const p = (t - r.ini) / 420;
        if (p >= 1) { e.atual = null; e.proximo = t + sorteia(2500, 6500); return; }
        const forca = p < 0.15 || (p > 0.3 && p < 0.45) ? 1 : 0.35 * (1 - p);
        ctx.globalAlpha = 0.12 * forca;
        ctx.fillStyle = '#ff2a2a';
        ctx.fillRect(0, 0, w, h);
        ctx.globalAlpha = forca;
        const linha = (pts) => { ctx.beginPath(); pts.forEach((q, j) => (j ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke(); };
        for (const [larg, cor] of [[7, 'rgba(255,40,40,.3)'], [2.4, '#ff4a4a'], [1, '#fff']]) {
          ctx.lineWidth = larg; ctx.strokeStyle = cor;
          linha(r.pts); linha(r.galho);
        }
        ctx.globalAlpha = 1;
      }
    }
  };

  /* ---------- aplicar ---------- */
  function ligaEfeito(id, alvo) {
    if (alvo.__efeitoTema) { alvo.__efeitoTema.para(); alvo.__efeitoTema = null; }
    const canvas = alvo.querySelector && alvo.querySelector('.fundo-tema canvas');
    if (!canvas) {
      if (alvo.nodeType === 1 && document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => { if (alvo.getAttribute('data-tema') === id) ligaEfeito(id, alvo); }, { once: true });
      }
      return;
    }
    const c = canvas.getContext('2d');
    c.clearRect(0, 0, canvas.width, canvas.height);
    if (efeitos[id]) alvo.__efeitoTema = motor(canvas, efeitos[id]);
  }

  function aplica(id, alvo = document.documentElement, opcoes = {}) {
    id = valido(id);
    const tema = porId[id];
    alvo.setAttribute('data-tema', id);
    carregaFonte(tema, document);
    if (alvo === document.documentElement) {
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', tema.cor);
    }
    if (opcoes.efeito !== false) ligaEfeito(id, alvo);
    return id;
  }

  function guarda(id) {
    try { localStorage.setItem('cat_tema', valido(id)); } catch (e) { /* aparelho sem espaço ou modo privado */ }
  }

  /* no site: ?tema=id mostra um visual sem salvar; senão, o último visual guardado neste aparelho */
  function inicial() {
    let id = null;
    try {
      const q = new URLSearchParams(location.search).get('tema');
      if (q && porId[q]) { previa = q; id = q; }
      else id = localStorage.getItem('cat_tema');
    } catch (e) { /* sem acesso ao armazenamento */ }
    if (id) aplica(id);
  }

  raiz.Temas = { lista, aplica, guarda, inicial, valido, get previa() { return previa; } };
})(window);
