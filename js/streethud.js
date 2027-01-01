// ============================================================
//  HUD STREET: barre spray, nastro adesivo, adesivi, tag, colature
//  (sostituisce le barre "pulite" di render.js)
// ============================================================
const GRUNGE=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
  let s=1;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let i=0;i<1800;i++){g.fillStyle=`rgba(0,0,0,${r()*.9})`;const d=r()*2.4+.4;g.fillRect(r()*256,r()*256,d,d)}
  g.strokeStyle='rgba(0,0,0,.6)';for(let i=0;i<28;i++){g.lineWidth=r()*1.4+.3;g.beginPath();const x=r()*256,y=r()*256;g.moveTo(x,y);g.lineTo(x+(r()-.5)*90,y+(r()-.5)*20);g.stroke()}
  return c})();
let GRUNGE_PAT=null;
try{const u=GRUNGE.toDataURL();document.documentElement.style.setProperty('--grunge',`url(${u})`);
  // maschera "spray" per le strisce colorate
  const m=document.createElement('canvas');m.width=m.height=64;const g=m.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,64,64);g.globalCompositeOperation='destination-out';g.drawImage(GRUNGE,0,0);
  document.documentElement.style.setProperty('--grunge-m',`url(${m.toDataURL()})`)}catch(e){}
