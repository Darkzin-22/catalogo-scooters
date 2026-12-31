/* Painel: lista de produtos, formulário de edição e novo item.
   As contas (cartão e carnê) usam as mesmas regras do site (js/regras.js). */
(function (raiz) {
  const Regras = raiz && raiz.Regras ? raiz.Regras : require('../js/regras.js');
  const CATEGORIAS = [['scooters', 'Scooters'], ['infantil', 'Infantil'], ['patinetes', 'Patinetes']];
  const ERRO_PRECO = 'Digite um valor como 8.999,99';

  /* ---------- contas e regras (testadas em testes/produtos.test.js) ---------- */
  function previa(precoTexto, prazoTexto, parcelas, config) {
    const preco = Regras.paraCentavos(precoTexto);
    const prazo = Regras.paraCentavos(prazoTexto);
    const n = Math.floor(Number(parcelas));
    if (preco == null || prazo == null) return { ok: false, erro: ERRO_PRECO };
    if (!(n >= 1 && n <= 48)) return { ok: false, erro: 'O carnê precisa ter de 1 a 48 parcelas.' };
    const taxa = config && typeof config.taxa_cartao === 'number' ? config.taxa_cartao : Regras.TAXA_PADRAO;
    const nc = (config && config.parcelas_cartao) || Regras.PARCELAS_CARTAO;
    return {
      ok: true, preco, prazo, parcelas: n,
      cartao: `${nc}x de ${Regras.brl(Regras.parcelaCartao(preco, taxa, nc))} no cartão`,
      carne: `${n}x de ${Regras.brl(Regras.parcelaCarne(prazo, n))} no carnê`
    };
  }

  function idUnico(nome, produtos) {
    const base = Regras.slug(nome) || 'produto';
    const usados = new Set(produtos.map(p => p.id));
    if (!usados.has(base)) return base;
    let i = 2;
    while (usados.has(`${base}-${i}`)) i++;
    return `${base}-${i}`;
  }

  function ordemNoFim(categoria, produtos) {
    const daCategoria = produtos.filter(p => p.categoria === categoria);
    const lista = daCategoria.length ? daCategoria : produtos;
    return lista.length ? Math.max(...lista.map(p => p.ordem || 0)) + 10 : 0;
  }

  /* troca o produto com o vizinho de cima (-1) ou de baixo (+1) da mesma categoria; devolve só o que mudou */
  function trocaVizinho(produtos, id, direcao) {
    const alvo = produtos.find(p => p.id === id);
    if (!alvo) return [];
    const grupo = produtos.filter(p => p.categoria === alvo.categoria).map((p, i) => ({ ...p, _i: i }))
      .sort((a, b) => (a.ordem - b.ordem) || (a._i - b._i));
    const pos = grupo.findIndex(p => p.id === id);
    const outro = pos + direcao;
    if (outro < 0 || outro >= grupo.length) return [];
    const original = new Map(grupo.map(p => [p.id, p.ordem]));
    const repetida = new Set(grupo.map(p => p.ordem)).size !== grupo.length;
    if (repetida) { const base = grupo[0].ordem; grupo.forEach((p, i) => { p.ordem = base + i * 10; }); }
    const a = grupo[pos].ordem;
    grupo[pos].ordem = grupo[outro].ordem;
    grupo[outro].ordem = a;
    return grupo.filter(p => p.ordem !== original.get(p.id)).map(({ _i, ...p }) => p);
  }

  function lerFormulario(campos, base) {
    return {
      id: base.id,
      nome: String(campos.nome || '').trim(),
      tipo: String(campos.tipo || '').trim(),
      categoria: campos.categoria,
      ordem: base.ordem,
      visivel: !!campos.visivel,
      novidade: !!campos.novidade,
      cor_capa: base.cor_capa || 0,
      preco: Regras.paraCentavos(campos.preco),
      preco_prazo: Regras.paraCentavos(campos.preco_prazo),
      parcelas_carne: Math.floor(Number(campos.parcelas_carne)),
      cores: base.cores || [],
      especificacoes: Regras.textoParaFicha(campos.ficha)
    };
  }

  const logica = { previa, idUnico, ordemNoFim, trocaVizinho, lerFormulario, ERRO_PRECO };
  if (typeof module !== 'undefined' && module.exports) module.exports = logica;
  if (!raiz || !raiz.Painel) return;

  /* ---------- tela ---------- */
  const Painel = raiz.Painel;
  const esc = Painel.esc;
  const centavosTexto = c => (c != null ? (c / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '');
  const capa = p => { const c = (p.cores || [])[p.cor_capa || 0] || (p.cores || [])[0]; return c && c.fotos && c.fotos[0] ? c.fotos[0].src : ''; };
  let produtos = [];
  let config = null;
  let sujo = false;

  addEventListener('beforeunload', e => { if (sujo) { e.preventDefault(); e.returnValue = ''; } });
  const podeSair = () => !sujo || confirm('Você tem mudanças que não foram salvas. Sair mesmo assim?');

  async function carrega() {
    [produtos, config] = await Promise.all([Painel.api.listaProdutos(), Painel.api.leConfig()]);
    Painel.config = config;
  }

  function formProduto(p, cfg, { aoSalvar, aoVoltar, aoApagar } = {}) {
    const novo = !p;
    const base = p ? JSON.parse(JSON.stringify(p)) : { id: null, ordem: 0, cor_capa: 0, cores: [], categoria: 'scooters', visivel: true, novidade: false, parcelas_carne: 18 };
    const venda = Regras.esgotado(base) ? Regras.modeloDeVenda(base, cfg) : null;
    const f = document.createElement('form');
    f.className = 'form-produto';
    f.noValidate = true;
    f.innerHTML = `
      ${aoVoltar ? '<button type="button" class="botao claro pequeno voltar" data-voltar>← Voltar para a lista</button>' : ''}
      <div class="cartao form-bloco">
        <h3>${novo ? 'Novo item' : esc(base.nome)}</h3>
        <div class="grade-campos">
          <label class="largo">Nome<input name="nome" required maxlength="80" value="${esc(base.nome || '')}" placeholder="Ex.: X26 Mochi"></label>
          <label>Tipo<input name="tipo" required maxlength="60" value="${esc(base.tipo || '')}" placeholder="Ex.: Scooter elétrica"></label>
          <label>Categoria<select name="categoria">${CATEGORIAS.map(([v, t]) => `<option value="${v}"${v === base.categoria ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
        </div>
      </div>
      <div class="cartao form-bloco">
        ${venda ? `
          <h3>Preços de venda · Esgotado</h3>
          <div class="previa" aria-live="polite">
            <b>${Regras.brl(venda.preco)} à vista</b>
            <b>${Regras.brl(venda.preco_prazo)} a prazo</b>
            <span data-venda-carne></span>
            <span>${venda.cartao.parcelas}x de ${Regras.brl(venda.cartao.valor)} no cartão</span>
          </div>
          <p class="fraco pequeno-texto">Enquanto este modelo estiver esgotado, os preços e as parcelas ficam zerados no catálogo. Ao retirar o aviso, voltam a valer os preços-base.</p>
          <details class="form-bloco">
          <summary style="cursor:pointer;font-weight:700">Preços-base para reposição</summary>
        ` : '<h3>Preços</h3>'}
        <div class="grade-campos">
          <label>À vista (R$)<input name="preco" inputmode="decimal" autocomplete="off" value="${centavosTexto(base.preco)}" placeholder="8.999,99"></label>
          <label>A prazo (R$)<input name="preco_prazo" inputmode="decimal" autocomplete="off" value="${centavosTexto(base.preco_prazo)}" placeholder="11.999,99"></label>
          <label>Parcelas do carnê<input name="parcelas_carne" type="number" min="1" max="48" inputmode="numeric" value="${base.parcelas_carne || 18}"></label>
        </div>
        <div class="previa" aria-live="polite"><b data-cartao></b><b data-carne></b><span data-ajuste hidden></span><span class="erro" data-erro hidden></span></div>
        <p class="fraco pequeno-texto">O cartão é calculado com a taxa da maquininha (${String(((cfg && cfg.taxa_cartao) || Regras.TAXA_PADRAO) * 100).replace('.', ',')}%) sobre o preço à vista. O carnê divide o preço a prazo.</p>
        ${venda ? '</details>' : ''}
      </div>
      <div class="cartao form-bloco">
        <h3>No site</h3>
        <label class="marca"><input type="checkbox" name="visivel"${base.visivel !== false ? ' checked' : ''}> Aparece no site</label>
        <label class="marca"><input type="checkbox" name="novidade"${base.novidade ? ' checked' : ''}> Selo "Novidade"</label>
      </div>
      <div class="cartao form-bloco">
        <h3>Ficha técnica</h3>
        <label>Uma linha por item. Use "Nome: valor", por exemplo "Potência: 1.000 W".<textarea name="ficha" rows="6">${esc(Regras.fichaParaTexto(base.especificacoes))}</textarea></label>
      </div>
      <div class="cartao form-bloco" data-cores><h3>Cores e fotos</h3><p class="fraco">Carregando…</p></div>
      <div class="form-acoes">
        <button type="submit" class="botao" data-salvar>${novo ? 'Criar item' : 'Salvar'}</button>
        ${!novo && aoApagar ? '<button type="button" class="botao perigo" data-apagar>Apagar produto</button>' : ''}
      </div>`;

    const campo = n => f.elements[n];
    let parcelasMexidas = !novo;
    const valores = () => ({
      nome: campo('nome').value, tipo: campo('tipo').value, categoria: campo('categoria').value,
      preco: campo('preco').value, preco_prazo: campo('preco_prazo').value, parcelas_carne: campo('parcelas_carne').value,
      visivel: campo('visivel').checked, novidade: campo('novidade').checked, ficha: campo('ficha').value
    });
    function atualiza() {
      const v = valores();
      const pr = previa(v.preco, v.preco_prazo, v.parcelas_carne, cfg);
      if (venda) {
        const n = pr.ok ? pr.parcelas : venda.crediario.parcelas;
        f.querySelector('[data-venda-carne]').textContent = `${n}x de ${Regras.brl(Regras.parcelaCarne(venda.preco_prazo, n))} no carnê`;
      }
      f.querySelector('[data-cartao]').textContent = pr.ok ? pr.cartao : '';
      f.querySelector('[data-carne]').textContent = pr.ok ? pr.carne : '';
      const erro = f.querySelector('[data-erro]');
      const diferenca = pr.ok ? pr.prazo - pr.parcelas * Regras.parcelaCarne(pr.prazo,pr.parcelas) : 0;
      const ajuste = f.querySelector('[data-ajuste]');
      ajuste.hidden = !diferenca;
      ajuste.textContent = diferenca ? 'A soma das parcelas do carnê fica ' + Regras.brl(diferenca) + ' abaixo do total a prazo.' : '';
      const vazio = novo && !v.preco && !v.preco_prazo;
      erro.hidden = pr.ok || vazio;
      erro.parentElement.classList.toggle('vazia',vazio);
      erro.textContent = pr.ok ? '' : pr.erro;
      f.querySelector('[data-salvar]').disabled = !pr.ok || !v.nome.trim() || !v.tipo.trim();
    }
    f.addEventListener('input', e => {
      sujo = true;
      if (e.target.name === 'parcelas_carne') parcelasMexidas = true;
      if (e.target.name === 'categoria' && !parcelasMexidas) campo('parcelas_carne').value = e.target.value === 'scooters' ? 18 : 10;
      atualiza();
    });
    f.addEventListener('change', () => { sujo = true; atualiza(); });
    atualiza();

    /* cores e fotos: vêm do painel/fotos.js quando ele estiver carregado */
    const caixaCores = f.querySelector('[data-cores]');
    const estado = () => JSON.stringify([valores(), base.cor_capa || 0, base.cores]);
    let salvo = estado();
    const editor = Painel.editorCores ? Painel.editorCores(caixaCores, { produto: base, aoMudar: () => { sujo = estado() !== salvo; } }) : null;
    if (!editor) caixaCores.querySelector('p').textContent = 'As fotos são editadas depois de salvar.';

    if (aoVoltar) f.querySelector('[data-voltar]').addEventListener('click', () => { if (podeSair()) { sujo = false; aoVoltar(); } });
    if (!novo && aoApagar) f.querySelector('[data-apagar]').addEventListener('click', async () => {
      if (!confirm(`Apagar "${base.nome}" do catálogo? Isso não tem volta.`)) return;
      const fotos = editor ? editor.fotosDoProduto() : [];
      try {
        await aoApagar(base);
        sujo = false;
        if (editor) await editor.depoisDeSalvar();
        for (const src of fotos) Painel.api.apagaFoto(src).catch(() => {});
      } catch (e) { Painel.aviso(e.message, 'erro'); }
    });
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const botao = f.querySelector('[data-salvar]');
      if (botao.disabled) return;
      if (Painel.fotosOcupadas && Painel.fotosOcupadas()) { Painel.aviso('Espere a foto terminar de enviar.', 'erro'); return; }
      if (editor && !editor.validar()) return;
      caixaCores.inert = true;
      botao.disabled = true;
      const texto = botao.textContent;
      botao.textContent = 'Salvando…';
      try {
        const linha = lerFormulario(valores(), base);
        await aoSalvar(linha, base);
        salvo = estado();
        sujo = false;
        if (editor) editor.depoisDeSalvar();
        if (!novo) { Object.assign(base, linha); f.querySelector('h3').textContent = linha.nome; }
      } catch (err) {
        Painel.aviso(err.message || 'Não foi possível salvar.', 'erro');
      } finally {
        caixaCores.inert = false;
        botao.textContent = texto;
        atualiza();
      }
    });
    return f;
  }

  /* ---------- aba Produtos ---------- */
  function montaProdutos(secao) {
    const {icone} = Painel;
    secao.innerHTML = `<div class="busca-prod">
      <label class="busca">${icone('busca')}<input placeholder="Buscar modelo ou cor" type="search" aria-label="Buscar modelo ou cor"></label>
      <select aria-label="Filtrar produtos">
        <option value="todos">Todos os produtos</option><option value="publicos">Disponíveis</option>
        <option value="ofertas">Em oferta</option><option value="esgotados">Esgotados</option>
        <option value="ocultos">Ocultos</option><option value="fotos">Sem foto de capa</option>
      </select>
      <span class="fraco" role="status"></span>
    </div><div data-corpo><p class="carregando">Carregando…</p></div>`;
    const corpo = secao.querySelector('[data-corpo]');
    const barra = secao.querySelector('.busca-prod');
    const busca = barra.querySelector('input'), filtro = barra.querySelector('select');
    const normaliza = texto => Regras.slug(texto).replaceAll('-', '');
    function filtra() {
      let count=0;
      const termo = normaliza(busca.value);
      corpo.querySelectorAll('.item').forEach(item=>{
        item.hidden=!item.dataset.pesquisa.includes(termo)||!item.dataset.grupos.split(' ').includes(filtro.value);
        if (!item.hidden) count++;
      });
      corpo.querySelectorAll('.bloco-grupo').forEach(gr=>gr.hidden=!gr.querySelector('.item:not([hidden])'));
      barra.querySelector('[role=status]').textContent=count+(count===1?' produto':' produtos');
      corpo.querySelector('[data-nenhum]').hidden=!!count;
    }
    busca.oninput=filtro.onchange=()=>{if(corpo.querySelector('[data-nenhum]')) filtra()};
    function lista() {
      barra.hidden=false;
      const emOferta = raiz.Dados.lerVisual(config,produtos).ofertas.ids;
      corpo.innerHTML = CATEGORIAS.map(([cat, titulo]) => {
        const doGrupo = produtos.filter(p=>p.categoria===cat).sort((a,b)=>a.ordem-b.ordem).map(Regras.precosDeVenda);
        if(!doGrupo.length)return '';
        return `<section class="bloco-grupo"><h3 class="grupo">${titulo}</h3><ul class="lista-produtos">${doGrupo.map((p,i)=>{
          const esgotado=Regras.esgotado(p),oferta=emOferta.includes(p.id),id=esc(p.id),nome=esc(p.nome);
          const termos=normaliza([p.nome,p.tipo,...(p.cores||[]).map(c=>c.nome)].join(' '));
          const grupos=['todos',!p.visivel?'ocultos':esgotado?'esgotados':'publicos',oferta?'ofertas':'',capa(p)?'':'fotos'].join(' ');
          return `<li class="item" data-pesquisa="${termos}" data-grupos="${grupos}">
            <button type="button" class="item-abre" data-editar="${id}" aria-label="Editar ${nome}">
              <span class="item-foto">${capa(p)?`<img src="${esc(Painel.srcFoto(capa(p)))}" alt="" loading="lazy">`:icone('caixa')}</span>
              <span class="item-texto"><b>${nome}</b>
                <span class="item-cores">${(p.cores||[]).map(c=>`<i title="${esc(c.nome)}" style="background:${/^#[a-f0-9]{6}$/i.test(c.amostra)?c.amostra:'#999'}"></i>`).join('')}${p.cores?.length || 0} ${p.cores?.length===1?'cor':'cores'}</span>
              </span>
              <span class="selos">${!p.visivel?'<i class="selo">Oculto</i>':esgotado?'<i class="selo fechado">Esgotado</i>':oferta?'<i class="selo promo">Em oferta</i>':p.novidade?'<i class="selo novo">Novidade</i>':'<i class="selo">Disponível</i>'}</span>
              <span class="precos-item">${Regras.brl(p.preco)}<small>${esgotado?'Esgotado':p.parcelas_carne+'x de '+Regras.brl(Regras.parcelaCarne(p.preco_prazo,p.parcelas_carne))+' no carnê'}</small></span>
            </button>
            <div class="item-opcoes">
              <button type="button" class="botao claro pequeno item-add-cor" data-adicionar-cor="${id}" aria-label="Adicionar cor a ${nome}">${icone('mais')} Cor</button>
              <button class="botao claro pequeno item-lapis" type="button" data-editar="${id}" aria-label="Abrir cadastro de ${nome}">${icone('editar')}<span>Editar</span></button>
            </div>
            <span class="item-ordem">
              <button type="button" data-mover="${id}" data-dir="-1" aria-label="Subir ${nome}"${!i?' disabled':''}>${icone('cima')}</button>
              <button type="button" data-mover="${id}" data-dir="1" aria-label="Descer ${nome}"${i===doGrupo.length-1?' disabled':''}>${icone('baixo')}</button>
            </span></li>`;
        }).join('')}</ul></section>`;
      }).join('') + '<div class="cartao vazio" data-nenhum hidden><b>Nenhum produto encontrado</b><p>Experimente outro nome ou filtro.</p><button class="botao claro pequeno" type="button" data-limpar>Limpar filtros</button></div>';
      corpo.querySelector('[data-limpar]').onclick=()=>{busca.value='';filtro.value='todos';filtra();busca.focus()};
      filtra();
    }

    function edita(id, adicionarCor = false) {
      const p = produtos.find(x => x.id === id);
      if (!p) return lista();
      barra.hidden = true;
      corpo.innerHTML = '';
      corpo.appendChild(formProduto(p, config, {
        aoVoltar: lista,
        aoSalvar: async linha => {
          await Painel.api.salvaProduto(linha);
          Object.assign(p, linha, { cores: JSON.parse(JSON.stringify(linha.cores)) });
          Painel.aviso(Painel.demo ? 'Salvo! (demonstração)' : 'Salvo! Já está no site.', 'ok');
        },
        aoApagar: async base => {
          await Painel.api.apagaProduto(base.id);
          produtos = produtos.filter(x => x.id !== base.id);
          Painel.aviso('Produto apagado.', 'ok');
          lista();
        }
      }));
      if (adicionarCor) corpo.querySelector('[data-nova-cor]')?.click();
      else window.scrollTo(0, 0);
    }

    corpo.addEventListener('click', async e => {
      const add = e.target.closest('[data-adicionar-cor]');
      if (add) return edita(add.dataset.adicionarCor, true);
      const ed = e.target.closest('[data-editar]');
      if (ed) return edita(ed.dataset.editar);
      const mv = e.target.closest('[data-mover]');
      if (!mv) return;
      const mudancas = trocaVizinho(produtos, mv.dataset.mover, Number(mv.dataset.dir));
      if (!mudancas.length) return;
      corpo.querySelectorAll('[data-mover]').forEach(b => { b.disabled = true; });
      try {
        for (const m of mudancas) {
          const p = produtos.find(x => x.id === m.id);
          await Painel.api.salvaProduto({ ...p, ordem: m.ordem });
          p.ordem = m.ordem;
        }
      } catch (err) {
        Painel.aviso(err.message, 'erro');
      }
      lista();
    });

    Painel.abas.produtos.recarrega = async () => {
      try { await carrega(); lista(); } catch (e) { corpo.innerHTML = `<p class="erro">${esc(e.message)}</p>`; }
    };
    Painel.abas.produtos.editaDepois = id => { Painel.abas.produtos.pendente = id; };
  }

  /* ---------- aba Novo item ---------- */
  function montaNovo(secao) {
    secao.innerHTML = '<div data-corpo><p class="carregando">Carregando…</p></div>';
  }
  function mostraNovo(secao) {
    const corpo = secao.querySelector('[data-corpo]');
    const abre = () => {
      corpo.innerHTML = '';
      corpo.appendChild(formProduto(null, config, {
        aoSalvar: async (linha) => {
          linha.id = idUnico(linha.nome, produtos);
          linha.ordem = ordemNoFim(linha.categoria, produtos);
          await Painel.api.criaProduto(linha);
          produtos.push(linha);
          Painel.aviso(Painel.demo ? 'Item criado! (demonstração)' : 'Item criado! Já está no site.', 'ok');
          sujo = false;
          Painel.abas.produtos.pendente = linha.id;
          Painel.irPara('produtos');
        }
      }));
    };
    if (sujo && corpo.querySelector('form')) return;
    (config ? Promise.resolve() : carrega()).then(abre).catch(e => { corpo.innerHTML = `<p class="erro">${esc(e.message)}</p>`; });
  }

  Painel.abas.produtos = {
    monta: montaProdutos,
    async mostra() {
      const aba = Painel.abas.produtos;
      await aba.recarrega();
      if (aba.pendente) {
        const id = aba.pendente;
        aba.pendente = null;
        const botao = document.querySelector(`#aba-produtos [data-editar="${CSS.escape(id)}"]`);
        if (botao) botao.click();
      }
    }
  };
  Painel.abas.novo = { monta: montaNovo, mostra: mostraNovo };
  Painel.formProduto = formProduto;
  Painel.podeSairDoFormulario = () => { const ok = podeSair(); if (ok) sujo = false; return ok; };
})(typeof window !== 'undefined' ? window : null);
