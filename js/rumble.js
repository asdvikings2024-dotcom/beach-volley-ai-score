// ============================================================
//  KING OF THE COURT — ROYAL RUMBLE sul ring
//  8 lottatori, al massimo 4 sul ring. Si esce volando sopra
//  la terza corda. Vince l'ultimo rimasto in piedi.
// ============================================================
const RUMBLE_MAX_IN=4, RUMBLE_GAP=60*11;

function startRumble(p1){
  const humans=Array.isArray(p1)?p1:[p1];
  const others=CHARS.map((c,i)=>i).filter(i=>!humans.includes(i)).sort(()=>Math.random()-.5).slice(0,8-humans.length);
  return needAnim([humans,others],()=>startRumbleNow(p1,others));
}
function startRumbleNow(p1,pre){
  const humans=Array.isArray(p1)?p1:[p1];p1=humans[0];
  APP.mode='rumble';G.tag=null;document.body.classList.remove('tag');document.body.classList.add('rumble');
  const others=pre||CHARS.map((c,i)=>i).filter(i=>!humans.includes(i)).sort(()=>Math.random()-.5).slice(0,8-humans.length);
  const order=[...humans,...others];
  G.override={};G.bossLevel=0;G.training=false;G.trainInfo=null;G.tut=null;G.trial=null;
  document.body.classList.remove('training','two');
  if(humans.length>1&&padCount()<humans.length)document.body.classList.add('two');
  G.difficulty=APP.diff;
  G.ring={lo:(STAGE_W-W)/2+96,hi:(STAGE_W+W)/2-96,wob:[0,0],wobT:0};
  G.arena='ring';G.cam.x=(STAGE_W-W)/2;
  G.rumble={humans:humans.length,humanCis:humans,roster:order.map((ci,n)=>({ci,num:n+1,status:'wait',elims:0,place:0,by:null,human:n<humans.length,pl:n<humans.length?n:null})),
    next:RUMBLE_GAP,outCount:0,humanBias:{easy:.1,normal:.3,hard:.5,expert:.65,master:.8}[APP.diff]||.35,done:false,intro:true};
  G.fighters=[];G.proj=[];G.sparks=[];G.texts=[];G.events=[];G.hitstop=0;G.freeze=0;G.slowmo=0;G.koFx=null;G.koWinner=undefined;
  G.round=1;G.timer=99;
  for(let i=0;i<Math.max(2,humans.length);i++)rumbleEnter(i,true);
  show(null);G.phase='intro';G.phaseT=0;
  setBanner('ROYAL RUMBLE','8 LOTTATORI · RESTA L’ULTIMO IN PIEDI',110,'#ffcf2e');
  medalPlayed();say('Royal rumble!');sfx('crowd',.9,.9);playMusic('royal-rumble');
}
function rumbleEnter(idx,start){
  const R=G.rumble,e=R.roster[idx];if(!e||e.status!=='wait')return;
  const side=idx===0?0:idx;
  const f=makeFighter(0,e.ci,e.human?'human':'cpu');
  f.side=side;f.pl=e.pl;if(e.human&&R.roster.slice(0,idx).some(o=>o.human&&o.ci===e.ci))f.pal='alt';f.hp=f.red=Math.round(f.c.hp*.75);f.c={...f.c,hp:Math.round(f.c.hp*.75)};f.elims=0;
  const left=start?idx===0:Math.random()<.5;f.z=start?ZDEPTH*(.35+Math.random()*.3):30+Math.random()*(ZDEPTH-60);
  if(start){const L=idx%2===0;f.x=L?G.ring.lo+180+(idx>>1)*200:G.ring.hi-180-(idx>>1)*200;f.face=L?1:-1;}
  else{ // ingresso spettacolare: salta oltre le corde
    f.x=left?G.ring.lo-120:G.ring.hi+120;f.y=FLOOR-230;f.vy=-11;f.vx=left?7.5:-7.5;f.face=left?1:-1;
    f.state='air';f.entering=true;f.invuln=70;f.superJump=false;f.airAtk=9;
  }
  e.status='in';G.fighters.push(f);
  if(!start){setBanner('#'+e.num+' '+f.c.name,'ENTRA NEL RING!',75,f.c.color);sfx('crowd',1.05,.7);sfx('super',1.2,.5);
    if(typeof ambientFlashes==='function')ambientFlashes(10)}
  setTimeout(()=>warmPalette(f),30);
}
function rumbleStep(){
  const R=G.rumble;if(!R||R.done)return;
  // chi sta entrando smette di essere "in volo" quando tocca il tappeto
  for(const f of G.fighters)if(f.entering&&!airborne(f)&&f.x>G.ring.lo-5&&f.x<G.ring.hi+5){f.entering=false;f.airAtk=0;addDust(f.x,FLOOR,1.2)}
  for(const f of G.fighters)if(f.entering&&f.state==='land')f.entering=false;
  if(G.ring.wob[0]>0)G.ring.wob[0]*=.9;if(G.ring.wob[1]>0)G.ring.wob[1]*=.9;G.ring.wobT++;
  if(G.phase!=='fight')return;
  // prossimo ingresso
  const inRing=G.fighters.filter(f=>!f.out).length, waiting=R.roster.findIndex(e=>e.status==='wait');
  if(waiting>=0){
    if(inRing<2)R.next=Math.min(R.next,90);
    if(inRing<RUMBLE_MAX_IN&&--R.next<=0){rumbleEnter(waiting,false);R.next=RUMBLE_GAP}
    else if(inRing>=RUMBLE_MAX_IN)R.next=Math.max(R.next,120);
  }
  // fine: il giocatore è fuori, oppure è rimasto uno solo
  const me=R.roster[0],hum=R.roster.filter(e=>e.human);
  const alive=R.roster.filter(e=>e.status!=='out');
  const humansOut=hum.every(e=>e.status==='out'),lastHuman=R.humans>1&&alive.length===1&&waiting<0;
  if((R.humans===1?me.status==='out':humansOut)||(alive.length===1&&waiting<0)){
    R.done=true;const champ=alive.length===1&&alive[0].human?alive[0]:(R.humans===1&&me.status!=='out'?me:null);const won=!!champ;R.champ=champ;
    if(won){champ.place=1;setBanner(R.humans>1?'G'+(champ.pl+1)+' VINCE!':'VINCITORE!',CHARS[champ.ci].name,150,'#ffcf2e');say('Winner!');sfx('crowd',1,1);if(typeof ambientFlashes==='function')ambientFlashes(30)}
    else{setBanner('ELIMINATO',`${me.place}° POSTO`,150,'#ff4d6d');say('Eliminated!')}
    const w=G.fighters.find(f=>f.control==='human'&&!f.out);if(w&&won){w.state='win';w.t=0}
    setTimeout(()=>rumbleResult(won),2600);
  }
}
function rumbleOnElim(e){
  const R=G.rumble;if(!R)return;
  const idx=e.who,ent=R.roster[idx];if(!ent||ent.status==='out')return;
  ent.status='out';R.outCount++;ent.place=R.roster.length-R.outCount+1;
  const by=e.by>=0?R.roster[e.by]:null;if(by)by.elims++;if(by&&by.human&&by.elims>=3)medalGive('elim3');ent.by=by?CHARS[by.ci].name:null;
  const name=CHARS[ent.ci].name;
  addText(e.how==='corde'?'SOPRA LA TERZA CORDA!':'ELIMINATO!',G.ring.lo+(G.ring.hi-G.ring.lo)/2,250,'#ff4d6d');
  setBanner(name+' ELIMINATO','#'+ent.num+(by?' · da '+CHARS[by.ci].name:''),60,'#ff4d6d');
  sfx('crowd',1,1);if(typeof ambientFlashes==='function')ambientFlashes(16);
  if(e.by===0)G.rumble.myElims=(G.rumble.myElims||0)+1;
}
function rumbleResult(won){
  const R=G.rumble;G.phase='over';
  const multi=R.humans>1,me=multi&&R.champ?R.champ:R.roster[0],cid=CHARS[me.ci].id;
  SAVE.rumble=SAVE.rumble||{};const rec=SAVE.rumble[cid]||{wins:0,best:9,elims:0};
  if(!multi){if(typeof weekAdd==='function')weekAdd(won);if(won)rec.wins++;rec.best=Math.min(rec.best,me.place||8);rec.elims=Math.max(rec.elims,me.elims);SAVE.rumble[cid]=rec;saveGame()}
  $('#res-title').textContent=multi?(won?`G${me.pl+1} VINCE IL RUMBLE!`:'HA VINTO LA CPU'):won?'HAI VINTO IL RUMBLE!':`${me.place}° POSTO`;
  $('#res-quote').textContent=won?'«'+CHARS[me.ci].winq+'»':(me.by?`Eliminato da ${me.by}.`:'');
  $('#res-img').src=`assets/chars/${cid}/portrait.webp`;
  if(won)me.place=1;
  const rows=[...R.roster].sort((a,b)=>(a.place||0)-(b.place||0)).map(e=>
    `<div class="tl on${e===me?' rec':''}"><span>${e.place?e.place+'°':'IN GARA'} ${e.human&&multi?'G'+(e.pl+1)+' · ':''}${CHARS[e.ci].name}</span><b>${e.elims} ${e.elims===1?'eliminazione':'eliminazioni'}</b></div>`).join('');
  $('#res-tally').innerHTML=rows;
  $('#res-sub').textContent=multi?'Rumble tra amici: i record personali contano solo da soli.':`Record con ${CHARS[me.ci].name}: ${rec.wins} vittorie · miglior posto ${rec.best}° · max ${rec.elims} eliminazioni`;
  $('#res-btns').innerHTML='<button data-act="rumble-again" class="primary">ANCORA UN RUMBLE</button><button data-act="rumble-select">CAMBIA LOTTATORE</button><button data-act="menu">MENU</button>';
  $('#res-btns').querySelectorAll('button').forEach(b=>b.onclick=()=>{const a=b.dataset.act;
    if(a==='rumble-again')startRumble(R.humanCis);else if(a==='rumble-select')openSelect('rumble');else resultAction(a)});
  if(multi&&won)medalGive('rumble');medalScan();
  show('result');
}

