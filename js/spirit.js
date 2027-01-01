// ============================================================
//  SPIRITI: dietro ogni colpo appare il mostro del lottatore
//  (colpo leggero = lampo, colpo forte/speciale = apparizione,
//   super e AURA = il mostro intero che si scaglia in avanti)
// ============================================================
const SPIRIT={
  fonzie:{name:'LEVIATANO DEL COURT'}, pask:{name:'TITANO SONICO'},      presidente:{name:'CERBERO DEL POTERE'},
  mamba:{name:'COLOSSO SMERALDO'},        ironhand:{name:'COLOSSO DI FERRO'}, showbird:{name:'FENICE NEON'},
  titanico:{name:'ATLANTE SISMICO'},   cris:{name:'CICLONE SMERALDO'},   re:{name:'LEONE IMPERIALE'},
  mirko:{name:'ZEUS DELLA BIRRA'},     principe:{name:'DRAGO DELL’AURORA'},bagheer:{name:'PANTERA DELL’ABISSO'},
  coach:{name:'MINOTAURO STRATEGA'}, blueace:{name:'SOVRANO DEGLI ABISSI'}, stallion:{name:'GOLEM DELLA CORONA'}, marco:{name:'TIGRE DELLA GIUNGLA'}, matteo:{name:'TIGRE BIANCA'}, dante:{name:'LA MANO DE DIOS'},
};
// immagini dei mostri disponibili (assets/spirits/<id>.webp); chi non ce l'ha usa la propria sagoma gigante
const SPIRIT_IMG=['pask','mamba','fonzie','presidente','ironhand','showbird','titanico','cris','re','mirko','principe','bagheer','coach','blueace','stallion','marco','matteo','dante'];
function spiritLoad(){for(const id of SPIRIT_IMG){loadImg(`assets/spirits/${id}.webp?v=2`).then(v=>{if(v)IMG.spirit[id]=v});loadImg(`assets/spirits/${id}_rage.webp?v=1`).then(v=>{if(v)IMG.rage[id]=v})}}
IMG.spirit={};IMG.rage={};
// disegna il mostro: fotogramma di rabbia (0 calmo, 1 ringhia, 2 ruggisce, 3 attacca) se disponibile
function drawMonster(id,fr,x,y,h,face){const R=IMG.rage&&IMG.rage[id];
  if(R){const cw=R.width/4,w=cw*h/R.height;ctx.save();ctx.translate(x,y);ctx.scale(face,1);ctx.drawImage(R,cw*fr,0,cw,R.height,-w*.5,-h,w,h);ctx.restore();return true}
  const I=IMG.spirit&&IMG.spirit[id];if(!I)return false;const w=I.width*h/I.height;ctx.save();ctx.translate(x,y);ctx.scale(face,1);ctx.drawImage(I,-w*.5,-h,w,h);ctx.restore();return true}
