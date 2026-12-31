'use strict';
(() => {
const $=id=>document.getElementById(id);
const brl=c=>(c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const calmo=matchMedia('(prefers-reduced-motion: reduce)').matches;
const zap=t=>`https://wa.me/554298254273?text=${encodeURIComponent(t)}`;
/* cor e foto sempre existem para quem chama: produto sem cor ou cor sem foto não quebra a página */
const cor=(m,k=0)=>m.cores[k]||m.cores[0]||{nome:'',amostra:'#3a3a3e',fotos:[]};
const msgModelo=(m,k)=>Vitrine.esgotado(m)
  ? 'Olá! Quando o modelo '+m.nome+(cor(m,k).nome?' na cor '+cor(m,k).nome:'')+' volta ao estoque?'
  : `Quero fazer uma simulação\nModelo: ${m.categoria==='scooters'?m.nome:m.tipo+' '+m.nome}`+(cor(m,k).nome?`\nCor: ${cor(m,k).nome}`:'');
const foto=(m,k=0,a=0)=>{const fs=cor(m,k).fotos||[];return fs[a]||fs[0]||null;};
const alt=(m,k)=>`${m.tipo} ${m.nome}`+(cor(m,k).nome?`, cor ${cor(m,k).nome}`:'')+(Vitrine.esgotado(m)?', esgotado':'');
const amostras=(m,ativa,mini='')=>m.cores.map((c,k)=>`<button type="button" class="sw ${mini}" data-k="${k}" style="--sw:${esc(c.amostra)}" aria-label="${esc(c.nome)}" title="${esc(c.nome)}" aria-pressed="${k===ativa}"></button>`).join('');
/* Troca a foto junto com a luz. Um carregamento atrasado não substitui a última escolha. */
function troca(camada,f,t,alinhar=false){
  if(!camada||!f||camada.dataset.alvo===f.src)return;
  zeraTroca(camada);
  camada.dataset.alvo=f.src;
  const img=new Image();
  img.alt=t;
  img.onload=()=>{
    if(camada.dataset.alvo!==f.src)return;
    const aplicar=()=>{
      if(camada.dataset.alvo!==f.src)return;
      Vitrine.colocar(camada,img,alinhar);
      camada.style.opacity=1;
    };
    if(calmo||!camada.firstChild)return aplicar();
    camada.style.opacity=0;
    camada._troca=setTimeout(aplicar,175);
  };
  img.onerror=()=>{if(camada.dataset.alvo===f.src){zeraTroca(camada);camada.replaceChildren();}};
  img.src=f.src;
}
function zeraTroca(camada){clearTimeout(camada._troca);delete camada.dataset.alvo;camada.style.opacity=1;}
let modelos=[], sm=null, sk=0, si=0;
let mostruario=null;
let filtro='Todos', visiveis=[], cartoes=[];
const grid=$('linha');
const botaoContato=m=>Vitrine.esgotado(m)?'Consultar reposição':'Quero fazer uma simulação';

const pagamentos=m=>Vitrine.esgotado(m)
  ? '<li class="cred"><b>Modelo esgotado</b><small>Consulte a reposição com a loja.</small></li>'
  : `<li class="cred"><span>Carnezinho da loja · em até ${m.crediario.parcelas}x</span><b>${m.crediario.parcelas}x de <span data-valor="${m.crediario.valor}">${brl(m.crediario.valor)}</span></b><small>Sem cartão de crédito. Cadastro online pelo WhatsApp, só com RG + CPF.</small></li>
  <li class="cartao"><span>Cartão de crédito</span><b>${m.cartao.parcelas}x de <span data-valor="${m.cartao.valor}">${brl(m.cartao.valor)}</span></b></li>
  <li><span>À vista</span><b data-valor="${m.preco}">${brl(m.preco)}</b></li>
  <li><span>A prazo</span><b data-valor="${m.preco_prazo}">${brl(m.preco_prazo)}</b></li>`;
function montaShowroom(ofertas){
  const destaques=new Set(ofertas?.ids || []);
  $('estado-lista').hidden=true;
  document.querySelector('.tools').hidden=false;
  grid.innerHTML=modelos.map((m,i)=>{
    const k=m.cor_capa||0;
    const preco=Vitrine.esgotado(m)
      ? '<strong>Esgotado</strong>Consultar reposição'
      : `<strong>${m.crediario.parcelas}x de ${brl(m.crediario.valor)}</strong><span>no carnezinho</span><span>${brl(m.preco)} à vista</span>`;
    return `<button type="button" class="modelo" role="tab" id="modelo-${i}" aria-controls="oferta" data-id="${esc(m.id)}" data-i="${i}" data-k="${k}" aria-selected="false" style="--i:${i}">
      <span class="m-sel" aria-hidden="true">Selecionado</span>${destaques.has(m.id)?'<span class="m-novo em-oferta">Oferta</span>':m.novidade?'<span class="m-novo">Novidade</span>':''}
      <span class="m-foto"><span class="sombra"></span></span>
      ${m.categoria==='scooters'?'':`<span class="m-tipo">${esc(m.tipo)}</span>`}
      <b class="${m.nome.length>18?'m-longo':''}">${esc(m.nome)}</b>
      <span class="m-preco">${preco}</span>
      <span class="m-cores" aria-label="${m.cores.length} ${m.cores.length===1?'cor':'cores'}">${m.cores.map((c,j)=>`<i data-k="${j}" style="--sw:${esc(c.amostra)}" title="${esc(c.nome)}"></i>`).join('')}</span>
    </button>`;
  }).join('');
  cartoes=[...grid.querySelectorAll('.modelo')];
  cartoes.forEach((b,i)=>fotoCapa(b.querySelector('.m-foto'),modelos[i],+b.dataset.k));
  for(const nome of Filtros.categorias(modelos)){
    const b=document.createElement('button');
    b.type='button';
    b.textContent=nome;
    b.onclick=()=>{filtro=nome;filtrar()};
    $('filtros').append(b);
  }
  filtrar();
}

function sincronizar(i,k){
  const m=modelos[i], b=cartoes[i];
  b.dataset.k=k;
  b.querySelectorAll('i[data-k]').forEach(s=>s.classList.toggle('on',+s.dataset.k===k));
  const alvo=b.querySelector('.m-foto'), camada=alvo.querySelector('.livre'), f=Vitrine.capa(m,k);
  if(!f)camada?.remove();
  else if(!camada)fotoCapa(alvo,m,k);
  else troca(camada,f,alt(m,k),true);
}

function filtrar(){
  const resultados=Filtros.busca(modelos,filtro,$('termo').value);
  visiveis=resultados.map(r=>r.i);
  const n=visiveis.length;
  cartoes.forEach((b,i)=>{
    b.hidden=!visiveis.includes(i);
    b.classList.toggle('oddend',n>1 && n%2===1 && i===visiveis[n-1]);
  });
  for(const {i,cor:k} of resultados){
    if(k>=0 && +cartoes[i].dataset.k!==k)sincronizar(i,k);
  }
  for(const b of $('filtros').children)b.setAttribute('aria-pressed',b.textContent===filtro);
  grid.style.setProperty('--cols',Math.min(n||1,3));
  grid.classList.toggle('single',n===1);
  grid.hidden=!n;
  $('vazio').hidden=!!n;
  $('oferta').hidden=!n;
  if(!n)return;
  if(!sm||!visiveis.includes(si))mostraModelo(visiveis[0],true);
  else if(sk!==+cartoes[si].dataset.k)mostraCor(+cartoes[si].dataset.k,false);
}
function limpar(){
  filtro='Todos';
  $('termo').value='';
  $('busca').hidden=true;
  $('lupa').setAttribute('aria-expanded','false');
  filtrar();
}
$('lupa').onclick=()=>{
  const campo=$('busca');
  campo.hidden=!campo.hidden;
  $('lupa').setAttribute('aria-expanded',!campo.hidden);
  if(!campo.hidden)$('termo').focus();
  else{$('termo').value='';filtrar();}
};
$('termo').oninput=filtrar;
$('termo').onkeydown=e=>{
  if(e.key==='Escape'){e.preventDefault();$('lupa').click();$('lupa').focus();}
};
$('reset').onclick=()=>{limpar();$('lupa').focus()};
$('voltar').onclick=()=>{
  limpar();
  cartoes[si]?.focus({preventScroll:true});
  $('inicio').scrollIntoView({behavior:'instant'});
};
function fotoCapa(alvo,m,k,classe=''){
  const f=Vitrine.capa(m,k);
  if(!f)return;
  const img=new Image();
  img.alt=alt(m,k);
  img.decoding='async';
  if(alvo.classList.contains('m-foto')&&Number(alvo.parentElement.dataset.i)>3)img.loading='lazy';
  img.src=f.src;
  const quadro=Vitrine.quadro(img,true,m);
  quadro.dataset.alvo=f.src;
  if(classe)quadro.classList.add(classe);
  alvo.append(quadro);
}
function mostraModelo(i,primeira){
  const dir=i>=si?'dir':'esq';si=i;sm=modelos[i];sk=+cartoes[i].dataset.k;
  sincronizar(i,sk);
  $('oferta').setAttribute('aria-labelledby',cartoes[i].id);
  $('vejaBOT').hidden=sm.id!=='bot-x26';
  $('s-simular').textContent=botaoContato(sm);
  $('s-entrada').hidden=!mostruario||!Mostruario.disponivel(sm);
  $('linha').querySelectorAll('.modelo').forEach(b=>b.setAttribute('aria-selected',+b.dataset.i===i));
  /* todas as fotos que ainda estão no palco saem; antes só a mais antiga saía, e com cliques rápidos as outras ficavam empilhadas */
  const palco=$('palco');
  palco.querySelectorAll('.livre').forEach(velha=>{
    if(primeira){velha.remove();return;}
    if(velha.dataset.saindo)return;
    velha.dataset.saindo='1';zeraTroca(velha);
    const cs=getComputedStyle(velha);velha.style.opacity=cs.opacity;velha.style.transform=cs.transform==='none'?'':cs.transform;
    velha.classList.remove('entra-dir','entra-esq');velha.classList.add(dir==='dir'?'sai-esq':'sai-dir');
    setTimeout(()=>velha.remove(),600);
  });
  fotoCapa(palco,sm,sk,primeira?'':'entra-'+dir);
  $('s-tag').textContent=`${sm.tipo} · ${sm.cores.length} ${sm.cores.length===1?'cor':'cores'}`;
  const nome=$('s-nome');nome.textContent=sm.nome;nome.classList.toggle('extenso',sm.nome.length>18);nome.classList.remove('anima');void nome.offsetWidth;if(!primeira)nome.classList.add('anima');
  $('s-cores').innerHTML=amostras(sm,sk);$('s-cor').textContent=cor(sm,sk).nome;
  $('s-pagar').innerHTML=pagamentos(sm);
  $('s-simular').href=zap(msgModelo(sm,sk));
  mostruario?.atualizar(si);
  if(!primeira)E('modelo',sm.id,{produto:sm.id});fotoV(sm,sk,Vitrine.capa(sm,sk));
}
function mostraCor(k,registrar=true){
  sincronizar(si,k);
  sk=k;
  const palco=$('palco'),camada=palco.querySelector('.livre:not([data-saindo])'),f=Vitrine.capa(sm,k);
  if(!f)camada?.remove();
  else if(!camada)fotoCapa(palco,sm,k);
  else troca(camada,f,alt(sm,k),true);
  $('s-cores').querySelectorAll('.sw').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.k===k));
  $('s-cor').textContent=cor(sm,k).nome;
  $('s-simular').href=zap(msgModelo(sm,k));
  mostruario?.atualizar(si);
  if(registrar)escolheuCor(sm,k);
  fotoV(sm,k,f);
}
grid.addEventListener('click',e=>{
  const b=e.target.closest('.modelo');
  if(!b)return;
  const i=+b.dataset.i;
  if(i!==si)mostraModelo(i);
  const sw=e.target.closest('.m-cores i');
  if(sw && +sw.dataset.k!==sk)mostraCor(+sw.dataset.k);
  $('oferta').scrollIntoView({block:'start',behavior:calmo?'instant':'smooth'});
  if(!e.detail)$('palco').focus({preventScroll:true});
});
function avancar(passo){
  const n=visiveis.length;
  if(n>1)mostraModelo(visiveis[(visiveis.indexOf(si)+passo+n)%n]);
}
grid.addEventListener('keydown',e=>{
  if(e.key!=='ArrowRight' && e.key!=='ArrowLeft')return;
  e.preventDefault();
  avancar(e.key==='ArrowRight'?1:-1);
  cartoes[si].focus();
});
$('palco').onkeydown=e=>{
  if(e.key==='Enter'||e.key===' '){e.preventDefault();$('palco').click();}
  else if(e.key==='ArrowRight'||e.key==='ArrowLeft')avancar(e.key==='ArrowRight'?1:-1);
};
$('s-cores').addEventListener('click',e=>{const b=e.target.closest('.sw');if(b)mostraCor(+b.dataset.k);});
$('s-ver').addEventListener('click',()=>abrirDetalhe(sm.id,sk));
$('palco').addEventListener('click',()=>{cliqueFoto(sm,sk,Vitrine.capa(sm,sk),'palco');abrirDetalhe(sm.id,sk);});
(()=>{let x0=null;const p=$('palco');p.addEventListener('pointerdown',e=>{x0=e.clientX});p.addEventListener('pointerup',e=>{if(x0===null)return;const dx=e.clientX-x0;x0=null;if(Math.abs(dx)<50)return;avancar(dx<0?1:-1);p.dataset.arrastou='1';setTimeout(()=>delete p.dataset.arrastou,60);});p.addEventListener('click',e=>{if(p.dataset.arrastou)e.stopImmediatePropagation();},true);})();


/* ====== janela: mais fotos e ficha técnica ====== */
let dm=null,dk=0,da=0;
function dFoto(a){const fs=cor(dm,dk).fotos||[];if(!fs.length){zeraTroca($('d-img'));$('d-img').replaceChildren();$('d-contador').hidden=true;return;}da=(a+fs.length)%fs.length;const f=fs[da];fotoV(dm,dk,f);troca($('d-img'),f,`${alt(dm,dk)}, ${(f.angulo||'Foto').toLowerCase()}`,fs.length===1);$('d-fotos').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',i===da));$('d-contador').hidden=fs.length<2;$('d-contador').textContent=`${f.angulo||"Foto"} · ${da+1} de ${fs.length}`;}
function dCor(k){dk=k;const c=cor(dm,k),fs=c.fotos||[],multi=fs.length>1;$('d-cor').textContent=c.nome;$('d-simular').href=zap(msgModelo(dm,k));$('d-amostras').querySelectorAll('.sw').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.k===k));$('d-ant').hidden=!multi;$('d-prox').hidden=!multi;$('d-fotos').hidden=!multi;$('d-fotos').innerHTML=multi?fs.map((f,i)=>`<button type="button" data-a="${i}" aria-pressed="${i===0}" aria-label="Foto: ${esc(f.angulo)}" title="${esc(f.angulo)}"></button>`).join(''):'';
  $('d-fotos').querySelectorAll('button').forEach((b,i)=>{
    const img=new Image();img.alt='';img.loading='lazy';img.src=fs[i].src;b.append(Vitrine.quadro(img,false,dm));
  });
  dFoto(0);
}
const ficha=m=>(m.especificacoes||[]).map(t=>{const i=t.indexOf(':');return i>0?`<div><dt>${esc(t.slice(0,i))}</dt><dd>${esc(t.slice(i+1).trim())}</dd></div>`:`<div class="item"><dt>${esc(t)}</dt></div>`;}).join('');
function abrirDetalhe(id,k=0){
  dm=modelos.find(m=>m.id===id);if(!dm)return;
  $('d-tipo').textContent=`${dm.tipo} · ${dm.cores.length} ${dm.cores.length===1?'cor':'cores'}`;$('d-nome').textContent=dm.nome;
  $('d-amostras').innerHTML=amostras(dm,k);$('d-specs').innerHTML=ficha(dm);$('d-ficha').hidden=!(dm.especificacoes||[]).length;
  $('d-pagar').innerHTML=pagamentos(dm);
  $('d-simular').textContent=botaoContato(dm);
  $('d-entrada').hidden=!mostruario||!Mostruario.disponivel(dm);
  $('d-img').classList.toggle('esgotado',Vitrine.esgotado(dm));
  zeraTroca($('d-img'));$('d-img').replaceChildren();$('d-img').style.opacity=1;dCor(k);
  if(!$('detalhe').open)$('detalhe').showModal();
  document.querySelector('.janela').scrollTop=0;
  document.querySelector('.d-info').scrollTop=0;
}
$('d-amostras').addEventListener('click',e=>{const b=e.target.closest('.sw');if(b){dCor(+b.dataset.k);escolheuCor(dm,+b.dataset.k);}});
$('d-fotos').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b){dFoto(+b.dataset.a);cliqueFoto(dm,dk,foto(dm,dk,da),'miniatura');}});
$('d-ant').onclick=()=>{dFoto(da-1);cliqueFoto(dm,dk,foto(dm,dk,da),'seta');};$('d-prox').onclick=()=>{dFoto(da+1);cliqueFoto(dm,dk,foto(dm,dk,da),'seta');};
(()=>{let x0=null;const el=$('d-principal');el.addEventListener('pointerdown',e=>{x0=e.clientX});el.addEventListener('pointerup',e=>{if(x0===null)return;const dx=e.clientX-x0;x0=null;if(Math.abs(dx)>40&&dm&&cor(dm,dk).fotos?.length>1)dFoto(da+(dx<0?1:-1));});})();
$('detalhe').addEventListener('click',e=>{if(e.target===$('detalhe')||e.target.closest('[data-fechar]'))$('detalhe').close();});