// ------------------------------------------------------------
//  Disegno: il ring, le corde, i nomi sopra i lottatori, l'HUD
// ------------------------------------------------------------
// --- prospettiva 2.5D: z=0 davanti, z=ZDEPTH in fondo ---
const zS=z=>1-z*(.32/ZDEPTH), zFL=z=>FLOOR+22-z*(225/ZDEPTH);
function zT(z){const s=zS(z);ctx.transform(s,0,0,s,640*(1-s),zFL(z)-s*FLOOR)}
function zP(xw,y,z){const s=zS(z),p=xw-G.cam.x;return {X:640+(p-640)*s,Y:zFL(z)+(y-FLOOR)*s,s}}
const ROPE_H=[52,104,156],ROPE_C=['#e8213a','#f2f2f2','#1d7cff'];
function ringCorners(){const R=G.ring,lo=R.lo-34,hi=R.hi+34;
  return {bl:zP(lo,FLOOR,ZDEPTH+30),br:zP(hi,FLOOR,ZDEPTH+30),fl:zP(lo,FLOOR,-30),fr:zP(hi,FLOOR,-30)}}
function ropeLine(a,b,lvl,wob,width,alpha){
  const ya=a.Y-ROPE_H[lvl]*a.s,yb=b.Y-ROPE_H[lvl]*b.s,mx=(a.X+b.X)/2,my=(ya+yb)/2;
  ctx.strokeStyle=ROPE_C[lvl];ctx.lineWidth=width;ctx.globalAlpha=alpha;
  ctx.beginPath();ctx.moveTo(a.X,ya);ctx.quadraticCurveTo(mx+wob,my+Math.abs(wob)*.3,b.X,yb);ctx.stroke();ctx.globalAlpha=1;
}
function post(c){const h=190*c.s,w=16*c.s;
  const g=ctx.createLinearGradient(c.X-w,0,c.X+w,0);g.addColorStop(0,'#7b8394');g.addColorStop(.5,'#e3e7ee');g.addColorStop(1,'#6b7384');
  ctx.fillStyle=g;ctx.fillRect(c.X-w/2,c.Y-h,w,h+6*c.s);
  for(let i=0;i<3;i++){ctx.fillStyle=ROPE_C[i];ctx.fillRect(c.X-w*.9,c.Y-ROPE_H[i]*c.s-10*c.s,w*1.8,20*c.s)}
}
function drawRingBack(){
  const C=ringCorners(),R=G.ring,wob=t=>Math.sin(R.wobT*.8+t);
  // arena al buio con il pubblico sulle gradinate
  const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#05060c');g.addColorStop(.55,'#0d1020');g.addColorStop(1,'#05060c');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  const hype=G.slowmo>0?3:1,bgi=IMG.arena.ring;
  // palazzetto disegnato: il pubblico salta un po' quando il match si scalda
  if(bgi){const j=(CROWD.hype>0||G.slowmo>0)?Math.abs(Math.sin(G.frame*.45))*3:0;ctx.drawImage(bgi,0,-130-j,W,W*bgi.height/bgi.width)}
  else for(let row=0;row<6;row++){const y=120+row*48,sc=.55+row*.09;ctx.fillStyle=`rgb(${16+row*5},${18+row*5},${30+row*6})`;
    for(let i=0;i<34;i++){const x=(i*41.7+row*19)%(W+40)-20,bob=Math.sin(G.frame/(7+(i+row)%6)+i*1.7)*3*sc*hype;
      ctx.beginPath();ctx.arc(x,y-18*sc+bob,10*sc,0,7);ctx.fill();ctx.fillRect(x-13*sc,y-8*sc+bob,26*sc,40*sc)}}
  // flash delle macchine fotografiche
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(let i=0;i<4;i++){if(((G.frame*7+i*131)%97)<2){const x=(i*313+G.frame*3)%W,y=110+((i*97+G.frame)%220);
    const r=ctx.createRadialGradient(x,y,0,x,y,20);r.addColorStop(0,'rgba(255,255,255,.9)');r.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=r;ctx.fillRect(x-20,y-20,40,40)}}
  // fari sul ring
  for(let i=0;i<3;i++){const x=W*(.3+.2*i)+Math.sin(G.frame/110+i*2)*60;
    const lg=ctx.createLinearGradient(x,0,x,C.fl.Y);lg.addColorStop(0,'rgba(255,245,215,.17)');lg.addColorStop(1,'rgba(255,245,215,0)');
    ctx.fillStyle=lg;ctx.beginPath();ctx.moveTo(x-18,0);ctx.lineTo(x+18,0);ctx.lineTo(x+200,C.fl.Y);ctx.lineTo(x-200,C.fl.Y);ctx.fill()}
  ctx.restore();
  // fianchi del ring (grembiule) e tappeto in prospettiva
  ctx.fillStyle='#0e1426';ctx.beginPath();ctx.moveTo(C.fl.X,C.fl.Y);ctx.lineTo(C.fr.X,C.fr.Y);ctx.lineTo(C.fr.X,C.fr.Y+70);ctx.lineTo(C.fl.X,C.fl.Y+70);ctx.fill();
  ctx.fillStyle='#152a66';ctx.beginPath();ctx.moveTo(C.bl.X,C.bl.Y);ctx.lineTo(C.br.X,C.br.Y);ctx.lineTo(C.fr.X,C.fr.Y);ctx.lineTo(C.fl.X,C.fl.Y);ctx.closePath();ctx.fill();
  const mg=ctx.createLinearGradient(0,C.bl.Y,0,C.fl.Y);mg.addColorStop(0,'rgba(0,0,0,.35)');mg.addColorStop(.5,'rgba(70,120,255,.18)');mg.addColorStop(1,'rgba(0,0,0,.1)');ctx.fillStyle=mg;ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,.25)';ctx.lineWidth=2;ctx.stroke();
  // logo al centro del tappeto, in prospettiva
  ctx.save();zT(ZDEPTH/2);ctx.globalAlpha=.22;ctx.translate(640,FLOOR);ctx.scale(1,.32);txt('KING OF THE COURT',0,0,92,'#ffcf2e','center',0);ctx.restore();
  // pali e corde in fondo e sui lati
  post(C.bl);post(C.br);
  for(let i=0;i<3;i++)ropeLine(C.bl,C.br,i,0,4*C.bl.s,.95);
  for(let i=0;i<3;i++){ropeLine(C.bl,C.fl,i,R.wob[0]*wob(i)*1.8,4,.9);ropeLine(C.br,C.fr,i,-R.wob[1]*wob(i+1)*1.8,4,.9)}
}
function drawRingFront(){
  const C=ringCorners();
  for(let i=0;i<3;i++)ropeLine(C.fl,C.fr,i,0,6,.55);
  post(C.fl);post(C.fr);
  ctx.fillStyle='#c8102e';ctx.fillRect(C.fl.X,C.fl.Y+4,C.fr.X-C.fl.X,7);
  txt('ROYAL RUMBLE',640,C.fl.Y+44,34,'#ffcf2e','center',5);
}
function drawRumbleTags(){
  for(const f of G.fighters){
    if(f.out)continue;
    const P=zP(f.x,f.y-f.c.h-22,f.z||0),x=P.X,y=P.Y,me=f.control==='human',wd=86*P.s,r=Math.max(0,f.hp/f.c.hp),multi=G.rumble.humans>1,pc=['#7dff9b','#7fd8ff','#ffb347','#ff7ad9'][f.pl||0];
    ctx.save();ctx.globalAlpha=f.entering?.6:1;
    ctx.fillStyle='rgba(5,8,16,.75)';ctx.fillRect(x-wd/2-2,y-2,wd+4,9);
    ctx.fillStyle=r<.35?'#ff4d6d':'#ffcf2e';ctx.fillRect(x-wd/2,y,wd*r,5);
    txt((me?(multi?'▼ G'+(f.pl+1)+(f.meter>=1000?' ★'+Math.floor(f.meter/1000):'')+' · ':'▼ TU · '):'')+f.c.name,x,y-11,me?17:13,me?(multi?pc:'#7dff9b'):f.c.color,'center',4);
    if(r<.35&&(!me||multi)&&G.frame%40<20)txt('ELIMINABILE',x,y-28,12,'#ff4d6d','center',3);
    ctx.restore();
  }
}
function drawRumbleHUD(){
  const R=G.rumble;if(!R)return;
  const n=R.roster.length,cw=118,x0=W/2-n*cw/2+6;
  R.roster.forEach((e,i)=>{
    const x=x0+i*cw,y=14,c=CHARS[e.ci],f=G.fighters.find(g=>g.side===(i===0?0:i)&&!g.out);
    ctx.save();
    ctx.fillStyle=e.status==='in'?'rgba(10,14,26,.92)':'rgba(10,14,26,.6)';ctx.fillRect(x,y,cw-10,58);
    ctx.strokeStyle=i===0?'#7dff9b':e.status==='in'?c.color:'#333a4d';ctx.lineWidth=2;ctx.strokeRect(x,y,cw-10,58);
    const pi=IMG.portrait[c.id];
    if(pi){ctx.globalAlpha=e.status==='wait'?.35:e.status==='out'?.25:1;ctx.drawImage(pi,x+3,y+3,40,40);ctx.globalAlpha=1}
    txt('#'+e.num,x+cw-16,y+12,14,'#8c96ab','right',3);
    txt(c.name.replace(/^IL /,''),x+48,y+30,13,e.status==='out'?'#555c70':'#fff','left',3);
    if(f){const r=Math.max(0,f.hp/f.c.hp);ctx.fillStyle='#331018';ctx.fillRect(x+4,y+47,cw-18,7);ctx.fillStyle=r<.4?'#ff4d6d':'#ffcf2e';ctx.fillRect(x+4,y+47,(cw-18)*r,7)}
    if(e.status==='out'){ctx.strokeStyle='#ff4d6d';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(x+4,y+4);ctx.lineTo(x+40,y+40);ctx.moveTo(x+40,y+4);ctx.lineTo(x+4,y+40);ctx.stroke();
      txt(e.place+'°',x+48,y+50,13,'#ff4d6d','left',3)}
    if(e.status==='wait')txt('IN ATTESA',x+48,y+50,11,'#8c96ab','left',2);
    ctx.restore();
  });
  const waiting=R.roster.some(e=>e.status==='wait');
  if(waiting&&G.phase==='fight'){const s=Math.ceil(R.next/60);txt(`PROSSIMO INGRESSO ${s}`,W/2,92,22,s<=3?'#ff4d6d':'#fff','center',4)}
  // la tua barra super
  const hs=G.fighters.filter(f=>f.control==='human');hs.slice(0,2).forEach((f,i)=>drawMeter(i===0?f:{...f,side:1}));
}

