/* Painel: cores e fotos de um produto (dentro do formulário de Produtos e de Novo item).
   As mudanças ficam no formulário até o dono tocar em Salvar; fotos apagadas só saem do Supabase depois de salvar. */
(function (raiz) {
  function moveFoto(cor, i, direcao) {
    const j = i + direcao;
    if (j < 0 || j >= cor.fotos.length) return;
    [cor.fotos[i], cor.fotos[j]] = [cor.fotos[j], cor.fotos[i]];
  }

  function apagaCor(produto, k) {
    produto.cores.splice(k, 1);
    const capa = produto.cor_capa || 0;
    if (capa > k) produto.cor_capa = capa - 1;
    else if (capa === k) produto.cor_capa = 0;
    if (produto.cor_capa >= produto.cores.length) produto.cor_capa = 0;
  }

  function proximoAngulo(cor) {
    const usados = cor.fotos.map(f => /^Foto (\d+)$/.exec(f.angulo || '')).filter(Boolean).map(m => Number(m[1]));
    return `Foto ${Math.max(cor.fotos.length, ...usados) + 1}`;
  }

  const logica = { moveFoto, apagaCor, proximoAngulo };
  if (typeof module !== 'undefined' && module.exports) module.exports = logica;
  if (!raiz || !raiz.Painel) return;

  /* ---------- tela ---------- */
  const Painel = raiz.Painel;
  const esc = Painel.esc;
  const ehHex = v => /^#[0-9a-f]{6}$/i.test(v || '');
  let enviando = 0;
  let unico = 0;
  Painel.fotosOcupadas = () => enviando > 0;
  Painel.srcFoto = src => (/^(https?:|blob:|data:)/.test(src) ? src : '../' + src);

  Painel.editorCores = function (caixa, { produto, aoMudar }) {
    const p = produto;
    p.cores = Array.isArray(p.cores) ? p.cores : [];
    p.cores.forEach(c => { c.fotos = Array.isArray(c.fotos) ? c.fotos : []; });
    const removidas = [];
    const grupo = 'capa-' + (++unico);
    let tirarFundo = true;
    const mudou = () => aoMudar && aoMudar(p.cores);

    const blocoCor = (c, k) => `
      <div class="cor-bloco" data-k="${k}">
        <div class="cor-topo">
          <span class="cor-amostra" style="background:${esc(c.amostra)}"><input type="color" data-amostra value="${ehHex(c.amostra) ? esc(c.amostra) : '#888888'}" aria-label="Escolher a cor da amostra"></span>
          <input data-nome value="${esc(c.nome)}" maxlength="40" placeholder="Nome da cor" aria-label="Nome da cor">
          <label class="marca capa"><input type="radio" name="${grupo}" data-capa${k === (p.cor_capa || 0) ? ' checked' : ''}> Capa</label>
          <button type="button" class="botao perigo pequeno" data-apagar-cor>Apagar cor</button>
        </div>
        <ul class="fotos-lista">
          ${c.fotos.map((f, i) => `
            <li class="foto-item" data-i="${i}">
              <span class="foto-img"><img src="${esc(Painel.srcFoto(f.src))}" alt="" loading="lazy"></span>
              <input data-angulo value="${esc(f.angulo || '')}" maxlength="30" aria-label="Nome do ângulo da foto ${i + 1}">
              <span class="foto-botoes">
                <button type="button" data-mover-foto="-1" aria-label="Mover para a esquerda"${i === 0 ? ' disabled' : ''}>←</button>
                <button type="button" data-mover-foto="1" aria-label="Mover para a direita"${i === c.fotos.length - 1 ? ' disabled' : ''}>→</button>
                <button type="button" data-apagar-foto aria-label="Apagar foto">✕</button>
              </span>
            </li>`).join('')}
          <li class="foto-item enviar">
            <label class="enviar-rotulo"><span>+ Enviar fotos</span><input type="file" accept="image/*" multiple data-enviar></label>
            <span class="enviar-status" data-status role="status"></span>
          </li>
        </ul>
      </div>`;

    function desenha() {
      caixa.innerHTML = `
        <h3>Cores e fotos</h3>
        <p class="fraco pequeno-texto">A primeira foto de cada cor aparece primeiro no site. A cor marcada como <b>Capa</b> é a que abre o produto.</p>
        <label class="marca"><input type="checkbox" data-fundo${tirarFundo ? ' checked' : ''}> Tirar o fundo das fotos novas</label>
        <p class="fraco pequeno-texto">Na primeira vez o recortador de fundo é baixado (cerca de 60 MB no celular e 100 MB no computador) e pode demorar um pouco. Depois fica guardado no aparelho.</p>
        <div class="cores-lista">${p.cores.map(blocoCor).join('') || '<p class="fraco">Nenhuma cor ainda.</p>'}</div>
        <button type="button" class="botao claro" data-nova-cor>+ Nova cor</button>`;
    }

    const corDe = el => { const b = el.closest('[data-k]'); return b ? { k: Number(b.dataset.k), c: p.cores[Number(b.dataset.k)] } : {}; };
    const fotoDe = el => { const li = el.closest('[data-i]'); return li ? Number(li.dataset.i) : -1; };

    caixa.addEventListener('input', e => {
      const { c } = corDe(e.target);
      if (e.target.matches('[data-nome]')) c.nome = e.target.value;
      else if (e.target.matches('[data-amostra]')) { c.amostra = e.target.value; e.target.parentElement.style.background = e.target.value; }
      else if (e.target.matches('[data-angulo]')) c.fotos[fotoDe(e.target)].angulo = e.target.value;
      else return;
      mudou();
    });

    caixa.addEventListener('change', async e => {
      if (e.target.matches('[data-fundo]')) { tirarFundo = e.target.checked; return; }
      if (e.target.matches('[data-capa]')) { p.cor_capa = corDe(e.target).k; mudou(); return; }
      if (!e.target.matches('[data-enviar]')) return;
      const { c } = corDe(e.target);
      const arquivos = [...e.target.files];
      const status = e.target.closest('.foto-item').querySelector('[data-status]');
      e.target.closest('.enviar-rotulo').classList.add('ocupado');
      enviando++;
      let enviadas = 0;
      try {
        for (let n = 0; n < arquivos.length; n++) {
          const prefixo = arquivos.length > 1 ? `Foto ${n + 1} de ${arquivos.length}: ` : '';
          try {
            status.textContent = prefixo + 'preparando…';
            const blob = await raiz.Imagem.preparaFoto(arquivos[n], { tirarFundo, aoProgresso: t => { status.textContent = prefixo + t; } });
            status.textContent = prefixo + 'enviando…';
            const url = await Painel.api.enviaFoto(raiz.Imagem.caminhoFoto(p.id, c.nome, Date.now(), blob.type), blob);
            c.fotos.push({ angulo: proximoAngulo(c), src: url, recorte: tirarFundo });
            enviadas++;
          } catch (err) {
            Painel.aviso(`Não deu para usar a foto "${arquivos[n].name}". ${err && err.message ? err.message : ''}`.trim(), 'erro');
          }
        }
      } finally {
        enviando--;
      }
      desenha();
      if (enviadas) {
        mudou();
        Painel.aviso(enviadas === 1 ? 'Foto pronta. Toque em Salvar para ela ir para o site.' : `${enviadas} fotos prontas. Toque em Salvar para elas irem para o site.`, 'ok');
      }
    });

    caixa.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.matches('[data-nova-cor]')) {
        p.cores.push({ nome: 'Nova cor', amostra: '#888888', fotos: [] });
        desenha();
        mudou();
        const campos = caixa.querySelectorAll('[data-nome]');
        const ultimo = campos[campos.length - 1];
        ultimo.focus();
        ultimo.select();
        return;
      }
      const { k, c } = corDe(b);
      if (!c) return;
      if (b.matches('[data-apagar-cor]')) {
        if (!confirm(`Apagar a cor "${c.nome}" e as fotos dela?`)) return;
        removidas.push(...c.fotos.map(f => f.src));
        apagaCor(p, k);
      } else if (b.matches('[data-mover-foto]')) {
        moveFoto(c, fotoDe(b), Number(b.dataset.moverFoto));
      } else if (b.matches('[data-apagar-foto]')) {
        if (!confirm('Apagar esta foto?')) return;
        const [f] = c.fotos.splice(fotoDe(b), 1);
        removidas.push(f.src);
      } else return;
      desenha();
      mudou();
    });

    desenha();
    return {
      /* depois de salvar, as fotos tiradas do produto saem do Supabase (as antigas do GitHub ficam) */
      async depoisDeSalvar() {
        const lista = removidas.splice(0);
        for (const src of lista) { try { await Painel.api.apagaFoto(src); } catch (e) { /* fica sobrando no Storage, sem efeito no site */ } }
      },
      fotosDoProduto: () => p.cores.flatMap(c => c.fotos.map(f => f.src))
    };
  };
})(typeof window !== 'undefined' ? window : null);