function spiritEvent(e){
  let side=null,str=0;
  if(e.type==='hit'&&!e.assist){side=e.who;str=e.super?3:(e.special||e.counter||e.punish)?2:e.heavy?2:1}
  else if(e.type==='super'&&e.f){side=e.f.side;str=3}
  else if(e.type==='aura'){side=e.who;str=3}
  if(side===null)return;
  const f=G.fighters.find(g=>g.side===side&&!g.out);if(!f)return;
  const cur=f.vis.sp,age=cur?G.frame-cur.at:999;
  if(cur&&age<cur.life*.6&&cur.str>str)return;          // non interrompere un mostro più grande
  if(cur&&cur.str===3&&str===3&&age<20)return;
  f.vis.sp={at:G.frame,str,life:str===3?70:str===2?34:16,named:e.type!=='hit'};
  if(str===3||(str===2&&G.frame-(f.vis.lastSum||-999)>90)){f.vis.lastSum=G.frame;summonFx(f,str)}
}
// ------------------------------------------------------------
//  EVOCAZIONE: tempesta, fulmini, nuvole, terremoto, onde d'urto
// ------------------------------------------------------------
const SUMMON=[];
function makeBolt(x0,y0,x1,y1,depth){
  // fulmine a zig-zag con ramificazioni
  const pts=[[x0,y0]],n=9;
  for(let i=1;i<n;i++){const k=i/n;pts.push([x0+(x1-x0)*k+rnd(-38,38),y0+(y1-y0)*k+rnd(-10,10)])}
  pts.push([x1,y1]);const br=[];
  if(depth>0)for(let i=2;i<n-1;i+=2)if(Math.random()<.55){const [bx,by]=pts[i];br.push(makeBolt(bx,by,bx+rnd(-160,160),by+rnd(60,170),depth-1))}
  return {pts,br};
}
function summonFx(f,str){
  const col=f.c.color||'#ffcf2e',x=sx(f.x)-f.face*50*f.sz,big=str===3;
  const s={t:0,life:big?84:30,str,x,wx:f.x,col,face:f.face,bolts:[],rocks:[],clouds:[],sparks:[]};
  const lite=typeof fxLite==='function'&&fxLite();
  const nb=big?(lite?2:4):1;
  for(let i=0;i<nb;i++)s.bolts.push({at:i*(big?9:0)+(big?4:0),x:x+rnd(-260,260)*(big?1:.4),seed:makeBolt(0,0,0,0,0)});
  if(big&&!lite)for(let i=0;i<11;i++)s.clouds.push({x:rnd(-80,W+80),y:rnd(-40,150),r:rnd(120,240),v:rnd(-.6,.6)});
  for(let i=0;i<(lite?(big?8:4):(big?26:10));i++)s.rocks.push({x:x+rnd(-90,90),y:FLOOR,vx:rnd(-7,7),vy:rnd(-16,-6)*(big?1.2:.8),r:rnd(5,13),rot:rnd(0,6),vr:rnd(-.3,.3),col:Math.random()<.5?'#3a2e26':'#6b5846'});
  for(let i=0;i<(lite?(big?12:5):(big?40:14));i++)s.sparks.push({a:rnd(0,6.283),d:rnd(20,80),v:rnd(4,11),y:rnd(.2,.9)});
  SUMMON.push(s);
  G.shake=Math.max(G.shake,big?20:9);
  vfxRing(f.x,col,true,f.z);if(big){vfxRing(f.x,'#ffffff',true,f.z)}
  vfxKick(f.x,f.y-f.c.h*.6,big?10:5,f.z);
  if(big&&typeof crumbleStart==='function')crumbleStart(f.x,.12,true);
  if(big){sfx('explode',.42,1);sfx('heavy',.4,.9);sfx('super',.55,.6);setTimeout(()=>sfx('explode',.5,.7),160);setTimeout(()=>sfx('crowd',.9,.5),300);buzz(f.side,320,1)}
  else {sfx('explode',.6,.45);sfx('heavy',.55,.5)}
}
function drawSummonBack(){
  for(const s of SUMMON){
    const k=s.t/s.life,inn=Math.min(1,s.t/8),out=k>.7?1-(k-.7)/.3:1,a=inn*out;
    if(s.str===3){
      // il cielo si oscura e arrivano le nuvole di tempesta
      ctx.save();const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,`rgba(10,6,30,${.75*a})`);g.addColorStop(.6,`rgba(20,10,40,${.45*a})`);g.addColorStop(1,`rgba(0,0,0,${.25*a})`);
      ctx.fillStyle=g;ctx.fillRect(-60,-60,W+120,H+120);
      for(const c of s.clouds){c.x+=c.v;const flick=s.bolts.some(b=>s.t-b.at>=0&&s.t-b.at<4)?.55:0;
        const rg=ctx.createRadialGradient(c.x,c.y,10,c.x,c.y,c.r);rg.addColorStop(0,`rgba(${60+flick*180},${55+flick*170},${80+flick*160},${.85*a})`);rg.addColorStop(1,'rgba(20,15,35,0)');
        ctx.fillStyle=rg;ctx.beginPath();ctx.ellipse(c.x,c.y,c.r*1.5,c.r*.7,0,0,6.283);ctx.fill()}
      // colonna di luce del colore del lottatore
      const lg=ctx.createLinearGradient(s.x-120,0,s.x+120,0);lg.addColorStop(0,s.col+'00');lg.addColorStop(.5,s.col+'66');lg.addColorStop(1,s.col+'00');
      ctx.globalCompositeOperation='lighter';ctx.globalAlpha=a*(.6+.4*Math.sin(s.t*.5));ctx.fillStyle=lg;ctx.fillRect(s.x-120,-60,240,FLOOR+60);
      ctx.restore();
    }
    // crepa nel terreno
    ctx.save();ctx.globalAlpha=a;ctx.strokeStyle=s.col;ctx.lineWidth=3;ctx.shadowColor=s.col;ctx.shadowBlur=14;
    const w=(s.str===3?260:120)*Math.min(1,s.t/6);ctx.beginPath();
    for(let i=-6;i<=6;i++){const xx=s.x+i/6*w,yy=FLOOR+4+Math.sin(i*2.3)*5;i===-6?ctx.moveTo(xx,yy):ctx.lineTo(xx,yy)}ctx.stroke();ctx.restore();
  }
}
function strokeBolt(b,w){ctx.beginPath();b.pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.lineWidth=w;ctx.stroke();for(const c of b.br)strokeBolt(c,w*.6)}
function drawSummonFront(){
  for(let i=SUMMON.length-1;i>=0;i--){
    const s=SUMMON[i];s.t++;if(s.t>s.life){SUMMON.splice(i,1);continue}
    const k=s.t/s.life,a=k>.7?1-(k-.7)/.3:1;
    ctx.save();
    // fulmini: cadono dal cielo sul mostro, tremolano e si rigenerano
    for(const b of s.bolts){const bt=s.t-b.at;if(bt<0||bt>(s.str===3?14:9))continue;
      if(bt%3===0)b.g=makeBolt(b.x+rnd(-40,40),-40,s.x+rnd(-60,60),FLOOR-rnd(40,180),2);
      const g=b.g;if(!g)continue;ctx.globalCompositeOperation='lighter';ctx.lineCap='round';ctx.lineJoin='round';
      ctx.globalAlpha=.35*a;ctx.strokeStyle=s.col;strokeBolt(g,18);ctx.globalAlpha=.7*a;strokeBolt(g,7);ctx.globalAlpha=a;ctx.strokeStyle='#ffffff';strokeBolt(g,2.5);
      if(bt<2){ctx.globalCompositeOperation='source-over';ctx.globalAlpha=(s.str===3?.55:.25)*(1-bt/2);ctx.fillStyle='#fff';ctx.fillRect(-60,-60,W+120,H+120)}}
    // rocce e detriti che saltano dal terreno
    ctx.globalCompositeOperation='source-over';
    for(const r of s.rocks){r.x+=r.vx;r.y+=r.vy;r.vy+=.75;r.rot+=r.vr;if(r.y>FLOOR+6){r.y=FLOOR+6;r.vy*=-.3;r.vx*=.7}
      ctx.globalAlpha=a;ctx.save();ctx.translate(r.x,r.y);ctx.rotate(r.rot);ctx.fillStyle=r.col;ctx.fillRect(-r.r/2,-r.r/2,r.r,r.r*.8);ctx.restore()}
    // scintille di energia che spiralano verso l'alto
    ctx.globalCompositeOperation='lighter';
    for(const p of s.sparks){const ang=p.a+s.t*.12,d=p.d+s.t*p.v*.6,yy=FLOOR-p.y*300-s.t*p.v*.8;
      ctx.globalAlpha=a*(1-k);ctx.fillStyle=Math.random()<.3?'#fff':s.col;ctx.fillRect(s.x+Math.cos(ang)*d,yy,4,4)}
    ctx.restore();
  }
}
const SP_CV=document.createElement('canvas');
function spiritTint(f,L,col){
  let im=null,anc,k=charScale(f);
  if(L.anim){const fr=IMG.anim[cidOf(f)]?.[L.anim.set]?.[L.anim.i];if(fr){im=fr;const d=ANIM[cidOf(f)][L.anim.set][L.anim.i];anc=d.a;k*=d.k}}
  if(!im){im=IMG.chars[f.c.id][L.pose];anc=ANCHORS[f.c.id][L.pose]}
  if(!im)return null;
  const src=im.atlas||im,r=im.r||[0,0,im.width,im.height],w=Math.round(im.width*k),h=Math.round(im.height*k);
  if(SP_CV.width<w)SP_CV.width=w;if(SP_CV.height<h)SP_CV.height=h;
  const g=SP_CV.getContext('2d');g.clearRect(0,0,SP_CV.width,SP_CV.height);g.globalCompositeOperation='source-over';
  g.drawImage(src,r[0],r[1],r[2],r[3],0,0,w,h);
  // sfumatura: colore pieno in alto, trasparente ai piedi (effetto fantasma)
  g.globalCompositeOperation='source-in';const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#ffffff');gr.addColorStop(.25,col);gr.addColorStop(1,col+'00');
  g.fillStyle=gr;g.fillRect(0,0,w,h);
  return {w,h,anc};
}
function drawSpirit(f,L){
  const sp=f.vis.sp;if(!sp)return;const a=G.frame-sp.at;if(a<0||a>sp.life){if(a>sp.life)f.vis.sp=null;return}
  const img0=IMG.spirit&&IMG.spirit[f.c.id];const k=a/sp.life,ein=Math.min(1,a/5),eout=k>.55?1-(k-.55)/.45:1,alpha=ein*eout*(img0?(sp.str===1?.35:sp.str===2?.6:.8):(sp.str===1?.12:sp.str===2?.22:.3));
  const col=f.c.color||'#ffcf2e',grow=.85+.15*easeOut(Math.min(1,a/10));
  const img=IMG.spirit&&IMG.spirit[f.c.id];
  const sc=(img?(sp.str===1?1.05:sp.str===2?1.35:1.6):(sp.str===1?1.25:sp.str===2?1.6:2.1))*grow;
  const lunge=f.face*(sp.str===3?120:sp.str===2?60:25)*easeOut(Math.min(1,a/12));
  const bx=sx(f.x)-f.face*(sp.str===3?70:45)*f.sz+lunge*f.sz,by=f.y+(L.oy||0)+6,bob=Math.sin(G.frame*.12)*6;
  ctx.save();
  if(img){
    const h=f.c.h*sc*.95,w=img.width*h/img.height,lk=easeOut(Math.min(1,a/10));
    // sale da terra come un fantasma, si inclina in avanti sul colpo, poi trema di energia
    const rise=(1-ein)*50,shake=sp.str>1&&a<14?(G.frame%2?3:-3):0;
    ctx.translate(bx+shake,by+bob+rise);ctx.scale(f.face,1);ctx.rotate(-.04+.11*lk*(1-k*.6));
    const pulse=1+.04*Math.max(0,1-Math.abs(a-9)/5);ctx.scale(pulse,pulse);
    const R=IMG.rage&&IMG.rage[f.c.id],fr=sp.str===1?1:a<5?0:a<9?1:a<20?3:2;
    if(R){const cw=R.width/4,rw=cw*h/R.height;
      ctx.globalAlpha=alpha*1.15;ctx.drawImage(R,cw*fr,0,cw,R.height,-rw*.5,-h,rw,h);
      if(!fxLite()){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=alpha*.35*(.7+.3*Math.sin(G.frame*.4));}else ctx.globalAlpha=0;ctx.drawImage(R,cw*fr,0,cw,R.height,-rw*.5,-h,rw,h);
    } else {
    ctx.globalAlpha=alpha*1.15;ctx.drawImage(img,-w*.5,-h,w,h);
    ctx.globalCompositeOperation='lighter';ctx.globalAlpha=alpha*.35*(.7+.3*Math.sin(G.frame*.4));ctx.drawImage(img,-w*.5,-h,w,h);}
  } else {
    const t=spiritTint(f,L,col);if(!t){ctx.restore();return}
    ctx.globalCompositeOperation='lighter';
    ctx.translate(bx,by+bob);ctx.scale(f.face*sc,sc);
    const jit=sp.str>1?(G.frame%4<2?2:-2):0;
    for(const [dx,al] of [[0,1],[-6+jit,.45],[6-jit,.45]]){ctx.globalAlpha=alpha*al;ctx.drawImage(SP_CV,0,0,t.w,t.h,-t.anc*t.w+dx,-t.h,t.w,t.h)}
  }
  ctx.restore();
  // nome del mostro sulle super e sull'AURA
  if(sp.named&&a>6&&a<sp.life-8&&SPIRIT[f.c.id]){
    const ta=Math.min(1,(a-6)/6)*Math.min(1,(sp.life-8-a)/8);ctx.save();ctx.globalAlpha=ta;
    txt(SPIRIT[f.c.id].name,Math.max(160,Math.min(W-160,bx)),Math.max(160,by-f.c.h*sc*.98),30,col,'center',6);ctx.restore();
  }
}
// ---------- mostri animati (tavole M: 8 pose in griglia 4x2) ----------
// 0 esce dalla sabbia · 1 ruggisce · 2 carica · 3 balzo · 4 colpo · 5 attacco speciale · 6 respinto · 7 sprofonda
IMG.mon = {};
function monM(id) {
  if (IMG.mon[id] === undefined) { IMG.mon[id] = null; loadImg(`assets/spirits/${id}_m.webp?v=1`).then(v => { if (v) IMG.mon[id] = v }) }
  return IMG.mon[id];
}
function drawMonsterM(id, fr, x, y, h, face) {
  const M = monM(id);
  if (!M) return drawMonster(id, [0, 1, 2, 3, 3, 1, 0, 0][fr] || 0, x, y, h, face);
  const cw = M.width / 4, ch = M.height / 2, s = h / ch * 1.08, w = cw * s;
  ctx.save(); ctx.translate(x, y); ctx.scale(face, 1);
  ctx.drawImage(M, (fr % 4) * cw, Math.floor(fr / 4) * ch, cw, ch, -w / 2, -ch * s, w, ch * s);
  ctx.restore(); return true;
}
// sequenza tipo: esce, ruggisce, carica, balza, colpisce, (speciale), sprofonda
function monSeq(t, T, special) {
  const k = t / T;
  return k < .1 ? 0 : k < .28 ? 1 : k < .4 ? 2 : k < .48 ? 3 : k < .78 ? (special && k > .58 ? 5 : 4) : k < .88 ? 1 : 7;
}
