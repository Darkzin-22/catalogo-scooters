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

  function adicionaCor(produto) {
    const cor = { nome: '', amostra: '#888888', fotos: [] };
    produto.cores.push(cor);
    return cor;
  }

  function erroCor(cores, cor, nova) {
    const chave = nome => (nome || '').trim().replace(/\s+/g, ' ').normalize('NFC').toLocaleLowerCase('pt-BR');
    const nome = chave(cor.nome);
    if (!nome) return 'Digite o nome da cor.';
    if (cores.some(c => c !== cor && chave(c.nome) === nome)) return 'Essa cor já existe neste modelo. Escolha outro nome ou adicione fotos à cor existente.';
    if (nova && !cor.fotos.length) return 'Envie pelo menos uma foto da nova cor antes de salvar.';
    return '';
  }

  function amostraPixel([r, g, b, alfa]) {
    if (alfa < 128) return null;
    return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
  }

  const logica = { moveFoto, apagaCor, proximoAngulo, adicionaCor, erroCor, amostraPixel };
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
    const originais = new Map(p.cores.map(c => [c, c.nome]));
    let ativa = p.cores[p.cor_capa] ? p.cor_capa : 0;
    let capaAnterior = p.cores[ativa];
    let tirarFundo = true;
    const dicaEnvio = () => tirarFundo ? 'O primeiro recorte baixa cerca de 60 MB no celular ou 100 MB no computador.' : 'Você pode enviar várias fotos desta cor de uma vez.';
    const mudou = () => aoMudar && aoMudar(p.cores);

    const seletores = () => p.cores.map((c, k) => `
      <button type="button" class="cor-aba" data-cor-tab="${k}" aria-pressed="${ativa === k}">
        <i style="background:${esc(c.amostra)}"></i><span>${esc((c.nome || '').trim() || 'Sem nome')}</span>
        ${k === (p.cor_capa || 0) ? '<small>Capa</small>' : ''}
      </button>`).join('');

    const blocoCor = (c, k) => `
      <div class="cor-bloco" data-k="${k}">
        <div class="cor-topo">
          <span class="cor-amostra" style="background:${esc(c.amostra)}"><input type="color" data-amostra value="${ehHex(c.amostra) ? esc(c.amostra) : '#888888'}" aria-label="Escolher a cor da amostra"></span>
          <input data-nome value="${esc(c.nome)}" maxlength="40" placeholder="Nome da cor (ex. Azul)" aria-label="Nome da cor">
          <label class="marca capa"><input type="radio" name="${grupo}" data-capa${k === (p.cor_capa || 0) ? ' checked' : ''}> Usar como capa</label>
          <button type="button" class="botao perigo pequeno" data-apagar-cor>${originais.has(c) ? 'Apagar cor' : 'Cancelar cor'}</button>
        </div>
        <p class="fraco pequeno-texto">Toque no círculo para escolher a tonalidade ou pegue a cor de uma foto. A primeira foto é a principal desta cor.</p>
        <div class="cor-pipeta" data-seletor hidden>
          <div>Toque na parte da foto que tem a cor desejada. <button type="button" class="botao claro pequeno" data-fechar>Fechar</button></div>
          <img data-previa crossorigin="anonymous" alt="Foto para selecionar a tonalidade">
        </div>
        <div class="cor-envio">
          <label class="enviar-rotulo botao claro"><span>+ Enviar fotos</span><input type="file" accept="image/*" multiple data-enviar></label>
          <label class="marca"><input type="checkbox" data-fundo${tirarFundo ? ' checked' : ''}> Tirar o fundo das fotos novas</label>
        </div>
        <span class="enviar-status" data-status role="status">${dicaEnvio()}</span>
        <ul class="fotos-lista">
          ${c.fotos.map((f, i) => `
            <li class="foto-item" data-i="${i}">
              <span class="foto-img"><img src="${esc(Painel.srcFoto(f.src))}" alt="" loading="lazy"></span>
              <button type="button" class="foto-pipeta" data-pipeta>Pegar cor da foto</button>
              <input data-angulo value="${esc(f.angulo || '')}" maxlength="30" aria-label="Nome do ângulo da foto ${i + 1}">
              <span class="foto-botoes">
                <button type="button" data-mover-foto="-1" aria-label="Mover para a esquerda"${i === 0 ? ' disabled' : ''}>←</button>
                <button type="button" data-mover-foto="1" aria-label="Mover para a direita"${i === c.fotos.length - 1 ? ' disabled' : ''}>→</button>
                <button type="button" data-apagar-foto aria-label="Apagar foto">✕</button>
              </span>
            </li>`).join('')}
        </ul>
      </div>`;

    function desenha() {
      caixa.innerHTML = `
        <div class="cores-cabecalho">
          <h3>Cores e fotos${p.nome ? ' · ' + esc(p.nome) : ''}</h3>
          <button type="button" class="botao pequeno" data-nova-cor>+ Adicionar cor</button>
        </div>
        ${p.cores.length ? `<div class="cores-abas" role="group" aria-label="Cores deste modelo">${seletores()}</div>
        ${blocoCor(p.cores[ativa], ativa)}` : '<p class="fraco">Adicione a primeira cor e envie as fotos deste modelo.</p>'}`;
    }

    function abreCor(k) {
      ativa = k;
      desenha();
      caixa.scrollIntoView({ block: 'start' });
      caixa.querySelector('[data-nome]').focus({ preventScroll: true });
    }

    function validar() {
      for (const [k, c] of p.cores.entries()) {
        if (originais.has(c) && originais.get(c) === c.nome) continue;
        const erro = erroCor(p.cores, c, !originais.has(c));
        if (erro) {
          abreCor(k);
          Painel.aviso(erro, 'erro');
          return false;
        }
        c.nome = c.nome.trim();
      }
      return true;
    }

    function aplicaAmostra(hex) {
      p.cores[ativa].amostra = hex;
      caixa.querySelector('[data-amostra]').value = hex;
      caixa.querySelector('.cor-amostra').style.background = hex;
      caixa.querySelector('.cor-aba[aria-pressed="true"] i').style.background = hex;
      mudou();
    }

    function coletaAmostra(e) {
      const img = e.target;
      if (!img.naturalWidth) return;
      const r = img.getBoundingClientRect();
      const x = Math.floor((e.clientX - r.left) * img.naturalWidth / r.width);
      const y = Math.floor((e.clientY - r.top) * img.naturalHeight / r.height);
      try {
        const ctx = document.createElement('canvas').getContext('2d');
        ctx.drawImage(img, x, y, 1, 1, 0, 0, 1, 1);
        const hex = amostraPixel(ctx.getImageData(0, 0, 1, 1).data);
        if (!hex) return Painel.aviso('Toque em uma parte da scooter fora do fundo transparente.', 'erro');
        aplicaAmostra(hex);
      } catch {
        Painel.aviso('Não foi possível ler a foto. Escolha a tonalidade no círculo.', 'erro');
      }
      caixa.querySelector('[data-seletor]').hidden = true;
    }

    const corDe = el => { const b = el.closest('[data-k]'); return b ? { k: Number(b.dataset.k), c: p.cores[Number(b.dataset.k)] } : {}; };
    const fotoDe = el => { const li = el.closest('[data-i]'); return li ? Number(li.dataset.i) : -1; };

    caixa.addEventListener('input', e => {
      const { c } = corDe(e.target);
      if (e.target.matches('[data-nome]')) {
        c.nome = e.target.value;
        caixa.querySelector('.cor-aba[aria-pressed="true"] span').textContent = c.nome.trim() || 'Sem nome';
      } else if (e.target.matches('[data-amostra]')) return aplicaAmostra(e.target.value);
      else if (e.target.matches('[data-angulo]')) c.fotos[fotoDe(e.target)].angulo = e.target.value;
      else return;
      mudou();
    });

    caixa.addEventListener('change', async e => {
      if (e.target.matches('[data-fundo]')) {
        tirarFundo = e.target.checked;
        caixa.querySelector('[data-status]').textContent = dicaEnvio();
        return;
      }
      if (e.target.matches('[data-capa]')) {
        p.cor_capa = corDe(e.target).k;
        if (originais.has(p.cores[p.cor_capa])) capaAnterior = p.cores[p.cor_capa];
        caixa.querySelector('.cores-abas').innerHTML = seletores();
        mudou();
        return;
      }
      if (!e.target.matches('[data-enviar]')) return;
      const { c } = corDe(e.target);
      const arquivos = [...e.target.files];
      if (!arquivos.length) return;
      const status = caixa.querySelector('[data-status]');
      caixa.inert = true;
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
        caixa.inert = false;
      }
      desenha();
      if (enviadas) {
        mudou();
        Painel.aviso(enviadas === 1 ? 'Foto pronta. Toque em Salvar para ela ir para o site.' : `${enviadas} fotos prontas. Toque em Salvar para elas irem para o site.`, 'ok');
      }
    });

    caixa.addEventListener('click', e => {
      if (e.target.matches('[data-previa]')) return coletaAmostra(e);
      const b = e.target.closest('button');
      if (!b) return;
      if (b.matches('[data-cor-tab]')) {
        ativa = Number(b.dataset.corTab);
        desenha();
        caixa.querySelector('.cor-aba[aria-pressed="true"]').focus({ preventScroll: true });
        return;
      }
      if (b.matches('[data-nova-cor]')) {
        const pendente = p.cores.findIndex(c => !originais.has(c) && !c.nome.trim());
        if (pendente !== -1) return abreCor(pendente);
        adicionaCor(p);
        abreCor(p.cores.length - 1);
        mudou();
        return;
      }
      const { k, c } = corDe(b);
      if (!c) return;
      if (b.matches('[data-pipeta]')) {
        const seletor = caixa.querySelector('[data-seletor]');
        const img = seletor.querySelector('img');
        img.onerror = () => {
          seletor.hidden = true;
          Painel.aviso('Use o círculo para escolher a tonalidade desta foto.', 'erro');
        };
        img.onload = () => seletor.scrollIntoView({ block: 'center' });
        seletor.hidden = false;
        img.src = Painel.srcFoto(c.fotos[fotoDe(b)].src);
        return;
      }
      if (b.matches('[data-fechar]')) {
        caixa.querySelector('[data-seletor]').hidden = true;
        return;
      }
      if (b.matches('[data-apagar-cor]')) {
        if ((originais.has(c) || c.fotos.length) && !confirm(`Remover a cor "${c.nome}" e as fotos dela?`)) return;
        removidas.push(...c.fotos.map(f => f.src));
        const cancelarCapa = !originais.has(c) && k === p.cor_capa;
        apagaCor(p, k);
        if (cancelarCapa && p.cores.includes(capaAnterior)) p.cor_capa = p.cores.indexOf(capaAnterior);
        ativa = p.cor_capa || 0;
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
      validar,
      /* depois de salvar, as fotos tiradas do produto saem do Supabase (as antigas do GitHub ficam) */
      async depoisDeSalvar() {
        capaAnterior = p.cores[p.cor_capa || 0];
        originais.clear();
        for (const c of p.cores) originais.set(c, c.nome);
        if (caixa.isConnected) desenha();
        const usadas = new Set(p.cores.flatMap(c => c.fotos.map(f => f.src)));
        const lista = removidas.splice(0).filter(src => !usadas.has(src));
        for (const src of lista) { try { await Painel.api.apagaFoto(src); } catch (e) { /* fica sobrando no Storage, sem efeito no site */ } }
      },
      fotosDoProduto: () => p.cores.flatMap(c => c.fotos.map(f => f.src))
    };
  };
})(typeof window !== 'undefined' ? window : null);
