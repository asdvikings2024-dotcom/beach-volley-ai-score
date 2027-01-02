// MEZZANOTTE — grafica dello scontro: candele al posto delle barre, carte dei tarocchi come ritratti,
// orologio da campanile verso la mezzanotte, luna che si riempie come barra della super.
'use strict';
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
  txt(f.c.name,left?x0:x0+bw,y+bh+26,24,'#fbf1d6',left?'left':'right',5);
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
  txt(t,cx,by+15,22,!G.training&&G.timer<=10?'#ff5470':mid?'#8fe8ff':'#fbf1d6','center',3);
}
// sostituisce le barre spray di streethud.js
function drawBars(){
  for(const f of G.fighters){const left=f.side===0;mzBar(f,left);
    if(f.comboShow&&G.frame-f.comboShow.at<80){
      const c=f.comboShow,al=Math.min(1,(80-(G.frame-c.at))/20),pop=1+Math.max(0,6-(G.frame-c.at))*.06;
      const big=Math.min(80,Math.max(0,c.n-2)*9),sh=c.n>=5&&G.frame-c.at<10?(Math.random()-.5)*8:0;
      ctx.save();ctx.globalAlpha=al;const cx=left?60:W-60;ctx.translate(cx+sh,250+big*.45);ctx.rotate(left?-.06:.06);ctx.scale(pop,pop);
      txt(c.n+'',0,0,80+big,c.n>=8&&G.frame%8<4?'#fff':f.c.color,left?'left':'right',8+big/10,'#000',FDRIP);
      txt(c.n>=3?'COLPI!':'COLPO',left?4:-4,52+big*.4,28+big*.3,c.n>=3?'#fbf1d6':'#fff',left?'left':'right',5,'#000',FTAG);
      txt(c.dmg+' DANNI',left?4:-4,82+big*.6,20+big*.1,'#fff',left?'left':'right',4);
      ctx.restore()}}
  const C=G.callout;if(C&&G.frame-C.t<70){const age=G.frame-C.t,left=C.side===0,pop=age<6?1.5-age*.08:1;
    ctx.save();ctx.globalAlpha=Math.min(1,(70-age)/15);ctx.translate(left?150:W-150,480);ctx.rotate(left?-.08:.08);ctx.scale(pop,pop);
    txt(C.txt,0,0,52,'#8fe8ff','center',8,'#2a0a3a',FDRIP);ctx.restore()}
  mzClock();
}
