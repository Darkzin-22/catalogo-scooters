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
     const ambientes={
       torii:['#18131d','#df4b47'],forja:['#140f10','#ff5022'],autodromo:['#11141c','#f12039'],
       galeria:['#11132b','#ee3465'],alpino:['#101123','#dea3ac'],painel:['#0e1015','#e82137'],
       letreiro:['#250916','#ffc46a'],tinta:['#131317','#e61431'],hangar:['#181921','#ee3542']
     };
     for(const [nome,[fundo,tom]] of Object.entries(ambientes)){
       scenes[nome]=(c,w,h,{x,y,r,brand,thin})=>{
         const f=y+.39*r,ceu=nome==='torii'||nome==='alpino',cidade=nome==='galeria';
         const aço=g(c,0,y-r,0,y-.4*r,['#676774','#eeeef4','#fafafa','#90909e','#363642','#fafafa']);
         const placa=(v,tam,cor='#fff3ed',larg=2.12)=>tag(c,brand,x,y+v*r,r*larg,r*Math.min(tam,3.3/brand.length),cor);
         const pol=(color,...p)=>{
           c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(x+p[i]*r,y+p[i+1]*r);
           c.closePath();c.fillStyle=color;c.fill();
         };
         box(c,g(c,0,0,0,f,['#060508',fundo,ceu?tom:'#08070a']),0,0,w,h);
         light(c,x,y-.42*r,2.2*r,1.7*r,tom+'52');
         if(ceu){
           const lua=nome==='alpino';
           oval(c,lua?'#ffd6c9':'#ed2836',x+(lua?.53:0)*r,y-.54*r,r*(lua?.31:.71),r*(lua?.31:.71));
           for(let j=0;j<3;j++){
             c.beginPath();c.moveTo(0,f);
             for(let i=0;i<=w+4;i+=3){
               const a=i/r+j*4;
               c.lineTo(i,y+r*(.13*j-.38+.12*sin(a*4)+.036*cos(a*13)+.02*sin(a*33)));
             }
             c.lineTo(w,f);c.fillStyle=['#492230','#291827','#140f1a'][j];c.fill();
           }
           if(lua){
             pol('#211d2e',-2,.4,-.76,-.23,-.31,-.74,-.07,-.75,.38,-.26,1.96,.4);
             pol('#eee0de',-.68,-.32,-.31,-.74,-.07,-.75,.27,-.37,.01,-.54,.06,-.37,-.18,-.54,-.27,-.39,-.29,-.56);
             placa(-.98,.26);
           }else{
             for(const d of [-1,1]){
               const u=x+d*.89*r;
               box(c,g(c,u-.08*r,0,u+.08*r,0,['#390708','#af241c','#501117','#170e16']),u-.08*r,y-.91*r,.16*r,1.34*r);
               box(c,'#160e12',u-.096*r,y-.86*r,.19*r,.09*r);
             }
             pol('#160a0f',-1.36,-1.14,-.85,-1.03,.85,-1.03,1.36,-1.14,1.26,-.96,.87,-.9,-.87,-.9,-1.26,-.96);
             box(c,'#461013',x-1.17*r,y-.52*r,2.34*r,.085*r);placa(-.7,.26,'#fff4d6',1.5);
           }
         }else if(nome==='hangar'||nome==='forja'){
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
         }else if(nome==='painel'){
           const R=r*1.19;
           for(let i=0;i<=100;i++){
             const a=PI*(1+i/100),k=i%10===0?.86:.95;
             line(c,i>72?tom:'#f5eeee',i%10===0?r*.022:r*.006,x+R*cos(a),y+R*sin(a),x+R*cos(a)*k,y+R*sin(a)*k);
             if(i%10===0)tag(c,String(i/10),x+.75*R*cos(a),y+.75*R*sin(a),.19*r,.122*r,'#ababba');
           }
           placa(-.49,.29,'#faf6f5',1.53);
         }else if(nome==='tinta'){
           c.save();c.translate(x,y-.43*r);c.rotate(-.17);
           for(let i=0;i<145;i++){
             const v=(i-72)*r*.006;
             box(c,i%9===0?'#730517':i%5===0?'#ae001b':tom,-r*(1.13+.17*sin(i*.18)+.14*sin(i)),v,r*(2.32+.23*cos(i*1.32)),r*.008);
           }
           for(let i=0;i<100;i++)oval(c,tom,1.33*r*cos(i*37),r*.62*sin(i*4),.025*r,.005*r);
           tag(c,brand,0,0,2*r,.38*r,'#fff');c.restore();
         }else if(cidade){
           for(let i=-12;i<=12;i++){
             const u=x+i*.315*r,v=y-r*(.69+.42*cos(i*7.2)+.34*sin(i*3.84));
             box(c,'#090915',u,v,r*.307,2*r);
             for(let j=0;j<14;j++)for(let k=0;k<3;k++)if(sin(j*76+k+i*2)>.19)
               box(c,k===1?'#f0405377':'#ebe9fe55',u+r*(.03+.09*k),v+j*r*.1,r*.056,r*.035);
           }
           box(c,'#0d0715',x-r*1.12,y-r*.98,2.24*r,.54*r);
           c.save();c.shadowBlur=12;c.shadowColor=tom;c.strokeStyle=tom;c.lineWidth=.014*r;
           c.strokeRect(x-r*1.12,y-r*.98,2.24*r,.54*r);placa(-.71,.33,'#ffbbcb');c.restore();
         }else if(nome==='autodromo'){
           for(let j=0;j<15;j++){
             const v=f-.87*r+j*.061*r;
             box(c,j%4?'#22222b':'#530c1d',0,v,w,r*.055);
             for(let i=0;i<80;i++)if(cos(i*71+j*4)>.38)box(c,'#ffffff60',i*w/80,v,.025*r,.014*r);
           }
           for(let i=-23;i<24;i++)for(let j=0;j<2;j++)box(c,(i+j)%2?'#ecebed':'#0d0c10',x+i*r*.09,y-r*.55+j*r*.09,r*.09,r*.09);
           placa(-.8,.34);
         }else{
           for(let i=-15;i<16;i++){
             const u=x+i*.22*r;
             box(c,g(c,u,0,u+.22*r,0,['#10050a','#5a081e','#1c0811']),u,0,.22*r,f);
           }
           box(c,'#110d11',x-1.19*r,y-1.065*r,2.38*r,.76*r);
           c.strokeStyle=tom;c.lineWidth=.014*r;c.strokeRect(x-1.19*r,y-1.065*r,2.38*r,.76*r);
           placa(-.69,.33,'#ffe6ac');
         }
         box(c,g(c,0,f,0,h,['#26252b','#09090d','#050507']),0,f,w,h-f);
         if(nome==='hangar'||nome==='autodromo')for(const d of [-1,1])line(c,tom,.023*r,x+d*.84*r,f,x+d*2*r,f+1.22*r);
         light(c,x,f,r*1.64,r*.22,tom+'55');contato(c,x,y,r);tex(c,w,h);
         return(a,t)=>{
           if(ceu||nome==='forja'||nome==='tinta'){
             for(let i=0;i<32;i++){
               const k=(i*.618+t*.089)%1,u=x+1.43*r*sin(i*37+.18*t),v=y+r*(nome==='forja'?.33-k*1.5:k*1.52-1.24);
               a.save();a.globalAlpha=sin(PI*k)*.84;a.translate(u,v);a.rotate(t+i);
               oval(a,ceu?'#ffd4cc':nome==='forja'?'#ffae48':'#ef2644',0,0,r*.018,r*.006);a.restore();
             }
           }else if(nome==='painel'){
             const ang=PI*(1.55+.28*sin(.9*t));
             line(a,tom,r*.022,x,y+.22*r,x+r*1.2*cos(ang),y+r*1.2*sin(ang));
           }else if(nome==='letreiro'||nome==='autodromo'){
             for(let j=0;j<2;j++)for(let i=-11;i<=11;i++){
               const u=x+i*r*.101,v=y-r*(nome==='letreiro'?1-j*.629:1.07+j*.074);
               const cor=nome==='letreiro'?'#ffca62':'#e3edff';
               a.globalAlpha=.73+.27*sin(i*1.7-t*3+j);light(a,u,v,.08*r,.08*r,cor+'a0');oval(a,cor,u,v,.019*r,.019*r);
             }
           }else{
             a.globalAlpha=.53+.23*sin(t*2);for(const d of [-1,1])light(a,x+d*1.1*r,f,.17*r,.64*r,tom+'80');
           }
         };
       };
     }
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
  Temas.registra(vidro);
})(window);