function seeded(seed){let s=Math.floor(seed*9973)%2147483647||7;return()=>(s=(s*16807)%2147483647)/2147483647}
// rettangolo inclinato con bordi irregolari (disegnato a mano)
function roughPath(x,y,w,h,skew,seed,jag=3){
  const r=seeded(seed),pts=[],st=14;
  for(let i=0;i<=w;i+=st)pts.push([x+i+skew,y+(r()-.5)*jag]);
  for(let i=0;i<=h;i+=st)pts.push([x+w+skew*(1-i/h)+(r()-.5)*jag,y+i]);
  for(let i=w;i>=0;i-=st)pts.push([x+i,y+h+(r()-.5)*jag]);
  for(let i=h;i>=0;i-=st)pts.push([x+skew*(1-i/h)+(r()-.5)*jag,y+i]);
  ctx.beginPath();pts.forEach(([a,b],k)=>k?ctx.lineTo(a,b):ctx.moveTo(a,b));ctx.closePath();
}
function grunge(alpha,x,y,w,h){
  if(!GRUNGE_PAT)GRUNGE_PAT=ctx.createPattern(GRUNGE,'repeat');
  ctx.save();ctx.globalCompositeOperation='destination-out';ctx.globalAlpha=alpha;ctx.fillStyle=GRUNGE_PAT;ctx.fillRect(x,y,w,h);ctx.restore();
}
function tape(x,y,w,h,rot){
  ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.fillStyle='rgba(222,210,180,.82)';
  const r=seeded(x+y);ctx.beginPath();ctx.moveTo(-w/2,-h/2);for(let i=0;i<=6;i++)ctx.lineTo(-w/2+w*i/6,-h/2+(r()-.5)*3);
  for(let i=0;i<=4;i++)ctx.lineTo(w/2+(r()-.5)*5,-h/2+h*i/4);for(let i=6;i>=0;i--)ctx.lineTo(-w/2+w*i/6,h/2+(r()-.5)*3);
  for(let i=4;i>=0;i--)ctx.lineTo(-w/2+(r()-.5)*5,-h/2+h*i/4);ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.18)';ctx.fillRect(-w/2,-h/2+2,w,3);ctx.restore();
}
function sprayDots(x,y,h,col,n,dir,seed){
  const r=seeded(seed);ctx.fillStyle=col;
  for(let i=0;i<n;i++){const d=r()*r()*26,s=r()*2.6+.6;ctx.globalAlpha=.85*(1-d/26);ctx.fillRect(x+dir*d,y+r()*h,s,s)}
  ctx.globalAlpha=1;
}
// ------------------------------------------------------------
function drawBars(){
  const [a,b]=G.fighters,bw=470,bh=30,y=38;
  for(const f of [a,b]){
    const left=f.side===0,x0=left?104:W-104-bw,sk=left?12:-12,sd=left?1:2;
    const r=Math.max(0,f.hp/f.c.hp),rr=Math.max(0,f.red/f.c.hp);
    ctx.save();
    // lastra nera fatta a pennarello
    ctx.fillStyle='#0a0a0c';roughPath(x0-8,y-7,bw+16,bh+14,sk,sd,5);ctx.fill();
    // interno: rosso scuro, poi danno (rosso vivo) e vita (spray)
    roughPath(x0,y,bw,bh,sk*.8,sd+3,3);ctx.save();ctx.clip();
    ctx.fillStyle='#2a0c12';ctx.fillRect(x0-20,y-5,bw+40,bh+10);
    const fill=(ratio,col)=>{const w=bw*ratio+12;ctx.fillStyle=col;left?ctx.fillRect(x0-12,y-4,w,bh+8):ctx.fillRect(x0+bw-w+12,y-4,w,bh+8)};
    fill(rr,'#e01b33');
    const low=r<.25,col=low?(G.frame%30<15?'#ff6a3d':'#e0301b'):'#ffd23a';
    fill(r,col);
    // riflesso a spray e grana
    ctx.fillStyle='rgba(255,255,255,.28)';left?ctx.fillRect(x0,y+4,bw*r,4):ctx.fillRect(x0+bw-bw*r,y+4,bw*r,4);
    const ex=left?x0+bw*r:x0+bw-bw*r;sprayDots(ex,y,bh,col,40,left?1:-1,Math.floor(G.frame/4)+f.side);
    grunge(.42,x0-20,y-5,bw+40,bh+10);
    ctx.restore();
    // contorno bianco "a mano" (due passate storte)
    ctx.lineJoin='round';ctx.strokeStyle='#f3efe2';ctx.lineWidth=3;roughPath(x0,y,bw,bh,sk*.8,sd+3,3);ctx.stroke();
    ctx.globalAlpha=.45;ctx.lineWidth=1.5;roughPath(x0+2,y+1,bw-2,bh,sk*.8,sd+9,4);ctx.stroke();ctx.globalAlpha=1;
    // colature quando la vita è bassa
    if(low){ctx.fillStyle='#e0301b';const rd=seeded(f.side+5);for(let i=0;i<4;i++){const dx=(left?x0:x0+bw-bw*r)+rd()*bw*r,len=8+((G.frame*.6+i*23)%26);ctx.fillRect(dx,y+bh,3,len);ctx.beginPath();ctx.arc(dx+1.5,y+bh+len,2.6,0,7);ctx.fill()}}
    // nastro adesivo all'estremità esterna
    tape(left?x0-6:x0+bw+6,y+bh/2,44,18,left?-.5:.5);
    ctx.restore();
    // ritratto: adesivo storto con bordo bianco e nastro
    const pi=f.pal?palImg(IMG.portrait[f.c.id],f.pal):IMG.portrait[f.c.id],pcx=left?52:W-52,pcy=y+18;
    ctx.save();ctx.translate(pcx,pcy);ctx.rotate(left?-.08:.08);
    ctx.fillStyle='#f3efe2';roughPath(-42,-42,84,84,0,f.side+11,4);ctx.fill();
    ctx.fillStyle=f.c.color;ctx.fillRect(-37,-37,74,74);
    if(pi){if(!left)ctx.scale(-1,1);ctx.drawImage(pi,-36,-36,72,72);if(!left)ctx.scale(-1,1)}
    grunge(.25,-42,-42,84,84);
    ctx.restore();
    tape(pcx+(left?-30:30),pcy-38,40,14,left?-.7:.7);
    // nome a bomboletta (tag) con sbaffo di colore sotto
    ctx.save();const nx=left?x0+4:x0+bw-4,ny=y+bh+28;
    ctx.globalAlpha=.75;ctx.fillStyle=f.c.color;const tw=Math.min(260,f.c.name.length*17);
    roughPath(left?nx-6:nx-tw+6,ny+6,tw,8,left?6:-6,f.side+21,3);ctx.fill();ctx.globalAlpha=1;
    ctx.translate(nx,ny);ctx.rotate(left?-.04:.04);txt(f.c.name,0,0,34,'#fff',left?'left':'right',6,'#000',FTAG);ctx.restore();
    // round vinti: cerchi a spray con colatura
    for(let i=0;i<(G.tag?0:2);i++){
      const cx=left?x0+bw-14-i*32:x0+14+i*32,cy=y+bh+26,won=f.wins>i;
      ctx.save();ctx.fillStyle='#0a0a0c';ctx.beginPath();ctx.arc(cx,cy,12,0,7);ctx.fill();
      ctx.fillStyle=won?'#ffd23a':'#2b2f3a';ctx.beginPath();ctx.arc(cx,cy,8.5,0,7);ctx.fill();
      if(won){ctx.fillRect(cx-1.5,cy+6,3,9);ctx.beginPath();ctx.arc(cx,cy+15,2.4,0,7);ctx.fill()}
      ctx.restore();
    }
    drawMeter(f);drawTagHud(f);if(typeof drawDrive==='function')drawDrive(f);
    // contatore combo
    if(f.comboShow&&G.frame-f.comboShow.at<80){
      const c=f.comboShow,al=Math.min(1,(80-(G.frame-c.at))/20),pop=1+Math.max(0,6-(G.frame-c.at))*.06;
      const big=Math.min(80,Math.max(0,c.n-2)*9),sh=c.n>=5&&G.frame-c.at<10?(Math.random()-.5)*8:0;
      ctx.save();ctx.globalAlpha=al;const cx=left?60:W-60;ctx.translate(cx+sh,250+big*.45);ctx.rotate(left?-.06:.06);ctx.scale(pop,pop);
      txt(c.n+'',0,0,80+big,c.n>=8&&G.frame%8<4?'#fff':f.c.color,left?'left':'right',8+big/10,'#000',FDRIP);
      txt(c.n>=3?'COLPI!':'HIT COMBO',left?4:-4,52+big*.4,28+big*.3,c.n>=3?'#ffd23a':'#fff',left?'left':'right',5,'#000',FTAG);
      txt(c.dmg+' DANNI',left?4:-4,82+big*.6,20+big*.1,'#fff',left?'left':'right',4);
      ctx.restore();
    }
  }
  const C=G.callout;if(C&&G.frame-C.t<70){const age=G.frame-C.t,left=C.side===0,pop=age<6?1.5-age*.08:1;
    ctx.save();ctx.globalAlpha=Math.min(1,(70-age)/15);ctx.translate(left?150:W-150,480);ctx.rotate(left?-.08:.08);ctx.scale(pop,pop);
    txt(C.txt,4,5,52,'#000','center',0,'#000',FDRIP);txt(C.txt,0,0,52,'#ffd23a','center',8,'#c8102e',FDRIP);ctx.restore()}
  // timer: macchia di vernice nera
  ctx.save();ctx.translate(W/2,58);const rt=seeded(42);ctx.fillStyle='#0a0a0c';ctx.beginPath();
  for(let i=0;i<=24;i++){const an=i/24*Math.PI*2,rad=48+(rt()-.5)*12;i?ctx.lineTo(Math.cos(an)*rad,Math.sin(an)*rad*.88):ctx.moveTo(Math.cos(an)*rad,Math.sin(an)*rad*.88)}ctx.fill();
  ctx.fillStyle='#0a0a0c';for(let i=0;i<3;i++){const dx=-20+i*19,l=10+i*7;ctx.fillRect(dx,30,4,l);ctx.beginPath();ctx.arc(dx+2,30+l,3.4,0,7);ctx.fill()}
  ctx.strokeStyle='#f3efe2';ctx.lineWidth=2.5;ctx.beginPath();ctx.ellipse(0,0,44,38,-.1,0,Math.PI*1.85);ctx.stroke();ctx.restore();
  txt(G.training?'∞':String(Math.max(0,Math.ceil(G.timer))).padStart(2,'0'),W/2,56,54,G.timer<=10&&!G.training?'#ff4d5e':'#fff','center',6,'#000',FDIRT);
}
function drawMeter(f){
  const touch=document.body.classList.contains('touch');
  const left=f.side===0,w=touch?230:300,h=18,y=touch?132:H-46,x0=left?(touch?94:40):W-(touch?94:40)-w;
  const lvl=Math.floor(f.meter/1000),part=(f.meter%1000)/1000;
  ctx.save();
  ctx.fillStyle='#0a0a0c';roughPath(x0-6,y-5,w+12,h+10,left?8:-8,f.side+31,4);ctx.fill();
  for(let i=0;i<3;i++){
    const sx0=left?x0+i*w/3:x0+w-(i+1)*w/3,fw=i<lvl?1:i===lvl?part:0,sw=w/3-6;
    ctx.save();roughPath(sx0+2,y,sw,h,left?5:-5,f.side*7+i,2);ctx.clip();
    ctx.fillStyle='#1d2130';ctx.fillRect(sx0-6,y-3,sw+12,h+6);
    if(fw>0){const full=i<lvl,c=full?(G.frame%20<10?f.c.color:'#ffffff'):f.c.accent||f.c.color;ctx.fillStyle=c;
      left?ctx.fillRect(sx0-6,y-3,(sw+8)*fw+6,h+6):ctx.fillRect(sx0+sw+6-(sw+8)*fw-6,y-3,(sw+8)*fw+6,h+6)}
    grunge(.35,sx0-6,y-3,sw+12,h+6);ctx.restore();
  }
  ctx.restore();
  txt(String(lvl),left?x0+w+30:x0-30,y+8,44,lvl>0?f.c.color:'#556','center',6,'#000',FDRIP);
  txt('SUPER',left?x0:x0+w,y-17,22,'#f3efe2',left?'left':'right',4,'#000',FTAG);
  if(f.aura>0){
    const k=f.aura/300,ay=touch?y+28:y-44,aw=w*k;
    ctx.save();ctx.fillStyle='#0a0a0c';roughPath(x0-4,ay-4,w+8,16,left?6:-6,f.side+41,3);ctx.fill();
    ctx.fillStyle=G.frame%8<4?'#fff':f.c.color;left?ctx.fillRect(x0,ay,aw,8):ctx.fillRect(x0+w-aw,ay,aw,8);ctx.restore();
    txt('AURA '+Math.ceil(f.aura/60),x0+w/2,ay-14,22,f.c.color,'center',4,'#000',FTAG);
  } else if(f.meter>=1000&&!G.rumble){
    txt(touch?'AURA PRONTA':'AURA: ↓+PF+CF',left?x0+w:x0,y-17,18,G.frame%40<20?'#fff':f.c.color,left?'right':'left',4,'#000',FTAG);
  }
}
function drawBanner(){
  if(G.bannerT<=0)return;
  const age=G.bannerAge||0,pop=age<8?1.6-age*.075:1,big=G.banner.length>10?86:128;
  ctx.font=`${big}px ${FDRIP}`;const fit=Math.min(1,W*.86/Math.max(1,ctx.measureText(G.banner).width));
  ctx.save();ctx.translate(W/2,H*.40);ctx.rotate(-.05);ctx.scale(pop*fit,pop*fit);
  // estrusione 3D e ombra a spray
  for(let i=6;i>0;i--)txt(G.banner,i*1.6,i*1.8,big,'#140808','center',0,'#000',FDRIP);
  txt(G.banner,0,0,big,G.bannerColor||'#fff','center',12,'#000',FDRIP);
  if(G.sub){ctx.rotate(.05);txt(G.sub,0,big*.72,36,'#ffd23a','center',6,'#000',FTAG)}
  ctx.restore();
}
