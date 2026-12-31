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
     scenes.ouro=(c,w,h,{x,y,r,thin,promoHero})=>{
       const f=y+.53*r,px=x-.49*r,py=y-.28*r;
       const bolt=new Path2D('M.01 -1.03 L.77 -1.03 L.16 -.22 L.73 -.22 L-.77 1.05 L-.25 .11 L-.93 .11 Z');
       const gold=['#8d4803','#fff2a1','#a94b03','#ffc449','#fff3b1','#844510','#d3921e','#fff6c1','#8b500e'];
       const lit=['#fea811','#fff5b3','#ffc837','#ed8606','#ffcb37','#fffbba','#d27a04'];
       const stage=min(w*(thin?.45:.25),r*1.25),z=min(r,w*(thin?.334:.235));
       const tr=a=>{a.translate(px,py);a.scale(z,z);a.transform(1,-.04,-.11,1,0,0)};
       box(c,g(c,0,0,0,h,['#08070b','#1a0e12','#660719','#250611','#10090b']),0,0,w,h);
       light(c,x+.31*r,y,1.96*r,1.7*r,'#f50325ed');
       light(c,x-.62*r,y-.27*r,1.4*r,1.29*r,'#ff900477');
       c.save();c.translate(px,py);c.rotate(-.67);
       for(let j=-3;j<=3;j++){
         const v=j*r*.79;
         box(c,g(c,0,v,0,v+.79*r,['#0000005c','#07060a44','#40201a00','#fff9ec10']),-2*w,v,4*w,.79*r);
         line(c,'#f49b6b33',1.1,-2*w,v,2*w,v)
       }
       c.restore();
       c.save();tr(c);c.lineJoin='round';
       for(let j=19;j>=0;j--){
         c.save();c.translate(j*.0078,j*.006);
         const side=g(c,.14,-1,-.11,.92,gold);
         c.strokeStyle=side;c.lineWidth=.042;c.stroke(bolt);
         c.fillStyle=j===0?'#884707':side;c.fill(bolt);c.restore();
       }
       c.strokeStyle=g(c,.37,-1.1,-.64,1.03,['#fef7cd','#fffceb','#f5a703','#fff4c6','#ffbe00']);c.lineWidth=.024;c.stroke(bolt);
       c.fillStyle=g(c,-.68,-.94,.23,.53,lit);c.fill(bolt);
       c.save();c.clip(bolt);
       c.rotate(-.53);
       box(c,'#fffce67f',-2,-.66,4,.12);
       box(c,'#ffffe6ac',-2,-.51,4,.011);
       box(c,'#b562014c',-2,.13,4,.35);
       c.restore();c.restore();
       box(c,g(c,0,f,0,h,['#320e0c','#170a0e','#0b0809','#060609']),0,f,w,h-f);
       light(c,x-.69*r,f,r*1.28,r*.37,'#ff971565');light(c,x+.96*r,f,r,r*.47,'#ff1a31d7');
       const base=y+.49*r;
       const edge=g(c,x-stage,0,x+stage,0,gold);
       const gloss=g(c,x-stage,0,x+stage,0,['#190f09','#835427','#262120','#120908','#221916','#120b0a','#3a2718','#160c0a','#684228','#0d0504']);
       oval(c,'#060209',x,base+r*.119,stage*1.05,.51*r);
       oval(c,gloss,x,base+r*.102,stage,.51*r,edge,1.2);
       box(c,gloss,x-stage,base,stage*2,r*.105);
       oval(c,'#100c0b',x,base+.055*r,stage,.51*r,edge,.023*r);
       oval(c,g(c,0,base-.2*r,0,base+.2*r,['#492419','#261516','#141114','#080708']),x,base,stage,.51*r,edge,.009*r);
       oval(c,'#130e1188',x,base,stage*.95,.47*r,'#fff1ae36',.9);
       light(c,x-.6*r,base-.095*r,.61*r,.13*r,'#ffad2845');
       light(c,x+.4*r,base-.15*r,.81*r,.092*r,'#fc172576');
       contato(c,x,y,r);tex(c,w,h);
       return(a,t)=>{
         const phase=sin(t*.88-1.4),p=phase*1.31;
         a.save();tr(a);a.clip(bolt);
         const shine=g(a,p-.33,-.6,p+.33,-.27,['#fff4ce00','#fffbdc2b','#fffefa9c','#ffffefe3','#fdf7dd10','#fffea900']);
         box(a,shine,-2,-2,4,4);a.restore();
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
         const b=min(1.22*r,w*(thin?.45:.255)),base=y+.49*r;
         box(c,'#050507',0,0,w,h);
         light(c,x,y,1.85*r,1.68*r,prata?'#44474d':'#312d32');
         light(c,x,base,1.65*r,.72*r,cor+'21');
         const rim=g(c,x-b,0,x+b,0,['#161618',cor+'90','#6c6666','#242429',cor+'75','#151518']);
         oval(c,'#070709',x,base+.044*r,b,.51*r,rim,.006*r);
         oval(c,g(c,0,y,0,y+r,['#343438','#19191c','#09090a']),x,base,b,.51*r,rim,.007*r);
         contato(c,x,y,r);tex(c,w,h);
         if(!promoHero)return ()=>{};
         const z=min(w*(thin?.304:.194),r*.81);
         const cx=min(w-z*.57,x+(thin?w*.319:r*.88)),cy=max(y-.63*r,z*.51);
         const shape=new Path2D(selo?'M0 -41 A41 41 0 1 1 0 41 A41 41 0 1 1 0 -41Z':
           faixa?'M-44 -19 H53 L44 19 H-53 Z':
           ingresso?'M-50 -21 H50 V-6 A6 6 0 0 0 50 6 V21 H-50 V6 A6 6 0 0 0 -50 -6 Z':
           prata?'M-50 -12 L-42 -20 H50 V12 L42 20 H-50 Z':
           'M-42 -20 H42 Q50 -20 50 -12 V12 Q50 20 42 20 H-42 Q-50 20 -50 12 V-12 Q-50 -20 -42 -20 Z');
         const metal=ingresso||preto?['#fffacc','#ffb51a','#fff1a1','#cd7209']:prata?
           ['#fafafa','#a8b0bf','#ffffff','#747981']:['#ff5266','#f40d32','#b80024','#78081c'];
         c.save();c.translate(cx,cy);c.scale(z/100,z/100);c.rotate(faixa?-.14:neon?.04:-.08);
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
         c.restore();
         return(a,t)=>{
           a.save();a.globalAlpha=.16+.09*sin(t*2);
           light(a,cx,cy+z*(selo?.41:.21),z*.48,z*.09,cor);
           a.restore();
         };
       };
     }
     scenes.etiqueta=(c,w,h,{x,y,r,thin,promoHero})=>{
       const f=y+.535*r,z=min(r*.85,(w-x)*.51),cx=x+min((w-x)-.69*z,1.03*r),cy=y-.963*r;
       const ticket=new Path2D('M-.069 -.018 Q0 -.057 .069 -.018 L.43 .17 Q.48 .2 .48 .26 L.48 1.095 Q.48 1.175 .4 1.175 H-.40 Q-.48 1.175 -.48 1.095 V.26 Q-.48 .2 -.43 .17Z');
       box(c,g(c,0,0,0,f,['#09060a','#24070f','#88011a','#430818']),0,0,w,h);
       light(c,cx,y,1.51*r,1.85*r,'#fb0d30ed');
       light(c,x-.48*r,f-.28*r,1.49*r,1.34*r,'#ff725584');
       c.save();c.translate(x+.61*r,y-.21*r);
       for(let k=0;k<23;k++){
        c.rotate(PI*2/23);
        c.beginPath();c.moveTo(0,0);c.lineTo(r*2.74,-r*(.08+.17*sin(k*38)**2));c.lineTo(r*2.74,r*.12);c.closePath();
        c.fillStyle=g(c,0,0,2.55*r,0,['#ffcd7b37','#ff39451a','#ea022000']);c.fill();
       }
       c.restore();
       box(c,g(c,0,f,0,h,['#5b0114','#2f030f','#12070b','#09070c','#080709']),0,f,w,h-f);
       light(c,x+.54*z,f,.78*r,.59*r,'#fe1743bd');
       light(c,x,f,r*1.91,r*.025,'#ff998299');
       const base=y+.49*r,b=min(1.18*r,(w-x)*.85);
       const rim=g(c,x-b,0,x+b,0,['#7c0320','#ffc8be','#ff112b','#ff8696','#ff2636','#f70e28','#fff4a2','#f70a23']);
       oval(c,'#070105ad',x,base+.093*r,b*1.02,.51*r);
       for(let j=6;j>=1;j--)oval(c,'#33030b',x,base+j*r*.011,b,.51*r,rim,r*.009);
       oval(c,g(c,0,base-.23*r,0,base+.51*r,['#820417','#310a0d','#1d060e','#2b0816']),x,base,b,.51*r,rim,r*.014);
       oval(c,'#02050a44',x,base,b*.94,r*.47,'#ffb5b0c5',.85);
       light(c,x+.43*r,base-.12*r,b*.41,r*.144,'#ff032487');
       contato(c,x,y,r);tex(c,w,h);
       return(a,t)=>{
        const p=sin(1.36*t),q=sin(t*1.68),u=cx+.047*z*q,v=cy+.009*r*cos(t*1.68);
        light(a,u,f+.11*r,.53*r,.56*r,'#ff263667');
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
