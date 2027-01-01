// ------------------------------------------------------------
//  Effetti grafici extra (solo estetica: non toccano il gioco,
//  quindi vanno bene anche nella sfida tra due telefoni)
//  - impact frame con linee da manga sui colpi decisivi
//  - scie dei lottatori con i disegni animati
//  - spinta della telecamera sui colpi pesanti
//  - onde d'urto a terra, gocce di sudore, aura della super
// ------------------------------------------------------------
const BOOM_R=[[0, 0, 256, 274], [258, 0, 256, 274], [516, 0, 256, 274], [774, 0, 256, 274], [1032, 0, 256, 274], [1290, 0, 256, 274], [1548, 0, 256, 206], [1806, 0, 256, 206], [2064, 0, 256, 206], [2322, 0, 256, 206], [2580, 0, 256, 206], [2838, 0, 256, 206]];
const VFX={booms:[],impact:0,impLife:6,ix:0,iy:0,icol:'#fff',iz:0,lines:[],rings:[],drops:[],embers:[],kick:0,kx:0,ky:0,kz:0};
const CRATERS=[];   // segni nella sabbia dove un lottatore e' caduto: restano qualche secondo
function vfxReset(){CRATERS.length=0;VFX.booms.length=0;VFX.impact=0;VFX.lines.length=0;VFX.rings.length=0;VFX.drops.length=0;VFX.embers.length=0;VFX.kick=0}
const rnd=(a,b)=>a+Math.random()*(b-a);
function vfxImpact(x,y,col,z,frames=6){VFX.impact=VFX.impLife=frames;VFX.ix=x;VFX.iy=y;VFX.icol=col;VFX.iz=z||0;VFX.lines.push({x,y,col,z:z||0,t:0,life:16,seed:Math.random()*99})}
function vfxDrops(x,y,dir,n,z){for(let i=0;i<n;i++)VFX.drops.push({x,y,z:z||0,vx:dir*rnd(2,9)+rnd(-1.5,1.5),vy:rnd(-9,-2),r:rnd(2,4.5),t:0,life:rnd(24,40)})}
function vfxRing(x,col,big,z){VFX.rings.push({x,col,z:z||0,t:0,life:big?30:22,big:!!big})}
const IMP_ROW={pow:0,kick:1,zap:2,sand:3,dust:3};   // tavola effetti 6x4 (assets/fx/impact.webp, celle 256)
function vfxBoom(x,y,kind,size,z,face){VFX.booms.push({x,y,kind,size,z:z||0,t:0,life:kind==='dust'||kind==='sand'?26:kind==='fire'?18:15,flip:kind==='kick'?(face||1)<0:Math.random()<.5,rot:kind==='pow'||kind==='zap'?Math.random()*6.28:0})}
function vfxKick(x,y,amt,z){VFX.kick=Math.max(VFX.kick,amt);VFX.kx=x;VFX.ky=y;VFX.kz=z||0}
function vfxEvent(e){
  if(e.type==='hit'&&e.x!==undefined){
    const big=e.counter||e.punish||(e.super&&e.last);
    if(big)vfxImpact(e.x,e.y,e.super?e.col:e.counter?'#ff4d6d':'#ff9b3d',e.z,e.super?8:6);
    if(e.heavy||big){vfxDrops(e.x,e.y,e.face,big?12:6,e.z);vfxKick(e.x,e.y,big?10:6,e.z)}
    if(e.key==='proj')vfxBoom(e.x,e.y,'fire',e.super?260:170,e.z);
    else if(e.super&&e.last)vfxBoom(e.x,e.y,'fire',280,e.z);
    else if(big)vfxBoom(e.x,e.y,'fire',190,e.z);
    if(e.key==='cHK')vfxBoom(e.x+e.face*30,FLOOR,'dust',150,e.z);
    // ogni colpo: stella (pugni), mezzaluna di fuoco (calci), fulmine (speciali e tecniche)
    {const k=e.key||'',kind=e.special||k.startsWith('t')&&k.length===2?'zap':/K/.test(k)?'kick':'pow',sz=(e.super?230:e.heavy||big?190:130)*(kind==='kick'?1.15:1);
     if(k!=='proj')vfxBoom(e.x+(kind==='kick'?e.face*10:0),e.y,kind,sz,e.z,e.face)}
    if(e.super&&!e.last&&e.n%3===0)vfxDrops(e.x,e.y,e.face,3,e.z);
  }
  if(e.type==='ko'){const l=e.loser;vfxBoom(l.x,l.y-l.c.h*.55,'fire',320,l.z);vfxImpact(l.x,l.y-l.c.h*.55,e.winner.c.color,l.z,10);vfxDrops(l.x,l.y-l.c.h*.6,e.winner.face,18,l.z);vfxRing(l.x,e.winner.c.color,true,l.z)}
  if(e.type==='slam'){vfxRing(e.x,e.col,e.big,e.z);vfxBoom(e.x,FLOOR,'dust',e.big?280:210,e.z)}
  if(e.type==='floor'){vfxRing(e.x,'#d9c3a0',false,e.z);vfxBoom(e.x,FLOOR,'dust',190,e.z)}
  if(e.type==='wall')vfxKick(e.x,e.y,e.big?8:5,0);
}
function vfxStep(){
  if(VFX.impact>0)VFX.impact--;
  if(VFX.kick>0)VFX.kick--;
  for(const a of [VFX.booms,VFX.lines,VFX.rings,VFX.drops,VFX.embers])for(let i=a.length-1;i>=0;i--){const o=a[i];o.t++;if(o.vx!==undefined){o.x+=o.vx;o.y+=o.vy;o.vy+=o.g??.55}if(o.t>=o.life)a.splice(i,1)}
  for(const f of G.fighters){
    if(f.out)continue;
    // aura della super: scintille che salgono
    const charging=(f.state==='attack'&&f.move&&f.move.super&&f.t<f.move.su)||f.state==='superRush';
    if(charging&&VFX.embers.length<120)for(let i=0;i<3;i++)VFX.embers.push({x:f.x+rnd(-70,70)*f.sz,y:FLOOR-rnd(0,30),z:f.z||0,vx:rnd(-.6,.6),vy:rnd(-7,-3),g:-.05,r:rnd(2,5),col:f.c.color,t:0,life:rnd(20,36)});
    // caduta a terra: buca nella sabbia, sabbia che schizza, polvere
    if(f.state==='knockdown'&&f.t===1&&!f.out){if(CRATERS.length>8)CRATERS.shift();CRATERS.push({x:f.x,z:f.z||0,w:f.c.h*.62*f.sz,t:0,life:360});
      if(VFX.drops.length<160)for(let i=0;i<14;i++)VFX.drops.push({x:f.x+rnd(-80,80)*f.sz,y:FLOOR-4,z:f.z||0,vx:rnd(-6,6),vy:rnd(-11,-4),r:rnd(2,4.5),t:0,life:rnd(22,34),sand:1});
      vfxBoom(f.x,FLOOR,'dust',f.c.h*1.1*f.sz,f.z)}
    // colpi speciali e tecniche: scariche elettriche del colore del lottatore sul pugno/piede
    if(f.state==='attack'&&f.move&&(f.move.special||f.move.tech)&&!f.move.super&&f.t>=f.move.su-4&&f.t<f.move.su+f.move.ac+3&&!(typeof fxLite==='function'&&fxLite()))f.arc=G.frame;
    // poca vita: suda
    if(f.hp>0&&f.hp<f.c.hp*.25&&['idle','walk','crouch'].includes(f.state)&&G.frame%38===f.side*11%38)
      VFX.drops.push({x:f.x+f.face*rnd(-10,25)*f.sz,y:f.y-f.c.h*(f.state==='crouch'?.62:.9),z:f.z||0,vx:rnd(-1.2,1.2),vy:rnd(-3,-1),r:rnd(2,3.5),t:0,life:30});
  }
}
const vz=(o,fn)=>{if(G.ring&&typeof zT==='function'){ctx.save();zT(o.z||0);fn();ctx.restore()}else fn()};
// spinta della telecamera: chiamata dal render per il livello di zoom
function vfxZoom(){return VFX.kick>0?{k:1+.045*VFX.kick/10,x:sx(VFX.kx),y:VFX.ky}:null}
// sotto i lottatori: sfondo scurito, linee da manga, onde a terra, aura
function drawVfxBehind(){
  for(const c of CRATERS){c.t++;const k=c.t/c.life;if(k>=1)continue;vz(c,()=>{const x=sx(c.x);ctx.save();ctx.globalAlpha=Math.min(1,(1-k)*1.6)*.55;
    ctx.fillStyle='rgba(60,40,20,.8)';ctx.beginPath();ctx.ellipse(x,FLOOR+4,c.w,c.w*.1,0,0,7);ctx.fill();
    ctx.globalAlpha*=.8;ctx.strokeStyle='rgba(255,236,190,.7)';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(x,FLOOR+1,c.w*1.05,c.w*.12,0,Math.PI,2*Math.PI);ctx.stroke();ctx.restore()})}
  for(let i=CRATERS.length-1;i>=0;i--)if(CRATERS[i].t>=CRATERS[i].life)CRATERS.splice(i,1);
  if(VFX.impact>0){
    const k=VFX.impact/VFX.impLife,a=Math.min(.72,k*1.1);
    ctx.save();ctx.fillStyle=`rgba(4,4,12,${a})`;ctx.fillRect(-400,-400,W+800,H+800);ctx.restore();
  }
  for(const l of VFX.lines)vz(l,()=>{
    const k=l.t/l.life,x=sx(l.x),y=l.y;ctx.save();ctx.globalAlpha=(1-k)*.95;
    let s=l.seed;const r=()=>{s=(s*9301+49297)%233280;return s/233280};
    for(let i=0;i<46;i++){
      const ang=r()*Math.PI*2,w=.012+r()*.03,r0=150+r()*120+k*160,r1=1400;
      ctx.fillStyle=i%5===0?l.col:'#fff';ctx.beginPath();
      ctx.moveTo(x+Math.cos(ang)*r0,y+Math.sin(ang)*r0);
      ctx.lineTo(x+Math.cos(ang-w)*r1,y+Math.sin(ang-w)*r1);ctx.lineTo(x+Math.cos(ang+w)*r1,y+Math.sin(ang+w)*r1);ctx.fill();
    }
    ctx.restore();
  });
  for(const g of VFX.rings)vz(g,()=>{
    const k=g.t/g.life,e=1-Math.pow(1-k,3),x=sx(g.x),rw=(g.big?330:200)*e+30;
    ctx.save();ctx.globalAlpha=(1-k)*.85;ctx.strokeStyle=g.col;ctx.lineWidth=(g.big?10:6)*(1-k)+1;
    ctx.beginPath();ctx.ellipse(x,FLOOR+2,rw,rw*.16,0,0,7);ctx.stroke();
    ctx.globalAlpha=(1-k)*.4;ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(x,FLOOR+2,rw*.7,rw*.11,0,0,7);ctx.stroke();ctx.restore();
  });
  for(const f of G.fighters){
    const charging=(f.state==='attack'&&f.move&&f.move.super&&f.t<f.move.su)||f.state==='superRush';
    if(!charging||f.out)continue;
    vz(f,()=>{const x=sx(f.x),p=1+Math.sin(G.frame*.35)*.08;ctx.save();ctx.globalCompositeOperation='lighter';
      const g=ctx.createRadialGradient(x,FLOOR,0,x,FLOOR,170*p*f.sz);g.addColorStop(0,f.c.color);g.addColorStop(1,'rgba(0,0,0,0)');
      ctx.globalAlpha=.55;ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(x,FLOOR,170*p*f.sz,34*p,0,0,7);ctx.fill();ctx.restore()});
  }
}
// sopra i lottatori: esplosioni, polvere, gocce e scintille
function drawBoom(b){
  if(IMP_ROW[b.kind]!==undefined&&IMG.fx.imp){const im=IMG.fx.imp,fi=Math.min(5,Math.floor(b.t/b.life*6)),row=IMP_ROW[b.kind],w=b.size,x=sx(b.x);
    ctx.save();ctx.translate(x,b.y);if(b.flip)ctx.scale(-1,1);if(b.rot)ctx.rotate(b.rot);
    if(row!==3)ctx.globalCompositeOperation='lighter';
    if(row===3)ctx.drawImage(im,fi*256,row*256,256,256,-w/2,-w*.95,w,w);else ctx.drawImage(im,fi*256,row*256,256,256,-w/2,-w/2,w,w);
    ctx.restore();return}
  const im=IMG.fx.boom;if(!im)return;const fi=Math.min(5,Math.floor(b.t/b.life*6)),r=BOOM_R[(b.kind==='dust'?6:0)+fi];
  const w=b.size,h=w*r[3]/r[2],x=sx(b.x);ctx.save();ctx.translate(x,b.y);if(b.flip)ctx.scale(-1,1);
  if(b.kind==='dust')ctx.drawImage(im,r[0],r[1],r[2],r[3],-w/2,-h*.86,w,h);  // la base della nuvola poggia a terra
  else ctx.drawImage(im,r[0],r[1],r[2],r[3],-w/2,-h/2,w,h);
  ctx.restore();
}
function drawVfxFront(){
  for(const b of VFX.booms)vz(b,()=>drawBoom(b));
  for(const d of VFX.drops)vz(d,()=>{const k=d.t/d.life;ctx.save();ctx.globalAlpha=(1-k)*.9;
    ctx.fillStyle=d.sand?'#e9c98a':'#e8f6ff';ctx.strokeStyle=d.sand?'rgba(140,100,50,.7)':'rgba(60,120,170,.7)';ctx.lineWidth=1;
    const x=sx(d.x),ang=Math.atan2(d.vy,d.vx);ctx.translate(x,d.y);ctx.rotate(ang);
    ctx.beginPath();ctx.ellipse(0,0,d.r*1.8,d.r,0,0,7);ctx.fill();ctx.stroke();ctx.restore()});
  // scariche elettriche sugli speciali
  for(const f of G.fighters){if(!f.arc||G.frame-f.arc>1)continue;vz(f,()=>{
    const hx=sx(f.x)+f.face*f.c.h*.42*f.sz,hy=f.y-f.c.h*(f.move&&f.move.level==='low'?.2:.62);
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
    for(let b=0;b<4;b++){let x=hx+rnd(-20,20),y=hy+rnd(-30,30);ctx.strokeStyle=b%2?'#ffffff':f.c.color;ctx.lineWidth=b%2?1.5:3.5;ctx.globalAlpha=.85;ctx.beginPath();ctx.moveTo(x,y);
      const ang=rnd(0,Math.PI*2);for(let s=0;s<6;s++){x+=Math.cos(ang)*14+rnd(-12,12);y+=Math.sin(ang)*14+rnd(-12,12);ctx.lineTo(x,y)}ctx.stroke()}
    const g=ctx.createRadialGradient(hx,hy,0,hx,hy,70);g.addColorStop(0,f.c.color);g.addColorStop(1,'rgba(0,0,0,0)');ctx.globalAlpha=.5;ctx.fillStyle=g;ctx.fillRect(hx-70,hy-70,140,140);
    ctx.restore()})}
  if(VFX.embers.length){ctx.save();ctx.globalCompositeOperation='lighter';
    for(const m of VFX.embers)vz(m,()=>{const k=m.t/m.life;ctx.globalAlpha=(1-k)*.85;ctx.fillStyle=m.col;ctx.beginPath();ctx.arc(sx(m.x),m.y,m.r*(1-k*.5),0,7);ctx.fill()});
    ctx.restore()}
}
// scie dei lottatori: registra la posa disegnata e la ridisegna sbiadita
function vfxTrailWant(f){
  if(f.out)return false;
  if(f.state==='dash'||f.state==='superRush')return true;
  if(f.state==='attack'&&f.move&&(f.move.heavy||f.move.super||f.move.special)&&f.t>=f.move.su-2&&f.t<f.move.su+f.move.ac+4)return true;
  if(f.state==='launched'&&Math.abs(f.vx)+Math.abs(f.vy)>10)return true;
  return false;
}
function vfxTrail(f,L){
  const T=f.vis.trail||(f.vis.trail=[]);
  if(f.vis.trailF!==G.frame){f.vis.trailF=G.frame;
    if(vfxTrailWant(f))T.push({x:f.x,y:f.y,face:f.face,L:{...L,anim:L.anim?{...L.anim}:null}});
    else if(T.length)T.shift();
    while(T.length>5)T.shift();
  }
  for(let i=0;i<T.length-1;i++){const a=T[i];
    drawFighterImage(f,a.L,.08+.07*i,a.x,a.y,a.face,'lighter');}
}