// comandi nel Rumble con più giocatori: G1 tastiera (e tasti a schermo), gli altri joypad;
// se i joypad non bastano, G2 usa la metà destra della tastiera
function rumbleRaw(pl){
  const N=G.rumble.humans,n=padCount();
  if(N<=1)return rawFor(0);
  let maps,pad;
  if(n>=N){maps=pl===0?[MAP1,MAP1_SOLO]:[];pad=pl}
  else if(n>=N-1){maps=pl===0?[MAP1,MAP1_SOLO]:[];pad=pl===0?-1:pl-1}
  else{maps=pl===0?[MAP1]:pl===1?[MAP2]:[];pad=pl>=2?pl-2:-1}
  const r={},ps=pad>=0?padState(pad):null;
  for(const k in TOUCH){r[k]=maps.some(m=>m[k]&&m[k].some(c=>KEYS[c]||TAPS[c]))||!!(ps&&ps[k]);if(pl===0)r[k]=r[k]||!!TOUCH[k]||!!TAPS['touch'+k]}
  return r;
}
function rumbleControlsText(N){
  const n=padCount(),who=[];
  for(let pl=0;pl<N;pl++){
    if(n>=N)who.push(`G${pl+1}: joypad ${pl+1}`+(pl===0?' o tastiera':''));
    else if(n>=N-1)who.push(pl===0?'G1: tastiera':`G${pl+1}: joypad ${pl}`);
    else who.push(pl===0?'G1: tastiera W A S D':pl===1?'G2: frecce + tastierino':`G${pl+1}: joypad ${pl-1}`);
  }
  const missing=Math.max(0,N-2-n);
  return who.join(' · ')+(missing?` — mancano ${missing} joypad!`:'');
}
