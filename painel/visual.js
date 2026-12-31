/* O fundo e a campanha compartilham uma configuração. Sempre leia a escolha
   da outra aba de novo antes de salvar. */
(function ({Painel:P,Temas:T,Dados:D,Regras:R,Vitrine:V}){
  const {esc,icone}=P, chave='lq_favoritos';
  const estilos={ouro:'Oferta relâmpago',etiqueta:'Etiqueta vermelha',podio:'Oferta em chamas',portal:'Bilhete premiado',pulso:'Festival de ofertas',sol:'Estrela de promoção',cromo:'Turbo cromado',cofre:'Constelação dourada'};
  let favoritos=new Set();
  try { favoritos=new Set(JSON.parse(localStorage.getItem(chave)||'[]')); } catch {}
  const capa=p=>p?.cores?.length && (V.capa(p,p.cor_capa||0)||V.capa(p,0))?.src;
  const foto=p=>capa(p)?`<img src="${esc(P.srcFoto(capa(p)))}" alt="" loading="lazy">`:'';
  async function ler(){
    const [cfg,produtos]=await Promise.all([P.api.leConfig(),P.api.listaProdutos()]);
    const {tema,ofertas}=D.lerVisual(cfg,produtos);
    return {tema:T.valido(tema),ofertas,produtos:produtos.filter(p=>p.visivel!==false && !R.esgotado(p) && p.preco>0).sort((a,b)=>a.ordem-b.ordem)};
  }
  async function salvar({tema,ofertas,produtos}){
    const valor=D.gravarVisual(tema,ofertas,produtos);
    await P.api.salvaConfig({tema:valor});
    if(P.config) P.config.tema=valor;
    P.aviso(P.demo?'Alterações salvas na demonstração.':'Catálogo atualizado.','ok');
  }
  function mini(id,p){
    const nome=p?.nome||'';
    return `<span class="mini pos-${T.posicao(id)}" data-tema="${id}" data-marca="${esc(nome.toUpperCase())}" aria-hidden="true">
      <span class="fundo-tema"><canvas></canvas></span><span class="vehicle">${foto(p)}</span>
      ${!id.startsWith('oferta-') && p ? `<span class="rotulo-mini"><strong>${esc(nome)}</strong><span>${R.brl(p.preco)}</span><i>Simular</i></span>`:''}</span>`;
  }
  function animar(s){
    const liga=m=>T.aplica(m.dataset.tema,m);
    const para=m=>{m.__efeitoTema?.para();m.__efeitoTema=null;};
    const minis=[...s.querySelectorAll('.mini')];
    let obs;
    if('IntersectionObserver' in window){
      obs=new IntersectionObserver(itens=>itens.forEach(i=>{
        if(i.isIntersecting && !s.hidden && i.target.isConnected) liga(i.target); else para(i.target);
      }),{rootMargin:'50px'});
      minis.forEach(m=>obs.observe(m));
    } else minis.forEach(liga);
    return ()=>{obs?.disconnect();minis.forEach(para);};
  }
  function aba(renderizar){
    let versao=0, encerrar, estado;
    return {
      monta(){},
      podeSair(){
        if(estado?.salvando){P.aviso('Aguarde o salvamento.');return false;}
        return !estado?.alterado || confirm('Sair sem salvar as alterações das ofertas?');
      },
      esconde(){versao++;encerrar?.();encerrar=null;estado=null;},
      async mostra(s){
        const n=++versao;
        encerrar?.();
        s.innerHTML='<p class="carregando">Carregando…</p>';
        try {
          const dados=await ler();
          if(n!==versao || s.hidden) return;
          estado={alterado:false,salvando:false};
          renderizar(s,dados,estado);
          encerrar=animar(s);
        } catch(e){if(n===versao)s.innerHTML=`<p class="erro">${esc(e.message || 'Erro ao carregar.')}</p>`;}
      },
      pendente(){return estado?.alterado || estado?.salvando;}
    };
  }
  function fundos(s,{tema,produtos},estado){
    const exemplo=produtos.find(capa);
    const prioridade=t=>t.id===tema?5:favoritos.has(t.base)?4:t.base?3:favoritos.has(t.id)?2:1;
    const lista=T.lista.slice().sort((a,b)=>prioridade(b)-prioridade(a));
    s.innerHTML=`<div class="titulo-gestao"><div><h2>Fundos animados</h2><p>Veja cada fundo no catálogo antes de escolher.</p></div>
      <div class="filtro-temas"><button data-filtro="todos">Todos (${lista.length})</button>
        <button data-filtro="favoritos">${icone('estrela')} Favoritos</button></div></div>
      <ul class="temas-grade">${lista.map(t=>`<li class="tema-cartao" data-id="${t.id}">
        ${mini(t.id,exemplo)}
        <button class="favoritar" aria-label="Favoritar ${esc(t.nome)}" title="Favoritar neste aparelho">${icone('estrela')}</button>
        <div class="tema-texto"><h3>${esc(t.nome)}</h3>${favoritos.has(t.base)?'<span class="relacionado">Combina com seus favoritos</span>':''}<p>${esc(t.descricao)}</p></div>
        <div class="tema-acoes"><a class="botao pequeno claro" href="../?tema=${encodeURIComponent(t.id)}" target="_blank" rel="noopener">Ver no site ${icone('externo')}</a>
          <button class="botao pequeno" data-usar>Usar este</button></div></li>`).join('')}</ul>
      <p hidden class="cartao" data-vazio>Toque na estrela de um fundo para guardá-lo nos favoritos deste aparelho.</p>`;
    const cartoes=[...s.querySelectorAll('.tema-cartao')];
    let filtro='todos';
    function atualizar(){
      let total=0;
      for(const li of cartoes){
        const id=li.dataset.id, ativo=id===tema, favorito=favoritos.has(id);
        li.classList.toggle('ativo',ativo);
        li.querySelector('.favoritar').setAttribute('aria-pressed',favorito);
        const botao=li.querySelector('[data-usar]');
        botao.disabled=ativo||estado.salvando;
        botao.innerHTML=ativo?icone('ok')+' Em uso':'Usar este';
        li.hidden=filtro==='favoritos'&&!favorito;
        if(!li.hidden) total++;
      }
      s.querySelectorAll('[data-filtro]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.filtro===filtro));
      s.querySelector('[data-vazio]').hidden=!!total;
    }
    s.onclick=async e=>{
      const b=e.target.closest('button');
      if(!b||b.disabled) return;
      if(b.dataset.filtro){filtro=b.dataset.filtro;atualizar();return;}
      const id=b.closest('[data-id]')?.dataset.id;
      if(!id) return;
      if(b.classList.contains('favoritar')){
        if(favoritos.has(id)) favoritos.delete(id); else favoritos.add(id);
        try {localStorage.setItem(chave,JSON.stringify([...favoritos]));} catch {}
        atualizar();return;
      }
      if(!b.hasAttribute('data-usar')||estado.salvando) return;
      estado.salvando=true;atualizar();b.textContent='Salvando…';
      try {await salvar({...await ler(),tema:id});tema=id;}
      catch(err){P.aviso(err.message,'erro');}
      finally {estado.salvando=false;atualizar();}
    };
    atualizar();
  }

  function ofertas(s,{ofertas:inicial,produtos},estado){
    const ids=new Set(inicial.ids);
    let estilo=inicial.estilo;
    const exemplo=()=>produtos.find(p=>ids.has(p.id)&&capa(p))||produtos.find(capa);
    s.innerHTML=`<div class="titulo-gestao"><div><h2>Fundo das ofertas</h2>
      <p>Escolha um fundo para todos os produtos em oferta. O fundo dos demais modelos permanece igual. Os preços do cadastro são mantidos.</p></div>
      <a class="botao claro pequeno" href="../#vitrine" target="_blank" rel="noopener" data-conferir>Ver vitrine ${icone('externo')}</a></div>
      <div class="opcoes-ofertas">${Object.entries(estilos).map(([id,nome])=>`<button type="button" class="estilo-oferta" data-estilo="${id}">
        ${mini('oferta-'+id,exemplo())}<span class="nome-placa">${nome}<i>${icone('ok')}</i></span></button>`).join('')}</div>
      <div class="titulo-gestao selecao-titulo"><div><h2>Produtos em oferta</h2><p>Somente modelos disponíveis podem participar.</p></div>
      <button class="botao claro pequeno" data-limpar>Limpar seleção</button></div>
      <div class="selecao-ofertas">${produtos.map(p=>`<label class="linha-oferta"><input type="checkbox" value="${esc(p.id)}" ${ids.has(p.id)?'checked':''}>
        <span class="foto-oferta">${foto(p)}</span><span>${esc(p.nome)}<small>${R.brl(p.preco)} à vista</small></span></label>`).join('')||'<p>Nenhum modelo disponível.</p>'}</div>
      <div class="rodape-oferta"><span role="status"></span><button class="botao" data-salvar>Salvar ofertas</button></div>`;
    const botoes=[...s.querySelectorAll('[data-estilo]')], opcoes=[...s.querySelectorAll('input')];
    const publicar=s.querySelector('[data-salvar]'), limpar=s.querySelector('[data-limpar]');
    function atualizar(trocar=false){
      estado.alterado=estilo!==inicial.estilo||ids.size!==inicial.ids.length||inicial.ids.some(id=>!ids.has(id));
      for(const b of botoes){
        b.setAttribute('aria-pressed',b.dataset.estilo===estilo);
        b.disabled=estado.salvando;
        if(trocar) b.querySelector('.vehicle').innerHTML=foto(exemplo());
      }
      for(const c of opcoes){c.checked=ids.has(c.value);c.disabled=estado.salvando;}
      limpar.disabled=!ids.size||estado.salvando;
      publicar.disabled=!estado.alterado||estado.salvando;
      publicar.textContent=estado.salvando?'Salvando…':'Salvar ofertas';
      s.querySelector('[data-conferir]').hidden=!inicial.ids.length||P.demo;
      s.querySelector('[role=status]').textContent=ids.size ? (ids.size===1?'1 modelo selecionado':ids.size+' modelos selecionados') :
        inicial.ids.length?'Ao salvar, as ofertas sairão da vitrine.':'Sem ofertas ativas';
    }
    botoes.forEach(b=>b.onclick=()=>{estilo=b.dataset.estilo;atualizar();});
    opcoes.forEach(c=>c.onchange=()=>{if(c.checked) ids.add(c.value);else ids.delete(c.value);atualizar(true);});
    limpar.onclick=()=>{ids.clear();atualizar(true);};
    publicar.onclick=async()=>{
      if(estado.salvando || !estado.alterado) return;
      estado.salvando=true;atualizar();
      try {
        const d=await ler();
        if(JSON.stringify(d.ofertas)!==JSON.stringify(inicial)||[...ids].some(id=>!d.produtos.some(p=>p.id===id))){
          throw new Error('Os produtos ou as ofertas mudaram. Reabra esta aba para conferir a seleção atual.');
        }
        const ofertas={estilo,ids:[...ids]};
        await salvar({...d,ofertas});
        inicial=ofertas;
      } catch(err){P.aviso(err.message,'erro');}
      finally {estado.salvando=false;atualizar();}
    };
    atualizar();
  }
  P.abas.visual=aba(fundos);
  P.abas.ofertas=aba(ofertas);
  window.addEventListener('beforeunload',e=>{
    if(P.abas.ofertas.pendente() || P.abas.visual.pendente()){e.preventDefault();e.returnValue='';}
  });
})(window);
