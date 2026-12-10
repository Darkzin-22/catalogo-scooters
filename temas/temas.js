/* Os 12 visuais do site: lista, troca de visual e os efeitos animados desenhados em canvas
   (partículas, estrelas, brasas, bolhas, poeira dourada e circuitos). As cores e o resto do fundo estão no temas.css.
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
