// ============================================================
//  KING OF THE COURT — adrenalina, menu animato, anteprime, demo
// ============================================================

// ------------------------------------------------------------
//  Disegna un lottatore a figura intera su un canvas qualsiasi
// ------------------------------------------------------------
function drawFigure(c2,cid,tick,x,y,height,flip,pal){
  const base=IMG.chars[cid]&&IMG.chars[cid][0]; if(!base)return;
  const A=IMG.anim[cid], D=ANIM[cid];
  // risoluzione del disegno: le pose animate sono al doppio delle pose base
  const native=(A&&A.idle&&A.idle.length)?base.height*2:base.height;
  height=Math.min(height,native*1.25);
  const s=height/base.height;
  c2.save();c2.translate(x,y);if(flip)c2.scale(-1,1);
  if(A&&A.idle&&A.idle.length){
    const i=Math.floor(tick/9)%A.idle.length,fr=A.idle[i],d=D.idle[i];
    let src=fr.atlas;if(pal&&typeof palImg==='function')src=palImg(src,pal);
    const w=fr.r[2]*d.k*s,h=fr.r[3]*d.k*s;
    c2.drawImage(src,fr.r[0],fr.r[1],fr.r[2],fr.r[3],-d.a*w,-h,w,h);
  } else {
    let src=base;if(pal&&typeof palImg==='function')src=palImg(src,pal);
    const br=1+Math.sin(tick/11)*.012,w=base.width*s,h=base.height*s*br;
    c2.drawImage(src,-ANCHORS[cid][0]*w,-h,w,h);
  }
  c2.restore();
}

// ------------------------------------------------------------
//  Menu principale: lottatore animato e cambio ogni 6 secondi
// ------------------------------------------------------------
const MENUFX={t:0,ci:0,flash:0,idle:0,cv:null,sel:null};
function menuFxStart(){
  MENUFX.cv=document.getElementById('title-fig');MENUFX.sel=document.getElementById('sel-fig');
  const pool=()=>{const a=CHARS.map((c,i)=>i).filter(i=>IMG.anim[CHARS[i].id]&&IMG.anim[CHARS[i].id].idle);return a.length?a:CHARS.map((c,i)=>i)};
  MENUFX.pool=pool;MENUFX.ci=pool()[Math.floor(Math.random()*pool().length)];
  const loop=()=>{requestAnimationFrame(loop);MENUFX.t++;
    if(APP.screen==='title')drawTitleFig();
    else if(APP.screen==='select')drawSelectFig();
    if(APP.screen==='title'&&!APP.demo){if(++MENUFX.idle>60*25)startDemo()}else MENUFX.idle=0;
  };loop();
  ['keydown','pointerdown','touchstart'].forEach(ev=>addEventListener(ev,()=>{MENUFX.idle=0;if(APP.demo)stopDemo()},{capture:true,passive:true}));
}
function fitCanvas(cv){const r=cv.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);
  const w=Math.round(r.width*dpr),h=Math.round(r.height*dpr);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}return [w,h]}
function drawTitleFig(){
  const cv=MENUFX.cv;if(!cv)return;const [w,h]=fitCanvas(cv);if(!w)return;const c=cv.getContext('2d');
  c.clearRect(0,0,w,h);
  if(MENUFX.t%360===0){const P=MENUFX.pool();let n=P[Math.floor(Math.random()*P.length)];if(P.length>1)while(n===MENUFX.ci)n=P[Math.floor(Math.random()*P.length)];MENUFX.ci=n;MENUFX.flash=14}
  const ch=CHARS[MENUFX.ci];
  // alone di luce del colore del personaggio
  const g=c.createRadialGradient(w*.5,h*.72,10,w*.5,h*.72,Math.min(w*.49,h*.6));g.addColorStop(0,ch.color+'66');g.addColorStop(1,'rgba(0,0,0,0)');
  c.fillStyle=g;c.fillRect(0,0,w,h);
  c.fillStyle='rgba(0,0,0,.45)';c.beginPath();c.ellipse(w*.5,h*.965,h*.2,h*.03,0,0,7);c.fill();
  drawFigure(c,ch.id,MENUFX.t,w*.5,h*.97,h*.9,false);
  if(MENUFX.flash>0){c.fillStyle=`rgba(255,255,255,${MENUFX.flash/14})`;c.fillRect(0,0,w,h);MENUFX.flash--}
}
function drawSelectFig(){
  const cv=MENUFX.sel;if(!cv)return;const [w,h]=fitCanvas(cv);if(!w)return;const c=cv.getContext('2d');
  c.clearRect(0,0,w,h);
  const ci=APP.cursor,ch=CHARS[ci],right=APP.selecting===1;
  const g=c.createRadialGradient(w*.5,h*.78,10,w*.5,h*.78,Math.min(w*.49,h*.55));g.addColorStop(0,ch.color+'55');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,w,h);
  drawFigure(c,ch.id,MENUFX.t,w*.5,h*.98,h*.92,right,(APP.altPick===true?'alt':APP.altPick)||null);
  cv.style.left=right?'auto':'0';cv.style.right=right?'0':'auto';
}