$('detalhe').addEventListener('close',()=>{
  if(dm===sm&&sk!==dk)mostraCor(dk,false);
});

/* Mesmo modelo, cor e galeria nas duas entradas do catálogo. Se o módulo
   opcional não carregar, os cards e os links originais continuam disponíveis. */
function montaMostruario(tema,ofertas){
  const el=$('vitrine');
  if(!el||!sm||!window.Mostruario||!window.Temas?.posicao)return;
  function selecionar(i,k){
    if(!visiveis.includes(i))limpar();
    if(si!==i)mostraModelo(i);
    if(k!=null&&sk!==k)mostraCor(k);
  }
  function todos(){
    limpar();
    $('inicio').scrollIntoView({behavior:'instant'});
    $('titulo').focus({preventScroll:true});
  }
  function simular(){
    mostruario.abrir('sim');
    el.scrollIntoView({behavior:'instant'});
    el.querySelector('.terms h3')?.focus({preventScroll:true});
  }
  function abrirAncora(){
    if(location.hash==='#ofertas'){
      mostruario.abrir('ofertas');
      el.scrollIntoView({behavior:'instant'});
    }else if(location.hash==='#inicio')$('inicio').scrollIntoView({behavior:'instant'});
  }
  try{
    mostruario=Mostruario.montar(el,modelos,{
      tema,ofertas,esc,selecionar,todos,
      aoPausar:valor=>{pausado=valor;sincronizar();},
      corAtual:i=>+cartoes[i].dataset.k,
      detalhes:()=>{cliqueFoto(sm,sk,Vitrine.capa(sm,sk),'vitrine');abrirDetalhe(sm.id,sk);},
      mensagem:(m,k,resumo)=>zap(msgModelo(m,k)+'\n'+resumo)
    });
    let pausado=matchMedia('(prefers-reduced-motion: reduce)').matches;
    let gradeVisivel=!window.IntersectionObserver;
    function sincronizar(){
      Temas.pausa(document.documentElement,pausado||!gradeVisivel);
      Temas.pausa($('giro'),pausado);
    }
    Temas.aplica(tema,document.documentElement,{pausado:pausado||!gradeVisivel});
    if(window.IntersectionObserver){
      new IntersectionObserver(([item])=>{
        gradeVisivel=item.isIntersecting;
        sincronizar();
      }).observe($('inicio'));
    }
    document.body.classList.add('com-vitrine');
    const topo=document.querySelector('.nav .logo');
    topo.href='#vitrine';
    topo.setAttribute('aria-label','Voltar à vitrine');
    topo.onclick=()=>mostruario.abrir('loja');
    $('s-entrada').hidden=!Mostruario.disponivel(sm);
    $('s-entrada').onclick=simular;
    $('d-entrada').onclick=()=>{
      $('detalhe').close();
      selecionar(modelos.indexOf(dm),dk);
      simular();
    };
    abrirAncora();
    addEventListener('hashchange',abrirAncora);
  }catch(erro){
    el.hidden=true;
    mostruario=null;
    document.body.classList.remove('com-vitrine');
    console.warn('Vitrine indisponível. O catálogo continua ativo.',erro);
  }
}

