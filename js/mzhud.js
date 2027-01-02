// MEZZANOTTE — grafica dello scontro: candele al posto delle barre, carte dei tarocchi come ritratti,
// orologio da campanile verso la mezzanotte, luna che si riempie come barra della super.
'use strict';
const MZF="'Pirata One','KOTCDRIP',Impact,serif",MZF2="'IM Fell English SC','Pirata One',Georgia,serif";
const MZCARD={};
function mzCard(id){if(!MZCARD[id]){const im=new Image();im.src='assets/ui/carte/'+id+'.webp?v=1';MZCARD[id]=im}const im=MZCARD[id];return im.complete&&im.naturalWidth?im:null}
function mzRR(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function mzFlame(x,y,s,blue){
  const t=G.frame,fl=1+Math.sin(t*.37)*.08+Math.sin(t*.91)*.05,lean=Math.sin(t*.23)*2.5;
  ctx.save();
  const g=ctx.createRadialGradient(x,y-8*s,1,x,y-8*s,34*s);g.addColorStop(0,blue?'rgba(120,200,255,.55)':'rgba(255,190,80,.6)');g.addColorStop(1,'rgba(255,120,40,0)');
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y-8*s,34*s,0,7);ctx.fill();
  const h=22*s*fl,w=7*s;
  ctx.beginPath();ctx.moveTo(x,y+2*s);ctx.bezierCurveTo(x-w*1.4,y-h*.25,x-w*.4+lean,y-h*.7,x+lean,y-h);ctx.bezierCurveTo(x+w*.4+lean,y-h*.7,x+w*1.4,y-h*.25,x,y+2*s);
  const g2=ctx.createLinearGradient(0,y-h,0,y);g2.addColorStop(0,blue?'#bfe9ff':'#fff6c0');g2.addColorStop(.6,blue?'#4aa8ff':'#ffb12e');g2.addColorStop(1,blue?'#2a5bff':'#e0461a');
  ctx.fillStyle=g2;ctx.fill();
  ctx.beginPath();ctx.ellipse(x+lean*.4,y-h*.35,w*.35,h*.25,0,0,7);ctx.fillStyle='rgba(255,255,255,.8)';ctx.fill();
  ctx.restore();
}
function mzBar(f,left){
  const touch=document.body.classList.contains('touch');
  const bw=470,bh=24,y=34,x0=left?88:W-88-bw;
  const r=Math.max(0,f.hp/f.c.hp),rr=Math.max(r,Math.max(0,(f.red||0)/f.c.hp));
  ctx.save();
  // portacandela in ferro battuto
  mzRR(x0-8,y-7,bw+16,bh+14,8);ctx.fillStyle='rgba(12,10,20,.82)';ctx.fill();ctx.lineWidth=2.5;ctx.strokeStyle=G.midnight?'#8fe8ff':'#c9a24a';ctx.stroke();
  // cera consumata (danno recuperabile) e cera viva
  const wax=(ratio,c1,c2)=>{const w=bw*ratio;if(w<1)return;const x=left?x0:x0+bw-w;const g=ctx.createLinearGradient(0,y,0,y+bh);g.addColorStop(0,c1);g.addColorStop(.45,c2);g.addColorStop(1,c1);
    ctx.fillStyle=g;mzRR(x,y,w,bh,6);ctx.fill()};
  wax(rr,'#5a3a2a','#8a5a40');
  const low=r<.25;
  wax(r,low?'#c98a6a':'#cbb385','#fbf1d6');
  // colature di cera lungo la candela
  const w=bw*r;ctx.fillStyle='#f3e6c4';
  for(let i=0;i<6;i++){const p=(i*.163+.07)%1;if(p*bw>w-14)continue;const dx=left?x0+p*bw:x0+bw-p*bw,len=6+((i*7)%5)*3;
    ctx.beginPath();ctx.moveTo(dx-4,y+bh-2);ctx.quadraticCurveTo(dx-3,y+bh+len,dx,y+bh+len);ctx.quadraticCurveTo(dx+3,y+bh+len,dx+4,y+bh-2);ctx.fill()}
  ctx.strokeStyle='rgba(90,60,30,.55)';ctx.lineWidth=1.5;if(w>2){mzRR(left?x0:x0+bw-w,y,w,bh,6);ctx.stroke()}
  // fiamma all'estremità che si consuma
  if(r>0){const fx=left?x0+w-3:x0+bw-w+3;ctx.fillStyle='#2a1a10';ctx.fillRect(fx-1.5,y-5,3,6);mzFlame(fx,y-4,1.05,f.night||G.midnight)}
  ctx.restore();
  // carta dei tarocchi come ritratto
  mzCard(f.c.id);mzCard(f.c.id+'_n');
  const card=mzCard(f.c.id+((f.night||f.trans&&G.midT>50)?'_n':'')),cw=62,ch=93,cx=left?14:W-14-cw,cy=6;
  ctx.save();ctx.shadowColor='rgba(0,0,0,.6)';ctx.shadowBlur=8;ctx.fillStyle='#120c18';ctx.fillRect(cx-2,cy-2,cw+4,ch+4);ctx.shadowBlur=0;
  if(card)ctx.drawImage(card,cx,cy,cw,ch);else{ctx.fillStyle=f.c.color;ctx.fillRect(cx,cy,cw,ch)}
  ctx.strokeStyle=G.midnight?'#8fe8ff':'#c9a24a';ctx.lineWidth=2;ctx.strokeRect(cx-1,cy-1,cw+2,ch+2);ctx.restore();
  // nome e round vinti (lune piene)
  txt(f.c.name,left?x0:x0+bw,y+bh+26,30,'#fbf1d6',left?'left':'right',6,'#07050a',MZF);
  for(let i=0;i<(G.tag?0:2);i++){const mx=left?x0+bw-14-i*28:x0+14+i*28,my=y+bh+24,won=f.wins>i;
    ctx.save();ctx.beginPath();ctx.arc(mx,my,9,0,7);ctx.fillStyle=won?'#fff2c2':'rgba(0,0,0,.55)';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#c9a24a';ctx.stroke();
    if(won){ctx.fillStyle='rgba(180,150,90,.55)';ctx.beginPath();ctx.arc(mx-3,my-2,2.2,0,7);ctx.arc(mx+3,my+3,1.6,0,7);ctx.fill()}ctx.restore()}
  mzMoon(f,left,touch);
  if(typeof drawTagHud==='function')drawTagHud(f);
}
// luna della super: 3 spicchi di anello (livelli), la faccia si riempie con la carica in corso
function mzMoon(f,left,touch){
  const R=touch?24:30,mx=touch?(left?45:W-45):(left?54:W-54),my=touch?136:H-54;
  const lvl=Math.min(3,Math.floor((f.meter||0)/1000)),part=lvl>=3?1:((f.meter||0)%1000)/1000,col=f.night?'#8fe8ff':f.c.color||'#ff3fb4';
  ctx.save();
  ctx.beginPath();ctx.arc(mx,my,R+9,0,7);ctx.fillStyle='rgba(10,8,20,.8)';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#c9a24a';ctx.stroke();
  for(let i=0;i<3;i++){const a0=-Math.PI/2+i*2*Math.PI/3+.08,a1=a0+2*Math.PI/3-.16;ctx.beginPath();ctx.arc(mx,my,R+4.5,a0,a1);ctx.lineWidth=5;
    ctx.strokeStyle=i<lvl?(lvl>=3&&G.frame%20<10?'#fff':col):'rgba(255,255,255,.12)';ctx.stroke()}
  // faccia della luna: fase che cresce
  ctx.beginPath();ctx.arc(mx,my,R-2,0,7);ctx.fillStyle='#1c1a2e';ctx.fill();
  ctx.save();ctx.beginPath();ctx.arc(mx,my,R-2,0,7);ctx.clip();
  const k=part,lit=ctx.createRadialGradient(mx-R*.3,my-R*.3,2,mx,my,R);lit.addColorStop(0,'#fffbe6');lit.addColorStop(1,'#d8cba0');ctx.fillStyle=lit;
  ctx.beginPath();ctx.arc(mx,my,R-2,0,7);ctx.fill();
  ctx.fillStyle='rgba(150,130,90,.35)';ctx.beginPath();ctx.arc(mx-R*.25,my-R*.15,R*.18,0,7);ctx.arc(mx+R*.22,my+R*.25,R*.12,0,7);ctx.fill();
  if(k<1){ctx.fillStyle='rgba(22,20,38,.93)';ctx.beginPath();ctx.arc(mx+(left?-1:1)*k*2*(R-2),my,R-1,0,7);ctx.fill()}
  ctx.restore();
  ctx.restore();
  txt(String(lvl),left?mx+R+18:mx-R-18,my,touch?24:30,lvl?col:'#8a8499',left?'left':'right',5);
  if(!touch)txt(lvl>=3?'LUNA PIENA':'LUNA',left?mx+R+42:mx-R-42,my,15,'#fbf1d6',left?'left':'right',3);
}
// orologio del campanile: da 23:00 a mezzanotte, poi conta i minuti dopo la mezzanotte
function mzClock(){
  const cx=W/2,cy=60,R=44,mid=G.midnight;
  let mins;
  if(G.training)mins=mid?(G.frame/6)%60:60*Math.min(1,(G.fightT||0)/900);
  else mins=mid?Math.min(59,(99-G.timer)*60/99):60*Math.max(0,Math.min(1,(99-G.timer)/39));
  ctx.save();
  if(mid){const g=ctx.createRadialGradient(cx,cy,R,cx,cy,R+26);g.addColorStop(0,'rgba(143,232,255,.5)');g.addColorStop(1,'rgba(143,232,255,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,R+26,0,7);ctx.fill()}
  // cornice dorata con foglie
  ctx.fillStyle='#2a1e10';ctx.beginPath();ctx.arc(cx,cy,R+8,0,7);ctx.fill();
  const gr=ctx.createLinearGradient(cx-R,cy-R,cx+R,cy+R);gr.addColorStop(0,'#f5d98a');gr.addColorStop(.5,'#b48a34');gr.addColorStop(1,'#f0cf74');
  ctx.lineWidth=6;ctx.strokeStyle=gr;ctx.beginPath();ctx.arc(cx,cy,R+4,0,7);ctx.stroke();
  for(const s of [-1,1]){ctx.save();ctx.translate(cx+s*(R+8),cy+10);ctx.scale(s,1);ctx.fillStyle=gr;
    for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(6+i*2,8-i*12,8,3.5,-.6-i*.3,0,7);ctx.fill()}ctx.restore()}
  // quadrante
  const fg=ctx.createRadialGradient(cx-10,cy-10,4,cx,cy,R);fg.addColorStop(0,'#fffaf0');fg.addColorStop(1,'#e6d8b4');ctx.fillStyle=fg;ctx.beginPath();ctx.arc(cx,cy,R,0,7);ctx.fill();
  ctx.fillStyle='#2a1e10';ctx.font='bold 11px Georgia,serif';ctx.textAlign='center';ctx.textBaseline='middle';
  const NUM=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
  for(let i=0;i<12;i++){const a=i/12*2*Math.PI-Math.PI/2;ctx.fillText(NUM[i],cx+Math.cos(a)*(R-11),cy+Math.sin(a)*(R-11))}
  // lancette
  const hh=mid?0:11,ha=((hh+mins/60)/12)*2*Math.PI-Math.PI/2,ma=(mins/60)*2*Math.PI-Math.PI/2;
  ctx.lineCap='round';ctx.strokeStyle='#1a120a';
  ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+Math.cos(ha)*R*.5,cy+Math.sin(ha)*R*.5);ctx.stroke();
  ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+Math.cos(ma)*R*.78,cy+Math.sin(ma)*R*.78);ctx.stroke();
  ctx.fillStyle='#b48a34';ctx.beginPath();ctx.arc(cx,cy,4,0,7);ctx.fill();
  // riquadro digitale con i secondi che restano
  const by=cy+R+10;mzRR(cx-40,by,80,28,5);ctx.fillStyle='#120c0a';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle=gr;ctx.stroke();
  ctx.restore();
  const t=G.training?'∞':'00:'+String(Math.max(0,Math.ceil(G.timer))).padStart(2,'0');
  txt(t,cx,by+15,24,!G.training&&G.timer<=10?'#ff5470':mid?'#8fe8ff':'#fbf1d6','center',3);
}
// sostituisce le barre spray di streethud.js
function drawBars(){
  for(const f of G.fighters){const left=f.side===0;mzBar(f,left);
    if(f.comboShow&&G.frame-f.comboShow.at<80){
      const c=f.comboShow,al=Math.min(1,(80-(G.frame-c.at))/20),pop=1+Math.max(0,6-(G.frame-c.at))*.06;
      const big=Math.min(80,Math.max(0,c.n-2)*9),sh=c.n>=5&&G.frame-c.at<10?(Math.random()-.5)*8:0;
      ctx.save();ctx.globalAlpha=al;const cx=left?60:W-60;ctx.translate(cx+sh,250+big*.45);ctx.rotate(left?-.06:.06);ctx.scale(pop,pop);
      txt(c.n+'',0,0,80+big,c.n>=8&&G.frame%8<4?'#fff':f.c.color,left?'left':'right',8+big/10,'#07050a',MZF);
      txt(c.n>=3?'COLPI!':'COLPO',left?4:-4,52+big*.4,28+big*.3,c.n>=3?'#fbf1d6':'#fff',left?'left':'right',5,'#07050a',MZF2);
      txt(c.dmg+' DANNI',left?4:-4,82+big*.6,20+big*.1,'#fff',left?'left':'right',4);
      ctx.restore()}}
  const C=G.callout;if(C&&G.frame-C.t<70){const age=G.frame-C.t,left=C.side===0,pop=age<6?1.5-age*.08:1;
    ctx.save();ctx.globalAlpha=Math.min(1,(70-age)/15);ctx.translate(left?150:W-150,480);ctx.rotate(left?-.08:.08);ctx.scale(pop,pop);
    txt(C.txt,0,0,56,'#8fe8ff','center',8,'#07050a',MZF);ctx.restore()}
  mzClock();mzMusicTick();
}

