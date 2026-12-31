(function (raiz) {
  'use strict';
  const Temas = raiz.Temas;
  if (!Temas || !Temas.registra) return;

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
 function crate(c,x,y,w,h,brand,type){
   c.save();c.translate(x,y);c.scale(w/500,h/180);
   box(c,type?'#830612':'#1c1e25',0,0,500,178);
   c.lineWidth=1.5;c.strokeStyle='#050407';
   c.strokeRect(0,0,500,178);box(c,'#060306',5,7,490,161);
   box(c,type?'#b61624':'#36313a',6,8,488,158);
   tag(c,brand,229,95,287,88,type?'#ffefdfed':'#f6f2e37f');
   const metal=g(c,0,0,23,0,['#0009','#19030852','#ffffff0f','#eecbdb16','#0901071a','#0008','#1b060a79']);
   for(let i=0;i<21;i++){box(c,metal,0,8,23,158);c.translate(23,0)}
   c.translate(-483,0);
   for(let j=0;j<2;j++){
     const k=176*j;
     line(c,'#d193864f',2,0,k+1,500,k+1);
     for(const px of [0,469]){
       box(c,type?'#71222d':'#39353c',px,k*.94,31,12);
       box(c,'#11121b',px+6,k*.94+3,14,6);
     }
   }
   for(const n of [16,456,481]){
    box(c,g(c,n,0,n+7,0,['#100306','#fff0dd75','#1e040c']),n,4,7,169);
    for(let i=0;i<4;i++)box(c,'#1a1818',n-2,13+i*47,11,6);
   }
   for(let i=0;i<6;i++)box(c,'#fff1da88',390,31+6*i,25+11*cos(i),2);
   for(let i=0;i<6;i++)box(c,'#ffe6cf88',41+6*i,131,3,16);
   box(c,'#ffffb985',419,124,20,18);
   box(c,g(c,0,0,0,172,['#ffe6c91a','#10000500','#1c001060']),0,0,500,178);
   c.restore();
 }
 scenes.patio=(c,w,h,{x,y,r,brand,thin})=>{
   const f=y+r*.45,n=thin?r*.51:r*.54;
   box(c,g(c,0,0,0,f,['#0e0d19','#352034','#a22f3c','#fa8c68']),0,0,w,h);
   light(c,x+.21*r,f-r*.83,r*1.8,r*1.2,'#ffb56aee');
   for(const d of [-1,1]){
    c.save();c.translate(x+1.03*r*d,f-r*.2);c.scale(d*r/250,r/250);
    for(let i=0;i<6;i++){
     const color=i<4?'#250d18':'#200e1699',a=74*i;
     line(c,color,12,34,-80-a,84,-80-a);line(c,color,6,40,-80-a,80,-151-a);
     line(c,color,5,80,-80-a,40,-151-a);
    }
    line(c,'#190c14',11,36,60,36,-500);line(c,'#190c14',10,83,60,83,-500);
    line(c,'#190c14',18,130,-308,-320,-365);
    for(let i=-275;i<105;i+=33)line(c,'#2e1420',4,i,-327+i*.12,i+27,-311+i*.12);
    line(c,'#1b0d14',6,137,-295,-317,-350);
    line(c,'#210d14',3,56,-485,-313,-365);
    c.restore();
   }
   box(c,g(c,0,f,0,h,['#68403d','#281821','#08080c','#08070a']),0,f,w,h-f);
   for(let i=-15;i<=15;i++)line(c,'#0d090b88',1,x+i*.24*r,f,x+i*1.2*r,h);
   const cw=n*2.91;
   for(let i=-3;i<=4;i++){
     const xx=x+(i-.50)*cw;
     crate(c,xx,f-n,cw,n,brand,i%2!==0);
     if(i!==0)crate(c,xx,f-2*n,cw,n,brand,i%2===0);
     if(i<-1||i>1)crate(c,xx,f-3*n,cw,n,brand,i%2!==0)
   }
   for(let i=0;i<3;i++)line(c,'#ddbba98a',r*.018,0,f+(.18+i*.53)*r,w,f+(.18+i*.53)*r);
   light(c,x,f,r*2.9,r*.4,'#ee121d66');
   tex(c,w,h);
   return (a,t)=>{
    const px=x+sin(t*.52)*r*.088,py=f-n*2.5-.08*r*cos(t*.87);
    for(const side of [-1,1]){
      line(a,'#0b090e',2,px+side*cw*.44,py,px+side*cw*.27,py-r*.48);
      line(a,'#0b090e',2,px+side*cw*.27,py-r*.48,px+side*cw*.27,-2);
    }
    box(a,'#231a21',px-cw*.5,py-4,cw,6);crate(a,px-cw*.5,py,cw,n,brand,true);
    for(const side of [-1,1])light(a,px+side*cw*.46,py+2,r*.19,r*.08,'#ffe19cbd');

   }
 };
     // Cenários em coordenadas relativas à altura da scooter.
     const ambientes={forja:['#140f10','#ff5022'],tinta:['#131317','#e61431'],hangar:['#181921','#ee3542']};
     for(const [nome,[fundo,tom]] of Object.entries(ambientes)){
       scenes[nome]=(c,w,h,{x,y,r,brand,thin})=>{
         const f=y+.39*r;
         const aço=g(c,0,y-r,0,y-.4*r,['#676774','#eeeef4','#fafafa','#90909e','#363642','#fafafa']);
         const placa=(v,tam,cor='#fff3ed',larg=2.12)=>tag(c,brand,x,y+v*r,r*larg,r*Math.min(tam,3.3/brand.length),cor);
         const pol=(color,...p)=>{
           c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(x+p[i]*r,y+p[i+1]*r);
           c.closePath();c.fillStyle=color;c.fill();
         };
         box(c,g(c,0,0,0,f,['#060508',fundo,'#08070a']),0,0,w,h);
         light(c,x,y-.42*r,2.2*r,1.7*r,tom+'52');
         if(nome==='hangar'||nome==='forja'){
           const portao=nome==='hangar';
           for(let i=-16;i<=16;i++){
             const u=x+i*.24*r;
             if(portao){
               const v=f-(i+16)*r*.14;
               box(c,g(c,0,v,0,v+.14*r,['#54545c','#232329','#151518','#050508']),0,v,w,.14*r);
             }else{
               box(c,g(c,u,0,u+r*.24,0,['#09090c','#252429','#100f13','#050508']),u,0,.24*r,f);
               for(const v of [-1.14,-.23])oval(c,'#55515a',u+.03*r,y+v*r,.011*r,.011*r);
             }
           }
           for(const d of [-1,1]){
             const u=x+d*1.12*r;
             box(c,tom,u,0,r*.025,f);light(c,u,y-.29*r,r*.35,r*1.6,tom+'b5');
             if(portao)for(let j=0;j<11;j++)pol('#ebad37',d*1.15,j*.14-1.11,d*1.29,j*.14-1.2,d*1.29,j*.14-1.14,d*1.15,j*.14-1.05);
           }
           placa(-.62,.48,portao?'#edeae4':aço);
         }else{
           c.save();c.translate(x,y-.43*r);c.rotate(-.17);
           for(let i=0;i<145;i++){
             const v=(i-72)*r*.006;
             box(c,i%9===0?'#730517':i%5===0?'#ae001b':tom,-r*(1.13+.17*sin(i*.18)+.14*sin(i)),v,r*(2.32+.23*cos(i*1.32)),r*.008);
           }
           for(let i=0;i<100;i++)oval(c,tom,1.33*r*cos(i*37),r*.62*sin(i*4),.025*r,.005*r);
           tag(c,brand,0,0,2*r,.38*r,'#fff');c.restore();
         }
         box(c,g(c,0,f,0,h,['#26252b','#09090d','#050507']),0,f,w,h-f);
         if(nome==='hangar')for(const d of [-1,1])line(c,tom,.023*r,x+d*.84*r,f,x+d*2*r,f+1.22*r);
         light(c,x,f,r*1.64,r*.22,tom+'55');contato(c,x,y,r);tex(c,w,h);
         return(a,t)=>{
           if(nome!=='hangar'){
             for(let i=0;i<32;i++){
               const k=(i*.618+t*.089)%1,u=x+1.43*r*sin(i*37+.18*t),v=y+r*(nome==='forja'?.33-k*1.5:k*1.52-1.24);
               a.save();a.globalAlpha=sin(PI*k)*.84;a.translate(u,v);a.rotate(t+i);
               oval(a,nome==='forja'?'#ffae48':'#ef2644',0,0,r*.018,r*.006);a.restore();
             }
           }else{
             a.globalAlpha=.53+.23*sin(t*2);for(const d of [-1,1])light(a,x+d*1.1*r,f,.17*r,.64*r,tom+'80');
           }
         };
       };
     }
     // Os identificadores das cinco opções continuam os mesmos para preservar as escolhas salvas.
     // Medidas da arte em centésimos da meia altura da foto.
     const murais = {
       alpino: cruzado, torii: tunel, letreiro: arena, autodromo: eco, galeria: cartazes
     };
     for (const [id, criar] of Object.entries(murais)) {
       scenes[id]=(c,w,h,{x,y,r,brand,dpr,thin,mini})=>{
         const escala=r/100, piso=y+.33*r;
         const largura=max(x,w-x)/escala, topo=y/escala;
         const densidade=min(5,max(1.1,escala*dpr*(id==='torii'?1.65:1)));
         // Pré-renderiza cada padrão uma só vez, inclusive os textos contornados.
         function textura(l,a,pintar){
           const canvas=document.createElement('canvas');
           canvas.width=Math.ceil(l*densidade);
           canvas.height=Math.ceil(a*densidade);
           const b=canvas.getContext('2d');
           b.scale(canvas.width/l,canvas.height/a);
           pintar(b);
           return canvas;
         }
         const prefixo='TRICICLO ELÉTRICO ';
         const longo=brand.startsWith(prefixo)&&brand.length>prefixo.length;
         const modelo=longo?brand.slice(prefixo.length):brand;
         function nome(b,u,v,l,a,cor,contorno=false){
           if(longo){
             imprimir(b,prefixo.trim(),u,v-a*.38,l,.24*a,cor,false);
             imprimir(b,modelo,u,v+a*.16,l,.68*a,cor,contorno);
           }else imprimir(b,modelo,u,v,l,a,cor,contorno);
         }
         function imprimir(b,texto,u,v,l,a,cor,contorno){
           b.save();b.translate(u,v);
           b.font='italic 900 100px Velo,Saira,Arial,sans-serif';
           b.textAlign='center';b.textBaseline='alphabetic';
           const m=b.measureText(texto);
           const altura=m.actualBoundingBoxAscent || 72;
           b.scale(l/max(m.width,1),a/altura);
           if(contorno){
             b.strokeStyle=cor;b.lineWidth=1.75;b.lineJoin='round';
             b.strokeText(texto,0,altura/2);
           }else{
             b.fillStyle=cor;b.fillText(texto,0,altura/2);
           }
           b.restore();
         }
         // Limita a compressão horizontal nos nomes mais compridos.
         const fator=min(1,10/max(1,modelo.length));
         function faixa(l,a,letras,fundo,modo='setas'){
           return textura(l,a,b=>{
             if(fundo)box(b,fundo,0,0,l,a);
             const marca=modo==='contorno'?0:a*.65;
             const espaco=l-marca;
             nome(b,espaco/2,a/2,espaco*.90,a*.66*fator,letras,modo==='contorno');
             if(!marca)return;
             if(modo==='xadrez'){
               const q=a*.129;
               for(let i=0;i<4;i++)for(let j=0;j<4;j++)
                 if((i+j)%2===0)box(b,letras,espaco+i*q,.242*a+j*q,q+.1,q+.1);
             }else{
               for(let i=0;i<3;i++){
                 b.save();b.translate(espaco+a*(.04+.15*i),a*.50);
                 b.globalAlpha=1-.27*i;b.transform(1,0,-.33,1,0,0);
                 box(b,letras,-a*.053,-a*.25,a*.105,a*.50);b.restore();
               }
             }
           });
         }
         function repetir(a,tela,l,alt,offset,v,alcance=largura+100){
           const inicio=offset-l*Math.ceil((alcance+offset)/l);
           for(let u=inicio;u<alcance;u+=l)a.drawImage(tela,u,v-alt/2,l+.13,alt);
         }
         box(c,g(c,0,0,0,piso,['#08070c','#260714','#100a10']),0,0,w,h);
         box(c,g(c,0,piso,0,piso+r*.85,['#320a17','#130911','#08080b','#050508']),0,piso,w,h-piso);
         light(c,x,piso,r*1.95,.68*r,'#ed073651');
         contato(c,x,y,r);
         tex(c,w,h);
         const passo=criar({largura,topo,mini,faixa,nome,repetir,textura,fator});
         const vinheta=g(c,0,0,0,piso,['#06040bca','#0c030d22','#10020b08','#12020a36','#05040796']);
         const sombraTexto=!thin && g(c,0,0,x,0,['#08070bd9','#08070bcb','#08070b99','#08070b10','#08070b00']);
         return (a,t)=>{
           a.save();a.beginPath();a.rect(0,0,w,piso);a.clip();
           a.translate(x,y);a.scale(escala,escala);
           passo(a,t);
           a.restore();
           box(a,vinheta,0,0,w,piso);
           if(sombraTexto)box(a,sombraTexto,0,0,x,piso);
           line(a,'#ff526a94',max(1,r*.005),0,piso,w,piso);
         };
       };
     }

     function cruzado({largura,topo,faixa,repetir}){
       const fundo=faixa(218,61,'#b31940',null,'contorno');
       const clara=faixa(111,32,'#190913','#fce6dc','xadrez');
       const rubi=faixa(166,50,'#fff6ec','#ef1034');
       const limite=largura+topo;
       return (a,t)=>{
         for(let j=-Math.ceil(topo/61);j<=1;j++)
           repetir(a,fundo,218,61,7*t+j*38,j*61-40);
         function fita(tela,l,h,v,ang,pos){
           a.save();a.translate(0,v);a.rotate(ang);
           box(a,'#05020791',-limite,-h/2-3,2*limite,h+11);
           repetir(a,tela,l,h,pos,0,limite);
           for(const s of [-1,1])line(a,'#fff8eb90',.45,-limite,s*(h/2-1.4),limite,s*(h/2-1.4));
           a.restore();
         }
         fita(clara,111,32,-53,.235,12+14*t);
         fita(rubi,166,50,-29,-.29,-62-21*t);
       };
     }

     function eco({topo,faixa,repetir}){
       const branco=faixa(202,60,'#fff5ee',null,'xadrez');
       const vermelho=faixa(202,60,'#ec0d37',null,'xadrez');
       const linhas=faixa(182,49,'#f73252',null,'contorno');
       return (a,t)=>{
         a.save();a.transform(1,-.075,-.12,1,0,-45);
         const u=-72-20*t;
         for(let i=-Math.ceil((topo+55)/48);i<4;i++){
           if(i<-1||i>1)repetir(a,linhas,182,49,i*29-5*t,i*48);
         }
         for(const lado of [-1,1]){
           for(let i=0;i<3;i++){
             a.globalAlpha=1-i*.29;
             repetir(a,linhas,182,49,15*t+lado*36+i*2.2,lado*(47+i*4.6));
           }
         }
         a.globalAlpha=1;
         repetir(a,vermelho,202,60,u+3,3);
         repetir(a,branco,202,60,u,0);
         a.restore();
       };
     }

     function cartazes({largura,topo,nome,textura,fator}){
       const cores=[['#ed1437','#14080c','#ffebde'],['#0e0d13','#f52749','#f2dedc'],['#eedfd9','#190c10','#e91435']];
       const l=98,h=133;
       const artes=cores.map(([papel,tinta,destaque],i)=>textura(l,h,b=>{
         box(b,papel,0,0,l,h);
         box(b,tinta,5,6,87,.7);box(b,tinta,5,125,87,.7);
         for(let j=0;j<23;j++)box(b,tinta,57+1.48*j,9,j%3?.54:1,6);
         for(let j=0;j<4;j++)box(b,tinta,6+3*j,9,1.9,6);
         b.save();b.translate(49,64);b.rotate(i===2?-.22:-.095);
         for(let k=-2;k<=2;k++){
           const cheio=k===0||k===i-2;
           nome(b,0,k*18,88,15*fator,k===0?destaque:tinta,!cheio);
         }
         b.restore();
         for(let j=0;j<3;j++)for(let k=0;k<18;k++){
           if((j+k)%2===0)box(b,tinta,6+k*3,114+j*3,3,3);
         }
         box(b,destaque,67,114,25,9);
         tex(b,l,h);
       }));
       return (a,t)=>{
         a.save();a.transform(1,-.10,.10,1,0,-48);
         const n=Math.ceil((largura+topo*.1)/100)+1;
         for(let i=-n;i<=n;i++){
           const pos=i*41+t*(i%2?-9:9);
           const j0=Math.floor((-topo-largura*.1-pos)/135);
           for(let j=j0;j*135+pos<95+largura*.1;j++){
             const arte=artes[((i+j)%3+3)%3];
             a.drawImage(arte,i*100-49,j*135+pos,l,h);
           }
         }
         a.restore();
       };
     }

     // As duas superfícies curvas usam texturas contínuas. O recorte em tiras
     // acompanha a inclinação local para preservar a borda do letreiro.
     function projetar(a,im,larg,deslocamento,tiras){
       for(const [x,dx,y,alt,dy,u,du] of tiras){
         const pos=((u+deslocamento)%larg+larg)%larg;
         const px=im.width/larg;
         const vis=min(du,larg-pos);
         const largura=dx*vis/du;
         a.save();a.transform(1,dy/dx,0,1,x,y);
         a.drawImage(im,pos*px,0,vis*px,im.height,0,0,largura+.22,alt);
         if(vis<du)a.drawImage(im,0,0,(du-vis)*px,im.height,largura,0,dx-largura+.22,alt);
         a.restore();
       }
     }

     function arena({largura,topo,faixa,mini,textura}){
       const grande=faixa(158,46,'#fff9ee','#f31339');
       const pequena=faixa(125,32,'#fa244d','#11090f','xadrez');
       const luzes=textura(4,4,b=>{
         box(b,'#07060955',0,0,4,.49);box(b,'#07060955',0,0,.49,4);
       });
       const lim=min(largura,305),n=mini?48:112;
       const curva=u=>.00164*u*u;
       const pos=u=>u+.000004*u*u*u;
       function faixaCurva(v,alt){
         return Array.from({length:n},(_,i)=>{
           const du=2*lim/n,u=i*du-lim;
           return [u,du,v-curva(u),alt,curva(u)-curva(u+du),pos(u),pos(u+du)-pos(u)];
         });
       }
       const cima=faixaCurva(-98,37),centro=faixaCurva(-57,50),baixo=faixaCurva(-3,37);
       return (a,t)=>{
         projetar(a,pequena,125,-14*t,cima);
         projetar(a,grande,158,50+19*t,centro);
         projetar(a,pequena,125,11-14*t,baixo);
         a.save();a.scale(.5,.5);box(a,a.createPattern(luzes,'repeat'),-2*lim,-2*topo,4*lim,2*topo+70);a.restore();
       };
     }

     function tunel({largura,topo,faixa,nome,textura,mini}){
       const l=132,alt=158;
       const texto=faixa(l,38,'#fff5e9','#f10d36');
       const vazado=faixa(l,32,'#f42b50','#170611','contorno');
       const parede=textura(l,alt,b=>{
         box(b,'#10080c',0,0,l,alt);
         for(const v of [0,32,96,128])b.drawImage(vazado,0,v,l,31);
         b.drawImage(texto,0,60,l,38);
         for(const v of [3,57,101,155])box(b,'#fe3556',0,v,l,.65);
       });
       const n=mini?48:min(240,Math.ceil(largura*.96)),lim=min(largura,322);
       const fundo=46;
       function plano(d){
         const du=(lim-fundo)/n;
         const pos=u=>d*(.43*(u-fundo)+118*(1-55/(u-fundo+55)));
         return Array.from({length:n},(_,i)=>{
           const u=fundo+i*du;
           const k=.53*(1+(u+du*.5-fundo)/66);
           const x=d===1?u:-u-du;
           const v=pos(u),z=pos(u+du);
           return [x,du,-alt*k/2,alt*k,0,min(v,z),Math.abs(z-v)];
         });
       }
       const esq=plano(-1),dir=plano(1);
       return (a,t)=>{
         a.save();a.translate(0,-42);
         for(let j=-4;j<=2;j++){
           if(j)nome(a,0,j*21,85,16,'#b71a3e',true);
         }
         nome(a,0,0,85,16,'#fff6f0');
         projetar(a,parede,l,24*t+66,esq);
         projetar(a,parede,l,-24*t,dir);
         for(const d of [-1,1]){
           line(a,'#ff6a7b',.9,d*fundo,-42,d*fundo,42);
           light(a,d*fundo,0,20,87,'#ff173739');
           for(const s of [-1,1])line(a,'#ff3854',1,d*fundo,42*s,d*lim,(42+(lim-fundo)*.634)*s);
         }
         a.restore();
       };
     }

     scenes.painel=(c,w,h,{x,y,r,brand,thin})=>{
       // A escala acompanha a foto, inclusive na miniatura e no simulador.
       const R=max(1,min(r*1.23,w*.453,max(w*.18,min(x,w-x)*.935)));
       const cy=y+.195*r, piso=y+.715*r;
       const ang=v=>PI*(1.055+.89*v);
       const metal=g(c,-95,-52,91,-12,['#555660','#d1cdd1','#393941','#767983','#24232b','#81838b']);
       const arco=(a,cor,esp,raio,de,ate)=>{
         a.beginPath();a.arc(0,0,raio,ang(de),ang(ate));
         a.strokeStyle=cor;a.lineWidth=esp;a.stroke();
       };
       const risco=(a,cor,esp,de,ate,v)=>{
         const cs=cos(ang(v)),sn=sin(ang(v));
         line(a,cor,esp,de*cs,de*sn,ate*cs,ate*sn);
       };
       box(c,g(c,0,0,0,h,['#09090d','#190e17','#07070b','#050507']),0,0,w,h);
       light(c,x,cy-.42*R,2.6*R,1.25*R,'#910e32a6');
       // Estampa em contorno discreta por trás do instrumento.
       c.save();c.translate(x,cy);c.rotate(-.095);
       const assinatura=brand.replace(/^TRICICLO ELÉTRICO /,'');
       const tipo=R*.31;
       c.font='italic 900 '+tipo+'px Velo,Arial,sans-serif';
       c.textAlign='center';c.textBaseline='middle';c.strokeStyle='#ef254532';c.lineWidth=max(.7,R*.004);
       for(let j=-5;j<=0;j++)for(let i=-3;i<=3;i++)
         c.strokeText(brand,(i*1.96+(j%2)*.87)*R,(j-.44)*tipo,1.81*R);
       c.restore();
       c.save();c.translate(x,cy);c.scale(R/100,R/100);
       oval(c,'#08080c',0,0,104,104,'#ffffff15',.46);
       oval(c,g(c,0,-99,0,45,['#202128','#0b0d12','#111015']),0,0,99,99);
       for(let i=41;i<=79;i+=2)arco(c,'#ffffff08',.38,i,0,1);
       arco(c,metal,.96,102,-.038,1.038);
       arco(c,'#c40127',1.12,102,.75,1.038);
       arco(c,'#fff4f450',.38,100,-.035,1.035);
       arco(c,'#08080a',8.5,94,-.005,1.005);
       arco(c,'#d00b32',6.5,81,.75,1.012);
       arco(c,'#ff6073',.6,84,.75,1.012);
       for(let i=0;i<=80;i++){
         const maior=i%10===0,meio=i%5===0;
         risco(c,maior?'#f8f4ee':i>=60?'#ffd0cd':'#9c9da6',maior?1.34:meio?.95:.45,maior?78:meio?81:84,88,i/80);
       }
       for(let i=0;i<=8;i++){
         const t=ang(i/8);
         tag(c,String(i),69*cos(t),69*sin(t),12,thin?12:11,i>=6?'#ff6475':'#f3f2ed');
       }
       light(c,0,0,56,51,'#c819382e');
       tag(c,brand,0,-37,87,15,'#c9c6d3');
       c.restore();
       box(c,g(c,0,cy,0,piso,['#08070b00','#080709f8']),0,cy,w,h-cy);
       box(c,g(c,0,piso,0,y+r*1.22,['#2c131e','#0d0a0f','#060609']),0,piso,w,h-piso);
       light(c,x,piso,1.7*r,.21*r,'#be163d70');
       contato(c,x,y,r);tex(c,w,h);
       // Subidas, trocas e desaceleração. Inclinação nula nos dois extremos do ciclo.
       const fases=[[0,.16],[2.35,.78],[2.82,.59],[4.55,.91],[5.02,.68],[6.32,.847],[9.75,.16]];
       const largura=min(R*1.08,w*.423),altura=R*.225,passo=largura+altura*.9;
       return(a,t)=>{
         const fase=t%9.75;
         let i=1;while(i<fases.length-1&&fase>fases[i][0])i++;
         const [t0,v0]=fases[i-1],[t1,v1]=fases[i],p=(fase-t0)/(t1-t0);
         const giro=v0+(v1-v0)*p*p*(3-2*p);
         a.save();a.translate(x,cy);a.scale(R/100,R/100);
         // Segmentos acendem até o ponteiro, sem clarão giratório.
         for(let j=0;j<40;j++){
           const aceso=j<giro*40;
           arco(a,j>=30?(aceso?'#ff3452':'#651126'):(aceso?'#eee8e6':'#33343e'),5.2,94,j/40+.0016,(j+1)/40-.0016);
         }
         a.save();a.rotate(ang(giro));a.beginPath();
         a.moveTo(-15,-2.2);a.lineTo(91,-.34);a.lineTo(91,.34);a.lineTo(-15,2.2);a.closePath();
         a.fillStyle='#f80939';a.fill();
         line(a,'#ffaf95',.42,0,-1.81,91,-.34);a.restore();
         oval(a,metal,0,0,11,11,'#08080b',1);
         oval(a,'#191920',0,0,8.2,8.2,'#6d616a',.6);
         oval(a,'#ac0928',0,0,3.3,3.3,'#ff6681',.6);
         a.restore();
         // Faixa contínua com o nome completo do modelo, no ritmo do mural.
         a.save();a.beginPath();a.rect(0,0,w,piso);a.clip();
         a.translate(x,cy+R*.185);a.rotate(-.064);
         box(a,g(a,-w*.66,0,w*.56,0,['#630619','#cf0e32','#e80d34','#790822']),-w*2,-altura*.54,w*4,altura*1.08);
         const deslocamento=passo*((t/14)%1);
         for(let j=-Math.ceil(w/passo);j<=Math.ceil(w/passo)+1;j++){
           const u=j*passo-deslocamento;
           tag(a,assinatura,u,altura*.058,largura,altura*.91,'#ffe8ebeb');
           line(a,'#ffb5bcad',altura*.056,u+passo*.5+altura*.1,-altura*.32,u+passo*.5-altura*.1,altura*.32);
         }
         a.restore();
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
     // Desenho estático em unidades relativas à foto. Somente a placa é animada.
     function ambienteOferta(c,w,h,{x,y,r,thin},tipo){
       const ouro=tipo==='ouro', seda=tipo==='etiqueta', brasa=tipo==='podio',
         bilhete=tipo==='portal', rua=tipo==='pulso', poente=tipo==='sol',
         metal=tipo==='cromo', luxo=tipo==='cofre';
       const tom=ouro||bilhete||luxo?'#ffc76b':metal?'#b3d6f4':brasa?'#ff5b25':'#ff224b';
       const f=y+.115*r, b=min(w*(thin?.46:.26),1.23*r);
       box(c,g(c,0,0,0,f,['#050507',rua?'#111323':metal?'#20232b':'#110e12','#08080b']),0,0,w,h);
       light(c,x,y-.28*r,2.22*r,1.51*r,tom+'3f');
       c.save();c.translate(x,y);c.scale(r,r);
       function poly(fill,...p){
         c.beginPath();c.moveTo(p[0],p[1]);
         for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
         c.closePath();c.fillStyle=fill;c.fill();
       }
       if(ouro){
         // Painéis inclinados com frisos de latão.
         c.save();c.rotate(.50);
         for(let j=-7;j<=6;j++){
           const u=j*.59;
           box(c,g(c,u,0,u+.59,0,['#100d10','#21191a','#362127','#0b090c']),u,-4,.59,8);
           box(c,j%3?'#c9a16a33':'#f7bd6399',u,-4,j%3?.005:.019,8);
           if(j%3===0)light(c,u,-.14,.15,1.55,'#ffa73052');
         }
         c.restore();
       }else if(seda){
         for(let i=-150;i<=150;i++){
           const u=i*.024,k=.43*sin(9*u)+.35*cos(18*u)+.2*sin(23*u);
           const v=Math.floor(19+69*(k+1)/2);
           poly('rgb('+v+',8,'+Math.round(v*.34)+')',u*1.7,-3,(u+.026)*1.7,-3,(u+.026)*.91,.15,u*.91,.15);
         }
         box(c,g(c,0,-1.4,0,.15,['#000000bf','#00000024','#0c010ab5']),-4,-3,8,4);
       }else if(brasa){
         for(let i=-8;i<=8;i++){
           const u=i*.37,v=-.15-.55*(.5+.5*sin(i*1.53));
           box(c,g(c,u,0,u+.37,0,['#352828','#201a1a','#100f11']),u,v,.368,1.1);
           line(c,'#d04c28',.008,u,v,u+.36,v);
           light(c,u+.18,v,.4,.095,'#ff4c1f55');
         }
         for(let i=0;i<48;i++)oval(c,'#ffa46677',1.6*sin(i*13),-.83+.55*cos(i*25),.004,.008);
       }else if(bilhete){
         for(let i=3;i>=0;i--){
           const u=1.31-i*.18;
           c.beginPath();c.arc(0,-.04,u,PI,2*PI);c.lineTo(u,.14);c.lineTo(-u,.14);c.closePath();
           c.fillStyle=g(c,-u,0,u,0,['#080809','#382819','#171312','#080809']);c.fill();
           c.strokeStyle='#f8c06865';c.lineWidth=.009;c.stroke();
         }
         for(let j=0;j<=32;j++){
           const a=PI*j/32,u=1.245*cos(a),v=-.04-1.245*sin(a);
           light(c,u,v,.056,.056,'#ffc26a90');oval(c,'#ffe7b5ae',u,v,.009,.009);
         }
       }else if(rua||poente){
         if(poente){
           oval(c,g(c,0,-1.17,0,0,['#ff8865','#b5143a','#310d22']),-.34,-.5,.66,.66);
           for(let j=0;j<10;j++)box(c,'#210e19',-1.07,-.64+j*.073,1.49,.007+.004*j);
           for(let j=0;j<3;j++){
             c.beginPath();c.moveTo(-4,.15);
             for(let i=-200;i<=200;i++){
               const u=i/50;
               c.lineTo(u,-.39+.15*j+.08*cos(6*u+j)+.055*sin(u*11+j*7)+.012*cos(i*3));
             }
             c.lineTo(4,.15);c.fillStyle=['#341420','#200f1b','#0b0b12'][j];c.fill();
           }
         }else{
           light(c,-.7,-.17,1.4,1,'#e7165063');
           for(let j=-22;j<=22;j++){
             const u=j*.155,v=-.21-.73*sin(j*7.47)**2;
             box(c,'#0b0b15',u,v,.152,1.2);
             if(j%3===0)box(c,'#ff32677a',u,v,.009,.32);
             for(let k=0;k<11;k++)if(sin(j*69+k*4)>.15)box(c,k%3?'#8292b64a':'#ffa89666',u+.03,v+.052*k,.088,.011);
           }
           for(const d of [-1,1])line(c,'#ee274e88',.013,d*1.48,-1.48,d*.96,.115);
         }
       }else if(metal){
         for(let j=-14;j<14;j++){
           const u=j*.24;
           poly(g(c,u,-.4,u+.204,-.485,['#14151a','#353943','#1b1d24','#060609']),u-1.1,-3,u-.86,-3,u+.48,.12,u+.24,.12);
         }
         for(const d of [-1,1]){
           line(c,'#c8dcf1be',.014,d*1.15,-1.42,d*.84,.115);
           light(c,d,-.58,.22,1.1,'#b9ccfc4d');
         }
       }else{
         for(let i=-4;i<=4;i++){
           const u=i*.68;
           box(c,g(c,u,0,u+.68,0,['#282125','#121114','#070709']),u,-3,.68,3.3);
           line(c,'#f4c06a80',.008,u,-3,u,.12);
           light(c,u,-.78,.04,.61,'#ffdf9438');
         }
         for(let i=0;i<40;i++)oval(c,'#f5cf953d',1.8*sin(i*72),-.49+.64*cos(i*11),.007,.007);
       }
       c.restore();
       box(c,g(c,0,f,0,f+r*1.21,[metal?'#32343d':'#241c21','#0e0d11','#060609']),0,f,w,h-f);
       light(c,x,f,1.86*r,.52*r,tom+'38');
       if(rua||poente||metal||brasa){
         for(let j=-9;j<=9;j++){
           if(rua)light(c,x+j*r*.16,f+.12*r,.057*r,.64*r,j%2?'#ea234d44':'#8d9eff2c');
           else if(!poente)line(c,'#00000085',.008*r,x+j*r*.23,f,x+j*r*.96,f+1.5*r);
         }
         if(poente)for(let i=0;i<70;i++){
           const u=x+r*(sin(i*7)*.52-.34),v=f+.014*i*r;
           line(c,'#ff76542b',.006*r,u,v,u+.22*r,v);
         }
         if(metal||brasa)for(const d of [-1,1])line(c,tom+'77',.018*r,x+d*b*.7,f,x+d*b*1.26,y+1.11*r);
       }else{
         const rim=g(c,x-b,0,x+b,0,['#100e10',tom,'#654934','#221d21',tom,'#17121a']);
         const base=y+.515*r;
         oval(c,'#09080b',x,base+.059*r,b,.545*r,rim,.007*r);
         oval(c,g(c,0,y,0,y+r,[seda?'#551128':'#332c29','#171416','#08080b']),x,base,b,.545*r,rim,.009*r);
         if(luxo||ouro)oval(c,'#00000011',x,base,b*.96,.51*r,'#fff3ce3b',.005*r);
       }
       contato(c,x,y,r);tex(c,w,h);
     }
     scenes.ouro=(c,w,h,{x,y,r,thin,promoHero})=>{
       ambienteOferta(c,w,h,{x,y,r,thin},'ouro');
       const f=y+.32*r;
       return(a,t)=>{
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

         const faixa=tipo==='podio', ingresso=tipo==='portal', neon=tipo==='pulso';
         const selo=tipo==='sol', prata=tipo==='cromo', preto=tipo==='cofre';
         const cor=prata?'#dbe4ef':ingresso||preto?'#ffbd38':'#ff153a';
         ambienteOferta(c,w,h,{x,y,r,thin},tipo);
         if(!promoHero)return ()=>{};
         const z=min(w*(thin?(selo||neon?.299:.321):.216),r*.94);
         const cx=min(w-z*.56,x+(thin?w*.319:r*.88)),cy=max(y-(selo||neon?.69:.63)*r,z*.51);
         const shape=new Path2D(selo?'M0 -41 A41 41 0 1 1 0 41 A41 41 0 1 1 0 -41Z':
           faixa?'M-44 -19 H53 L44 19 H-53 Z':
           ingresso?'M-50 -21 H50 V-6 A6 6 0 0 0 50 6 V21 H-50 V6 A6 6 0 0 0 -50 -6 Z':
           prata?'M-50 -12 L-42 -20 H50 V12 L42 20 H-50 Z':
           'M-42 -20 H42 Q50 -20 50 -12 V12 Q50 20 42 20 H-42 Q-50 20 -50 12 V-12 Q-50 -20 -42 -20 Z');
         const metal=ingresso||preto?['#fffacc','#ffb51a','#fff1a1','#cd7209']:prata?
           ['#fafafa','#a8b0bf','#ffffff','#747981']:['#ff5266','#f40d32','#b80024','#78081c'];
         function placa(c,t){
         c.save();c.translate(cx,cy);c.scale(z/100,z/100);c.rotate(faixa?-.14:neon?.04:-.08);
         if(faixa){
           light(c,0,-18,63,48,'#ff481aa0');
           for(let layer=0;layer<3;layer++){
             c.fillStyle=['#ff2908','#ff8600','#ffe667'][layer];
             for(let i=-4;i<=4;i++){
               const u=i*9.3,k=sin(i*8+t*4),v=-19-(1-layer*.32)*(17+8*cos(i*3)+6*k);
               c.beginPath();c.moveTo(u-9,-12);
               c.bezierCurveTo(u-13,-26,u+5*k,v+11,u-4*k,v);
               c.bezierCurveTo(u+13+5*k,v+16,u+3,-30,u+10,-12);c.fill();
             }
           }
           for(let i=0;i<14;i++){
             const q=(t*.47+i*.618)%1;
             oval(c,'#ffbd36',43*sin(i*23)+4*cos(i+t),-20-q*36,1-q,2*(1-q));
           }
         }
         if(neon){
           for(const d of [-1,1]){
             c.save();c.translate(0,d*27);c.rotate(-.11);
             box(c,'#e71531',-46,-7,92,14);
             for(const u of [-30,0,30])tag(c,'OFERTA',u,0,26,8,'#fff7d8');
             c.restore();
           }
         }
         if(selo){
           c.beginPath();
           for(let i=0;i<36;i++){
             const ang=i*PI/18,v=i%2?42:51+sin(t*2)*1.3;
             c.lineTo(v*cos(ang),v*sin(ang));
           }
           c.closePath();c.fillStyle=g(c,-45,-40,40,45,goldFoil);c.fill();
         }
         if(prata){
           for(const d of [-1,1])for(let i=0;i<3;i++){
             const l=38-i*7;
             box(c,i===0?'#ff2647':'#ff334789',-l,d*(23+i*4),l*2,2);
           }
         }
         if(preto||ingresso||neon||prata){
           for(let j=0;j<8;j++){
             const v=j%2?-1:1,u=(j>>1)*26-39;
             star(c,u,v*(neon?41:prata?36:30+5*sin(j)),(j%3?3:5)+1.3*cos(t*2+j),.2*sin(t+j));
           }
         }
         c.translate(0,3);c.fillStyle='#060306';c.fill(shape);c.translate(0,-3);
         c.fillStyle=neon||preto?'#100d10':g(c,0,-22,0,24,metal);c.fill(shape);
         c.strokeStyle=neon?cor:preto?g(c,-50,0,50,0,metal):'#ffffffb0';
         c.lineWidth=neon?2:1;c.stroke(shape);
         if(selo||preto||ingresso){
           c.save();c.scale(.94,.86);c.strokeStyle=ingresso?'#4c2107':'#fff5c5';
           c.lineWidth=.65;c.setLineDash([2,2]);c.stroke(shape);c.restore();
         }
         if(selo){
           for(const dy of [-18,18])for(const dx of [-9,0,9])star(c,dx,dy,dx?3:5,0);
         }
         const titulo=prata||selo||preto?'PROMOÇÃO':'OFERTA';
         c.font='italic 900 '+(titulo==='OFERTA'?24:19)+'px Velo,Arial';
         c.textAlign='center';c.textBaseline='middle';
         c.fillStyle=ingresso||prata?'#190e0b':preto?'#ffdf79':'#fff';
         if(neon){c.shadowColor=cor;c.shadowBlur=9;}
         c.fillText(titulo,0,1,selo?76:ingresso?79:86);
         if(preto||ingresso){
           for(let j=-5;j<=5;j++)for(const d of [-1,1]){
             const u=j*8,v=d*17;
             oval(c,'#fff8d5',u,v,1,1);light(c,u,v,3+cos(t*3+j),3,'#ffbe44bc');
           }
         }
         c.restore();
         }
         return(a,t)=>{
           placa(a,t);
           a.save();a.globalAlpha=.4+.18*sin(t*2);
           light(a,cx,cy+z*(selo?.41:.21),z*.5,z*.13,cor);
           a.restore();
         };
       };
     }
     scenes.etiqueta=(c,w,h,{x,y,r,thin,promoHero})=>{
       const f=y+.535*r,z=min(r*.81,(w-x)*.465),cx=x+min((w-x)-.69*z,1.03*r),cy=y-.963*r;
       const ticket=new Path2D('M-.069 -.018 Q0 -.057 .069 -.018 L.43 .17 Q.48 .2 .48 .26 L.48 1.095 Q.48 1.175 .4 1.175 H-.40 Q-.48 1.175 -.48 1.095 V.26 Q-.48 .2 -.43 .17Z');
       ambienteOferta(c,w,h,{x,y,r,thin},'etiqueta');
       return(a,t)=>{
        const p=sin(1.36*t),q=sin(t*1.68),u=cx+.047*z*q,v=cy+.009*r*cos(t*1.68);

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
        a.globalAlpha=.4+.15*sin(t*.85);light(a,x,f,1.02*r,.17*r,'#ff61707c');
       };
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
      base(c,w,h,e,'#35151fcc');
      const wi=Math.min(w*(thin?.88:.533),r*3.25),top=y-.31*r,hi=wi*Math.min(.29,1.65/brand.length);
      const X=thin?x:x-.10*r;
      for(let k=0;k<6;k++){
       const l=x+(k-4)*r*.93;
       fill(c,[l,-2,l+r*.45,-2,l-r*.95,f,l-r*1.4,f],G(c,l,0,l-r*1.4,f,['#0d070c1a','#ff476210','#ffffff09','#ffffff00']));
      }
      const buf=document.createElement('canvas');buf.width=Math.ceil(w*2);buf.height=Math.ceil(f*2);
      const b=buf.getContext('2d');b.scale(2,2);
      lettering(b,brand,X,top,wi,hi,false);
      shine(c,X,top-hi*.45,wi*.77,hi*1.8,'#cf183134');
      c.drawImage(buf,0,0,w,f);
      c.save();c.translate(0,f);c.scale(1,-.43);c.globalAlpha=.12;c.filter='blur(4px)';c.drawImage(buf,0,0,w,f);c.restore();
      shine(c,x,f,r*1.75,r*.28,'#ff94a42a');
      stand(c,e);
      const glint=document.createElement('canvas');glint.width=buf.width;glint.height=buf.height;
      const g=glint.getContext('2d');g.scale(2,2);
      return (a,t)=>{
       const px=X+wi*((t*.174+.23)%1*1.64-.82);
       g.globalCompositeOperation='source-over';g.clearRect(0,0,w,f);
       g.drawImage(buf,0,0,w,f);g.globalCompositeOperation='source-in';
       const q=G(g,px-r*.5,top-hi,px+r*.42,top-hi+r*.3,[[0,'#fff3ef00'],[.27,'#fff3ef04'],[.56,'#ffdae780'],[.58,'#fff7e746'],[.76,'#fff4ff09'],[1,'#fff4ff00']]);
       rect(g,q,0,0,w,f);a.drawImage(glint,0,0,w,f);
      }
     };
     scenes.estudio=(c,w,h,e)=>{
      const {x,y,r,floor:f,brand,thin}=e;
      base(c,w,h,e,'#441b23aa');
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
       shine(a,x,f,r*1.92,r*.36,'#c222363d');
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
    })();

    // O desenho é dividido em uma camada estática e outra de reflexos e movimento.
    // O modelo troca de posição na vitrine, na miniatura e ao abrir o simulador.
    const fundos = {};
    for (const [nome, desenha] of Object.entries(scenes)) {
      const oferta = ['ouro','etiqueta','podio','portal','pulso','sol','cromo','cofre'].includes(nome);
      const id = (oferta ? 'oferta-' : 'vidro-') + nome;
      fundos[id] = {
        fps: nome==='painel' ? 60 : ['galeria','letreiro','torii','autodromo','alpino'].includes(nome) ? 30 : 24,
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
          const passo = desenha(ctx, w, h, { x, y, r, thin, brand, dpr, mini, floor: y + r * .30, promoHero });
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
  Temas.registra(vidro);
})(window);