/* ====== rolagem ====== */
let pedido=false;
function aoRolar(){
  if(pedido)return;
  pedido=true;
  requestAnimationFrame(()=>{
    pedido=false;
    const h=document.documentElement, max=h.scrollHeight-h.clientHeight;
    $('progresso').style.transform='scaleX('+(max>0?h.scrollTop/max:0)+')';
    const proxima=$('filme').hidden?$('giro'):$('filme');
    $('barra').classList.toggle('mostra',scrollY>500&&$('inicio').getBoundingClientRect().top<0&&proxima.getBoundingClientRect().top>innerHeight*.4);
  });
}
addEventListener('scroll',aoRolar,{passive:true});
addEventListener('resize',aoRolar);
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]');
  if(!a?.hash)return;
  const alvo=$(a.hash.slice(1));
  if(!alvo)return;
  e.preventDefault();
  alvo.scrollIntoView({behavior:calmo||a.hash!=='#partes'?'instant':'smooth'});
});
$('copiar').onclick=async()=>{const b=$('copiar');try{await navigator.clipboard.writeText('(42) 9825-4273');b.textContent='Número copiado';}catch{const r=document.createRange();r.selectNodeContents($('numero'));const s=getSelection();s.removeAllRanges();s.addRange(r);b.textContent='Selecionado';}setTimeout(()=>{b.textContent='Copiar número'},2500);};