// ---------- scritte dello scontro: gotico da xilografia con alone al neon ----------
try{document.fonts&&document.fonts.load&&(document.fonts.load("60px 'Pirata One'"),document.fonts.load("30px 'IM Fell English SC'"))}catch(e){}
function drawBanner(){
  if(G.bannerT<=0)return;
  const age=G.bannerAge||0,pop=age<6?1.9-age*.15:1,big=G.banner.length>11?92:136,col=G.bannerColor||'#fbf1d6';
  ctx.save();ctx.font=`${big}px ${MZF}`;const tw=ctx.measureText(G.banner).width,fit=Math.min(1,W*.86/Math.max(1,tw));
  ctx.translate(W/2,H*.40);ctx.scale(pop*fit,pop*fit);
  // pennellata d'inchiostro dietro la scritta
  const bw=tw*.62+60;ctx.save();ctx.rotate(-.03);ctx.globalAlpha=Math.min(1,age/6)*.85;ctx.fillStyle='#0b0810';
  ctx.beginPath();ctx.moveTo(-bw,-big*.36);for(let i=0;i<=12;i++){const x=-bw+i*bw/6;ctx.lineTo(x,-big*.38+Math.sin(i*2.1)*6)}
  ctx.lineTo(bw+24,big*.05);for(let i=12;i>=0;i--){const x=-bw+i*bw/6;ctx.lineTo(x,big*.3+Math.cos(i*1.7)*7)}ctx.closePath();ctx.fill();
  ctx.fillStyle=G.midnight?'rgba(143,232,255,.85)':'rgba(255,63,180,.85)';ctx.fillRect(-bw*.8,big*.3,bw*1.6,6);ctx.restore();
  // scritta: contorno nero spesso, alone al neon, riempimento crema
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
  ctx.lineWidth=14;ctx.strokeStyle='#07050a';ctx.strokeText(G.banner,0,0);
  ctx.shadowColor=col;ctx.shadowBlur=28;ctx.fillStyle=col;ctx.fillText(G.banner,0,0);
  ctx.shadowBlur=0;ctx.lineWidth=2;ctx.strokeStyle='rgba(255,255,255,.55)';ctx.strokeText(G.banner,0,-2);
  if(G.sub){ctx.font=`38px ${MZF2}`;ctx.lineWidth=7;ctx.strokeStyle='#07050a';ctx.strokeText(G.sub,0,big*.66);ctx.fillStyle='#f5d98a';ctx.fillText(G.sub,0,big*.66)}
  ctx.restore();
}
// ---------- colpi: schegge d'inchiostro e neon al posto delle stelle da fumetto ----------
function drawBoom(b){
  if(b.kind==='dust'||b.kind==='sand'){const im=IMG.fx.boom;if(!im)return;const fi=Math.min(5,Math.floor(b.t/b.life*6)),r=BOOM_R[6+fi],w=b.size,h=w*r[3]/r[2];
    ctx.save();ctx.translate(sx(b.x),b.y);if(b.flip)ctx.scale(-1,1);ctx.drawImage(im,r[0],r[1],r[2],r[3],-w/2,-h*.86,w,h);ctx.restore();return}
  const k=b.t/b.life,e=1-Math.pow(1-k,3),x=sx(b.x),y=b.y,R=b.size*.5,night=G.midnight,
    neon=b.kind==='zap'?(night?'#8fe8ff':'#c58bff'):b.kind==='fire'?(night?'#8fe8ff':'#ff3fb4'):(night?'#ff3fb4':'#ffb347');
  ctx.save();ctx.translate(x,y);if(b.flip)ctx.scale(-1,1);ctx.globalAlpha=1-k*k;
  if(b.kind==='kick'){
    // falce di luce: arco spesso con bordo nero
    const a0=-1.9,a1=.9,rr=R*(.55+e*.55);ctx.rotate(-.2);
    ctx.lineCap='round';ctx.strokeStyle='#07050a';ctx.lineWidth=R*.32*(1-k)+6;ctx.beginPath();ctx.arc(-R*.2,0,rr,a0,a1);ctx.stroke();
    ctx.shadowColor=neon;ctx.shadowBlur=22;ctx.strokeStyle=neon;ctx.lineWidth=R*.22*(1-k)+3;ctx.beginPath();ctx.arc(-R*.2,0,rr,a0,a1);ctx.stroke();
    ctx.shadowBlur=0;ctx.strokeStyle='#fffaf0';ctx.lineWidth=R*.07*(1-k)+1;ctx.beginPath();ctx.arc(-R*.2,0,rr,a0+.3,a1-.3);ctx.stroke();
  } else if(b.kind==='zap'){
    ctx.rotate(b.rot);ctx.lineJoin='round';
    for(let j=0;j<5;j++){const an=j/5*6.28;let px=0,py=0;ctx.beginPath();ctx.moveTo(0,0);
      for(let s=1;s<=4;s++){px=Math.cos(an)*R*(.3+e*.8)*s/4+Math.sin(s*7+j)*R*.12;py=Math.sin(an)*R*(.3+e*.8)*s/4+Math.cos(s*5+j)*R*.12;ctx.lineTo(px,py)}
      ctx.strokeStyle='#07050a';ctx.lineWidth=7;ctx.stroke();ctx.shadowColor=neon;ctx.shadowBlur=18;ctx.strokeStyle=neon;ctx.lineWidth=3.5;ctx.stroke();ctx.shadowBlur=0}
    ctx.fillStyle='#fffaf0';ctx.beginPath();ctx.arc(0,0,R*.18*(1-k),0,7);ctx.fill();
  } else {
    // pow / fire: stella a punte irregolari intagliata, schegge che volano via
    ctx.rotate(b.rot||0);const n=b.kind==='fire'?14:9,rr=R*(.35+e*.75);
    const star=(s)=>{ctx.beginPath();for(let i=0;i<n*2;i++){const an=i/(n*2)*6.28,l=(i%2?.42:1)*(1+((i*37)%7)/14)*rr*s;i?ctx.lineTo(Math.cos(an)*l,Math.sin(an)*l):ctx.moveTo(Math.cos(an)*l,Math.sin(an)*l)}ctx.closePath()};
    star(1.08);ctx.fillStyle='#07050a';ctx.fill();
    star(1);ctx.shadowColor=neon;ctx.shadowBlur=26;ctx.fillStyle=neon;ctx.fill();ctx.shadowBlur=0;
    star(.62);ctx.fillStyle='#fffaf0';ctx.fill();
    // venature da xilografia dentro la stella
    ctx.strokeStyle='rgba(7,5,10,.5)';ctx.lineWidth=2;for(let i=0;i<n;i++){const an=i/n*6.28+.2;ctx.beginPath();ctx.moveTo(Math.cos(an)*rr*.15,Math.sin(an)*rr*.15);ctx.lineTo(Math.cos(an)*rr*.5,Math.sin(an)*rr*.5);ctx.stroke()}
    for(let i=0;i<7;i++){const an=i/7*6.28+(b.rot||0),d=R*(.5+e*1.1);ctx.save();ctx.translate(Math.cos(an)*d,Math.sin(an)*d);ctx.rotate(an);ctx.fillStyle=i%2?neon:'#07050a';ctx.fillRect(-9,-2.5,18*(1-k)+4,5);ctx.restore()}
  }
  ctx.restore();
}

