// ============================================================
//  FATALITY e ARENA CHE SI SGRETOLA
//  Ultimo K.O. dell'incontro: il mostro del vincitore, gigante,
//  sorge dietro di lui, ruggisce e si abbatte sullo sconfitto
//  mentre l'arena crolla a pezzi nel vuoto infuocato.
// ============================================================
let CRUMBLE=null;
function crumbleStart(wx,frac,heal){
  if(typeof fxLite==='function'&&fxLite()){G.shake=Math.max(G.shake,heal?8:18);return}
  // frac: quota di pezzi che cadono; heal: l'arena si ricompone dopo (super) o resta distrutta (fatality)
  const cols=9,rows=6,cw=W/cols,ch=(FLOOR-40)/rows,jit=(i,j)=>{const r=Math.sin(i*12.9898+j*78.233)*43758.5453;return r-Math.floor(r)};
  const P=[];for(let j=0;j<=rows;j++){P[j]=[];for(let i=0;i<=cols;i++){
    const ex=i===0||i===cols,ey=j===0;P[j][i]=[i*cw+(ex?0:(jit(i,j)-.5)*cw*.7),j*ch+(ey||j===rows?0:(jit(j,i)-.5)*ch*.7)-(ey?60:0)]}}
  const ix=sx(wx),tiles=[];
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const poly=[P[j][i],P[j][i+1],P[j+1][i+1],P[j+1][i]];const cx=poly.reduce((a,p)=>a+p[0],0)/4,cy=poly.reduce((a,p)=>a+p[1],0)/4;
    const d=Math.hypot(cx-ix,(cy-FLOOR)*1.4);const r=jit(i+7,j+3);
    const falls=r<frac*(1.6-d/W);
    tiles.push({poly,cx,cy,falls,delay:Math.floor(d/22+r*18),x:0,y:0,vx:(cx-ix)/90+(r-.5)*3,vy:-2-r*4,rot:0,vr:(r-.5)*.12})}
  CRUMBLE={t:0,tiles,heal,snap:null,need:true,life:heal?150:9999};
  G.shake=Math.max(G.shake,heal?10:22);
}
function crumbleStep(){
  const C=CRUMBLE;if(!C)return;C.t++;
  if(C.heal&&C.t>C.life){CRUMBLE=null;return}
  for(const t of C.tiles){if(!t.falls||C.t<t.delay)continue;t.x+=t.vx;t.y+=t.vy;t.vy+=.55;t.rot+=t.vr;
    if(C.t===t.delay&&Math.random()<.25)sfx('fall',.6+Math.random()*.4,.35)}
}
// chiamata dal renderer subito dopo lo sfondo
function drawCrumble(){
  const C=CRUMBLE;if(!C)return;
  ctx.save();ctx.setTransform(RS,0,0,RS,0,0);
  if(C.need){const c=document.createElement('canvas');c.width=ctx.canvas.width;c.height=ctx.canvas.height;c.getContext('2d').drawImage(ctx.canvas,0,0);C.snap=c;C.need=false}
  const S=C.snap,heal=C.heal?Math.max(0,(C.t-(C.life-40))/40):0;
  // il vuoto dietro: magma e buio
  const g=ctx.createLinearGradient(0,0,0,FLOOR);g.addColorStop(0,'#000000');g.addColorStop(.45,'#3a0008');g.addColorStop(.8,'#c41a08');g.addColorStop(1,'#ffb020');
  ctx.save();const holes=new Path2D();for(const t of C.tiles)if(t.falls&&C.t>=t.delay){t.poly.forEach((p,k)=>k?holes.lineTo(p[0],p[1]):holes.moveTo(p[0],p[1]));holes.closePath()}
  ctx.clip(holes);ctx.globalAlpha=1-heal;ctx.fillStyle=g;ctx.fillRect(0,-80,W,FLOOR+80);
  for(let i=0;i<60;i++){const x=(i*97+C.t*2)%W,y=FLOOR-((i*53+C.t*3)%FLOOR),s=2+(i%4);ctx.fillStyle=i%3?'#ff7a1a':'#ffd23a';ctx.fillRect(x,y,s,s)}
  for(let i=0;i<4;i++){const lx=(i*331+C.t*.7)%W;const lg=ctx.createLinearGradient(lx-40,0,lx+40,0);lg.addColorStop(0,'rgba(255,60,0,0)');lg.addColorStop(.5,'rgba(255,90,10,.35)');lg.addColorStop(1,'rgba(255,60,0,0)');ctx.fillStyle=lg;ctx.fillRect(lx-40,0,80,FLOOR)}
  if(heal>0){ctx.globalAlpha=heal;ctx.drawImage(S,0,0,S.width,S.height,0,0,W,H)}
  ctx.restore();
  // pezzi che cadono, con bordo incandescente
  for(const t of C.tiles){if(!t.falls||C.t<t.delay||heal>0)continue;
    ctx.save();ctx.translate(t.cx+t.x,t.cy+t.y);ctx.rotate(t.rot);ctx.translate(-t.cx,-t.cy);
    ctx.beginPath();t.poly.forEach((p,k)=>k?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();
    ctx.save();ctx.clip();ctx.drawImage(S,0,0,S.width,S.height,0,0,W,H);ctx.fillStyle='rgba(0,0,0,.25)';ctx.fill();ctx.restore();
    ctx.strokeStyle='#ff6a1a';ctx.lineWidth=3;ctx.shadowColor='#ff3a0a';ctx.shadowBlur=12;ctx.stroke();ctx.restore()}
  // crepe che si allargano dai pezzi ancora fermi
  ctx.strokeStyle=`rgba(255,120,30,${(1-heal)*.85})`;ctx.lineWidth=2;ctx.shadowColor='#ff3a0a';ctx.shadowBlur=8;
  for(const t of C.tiles){if(t.falls||C.t<t.delay*.6)continue;ctx.beginPath();t.poly.forEach((p,k)=>k?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.stroke()}
  ctx.restore();
}
// ------------------------------------------------------------
let FATAL=null;
function fatalCheck(e){
  if(G.rumble||G.training||APP.demo||!e.winner||!e.loser)return false;
  const need=(typeof survivalOn==='function'&&survivalOn())||G.tag?1:2;
  if(e.winner.wins+1<need)return false;
  FATAL={t:0,w:e.winner,l:e.loser};return true;
}
function fatalStep(){
  const F=FATAL;if(!F)return;F.t++;const t=F.t,w=F.w,l=F.l;
  if(t===55){sfx('heavy',.35,1);sfx('explode',.4,.8);G.shake=Math.max(G.shake,8)}
  if(t>=55&&t<100&&t%6===0)G.shake=Math.max(G.shake,4+(t-55)/6);
  if(t===100){sfx('super',.45,1);sfx('crowd',.8,.8);sfx('explode',.35,1);G.shake=Math.max(G.shake,16);crumbleStart(w.x,.35,false)}
  if(t===132){ // il mostro si abbatte sullo sconfitto
    sfx('explode',.3,1);sfx('heavy',.3,1);sfx('ko',.7,.9);G.flash=Math.max(G.flash,12);G.shake=Math.max(G.shake,30);
    l.state='launched';l.vy=-16;l.vx=w.face*7;l.y=Math.min(l.y,FLOOR-2);l.t=0;l.bounced=false;
    if(CRUMBLE)for(const tl of CRUMBLE.tiles){if(!tl.falls&&tl.cy<FLOOR-120&&Math.random()<.55){tl.falls=true;tl.delay=CRUMBLE.t+Math.floor(Math.random()*30)}}
    if(typeof vfxBoom==='function')vfxBoom(l.x,l.y-l.c.h*.5,'fire',420,l.z);if(typeof vfxRing==='function'){vfxRing(l.x,w.c.color,true,l.z);vfxRing(l.x,'#ffffff',true,l.z)}
  }
  if(t===150){setBanner('FATALITY','',170,'#ff1a2e');sfx('gong',.6,1);if(typeof say==='function')say('Fatality!')}
}
function fatalReset(){FATAL=null;CRUMBLE=null}
function drawFatalBack(){
  const F=FATAL;if(!F||F.t<40)return;const t=F.t,w=F.w,l=F.l;
  const dark=Math.min(1,(t-40)/25);
  ctx.save();ctx.fillStyle=`rgba(5,0,8,${.35*dark})`;ctx.fillRect(-80,-80,W+160,H+160);ctx.restore();
  // il mostro: sale dal suolo (0→1), ruggisce (2), si scaglia (3)
  const id=w.c.id,col=w.c.color||'#ff2a2a';
  const rise=Math.min(1,Math.max(0,(t-55)/40)),fr=t<75?0:t<100?1:t<128?2:3;
  const lunge=t<128?0:Math.min(1,(t-128)/8),back=t>165?Math.min(1,(t-165)/40):0;
  const h=Math.min(H*1.02,w.c.h*2.6)*(1+.12*lunge)*(1-.15*back);
  const x0=sx(w.x)-w.face*90*w.sz,x=x0+(sx(l.x)-x0)*.55*lunge*(1-back*.6);
  const y=FLOOR+16+(1-easeOut(rise))*h*.9+Math.sin(t*.2)*4;
  const sh=t>=100&&t<130?(t%2?6:-6):0;
  ctx.save();
  // aura dietro il mostro
  const rg=ctx.createRadialGradient(x,y-h*.5,20,x,y-h*.5,h*.75);rg.addColorStop(0,col+'aa');rg.addColorStop(1,col+'00');
  ctx.globalAlpha=rise;ctx.fillStyle=rg;ctx.fillRect(x-h,y-h*1.3,h*2,h*1.4);
  ctx.globalAlpha=Math.min(1,rise*1.4);drawMonster(id,fr,x+sh,y,h,w.face);
  if(t>=100&&t<140){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.25+.2*Math.sin(t);drawMonster(id,fr,x+sh,y,h,w.face)}
  ctx.restore();
}
function drawFatalFront(){
  const F=FATAL;if(!F)return;const t=F.t;
  if(t>=44&&t<92){const a=Math.min(1,(t-44)/6)*Math.min(1,(92-t)/8),k=1.5-.5*easeOut(Math.min(1,(t-44)/8));
    ctx.save();ctx.globalAlpha=a;ctx.translate(W/2,H*.34);ctx.rotate(-.04);ctx.scale(k,k);
    txt('FINISCILO!',4,6,96,'#000','center',0,'#000',FDRIP);txt('FINISCILO!',0,0,96,'#ff2a2a','center',10,'#000',FDRIP);ctx.restore()}
  if(t>=128&&t<136){ctx.save();ctx.fillStyle=`rgba(255,255,255,${(136-t)/8})`;ctx.fillRect(0,0,W,H);ctx.restore()}
  // nome del mostro mentre ruggisce
  if(t>=80&&t<128&&typeof SPIRIT!=='undefined'&&SPIRIT[F.w.c.id]){ctx.save();ctx.globalAlpha=Math.min(1,(t-80)/8);
    txt(SPIRIT[F.w.c.id].name,W/2,H*.2,46,F.w.c.color,'center',8,'#000',FTAG);ctx.restore()}
}