// ------------------------------------------------------------
//  Demo automatica (come i cabinati) dopo 25 secondi sul menu
// ------------------------------------------------------------
function startDemo(){
  // la demo usa solo lottatori già scaricati (niente attese sul menu)
  const ok=CHARS.map((c,i)=>i).filter(i=>!ANIM[CHARS[i].id]||ANIM_DONE[CHARS[i].id]);if(ok.length<2)return;
  APP.demo=true;APP.mode='versus';APP.alt=[false,false];
  const a=ok[Math.floor(Math.random()*ok.length)];let b=ok[Math.floor(Math.random()*ok.length)];if(b===a)b=ok[(ok.indexOf(a)+1)%ok.length];
  APP.arena=ARENAS[Math.floor(Math.random()*ARENAS.length)];
  const saveDiff=APP.diff;APP.diff='hard';startMatch(a,b);APP.diff=saveDiff;
  G.fighters[0].control='cpu';G.fighters[1].control='cpu';
  document.body.classList.add('demo');
}
function stopDemo(){
  if(!APP.demo)return;APP.demo=false;document.body.classList.remove('demo');
  G.phase='menu';stopMusic();show('title');
}

// ------------------------------------------------------------
//  Adrenalina: battito, bordo rosso, ultima spiaggia, colpo finale
// ------------------------------------------------------------
const ADR={beat:0};
function adrenalineStep(){
  if(G.koFx)G.koFx.t++;
  if(G.phase!=='fight'||G.training||APP.demo)return;
  const humans=G.fighters.filter(f=>f.control==='human');
  const low=humans.some(f=>f.hp>0&&f.hp<f.c.hp*.2);
  if(low){if(++ADR.beat%54===1){sfx('heart',1,.9);setTimeout(()=>sfx('heart',.9,.6),190)}}else ADR.beat=0;
}
function drawAdrenaline(){
  // bordo rosso che pulsa col battito
  if(ADR.beat>0){
    const ph=(ADR.beat%54)/54,p=Math.max(0,1-ph*5)+Math.max(0,1-Math.abs(ph-.2)*8)*.6;
    const v=ctx.createRadialGradient(W/2,H/2,H*.35,W/2,H/2,H*.85);v.addColorStop(0,'rgba(200,0,30,0)');v.addColorStop(1,`rgba(200,0,30,${.18+.3*p})`);
    ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
  }
  // colpo finale: linee di velocità e contrasto da fumetto
  const K=G.koFx;
  if(K&&K.t<40){
    const k=K.t/40,cx=sx(K.x),cy=K.y;
    if(K.t<5){ctx.save();ctx.globalCompositeOperation='difference';ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);ctx.restore()}
    ctx.save();ctx.translate(cx,cy);ctx.strokeStyle=`rgba(255,255,255,${.85*(1-k)})`;
    for(let i=0;i<46;i++){const a=i/46*Math.PI*2+((i*37)%11)*.03,r0=120+((i*53)%90),r1=r0+260+((i*29)%300);
      ctx.lineWidth=2+((i*7)%5);ctx.beginPath();ctx.moveTo(Math.cos(a)*r0,Math.sin(a)*r0);ctx.lineTo(Math.cos(a)*r1,Math.sin(a)*r1);ctx.stroke()}
    ctx.restore();
  }
  if(APP.demo){txt('DEMO',W/2,140,30,'#ffcf2e','center',5);txt('premi un tasto o tocca lo schermo',W/2,172,18,'#fff','center',4)}
}