// ---------- effetti dei personaggi (tavole FX): leggenda, super, proiettile ----------
const MZFXI={},MZX=[];
function mzFx(id){if(!MZFXI[id]){const im=new Image();im.src='assets/fx/'+id+'.webp?v=1';MZFXI[id]=im}const im=MZFXI[id];return im.complete&&im.naturalWidth?im:null}
function mzFxCell(im,i,x,y,size,flip,alpha){const sx0=(i%4)*256,sy0=(i>>2)*256;ctx.save();ctx.globalAlpha=alpha;ctx.translate(x,y);if(flip)ctx.scale(-1,1);ctx.drawImage(im,sx0,sy0,256,256,-size/2,-size/2,size,size);ctx.restore()}
function mzFxSpawn(id,x,y,f0,size,life,flip){if(fxLite()&&MZX.length>3)return;MZX.push({id,x,y,f0,size,life,flip,born:G.frame})}
const _mzVfxEvent=vfxEvent;
vfxEvent=function(e){_mzVfxEvent(e);
  if(e.type!=='hit'||e.x===undefined||!G.fighters)return;const a=G.fighters[e.who];if(!a)return;const id=a.c.id;mzFx(id);
  if(e.super&&(e.n===1||e.last))mzFxSpawn(id,e.x,e.y,6,e.last?520:420,30,e.face<0);
  else if(e.special&&e.key!=='proj')mzFxSpawn(id,e.x,e.y,0,320,24,e.face<0);
  else if(e.key==='proj')mzFxSpawn(id,e.x,e.y,0,280,22,e.face<0);
};
const _mzDrawVfxFront=drawVfxFront;
drawVfxFront=function(){_mzDrawVfxFront();
  if(G.fighters)for(const f of G.fighters){mzFx(f.c.id);
    if(f.state==='powerup'&&!f._mzPU){f._mzPU=true;mzFxSpawn(f.c.id,f.x,f.y-f.c.h*.5,6,560,36,f.face<0)}
    if(f.state!=='powerup')f._mzPU=false}
  for(let i=MZX.length-1;i>=0;i--){const o=MZX[i],age=G.frame-o.born;if(age>=o.life||age<0){MZX.splice(i,1);continue}
    const im=mzFx(o.id);if(!im)continue;const k=age/o.life,fr=o.f0+Math.min(5,Math.floor(k*6));
    mzFxCell(im,fr,sx(o.x),o.y,o.size*(.9+k*.2),o.flip,k>.8?(1-k)*5:1)}
};
const _mzDrawProjectile=drawProjectile;
drawProjectile=function(p){
  const id=p.owner&&p.owner.c&&p.owner.c.id,im=id&&p.fx!=='none'?mzFx(id):null;
  if(!im)return _mzDrawProjectile(p);
  const fr=12+Math.floor((p.t||G.frame)/5)%4,sz=p.size*(p.super?3.4:2.6);
  ctx.save();ctx.shadowColor=G.midnight?'#8fe8ff':'#ff3fb4';ctx.shadowBlur=18;mzFxCell(im,fr,sx(p.x),p.y,sz,(Math.sign(p.vx)||1)<0,1);ctx.restore();
};
// ---------- musica MEZZANOTTE ----------
function mzMusicTick(){
  const m=typeof AUDIO!=='undefined'&&AUDIO.music;if(!m)return;
  if(G.midnight){
    if(!G._mzSting&&APP.music){G._mzSting=true;try{const s=new Audio('assets/music/mz_mezzanotte.mp3');s.volume=.7;s.play().catch(()=>{})}catch(e){}}
    const r=G.midT>=40?.9:1;if(m.playbackRate!==r){m.preservesPitch=false;m.mozPreservesPitch=false;m.webkitPreservesPitch=false;m.playbackRate=r}
  } else {G._mzSting=false;if(m.playbackRate!==1)m.playbackRate=1}
}
(()=>{const obs=(id,fn)=>{const el=document.getElementById(id);if(el)new MutationObserver(()=>{if(el.classList.contains('active')&&typeof APP!=='undefined'&&APP.music&&APP.started)fn()}).observe(el,{attributes:true,attributeFilter:['class']})};
  obs('select',()=>playMusic('mz_scelta'));obs('title',()=>menuMusic())})();
