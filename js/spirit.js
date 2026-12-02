// ============================================================
//  SPIRITI: dietro ogni colpo appare il mostro del lottatore
//  (colpo leggero = lampo, colpo forte/speciale = apparizione,
//   super e AURA = il mostro intero che si scaglia in avanti)
// ============================================================
const SPIRIT={
  fonzie:{name:'LEVIATANO DEL COURT'}, pask:{name:'TITANO SONICO'},      presidente:{name:'CERBERO DEL POTERE'},
  mamba:{name:'TITANO REGGAE'},        ironhand:{name:'COLOSSO DI FERRO'}, showbird:{name:'FENICE NEON'},
  titanico:{name:'ATLANTE SISMICO'},   cris:{name:'CICLONE SMERALDO'},   re:{name:'LEONE IMPERIALE'},
  mirko:{name:'ZEUS DELLA BIRRA'},     principe:{name:'DRAGO DELL’AURORA'},bagheer:{name:'PANTERA DELL’ABISSO'},
  coach:{name:'MINOTAURO STRATEGA'},
};
// immagini dei mostri disponibili (assets/spirits/<id>.webp); chi non ce l'ha usa la propria sagoma gigante
const SPIRIT_IMG=['fonzie','presidente','ironhand','showbird','titanico','cris','re','mirko','principe','bagheer','coach'];
function spiritLoad(){for(const id of SPIRIT_IMG)loadImg(`assets/spirits/${id}.webp?v=1`).then(v=>{if(v)IMG.spirit[id]=v})}
IMG.spirit={};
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
}
const SP_CV=document.createElement('canvas');
function spiritTint(f,L,col){
  let im=null,anc,k=charScale(f);
  if(L.anim){const fr=IMG.anim[f.c.id]?.[L.anim.set]?.[L.anim.i];if(fr){im=fr;const d=ANIM[f.c.id][L.anim.set][L.anim.i];anc=d.a;k*=d.k}}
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
    ctx.globalAlpha=alpha*1.15;ctx.drawImage(img,-w*.5,-h,w,h);
    ctx.globalCompositeOperation='lighter';ctx.globalAlpha=alpha*.35*(.7+.3*Math.sin(G.frame*.4));ctx.drawImage(img,-w*.5,-h,w,h);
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
    txt(SPIRIT[f.c.id].name,Math.max(160,Math.min(W-160,bx)),Math.max(118,by-f.c.h*sc*.98),30,col,'center',6);ctx.restore();
  }
}