/* atalho do dono: 5 toques seguidos no logo do rodapé abrem o painel (que continua pedindo e-mail e senha); nada aparece na tela */
(()=>{const logo=document.querySelector('.logo-dono');if(!logo)return;let toques=0,ultimo=0;logo.addEventListener('click',()=>{const agora=Date.now();toques=agora-ultimo<800?toques+1:1;ultimo=agora;if(toques>=5){toques=0;location.href='painel/';}});})();

/* ====== estatísticas anônimas (o que o cliente viu e clicou; nada pessoal) ====== */
let estatOn=false;
const E=(tipo,alvo,detalhe,opcoes)=>{if(estatOn)try{Estat.evento(tipo,alvo,detalhe,opcoes);}catch(e){}};
const fotoV=(m,k,f)=>{if(estatOn&&m&&f)try{Estat.fotoVista(f.src,{produto:m.id,cor:cor(m,k).nome});}catch(e){}};
const cliqueFoto=(m,k,f,onde)=>{if(m&&f)E('foto_clique',f.src,{produto:m.id,cor:cor(m,k).nome,onde});};
const escolheuCor=(m,k)=>{if(m)E('cor',m.id+':'+cor(m,k).nome,{produto:m.id,cor:cor(m,k).nome});};
function ligaEstatisticas(){
  if(!window.Estat||!('IntersectionObserver' in window))return;
  estatOn=true;
  try{Estat.iniciar({tema:document.documentElement.dataset.tema||Temas.padrao});}catch(e){estatOn=false;return;}
  if(sm)fotoV(sm,sk,Vitrine.capa(sm,sk));
  /* até onde o cliente chegou: cada parte conta quando o topo dela passa de três quartos da tela */
  const partes={inicio:'#inicio',filme:'#filme',partes:'#partes',carne:'.carne',giro:'#giro',comprar:'#comprar',rodape:'.rodape'};
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){E('secao',e.target.dataset.parte,null,{umaVez:true});io.unobserve(e.target);}}),{rootMargin:'0px 0px -25% 0px'});
  for(const [nome,sel] of Object.entries(partes)){const el=document.querySelector(sel);if(el&&!el.hidden){el.dataset.parte=nome;io.observe(el);}}
  /* foto dos cartões conta como vista quando o cartão aparece na tela */
  const ioC=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;const m=modelos.find(x=>x.id===e.target.dataset.id);if(m){const k=+e.target.dataset.k;fotoV(m,k,Vitrine.capa(m,k));}}),{threshold:.5});
  document.querySelectorAll('#linha .modelo').forEach(a=>ioC.observe(a));
  /* quanto rolou e quanto tempo ficou: enviados quando o cliente sai ou troca de aplicativo */
  let rolou=0,saiu=false;const t0=Date.now();
  const mede=()=>{const h=document.documentElement.scrollHeight;if(h)rolou=Math.max(rolou,Math.min(100,Math.round((scrollY+innerHeight)/h*100)));};
  mede();addEventListener('scroll',mede,{passive:true});
  const sair=()=>{if(!saiu){saiu=true;E('rolagem',null,{pct:rolou});E('tempo',null,{segundos:Math.round((Date.now()-t0)/1000)});}try{Estat.enviar();}catch(e){}};
  addEventListener('pagehide',sair);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')sair();});
  /* pedidos de simulação e de cadastro pelo WhatsApp */
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href*="wa.me"]');if(!a)return;
    let d={botao:'cadastro'};
    if((a.id==='s-simular'||a.id==='v-simular')&&sm)d={produto:sm.id,cor:cor(sm,sk).nome};
    else if(a.id==='d-simular'&&dm)d={produto:dm.id,cor:cor(dm,dk).nome};
    E('whatsapp',d.produto||'cadastro',d);
    try{Estat.enviar();}catch(e){}
  },true);
}
function ocultarSecao(id){
  $(id).hidden=true;
  document.querySelectorAll('a[href="#'+id+'"]').forEach(link=>{link.hidden=true;});
}
async function iniciar(){
  let cat;
  try{cat=await Dados.carregaCatalogo();}
  catch{
    $('estado-lista').textContent='Não foi possível carregar os modelos. Atualize a página.';
    ['filme','partes','giro'].forEach(ocultarSecao);
    return;
  }
  const tema=window.Temas?.previa||window.Temas?.valido(cat.config.tema);
  if(tema&&!Temas.previa){
    if(document.documentElement.dataset.tema!==tema)Temas.aplica(tema);
    if(cat.origem==='supabase')Temas.guarda(tema);
  }
  modelos=Vitrine.ordenar(cat.modelos,cat.config.ofertas);
  if(!modelos.length)$('estado-lista').textContent='Nenhum modelo disponível no momento.';
  else{
    montaShowroom(cat.config.ofertas);
    montaMostruario(tema,cat.config.ofertas);
  }
  if(window.Giro){
    Giro.montar(modelos);
    if(!$('giro').hidden)window.Temas?.aplica('tunel-rubi',$('giro'));
  }else{
    $('giro').hidden=true;
    document.querySelector('.nav a[href="#giro"]')?.parentElement.remove();
  }
  if(window.Passeio)Passeio.montar(modelos);
  else ['filme','partes'].forEach(ocultarSecao);
  aoRolar();
  ligaEstatisticas();
}
iniciar();
})();
