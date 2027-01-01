// ============================================================
//  KING OF THE COURT — BEACH VOLLEY 2 vs 2 (stile Power Spikes)
//  Vista laterale, rete al centro. Un tasto per colpire: il gioco
//  sceglie da solo bagher, palleggio o schiacciata.
//  Pose vere di pallavolo (tavola 10), palla con effetto e rimbalzo,
//  muro a rete, effetti del picchiaduro, presentazione 2 vs 2.
// ============================================================
const VB={on:false};
const VB_NET=640,VB_L=56,VB_R=1224,VB_G=.3,VB_BR=15,VB_WIN=15,VB_S=.78; // VB_S: giocatori e rete più piccoli, più campo intorno
function vbNetTop(){return FLOOR-345*VB_S} // rete maschile 2,43 m: in proporzione a giocatori di circa 1,85 m
const vbW=x=>x+G.cam.x;
// statistiche da pallavolo (1-5): potenza della schiacciata, salto, difesa, muro
const VB_ST={fonzie:[4,3,4,3],pask:[3,3,3,4],presidente:[5,2,2,5],mamba:[3,5,4,2],ironhand:[4,3,4,3],showbird:[3,5,3,3],titanico:[5,2,2,5],
  cris:[3,4,5,2],re:[4,3,3,4],mirko:[4,4,3,3],principe:[3,4,4,3],bagheer:[4,4,3,3],coach:[4,3,3,4],blueace:[5,5,5,5],stallion:[4,4,4,4],marco:[4,3,4,4],matteo:[4,4,3,4],dante:[4,3,4,4]};
// schiacciata firmata di ogni personaggio: nome, colori e stile dell'effetto
const VB_SIG={fonzie:['ONDA DEL LEVIATANO','#3ad0ff','#e8fbff','water'],pask:['DROP DEL BASSO','#b15cff','#ffe14d','sound'],
  presidente:['DECRETO FINALE','#ff3a2a','#2a0a06','heavy'],mamba:['MORSO DEL COBRA','#3dff6e','#0a3d17','cobra'],
  ironhand:['PUGNO DI FERRO','#cfd8e3','#ffffff','iron'],showbird:['ROVESCIATA NEON','#ff3df0','#3dfcff','neon'],
  titanico:['TERREMOTO','#ff8a1e','#4a2a10','quake'],cris:['LAMPO','#fff04a','#7ae6ff','bolt'],re:['COLPO REALE','#ffcf2e','#fff6c0','gold'],
  mirko:['SOLE A PICCO','#ff7a1a','#ffe35a','sun'],principe:["TAGLIO D'AURORA",'#7dffcf','#c47dff','aurora'],
  bagheer:['ARTIGLIO DELLA PANTERA','#a8ff3a','#1a1a1a','claw'],coach:['FISCHIO FINALE','#ff5a5a','#ffffff','whistle'],blueace:['ACE DORATO','#ffd23a','#ffffff','sun'],stallion:['GALOPPO TRICOLORE','#ffd400','#2a8cff','bolt'],marco:['ARTIGLIO SMERALDO','#7dff3a','#d8ff9a','claw'],matteo:['ZAMPATA BIANCA','#dfeaff','#7fd8ff','claw'],dante:['LA MANO DE DIOS','#ffc93a','#7fd0ff','sun']};
// colpi speciali (tavole vbX): nome e tipo di scia
const VB_SPC={blueace:['SCHIACCIATA D\'ORO','beam'],fonzie:['SILURO DEL LEVIATANO','torp'],mirko:['MARTELLO DI ZEUS','zeus'],cris:['FRUSTATA LAMPO','zig'],coach:['COLPO DEL MAESTRO','beam'],
  principe:['DIAGONALE ELEGANTE','beam'],mamba:['MORSO DEL SERPENTE','zig'],bagheer:['ARTIGLIO DELLA PANTERA','claw'],ironhand:['MANO DI FERRO','beam'],
  showbird:['COLPO DEL PAVONE','beam'],titanico:['SCHIACCIATA DEL TITANO','quake'],pask:['BATTUTA SINCOPATA','zig'],presidente:['MAZZATA PRESIDENZIALE','quake'],re:['PALLONETTO REALE','beam'],stallion:['ZAMPATA DELLO STALLONE','zig'],marco:['TUFFO DELLA TIGRE','claw'],matteo:['BALZO DELLA TIGRE BIANCA','claw'],dante:['SCHIACCIATA DIVINA','beam']};
const VB_SPC_T=86;
// scia della palla schiacciata per personaggio (indice nella tavola assets/fx/vb/balltrails.webp)
const VB_BALLTRAIL={fonzie:8,titanico:7,mirko:2,showbird:11,re:6,ironhand:1,mamba:10,principe:9,presidente:1,coach:3,pask:5,bagheer:4,cris:4,blueace:6,stallion:2,marco:4,matteo:4,dante:6};
function vbSpcPos(t){const ph=Math.max(0,t-14)/21;const m=((ph%2)+2)%2;return m<1?m:2-m}
function vbSpcZone(x){const d=Math.abs(x-.5);return d<.075?'perf':d<.23?'ok':'miss'}
function vbSpecialStart(p){
  const id=p.c.id,S=VB_SPC[id]||['COLPO SPECIALE','beam'],hum=p===VB.active?0:p===VB.active1?1:-1;
  const lv={easy:0,normal:1,hard:2,expert:2,master:2}[typeof APP!=='undefined'?APP.diff:'normal']??1;
  let grade=null,cpuT=0;
  if(VB.net)grade='ok';
  else if(hum<0||p.control!=='human'){const r=Math.random();grade=r<.22+lv*.1?'perf':r<.8?'ok':'miss';for(let t=34;t<80;t++)if(vbSpcZone(vbSpcPos(t))===grade){cpuT=t;break}if(!cpuT)cpuT=40}
  VB.spc={p,id,name:S[0],kind:S[1],t:0,hum,grade:VB.net?null:null,cpuGrade:grade,cpuT,stopX:null,gT:0,prev:true};
  if(VB.net){VB.spc.grade='ok';VB.spc.stopX=.5;VB.spc.gT=40}
  VB.freeze=VB_SPC_T;VB.summon={p,t:0};p.spc=1;p.glow=90;G.shake=Math.max(G.shake,16);
  if(typeof crowdHype==='function')crowdHype(160);sfx('super',.7,1);sfx('explode',.4,.8);
  if(typeof summonFx==='function'){try{summonFx({c:p.c,x:vbW(p.x),y:p.y,sz:p.sz,face:p.face,side:p.team,z:0},3)}catch(e){}}
}
function vbSpecialStep(){
  const c=VB.spc;if(!c||c.done)return;c.t++;
  if(!c.grade){
    if(c.hum>=0){const r=vbRaw(c.hum),btn=!!(r.LP||r.HP||r.LK||r.SP||r.SU||r.JU);
      if(btn&&!c.prev&&c.t>12){c.stopX=vbSpcPos(c.t);c.grade=vbSpcZone(c.stopX);c.gT=c.t}c.prev=btn;
      if(!c.grade&&c.t>=VB_SPC_T-6){c.stopX=vbSpcPos(c.t);c.grade='miss';c.gT=c.t}}
    else if(c.t>=c.cpuT){c.stopX=vbSpcPos(c.t);c.grade=c.cpuGrade;c.gT=c.t}
    if(c.grade){sfx(c.grade==='perf'?'super':'punch_h2',c.grade==='perf'?1.3:1,1);if(c.grade==='perf'){G.flash=10;sfx('crowd',1.1,.7)}
      VB.freeze=Math.min(VB.freeze,22)}
  }
  if(VB.freeze<=1&&!c.done){c.done=1;const g=c.grade||'miss';VB.spcGrade=g;
    if(g==='miss'){VB.spiked=1;VB.spkQ='good'}else{VB.spiked=2;VB.spkQ='perf'}
    VB.spcFx={id:c.id,kind:c.kind,t:0,pts:[],c1:(VB_SIG[c.id]||[0,'#fff'])[1],c2:(VB_SIG[c.id]||[0,0,'#fff'])[2],team:c.p.team};
    G.shake=Math.max(G.shake,g==='perf'?30:18);sfx('explode',.6,1);sfx('heavy',.7,1);VB.rings.push({x:VB.ball.x,y:VB.ball.y,t:0,col:VB.spcFx.c1,big:1});
    vbPop(c.p.x,c.p.y-c.p.c.h*1.6,g==='perf'?'SPECIALE PERFETTO!':g==='ok'?c.name+'!':'SPECIALE FIACCO...',g==='miss'?'#aaa':VB.spcFx.c1,g==='perf'?40:30);
  }
}
for(const c of CHARS){const S=c.stats,b=VB_ST[c.id];if(S&&b){b[0]=Math.max(1,Math.round((S.p+1)/2));b[2]=Math.max(1,Math.round((S.v+S.r+2)/4))}}
const vbSt=(p,i)=>((VB_ST[p.c.id]||[3,3,3,3])[i]); // da coordinate dello schermo al mondo (effetti del picchiaduro)
// ---- creazione ------------------------------------------------
function vbPlayer(ci,team,slot,control){
  const base=CHARS[ci],c={...base,h:base.h*.82*VB_S};
  return {ci,c,team,slot,control,sz:c.h/330,pal:null,vis:{squash:0,hit:0,hitK:0},jitter:0,
    face:team===0?1:-1,x:0,y:FLOOR,vx:0,tvx:0,vy:0,state:'ready',t:0,hitBuf:0,anim:0,step:0,
    speed:(3.4+(base.walkF||5)*.44)*1.06,jump:-1.16*Math.sqrt(VB_S)*(13.4+(base.jumpX||4.4)*.35)*(.9+((VB_ST[base.id]||[3,3])[1])*.04),power:base.dmg||1,meter:0,cool:0,glow:0};
}
function startVolley(teamA,teamB){return needAnim([teamA,teamB],()=>startVolleyNow(teamA,teamB))}
function startVolleyNow(teamA,teamB){
  APP.mode='volley';G.rumble=null;G.ring=null;G.tag=null;G.training=false;G.fighters=[];G.proj=[];G.sparks=[];G.texts=[];
  G.arena=APP.arena||'beach';G.cam.x=(STAGE_W-W)/2;G.shake=0;G.flash=0;G.hitstop=0;G.freeze=0;G.slowmo=0;G.bannerT=0;
  if(typeof fatalReset==='function')fatalReset();if(typeof vfxReset==='function')vfxReset();
  const P=teamA.map((ci,i)=>vbPlayer(ci,0,i,'team')).concat(teamB.map((ci,i)=>vbPlayer(ci,1,i,'cpu')));
  IMG.vbface=IMG.vbface||{};for(const p of P){const id=p.c.id;if(typeof monM==='function')monM(id);if(IMG.vbface[id]===undefined){IMG.vbface[id]=null;loadImg(`assets/chars/${id}/vbface.webp?v=1`).then(v=>{if(v)IMG.vbface[id]=v})}}
  IMG.mvb=IMG.mvb||{};for(const p of P){const id=p.c.id;if(IMG.mvb[id]===undefined){IMG.mvb[id]=null;loadImg(`assets/spirits/${id}_vb.webp?v=1`).then(v=>{if(v)IMG.mvb[id]=v})}}
  const tour=APP.vbTour,kotc=!!APP.vbK;
  if(typeof mbReset==='function'){if(typeof MB!=='undefined'&&MB.fx)mbEnd();mbReset()}
  Object.assign(VB,{on:true,P,ball:null,boost:APP.diff==='master'?2:APP.diff==='expert'?1:0,score:[0,0],serveTeam:0,serveSlot:[0,0],touches:0,lastTeam:-1,lastHit:null,phase:'intro',pt:0,
    wind:Math.random()<.4?(Math.random()<.5?-1:1)*(.012+Math.random()*.02):0,todK:0,night:0,cine:0,lastRec:null,rec:[],replays:0,rpBack:null,video:null,recording:false,manual:null,coop:APP.vbPlayers==='coop'&&teamA.length===2&&!window.DIAG,vs:APP.vbPlayers==='vs'&&!APP.vbTour&&!APP.vbK&&!window.DIAG,active1:null,netDmg:0,dirt:0,debris:[],stats:{spk:0,blk:0,blkAll:0,save:0,sup:0,ace:0,pts:0,conc:0},ended:0,result:null,streak:[-1,0],onFire:-1,cam:null,bt:0,btRid:-1,kotc,solo:teamA.length===1,win:(teamA.length===1||tour)?11:15,boost:tour?tour.round:0,call:null,rings:[],trail:[],superBall:false,winner:null,rally:0,hs:0,tm:[0,0],armed:[false,false],hitT:0,active:null,actKey:'',freeze:0,slow:0,cut:null,pcut:null,marks:[],pops:[],summon:null,blocked:0,endFx:0});
  for(const p of P)p.x=vbHome(p);VB.active=P[0];
  {const cp=typeof NET!=='undefined'&&NET.live?null:vbCostPal();if(cp)for(const p of P)if(p.team===0){p.pal=cp;try{warmPalette(p)}catch(e){}}}
  document.body.classList.add('volley');vbButtons(true);vbTapInit();
  show(null);G.phase='fight';G.paused=false;
  {const T=['vs-sabbia-elettrica','vs-palla-infuocata','vs-rete-di-fuoco'];playMusic(T[Math.floor((typeof NATIVE_RANDOM==='function'?NATIVE_RANDOM:Math.random)()*T.length)])}
  sfx('gong',1,.55);setTimeout(()=>sfx('whoosh',.8,.7),250);setTimeout(()=>{sfx('explode',.6,.5);sfx('crowd',1,.6)},700);
}
function vbHome(p){const side=p.team===0?-1:1;return VB_NET+side*(VB.solo?300:p.slot===0?440:250)}
function vbButtons(on){const L={LP:['BAGHER','PL'],HP:['ALZATA','PF'],LK:['SCHIACCIA','CL'],HK:['MURO','CF'],SU:['SUPER','SUPER']};
  for(const k in L){const e=document.querySelector('#t-btns [data-btn='+k+']');if(e)e.textContent=L[k][on?0:1]}}
function vbTapInit(){
  if(vbTapInit.done)return;vbTapInit.done=1;const cv=document.querySelector('#game');if(!cv)return;
  const tap=(cx,cy)=>{if(VB.net||!VB.on||!(VB.phase==='play'||VB.phase==='serve'))return;const r=cv.getBoundingClientRect(),T=VB.camT||{k:1,fx:W/2,fy:H/2};
    const sx2=(cx-r.left)/r.width*W,sy2=(cy-r.top)/r.height*H,x=(sx2-W/2)/T.k+T.fx,y=(sy2-H/2)/T.k+T.fy;
    const p=VB.P.filter(q=>q.team===0&&Math.abs(q.x-x)<q.c.h*.4&&y>q.y-q.c.h*1.2&&y<q.y+30)[0];
    if(p&&!(VB.phase==='serve'&&VB.server&&VB.server.team===0)){VB.active=p;VB.manual={p,key:VB.rid};p.glow=20;vbPop(p.x,p.y-p.c.h*1.3,'CONTROLLI TU','#7dff9b',22);sfx('menu_move',1.3,.5)}};
  cv.addEventListener('touchstart',e=>{for(const t of e.changedTouches)tap(t.clientX,t.clientY)},{passive:true});
  cv.addEventListener('mousedown',e=>tap(e.clientX,e.clientY));
}
// vibrazione: telefono e joypad
function vbBuzz(ms,str){if(APP.vibe===false||window.DIAG)return;try{if(navigator.vibrate)navigator.vibrate(ms)}catch(e){}
  try{for(const g of (navigator.getGamepads?navigator.getGamepads():[])){if(g&&g.vibrationActuator&&g.vibrationActuator.playEffect)g.vibrationActuator.playEffect('dual-rumble',{duration:ms,strongMagnitude:str,weakMagnitude:Math.min(1,str+.2)})}}catch(e){}}
// cartolina di fine partita da condividere
function vbShareCard(){
  const c=document.createElement('canvas');c.width=1080;c.height=1350;const g=c.getContext('2d'),won=VB.winner===0,S=VB.stats,R=VB.result||{},V=vbProg();
  const bg=g.createLinearGradient(0,0,0,1350);bg.addColorStop(0,won?'#2a1a00':'#1a0006');bg.addColorStop(.5,won?'#7a4a00':'#5a0a18');bg.addColorStop(1,'#0a0a0c');g.fillStyle=bg;g.fillRect(0,0,1080,1350);
  g.save();g.translate(540,620);for(let i=0;i<24;i++){g.rotate(Math.PI/12);g.fillStyle=i%2?'rgba(255,210,60,.08)':'rgba(255,255,255,.04)';g.beginPath();g.moveTo(0,0);g.lineTo(900,-80);g.lineTo(900,80);g.fill()}g.restore();
  const T=(t,x,y,sz,col,f,al)=>{g.font=sz+'px '+(f||FDRIP);g.textAlign=al||'center';g.lineJoin='round';g.lineWidth=sz/7;g.strokeStyle='#000';g.strokeText(t,x,y);g.fillStyle=col;g.fillText(t,x,y)};
  T('KING OF THE COURT · BEACH VOLLEY',540,80,40,'#fff',FTAG);
  const mine=VB.P.filter(p=>p.team===0),opp=VB.P.filter(p=>p.team===1);
  const card=(p,x,y,s2,rot)=>{const pi=IMG.portrait[p.c.id];g.save();g.translate(x,y);g.rotate(rot);g.fillStyle='#000';g.fillRect(-s2/2-10,-s2/2-10,s2+20,s2+20);const gg=g.createLinearGradient(0,-s2/2,0,s2/2);gg.addColorStop(0,p.c.color);gg.addColorStop(1,'#140812');g.fillStyle=gg;g.fillRect(-s2/2,-s2/2,s2,s2);if(pi)g.drawImage(pi,-s2/2,-s2/2,s2,s2);
    g.fillStyle='#000';g.fillRect(-s2/2-10,s2/2-54,s2+20,64);g.restore();g.save();g.translate(x,y);g.rotate(rot);T(p.c.name,0,s2/2-8,40,'#fff',FTAG);g.restore()};
  mine.forEach((p,i)=>card(p,mine.length>1?190+i*240:300,mine.length>1?330+i*50:360,mine.length>1?250:340,-.06+i*.1));
  opp.forEach((p,i)=>card(p,opp.length>1?900:860,opp.length>1?250+i*215:360,opp.length>1?175:240,.06-i*.1));
  T('VS',700,420,100,'#ffd23a');
  T(won?'HO VINTO!':'CHE BATTAGLIA!',540,700,120,won?'#ffd23a':'#ff4d5e');
  T(VB.score[0]+' - '+VB.score[1],540,820,110,'#fff',FDIRT);
  const st=[['SCHIACCIATE',S.spk],['MURI',S.blk],['SALVATAGGI',S.save],['ACE',S.ace],['SUPER',S.sup]];
  st.forEach(([n,v],i)=>{const x=130+i*205;g.fillStyle='rgba(0,0,0,.55)';g.fillRect(x-90,880,180,150);T(String(v||0),x,970,74,'#ffd23a',FDIRT);T(n,x,1012,24,'#fff',FTAG)});
  if(R.grade){T('STILE',260,1150,40,'#fff',FTAG);T(R.grade,260,1270,150,{S:'#ffd23a',A:'#7dff9b',B:'#5ab4ff',C:'#ccc'}[R.grade])}
  T('LIVELLO '+V.lvl,700,1140,56,'#fff',FTAG);
  const mode=APP.vbCar?'CARRIERA · '+VB_CAR[Math.min(APP.vbCar.stage,VB_CAR.length-1)][0]:VB.kotc?'KING OF THE COURT':APP.vbTour?'TORNEO':VB.solo?'1 VS 1':'2 VS 2';T(mode,700,1200,30,'#ffd23a',FTAG);
  T('king-of-the-court-d79a7.web.app',700,1290,30,'#fff',FTAG);
  return c}
function vbShareButton(){
  let b=document.querySelector('#vb-share-btn');if(!b){b=document.createElement('button');b.id='vb-share-btn';document.body.appendChild(b)}
  b.textContent='📸 CONDIVIDI LA PARTITA';b.style.display='block';
  b.onclick=e=>{e.stopPropagation();const c=vbShareCard();c.toBlob(async bl=>{const file=new File([bl],'KOTC_partita.png',{type:'image/png'});
    try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'King of the Court',text:'Batti il mio punteggio a King of the Court! https://king-of-the-court-d79a7.web.app'});return}}catch(er){if(er&&er.name==='AbortError')return}
    const a=document.createElement('a');a.href=URL.createObjectURL(bl);a.download=file.name;document.body.appendChild(a);a.click();a.remove();toast('Immagine salvata')},'image/png')}}
// ---- online: due telefoni ----
function vbRaw(ci){return VB.net&&NET.on&&NET.live?netRaw(ci):rawFor(ci)}
function vbRawAny(){if(!VB.net)return rawFor(0);const a=vbRaw(0),b=vbRaw(1),o={};for(const k in a)o[k]=a[k]||b[k];return o}
function vbMyTeam(){return VB.net?NET.side:0}
function vbNetEnd(send){if(send)netSend({t:'vbend'});NET.live=false;vbStop();G.paused=false;G.phase='menu';stopMusic();APP.mode='versus';APP.vsKind='net';openSelect('versus');toast('RIVINCITA? SCEGLIETE I PERSONAGGI')}
// il telefono che ha creato la partita decide i punti: l'altro si allinea a ogni punto
function vbPoint(team,why){
  VB.ptN=(VB.ptN||0)+1;vbPointCore(team,why);
  if(VB.net&&NET.host)netSend({t:'vbp',n:VB.ptN,F:NET.f,score:VB.score.slice(),tm:VB.tm.slice(),armed:VB.armed.slice(),serveTeam:VB.serveTeam,serveSlot:VB.serveSlot.slice(),streak:VB.streak.slice(),onFire:VB.onFire,
    phase:VB.phase,winner:VB.winner,ptTeam:VB.ptTeam,why,fat:VB.P.map(p=>p.fat||0),slow:VB.slow,hs:VB.hs,freeze:VB.freeze,bt:VB.bt,pt:VB.pt,bx:VB.ball?VB.ball.x:VB_NET,by:VB.ball?VB.ball.y:FLOOR-VB_BR,netDmg:VB.netDmg||0});
}
function vbNetGuest(){
  if(!NET.vbRec)return false;const r=NET.vbRec.get((VB.fixed||0)+1);
  if(r&&((VB.ptN||0)>=r.n||NET.f>r.F)){
    VB.fixed=r.n;NET.vbRec.delete(r.n);
    const wasPlay=VB.phase==='play'||VB.phase==='serve',wrong=VB.ptTeam!==r.ptTeam||VB.phase!==r.phase;
    Object.assign(VB,{ptN:r.n,score:r.score,tm:r.tm,armed:r.armed,serveTeam:r.serveTeam,serveSlot:r.serveSlot,streak:r.streak,onFire:r.onFire,netDmg:r.netDmg,ptTeam:r.ptTeam,winner:r.winner});
    VB.P.forEach((p,i)=>{p.fat=r.fat[i]||0});
    if(wasPlay||wrong){VB.phase=r.phase;if(VB.ball){Object.assign(VB.ball,{x:r.bx,y:r.by,vx:0,vy:0,held:false})}
      if(r.phase==='over'){VB.ended=0;VB.result=null;vbBanner('GAME!',r.score[0]+' - '+r.score[1],170,'#ffd23a')}else{VB.ended=0;vbBanner(r.why,'G1 '+r.score[0]+' - '+r.score[1]+' G2',80,'#ffd23a')}}
    // stesso tempo del telefono che ha creato la partita
    VB.pt=r.pt;VB.slow=r.slow;VB.hs=r.hs;VB.freeze=r.freeze;VB.bt=r.bt;let k=NET.f-1-r.F;
    while(k>0){k--;if(VB.freeze>0){VB.freeze--;continue}if(VB.hs>0){VB.hs--;continue}if(VB.bt>0){VB.bt--;if(VB.bt%2)continue}if(VB.slow>0){VB.slow--;if(VB.slow%3)continue}VB.pt++}
    VB.netHold=k<0?-k:0;return false}
  // ho fatto punto prima dell'altro telefono: aspetto la sua conferma
  if((VB.ptN||0)>(VB.fixed||0)){if(VB.phase==='point')VB.pt=Math.min(VB.pt,100);else if(VB.phase==='over')VB.pt=Math.min(VB.pt,150)}
  if(VB.netHold>0){VB.netHold--;return true}
  return false}
function vbStop(){{const sb=document.querySelector('#vb-share-btn');if(sb)sb.style.display='none'}if(APP.vbCar){if(APP.vbCar.diff0)APP.diff=APP.vbCar.diff0;APP.vbCar=null}VB.on=false;document.body.classList.remove('volley');vbButtons(false)}
function vbBanner(t,sub,n,col){G.banner=t;G.sub=sub||'';G.bannerT=n||80;G.bannerAge=0;G.bannerColor=col||'#ffd23a'}
function vbCall(t,col,big){
  VB.call={txt:t,col:col||'#ffd23a',t:0,big:!!big,rot:(Math.random()-.5)*.16};G.shake=Math.max(G.shake,big?14:8);
  if(APP.voice&&window.speechSynthesis){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t.replace(/!+/g,'!').toLowerCase());u.lang='it-IT';u.rate=1.15;u.pitch=.7;u.volume=1;speechSynthesis.speak(u)}catch(e){}}
}
function vbSay(t){if(!APP.voice||!window.speechSynthesis)return;try{const u=new SpeechSynthesisUtterance(t.toLowerCase());u.lang='it-IT';u.rate=1.1;u.pitch=.75;speechSynthesis.speak(u)}catch(e){}}
// festa sugli spalti: coriandoli, flash delle foto
function vbParty(n){const C=VB.conf||(VB.conf=[]),cols=['#ffd23a','#ff4d5e','#7dff9b','#5ab4ff','#ff3df0','#fff'];if(typeof fxLite==='function'&&fxLite())n=Math.ceil(n*.4);
  for(let i=0;i<n;i++)C.push({x:Math.random()*W,y:-20-Math.random()*200,vx:(Math.random()-.5)*2,vy:2+Math.random()*3,r:Math.random()*6,vr:(Math.random()-.5)*.3,c:cols[i%6],w:6+Math.random()*6,h:10+Math.random()*8,t:0});
  const F=VB.flashes||(VB.flashes=[]);for(let i=0;i<10;i++)F.push({x:Math.random()<.5?Math.random()*300:W-Math.random()*300,y:FLOOR-200+Math.random()*120,t:-Math.floor(Math.random()*40)});
  if(typeof crowdHype==='function')crowdHype(120);}
function vbPop(x,y,t,col,size){VB.pops.push({x,y,t:0,txt:t,col:col||'#fff',size:size||30})}
function vbSetupServe(){
  if(VB.net)NET.rs=((NET.seed^Math.imul((VB.ptN||0)+1,2654435761))>>>0)||1;
  if(VB.net){VB.prevIn=[{},{}];VB.hitT=0;VB.slow=VB.hs=VB.freeze=VB.bt=0;VB.dirt=0;VB.pcut=null;VB.cut=null;VB.summon=null;
    for(const p of VB.P)Object.assign(p,{cool:0,hitBuf:0,act:null,spikeQ:false,blockQ:false,aimIn:null,lastQ:undefined,upT:0,upBag:0,rollId:-1,willHit:true,flipQ:false,serveKind:null,srvHit:0,jumpServe:false,secRoll:-1,secGo:false,badBtn:false,bagUp:0,cpuShank:false,tvx:0,step:0})}
  const tm=VB.serveTeam,P=VB.P;VB.crater=null;VB.crack=null;VB.spc=null;VB.spcFx=null;VB.spcGrade=null;for(const q of VB.P)q.spc=0;VB.rec=[];VB.hadSave=0;VB.shot=null;VB.fin=null;VB.rpPending=false;VB.flashes=[];VB.combo=null;VB.comboHit=0;VB.summon2=null;VB.hotCalled=0;VB.ghost=[];VB.fire=[];VB.cone=null;VB.sig=null;VB.claw=null;VB.bolt=null;VB.rid=(VB.rid||0)+1;VB.slowUsed=0;VB.blocker=null;VB.phase='serve';VB.pt=0;VB.touches=0;VB.lastTeam=-1;VB.superBall=false;VB.trail=[];VB.rally=0;VB.spiked=0;VB.lastHit=null;
  for(const p of P){p.fat=Math.max(0,(p.fat||0)-.12);if(p.fat<.6)p.tiredSaid=0;p.state='ready';p.vx=p.tvx=0;p.vy=0;p.y=FLOOR;p.t=0;p.face=p.team===0?1:-1;p.wait=0;p.blockRoll=-1;
    p.x=vbHome(p)}
  const srv=P.find(p=>p.team===tm&&p.slot===VB.serveSlot[tm])||P.find(p=>p.team===tm);
  srv.x=tm===0?VB_L+40:VB_R-40;srv.state='serve';VB.server=srv;
  const hh=vbHand(srv);VB.ball={x:hh.x,y:hh.y,vx:0,vy:0,g:VB_G,held:true,spin:0,rot:0,sq:0,sqA:0,float:0,bounces:0};
  const s=VB.score;if((s[0]>=VB.win-1||s[1]>=VB.win-1)&&s[0]!==s[1]&&!VB.kotc){VB.ola=150;vbBanner('MATCH POINT',(s[0]>s[1]?'NOI':'LORO')+' A UN PUNTO DALLA VITTORIA',90,'#ff4d5e')}
}
// ---- traiettorie ---------------------------------------------
// lancia la palla da (x,y) verso (tx,ty) con un'altezza di picco 'peak' sopra il punto più alto dei due
function vbLob(b,tx,ty,peak,noCap){
  b.g=VB_G;b.float=0;b.missile=0;
  let top=Math.min(b.y,ty)-peak;if(!noCap&&!VB._nc)top=Math.max(top,Math.min(FLOOR-520,Math.min(b.y,ty)-40));   // alzate e bagher mai alle stelle
  if((tx<VB_NET)!==(b.x<VB_NET))top=Math.min(top,vbNetTop()-110); // oltre la rete: passa sempre sopra
  const up=b.y-top,down=ty-top;
  const vy=-Math.sqrt(2*b.g*Math.max(4,up)),T=(-vy/b.g)+Math.sqrt(2*Math.max(4,down)/b.g);
  b.vy=vy;b.vx=(tx-b.x)/T;b.spin=-b.vx*.012;
}
// schiacciata: con effetto in avanti la palla "cade" più in fretta (gravità maggiore)
function vbSpikeTo(b,tx,speed){
  b.g=VB_G*1.9;b.float=0;b.missile=0;
  const ty=FLOOR-VB_BR,dx=tx-b.x,dy=ty-b.y,T=Math.max(14,Math.hypot(dx,dy)/speed);
  b.vx=dx/T;b.vy=(dy-.5*b.g*T*T)/T;b.spin=Math.sign(dx)*.45;
}
// dove cadrà la palla (simulazione veloce)
function vbPredict(){
  const b=VB.ball;if(!b||b.held)return null;let x=b.x,y=b.y,vx=b.vx,vy=b.vy,n=0;const g=b.g||VB_G;
  const wd=b.held?0:(VB.wind||0);
  while(y<FLOOR-VB_BR&&n<400){x+=vx;y+=vy;vy+=g;vx+=wd;n++;
    if(Math.abs(x-VB_NET)<VB_BR+4&&y>vbNetTop()&&Math.sign(vx)!==0){vx*=-.45}}
  return {x,t:n};
}
function vbBallAt(frames){const b=VB.ball;return {x:b.x+b.vx*frames+.5*(VB.wind||0)*frames*frames,y:b.y+b.vy*frames+.5*(b.g||VB_G)*frames*frames}}
// ---- colpi ---------------------------------------------------
function vbHandTop(p,set,i){
  const d=ANIM[p.c.id]&&ANIM[p.c.id][set]&&ANIM[p.c.id][set][i],im=IMG.anim[p.c.id]&&IMG.anim[p.c.id][set]&&IMG.anim[p.c.id][set][i];
  if(!d||!im||d.tx===undefined)return {x:p.x+p.face*p.c.h*.12,y:p.y-p.c.h*1.1};
  const k=charScale(p)*d.k,w=im.width*k,h=im.height*k;return {x:p.x+p.face*d.tx*w,y:p.y-d.ty*h};
}
function vbReach(p){
  if(p.y<FLOOR-6){const hp=vbHandTop(p,'vbF',1);return {x:hp.x,y:hp.y+VB_BR*.6,r:p.c.h*(p.spikeQ?.5:.4)}}   // in volo si colpisce con la mano alzata
  const h=p.c.h,air=p.y<FLOOR-6;
  return air?{x:p.x+p.face*h*.12,y:p.y-h*1.05,r:h*(p.spikeQ?.58:.42)}:{x:p.x+p.face*h*.1,y:p.y-h*.62,r:h*.48*(.9+vbSt(p,2)*.04)};
}
function vbCanHit(p){
  const b=VB.ball;if(!b||b.held||VB.phase!=='play'||p.cool>0)return false;
  if(!VB.solo&&VB.lastHit===p&&VB.touches>0)return false; // niente doppio tocco (in 1 vs 1 si può)
  if(VB.lastTeam===p.team&&VB.touches>=3)return false;     // al massimo tre tocchi
  if((b.x<VB_NET)!==(p.team===0))return false;            // solo nel proprio campo
  // se la palla sta già andando nel campo avversario, non toccarla di nuovo
  if(VB.lastTeam===p.team&&VB.touches>0){const f=vbPredict();if(f&&(f.x<VB_NET)!==(p.team===0)&&Math.sign(b.vx)===(p.team===0?1:-1))return false}
  const R=vbReach(p);if(p.state==='dive')return Math.abs(b.x-(p.x+p.face*p.c.h*.5))<p.c.h*.6&&b.y>FLOOR-p.c.h*.5;
  return Math.hypot(b.x-R.x,b.y-R.y)<R.r+VB_BR;
}
// effetti del picchiaduro sul contatto
function vbImpact(kind,b,p){
  const x=vbW(b.x),y=b.y;vbBuzz(kind==='super'?140:kind==='spike'?45:kind==='block'?70:kind==='dig'?30:0||12,kind==='super'?1:kind==='light'?.2:.7);
  if(kind==='super'||kind==='block')VB.rings.push({x:b.x,y:b.y,t:0,col:kind==='block'?'#7fd8ff':p.c.color,big:1});
  if(kind==='super'){addSpark(x,y,'super');vfxImpact(x,y,p.c.color,0,8);vfxBoom(x,y,'fire',260,0);vfxKick(x,y,10,0);VB.hs=10;G.flash=8}
  if(kind==='spike'||kind==='super'||kind==='block')VB.neg=kind==='super'?6:4;
  if(kind==='spike'){addSpark(x,y,'heavy');addSpark(x,y,'super');vfxKick(x,y,9,0);vfxDrops(x,y,p.face,6,0);vfxImpact(x,y,p.c.color,0,4);VB.rings.push({x:b.x,y:b.y,t:0,col:p.c.color});VB.hs=7;G.flash=3}
  else if(kind==='block'){addSpark(x,y,'block');addSpark(x,y,'heavy');vfxImpact(x,y,'#7fd8ff',0,6);vfxKick(x,y,8,0);VB.hs=9}
  else if(kind==='dig'){addSpark(x,y,'heavy');vfxDrops(x,y,-p.face,5,0);VB.hs=4}
  else {addSpark(x,y,'light');VB.hs=Math.max(VB.hs,1)}
  b.sq=7;b.sqA=Math.atan2(b.vy,b.vx);
  if((kind==='spike'||kind==='super')&&IMG.mvb&&IMG.mvb[p.c.id]){p.monHold=44;vbGrains(p.x,6,1.2);VB.monBurst={id:p.c.id,face:p.face,x:b.x,y:b.y,t:0,col:p.c.color,big:kind==='super'||p.spc};VB.hs=Math.max(VB.hs,kind==='super'?12:9);G.flash=Math.max(G.flash,4);vfxKick(x,y,kind==='super'?14:11,0)}
  if(kind==='spike'||kind==='super'){b.str=kind==='super'?30:22;VB.cone={x:b.x,y:b.y,a:Math.atan2(b.vy,b.vx),t:0,big:kind==='super'}}
}

// ---- MOSTRO IN SCHIACCIATA: appare alle spalle di chi attacca e fa la sua schiacciata insieme a lui
function vbMonPose(p){
  if(p.monHold>0)p.monHold--;
  const air=p.y<FLOOR-5,atk=p.spikeQ||p.state==='spike'||(p.state==='serveToss'||p.state==='serveHit')&&p.jumpServe;
  if(p.state==='spike')return p.t<4?4:p.t<12?5:6;
  if(air&&atk)return p.vy<-9?3:p.vy<-2&&p.t<6?2:4;
  if(air&&p.monHold>0)return 6;
  if(p.state==='land'&&p.monHold>0)return 7;
  return -1;
}
function vbDrawSpikeMonsters(){
  for(const p of VB.P){const I=IMG.mvb&&IMG.mvb[p.c.id];if(!I)continue;
    const pose=vbMonPose(p);p.monA=Math.max(0,Math.min(1,(p.monA||0)+(pose>=0?.2:-.08)));if(pose>=0)p.monP=pose;
    if(p.monA<=0||p.monP==null)continue;
    const cw=I.width/8,h=p.c.h*2.15,w=cw*h/I.height,x=p.x-p.face*p.c.h*.42,y=p.y+p.c.h*.12,pul=1+.03*Math.sin(G.frame*.5);
    ctx.save();ctx.translate(x,y);ctx.scale(p.face*pul,pul);
    ctx.globalAlpha=p.monA*.82;ctx.drawImage(I,cw*p.monP,0,cw,I.height,-w*.5,-h,w,h);
    if(!fxLite()){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=p.monA*(.18+.12*Math.sin(G.frame*.4));ctx.drawImage(I,cw*p.monP,0,cw,I.height,-w*.53,-h*1.03,w*1.06,h*1.06)}
    ctx.restore();
    // scia del mostro nel colpo
    if(p.monP===5&&p.monA>.5&&!fxLite()){ctx.save();ctx.globalCompositeOperation='lighter';for(let k=1;k<=3;k++){ctx.globalAlpha=.16/k;ctx.translate(-p.face*18,-8);
      ctx.save();ctx.translate(x,y);ctx.scale(p.face,1);ctx.drawImage(I,cw*5,0,cw,I.height,-w*.5,-h,w,h);ctx.restore()}ctx.restore()}
  }
  const M=VB.monBurst;if(!M)return;if(++M.t>34){VB.monBurst=null;return}
  const k=M.t/34,I=IMG.mvb[M.id];
  // linee di velocità da tutto lo schermo verso il punto d'impatto
  ctx.save();ctx.globalCompositeOperation='lighter';const n=M.big?40:28;
  for(let i=0;i<n;i++){const a=i/n*Math.PI*2+((i*53)%7)*.05,r0=120+k*80+((i*37)%5)*20,r1=900;
    ctx.globalAlpha=(1-k)*(i%3?.35:.6);ctx.strokeStyle=i%3?'#fff':M.col;ctx.lineWidth=(i%4?2:5)*(1-k*.6);
    ctx.beginPath();ctx.moveTo(M.x+Math.cos(a)*r0,M.y+Math.sin(a)*r0);ctx.lineTo(M.x+Math.cos(a)*r1,M.y+Math.sin(a)*r1);ctx.stroke()}
  // anelli d'urto colorati
  for(let j=0;j<3;j++){const kk=Math.max(0,k-j*.12);if(kk<=0)continue;ctx.globalAlpha=(1-kk)*.8;ctx.strokeStyle=j===1?'#fff':M.col;ctx.lineWidth=8*(1-kk)+1;ctx.beginPath();ctx.arc(M.x,M.y,30+kk*(M.big?420:300),0,7);ctx.stroke()}
  ctx.restore();
  // il mostro gigante che "colpisce" sul punto d'impatto e svanisce
  if(I){const cw=I.width/8,h=H*(M.big?1.05:.85)*(1+k*.25),w=cw*h/I.height;ctx.save();ctx.globalAlpha=(1-k)*(1-k)*.75;ctx.globalCompositeOperation='lighter';
    ctx.translate(M.x-M.face*h*.18,M.y+h*.55);ctx.scale(M.face,1);ctx.drawImage(I,cw*5,0,cw,I.height,-w*.5,-h,w,h);ctx.restore()}
}
function vbHit(p,kind,sup,auto){
  const b=VB.ball,P=VB.P,mate=P.find(q=>q.team===p.team&&q!==p),dir=p.team===0?1:-1;
  const wasSpiked=VB.spiked,wasSuper=VB.superBall;
  // sensibilità del tasto: tocco veloce = colpo leggero, tasto tenuto = colpo forte (solo giocatori umani)
  const pw=p.chg?vbPower(p):null,PW=(lo,hi,d)=>pw==null?d:lo+(hi-lo)*pw;if(p.chg)p.chg=null;VB._nc=pw!=null&&pw>.7;
  const pwTag=(soft,hard)=>{if(pw==null||window.DIAG)return;const t=pw<.42?soft:pw>.8?hard:null;if(t)vbPop(p.x,p.y-p.c.h*1.75,t,pw<.42?'#9fe3ff':'#ff9b3a',22)};
  // precisione: palla presa in pieno = tocco pulito, palla presa di striscio = tocco sporco
  const R=vbReach(p),q=Math.max(p.badBtn?.88:0,Math.min(1,Math.hypot(b.x-R.x,b.y-R.y)/(R.r+VB_BR))),err=()=>(Math.random()-.5)*2*q*q*(auto?1.5:1);
  if(kind==='spike'&&VB.armed[p.team])sup=true;
  const superServe=kind==='serve'&&VB.armed[p.team]===1;
  const combo=kind==='spike'&&VB.combo&&VB.combo.team===p.team;if(combo)sup=true;
  if(sup&&kind==='spike'||superServe){VB.tm[p.team]=Math.max(0,VB.tm[p.team]-(VB.armed[p.team]||1)*100);VB.armed[p.team]=false}
  b.setGuard=0;VB.touches=VB.lastTeam===p.team?VB.touches+1:1;VB.lastTeam=p.team;VB.lastHit=p;p.cool=VB.solo?24:10;VB.rally++;VB.rid=(VB.rid||0)+1;VB.hitT=0;VB.spiked=kind==='spike'?(sup?2:1):0;VB.blocked=0;
  if(!(sup||superServe))VB.tm[p.team]=Math.min(200,VB.tm[p.team]+.7);p.glow=30;
  const shank=(p.team===0&&!window.DIAG&&q>.93&&Math.random()<.6||p.cpuShank&&p.team===1)&&kind!=='serve'&&kind!=='spike'&&!wasSuper;if(p.cpuShank)p.cpuShank=false;
  const opp=x=>VB_NET+dir*x; // punto nel campo avversario
  if(kind==='bump'||kind==='set'){if(VB.touches===1)VB.chain=0;
    if(q<.42&&!shank&&VB.chain>=0){VB.chain++;VB.rings.push({x:b.x,y:b.y,t:0,col:'#ffd23a'});
      if(!window.DIAG)vbPop(p.x,p.y-p.c.h*1.35,(kind==='bump'?'BAGHER':'ALZATA')+' PERFETT'+(kind==='bump'?'O':'A')+(VB.chain>=2?' ★★':' ★'),'#ffd23a',24)}
    else VB.chain=-9}
  else if(kind!=='spike')VB.chain=0;
  if(kind==='spike'){
    p.state='spike';p.t=0;{const hp=vbHandTop(p,'vbF',1);b.x=hp.x+p.face*4;b.y=hp.y}   // la palla è sulla mano che colpisce
    let av=Math.abs(p.vy),grade=sup?'perf':av<1.6?'perf':av<4.5?'good':'weak',pk=sup?1:{perf:1.1,good:.94,weak:.72}[grade];VB.spkQ=grade;
    if(!sup&&grade==='perf'&&VB.chain>=2){pk*=1.15;VB.chain=0;VB.triple=p;b.str=34;VB.tm[p.team]=Math.min(200,VB.tm[p.team]+40);G.flash=Math.max(G.flash,10);VB.neg=4;
      vbCall('TRIPLETTA PERFETTA!','#ffd23a',true);if(typeof crowdHype==='function')crowdHype(140);VB.stats&&p.team===0&&(VB.stats.triple=(VB.stats.triple||0)+1);
      for(let i=0;i<3;i++)VB.rings.push({x:b.x,y:b.y,t:-i*4,col:i%2?'#fff':'#ffd23a',big:1})}  // tempo del colpo
    let tx,shot='';const hum=!!p.aimIn&&(p.team===0?!window.DIAG:VB.vs),ai=hum?p.aimIn:null;
    let aim=ai?(ai.d?'down':ai.f?'line':ai.b?'cut':''):(Math.random()<.45?['line','cut','down'][Math.floor(Math.random()*3)]:'');
    if(aim==='line'){tx=opp(430+Math.random()*110);shot='LUNGOLINEA'}          // avanti: profondo
    else if(aim==='cut'){tx=opp(60+Math.random()*70);shot='CUT!'}               // indietro: tagliata stretta vicino a rete
    else if(aim==='down'){tx=opp(140+Math.random()*90);shot='A PICCO!'}         // giù: a terra subito dietro la rete
    else{tx=opp(250);let best=-1;for(let k=0;k<8;k++){const c=opp(70+Math.random()*470),d=Math.min(...P.filter(o=>o.team!==p.team).map(o=>Math.abs(o.x-c)));if(d>best){best=d;tx=c}}}
    if(pw!=null&&pw<.42&&!sup){tx=aim==='line'?opp(300+Math.random()*80):opp(110+Math.random()*90);shot='ATTACCO CORTO'}else if(pw!=null&&pw>.8&&!sup&&!shot)shot='BOMBA!';
    const sig=VB_SIG[p.c.id]||['SCHIACCIATA','#fff','#ffd23a','none'];
    const sp=PW(.74,1.16,1)*(17+p.power*4)*(.88+vbSt(p,0)*.05)*(sig[3]==='cobra'||sig[3]==='bolt'?1.1:1)*(sup?1.45:1)*pk*(VB.onFire===p.team?1.15:1);vbSpikeTo(b,tx,sp);
    if(!sup){const hu=p.team===0?!window.DIAG:VB.vs;
      if(grade==='perf'&&hu){vbPop(p.x,p.y-p.c.h*1.55,'PERFETTO!','#ffd23a',34);VB.rings.push({x:b.x,y:b.y,t:0,col:'#ffd23a',big:1});G.flash=Math.max(G.flash,5)}
      else if(grade==='weak'&&hu)vbPop(p.x,p.y-p.c.h*1.55,'COLPO DEBOLE','#ccc',22);
      if(aim==='cut'){b.spin=dir*.9;b.cut=1}else b.cut=0}
    const blocker=P.find(o=>o.team!==p.team&&o.y<FLOOR-30&&Math.abs(o.x-VB_NET)<110);
    if(!sup&&p.team===1&&blocker&&Math.random()<.5){vbLob(b,opp(330+Math.random()*180),FLOOR-VB_BR,55);b.vx*=1.1;VB.spiked=0;vbPop(b.x,b.y-40,'PALLONETTO','#fff',26)}
    // se la traiettoria finirebbe in rete, diventa un pallonetto d'attacco sopra la rete
    // se finirebbe in rete prova una schiacciata più lunga; solo se proprio non passa diventa pallonetto
    const clears=()=>{const tn=(VB_NET-b.x)/(b.vx||1e-3);const yn=b.y+b.vy*tn+.5*b.g*tn*tn;return tn>0&&yn<vbNetTop()-14};
    if(!clears()){let ok=false;for(let d=200;d<=560&&!ok;d+=60){tx=opp(d);vbSpikeTo(b,tx,sp*.92);ok=clears()}
      if(!ok){vbLob(b,opp(380+Math.random()*150),FLOOR-VB_BR,60);b.vx*=1.15;VB.spiked=0;vbPop(b.x,b.y-40,'PALLONETTO','#fff',26)}}
    if(VB.spiked&&!sup){const nm=shot||'PIAZZATA',sc={'CUT!':'#3dfcff','LUNGOLINEA':'#ffd23a','A PICCO!':'#ff4d5e'}[shot]||'#fff';VB.shot={txt:nm.replace('!',''),x:tx,t:0,col:sc,cut:aim==='cut'};
      if(hum)vbCall(nm.replace('!','')+'!',sc,false)}else VB.shot=null;
    p.state='spike';p.t=0;G.shake=Math.max(G.shake,sup?22:10);sfx('heavy',.8,1);sfx('punch_h2',1,.8);
    const setter=combo?VB.combo.setter:null;
    if(combo){VB.comboHit=1;VB.combo=null;G.flash=14;VB.neg=8;for(let x=VB_L;x<VB_R;x+=60)vbSand(x,FLOOR,14,2.2,0);VB.rings.push({x:b.x,y:b.y,t:0,col:'#ffd23a',big:1})}
    if(sup){VB.superBall=true;sfx('explode',.5,1);sfx('super',.7,.9);sfx('crowd',1,.6);
      if(setter)vbSuperFx(p,'APOCALISSE',setter);else vbSpecialStart(p);vbImpact('super',b,p)}
    else{VB.superBall=false;vbImpact('spike',b,p);if(VB.spiked){VB.sig={id:p.c.id,st:sig[3],c1:sig[1],c2:sig[2],t:0,x0:b.x,y0:b.y};vbPop(p.x,p.y-p.c.h*1.5,sig[0]+'!',sig[1],30);vbSigBurst(b,p)}if(typeof crowdHype==='function')crowdHype(30)}
  } else if(kind==='tip'){
    p.state='spike';p.t=0;{const hp=vbHandTop(p,'vbF',1);b.x=hp.x;b.y=hp.y}
    const foes=P.filter(o=>o.team!==p.team),gap=c=>Math.min(...foes.map(o=>Math.abs(o.x-c)));
    const short=opp(70+Math.random()*60),deep=opp(470+Math.random()*60);const tx=gap(short)>gap(deep)?short:deep;
    vbLob(b,tx,FLOOR-VB_BR,tx===short?30:70);VB.spiked=0;b.spin=-dir*.15;
    vbPop(p.x,p.y-p.c.h*1.5,'PALLONETTO!','#7fd8ff',30);sfx('glove',1.4,.6);vbImpact('light',b,p);
  } else if(kind==='set'&&VB.armed[p.team]===2&&mate&&VB.touches===2){
    vbLob(b,VB_NET-dir*120,FLOOR-mate.c.h*1.35,430,true);b.spin=.2;b.setGuard=p.team+1;p.state='set';p.t=0;
    VB.combo={team:p.team,setter:p,spiker:mate,t:0};VB.armed[p.team]=2;
    VB.freeze=60;VB.cut={p,t:0,title:'SUPER COMBINATA',duo:mate};VB.summon={p:mate,t:0};VB.summon2={p,t:0};
    sfx('super',.7,1);sfx('explode',.5,.9);setTimeout(()=>sfx('crowd',1.1,.8),300);if(typeof crowdHype==='function')crowdHype(200);
    for(const q of [p,mate])if(typeof summonFx==='function'){try{summonFx({c:q.c,x:vbW(q.x),y:q.y,sz:q.sz,face:q.face,side:q.team,z:0},3)}catch(e){}}
    vbImpact('super',b,p);
  } else if(kind==='set'){
    // alzata: palla alta vicino alla rete per il compagno (o oltre la rete al terzo tocco)
    const tgt=mate||(VB.solo?p:null);
    if(VB.touches>=3||!tgt){vbLob(b,opp(250+Math.random()*250),FLOOR-VB_BR,PW(30,300,170))}
    else{vbLob(b,VB_NET-dir*Math.max(120,140+Math.random()*40+err()*60),FLOOR-tgt.c.h*1.3,PW(40,340,230)+err()*40);b.setGuard=p.team+1}
    pwTag('ALZATA BASSA','ALZATA ALTA');
    p.state='set';p.t=0;sfx('glove',1.2,.7);vbImpact('light',b,p);
    if(shank){vbLob(b,VB_NET-dir*(200+Math.random()*350),FLOOR-VB_BR,120);b.setGuard=p.team+1;vbPop(p.x,p.y-p.c.h*1.2,'ALZATA SBAGLIATA','#ff4d5e',26)}
  } else if(kind==='serve'){
    const kd=superServe?'super':sup?(p.srvGrade||'salto'):(p.serveKind||'tesa');VB.srvKind=kd;b.float=0;b.missile=0;
    const tx=opp(kd==='missile'?380+Math.random()*170:kd==='basso'?240+Math.random()*200:200+Math.random()*330);
    vbLob(b,tx,FLOOR-VB_BR,{super:45,missile:18,salto:95,debole:150,tesa:120,float:110,basso:230}[kd]||150);
    if(superServe){VB.superBall=true;VB.spiked=2;b.spin=.6*dir;vbSuperFx(p,'SUPER BATTUTA');vbImpact('super',b,p)}
    else if(kd==='missile'){VB.spiked=1;VB.spkQ='perf';b.missile=1;b.spin=.7*dir;b.str=34;vbImpact('spike',b,p);VB.neg=5;G.flash=8;G.shake=Math.max(G.shake,18);VB.rings.push({x:b.x,y:b.y,t:0,col:'#ff3a0a',big:1});
      vbCall('MISSILE!!','#ff5a1a',true);sfx('explode',.7,.9);sfx('super',1.2,.6);if(typeof crowdHype==='function')crowdHype(90);
      if(vbSrvHuman(p))vbPop(p.x,p.y-p.c.h*1.6,'TEMPO PERFETTO!','#7dff9b',30)}
    else if(kd==='salto'){b.vx*=1.15;b.spin=.4*dir;vbImpact('spike',b,p);vbPop(b.x,b.y-50,'BATTUTA IN SALTO','#ffd23a',28)}
    else if(kd==='debole'){b.spin=.2*dir;vbImpact('light',b,p);vbPop(b.x,b.y-50,'IN SALTO · FUORI TEMPO','#ccc',22)}
    else if(kd==='float'){b.float=2;b.spin=0;vbImpact('light',b,p);vbPop(b.x,b.y-50,'FLOAT','#7fd8ff',30)}   // la float balla senza girare
    else if(kd==='basso'){b.spin=.05;vbImpact('light',b,p);vbPop(b.x,b.y-50,'DAL BASSO','#fff',22)}
    else{b.spin=.3*dir;vbImpact('light',b,p);vbPop(b.x,b.y-50,'BATTUTA TESA','#fff',24)}
    p.state='serveHit';p.t=0;sfx('glove',.8,1);sfx('whoosh',1,.6);VB.touches=0;VB.lastTeam=p.team;
  } else { // bagher
    pwTag('BAGHER BASSO','BAGHER ALTO');if(VB.touches>=3)vbLob(b,opp(200+Math.random()*300),FLOOR-VB_BR,PW(30,300,150));
    else if(VB.solo){const tx=Math.max(VB_L+60,Math.min(VB_R-60,p.x+dir*(60+Math.random()*50)+err()*120));vbLob(b,tx,FLOOR-p.c.h*1.1,(wasSuper?90:PW(35,320,175))+err()*40)} // in 1 vs 1 te la alzi da solo
    else if(mate&&VB.touches===2){vbLob(b,VB_NET-dir*Math.max(120,140+Math.random()*40+err()*70),FLOOR-mate.c.h*1.3,PW(40,330,190)+err()*40);b.setGuard=p.team+1} // bagher-alzata per l'attaccante
    else{const tx=mate?Math.max(VB_L+60,Math.min(VB_R-60,VB_NET-dir*(180+Math.random()*60)+err()*150)):opp(300);vbLob(b,tx,FLOOR-(mate?mate.c.h*.75:VB_BR),(wasSuper?60:PW(30,320,140))+err()*50)}
    if(wasSuper){b.vx*=.6;p.state='dive';p.lunge=1;p.t=0;p.vx=-p.face*4;G.shake=Math.max(G.shake,12);vbPop(p.x,p.y-p.c.h*1.2,'CHE BOTTA!','#ff4d5e',30)} // ricevere una super ti butta giù
    else{p.state=p.state==='dive'?'dive':'bump';p.t=0}
    VB.superBall=false;
    if(wasSpiked&&!shank&&p.state==='dive'){VB.hadSave=1;if(!VB.net){VB.slow=Math.max(VB.slow||0,20);G.flash=Math.max(G.flash,5);vbPop(p.x,p.y-p.c.h*1.5,'SALVATAGGIO!','#7dff9b',34);if(typeof crowdHype==='function')crowdHype(60)}}
    if(wasSpiked&&!shank&&p.team===0&&p.state==='dive')VB.stats.save++;
    if(wasSpiked&&!shank){if(p.state==='dive'||Math.random()<.5)vbCall(p.state==='dive'?'SALVATAGGIO!':'CHE DIFESA!','#7dff9b');vbImpact('dig',b,p);vbPop(p.x,p.y-p.c.h*1.25,p.state==='dive'?'SALVATAGGIO!':'DIFESA!','#7dff9b',30);sfx('crowd',1.1,.45)}
    else vbImpact('light',b,p);
    if(shank){vbLob(b,VB_NET-dir*(Math.random()<.6?150+Math.random()*350:600+Math.random()*120),FLOOR-VB_BR,150);vbPop(p.x,p.y-p.c.h*1.2,'RICEZIONE SBAGLIATA','#ff4d5e',26)}
    if(p.team===0&&q<.3&&!wasSpiked&&!shank)vbPop(p.x,p.y-p.c.h*1.2,'PERFETTO!','#ffd23a',26);
    sfx('body',1.2,.7);vbSand(p.x,FLOOR,8,.6,0);
  }
  b.held=false;
}
function vbSuperFx(p,title,duo){
  VB.netDmg=Math.min(1,(VB.netDmg||0)+(duo?.45:.25));
  VB.freeze=46;VB.cut={p,t:0,title,duo};VB.summon={p,t:0};if(typeof crowdHype==='function')crowdHype(140);
  sfx('super',.8,1);sfx('explode',.5,.9);
  if(typeof summonFx==='function'){try{summonFx({c:p.c,x:vbW(p.x),y:p.y,sz:p.sz,face:p.face,side:p.team,z:0},3)}catch(e){}}
}
function vbArm(team){
  const two=VB.tm[team]>=200&&!VB.solo;VB.armed[team]=two?2:1;vbCall(two?'SUPER COMBINATA PRONTA!':'SPECIALE!',team===0?'#ffd23a':'#ff4d5e',two);sfx('super',1,.8);sfx('crowd',1,.5);G.flash=6;
  for(const p of VB.P)if(p.team===team){p.glow=60;addSpark(vbW(p.x),p.y-p.c.h*.6,'super')}
  vbPop(team===0?320:W-320,H*.36,team===0?'SPECIALE ARMATO!':'ATTENTO: SPECIALE!',team===0?'#ffd23a':'#ff4d5e',40);
}
// ---- muro a rete ---------------------------------------------
function vbBlockCheck(){
  const b=VB.ball;if(!b||b.held||VB.phase!=='play'||VB.blocked>0||Math.abs(b.x-VB_NET)>70)return;
  for(const p of VB.P){
    if(p.y>FLOOR-14||Math.abs(p.x-VB_NET)>105||VB.lastTeam===p.team)continue;
    const dir=p.team===0?1:-1;if(Math.sign(b.vx)!==-dir&&Math.abs(b.vx)>.5)continue; // la palla deve venire verso di lui
    const hx=p.x+dir*p.c.h*.1,top=p.y-p.c.h*1.38,bot=p.y-p.c.h*.8;
    if(Math.abs(b.x-hx)<p.c.h*.36*(.85+vbSt(p,3)*.06)+VB_BR&&b.y>top-VB_BR&&b.y<bot){
      if(VB.superBall){ // la super sfonda il muro
        VB.blocked=1;p.state='dive';p.lunge=0;p.t=0;p.vx=-dir*5;p.vy=-4;G.shake=Math.max(G.shake,16);vbPop(p.x,p.y-p.c.h*1.4,'MURO SFONDATO!','#ff3a0a',32);sfx('heavy',.7,1);continue}
      VB.blocked=1;VB.lastTeam=p.team;VB.lastHit=p;VB.touches=1;VB.rally++;VB.rid=(VB.rid||0)+1;VB.hitT=0;VB.spiked=0;VB.tm[p.team]=Math.min(200,VB.tm[p.team]+10);p.glow=40;
      if(VB.armed[p.team]===1){VB.armed[p.team]=false;VB.tm[p.team]=Math.max(0,VB.tm[p.team]-100);VB.superBall=true;vbSuperFx(p,'MURO DEL MOSTRO')}
      const soft=!VB.superBall&&Math.random()<.35;
      if(soft){b.g=VB_G;b.vx=-dir*(1.5+Math.random()*2);b.vy=-Math.min(7+Math.random()*3,Math.sqrt(2*VB_G*Math.max(20,b.y-60)));b.spin=-dir*.2;b.x=VB_NET-dir*(VB_BR+8);VB.softBlock=1}   // tocco a muro: la palla resta nel tuo campo, si continua
      else{b.g=VB_G*1.5;b.vx=dir*(3+Math.abs(b.vx)*.3);b.vy=Math.abs(b.vy)*.4+7;b.spin=dir*.4;b.x=VB_NET+dir*(VB_BR+8);VB.softBlock=0}
      if(!VB.softBlock)VB.spiked=1;VB.blocker=p;if(p.team===0)VB.stats.blkAll++;
      vbImpact('block',b,p);sfx('block',1,1);sfx('heavy',.9,.8);sfx('crowd',1.15,.7);if(typeof crowdHype==='function')crowdHype(60);
      if(VB.superBall){b.vy+=4;b.vx*=1.4}
      vbSand(p.x,FLOOR,24,1.2,0);
      if(VB.softBlock){vbPop(p.x,p.y-p.c.h*1.45,'TOCCO A MURO','#7fd8ff',32)}else{vbPop(p.x,p.y-p.c.h*1.45,'MURO!','#7fd8ff',44);vbCall('MURO!','#7fd8ff',true)}p.state='block';
      return;
    }
  }
}
const VBFX=[];
function addVbFx(x,y,col,n){for(let i=0;i<n;i++)VBFX.push({x,y,vx:(Math.random()-.5)*12,vy:(Math.random()-.8)*10,t:0,life:20+Math.random()*14,col})}
// granelli di sabbia: volano, ricadono e si posano
// granelli vicini alla telecamera: partono dai tuffi, dagli atterraggi e dai colpi forti
function vbGrains(x,n,pow){if(fxLite())return;const G2=VB.grains||(VB.grains=[]);for(let i=0;i<n;i++)G2.push({x:x+(Math.random()-.5)*160,y:H+10,vx:(Math.random()-.5)*6*pow,vy:-(6+Math.random()*9)*pow,r:5+Math.random()*12,t:0,life:50+Math.random()*30})}
function vbGrade(){
  ctx.save();ctx.setTransform(RS,0,0,RS,RS*OX,0);
  if(!fxLite()){
    // bagliore del sole in alto a sinistra con riflessi
    const sx=W*.12+Math.sin(G.frame*.004)*20,sy=40,pulse=.85+.15*Math.sin(G.frame*.03);
    ctx.globalCompositeOperation='lighter';
    const g=ctx.createRadialGradient(sx,sy,0,sx,sy,420);g.addColorStop(0,`rgba(255,240,190,${.38*pulse})`);g.addColorStop(.35,'rgba(255,200,120,.12)');g.addColorStop(1,'rgba(255,200,120,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H*.8);
    for(const [k,r,a] of [[.35,26,.18],[.6,14,.22],[.85,40,.1]]){const fx=sx+(W*.6-sx)*k,fy=sy+(H*.55-sy)*k;ctx.fillStyle=`rgba(255,220,160,${a*pulse})`;ctx.beginPath();ctx.arc(fx,fy,r,0,7);ctx.fill()}
    // raggi lenti
    ctx.globalAlpha=.07;ctx.fillStyle='#fff6d8';for(let i=0;i<6;i++){const a=.35+i*.17+Math.sin(G.frame*.006+i)*.03;ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx+Math.cos(a)*1400,sy+Math.sin(a)*1400);ctx.lineTo(sx+Math.cos(a+.05)*1400,sy+Math.sin(a+.05)*1400);ctx.closePath();ctx.fill()}
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  }
  // tono caldo e vignetta da cinema
  const v=ctx.createRadialGradient(W/2,H*.55,H*.35,W/2,H*.55,H*1.05);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(20,5,0,.45)');ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
  // coriandoli del punto
  const C=VB.conf;if(C&&C.length){for(const q of C){q.x+=q.vx+Math.sin(q.y*.03)*1.2;q.y+=q.vy;q.r+=q.vr;ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.r);ctx.scale(1,Math.cos(q.r*2));ctx.fillStyle=q.c;ctx.fillRect(-q.w/2,-3,q.w,6);ctx.restore()}VB.conf=C.filter(q=>q.y<H+20)}
  ctx.restore();
}
function vbFrontGrains(){const G2=VB.grains;if(!G2||!G2.length)return;ctx.save();
  for(const q of G2){q.t++;q.x+=q.vx;q.y+=q.vy;q.vy+=.45;const a=Math.max(0,1-q.t/q.life);
    const g=ctx.createRadialGradient(q.x,q.y,0,q.x,q.y,q.r);g.addColorStop(0,`rgba(245,222,170,${.85*a})`);g.addColorStop(.6,`rgba(225,195,135,${.45*a})`);g.addColorStop(1,'rgba(225,195,135,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(q.x,q.y,q.r,0,7);ctx.fill()}
  VB.grains=G2.filter(q=>q.t<q.life&&q.y<H+60);ctx.restore()}
function vbSand(x,y,n,pow,dir){if(pow>=1)vbGrains(x,Math.round(n/4),pow);
  const lite=typeof fxLite==='function'&&fxLite(),S=VB.sand||(VB.sand=[]);if(lite)n=Math.ceil(n*.4);
  for(let i=0;i<n;i++){const a=dir?(dir>0?-.35:-2.8)+(Math.random()-.5)*1.1:-Math.PI/2+(Math.random()-.5)*2.4,v=(2+Math.random()*7)*pow;
    S.push({x:x+(Math.random()-.5)*30,y:y-2,vx:Math.cos(a)*v,vy:Math.sin(a)*v-Math.random()*2*pow,t:0,life:40+Math.random()*40,sz:2+Math.random()*(pow>1.5?5:3),c:Math.random()<.5?'#e9d3a0':Math.random()<.6?'#cfae72':'#fff3d6',rest:0})}
  if(S.length>(lite?220:700))S.splice(0,S.length-(lite?220:700));
}
function vbSigBurst(b,p){
  const g=VB_SIG[p.c.id];if(!g)return;const S=VB.sigP||(VB.sigP=[]),st=g[3];
  if(st==='claw')VB.claw={x:b.x,y:b.y,t:0,col:g[1],face:p.face};
  if(st==='bolt'){VB.bolt={x0:b.x,y0:b.y-200,t:0}}
  if(st==='whistle'||st==='heavy'||st==='iron')VB.rings.push({x:b.x,y:b.y,t:0,col:g[1],big:1});
  for(let i=0;i<26;i++){const a=Math.random()*6.283,v=2+Math.random()*7;S.push({x:b.x,y:b.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0,life:20+Math.random()*20,c:Math.random()<.5?g[1]:g[2],sz:3+Math.random()*4,st})}
}
function vbMark(x,kind,w){VB.marks.push({x,kind,w:w||1,t:0,seed:Math.random()});if(VB.marks.length>90)VB.marks.shift()}
// ---- controlli -----------------------------------------------
// chi controlli: il gioco passa da solo al giocatore della tua squadra che deve toccare la palla
function vbPickActive(){
  if(VB.coop)return;                                   // in coppia ognuno ha il suo giocatore fisso
  vbPickFor(0);if(VB.vs)vbPickFor(1);
}
function vbPickFor(team){
  const F=team===0?'active':'active1',K='actKey'+team,me=x=>(x<VB_NET)===(team===0);
  if(team===0&&VB.manual){if(VB.manual.key===VB.rid&&VB.P.includes(VB.manual.p)){VB.active=VB.manual.p;return}VB.manual=null}
  const T=VB.P.filter(p=>p.team===team),b=VB.ball;if(T.length===1){VB[F]=T[0];return}
  if(!VB[F]||!T.includes(VB[F]))VB[F]=T[0];
  if(VB.phase==='serve'&&VB.server&&VB.server.team===team){VB[F]=VB.server;VB[K]='srv';return}
  if(!b||b.held||VB.phase!=='play')return;
  const key=VB.rid+'_'+VB.lastTeam+'_'+VB.phase;if(VB[K]===key)return;VB[K]=key;
  if(VB.lastTeam===team&&VB.lastHit&&VB.lastHit.team===team&&VB.touches<3){VB[F]=T.find(p=>p!==VB.lastHit)||VB[F];return}
  const pr=vbPredict();
  if(pr&&me(pr.x)&&!(VB.lastTeam===team&&VB.touches>=1))VB[F]=T.reduce((a,c)=>Math.abs(c.x-pr.x)<Math.abs(a.x-pr.x)?c:a);
  else if(VB.lastTeam===1-team)VB[F]=T.reduce((a,c)=>Math.abs(c.x-VB_NET)<Math.abs(a.x-VB_NET)?c:a);
}
// dove dovrebbe stare il giocatore attivo (aiuto al movimento se non tocchi la levetta)
function vbAssist(p){
  const b=VB.ball,dir=p.team===0?1:-1,h=p.c.h;if(!b||b.held)return p.x;
  const pr=vbPredict(),mine=pr&&(pr.x<VB_NET)===(p.team===0);
  if(VB.lastTeam===p.team&&VB.touches===2&&mine)return pr.x-dir*h*.32;          // attaccante: dietro la palla per saltarle incontro
  if(mine)return pr.x-dir*h*.12;                                                // ricezione o alzata: sotto la palla
  if(VB.lastTeam!==p.team&&VB.lastTeam>=0&&VB.touches>=1)return VB_NET-dir*62;  // gli avversari attaccano: a muro
  return VB_NET-dir*250;
}
function vbJumpV(p){return p.jump*(1-.12*(p.fat||0))}
function vbHuman(p,ci){
  if(VB.combo&&VB.combo.spiker===p)return vbComboDrive(p);
  ci=ci||0;const team=p.team,oth=1-team,dir=team===0?1:-1,mine=x=>(x<VB_NET)===(team===0);
  // tasti: BAGHER (X), ALZATA (Y), SCHIACCIA (A), SALTO (B o levetta su), SUPER (grilletto)
  const r=vbRaw(ci),bag=r.LP,alz=r.HP||r.SP,spk=r.LK,sup=r.SU;
  // SU + BAGHER = bagher classico: la levetta in alto salta solo se tenuta un attimo senza bagher
  if(r.u&&!bag)p.upT=(p.upT||0)+1;else p.upT=0;if(bag)p.upBag=6;else if(p.upBag>0)p.upBag--;
  const jump=r.JU||(p.upT>=4&&!(p.upBag>0)),muro=r.HK;   // MURO: tasto dedicato (CF / K)
  VB.prevIn=VB.prevIn||[{},{}];const prev=VB.prevIn[ci]||{};VB.prevIn[ci]={bag,alz,spk,sup,jump,muro};
  if(sup&&!prev.sup){if(VB.tm[team]>=100&&!VB.armed[team])vbArm(team);else if(VB.armed[team]===1&&VB.tm[team]>=200&&!VB.solo)vbArm(team);else if(!VB.armed[team])vbPop(p.x,p.y-p.c.h*1.3,'SUPER NON CARICA','#fff',22)}
  const press=bag&&!prev.bag?'bump':alz&&!prev.alz?'set':spk&&!prev.spk?'spike':null;
  if(press){p.act=press;p.hitBuf=14;p.lastQ=undefined;p.bagUp=press==='bump'&&r.u?1:0;p.chg={k:press,f:0,held:true}}
  if(p.chg){const h=p.chg.k==='bump'?bag:p.chg.k==='set'?alz:spk;if(h&&p.chg.held)p.chg.f++;else p.chg.held=false;if(p.chg.f>90)p.chg.f=90}
  if(p.hitBuf>0)p.hitBuf--;
  p.aimIn={f:(dir>0?r.r:r.l)?1:0,b:(dir>0?r.l:r.r)?1:0,d:r.d?1:0};
  // battuta: BAGHER = dal basso · SCHIACCIA = tesa · SCHIACCIA ×2 = float · SU + SCHIACCIA = in salto (al cerchio = MISSILE)
  if(p.state==='serve'){if(p.hitBuf>0){p.hitBuf=0;vbServe(p,p.act==='bump'?'basso':r.u||VB.armed[team]?'salto':'tesa')}return}
  if(p.state==='serveToss'){
    if(spk&&!prev.spk){
      if(p.serveKind==='tesa'&&p.t<16){p.serveKind='float';vbPop(p.x,p.y-p.c.h*1.4,'FLOAT!','#7fd8ff',30);sfx('menu_move',1.4,.5)}
      else if(p.serveKind==='salto'&&p.t>=16&&!p.srvHit)p.srvHit=p.t}
    return}
  if(p.state==='dive'){if(p.hitBuf>0&&vbCanHit(p)){vbHit(p,'bump');p.hitBuf=0}return}
  if(p.state==='roll')return;
  // BAGHER + levetta di lato = tuffo da quella parte
  if(press==='bump'&&p.y>=FLOOR&&!r.u&&(r.l||r.r)&&!vbCanHit(p)){vbDive(p,r.r?1:-1);p.hitBuf=28;p.act='bump';vbPop(p.x,p.y-p.c.h*1.3,'BAGHER!','#7dff9b',22);return}
  if(['spike','set','serveHit'].includes(p.state)&&p.t<10)return;
  const ground=p.y>=FLOOR,b=VB.ball,live=b&&!b.held&&VB.phase==='play';
  let mv=(r.r?1:0)-(r.l?1:0);p.tvx=mv*p.speed;
  // si attacca al terzo tocco, oppure di seconda se la palla è alta vicino a rete
  const second=live&&VB.lastTeam===team&&VB.touches===1&&mine(b.x)&&Math.abs(b.x-VB_NET)<240&&b.y<FLOOR-p.c.h*1.3&&VB.lastHit!==p;
  const attacker=live&&VB.lastTeam===team&&mine(b.x)&&(VB.touches===2||second);
  const doJump=()=>{p.vy=vbJumpV(p);p.y=FLOOR-1;p.state='air';p.t=0;p.fat=Math.min(1,(p.fat||0)+.045);sfx('jump',1,.4);vbMark(p.x,'jump');vbSand(p.x,FLOOR,20,1.1,0)};
  const oppBall=live&&VB.lastTeam===oth&&!mine(b.x);               // attaccano loro: il salto serve solo per il muro
  if(jump&&!prev.jump&&ground&&!['bump','set'].includes(p.state)){
    if(attacker){doJump();p.spikeQ=true;if(second&&VB.touches===1)vbPop(p.x,p.y-p.c.h*1.4,'DI SECONDA!','#ffd23a',26)}
    else if(oppBall){p.blockQ=true;vbPop(p.x,p.y-p.c.h*1.3,'PRONTO A MURO','#7fd8ff',22)}
  }
  // tasto MURO: corre a rete e salta da solo al momento giusto; se l'attaccante è già in volo e sei a rete, salta subito
  const ballThere=live&&!mine(b.x);
  if(muro&&!prev.muro&&ground&&!['bump','set'].includes(p.state)){
    const spNow=VB.P.find(q=>q.team===oth&&q.y<FLOOR-20&&Math.abs(q.x-VB_NET)<360);
    if(live&&spNow&&Math.abs(p.x-VB_NET)<200&&(oppBall||ballThere)){doJump();p.blockQ=false;vbPop(p.x,p.y-p.c.h*1.3,'MURO!','#7fd8ff',26)}
    else if(live&&(oppBall||ballThere)){p.blockQ=true;p.muroKey=true;vbPop(p.x,p.y-p.c.h*1.3,'A RETE PER IL MURO','#7fd8ff',22)}
    else if(attacker){doJump();p.spikeQ=true}
    else vbPop(p.x,p.y-p.c.h*1.3,'MURO: QUANDO ATTACCANO LORO','#cfe8ff',18);
  }
  if(p.blockQ&&ground){
    if(!oppBall&&!(p.muroKey&&ballThere)){p.blockQ=false;p.muroKey=false}
    else{const tx=VB_NET-dir*62;if(!mv&&Math.abs(p.x-tx)>10)p.tvx=Math.sign(tx-p.x)*p.speed;
      const sp=VB.P.find(q=>q.team===oth&&q.y<FLOOR-20&&Math.abs(q.x-VB_NET)<340);
      const now=sp&&Math.hypot(b.x-sp.x,b.y-(sp.y-sp.c.h))<210;
      if(now&&Math.abs(p.x-VB_NET)<210){doJump();p.blockQ=false;p.muroKey=false}}}
  if(ground&&p.hitBuf>0&&p.act==='spike'&&live){
    if(attacker&&b.y<p.y-p.c.h*.95&&Math.abs(p.x-VB_NET)<330){doJump();p.spikeQ=true;p.hitBuf=0}
    else if(VB.lastTeam===oth&&Math.abs(p.x-VB_NET)<190&&!vbCanHit(p)){doJump();p.hitBuf=0;vbPop(p.x,p.y-p.c.h*1.3,'MURO','#7fd8ff',24)}
  }
  const onSand=p.y>=FLOOR;
  if(onSand&&!['bump','set','land'].includes(p.state))p.state=Math.abs(p.tvx)>.3?'walk':'ready';
  if(onSand)p.spikeQ=false;
  let wait=false;if(vbCanHit(p)&&p.hitBuf>1&&!p.spikeQ){const R=vbReach(p),q=Math.hypot(b.x-R.x,b.y-R.y)/(R.r+VB_BR);wait=q>.35&&(p.lastQ===undefined||q<p.lastQ-.005);p.lastQ=q}
  if(p.spikeQ&&!ground&&p.hitBuf<=0&&p.vy<-1.5)wait=true;   // salita: aspetta il punto più alto
  if(!wait&&vbCanHit(p)&&(p.hitBuf>0||p.spikeQ)){
    const air=!ground,nearNet=Math.abs(p.x-VB_NET)<330,high=b.y<p.y-p.c.h*.75;
    if(p.act==='set'&&air&&nearNet&&VB.lastTeam===team&&VB.touches>=1)vbHit(p,'tip');            // ALZATA in volo = pallonetto
    else if((p.spikeQ||p.act==='spike')&&air&&nearNet&&b.y<vbNetTop()+40)vbHit(p,'spike',false);
    else if(p.act==='set'||air){p.badBtn=!high&&!air;vbHit(p,'set')}
    else if(p.act==='bump')vbHit(p,'bump');
    else{p.badBtn=true;vbHit(p,high?'set':'bump')}
    p.hitBuf=0;p.spikeQ=false;p.badBtn=false;
  } else if(!wait&&!vbCanHit(p)&&p.hitBuf>0&&p.act==='bump'&&!p.bagUp&&ground&&live){
    const dx=b.x-p.x;if(b.y>FLOOR-p.c.h*.9&&Math.abs(dx)<p.c.h*1.5&&Math.abs(dx)>p.c.h*.35&&b.vy>0&&mine(b.x)){vbDive(p,Math.sign(dx));p.hitBuf=0}
  }
}
// suggerimento sopra il tuo giocatore: quale tasto premere adesso
function vbHint(A){
  if(VB.rpDraw)return null;A=A||VB.active;
  const b=VB.ball;if(!A||!b||VB.phase!=='play'||b.held)return null;
  const team=A.team,oth=1-team,mine=x=>(x<VB_NET)===(team===0),pr=vbPredict(),pm=pr&&mine(pr.x);
  if(VB.lastTeam===team&&VB.touches===2&&mine(b.x))return A.y<FLOOR?'SCHIACCIA · ALZATA pallonetto':'▲ SALTA E SCHIACCIA!';
  if(VB.lastTeam===team&&VB.touches===1&&pm)return Math.abs(b.x-VB_NET)<240?'ALZATA o ▲ DI SECONDA':'ALZATA!';
  if(VB.lastTeam===oth&&pm&&pr.t<70)return 'BAGHER!';
  if(VB.lastTeam===oth&&!mine(b.x)&&VB.touches>=1&&!A.blockQ)return '▲ SALTA = MURO!';
  if(A.blockQ)return 'MURO PRONTO...';
  return null;
}
// il compagno che non controlli: si piazza bene ma non tocca mai la palla
function vbComboDrive(p){
  const b=VB.ball,dir=p.team===0?1:-1;if(!b||b.held)return;const pr=vbPredict();
  if(p.y>=FLOOR){if(pr){const dx=pr.x-dir*p.c.h*.3-p.x;p.tvx=Math.abs(dx)<6?0:Math.sign(dx)*p.speed*1.2}
    if(!['bump','set','land'].includes(p.state))p.state=Math.abs(p.tvx)>.3?'walk':'ready';
    const f=vbBallAt(18);if(b.vy>0&&Math.abs(f.x-p.x)<p.c.h*.6&&f.y>FLOOR-p.c.h*2.3){p.vy=vbJumpV(p)*1.1;p.y=FLOOR-1;p.state='air';p.t=0;p.spikeQ=true;vbSand(p.x,FLOOR,40,1.6,0)}}
  else{p.tvx=Math.sign(b.x-p.x)*Math.min(p.speed,Math.abs(b.x-p.x)*.2);if(vbCanHit(p)&&Math.abs(p.x-VB_NET)<360){vbHit(p,'spike',true);p.spikeQ=false}}
}
function vbMate(p){
  const b=VB.ball,dir=p.team===0?1:-1,A=(p.team===0?VB.active:VB.active1)||p;
  if(p.state==='serveToss'||p.state==='dive'||p.state==='serve')return;
  let tx;
  if(!b||b.held)tx=VB_NET-dir*(p.slot===0?440:250);
  else{const pr=vbPredict(),mine=pr&&(pr.x<VB_NET)===(p.team===0);
    if(mine&&VB.lastTeam!==p.team)tx=Math.abs(A.x-VB_NET)>200?VB_NET-dir*p.c.h*.55:VB_NET-dir*330; // l'altro riceve: io vado ad alzare
    else if(VB.lastTeam===p.team)tx=VB_NET-dir*320;                                               // dopo il mio tocco mi preparo
    else tx=Math.abs(A.x-VB_NET)<200?VB_NET-dir*380:VB_NET-dir*150}
  tx=p.team===0?Math.max(VB_L+20,Math.min(VB_NET-34,tx)):Math.min(VB_R-20,Math.max(VB_NET+34,tx));
  const dx=tx-p.x;p.tvx=Math.abs(dx)<6?0:Math.sign(dx)*p.speed*Math.min(1,Math.abs(dx)/30+.25);
  if(p.y>=FLOOR&&!['bump','set','land'].includes(p.state))p.state=Math.abs(p.tvx)>.3?'walk':'ready';
}
function vbDive(p,d){const b=VB.ball,far=b&&!b.held&&Math.abs(b.x-p.x)>p.c.h*.75&&p.anim!==false&&ANIM[p.c.id]&&ANIM[p.c.id].vbT;vbSand(p.x,FLOOR,8,.7,-d);p.face=d;p.state='dive';p.lunge=far?0:1;p.t=0;p.vx=d*p.speed*(far?2.5:1.9);p.vy=far?-3.5:0;if(far){p.y=FLOOR-1;if(p.willHit!==false)vbPop(p.x,p.y-p.c.h*1.3,'TUFFO!','#7dff9b',22)}sfx('dash',1.1,.5);addDust(vbW(p.x),FLOOR,.5)}
// punto delle mani nella posa "pronto": la palla appoggiata sui palmi
function vbHand(p){
  const d=ANIM[p.c.id]&&ANIM[p.c.id].vbA&&ANIM[p.c.id].vbA[0],im=IMG.anim[p.c.id]&&IMG.anim[p.c.id].vbA&&IMG.anim[p.c.id].vbA[0];
  if(!d||!im||d.hx===undefined)return {x:p.x+p.face*p.c.h*.18,y:p.y-p.c.h*.6};
  const k=charScale(p)*d.k,w=im.width*k,h=im.height*k,bob=p.state==='serve'?Math.sin(VB.pt*.12)*2:0;
  return {x:p.x+p.face*(d.hx*w-VB_BR*.55),y:p.y-d.hy*h-VB_BR*.75+bob};
}
// tipi di battuta: basso (sicura), tesa, float (balla), salto (potente; colpita al cerchio = MISSILE)
function vbServe(p,kind){
  if(kind===true)kind='salto';else if(!kind)kind='tesa';
  const jumpServe=kind==='salto';p.serveKind=kind;p.srvHit=0;
  p.state='serveToss';p.t=0;VB.ball.held=false;VB.ball.g=VB_G;{const T=jumpServe?30:26,hp=jumpServe?{x:p.x+p.face*p.c.h*.15,y:p.y-p.c.h*1.65}:vbHandTop(p,'vbB',1),b=VB.ball;b.vx=(hp.x-b.x)/T;b.vy=(hp.y-b.y-.5*VB_G*T*T)/T}VB.ball.spin=.1;p.jumpServe=jumpServe;
}
function vbSrvHuman(p){return !window.DIAG&&(p.team===0||VB.vs)}
function vbCpu(p){
  if(VB.combo&&VB.combo.spiker===p)return vbComboDrive(p);
  const b=VB.ball,P=VB.P,dir=p.team===0?1:-1,mine=x=>(x<VB_NET)===(p.team===0),mate=P.find(q=>q.team===p.team&&q!==p);
  const lv=APP.diff==='easy'?0:APP.diff==='hard'||APP.diff==='expert'||APP.diff==='master'?2:1,bo=VB.boost||0,skill=[.8,.9,.97][lv],react=Math.max(2,[16,9,4][lv]-bo*3),errP=[.12,.05,.02][lv]*(1-bo*.3);
  if(VB.tm[p.team]>=100&&!VB.armed[p.team]&&VB.phase==='play'&&(VB.tm[p.team]>=200||Math.random()<.4)&&Math.random()<.02)vbArm(p.team);
  if(p.state==='serve'){p.wait=(p.wait||0)+1;if(p.wait>38){p.wait=0;{const r=Math.random();vbServe(p,VB.armed[p.team]?'salto':r<.42?'salto':r<.68?'float':r<.9?'tesa':'basso')}}return}
  if(p.state==='serveToss')return;
  if(['spike','set','serveHit','dive'].includes(p.state)&&p.t<12||p.state==='roll')return;
  const ground=p.y>=FLOOR;let tx=p.x;
  const pred=b&&!b.held&&VB.phase==='play'?vbPredict():null;
  const comingHere=pred&&mine(pred.x);
  // chi prende la palla: il più vicino al punto di caduta; l'altro va a rete
  let role='base';
  if(comingHere){
    if(VB.lastHit===mate)role='recv';
    else{const key=VB.rid+'_'+p.team;if(VB['rk'+p.team]!==key){VB['rk'+p.team]=key;const me=Math.abs(pred.x-p.x),him=mate?Math.abs(pred.x-mate.x):999;VB['rp'+p.team]=me<=him?p:mate}
      role=VB['rp'+p.team]===p?'recv':'net'}}
  if(VB.lastTeam===p.team&&VB.lastHit!==p)role=VB.touches===1?(comingHere?'recv':role):VB.touches>=2?'spiker':role;
  // gli avversari costruiscono l'attacco: il più vicino a rete va a murare, l'altro difende in fondo
  const oppAttack=b&&!b.held&&VB.phase==='play'&&!mine(b.x)&&VB.lastTeam!==p.team&&VB.lastTeam>=0&&VB.touches>=1&&!comingHere;
  if(VB.solo){role=comingHere?(VB.lastTeam===p.team&&VB.touches>=2?'spiker':'recv'):'base';if(role==='recv'&&VB.lastTeam===p.team&&VB.touches===2)role='spiker'}
  else if(oppAttack){const meN=Math.abs(p.x-VB_NET),hisN=mate?Math.abs(mate.x-VB_NET):999;role=meN<=hisN?'block':'deep'}
  if(role==='recv')tx=pred.x-dir*p.c.h*.12;
  else if(role==='spiker'||role==='net')tx=VB_NET-dir*(p.c.h*.55);
  else if(role==='block')tx=VB_NET-dir*58;
  else if(role==='deep')tx=VB_NET-dir*360;
  else tx=vbHome(p);
  // il ricevitore insegue la palla anche se ha già toccato il compagno
  if(role==='spiker'&&b&&!b.held&&mine(b.x)){const f=vbPredict();if(f)tx=f.x-dir*p.c.h*(Math.abs(f.x-VB_NET)<p.c.h*1.3?.28:.1)}
  if(VB.lastHit===p&&VB.lastTeam===p.team&&VB.touches<3&&!VB.solo)tx=VB_NET-dir*330;  // ho alzato o ricevuto: lascio spazio all'attaccante e vado a coprire
  tx=Math.max(VB_L+20,Math.min(VB_R-20,tx));if(p.team===0)tx=Math.min(tx,VB_NET-34);else tx=Math.max(tx,VB_NET+34);
  // riflessi: appena la palla cambia direzione ci mette un attimo a reagire
  if(VB.hitT<react+(VB.spiked?7:0)&&VB.lastTeam!==p.team&&p.tx!==undefined)tx=p.tx;p.tx=tx;
  const dx=tx-p.x;p.tvx=Math.abs(dx)<6?0:Math.sign(dx)*p.speed*1.12*Math.min(1,Math.abs(dx)/30+.25);
  if(ground&&!['bump','set','land'].includes(p.state))p.state=Math.abs(p.tvx)>.1?'walk':'ready';
  // muro: salta quando l'attaccante avversario salta
  if(role==='block'&&ground&&Math.abs(p.x-VB_NET)<110){
    if(p.blockRoll!==VB.rid){p.blockRoll=VB.rid;p.willBlock=Math.random()<Math.min(.9,skill*.7+(VB.boost||0)*.06)}
    const att=P.find(q=>q.team!==p.team&&q.y<FLOOR-30&&Math.abs(q.x-VB_NET)<300&&q.vy>-4);
    if(att&&p.willBlock&&Math.abs(b.x-VB_NET)<260&&b.y<vbNetTop()){p.vy=vbJumpV(p)*.92;p.y=FLOOR-1;p.state='air';p.t=0;p.willBlock=false;vbSand(p.x,FLOOR,18,1,0)}
  }
  // attacco di seconda: il computer ogni tanto sorprende
  if(ground&&b&&!b.held&&VB.lastTeam===p.team&&VB.touches===1&&VB.lastHit!==p&&mine(b.x)&&Math.abs(b.x-VB_NET)<220&&b.y<FLOOR-p.c.h*1.4){
    if(p.secRoll!==VB.rid){p.secRoll=VB.rid;p.secGo=Math.random()<.1+(VB.boost||0)*.04}
    if(p.secGo){const f=vbBallAt(14);if(Math.abs(f.x-p.x)<p.c.h*.55&&f.y<FLOOR-p.c.h*1.2){p.vy=vbJumpV(p);p.y=FLOOR-1;p.state='air';p.t=0;p.secGo=false;vbSand(p.x,FLOOR,18,1,0);vbPop(p.x,p.y-p.c.h*1.4,'DI SECONDA!','#ff9b5a',24)}}}
  // salto per schiacciare
  if(ground&&role==='spiker'&&b&&!b.held&&b.vy>-2&&mine(b.x)){
    const fr=16,f=vbBallAt(fr);if(Math.abs(f.x-p.x)<p.c.h*.5&&f.y<FLOOR-p.c.h*1.2&&f.y>FLOOR-p.c.h*2.2){p.vy=vbJumpV(p);p.fat=Math.min(1,(p.fat||0)+.045);p.y=FLOOR-1;p.state='air';p.t=0;vbMark(p.x,'jump');vbSand(p.x,FLOOR,20,1.1,0)}}
  // una sola "decisione" per ogni palla in arrivo: le schiacciate sono difficili da prendere
  if(p.rollId!==VB.rid){p.rollId=VB.rid;p.willHit=VB.spcGrade==='perf'?false:VB.spiked===2?Math.random()<.12+lv*.04:VB.spiked===1?Math.random()<Math.min(.9,([.4,.52,.62][lv])*(1+bo*.15)*(.8+vbSt(p,2)*.04)*({perf:.45,good:.85,weak:1.9}[VB.spkQ]||1)):true;p.cpuShank=Math.random()<(VB.spiked===1?.25:VB.ball&&VB.ball.float>1&&VB.touches===0?.2:errP)}
  // schiacciata che non riesce a prendere: si tuffa lo stesso, ma non ci arriva
  if(!p.willHit&&VB.spiked&&ground&&b&&!b.held&&mine(b.x)&&b.vy>0&&b.y>FLOOR-p.c.h*1.1&&Math.abs(b.x-p.x)<p.c.h*1.6&&Math.abs(b.x-p.x)>p.c.h*.2&&p.state!=='dive'){vbDive(p,Math.sign(b.x-p.x));return}
  const incoming=VB.lastTeam!==p.team;
  if(vbCanHit(p)&&p.willHit&&!(incoming&&role==='net'&&Math.abs(b.x-p.x)>p.c.h*.25)){
    const air=!ground,nearNet=Math.abs(p.x-VB_NET)<330;
    if(air&&nearNet&&b.y<vbNetTop()+30&&(p.vy>-3||Math.hypot(b.x-vbReach(p).x,b.y-vbReach(p).y)>vbReach(p).r*.8))vbHit(p,'spike',false);
    else if(air&&nearNet&&b.y<vbNetTop()+30){}
    else if(VB.touches===1&&VB.lastTeam===p.team&&b.y<p.y-p.c.h*.7)vbHit(p,'set');

    else vbHit(p,'bump');
  } else if(ground&&comingHere&&role==='recv'&&b.vy>0&&pred&&pred.t<9&&Math.abs(pred.x-p.x)>p.c.h*.3+p.speed*pred.t&&Math.abs(pred.x-p.x)<p.c.h*1.5){
    vbDive(p,Math.sign(b.x-p.x));
  }
}
// ---- passo di simulazione -------------------------------------
function vbFxStep(){
  for(const s of G.sparks)s.t++;G.sparks=G.sparks.filter(s=>s.t<s.life);
  if(G.shake>0)G.shake=Math.max(0,G.shake-.8);if(G.flash>0)G.flash--;if(G.bannerT>0){G.bannerT--;G.bannerAge++}
  for(const s of VBFX){s.t++;s.x+=s.vx;s.y+=s.vy;s.vy+=.4}for(let i=VBFX.length-1;i>=0;i--)if(VBFX[i].t>VBFX[i].life)VBFX.splice(i,1);
  for(const m of VB.marks)m.t++;VB.marks=VB.marks.filter(m=>m.t<900||m.kind==='crater'||m.kind==='trench');if(VB.marks.length>160)VB.marks.splice(0,VB.marks.length-160);
  for(const o of VB.pops)o.t++;VB.pops=VB.pops.filter(o=>o.t<60);
  if(VB.call&&++VB.call.t>75)VB.call=null;
  if(VB.conf){for(const c of VB.conf){c.t++;c.x+=c.vx+Math.sin((c.t+c.r*20)*.08)*1.2;c.y+=c.vy;c.r+=c.vr}VB.conf=VB.conf.filter(c=>c.y<H+20)}
  if(VB.flashes){for(const f of VB.flashes)f.t++;VB.flashes=VB.flashes.filter(f=>f.t<10)}
  if(VB.ola>0&&typeof CROWD!=='undefined'){VB.ola--;const i=Math.floor((150-VB.ola)/14);if(i<6)CROWD.cheer[i]=Math.max(CROWD.cheer[i],24)}
  if(VB.phase==='play'&&VB.rally>=6&&G.frame%40===0&&typeof crowdHype==='function')crowdHype(45);
  if(VB.fire){for(const f of VB.fire){f.t++;f.x+=f.vx;f.y+=f.vy;f.vy-=.05}VB.fire=VB.fire.filter(f=>f.t<f.life)}
  if(VB.cone&&++VB.cone.t>12)VB.cone=null;if(VB.shot)VB.shot.t++;if(VB.fin)VB.fin.t++;
  if(VB.sigP){for(const q of VB.sigP){q.t++;q.x+=q.vx;q.y+=q.vy;q.vy+=q.st==='gold'?.25:q.st==='water'?.4:.05;q.vx*=.95}VB.sigP=VB.sigP.filter(q=>q.t<q.life)}
  if(VB.claw&&++VB.claw.t>30)VB.claw=null;if(VB.bolt&&++VB.bolt.t>14)VB.bolt=null;
  // scia firmata mentre la palla vola
  {const b=VB.ball,g=VB.sig;if(g&&b&&!b.held&&VB.spiked&&VB.phase==='play'){g.t++;const S=VB.sigP||(VB.sigP=[]);
    const add=(o)=>S.push(Object.assign({x:b.x,y:b.y,vx:0,vy:0,t:0,life:22,c:g.c1,sz:4,st:g.st},o));
    if(g.st==='water')for(let i=0;i<3;i++)add({vx:(Math.random()-.5)*4,vy:-Math.random()*4,c:Math.random()<.5?g.c1:g.c2,sz:3+Math.random()*3,life:26});
    else if(g.st==='gold')for(let i=0;i<2;i++)add({vx:(Math.random()-.5)*5,vy:-Math.random()*3,c:Math.random()<.6?g.c1:g.c2,sz:3+Math.random()*3,life:30,star:1});
    else if(g.st==='sun'||g.st==='heavy')for(let i=0;i<3;i++)add({vx:(Math.random()-.5)*3,vy:-1-Math.random()*2,c:Math.random()<.5?g.c1:g.c2,sz:5+Math.random()*6,life:18});
    else if(g.st==='iron')for(let i=0;i<2;i++)add({vx:(Math.random()-.5)*10,vy:(Math.random()-.5)*10,c:'#fff',sz:2,life:12,line:1});
    else if(g.st==='sound'&&g.t%5===0)VB.rings.push({x:b.x,y:b.y,t:6,col:g.t%10?g.c1:g.c2});
    else if(g.st==='quake')add({vx:(Math.random()-.5)*2,vy:Math.random()*2,c:'#7a5230',sz:4+Math.random()*4,life:20});}}
  if(VB.sand){for(const g of VB.sand){g.t++;if(g.wind){g.x+=g.vx;g.y+=Math.sin((g.t+g.x)*.05)*.6;if(g.x>W+20||g.x<-20)g.t=g.life}else if(!g.rest){g.x+=g.vx;g.y+=g.vy;g.vy+=.38;g.vx*=.985;if(g.y>=FLOOR+8+((g.x*7)%14)){g.rest=1;g.vy=0}}}VB.sand=VB.sand.filter(g=>g.t<g.life)}
  // vento: qualche granello che attraversa il campo
  if(VB.on&&Math.random()<(typeof fxLite==='function'&&fxLite()?.08:.3)*(1+Math.abs(VB.wind||0)*60)){const wd=(VB.wind||0)<0?-1:1;(VB.sand||(VB.sand=[])).push({x:wd>0?-10:W+10,y:FLOOR-10-Math.random()*120,vx:wd*(3+Math.random()*3+Math.abs(VB.wind||0)*200),vy:-.4,t:0,life:300,sz:1.2,c:'rgba(240,220,170,.7)',rest:0,wind:1})}for(const r of VB.rings)r.t++;VB.rings=VB.rings.filter(r=>r.t<24);
  if(VB.summon&&++VB.summon.t>150)VB.summon=null;
  if(VB.cut&&++VB.cut.t>(VB.cut.duo?64:50))VB.cut=null;
  vbSpecialStep();
  if(VB.spcFx&&VB.ball){const f=VB.spcFx;f.t++;if(!VB.ball.held&&VB.phase==='play'){f.pts.push({x:VB.ball.x,y:VB.ball.y});if(f.pts.length>26)f.pts.shift()}else if(f.pts.length)f.pts.shift();if(f.t>240&&!f.pts.length)VB.spcFx=null}
  if(VB.pcut&&++VB.pcut.t>90)VB.pcut=null;
  for(const p of VB.P)if(p.glow>0)p.glow--;
  try{vfxStep();crowdStep();afxStep();ambientStep();weatherStep()}catch(e){}
}
function vbStep(){
  G.frame++;
  if(VB.net&&!NET.host&&vbNetGuest()){vbFxStep();return}
  vbFxStep();
  if(VB.freeze>0){VB.freeze--;return}
  if(typeof vbBoxStep==='function')vbBoxStep();           // stacco della super
  if(VB.hs>0){VB.hs--;return}                   // hitstop come nel picchiaduro
  if(VB.bt>0){VB.bt--;if(VB.bt%2)return}       // un attimo di rallentatore prima della schiacciata
  if(VB.slow>0){VB.slow--;if(VB.slow%3)return}  // rallentatore sul punto finale
  if(VB.phase==='replay'){VB.rpI+=.5;const r=vbRawAny(),any=r.LP||r.HP||r.LK||r.SU;
    if(VB.rpI>=VB.rpF.length-1||(VB.rpI>20&&any&&!VB.rpPrev&&!VB.recording)){vbLoad(VB.rpEnd);const bk=VB.rpBack;VB.rpBack=null;VB.phase=bk?bk.phase:'point';VB.pt=bk?bk.pt:70;VB.rpPrev=any;if(VB.recording)vbRecordStop();return}
    vbLoad(VB.rpF[Math.floor(VB.rpI)]);VB.rpPrev=any;return}
  const P=VB.P,b=VB.ball;VB.pt++;VB.hitT++;vbPickActive();
  if(VB.phase==='kwait'){for(const p of P){p.t++;p.state=p.team===0?'sad':'ready'}
    const K=APP.vbK,r=rawFor(0),any=r.LP||r.HP||r.LK||r.SU,need=K.log.length*28+80;
    if(VB.pt>need||(VB.pt>40&&any&&!VB.kwPrev)){
      if(K.champ!==undefined){VB.phase='over';VB.pt=150;VB.winner=1;sfx('ko',1,.8);setTimeout(()=>playMusic('sconfitta',true),400)}
      else{vbSetRight(K.teams[K.onR]);VB.serveTeam=0;vbSetupServe();vbCall('TOCCA A VOI!','#7dff9b')}}
    VB.kwPrev=any;return}
  if(VB.phase==='intro'){
    for(const p of P){p.t++;p.state='ready'}
    const r=vbRawAny(),any=r.LP||r.HP||r.LK||r.HK||r.SP||r.SU;
    if(VB.pt>160||(VB.pt>40&&any&&!VB.introPrev)){VB.introPrev=true;vbBanner(VB.kotc?'KING OF THE COURT':APP.vbTour?['QUARTI DI FINALE','SEMIFINALE','FINALE'][APP.vbTour.round]:VB.solo?'1 VS 1':'BEACH VOLLEY',VB.kotc?'SOLO IL RE FA PUNTI · A '+APP.vbK.target:'PRIMO A '+VB.win,110);vbCall(VB.wind?'C\'È VENTO!':APP.vbTour?['QUARTI!','SEMIFINALE!','FINALE!'][APP.vbTour.round]:'SI GIOCA!',VB.wind?'#cfefff':'#ffd23a');vbSetupServe()}
    VB.introPrev=any;return;
  }
  if(VB.phase==='over'&&!VB.ended){VB.ended=1;vbMatchEnd()}
  if(VB.phase==='point'||VB.phase==='over'){
    for(const p of P){p.t++;p.vx*=.85;p.x+=p.vx;if(p.y<FLOOR||p.vy<0){p.y+=p.vy;p.vy+=.75;if(p.y>=FLOOR){p.y=FLOOR;p.vy=0}}
      if(p.state==='flip'){if(p.y>=FLOOR&&p.t>4){p.state='cheer';p.t=0;vbSand(p.x,FLOOR,26,1.2,0);G.shake=Math.max(G.shake,5)}continue}
      if(p.flipQ&&p.y>=FLOOR&&p.t>8&&p.state!=='dive'){p.flipQ=false;p.vy=-14.5;p.y=FLOOR-1;p.state='flip';p.t=0;p.vx=-p.face*1.5;vbSand(p.x,FLOOR,22,1.1,0);sfx('jump',1.1,.5);continue}
      if(p.y>=FLOOR&&p.t>14&&p.state!=='dive'||p.state==='dive'&&p.t>40){const win=p.team===(VB.phase==='over'?VB.winner:VB.ptTeam);p.state=win?'cheer':'sad'}}
    if(b)vbBallPhys(b,true);
    if(VB.phase==='point'&&VB.pt===52&&VB.rpPending&&!VB.ended){VB.rpPending=false;VB.replays=(VB.replays||0)+1;VB.rpEnd=vbSnap();VB.rpF=VB.rec.slice(-100);VB.rpI=0;VB.phase='replay';sfx('whoosh',.6,.7);return}
    if(VB.phase==='point'&&VB.pt>(VB.net?112:VB.fin?96:VB.slowUsed?80:62)){if(VB.kotc)vbKotcNext();else vbSetupServe()}
    if(VB.phase==='over'){
      if(VB.pt===40){for(const p of P)if(p.team===VB.winner&&typeof summonFx==='function'){try{summonFx({c:p.c,x:vbW(p.x),y:p.y,sz:p.sz,face:p.face,side:p.team,z:0},3)}catch(e){}}}
      const r=vbRawAny(),any=r.LP||r.HP||r.LK||r.HK||r.SP;
      if(VB.pt===200&&!window.DIAG)vbShareButton();
      if(VB.pt>480||(VB.pt>220&&any&&!VB.endPrev))vbAfterMatch();VB.endPrev=any;
    }
    return;
  }
  for(const p of P){
    p.t++;if(p.cool>0)p.cool--;
    if(window.DIAG)vbCpu(p);
    else if(p.team===0)(VB.coop?vbHuman(p,p.slot):p===VB.active?vbHuman(p,0):vbMate(p));
    else if(VB.vs)(p===VB.active1?vbHuman(p,1):vbMate(p));
    else vbCpu(p);
    // lancio della battuta e colpo
    if(p.state==='serveToss'){p.tvx=p.vx=0;if(p.jumpServe&&p.t===14){p.vy=vbJumpV(p)*.85;p.y=FLOOR-1}
      const hm=vbSrvHuman(p)&&p.jumpServe,hitNow=p.jumpServe?(hm?(p.srvHit&&p.t>=Math.min(30,p.srvHit+1)||p.t>=42):p.t>=30):p.t>=26;
      if(hm&&p.t===16&&!p.srvHit)vbPop(p.x,p.y-p.c.h*1.9,'SCHIACCIA AL CERCHIO!','#ffd23a',22);
      if(hitNow&&p.jumpServe){const d=Math.abs((p.srvHit||(hm?42:30))-30);p.srvGrade=hm?(d<=2?'missile':d<=7?'salto':'debole'):(Math.random()<[.06,.12,.22][APP.diff==='easy'?0:APP.diff==='hard'?2:1]+(VB.boost||0)*.05?'missile':'salto')}
      if(hitNow&&b.held===false&&VB.phase==='serve'){VB.phase='play';p.state='serveHit';p.t=0;const hp=p.jumpServe?vbHandTop(p,'vbF',1):vbHandTop(p,'vbB',1);b.x=hp.x+p.face*6;b.y=hp.y;vbHit(p,'serve',p.jumpServe);b.sq=8;b.sqA=Math.atan2(b.vy,b.vx);addSpark(vbW(b.x),b.y,p.jumpServe?'heavy':'light');sfx('punch_h2',1.1,.6);VB.hs=Math.max(VB.hs,p.jumpServe?5:3)}}
    const ground=p.y>=FLOOR;
    if(p.state==='dive'&&p.lunge){if(ground)p.vx*=.84;if(p.t>18&&ground){p.state='ready';p.lunge=0;p.t=0}}
    else if(p.state==='dive'){if(ground){p.vx*=.9;if(p.t%4===0&&Math.abs(p.vx)>1)addDust(vbW(p.x),FLOOR,.4)}if(p.t>30&&ground){p.state='roll';p.t=0;p.vx=p.face*(ANIM[p.c.id]&&ANIM[p.c.id].vbT?.4:2.5);vbSand(p.x,FLOOR,14,.8,p.face)}}
    else if(p.state==='roll'){p.vx*=.93;if(p.t>18){p.state='ready';p.vx=p.tvx=0}}
    else if(!['serveToss'].includes(p.state)){ // sulla sabbia si accelera e si frena, non si scatta da fermi
      const acc=ground?.32:.06;p.vx+=(p.tvx*(1-.18*(p.fat||0))-p.vx)*acc;
    }
    if(p.state==='land'&&p.t>7)p.state='ready';
    // stanchezza: si accumula correndo, saltando e tuffandosi; si recupera piano
    p.fat=Math.max(0,Math.min(1,(p.fat||0)+(Math.abs(p.vx)>p.speed*.75?.0009:-.00035)+(p.state==='dive'&&p.t===1?.07:0)));
    if(p.fat>.45&&G.frame%Math.round(26-p.fat*14)===0&&VB.sigP)VB.sigP.push({x:p.x+p.face*10,y:p.y-p.c.h*.95,vx:(Math.random()-.5)*2,vy:-1.5,t:0,life:30,c:'#bfe8ff',sz:3,st:'water'});  // gocce di sudore
    if(p.fat>.75&&!p.tiredSaid&&(p.team===0||VB.vs)){p.tiredSaid=1;vbPop(p.x,p.y-p.c.h*1.35,'STANCO!','#bfe8ff',24)}
    if((p.state==='bump'||p.state==='set')&&p.t>16&&p.y>=FLOOR)p.state='ready';   // dopo il tocco si torna pronti
    p.x+=p.vx;
    if(ground&&Math.abs(p.vx)>1.2){p.step+=Math.abs(p.vx);if(p.step>46){p.step=0;vbMark(p.x,'foot',p.sz);vbSand(p.x-Math.sign(p.vx)*20,FLOOR,Math.abs(p.vx)>p.speed*.6?7:3,.7,-Math.sign(p.vx))}}
    {const hang=p.spikeQ&&p.state==='air'&&Math.abs(p.vy)<2.6&&(p.hang||0)<16;if(hang){p.hang=(p.hang||0)+1;if(p.hang===1&&p.team===vbMyTeam()&&!window.DIAG)vbSand(p.x,p.y-p.c.h*.2,6,.5,0)}if(p.y>=FLOOR)p.hang=0;
    if(p.y<FLOOR||p.vy<0){p.y+=p.vy;p.vy+=hang?.2:.75;if(p.y>=FLOOR){p.y=FLOOR;p.vy=0;
      if(p.state==='dive'&&!p.lunge){addDust(vbW(p.x+p.face*p.c.h*.4),FLOOR,1);vbSand(p.x+p.face*p.c.h*.4,FLOOR,40,1.4,p.face);vbMark(p.x+p.face*p.c.h*.3,'trench',p.sz);G.shake=Math.max(G.shake,4);sfx('land',1,.5)}
      else{if(['air','spike','serveHit','block'].includes(p.state)){p.state='land';p.t=0}sfx('land',1,.25);addDust(vbW(p.x),FLOOR,.5);vbMark(p.x,'jump',p.sz);vbSand(p.x,FLOOR,16,.9,0)}}}}
    // ogni squadra resta nel suo campo
    if(p.team===0)p.x=Math.max(VB_L-20,Math.min(VB_NET-30,p.x));else p.x=Math.max(VB_NET+30,Math.min(VB_R+20,p.x));
    if(p.state!=='dive'&&b&&!b.held&&Math.abs(b.x-p.x)>20&&p.state!=='serveToss')p.face=p.team===0?1:-1;
  }
  if(!b)return;
  if(b.held){const h=vbHand(VB.server);b.x=h.x;b.y=h.y;return}
  vbBallPhys(b,false);
  if(VB.phase!=='play'&&VB.phase!=='serve')return;
  vbBlockCheck();
  if(VB.phase==='play'){(VB.rec||(VB.rec=[])).push(vbSnap());if(VB.rec.length>110)VB.rec.shift()}
  // telecamera: si avvicina all'attaccante in volo, poi segue la palla schiacciata
  {const att=P.find(p=>p.y<FLOOR-25&&VB.lastTeam===p.team&&VB.touches===2&&Math.abs(p.x-VB_NET)<340&&(b.x<VB_NET)===(p.team===0));
   if(att){VB.cam={k:1.32,x:(att.x+b.x)/2,y:Math.min(att.y-att.c.h*.8,b.y)+90,att};
     if(VB.btRid!==VB.rid&&Math.hypot(b.x-att.x,b.y-(att.y-att.c.h))<240){VB.btRid=VB.rid;VB.bt=14}}
   else if(VB.spiked&&!VB.superBall)VB.cam={k:1.12,x:b.x,y:Math.max(b.y,FLOOR-300)+60};
   else VB.cam=null}
  if(VB.touches>3){vbPoint(VB.lastTeam===0?1:0,'4 TOCCHI!')}
}
function vbBallPhys(b,dead){
  if(b.setGuard&&!b.held){const side=b.setGuard===1?-1:1,lim=VB_NET+side*(VB_BR+10);if(side<0?b.x+b.vx>lim:b.x+b.vx<lim){b.x=lim;b.vx=-b.vx*.25}}
  b.x+=b.vx;b.y+=b.vy;b.vy+=b.g||VB_G;if(!dead)b.vx+=VB.wind||0;b.rot+=b.spin+b.vx*.01;if(b.sq>0)b.sq--;if(b.str>0)b.str--;
  {const spd=Math.hypot(b.vx,b.vy),hot=VB.rally>=8?Math.min(1,(VB.rally-7)/6):0;b.hot=hot;
   if(!dead&&(spd>14||VB.superBall||hot>.3||VB.onFire>=0&&VB.lastTeam===VB.onFire&&VB.spiked)){const F=VB.fire||(VB.fire=[]),n=VB.superBall?4:spd>14?2:1;
     for(let i=0;i<n;i++)F.push({x:b.x+(Math.random()-.5)*10,y:b.y+(Math.random()-.5)*10,vx:-b.vx*.15+(Math.random()-.5)*1.5,vy:-b.vy*.15-Math.random()*1.2,t:0,life:14+Math.random()*10,sz:VB_BR*(.5+Math.random()*.5)});
     if(F.length>160)F.splice(0,F.length-160)}
   if(!dead&&spd>12){const Gh=VB.ghost||(VB.ghost=[]);Gh.push({x:b.x,y:b.y,vx:b.vx,vy:b.vy,rot:b.rot,sq:0,held:false,str:b.str});if(Gh.length>6)Gh.shift()}else if(VB.ghost&&VB.ghost.length)VB.ghost.shift();
   if(hot>=.99&&!VB.hotCalled&&!dead){VB.hotCalled=1;vbCall('PALLA ROVENTE!','#ff5a1a')}}
  if(b.float&&!dead){b.x+=Math.sin(VB.pt*.31)*.55*b.float;b.y+=Math.sin(VB.pt*.47+1)*.35*(b.float-1)}
  if(b.missile&&!dead&&VB.fire){for(let i=0;i<3;i++)VB.fire.push({x:b.x+(Math.random()-.5)*8,y:b.y+(Math.random()-.5)*8,vx:-b.vx*.25+(Math.random()-.5)*2,vy:-b.vy*.25-Math.random(),t:0,life:16+Math.random()*10,sz:VB_BR*(.6+Math.random()*.5)})}
  if(b.cut&&!dead&&VB.spiked)b.vy+=.08;   // la tagliata scende più in fretta  // la float "balla" in aria
  if(VB.tapeT>0)VB.tapeT--;
  const fast=VB.superBall||Math.hypot(b.vx,b.vy)>13;
  if(fast&&!dead){VB.trail.push({x:b.x,y:b.y});if(VB.trail.length>14)VB.trail.shift()}else if(VB.trail.length)VB.trail.shift();
  // rete
  const nt=vbNetTop();
  if(Math.abs(b.x-VB_NET)<VB_BR+5&&b.y>nt-4){
    if(b.y<nt+12){if(!(VB.tapeT>0)){VB.netDmg=Math.min(1,(VB.netDmg||0)+.04);sfx('block',.8,.5);if(!dead)vbPop(VB_NET,nt-40,'NASTRO!','#fff',24)}VB.tapeT=12;VB.netWave=1.4;
      // il nastro non trattiene mai la palla: la fa cadere da una parte o dall'altra
      const side=Math.sign(b.vx)||(Math.random()<.5?-1:1);b.vy=-Math.max(2.5,Math.abs(b.vy)*.45);b.vx=side*Math.max(1.6,Math.abs(b.vx)*.55);b.x=VB_NET+side*(VB_BR+6)}   // nastro: sobbalza
    else{b.vx=-b.vx*.45;b.x=VB_NET+Math.sign(b.x-VB_NET||1)*(VB_BR+6);sfx('block',.6,.6)}
  }
  if(dead){ // dopo il punto: rimbalza sulla sabbia e si ferma
    if(b.y>=FLOOR-VB_BR){b.y=FLOOR-VB_BR;if(Math.abs(b.vy)>2.5){b.vy=-Math.abs(b.vy)*.28;b.vx*=.55}else{b.vy=0;b.vx*=.85;b.g=0}b.spin*=.8}
    return;
  }
  if(b.x<-40||b.x>W+40){vbPoint(VB.lastTeam===0?1:0,'FUORI!');return}
  if(b.y>=FLOOR-VB_BR){
    b.y=FLOOR-VB_BR;const sup=VB.superBall;b.sq=8;b.sqA=Math.PI/2;
    if(!dead&&VB.spiked&&!(VB.spcFx&&VB.spcFx.team===VB.lastTeam))VB.crater={x:b.x,t:0,s:VB.superBall?.85:VB.spkQ==='perf'?.7:.5};
    if(!dead&&VB.spcFx&&VB.spcFx.team===VB.lastTeam){VB.crater={x:b.x,t:0,s:1};if(VB.spcGrade==='perf')VB.crack={x:b.x,t:0};G.shake=Math.max(G.shake,26);sfx('explode',.45,1)}
    if(!dead&&VB.lastHit&&(sup||VB.spiked&&VB.spkQ==='perf'))VB.sigImp={id:VB.lastHit.c.id,x:b.x,y:FLOOR-60,t:0,size:sup?420:300};
    addDust(vbW(b.x),FLOOR,sup?2:1.1);vfxRing(vbW(b.x),sup?'#ff7a2a':'#e9d6a3',sup,0);if(sup)vfxBoom(vbW(b.x),FLOOR,'dust',300,0);else vfxBoom(vbW(b.x),FLOOR,'dust',150,0);
    if(VB.sig&&VB.spiked&&!sup&&(VB.sig.st==='quake'||VB.sig.st==='heavy')){G.shake=Math.max(G.shake,22);vbSand(b.x,FLOOR,120,2.4,0);VB.rings.push({x:b.x,y:FLOOR,t:0,col:VB.sig.c1,big:1})}
    vbMark(b.x,'crater',sup?1.8:1);VB.dirt=Math.min(1,VB.dirt+.02);
    if(sup||VB.spiked){const n=sup?10:4;for(let i=0;i<n;i++)VB.debris.push({x:b.x+(Math.random()-.5)*(sup?160:70),y:FLOOR+4+Math.random()*30,r:2+Math.random()*(sup?6:3),c:Math.random()<.5?'#8a6a3a':'#5c4527'});if(VB.debris.length>220)VB.debris.splice(0,VB.debris.length-220)}addVbFx(b.x,FLOOR-4,'#e9d6a3',sup?30:14);vbSand(b.x,FLOOR,sup?160:VB.spiked?110:45,sup?2.6:VB.spiked?2:1.1,0);
    G.shake=Math.max(G.shake,sup?18:VB.spiked?12:6);if(sup||VB.spiked)vbBuzz(sup?160:60,1);sfx(sup||VB.spiked?'explode':'land',sup?.6:VB.spiked?.9:1.2,.8);
    if(VB.spiked&&!sup){vfxImpact(vbW(b.x),FLOOR-30,'#ffd23a',0,6);vfxBoom(vbW(b.x),FLOOR,'dust',240,0);VB.slow=24;VB.slowUsed=1}
    const inL=b.x>=VB_L&&b.x<VB_NET,inR=b.x>VB_NET&&b.x<=VB_R;
    b.vy=-Math.abs(b.vy)*.3;b.vx*=.5;
    if(!inL&&!inR){vbPoint(VB.lastTeam===0?1:0,'FUORI!');return}
    vbPoint(inL?1:0,sup?'SUPER SCHIACCIATA!':VB.lastHit&&VB.lastHit===VB.blocker&&VB.touches===1?'MURO VINCENTE!':VB.spiked?'SCHIACCIATA!':'PUNTO!');return;
  }
}
function vbSetRight(arr){
  VB.P=VB.P.filter(p=>p.team===0).concat(arr.map((ci,i)=>vbPlayer(ci,1,i,'cpu')));for(const p of VB.P)if(p.team===1)p.x=vbHome(p);
  VB.tm[1]=0;VB.armed[1]=false;VB.pcut=null;VB.serveSlot[1]=Math.random()<.5?0:1;
}
function vbKotcPoint(team,why){
  const K=APP.vbK,w=team===0?0:K.onR,l=team===0?K.onR:0,wasKing=K.king===w;
  if(wasKing)K.pts[w]++;else K.king=w;
  K.queue.push(l);VB.score=[K.pts[0],K.pts[K.onR]];
  sfx('crowd',1,.7);if(typeof crowdHype==='function')crowdHype(team===0?90:40);
  const P=VB.P,scorer=VB.lastHit&&VB.lastHit.team===team?VB.lastHit:P.find(p=>p.team===team);VB.pcut={p:scorer,t:0};
  VB.tm[team]=Math.min(200,VB.tm[team]+12);
  const col=team===0?'#ffd23a':'#ff4d5e';
  if(K.pts[w]>=K.target){K.champ=w;VB.phase='over';VB.winner=team;VB.slow=90;G.flash=12;
    vbParty(220);vbBanner(team===0?'RE DELLA SPIAGGIA!':'HANNO VINTO LORO','',170,col);vbCall(team===0?'SIETE I RE!':'GAME!',col,true);
    sfx(team===0?'victory':'ko',1,.8);setTimeout(()=>playMusic(team===0?'vittoria':'sconfitta',true),900);return}
  if(wasKing)vbCall(team===0?'PUNTO DEL RE!':'PUNTO PER IL RE',col,true);
  else vbCall(team===0?'SIETE I RE!':'NUOVI RE!',col,true);
  if(VB.call)VB.call.sub=why;
  K.next=l===0?'sim':'swapR';
}
function vbKotcNext(){
  const K=APP.vbK;
  if(K.next==='swapR'){const n=K.queue.shift();K.onR=n;vbSetRight(K.teams[n]);VB.score=[K.pts[0],K.pts[n]];VB.serveTeam=K.king===0?1:0;vbSetupServe();
    vbCall(K.king===0?'ARRIVANO GLI SFIDANTI':'SFIDA IL RE!','#fff');return}
  // sei uscito: le altre coppie giocano finché non tocca di nuovo a voi
  let king=K.king,ch=K.queue.shift();K.log=[];
  while(ch!==0&&K.champ===undefined){const sk=t=>K.teams[t].reduce((a,ci)=>a+(VB_ST[CHARS[ci].id]||[3,3,3,3]).reduce((x,y)=>x+y,0),0);
    const kw=Math.random()<.5+(sk(king)-sk(ch))*.01;
    if(kw){K.pts[king]++;K.queue.push(ch);K.log.push([king,ch,1])}else{K.queue.push(king);K.log.push([ch,king,0]);king=ch}
    if(K.pts[king]>=K.target)K.champ=king;else ch=K.queue.shift()}
  K.king=king;K.onR=king;VB.phase='kwait';VB.pt=0;VB.score=[K.pts[0],K.pts[king]];
}
function vbStartReplay(rec){
  if(!rec||rec.length<20)return false;VB.rpBack={phase:VB.phase,pt:VB.pt};VB.rpEnd=vbSnap();VB.rpF=rec;VB.rpI=0;VB.phase='replay';sfx('whoosh',.6,.7);return true}
// registra il replay come video e lo offre da salvare nel rullino
function vbRecordStart(){
  const cv=document.querySelector('#game');if(!cv||!cv.captureStream||typeof MediaRecorder==='undefined'){toast('Questo browser non sa registrare video');return false}
  const mime=['video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm'].find(m=>{try{return MediaRecorder.isTypeSupported(m)}catch(e){return false}});
  if(!mime){toast('Questo browser non sa registrare video');return false}
  const stream=cv.captureStream(60),R=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:8e6}),ch=[];
  R.ondataavailable=e=>{if(e.data&&e.data.size)ch.push(e.data)};
  R.onstop=()=>{const type=mime.split(';')[0],blob=new Blob(ch,{type});VB.video={blob,ext:type.includes('mp4')?'mp4':'webm',type};vbSaveButton()};
  R.start(200);VB.recorder=R;VB.recording=true;return true}
function vbRecordStop(){VB.recording=false;try{VB.recorder&&VB.recorder.state!=='inactive'&&setTimeout(()=>VB.recorder.stop(),250)}catch(e){}}
function vbSaveButton(){
  let b=document.querySelector('#vb-save-btn');if(!b){b=document.createElement('button');b.id='vb-save-btn';document.body.appendChild(b)}
  b.textContent='🎬 VIDEO PRONTO · TOCCA PER SALVARLO';b.style.display='block';
  b.onclick=async()=>{const V=VB.video;if(!V)return;const file=new File([V.blob],'KOTC_giocata.'+V.ext,{type:V.type});
    try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'King of the Court · Giocata del match'});b.style.display='none';return}}catch(e){if(e&&e.name==='AbortError')return}
    const a=document.createElement('a');a.href=URL.createObjectURL(V.blob);a.download=file.name;document.body.appendChild(a);a.click();a.remove();b.style.display='none';toast('Video scaricato')};
  setTimeout(()=>{if(b)b.style.display='none'},20000);
}
function vbSnap(){return {P:VB.P.map(p=>({x:p.x,y:p.y,vx:p.vx,vy:p.vy,state:p.state,t:p.t,face:p.face,spikeQ:p.spikeQ})),b:VB.ball?{...VB.ball}:null,lt:VB.lastTeam,to:VB.touches,sp:VB.spiked,sb:VB.superBall,cam:VB.cam?{...VB.cam}:null}}
function vbLoad(S){VB.P.forEach((p,i)=>{if(S.P[i])Object.assign(p,S.P[i])});if(S.b&&VB.ball)Object.assign(VB.ball,S.b);VB.lastTeam=S.lt;VB.touches=S.to;VB.spiked=S.sp;VB.superBall=S.sb;VB.cam=S.cam}
function vbTrackPoint(team,why){
  const S=VB.stats;if((VB.rec||[]).length>20){VB.lastRec=VB.rec.slice(-110);VB.lastRec.push(vbSnap())}
  if(!VB.net&&(VB.replays||0)<3&&(VB.rec||[]).length>40&&(VB.comboHit||why==='SUPER SCHIACCIATA!'||why==='MURO VINCENTE!'||VB.rally>=9||(why==='SCHIACCIATA!'&&VB.hadSave)))VB.rpPending=true;
  if(team===0){S.pts++;if(why==='SCHIACCIATA!')S.spk++;else if(why==='SUPER SCHIACCIATA!'){S.sup++;S.spk++}else if(why==='MURO VINCENTE!')S.blk++;
    if(VB.lastTeam===0&&VB.touches===0&&VB.rally<=1)S.ace++}
  else S.conc++;
  // IN FIAMME: tre punti di fila
  if(VB.streak[0]===team)VB.streak[1]++;else{if(VB.onFire>=0&&VB.onFire!==team){vbPop(VB.onFire===0?320:W-320,H*.3,'FUOCO SPENTO!','#7fd8ff',40);VB.onFire=-1}VB.streak=[team,1]}
  if(VB.streak[1]===3&&VB.onFire!==team){VB.onFire=team;VB.fireNew=team;}
  const sc=VB.lastHit&&VB.lastHit.team===team?VB.lastHit:null;
  if(sc&&(why!=='PUNTO!'||Math.random()<.35))sc.flipQ=true;   // chi chiude il punto fa la capriola
  // animazione principale del punto: ognuno ha la sua
  const ace=VB.lastTeam===team&&VB.touches===0&&VB.rally<=1;
  const type=VB.comboHit||why==='SUPER SCHIACCIATA!'?'super':why==='MURO VINCENTE!'?'block':ace?'ace':why==='SCHIACCIATA!'?'kill':why==='FUORI!'||why==='4 TOCCHI!'?'out':VB.rally>=8?'rally':'tip';
  const scorer=sc||VB.P.find(p=>p.team===team);
  VB.fin={type,t:0,x:VB.ball?VB.ball.x:VB_NET,team,p:scorer,loser:VB.lastHit&&VB.lastHit.team!==team?VB.lastHit:null,seed:Math.random()*1000};
  if(type==='ace'){G.flash=Math.max(G.flash,12);sfx('explode',1.4,.6)}
  if(type==='block'){sfx('block',.7,.9)}
  if(type==='out'&&VB.fin.loser){VB.fin.loser.state='sad';VB.fin.loser.t=0}
}
// ---------------- progressi: livelli, palloni, sfida del giorno ----------------
const VB_SKINS=[['CLASSICO',1],['FUOCO',2],['ORO',3],['NEON',5],['GALASSIA',7]];
const VB_DAILY=[['Fai 4 muri','blkAll',4],['Fai 8 schiacciate vincenti','spk',8],['Salva 3 palloni in tuffo','save',3],['Fai 2 super colpi a punto','sup',2],['Fai 2 ace in battuta','ace',2],['Vinci una partita','win',1]];
const VB_COST=[['ORIGINALE',1,null],['TRAMONTO',2,'h40'],['OCEANO',3,'h180'],['GIUNGLA',4,'h100'],['VIOLA',5,'h260'],['ORO',6,'gold'],['NOTTE',8,'shadow']];
// carriera: dalla spiaggia sotto casa ai mondiali
const VB_CAR=[['SPIAGGIA DI QUARTIERE','easy',0,'Prima partita: fatti notare.'],['LIDO DEGLI AMICI','normal',0,'Qui si gioca per la birra.'],['TORNEO REGIONALE','normal',1,'Arrivano i primi sponsor.'],
  ['CAMPIONATO ITALIANO','hard',1,'Tutta Italia ti guarda.'],['EUROPEI','hard',2,'Le coppie più forti d\'Europa.'],['MONDIALI','hard',3,'L\'ultima tappa: diventa leggenda.']];
function vbCostPal(){const V=vbProg(),c=VB_COST.find(k=>k[0]===V.cost);return c&&c[1]<=V.lvl?c[2]:null}
function vbNextCost(){const V=vbProg(),ok=VB_COST.filter(k=>k[1]<=V.lvl).map(k=>k[0]);V.cost=ok[(ok.indexOf(V.cost||'ORIGINALE')+1)%ok.length]||'ORIGINALE';
  const lock=VB_COST.find(k=>k[1]>V.lvl);const sm=document.querySelector('#vb-cost small');if(sm)sm.textContent=lock?'Prossimo: '+lock[0]+' al livello '+lock[1]:'Tutti sbloccati!';try{saveGame()}catch(e){}vbMenuProg()}
function vbProg(){const S=SAVE;S.vb=S.vb||{xp:0,lvl:1,skin:'CLASSICO',best:null,daily:null,games:0};const V=S.vb;if(V.tot===undefined){let t=V.xp||0;for(let l=1;l<V.lvl;l++)t+=vbNeed(l);V.tot=t}return V}
function vbToday(){const d=new Date().toISOString().slice(0,10),V=vbProg();
  if(!V.daily||V.daily.date!==d){let h=0;for(const c of d)h=(h*31+c.charCodeAt(0))%997;V.daily={date:d,i:h%VB_DAILY.length,n:0,done:false}}return V.daily}
function vbNeed(l){return 80+l*60}
function vbMatchEnd(){
  const S=VB.stats,V=vbProg(),D=vbToday(),won=VB.winner===0;
  const style=S.spk*10+S.blk*16+S.save*12+S.sup*20+S.ace*14+S.blkAll*4+(won?40:0)-S.conc*2,per=style/Math.max(4,S.pts+S.conc);
  const grade=per>=14?'S':per>=9?'A':per>=5?'B':'C';
  let xp=20+S.pts*4+S.spk*3+S.blkAll*4+S.save*4+S.sup*5+(won?60:0)+(APP.vbTour&&won?40:0)+(VB.kotc&&won?60:0)+{S:50,A:30,B:15,C:0}[grade];
  const dc=VB_DAILY[D.i];let daily=false;
  if(!D.done){D.n+=dc[1]==='win'?(won?1:0):S[dc[1]]||0;if(D.n>=dc[2]){D.done=true;daily=true;xp+=150}}
  const car=APP.vbCar;let carUp=false;if(car&&won&&car.stage===(V.car||0)&&(V.car||0)<VB_CAR.length){V.car=(V.car||0)+1;carUp=true;xp+=100+car.stage*40}
  V.tot=(V.tot||0)+xp;if(typeof weekAdd==='function')weekAdd(won);V.wins=(V.wins||0)+(won?1:0);
  if(!VB.net)for(const p of VB.P)if(p.team===0&&typeof charXP==='function')charXP(p.c.id,Math.round(xp*.5));
  const lv0=V.lvl;V.xp+=xp;while(V.xp>=vbNeed(V.lvl)){V.xp-=vbNeed(V.lvl);V.lvl++}V.games++;
  if(!V.best||'SABC'.indexOf(grade)<'SABC'.indexOf(V.best))V.best=grade;
  const unl=VB_SKINS.filter(k=>k[1]>lv0&&k[1]<=V.lvl).map(k=>'PALLONE '+k[0]).concat(VB_COST.filter(k=>k[1]>lv0&&k[1]<=V.lvl).map(k=>'COSTUME '+k[0]));
  VB.result={grade,xp,daily,dailyName:dc[0],lvlUp:V.lvl>lv0,lvl:V.lvl,unl,t:0,carUp};
  try{saveGame()}catch(e){}try{if(typeof onlinePush==='function')onlinePush()}catch(e){}
}
function vbDrawResult(){
  const R=VB.result;if(!R)return;R.t++;const V=vbProg(),x=W-120,y=H-196,k=Math.min(1,R.t/20);
  ctx.save();ctx.globalAlpha=1;ctx.translate(x,y);ctx.rotate(.04);ctx.scale(k,k);
  ctx.fillStyle='rgba(10,10,12,.92)';roughPath(-110,-80,220,190,0,7,4);ctx.fill();
  txt('STILE',0,-52,20,'#fff','center',4,'#000',FTAG);
  const gc={S:'#ffd23a',A:'#7dff9b',B:'#5ab4ff',C:'#ccc'}[R.grade];txt(R.grade,0,24,96,gc,'center',9,'#000',FDRIP);
  txt('+'+R.xp+' XP',0,58,24,'#fff','center',5,'#000',FDIRT);
  const f=Math.min(1,V.xp/vbNeed(V.lvl));ctx.fillStyle='#222';ctx.fillRect(-90,72,180,12);ctx.fillStyle='#ffd23a';ctx.fillRect(-90,72,180*f,12);
  txt('LIVELLO '+V.lvl,0,104,18,R.lvlUp&&G.frame%20<12?'#ffd23a':'#fff','center',4,'#000',FTAG);
  ctx.restore();
  let yy=H*.5-160;
  if(R.lvlUp)txt('NUOVO LIVELLO '+R.lvl+'!',x,yy,26,'#ffd23a','center',5,'#000',FTAG),yy+=34;
  if(R.unl.length)txt('SBLOCCATO: '+R.unl.join(', '),x-40,yy,18,'#7dff9b','center',4,'#000',FTAG),yy+=30;
  if(R.daily)txt('SFIDA DEL GIORNO FATTA! +150',x-40,yy,18,'#ffd23a','center',4,'#000',FTAG);
  if(R.carUp){yy+=30;const st=V.car||0;txt(st>=VB_CAR.length?'CARRIERA COMPLETATA: SEI UNA LEGGENDA!':'CARRIERA: SBLOCCATA '+VB_CAR[st][0],x-60,yy,18,'#7dff9b','center',4,'#000',FTAG)}
}
function vbMenuProg(){
  const e=document.querySelector('#vb-prog');if(!e)return;const V=vbProg(),D=vbToday(),dc=VB_DAILY[D.i];
  e.innerHTML=`<div class="vbp-l">LIVELLO ${V.lvl}<i style="--f:${Math.round(V.xp/vbNeed(V.lvl)*100)}%"></i><small>${V.xp}/${vbNeed(V.lvl)} XP${V.best?' · miglior stile '+V.best:''}</small></div>
  <div class="vbp-d">SFIDA DEL GIORNO: <b>${dc[0]}</b> ${D.done?'✔ fatta':`(${Math.min(D.n,dc[2])}/${dc[2]}) · +150 XP`}</div>`;
  const b=document.querySelector('#vb-skin');if(b)b.firstChild.textContent='PALLONE: '+V.skin;
  const c=document.querySelector('#vb-cost');if(c)c.firstChild.textContent='COSTUME: '+(V.cost||'ORIGINALE');
  const k=document.querySelector('#vb-car');if(k){const st=V.car||0;k.firstChild.textContent=st>=VB_CAR.length?'CARRIERA · SEI UNA LEGGENDA ★':'CARRIERA · TAPPA '+(st+1)+'/'+VB_CAR.length+': '+VB_CAR[st][0];
    const sm=k.querySelector('small');if(sm)sm.textContent=st>=VB_CAR.length?'Hai vinto i Mondiali! Rigioca l\'ultima tappa quando vuoi.':VB_CAR[st][3]+' Vinci per passare alla tappa dopo.'}
}
function vbNextSkin(){const V=vbProg(),ok=VB_SKINS.filter(k=>k[1]<=V.lvl).map(k=>k[0]);V.skin=ok[(ok.indexOf(V.skin)+1)%ok.length]||'CLASSICO';
  const lock=VB_SKINS.find(k=>k[1]>V.lvl);const sm=document.querySelector('#vb-skin small');if(sm)sm.textContent=lock?'Prossimo: '+lock[0]+' al livello '+lock[1]:'Tutti sbloccati!';try{saveGame()}catch(e){}vbMenuProg()}
function vbAfterMatch(){if(VB.net){vbNetEnd(true);return}{const sb=document.querySelector('#vb-share-btn');if(sb)sb.style.display='none'}
  if(APP.vbK){APP.vbK=null;vbStop();G.phase='menu';stopMusic();show('vb-menu');vbMenuProg();return}
  const C=APP.vbCar;
  if(C){const V=vbProg();if(VB.winner===0&&(V.car||0)<VB_CAR.length&&C.stage+1===(V.car||0)){C.stage=V.car;C.opp=vbCarOpp(C.mine);vbCarStart();return}
    APP.vbCar=null;if(C.diff0)APP.diff=C.diff0}
  const T=APP.vbTour;
  if(T&&VB.winner===0&&T.round<2){T.round++;startVolley(T.mine,T.opps[T.round]);return}
  if(T)APP.vbTour=null;
  vbStop();G.phase='menu';stopMusic();show('vb-menu');vbMenuProg();
}
function vbPointCore(team,why){
  VB.phase='point';VB.pt=0;VB.ptTeam=team;
  {const cols=team===0?['#3dff7a','#ffd23a','#ffffff','#2a8cff']:['#ff4d5e','#ffd23a','#ffffff','#ff9a1a'],C=VB.conf=[];const n=fxLite()?60:160;
   for(let i=0;i<n;i++)C.push({x:W*(team===0?.25:.75)+(Math.random()-.5)*300,y:-20-Math.random()*200,vx:(Math.random()-.5)*5,vy:2+Math.random()*4,r:Math.random()*6.3,vr:(Math.random()-.5)*.4,w:6+Math.random()*8,c:cols[i%cols.length]})}vbTrackPoint(team,why);
  if(VB.kotc)return vbKotcPoint(team,why);VB.score[team]++;const sc=VB.score;
  const P=VB.P;VB.tm[team]=Math.min(200,VB.tm[team]+10);VB.tm[1-team]=Math.min(200,VB.tm[1-team]+6);
  if(VB.serveTeam!==team&&!VB.solo){VB.serveSlot[team]=1-VB.serveSlot[team]}VB.serveTeam=team;
  sfx('crowd',1,.7);if(why!=='PUNTO!')sfx('ooh',1,.6);if(typeof crowdHype==='function')crowdHype(team===0?90:40);
  // chi ha fatto il punto: l'ultimo a toccare se è della squadra che segna, altrimenti chi serve
  const scorer=VB.lastHit&&VB.lastHit.team===team?VB.lastHit:P.find(p=>p.team===team&&p.slot===VB.serveSlot[team]);
  VB.pcut={p:scorer,t:0};
  const win=(sc[team]>=VB.win&&sc[team]-sc[1-team]>=2)||sc[team]>=VB.win+4;
  if(win){VB.phase='over';VB.winner=team;VB.slow=90;G.flash=12;vbParty(team===0?240:80);
    if(!window.DIAG&&!VB.rp&&typeof recAdd==='function'){const dk=VB.net?'online':VB.vs?'amico':(APP.diff||'normal');recAdd(team===0?'vw':'vl',1,dk);recAdd('vpf',sc[0]);recAdd('vpa',sc[1]);try{saveGame()}catch(e){}}
    if(VB.ball)vfxImpact(vbW(VB.ball.x),VB.ball.y,scorer.c.color,0,12);
    vbBanner('GAME!',sc[0]+' - '+sc[1],170,team===0?'#ffd23a':'#ff4d5e');
    sfx(team===0?'victory':'ko',1,.8);setTimeout(()=>playMusic(team===0?'vittoria':'sconfitta',true),900);
    try{if(team===0){SAVE.volleyWins=(SAVE.volleyWins||0)+1;saveGame&&saveGame()}}catch(e){}
    return}
  vbBanner(why,(team===0?'NOI ':'LORO ')+sc[0]+' - '+sc[1],80,team===0?'#7dff9b':'#ff4d5e');
  const pick=a=>a[Math.floor(Math.random()*a.length)],col=team===0?'#ffd23a':'#ff4d5e';
  if(why==='SUPER SCHIACCIATA!')vbCall(pick(['WOW!!!','MOSTRUOSO!','DISTRUZIONE!']),col,true);
  else if(why==='SCHIACCIATA!')vbCall(pick(['BOOM!','KILL!','DEVASTANTE!','CHE BOTTA!','SPETTACOLO!']),col,true);
  else if(why==='MURO VINCENTE!')vbCall('MURO!!','#7fd8ff',true);
  else if(VB.lastTeam===team&&VB.touches===0&&VB.rally<=1)vbCall('ACE!',col,true);
  else if(VB.rally>=8)vbCall('CHE SCAMBIO!',col,true);
  if(VB.comboHit)vbCall('APOCALISSE!!!',col,true);
  if(VB.call&&VB.call.t===0){G.bannerT=0;const nm=scorer&&why!=='PUNTO!'&&why!=='FUORI!'?scorer.c.name+' · ':'';VB.call.sub=nm+(team===0?'NOI ':'LORO ')+sc[0]+' - '+sc[1];
    if(nm)vbSay(scorer.c.name);if(VB.call.big)vbParty(VB.comboHit?140:why==='SUPER SCHIACCIATA!'?100:60)}
  if(sc[0]===VB.win-1||sc[1]===VB.win-1)setTimeout(()=>sfx('crowd',1.1,.6),400);
  if(VB.fireNew===team){VB.fireNew=-1;vbCall('IN FIAMME!','#ff5a1a',true);if(VB.call)VB.call.sub=(team===0?'NOI':'LORO')+' · 3 PUNTI DI FILA';vbParty(80);sfx('super',.9,.9);vbBuzz(200,1)}
}
// ---- disegno -------------------------------------------------
function vbLook(p){
  const L={pose:POSE.idle,dx:0,rot:0,sy:1,sxk:1,lift:0},A=ANIM[p.c.id]&&IMG.anim[p.c.id]?ANIM[p.c.id]:null;
  const use=(s,i)=>{if(A&&A[s]&&IMG.anim[p.c.id][s]){L.anim={set:s,i:Math.max(0,Math.min(A[s].length-1,i))};return true}return false};
  const t=p.t,b=VB.ball,ballOther=b&&!b.held&&(b.x<VB_NET)!==(p.team===0),F=G.frame,sd=p.ci*1.7+p.team*3;
  const dir=p.team===0?1:-1,toNet=Math.sign(p.vx)===dir,ours=VB.phase==='play'&&VB.lastTeam===p.team;
  // respiro: il petto si gonfia piano, il peso passa da una gamba all'altra
  const ft=p.fat||0,breath=Math.sin(F*(.09+ft*.16)+sd);L.sy=1+breath*(.014+ft*.03);L.sxk=1-breath*(.006+ft*.012);L.dx=Math.sin(F*.045+sd)*3;
  use('vbD',1);
  switch(p.state){
    case 'ready':{
      let i=1;const incoming=b&&!b.held&&VB.phase==='play'&&(b.x<VB_NET)===(p.team===0)&&b.vy>0;
      if(incoming){const d=Math.abs(b.x-p.x);i=d<p.c.h*.9?3:d<p.c.h*1.8?2:1}
      else if(b&&!b.held&&VB.phase==='play'&&VB.lastTeam!==p.team){L.lift=Math.abs(Math.sin(F*.32+sd))*4} // sulle punte, pronto a scattare
      if(VB.phase==='serve'&&VB.serveTeam===p.team&&VB.server!==p){i=0;L.rot=Math.sin(F*.03+sd)*.02}
      if(VB.phase==='intro'){use('vbD',Math.floor((F+sd*9)/50)%2);break}
      use('vbD',i);if(i>=2)L.dx=0;if(ft>.5){L.rot+=.05*p.face*(p.team===0?1:-1);L.lift-=ft*4}break}
    case 'serve':use('vbA',0);L.lift=Math.max(0,Math.sin(VB.pt*.12))*3;break;
    case 'walk':{const ph=p.x*.12,st=Math.floor(Math.abs(p.x)/26)%2,run=Math.abs(p.vx)>p.speed*.6;
      if(((ours&&toNet)||(run&&toNet))&&A&&A.vbR&&A.vbR.length>=8){use('vbR',Math.floor(Math.abs(p.x)/20)%8);L.lift=0;L.rot=0;L.sy=1;L.dx=0;if(G.frame%7===0&&!fxLite())vbSand(p.x-Math.sign(p.vx)*20,FLOOR,2,.25,-Math.sign(p.vx));break}
      if(!((ours&&toNet)||(run&&toNet))&&A&&A.vbW&&A.vbW.length>=8){use('vbW',Math.floor(Math.abs(p.x)/14)%8);L.lift=0;L.rot=0;L.sy=1;L.dx=0;break}   // passi laterali in ricezione
      if((ours&&toNet)||(run&&toNet))use('vbE',st);else use('vbD',st?1:0);   // indietreggiando: passetti all'indietro, mai la corsa in avanti   // corsa o rincorsa / passetti in posizione
      L.lift=Math.abs(Math.sin(ph))*(run?10:5);L.rot=p.vx*p.face*(run?.016:.008);L.sy=1-Math.abs(Math.sin(ph))*.03;L.sxk=1+Math.abs(Math.sin(ph))*.015;L.dx=0;if(run&&G.frame%7===0&&!fxLite())vbSand(p.x-Math.sign(p.vx)*20,FLOOR,2,.25,-Math.sign(p.vx));break}
    case 'land':{const k=Math.min(1,t/7);if(!(p.spc&&use('vbX',3))&&!(A&&A.vbK&&A.vbK.length>=8&&use('vbK',t<5?6:7)))use('vbF',3);L.sy=.86+.14*k;L.sxk=1.08-.08*k;break}  // atterraggio: si schiaccia
    case 'air':case 'block':
      if(p.state==='block'||(ballOther&&Math.abs(p.x-VB_NET)<140)){if(!use('vbM',p.vy<-5?4:p.vy<-1?5:p.vy<3?6:3)){use('vbA',2);L.sy=1.04}}
      else if(A&&A.vbK&&A.vbK.length>=8&&ours!==false&&Math.abs(p.x-VB_NET)<380){use('vbK',t<3?1:p.vy<-6?2:3)}
      else{const caric=p.vy>=-3&&b&&!b.held&&ours!==false&&Math.abs(p.x-VB_NET)<380;t<4?use('vbE',2):p.vy<-3?use('vbE',3):(caric&&use('vbS',0))||use('vbF',0);if(t<6){L.sy=1.08;L.sxk=.93}else if(p.vy>=-3&&!(A&&A.vbS)){L.rot=-.14*p.face*dir;L.sxk=1.04}}          // stacco: si allunga
      break;
    case 'bump':if(use('vbP',t<4?3:t<8?4:t<12?5:t<16?6:7)){L.sy=1;break}use('vbA',1);L.sy=t<5?.93+t*.014:1;L.rot=t<6?-.05:0;break;
    case 'set':if(use('vbG',t<3?3:t<7?4:t<11?5:t<15?6:7)){L.lift=0;break}use('vbA',2);L.lift=t<8?t*.9:Math.max(0,7-(t-8)*.6);L.sy=t<6?1.05:1;break;
    case 'spike':if(p.spc&&A&&A.vbX){use('vbX',VB.spc&&VB.freeze>0?(VB.spc.grade?2:1):t<14?2:3);if(VB.spc&&VB.freeze>0)L.sy=1+Math.sin(F*.6)*.02;break}if(A&&A.vbK&&A.vbK.length>=8&&use('vbK',t<3?3:t<9?4:5)){if(t>=3&&t<9)L.sxk=1.03;if(VB_SIG[p.c.id]&&VB_SIG[p.c.id][3]==='neon'&&p.y<FLOOR-10&&t<14){L.rot=-t/14*Math.PI*2*p.face*dir}break}if(A&&A.vbS){use('vbS',t<3?1:t<9?2:3);if(t>=3&&t<9){L.rot=.06*p.face*dir;L.sxk=1.05}if(VB_SIG[p.c.id]&&VB_SIG[p.c.id][3]==='neon'&&p.y<FLOOR-10&&t<14){L.rot=-t/14*Math.PI*2*p.face*dir}break}(t<3?use('vbF',1):use('vbF',2));if(t>=3&&t<12){L.rot=(.22-(t-3)*.018)*p.face*dir;L.sxk=1.1-(t-3)*.01;break}if(VB_SIG[p.c.id]&&VB_SIG[p.c.id][3]==='neon'&&p.y<FLOOR-10&&t<14){L.rot=-t/14*Math.PI*2*p.face*dir;break}L.rot=t<5?.1*dir*p.face:t<10?.05*dir*p.face:0;L.sxk=t<4?1.06:1;break;  // frustata del braccio
    case 'serveToss':if(p.jumpServe&&p.t>=14)use('vbF',0);else use('vbB',0);L.sy=1+Math.min(t,10)*.004;break;
    case 'serveHit':p.y<FLOOR?(use('vbS',t<3?1:2)||use('vbF',1)):use('vbB',1);L.rot=t<6?.06*p.face*dir:0;break;
    case 'dive':if(p.lunge){if(t<4&&A&&A.vbT&&use('vbT',1))break;if(use('vbP',t<3?2:t<7?3:t<14?4:5)){L.sy=1;break}use('vbA',1);break}
      if(A&&A.vbT&&A.vbT.length>=8){use('vbT',t<3?1:t<9?2:t<14?3:t<20?4:5);L.lift=t<14?Math.sin(t/14*Math.PI)*(t<9?40:14):0;L.dx=0;L.sy=1;L.rot=0;if(t>=14&&t%3===0&&!fxLite())vbSand(p.x+p.face*30,FLOOR,3,.5,p.face);break}
      use('vbA',3);L.lift=t<14?Math.sin(t/14*Math.PI)*22:0;L.dx=0;L.sy=1;break;
    case 'flip':{use('vbE',3);const k=Math.min(1,t/26);L.rot=-k*Math.PI*2*p.face*dir;L.sy=t<5?1.08:1;L.dx=0;break}   // salto mortale
    case 'roll':{if(A&&A.vbT&&A.vbT.length>=8){use('vbT',t<9?6:7);L.dx=0;break}use('vbD',3);const k=Math.min(1,t/18);L.rot=k*Math.PI*2*p.face;L.lift=Math.sin(k*Math.PI)*18;L.dx=0;break}  // capriola dopo il tuffo
    case 'cheer':{const n=A&&A.win?A.win.length:1,ph=Math.floor((F+p.slot*23+sd*11)/34)%n;if(!use('win',ph))use('vbC',2);L.lift=t<10?Math.sin(t/10*Math.PI)*12:0;break}
    case 'sad':use('vbD',0);L.sy=.97;L.rot=-.03+Math.sin(F*.03+sd)*.015;break;
  }
  return L;
}
// palla 3D: base sferica, spicchi gialli e blu che ruotano, luce fissa, schiacciamento al contatto
function vbBallHeat(b){
  const T=VB.btr||(VB.btr=[]);if(VB.phase!=='play'||b.held){T.length=0;return}
  T.push({x:b.x,y:b.y});while(T.length>14)T.shift();
  const h=Math.min(1,Math.max(0,(VB.rally-2)/8));if(h<=0||T.length<3)return;
  const col=h<.5?[255,170,40]:h<.9?[255,70,20]:[90,200,255];
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
  for(let i=1;i<T.length;i++){const k=i/T.length;ctx.strokeStyle=`rgba(${col[0]},${col[1]},${col[2]},${.55*k*h+.1})`;ctx.lineWidth=VB_BR*2*k*(.6+h*.8);ctx.beginPath();ctx.moveTo(T[i-1].x,T[i-1].y);ctx.lineTo(T[i].x,T[i].y);ctx.stroke()}
  const g=ctx.createRadialGradient(b.x,b.y,VB_BR*.5,b.x,b.y,VB_BR*(2+h*1.5));g.addColorStop(0,`rgba(${col[0]},${col[1]},${col[2]},${.6*h})`);g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(b.x,b.y,VB_BR*(2+h*1.5),0,7);ctx.fill();
  ctx.restore();
}
function vbDrawBall(b){vbBallHeat(b);
  const r=VB_BR*(typeof vbBoxBallScale==='function'&&!b.ghost?vbBoxBallScale():1),sp=Math.hypot(b.vx,b.vy),ang=Math.atan2(b.vy,b.vx);
  ctx.save();ctx.translate(b.x,b.y);
  if(b.sq>0){const k=b.sq/8*.28;ctx.rotate(b.sqA);ctx.scale(1-k,1+k*.7);ctx.rotate(-b.sqA)}
  else if((sp>9||b.str>0)&&!b.held){const k=Math.min(.45,(sp-9)/34)+(b.str>0?b.str/22*.85:0);ctx.rotate(ang);ctx.scale(1+k,1-Math.min(.45,k*.45));ctx.rotate(-ang)}
  if(b.float&&!b.held&&!b.ghost)ctx.translate(Math.sin(G.frame*1.7)*1.5,Math.cos(G.frame*2.3)*1.5);   // la float tremola
  if((VB.night||0)>.3&&!b.held&&!b.ghost){const g=ctx.createRadialGradient(0,0,r*.6,0,0,r*2.4);g.addColorStop(0,`rgba(200,240,255,${.5*VB.night})`);g.addColorStop(1,'rgba(200,240,255,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,r*2.4,0,7);ctx.fill()}
  if(b.hot>0&&!VB.superBall){const g=ctx.createRadialGradient(0,0,r*.5,0,0,r*2.2);g.addColorStop(0,`rgba(255,90,20,${.7*b.hot})`);g.addColorStop(1,'rgba(255,40,0,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,r*2.2,0,7);ctx.fill()}
  if(VB.superBall){const g=ctx.createRadialGradient(0,0,4,0,0,r*2.6);g.addColorStop(0,'rgba(255,240,150,.95)');g.addColorStop(1,'rgba(255,60,0,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,r*2.6,0,7);ctx.fill()}
  const sk=(typeof SAVE!=='undefined'&&SAVE.vb&&SAVE.vb.skin)||'CLASSICO',SKC={CLASSICO:['#f6c21a','#fbf7ea','#1e56c8','#fbf7ea'],FUOCO:['#ff3a0a','#ffd23a','#8b0000','#ffe9c2'],ORO:['#ffd700','#fff3a0','#b8860b','#fff7d0'],NEON:['#ff3df0','#151520','#3dfcff','#202030'],GALASSIA:['#7a3dff','#0b0b2a','#3dfcff','#1a1240']}[sk]||['#f6c21a','#fbf7ea','#1e56c8','#fbf7ea'];
  if(!VB.superBall&&sk!=='CLASSICO'&&!b.held){const gl=ctx.createRadialGradient(0,0,r*.6,0,0,r*1.9);gl.addColorStop(0,SKC[0]+'88');gl.addColorStop(1,SKC[0]+'00');ctx.fillStyle=gl;ctx.beginPath();ctx.arc(0,0,r*1.9,0,7);ctx.fill()}
  ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.fillStyle=SKC[3];ctx.fill();
  ctx.save();ctx.clip();ctx.rotate(b.rot);
  const bands=[[SKC[0],1.15],[SKC[1],1.62],[SKC[2],2.1]];
  if(sk==='GALASSIA'){for(let i=0;i<8;i++){ctx.fillStyle='#fff';ctx.fillRect(Math.cos(i*2.4)*r*.7,Math.sin(i*1.7)*r*.7,1.5,1.5)}}
  for(const s of [1,-1])for(const [col,rr] of bands){ctx.strokeStyle=col;ctx.lineWidth=r*.5;ctx.beginPath();ctx.arc(s*r*2.05,0,r*rr,0,7);ctx.stroke()}
  ctx.strokeStyle='rgba(60,50,30,.55)';ctx.lineWidth=1.2;for(const s of [1,-1])for(const rr of [.9,1.4,1.86,2.35]){ctx.beginPath();ctx.arc(s*r*2.05,0,r*rr,0,7);ctx.stroke()}
  ctx.restore();
  // luce dall'alto a sinistra e ombra sul lato opposto (non ruotano)
  const sh=ctx.createRadialGradient(-r*.35,-r*.4,r*.1,0,0,r*1.05);sh.addColorStop(0,'rgba(255,255,255,.55)');sh.addColorStop(.45,'rgba(255,255,255,0)');sh.addColorStop(1,'rgba(40,30,10,.5)');
  ctx.fillStyle=sh;ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.85)';ctx.beginPath();ctx.ellipse(-r*.38,-r*.45,r*.22,r*.13,-.6,0,7);ctx.fill();
  if((VB.dirt||0)>.05&&!b.held){ctx.save();ctx.clip&&0;ctx.fillStyle=`rgba(120,90,50,${.5*VB.dirt})`;for(let i=0;i<9;i++){const a=i*2.3+b.rot,rr=r*((i*7)%10)/12;ctx.beginPath();ctx.arc(Math.cos(a)*rr,Math.sin(a)*rr,1.6+((i*3)%3),0,7);ctx.fill()}ctx.restore()}
  if(b.hot>0){ctx.globalCompositeOperation='source-atop';ctx.fillStyle=`rgba(255,60,0,${.45*b.hot})`;ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.fill();ctx.globalCompositeOperation='source-over'}
  ctx.strokeStyle='#2a2118';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.stroke();
  // archi di rotazione quando gira forte
  if(!b.held&&Math.abs(b.spin)>.25){ctx.strokeStyle='rgba(255,255,255,.75)';ctx.lineWidth=2.5;for(let i=0;i<2;i++){const a0=b.rot*1.3+i*Math.PI;ctx.beginPath();ctx.arc(0,0,r*1.45,a0,a0+1.1);ctx.stroke()}}
  ctx.restore();
}
function vbDrawSig(b){
  const g=VB.sig,T=VB.trail;
  {const I=VB.sigImp;if(I&&typeof drawSigImpact==='function'){I.t++;const k=I.t/40;if(k>=1)VB.sigImp=null;else drawSigImpact(I.id,I.x,I.y-I.size*.15*k,I.size*(k<.15?.5+k/.15*.6:1.1+k*.2),k<.6?1:1-(k-.6)/.4)}}
  if(VB.crater)vbDrawCrater(VB.crater);
  if(VB.spcFx&&VB.spcFx.pts.length>1)vbDrawSpcBeam(VB.spcFx);
  {const who=VB.lastHit,BT=IMG.balltrail;if(BT&&who&&VB.spiked&&VB.phase==='play'&&!b.held){const sp=Math.hypot(b.vx,b.vy);
    if(sp>5){const i=VB_BALLTRAIL[who.c.id]??0,cx=(i%4)*540,cy=Math.floor(i/4)*240,big=VB.superBall?1.5:VB.spkQ==='perf'?1.2:.9,w=320*big,h=w*240/540,ang=Math.atan2(b.vy,b.vx);
      ctx.save();ctx.translate(b.x,b.y);ctx.rotate(ang);ctx.globalAlpha=Math.min(1,(sp-5)/5);ctx.drawImage(BT,cx,cy,540,240,-w+VB_BR*1.1,-h/2,w,h);ctx.restore()}}}
  {const who=VB.lastHit;if(who&&!IMG.balltrail&&(VB.superBall||VB.spiked&&(VB.spkQ==='perf'||VB.missileT))&&VB.phase==='play'&&typeof drawSigTrail==='function'&&!b.held){const sp=Math.hypot(b.vx,b.vy);
    if(sp>6){const ang=Math.atan2(b.vy,Math.abs(b.vx)),dir=Math.sign(b.vx)||1;drawSigTrail(who.c.id,b.x+dir*VB_BR*.6,b.y,dir,VB.superBall?520:360,.95,dir>0?ang:-ang)}}}
  if(g&&VB.spiked&&T.length>2&&!VB.superBall){ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
    const path=(w,col,off)=>{ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();T.forEach((q,i)=>{const o=off?off(i):0;i?ctx.lineTo(q.x,q.y+o):ctx.moveTo(q.x,q.y+o)});ctx.lineTo(b.x,b.y);ctx.stroke()};
    ctx.globalCompositeOperation='lighter';
    if(g.st==='cobra'){path(16,g.c2+'88',i=>Math.sin(i*1.3+G.frame*.6)*10);path(8,g.c1,i=>Math.sin(i*1.3+G.frame*.6)*10)}
    else if(g.st==='neon'){path(10,g.c1,i=>Math.sin(i*.9)*6);path(10,g.c2,i=>-Math.sin(i*.9)*6)}
    else if(g.st==='aurora'){const cs=['#ff5a7a','#ffd35a','#7dff9b','#5ab4ff','#c47dff'];cs.forEach((c,k)=>path(5,c,i=>(k-2)*5*(i/T.length)))}
    else if(g.st==='bolt'){ctx.strokeStyle=g.c1;ctx.lineWidth=5;ctx.beginPath();T.forEach((q,i)=>{const j=(i%2?1:-1)*(8+Math.random()*10);i?ctx.lineTo(q.x,q.y+j):ctx.moveTo(q.x,q.y)});ctx.lineTo(b.x,b.y);ctx.stroke();path(2,'#fff')}
    else if(g.st==='heavy'||g.st==='sun'){path(26,g.c1+'55');path(12,g.c1)}
    else if(g.st==='water'){path(18,g.c1+'55');path(6,g.c2)}
    else {path(14,g.c1+'66');path(6,g.c2||'#fff')}
    ctx.restore()}
  if(VB.sigP){ctx.save();ctx.globalCompositeOperation='lighter';for(const q of VB.sigP){const k=q.t/q.life;ctx.globalAlpha=1-k;ctx.fillStyle=q.c;
    if(q.star){ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.t*.2);ctx.fillRect(-q.sz,-1,q.sz*2,2);ctx.fillRect(-1,-q.sz,2,q.sz*2);ctx.restore()}
    else if(q.line){ctx.strokeStyle=q.c;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(q.x-q.vx*2,q.y-q.vy*2);ctx.stroke()}
    else{ctx.beginPath();ctx.arc(q.x,q.y,q.sz*(1-k*.5),0,7);ctx.fill()}}ctx.restore()}
  if(VB.claw){const c=VB.claw,k=c.t/30;ctx.save();ctx.globalAlpha=1-k;ctx.strokeStyle=c.col;ctx.lineWidth=10*(1-k)+2;ctx.lineCap='round';
    for(let i=-1;i<=1;i++){ctx.beginPath();ctx.moveTo(c.x-60*c.face+i*26,c.y-80);ctx.quadraticCurveTo(c.x+i*30,c.y,c.x+70*c.face+i*26,c.y+90);ctx.stroke()}ctx.restore()}
  if(VB.bolt&&VB.trail.length){const t=VB.bolt;ctx.save();ctx.strokeStyle='#fff9b0';ctx.shadowColor='#fff04a';ctx.shadowBlur=20;ctx.lineWidth=4;ctx.beginPath();let x=t.x0,y=0;ctx.moveTo(x,y);
    while(y<t.y0+200){y+=30;x+=(Math.random()-.5)*50;ctx.lineTo(x,y)}ctx.stroke();ctx.restore()}
}
function vbDrawMarks(){
  ctx.save();for(const d of VB.debris||[]){ctx.fillStyle=d.c;ctx.beginPath();ctx.ellipse(d.x,d.y,d.r*1.3,d.r*.7,0,0,7);ctx.fill()}
  for(const m of VB.marks){const a=(m.kind==='crater'||m.kind==='trench'?1:Math.min(1,(900-m.t)/200))*.55;ctx.globalAlpha=a;
    if(m.kind==='foot'){ctx.fillStyle='#9c7d4c';ctx.beginPath();ctx.ellipse(m.x-6,FLOOR+10+m.seed*6,7*m.w,2.6,0,0,7);ctx.ellipse(m.x+7,FLOOR+14-m.seed*4,7*m.w,2.6,0,0,7);ctx.fill()}
    else if(m.kind==='jump'){ctx.fillStyle='#977745';ctx.beginPath();ctx.ellipse(m.x,FLOOR+11,26*m.w,5,0,0,7);ctx.fill()}
    else if(m.kind==='trench'){ctx.fillStyle='#8d6d3e';ctx.beginPath();ctx.ellipse(m.x,FLOOR+12,95*m.w,7,0,0,7);ctx.fill();ctx.fillStyle='#efd9a5';ctx.globalAlpha=a*.8;ctx.beginPath();ctx.ellipse(m.x,FLOOR+5,95*m.w,2.5,0,0,7);ctx.fill()}
    else if(m.kind==='crater'){ctx.fillStyle='#7f6136';ctx.beginPath();ctx.ellipse(m.x,FLOOR+9,24*m.w,6*m.w,0,0,7);ctx.fill();ctx.fillStyle='#f3dfae';ctx.beginPath();ctx.ellipse(m.x,FLOOR+4,30*m.w,3,0,Math.PI,7);ctx.fill()}
  }
  ctx.restore();
}
function drawVolley(){
  if(VB.phase!=='replay')return drawVolleyInner();
  VB.phase='play';VB.rpDraw=1;try{drawVolleyInner()}finally{VB.phase='replay';VB.rpDraw=0}
  ctx.save();ctx.globalCompositeOperation='saturation';ctx.fillStyle='rgba(0,0,0,.45)';ctx.fillRect(0,0,W,H);ctx.restore();
  ctx.save();ctx.fillStyle='#000';ctx.fillRect(0,0,W,54);ctx.fillRect(0,H-54,W,54);
  if(G.frame%40<26){ctx.fillStyle='#ff2a2a';ctx.beginPath();ctx.arc(40,27,10,0,7);ctx.fill()}txt('REPLAY',62,36,26,'#fff','left',4,'#000',FTAG);
  txt('GIOCATA DEL MATCH',W/2,H-16,34,'#ffd23a','center',6,'#000',FDRIP);txt('rallentatore · tocca per saltare',W-30,36,16,'#ccc','right',3,'#000',FTAG);
  for(let i=0;i<40;i++){ctx.fillStyle=`rgba(255,255,255,${Math.random()*.08})`;ctx.fillRect(Math.random()*W,54+Math.random()*(H-108),2,2)}  // grana della pellicola
  ctx.restore();
}
function drawVolleyInner(){
  ctx.setTransform(RS,0,0,RS,RS*OX,0);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  // telecamera: spinta sui colpi forti, zoom sulla super
  let tk=1,tx=W/2,ty=H*.6;
  if(VB.rpDraw&&VB.ball){tk=1.42;tx=VB.ball.x;ty=Math.min(VB.ball.y+60,FLOOR-150)}
  else if(VB.spc&&VB.freeze>0){const q=VB.spc.p;tk=1.38+Math.min(.12,VB.spc.t*.003);tx=q.x;ty=q.y-q.c.h*.75}
  else if(VB.cut&&VB.cut.p){tk=1.2;tx=VB.cut.p.x;ty=VB.cut.p.y-VB.cut.p.c.h*.7}
  else if(VB.cam&&VB.phase==='play'&&!(typeof fxLite==='function'&&fxLite()&&false)){tk=VB.cam.k;tx=VB.cam.x;ty=VB.cam.y}
  else if(VB.phase==='point'&&VB.fin&&VB.pt<108){const f=VB.fin,fp=f.type==='out'&&f.loser?f.loser:f.p;if(VB.pt<34||!fp){tk=f.type==='block'?1.25:1.32;tx=f.type==='block'?VB_NET:f.x;ty=FLOOR-(f.type==='block'?220:150)}else{tk=1.38;tx=fp.x;ty=fp.y-fp.c.h*.7}}
  else if(VB.phase==='point'&&VB.pt<40&&VB.ball&&VB.slowUsed){tk=1.22;tx=VB.ball.x;ty=FLOOR-140}
  else if(VB.phase==='over'&&VB.pt<120&&VB.ball){tk=1.15;tx=VB.ball.x;ty=FLOOR-120}
  else{const vk=typeof vfxZoom==='function'?vfxZoom():null;if(vk){tk=vk.k;tx=vk.x;ty=vk.y}
    else if((VB.phase==='play'||VB.phase==='serve')&&!VB.vs4){const bx=VB.ball?VB.ball.x:W/2;if(vbHeat()){tk=1.06;tx=W/2+(bx-W/2)*.3;ty=FLOOR-260}else{tk=1;tx=W/2;ty=H/2}}}
  // nessuna testa tagliata: la telecamera tiene sempre dentro la testa (e le braccia alzate) dei giocatori inquadrati
  if(tk>1.001&&VB.P){const half=H/(2*tk);let top=1e9;for(const p of VB.P){if(Math.abs(p.x-tx)>W/(2*tk)+60)continue;top=Math.min(top,p.y-(typeof charScale==='function'?charScale(p):1)*600*(p.sz||1)-(p.state==='celebrate'||VB.phase!=='play'?40:0))}
    if(top<1e9){if(top-24<ty-half)ty=top-24+half;
      if(ty+half<FLOOR+40){const span=FLOOR+40-(top-24);tk=Math.max(1,Math.min(tk,H/span));ty=(FLOOR+40+top-24)/2}}}
  ZOOM.k+=(tk-ZOOM.k)*.14;ZOOM.x+=(tx-ZOOM.x)*.14;ZOOM.y+=(ty-ZOOM.y)*.14;
  if(ZOOM.k>1.001&&VB.P){let top=1e9;for(const p of VB.P){if(Math.abs(p.x-ZOOM.x)>W/(2*ZOOM.k)+60)continue;top=Math.min(top,p.y-Math.max(p.c.h*1.45,(typeof charScale==='function'?charScale(p):1)*640*(p.sz||1)))}
    if(top<1e9){for(let i=0;i<3;i++){const half=H/(2*ZOOM.k);if(top-20>=ZOOM.y-half)break;ZOOM.y=top-20+half;if(ZOOM.y+half<FLOOR+30){ZOOM.k=Math.max(1,Math.min(ZOOM.k,H/(FLOOR+30-(top-20))));ZOOM.y=(FLOOR+30+top-20)/2}}}}
  // finto 3D: la telecamera si inclina verso chi attacca e "respira" leggermente
  const att=VB.cam&&VB.cam.att||(VB.spc&&VB.freeze>0?VB.spc.p:null),tilt=att&&VB.phase==='play'?-att.face*.055:0;
  VB.tilt=(VB.tilt||0)+(tilt-(VB.tilt||0))*.12;
  ctx.save();VB.camT={k:1,fx:W/2,fy:H/2};
  if(Math.abs(VB.tilt)>.002){const ox=W/2,oy=H*.62,s=1+Math.abs(VB.tilt)*1.6;ctx.translate(ox,oy);ctx.rotate(VB.tilt);ctx.scale(s,s);ctx.translate(-ox,-oy)}
  if(Math.abs(ZOOM.k-1)>.002){const fx=clamp(ZOOM.x,W/(2*ZOOM.k),W-W/(2*ZOOM.k)),fy=clamp(ZOOM.y,H/(2*ZOOM.k),H-H/(2*ZOOM.k));VB.camT={k:ZOOM.k,fx,fy};
    ctx.translate(W/2,H/2);ctx.scale(ZOOM.k,ZOOM.k);ctx.translate(-fx,-fy)}
  if(G.shake>0)ctx.translate((Math.random()-.5)*G.shake*1.6,(Math.random()-.5)*G.shake);
  const dof=!fxLite()&&ZOOM.k>1.04?Math.min(3.2,(ZOOM.k-1)*9):0;
  if(dof)ctx.filter=`blur(${dof.toFixed(1)}px)`;
  drawStage();
  try{afxDrawBack();drawCrowd()}catch(e){}
  if(typeof drawCrumble==='function')drawCrumble();
  vbSkyTime();
  try{drawAmbientBack();drawWeatherBack()}catch(e){}
  ctx.filter='none';
  // campo di sabbia vero (disegnato una volta sola e poi riusato)
  vbDrawCourt();
  if(VB.flashes)for(const f of VB.flashes){if(f.t<0)continue;const k=f.t/10;ctx.save();ctx.globalAlpha=1-k;ctx.fillStyle='#fff';ctx.translate(f.x,f.y);ctx.rotate(.785);const r=10*(1-k)+4;ctx.fillRect(-r,-1.5,r*2,3);ctx.fillRect(-1.5,-r,3,r*2);ctx.beginPath();ctx.arc(0,0,4,0,7);ctx.fill();ctx.restore()}
  if(VB.kotc&&APP.vbK){const K=APP.vbK,side=K.king===0?0:K.king===K.onR?1:-1;if(side>=0){ctx.save();const x0=side===0?0:VB_NET,g=ctx.createLinearGradient(0,FLOOR-40,0,H);g.addColorStop(0,'rgba(255,210,60,0)');g.addColorStop(.4,'rgba(255,210,60,.16)');g.addColorStop(1,'rgba(255,210,60,.05)');ctx.fillStyle=g;ctx.fillRect(x0,FLOOR-40,W/2,H);ctx.restore()}}
  // segnale di caduta per la tua squadra
  const pred=VB.phase==='play'?vbPredict():null;
  if(pred&&pred.x<VB_NET&&pred.t>8){ctx.save();ctx.strokeStyle=G.frame%10<5?'#ffd23a':'#ff4d5e';ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(pred.x,FLOOR+8,22,7,0,0,7);ctx.stroke();ctx.restore()}
  // mostro della super schiacciata
  // fine partita: i mostri dei vincitori enormi alle loro spalle
  if(VB.phase==='over'&&VB.pt>40){const a=Math.min(1,(VB.pt-40)/20);ctx.save();ctx.globalAlpha=a*.8;
    for(const p of VB.P)if(p.team===VB.winner)drawMonster(p.c.id,Math.floor(G.frame/12)%4,p.x-p.face*40,FLOOR+20,H*.98,p.face);ctx.restore()}
  if(typeof drawSummonBack==='function')drawSummonBack();
  if(VB.summon)vbDrawMonster();
  if(VB.summon2){const s2=VB.summon2;if(++s2.t>150)VB.summon2=null;else{ctx.save();ctx.globalAlpha=Math.min(1,s2.t/6)*Math.min(1,(150-s2.t)/25)*.9;drawMonsterM(s2.p.c.id,s2.t<10?0:s2.t<60?1:s2.t<120?5:s2.t<138?1:7,s2.p.x+s2.p.face*120,FLOOR+40,H*.9,-s2.p.face);ctx.restore()}}
  if(typeof drawVfxBehind==='function')drawVfxBehind();
  vbDrawSpikeMonsters();if(typeof vbBoxDraw==='function')vbBoxDraw();
  // giocatori (ombre poi corpi)
  for(const p of VB.P){const hgt=FLOOR-p.y,s=Math.max(.35,1-hgt/400),wide=p.state==='dive'&&!p.lunge?1.7:1;ctx.fillStyle=`rgba(0,0,0,${.35*s})`;ctx.beginPath();ctx.ellipse(p.x+(p.state==='dive'&&!p.lunge?p.face*p.c.h*.3:0),FLOOR+4,60*p.sz*s*wide,10*s,0,0,7);ctx.fill()}
  // rete
  const nt=vbNetTop();vbDrawNet();vbFloodlights();
  // ombra della palla (fondamentale per capire dove cade)
  const b=VB.ball;
  if(b){const hgt=FLOOR-b.y,s=Math.max(.25,1-hgt/520),R=VB_BR*(1.6+(1-s)*1.4);const g=ctx.createRadialGradient(b.x,FLOOR+5,0,b.x,FLOOR+5,R);g.addColorStop(0,`rgba(20,10,0,${.6*s})`);g.addColorStop(.55,`rgba(20,10,0,${.3*s})`);g.addColorStop(1,'rgba(20,10,0,0)');ctx.save();ctx.fillStyle=g;ctx.translate(b.x,FLOOR+5);ctx.scale(1,.32);ctx.translate(-b.x,-(FLOOR+5));ctx.beginPath();ctx.arc(b.x,FLOOR+5,R,0,7);ctx.fill();ctx.restore()}
  const order=[...VB.P].sort((a,b)=>(a.y<FLOOR-5?1:0)-(b.y<FLOOR-5?1:0));
  for(const p of order){const L=vbLook(p);
    // scia come negli scatti del picchiaduro
    if(!fxLite()&&(p.state==='dive'||p.state==='spike'&&p.t<8)){const T=p.tr||(p.tr=[]);T.push({x:p.x,y:p.y,L:{...L,anim:L.anim?{...L.anim}:null}});while(T.length>4)T.shift();
      T.forEach((a,i)=>drawFighterImage(p,a.L,.1+.08*i,vbW(a.x),a.y,p.face,'lighter'))}else p.tr=[];
    if(VB.superBall&&VB.lastHit===p&&VB.phase==='play'){ctx.save();const g=ctx.createRadialGradient(p.x,p.y-p.c.h*.5,10,p.x,p.y-p.c.h*.5,p.c.h*.8);g.addColorStop(0,p.c.color+'88');g.addColorStop(1,p.c.color+'00');ctx.fillStyle=g;ctx.fillRect(p.x-p.c.h,p.y-p.c.h*1.4,p.c.h*2,p.c.h*1.6);ctx.restore()}
    if(VB.armed[p.team]&&typeof drawAura==='function'){try{drawAura({c:p.c,x:vbW(p.x),y:p.y,sz:p.sz,face:p.face,state:'x',aura:300,vis:{},pal:null},L,false)}catch(e){}}
    if(VB.cam&&VB.cam.att===p&&!fxLite()){for(const [ox,oy] of [[-4,0],[4,0],[0,-4],[0,4]]){const L2={...L,ox:ox,oy:oy};drawFighterImage(p,L2,.5,vbW(p.x),p.y,p.face,'lighter')}}
    if(VB.onFire===p.team&&VB.phase!=='intro'){ctx.save();ctx.globalCompositeOperation='lighter';const hh=p.c.h,T0=G.frame;
      for(let i=0;i<9;i++){const fx=p.x+Math.sin(i*2.1+T0*.21)*hh*.22,ph=(T0*.08+i*.37)%1,fy=p.y-hh*.05-ph*hh*1.1,r=hh*.22*(1-ph*.6);const g=ctx.createRadialGradient(fx,fy,0,fx,fy,r);g.addColorStop(0,'rgba(255,240,160,.9)');g.addColorStop(.5,'rgba(255,120,20,.6)');g.addColorStop(1,'rgba(255,40,0,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(fx,fy,r,0,7);ctx.fill()}ctx.restore()}
    // movimenti morbidi: quando cambia la posa, quella vecchia sfuma sotto la nuova per qualche fotogramma
    {const key=L.anim?L.anim.set+L.anim.i:'p'+L.pose;if(p._lk!==key){if(p._lk!=null&&!fxLite())p._pv={L:p._lL,x:p._lx,y:p._ly,a:1};p._lk=key}
     const pv=p._pv;if(pv&&pv.a>0){drawFighterImage(p,pv.L,pv.a*.55,vbW(pv.x+(p.x-pv.x)*.6),pv.y+(p.y-pv.y)*.6,p.face);pv.a-=.34}
     p._lL={...L,anim:L.anim?{...L.anim}:null};p._lx=p.x;p._ly=p.y}
    drawFighterImage(p,L,1,vbW(p.x),p.y,p.face);
    if(VB.onFire===p.team&&VB.phase!=='intro'&&G.frame%3===0&&VB.fire)VB.fire.push({x:p.x+(Math.random()-.5)*p.c.h*.4,y:p.y-Math.random()*p.c.h,vx:(Math.random()-.5),vy:-1.5-Math.random()*2,t:0,life:18,sz:6+Math.random()*6});
    if(VB.armed[p.team]&&typeof drawAura==='function'){try{drawAura({c:p.c,x:vbW(p.x),y:p.y,sz:p.sz,face:p.face,state:'x',aura:300,vis:{},pal:null},L,true)}catch(e){}}
    const isHum=!window.DIAG&&(p.team===0&&(VB.coop||p===VB.active)||VB.vs&&p===VB.active1),pcol=p.team===0?(VB.coop&&p.slot===1?'#7fd8ff':'#7dff9b'):'#ff9b5a';
    // cerchio del tempo: si stringe verso la mano e diventa verde al punto più alto del salto
    if(isHum&&p.y<FLOOR-10&&(p.spikeQ||VB.lastTeam===p.team&&VB.touches>=1)&&VB.phase==='play'){const hp=vbHandTop(p,'vbF',1),av=Math.abs(p.vy),rr=16+Math.min(60,av*7);
      ctx.save();ctx.strokeStyle=av<1.6?'#7dff9b':av<4.5?'#ffd23a':'#ff4d5e';ctx.lineWidth=av<1.6?6:4;ctx.beginPath();ctx.arc(hp.x,hp.y,rr,0,7);ctx.stroke();if(av<1.6){ctx.globalAlpha=.35;ctx.fillStyle='#7dff9b';ctx.fill()}ctx.restore()}
    // mira in volo: freccia e bersaglio nel campo avversario, cambiano con la levetta
    if(isHum&&p.y<FLOOR-10&&p.spikeQ&&VB.phase==='play'&&!VB.rpDraw){const ai=p.aimIn||{},dr=p.team===0?1:-1,o=x=>VB_NET+dr*x;
      const A=ai.d?['A PICCO',o(185),'#ff4d5e']:ai.f?['LUNGOLINEA',o(485),'#ffd23a']:ai.b?['CUT',o(95),'#3dfcff']:['PIAZZATA',o(320),'#fff'];
      const hp=vbHandTop(p,'vbF',1),pu=1+Math.sin(G.frame*.4)*.08;ctx.save();ctx.strokeStyle=A[2];ctx.lineWidth=4;ctx.setLineDash([14,10]);ctx.lineDashOffset=-G.frame*2;ctx.globalAlpha=.85;
      ctx.beginPath();ctx.moveTo(hp.x,hp.y);ctx.quadraticCurveTo((hp.x+A[1])/2,A[0]==='CUT'?FLOOR-260:hp.y+40,A[1],FLOOR);ctx.stroke();ctx.setLineDash([]);
      ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(A[1],FLOOR+6,46*pu,14*pu,0,0,7);ctx.stroke();ctx.globalAlpha=.25;ctx.fillStyle=A[2];ctx.fill();ctx.globalAlpha=1;
      ctx.beginPath();ctx.moveTo(A[1]-12,FLOOR+6);ctx.lineTo(A[1]+12,FLOOR+6);ctx.moveTo(A[1],FLOOR-2);ctx.lineTo(A[1],FLOOR+14);ctx.stroke();ctx.restore();
      txt(A[0],A[1],FLOOR-26,30,A[2],'center',6,'#000',FTAG);
      txt('◀ ▶ ▼ MIRA',p.x,p.y-p.c.h*1.5,18,'#fff','center',4,'#000',FTAG)}
    if(isHum&&(VB.coop||VB.vs)&&VB.phase!=='intro'){txt(VB.coop?(p.slot?'G2':'G1'):(p.team?'G2':'G1'),p.x,p.y-p.c.h*1.25-(L.lift||0),20,pcol,'center',5,'#000',FTAG)}
    if(VB.vs&&p===VB.active1&&VB.phase!=='intro'&&VB.phase!=='over'){const h2=vbHint(p);if(h2)txt(h2,Math.max(170,Math.min(W-170,p.x)),p.y-p.c.h*1.45,22,'#ff9b5a','center',5,'#000',FTAG)}
    if(VB.coop&&p.team===0&&p.slot===1&&VB.phase==='play'){const h2=vbHint(p);if(h2)txt(h2,Math.max(170,Math.min(W-170,p.x)),p.y-p.c.h*1.45,22,'#7fd8ff','center',5,'#000',FTAG)}
    if(p===(VB.net&&NET.side?VB.active1:VB.active)&&VB.phase!=='intro'&&VB.phase!=='over'){const y=p.y-p.c.h*1.12-(L.lift||0)-Math.abs(Math.sin(G.frame*.15))*8;ctx.save();ctx.fillStyle='#7dff9b';ctx.strokeStyle='#000';ctx.lineWidth=4;
      ctx.beginPath();ctx.moveTo(p.x-16,y-22);ctx.lineTo(p.x+16,y-22);ctx.lineTo(p.x,y);ctx.closePath();ctx.stroke();ctx.fill();ctx.restore()}}
  vbDrawNearPole();
  if(VB.sand){ctx.save();for(const g of VB.sand){const a=g.wind?.6:g.rest?Math.max(0,1-(g.t-20)/40):1;if(a<=0)continue;ctx.globalAlpha=a;ctx.fillStyle=g.c;ctx.fillRect(g.x,g.y,g.sz,g.sz)}ctx.restore()}
  {const h=vbHint(),A=VB.active;if(h&&A)txt(h,Math.max(170,Math.min(W-170,A.x)),A.y-A.c.h*1.4-(A.y<FLOOR?0:0),h.length>14?20:28,h.includes('MURO')?'#7fd8ff':'#ffd23a','center',5,'#000',FTAG)}
  if(false)  {const A=VB.active,att=VB.phase==='play'&&VB.P.find(q=>q.team===1&&q.y<FLOOR-20&&Math.abs(q.x-VB_NET)<330);
   if(A&&att&&A.y>=FLOOR&&Math.abs(A.x-VB_NET)<160&&VB.lastTeam===1&&G.frame%12<8)txt('SALTA! MURO!',A.x,A.y-A.c.h*1.35,30,'#7fd8ff','center',6,'#000',FTAG)}
  // palla con scia
  if(b){
    if(VB.fire&&VB.fire.length){ctx.save();ctx.globalCompositeOperation='lighter';for(const f of VB.fire){const k=f.t/f.life;ctx.globalAlpha=(1-k)*.8;
      ctx.fillStyle=k<.3?'#fff3b0':k<.6?(VB.superBall?'#ff3a0a':'#ff9b2a'):'#ff3a1a';ctx.beginPath();ctx.arc(f.x,f.y,f.sz*(1-k*.6),0,7);ctx.fill()}ctx.restore()}
    if(VB.ghost){VB.ghost.forEach((g,i)=>{ctx.save();ctx.globalAlpha=(i+1)/VB.ghost.length*.35;g.ghost=1;g.hot=b.hot;vbDrawBall(g);ctx.restore()})}
    if(VB.cone){const c=VB.cone,k=c.t/12,L=(c.big?160:110)*(0.4+k);ctx.save();ctx.translate(c.x,c.y);ctx.rotate(c.a);ctx.globalAlpha=(1-k)*.85;ctx.strokeStyle='#fff';ctx.lineWidth=4*(1-k)+1;
      ctx.beginPath();ctx.moveTo(-L,-L*.45);ctx.quadraticCurveTo(-L*.2,-8,8,0);ctx.quadraticCurveTo(-L*.2,8,-L,L*.45);ctx.stroke();
      ctx.beginPath();ctx.ellipse(-L*.25,0,10+k*30,26+k*60,0,0,7);ctx.stroke();ctx.restore()}
    if(VB.shot&&!VB.rpDraw){const S=VB.shot,k=Math.min(1,S.t/8),a2=S.t<70?1:Math.max(0,1-(S.t-70)/20);if(a2>0){ctx.save();ctx.globalAlpha=a2;
      ctx.strokeStyle=S.col;ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(S.x,FLOOR+6,50*k,15*k,0,0,7);ctx.stroke();ctx.restore();
      ctx.save();ctx.globalAlpha=a2;ctx.translate(S.x,FLOOR-34);ctx.rotate(-.08);const sc2=S.t<6?2-S.t/6:1;ctx.scale(sc2,sc2);txt(S.txt,0,0,40,S.col,'center',7,'#000',FDRIP);ctx.restore()}}
    if(VB.shot&&VB.shot.cut&&VB.spiked&&VB.phase==='play'&&VB.trail.length>2){ctx.save();ctx.strokeStyle='#3dfcff';ctx.lineWidth=6;ctx.globalAlpha=.7;ctx.beginPath();VB.trail.forEach((q,i)=>{const w=Math.sin(i*.9+G.frame*.5)*10;i?ctx.lineTo(q.x,q.y+w):ctx.moveTo(q.x,q.y+w)});ctx.stroke();ctx.restore()}
    vbDrawSig(b);vbDrawBall(b);
    // cerchio della battuta in salto: si stringe sulla palla, quando è verde premi SCHIACCIA = MISSILE
    {const sv=VB.server;if(sv&&sv.state==='serveToss'&&sv.jumpServe&&vbSrvHuman(sv)&&sv.t>=12&&!VB.rpDraw){const d=sv.t-30,ok=Math.abs(d)<=2,rr=VB_BR+8+Math.abs(d)*5;
      ctx.save();ctx.strokeStyle=ok?'#7dff9b':d<0?'#ffd23a':'#ff4d5e';ctx.lineWidth=ok?7:4;ctx.beginPath();ctx.arc(b.x,b.y,rr,0,7);ctx.stroke();
      if(ok){ctx.globalAlpha=.35;ctx.fillStyle='#7dff9b';ctx.fill();ctx.globalAlpha=1;txt('ORA!',b.x,b.y-rr-10,26,'#7dff9b','center',5,'#000',FTAG)}ctx.restore()}}
  }
  // linee di velocità quando la palla vola (come negli anime)
  if(b&&!b.held&&(VB.spiked||VB.superBall)&&VB.phase==='play'){const sp=Math.hypot(b.vx,b.vy);if(sp>12){const a=Math.atan2(b.vy,b.vx);ctx.save();ctx.translate(b.x,b.y);ctx.rotate(a);
    for(let i=0;i<16;i++){const yy=((i*53+G.frame*7)%300)-150,len=120+((i*37)%160);ctx.globalAlpha=.18+((i*13)%10)/40;ctx.fillStyle=VB.superBall?'#ffb03a':'#fff';ctx.fillRect(-len-60-((G.frame*23+i*41)%200),yy,len,i%3?2:4)}ctx.restore()}}
  for(const r of VB.rings){const k=r.t/24,rr=(r.big?40:24)+k*(r.big?220:140);ctx.save();ctx.globalAlpha=1-k;ctx.strokeStyle=r.col;ctx.lineWidth=(r.big?14:9)*(1-k)+1;ctx.beginPath();ctx.arc(r.x,r.y,rr,0,7);ctx.stroke();
    ctx.strokeStyle='#fff';ctx.lineWidth=3*(1-k);ctx.beginPath();ctx.arc(r.x,r.y,rr*.7,0,7);ctx.stroke();ctx.restore()}
  vbDrawFin();
  for(const s of G.sparks)drawSpark(s);
  if(typeof drawVfxFront==='function')drawVfxFront();
  for(const s of VBFX){ctx.globalAlpha=1-s.t/s.life;ctx.fillStyle=s.col;ctx.fillRect(s.x,s.y,4,4)}ctx.globalAlpha=1;
  try{afxDrawFront();drawAmbientFront();drawWeatherFront()}catch(e){}
  vbFrontGrains();
  vbGrade();
  if(typeof drawSummonFront==='function')drawSummonFront();
  for(const o of VB.pops){const k=o.t/60,s=o.t<6?1.5-o.t/12:1;ctx.save();ctx.globalAlpha=Math.min(1,(1-k)*2);ctx.translate(o.x,o.y-k*40);ctx.scale(s,s);txt(o.txt,0,0,o.size,o.col,'center',6,'#000',FTAG);ctx.restore()}
  ctx.restore();
  vbFinSpot();
  vbCinema();
  if(VB.conf&&VB.conf.length){for(const c of VB.conf){ctx.save();ctx.translate(c.x,c.y);ctx.rotate(c.r);ctx.scale(1,Math.cos(c.t*.15));ctx.fillStyle=c.c;ctx.fillRect(-c.w/2,-c.h/2,c.w,c.h);ctx.restore()}}
  if(G.flash>0){ctx.fillStyle=`rgba(255,255,255,${G.flash/14})`;ctx.fillRect(0,0,W,H)}
  if(VB.phase==='intro'){vbDrawIntro();return}
  if(VB.phase==='kwait'){vbDrawKwait();return}
  if(typeof lookGrade==='function')lookGrade();vbDrawCrack();if(typeof vbBoxOverlay==='function')vbBoxOverlay();drawVolleyHud();vbDrawPointCut();vbDrawCutin();vbDrawSpecial();vbDrawCall();if(typeof drawBanner==='function')drawBanner();
  if(VB.phase==='over'&&VB.pt>150)vbDrawWinners();
  if(VB.net&&NET.on){txt('ONLINE · PING '+Math.round(NET.ping)+' ms',W-12,H-44,14,NET.ping>120?'#ff4d6d':'#9fe8ff','right',3,'#000',FTAG);
    if(NET.remotePause&&!G.paused)txt('PAUSA DELL\'AMICO',W/2,H/2,44,'#ffcf2e','center',6,'#000',FDRIP);else if(NET.stallT>30&&NET.live)txt('IN ATTESA DELL\'AMICO…',W/2,H/2,36,'#fff','center',6,'#000',FDRIP)}
}
// ---- campo realistico ------------------------------------------
// prospettiva: la linea di fondo lontana è più in alto e più stretta, quella vicina più in basso e più larga
const VBC={far:FLOOR-38,near:FLOOR+50};
function vbSandTex(){
  if(VBC.tex)return VBC.tex;const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
  g.fillStyle='#e6cc96';g.fillRect(0,0,256,256);
  for(let i=0;i<5200;i++){const r=Math.random();g.fillStyle=r<.3?'rgba(150,115,60,.35)':r<.6?'rgba(255,245,215,.45)':r<.8?'rgba(200,160,95,.4)':'rgba(120,95,55,.3)';const sz=Math.random()<.9?1.5:3;g.fillRect(Math.random()*256,Math.random()*256,sz,sz)}
  for(let i=0;i<40;i++){g.strokeStyle='rgba(160,125,70,.18)';g.lineWidth=2;g.beginPath();const y=Math.random()*256;g.moveTo(0,y);g.bezierCurveTo(80,y+6,170,y-6,256,y+3);g.stroke()} // piccole onde di vento
  return VBC.tex=c;
}
function vbBuildCourt(){
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
  const top=FLOOR-70;
  // sabbia su tutta la parte bassa, che sfuma verso lo sfondo
  g.save();g.fillStyle=g.createPattern(vbSandTex(),'repeat');g.fillRect(0,top,W,H-top);
  const sh=g.createLinearGradient(0,top,0,H);sh.addColorStop(0,'rgba(255,240,200,.55)');sh.addColorStop(.25,'rgba(255,230,180,.0)');sh.addColorStop(.75,'rgba(120,85,40,.12)');sh.addColorStop(1,'rgba(80,55,25,.35)');
  g.fillStyle=sh;g.fillRect(0,top,W,H-top);
  g.globalCompositeOperation='destination-out';const fade=g.createLinearGradient(0,top,0,top+30);fade.addColorStop(0,'rgba(0,0,0,1)');fade.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=fade;g.fillRect(0,top,W,30);g.restore();
  // solchi e impronte che vanno in profondità (danno il senso del 3D)
  g.save();g.globalAlpha=.16;g.strokeStyle='#7a5a2c';g.lineWidth=2;
  for(let i=0;i<=18;i++){const t=i/18,x0=(VB_L+46)+(VB_R-VB_L-92)*t,x1=(VB_L-160)+(VB_R-VB_L+320)*t;g.beginPath();g.moveTo(x0,VBC.far+4);g.quadraticCurveTo((x0+x1)/2+Math.sin(i)*14,(VBC.far+VBC.near)/2,x1,H);g.stroke()}
  g.globalAlpha=.1;for(let i=0;i<6;i++){const y=VBC.far+(H-VBC.far)*Math.pow(i/6,1.6);g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}
  g.restore();
  // linee del campo: nastri blu in prospettiva
  const fl=VB_L+46,fr=VB_R-46,nl=VB_L-34,nr=VB_R+34;
  g.save();g.lineJoin='round';
  g.strokeStyle='rgba(0,0,0,.18)';g.lineWidth=7;g.beginPath();g.moveTo(fl,VBC.far+2);g.lineTo(fr,VBC.far+2);g.lineTo(nr,VBC.near+3);g.lineTo(nl,VBC.near+3);g.closePath();g.stroke();
  g.strokeStyle='#1d5fd8';g.lineWidth=5;g.beginPath();g.moveTo(fl,VBC.far);g.lineTo(fr,VBC.far);g.lineTo(nr,VBC.near);g.lineTo(nl,VBC.near);g.closePath();g.stroke();
  g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=1.5;g.beginPath();g.moveTo(fl,VBC.far-1.5);g.lineTo(fr,VBC.far-1.5);g.stroke();
  // ancoraggi agli angoli
  for(const [x,y] of [[fl,VBC.far],[fr,VBC.far],[nl,VBC.near],[nr,VBC.near]]){g.fillStyle='#0c2f7a';g.fillRect(x-5,y-4,10,8)}
  g.restore();
  // ombra della rete sulla sabbia (sole alto a sinistra)
  g.save();g.fillStyle='rgba(40,25,10,.18)';g.beginPath();g.moveTo(VB_NET+16,VBC.far);g.lineTo(VB_NET+60,VBC.far+6);g.lineTo(VB_NET+30,VBC.near+8);g.lineTo(VB_NET-14,VBC.near);g.closePath();g.fill();g.restore();
  VBC.court=c;VBC.key=W+'x'+H;
}
// ora del giorno: con i punti si va dal pomeriggio al tramonto alla notte coi fari accesi
function vbTod(){const sc=VB.score||[0,0],tot=VB.kotc&&APP.vbK?APP.vbK.pts.reduce((a,b)=>a+b,0)/(APP.vbK.target*2.2):(sc[0]+sc[1])/(VB.win*1.6);return Math.min(1,tot)}
function vbSkyTime(){
  const k=VB.todK=(VB.todK||0)+(vbTod()-(VB.todK||0))*.02;if(k<.05)return;
  const sun=Math.min(1,k/.5),night=Math.max(0,(k-.5)/.5);
  ctx.save();ctx.globalCompositeOperation='multiply';
  ctx.fillStyle=`rgba(255,${Math.round(200-60*sun)},${Math.round(160-80*sun)},${.35*sun*(1-night*.5)})`;ctx.fillRect(0,0,W,H);
  if(night>0){ctx.fillStyle=`rgba(40,50,110,${.75*night})`;ctx.fillRect(0,0,W,H)}
  ctx.restore();
  if(night>.2){ctx.save();ctx.globalAlpha=Math.min(1,(night-.2)*2);ctx.fillStyle='#fff';for(let i=0;i<70;i++){const x=(i*173)%W,y=(i*97)%260,tw=.5+.5*Math.sin(G.frame*.05+i);ctx.globalAlpha=Math.min(1,(night-.2)*2)*tw*.9;ctx.fillRect(x,y,2,2)}ctx.restore()}
  VB.night=night;
}
function vbFloodlights(){
  const n=VB.night||0;if(n<.15)return;const a=Math.min(1,(n-.15)*1.6);
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(const [x,d] of [[40,1],[W-40,-1]]){const g=ctx.createLinearGradient(x,60,x+d*500,FLOOR);g.addColorStop(0,`rgba(255,250,220,${.35*a})`);g.addColorStop(1,'rgba(255,250,220,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(x,60);ctx.lineTo(x+d*780,FLOOR+60);ctx.lineTo(x+d*160,FLOOR+60);ctx.closePath();ctx.fill();
    ctx.fillStyle=`rgba(255,255,240,${.9*a})`;ctx.fillRect(x-22,48,44,18)}
  const pool=ctx.createRadialGradient(W/2,FLOOR+10,40,W/2,FLOOR+10,560);pool.addColorStop(0,`rgba(255,245,210,${.22*a})`);pool.addColorStop(1,'rgba(255,245,210,0)');ctx.fillStyle=pool;ctx.fillRect(0,FLOOR-200,W,H);
  ctx.restore();
  // pali dei fari
  ctx.save();ctx.globalAlpha=a;ctx.fillStyle='#222';for(const x of [40,W-40])ctx.fillRect(x-4,66,8,FLOOR-80);ctx.restore();
}
function vbDrawCourt(){if(!VBC.court||VBC.key!==W+'x'+H)vbBuildCourt();ctx.drawImage(VBC.court,0,0)}
// rete in prospettiva: palo lontano più piccolo e più alto sullo schermo, palo vicino più grande
function vbDrawNet(){
  const nt=vbNetTop(),H0=FLOOR-nt;                       // altezza della rete al centro del campo
  const fx=VB_NET+20,fy=VBC.far,fh=H0*.93,nx=VB_NET-20,ny=VBC.near,nh=H0*1.08;
  const ftop=fy-fh,ntop=ny-nh,mesh=H0*.42;               // la maglia è alta circa 1 metro
  VB.netWave=Math.max(0,(VB.netWave||0)*.955);if(VB.blocked||VB.netHit||VB.tapeT>10)VB.netWave=Math.max(VB.netWave,1);
  const F=G.frame,wind=VB.wind||0,wob=Math.sin(F*.045)*(2.2+Math.abs(wind)*160)+Math.sin(F*.11+1)*1.2+VB.netWave*Math.sin(F*.55)*16;
  ctx.save();
  // palo lontano
  ctx.fillStyle='#9aa3ad';ctx.fillRect(fx-4,ftop-14,8,fh+14);ctx.fillStyle='#1d5fd8';ctx.fillRect(fx-6,fy-70,12,66);
  // maglia
  ctx.beginPath();ctx.moveTo(fx,ftop);ctx.lineTo(nx,ntop);ctx.lineTo(nx,ntop+mesh*1.08);ctx.lineTo(fx,ftop+mesh*.93);ctx.closePath();
  ctx.fillStyle='rgba(10,10,18,.22)';ctx.fill();ctx.save();ctx.clip();ctx.strokeStyle='rgba(15,15,20,.75)';ctx.lineWidth=1.1;
  for(let k=0;k<=1;k+=1/12){const y0=ftop+mesh*.93*k,y1=ntop+mesh*1.08*k;ctx.beginPath();ctx.moveTo(fx,y0);ctx.quadraticCurveTo(VB_NET+wob,(y0+y1)/2+wob,nx,y1);ctx.stroke()}
  for(let k=0;k<=1;k+=1/8){const x=fx+(nx-fx)*k,y=ftop+(ntop-ftop)*k,bend=wob*Math.sin(k*Math.PI)*(1+.4*Math.sin(F*.08+k*6)),hh=mesh*(.93+.15*k);ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+bend*1.2,y+hh*.55,x+bend*.4,y+hh);ctx.stroke()}
  ctx.restore();
  const dm=VB.netDmg||0;
  if(dm>.05){ctx.save();ctx.fillStyle='rgba(0,0,0,0)';for(let i=0;i<Math.ceil(dm*7);i++){const k=((i*37)%10)/10,u=((i*53)%10)/10,x=fx+(nx-fx)*k,y=ftop+(ntop-ftop)*k+mesh*(.15+u*.6);
      ctx.strokeStyle='rgba(15,15,20,.9)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x-8,y-6);ctx.lineTo(x+3,y+4);ctx.lineTo(x-2,y+14);ctx.stroke();      // fili strappati che penzolano
      ctx.globalCompositeOperation='destination-out';ctx.beginPath();ctx.ellipse(x,y,6+dm*8,8+dm*10,.4,0,7);ctx.fill();ctx.globalCompositeOperation='source-over'}ctx.restore()}
  ctx.lineCap='round';ctx.strokeStyle='#f4f4f0';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(fx,ftop);ctx.quadraticCurveTo((fx+nx)/2+wob*.5,(ftop+ntop)/2+dm*26+Math.abs(wob)*.25,nx,ntop);ctx.stroke();   // il nastro cede
  ctx.strokeStyle='#1d5fd8';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(fx,ftop+mesh*.93);ctx.lineTo(nx,ntop+mesh*1.08);ctx.stroke();
  ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(fx,ftop);ctx.lineTo(fx,ftop+mesh*.93);ctx.moveTo(nx,ntop);ctx.lineTo(nx,ntop+mesh*1.08);ctx.stroke();
  // cavi tiranti sotto la maglia
  ctx.strokeStyle='rgba(30,30,30,.5)';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(fx,ftop+mesh*.93);ctx.lineTo(fx,fy);ctx.moveTo(nx,ntop+mesh*1.08);ctx.lineTo(nx,ny);ctx.stroke();
  // antenne bianche e rosse (80 cm sopra la rete)
  for(const [x,y,s] of [[fx,ftop,.93],[nx,ntop,1.08]]){const ah=H0*.33*s;vbFlag(x,y-ah,s);for(let i=0;i<8;i++){ctx.fillStyle=i%2?'#fff':'#d21f2e';ctx.fillRect(x-2.5*s,y-ah+i*ah/8,5*s,ah/8+1)}}
  ctx.restore();
}
function vbFlag(x,y,s){const w=VB.wind||0,d=w<0?-1:1,str=Math.min(1,Math.abs(w)*45+.15),T=G.frame*.25;ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  ctx.fillStyle='#ffd23a';ctx.strokeStyle='#000';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(0,0);
  for(let i=0;i<=6;i++){const xx=d*i*7*str+d*4,yy=Math.sin(T+i*.9)*(5-3*str)+i*(1-str)*3;ctx.lineTo(xx,yy)}
  for(let i=6;i>=0;i--){const xx=d*i*7*str+d*4,yy=14+Math.sin(T+i*.9)*(5-3*str)+i*(1-str)*3-i*.8;ctx.lineTo(xx,yy)}ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()}
// palo vicino: è più vicino alla telecamera dei giocatori, quindi va disegnato sopra di loro
function vbDrawNearPole(){
  const nt=vbNetTop(),H0=FLOOR-nt,nx=VB_NET-20,ny=VBC.near,nh=H0*1.08,ntop=ny-nh;ctx.save();
  ctx.fillStyle='#b8c0c8';ctx.fillRect(nx-6,ntop-16,12,nh+16);
  const pad=ctx.createLinearGradient(nx-11,0,nx+11,0);pad.addColorStop(0,'#123f9c');pad.addColorStop(.45,'#2f7bf0');pad.addColorStop(1,'#0c2f7a');ctx.fillStyle=pad;ctx.fillRect(nx-11,ny-120,22,116);
  {const SP=['VIKINGS','KORE OFFICINA','ARENA','CIPOLLONE','JUICE','MARCUCCI'],sp=SP[Math.floor(G.frame/360)%SP.length];ctx.fillStyle='rgba(255,255,255,.92)';ctx.font='bold 11px sans-serif';ctx.save();ctx.translate(nx+4,ny-8);ctx.rotate(-Math.PI/2);ctx.fillText(sp,0,0);ctx.restore()}
  ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(nx,ny+2,18,5,0,0,7);ctx.fill();
  ctx.restore();
}
// ---- riquadri grandi dei giocatori ----------------------------
function vbCard(p,x,y,s,tilt,flip,opt){
  opt=opt||{};const pi=IMG.portrait[p.c.id];
  ctx.save();ctx.translate(x,y);ctx.rotate(tilt);
  if(p.glow>0||opt.hot){ctx.shadowColor=p.c.color;ctx.shadowBlur=24}
  ctx.fillStyle='#0a0a0c';roughPath(-s/2-7,-s/2-7,s+14,s+14,0,p.ci*7+3,4);ctx.fill();ctx.shadowBlur=0;
  ctx.fillStyle='#f3efe2';ctx.fillRect(-s/2,-s/2,s,s);
  const g=ctx.createLinearGradient(0,-s/2,0,s/2);g.addColorStop(0,p.c.color);g.addColorStop(1,p.c.accent||'#140812');
  ctx.fillStyle=g;ctx.fillRect(-s/2+4,-s/2+4,s-8,s-8);
  if(typeof GRUNGE!=='undefined'&&GRUNGE&&GRUNGE.width){ctx.globalAlpha=.25;ctx.drawImage(GRUNGE,-s/2+4,-s/2+4,s-8,s-8);ctx.globalAlpha=1}
  if(pi){ctx.save();ctx.beginPath();ctx.rect(-s/2+4,-s/2+4,s-8,s-8);ctx.clip();if(flip)ctx.scale(-1,1);ctx.drawImage(pi,-s/2+2,-s/2+4,s-4,s-4);ctx.restore()}
  // nastro col nome
  ctx.fillStyle='#0a0a0c';roughPath(-s/2-4,s/2-s*.2,s+8,s*.26,0,p.ci*5+1,3);ctx.fill();
  txt(p.c.name,0,s/2-s*.07,Math.max(13,s*.15),'#fff','center',Math.max(3,s*.035),'#000',FTAG);
  ctx.restore();
}
function vbCrown(x,y,s){ctx.save();ctx.translate(x,y);ctx.scale(s,s);const g=ctx.createLinearGradient(0,-20,0,10);g.addColorStop(0,'#fff3a0');g.addColorStop(1,'#d49b00');
  ctx.fillStyle=g;ctx.strokeStyle='#000';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-24,10);ctx.lineTo(-28,-14);ctx.lineTo(-12,-2);ctx.lineTo(0,-22);ctx.lineTo(12,-2);ctx.lineTo(28,-14);ctx.lineTo(24,10);ctx.closePath();ctx.stroke();ctx.fill();
  ctx.fillStyle='#ff3a5a';for(const x2 of [-14,0,14]){ctx.beginPath();ctx.arc(x2,3,3.5,0,7);ctx.fill()}ctx.restore()}
function vbKotcQueue(){
  const K=APP.vbK;if(!K)return;let x=W/2-(K.queue.length*130)/2+65;
  txt('IN CODA',W/2,146,16,'#fff','center',4,'#000',FTAG);
  for(const ti of K.queue){K.teams[ti].forEach((ci,i)=>vbCard({c:CHARS[ci],ci,glow:0},x-24+i*48,186,44,0,false,{}));
    txt(String(K.pts[ti]),x+62,196,30,'#ffd23a','center',5,'#000',FDIRT);x+=130}
  txt('RE A '+K.target,W/2,232,16,'#ffd23a','center',4,'#000',FTAG);
}
function drawVolleyHud(){vbAdrenaline();vbDrawCharge();
  const sc=VB.score,P=VB.P;
  // punteggio centrale
  ctx.save();ctx.translate(W/2,64);
  ctx.fillStyle='#0a0a0c';roughPath(-170,-50,340,100,0,11,5);ctx.fill();
  ctx.fillStyle='#7dff9b';roughPath(-162,-44,8,88,0,4,2);ctx.fill();ctx.fillStyle='#ff4d5e';roughPath(154,-44,8,88,0,5,2);ctx.fill();
  txt(String(sc[0]),-76,10,78,'#7dff9b','center',8,'#000',FDIRT);txt(String(sc[1]),76,10,78,'#ff4d5e','center',8,'#000',FDIRT);
  txt('VS',0,4,34,'#fff','center',5,'#000',FDRIP);
  txt(VB.net?(NET.side?'G1':'G1 · TU'):'NOI',-76,-40,18,'#fff','center',4,'#000',FTAG);txt(VB.net?(NET.side?'G2 · TU':'G2'):'LORO',76,-40,18,'#fff','center',4,'#000',FTAG);
  if(VB.kotc){const K=APP.vbK,kx=K.king===0?-76:K.king===K.onR?76:null;if(kx!==null)vbCrown(kx,-58,1);}
  // pallina accanto a chi serve
  const sx2=VB.serveTeam===0?-138:138;ctx.save();ctx.translate(sx2,30);ctx.scale(.55,.55);vbDrawBall({x:0,y:0,vx:0,vy:0,rot:G.frame*.05,sq:0,held:true});ctx.restore();
  // tocchi: tre pallini
  if(VB.phase==='play'&&VB.lastTeam>=0){for(let i=0;i<3;i++){ctx.fillStyle=i<VB.touches?(VB.lastTeam===0?'#7dff9b':'#ff4d5e'):'rgba(255,255,255,.25)';ctx.beginPath();ctx.arc(-22+i*22,62,7,0,7);ctx.fill()}}
  ctx.restore();
  // riquadri grandi: due per squadra, con barra super
  const S=118;
  for(const p of P){
    const left=p.team===0,i=p.slot,cx=left?78+i*140:W-78-i*140,cy=78,full=VB.tm[p.team]>=100,arm=VB.armed[p.team];
    vbCard(p,cx,cy,S,(left?-1:1)*(i?.05:-.03),!left,{hot:full||arm||(p===VB.active&&left)});
    const by=cy+S/2+14;
    if(i===0){ // barra SPECIALE della squadra, larga sotto i due riquadri
      const bw=258,bx=left?78-S/2:W-78-S/2-140,tv=VB.tm[p.team],k1=Math.min(1,tv/100),ready=tv>=100,col=p.c.color;
      ctx.save();ctx.fillStyle='#0a0a0c';roughPath(bx-4,by-4,bw+8,26,0,p.ci+9,2);ctx.fill();
      const g=ctx.createLinearGradient(bx,0,bx+bw,0);g.addColorStop(0,p.c.accent||col);g.addColorStop(1,col);
      ctx.fillStyle=arm?(G.frame%10<5?'#fff':'#ffd23a'):g;ctx.fillRect(left?bx:bx+bw*(1-k1),by,bw*k1,18);
      if(tv>100){ctx.fillStyle=G.frame%12<6?'#ff3a0a':'#ffd23a';const k2=Math.min(1,(tv-100)/100);ctx.fillRect(left?bx:bx+bw*(1-k2),by+12,bw*k2,6)}
      // riflesso che scorre
      const sh=((G.frame*6)%(bw+80))-40;ctx.globalCompositeOperation='lighter';ctx.fillStyle='rgba(255,255,255,.25)';ctx.fillRect(bx+Math.max(0,Math.min(bw*k1,left?sh:bw-sh)),by,10,18);ctx.globalCompositeOperation='source-over';
      for(let q=1;q<4;q++){ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(bx+bw*q/4-1,by,2,18)}
      txt('SPECIALE',left?bx+6:bx+bw-6,by+15,15,ready?(G.frame%16<8?'#000':'#fff'):'#fff',left?'left':'right',ready?0:4,'#000',FTAG);
      if(ready&&!(typeof fxLite==='function'&&fxLite())&&G.frame%4===0){ctx.globalCompositeOperation='lighter';ctx.fillStyle=G.frame%8?col:'#fff';ctx.beginPath();ctx.arc(bx+Math.random()*bw,by+Math.random()*18,2+Math.random()*3,0,7);ctx.fill()}
      ctx.restore()}
    if(arm===2)txt(i===0?'COMBINATA ARMATA':'',left?150:W-150,by+46,22,G.frame%8<4?'#ffd23a':'#ff3a0a','center',5,'#000',FTAG);
    else if(arm)txt(i===0?'SPECIALE ARMATO!':'',left?150:W-150,by+46,22,G.frame%10<5?'#ffd23a':'#ff3a0a','center',5,'#000',FTAG);
    else if(VB.tm[p.team]>=200&&i===0&&!VB.solo)txt(left?'COMBINATA PRONTA · PREMI SUPER':'COMBINATA PRONTA',left?150:W-150,by+46,18,G.frame%10<5?'#ff3a0a':'#ffd23a','center',5,'#000',FTAG);
    else if(full&&i===0)txt(left?'SPECIALE PRONTO · PREMI SUPER':'SPECIALE PRONTO',left?150:W-150,by+46,20,G.frame%16<8?'#ffd23a':'#fff','center',5,'#000',FTAG);
    else if(p===(VB.net&&NET.side?VB.active1:VB.active))txt('TU',cx,by+44,22,'#7dff9b','center',5,'#000',FTAG);
    if(VB.server===p&&VB.phase==='serve')txt('BATTE',cx,cy-S/2-12,18,'#ffd23a','center',4,'#000',FTAG);
  }
  if(VB.onFire>=0&&VB.phase!=='intro'){const x=VB.onFire===0?W/2-90:W/2+90;ctx.save();ctx.translate(x,150);ctx.rotate(VB.onFire===0?-.05:.05);const s2=1+Math.sin(G.frame*.3)*.06;ctx.scale(s2,s2);txt('IN FIAMME',0,0,26,G.frame%8<4?'#ff5a1a':'#ffd23a','center',6,'#000',FDRIP);ctx.restore()}
  // contatore dello scambio, come le combo
  if(VB.phase==='play'&&VB.rally>=4&&!(VB.cut&&VB.freeze>0)){const side=VB.lastTeam===0?0:1,x=side===0?150:W-150,pulse=1+Math.max(0,.3-(VB.pt%1000)*0)*0;
    ctx.save();ctx.translate(x,H*.42);ctx.rotate(side===0?-.08:.08);ctx.scale(pulse,pulse);txt(VB.rally+'',0,0,74,'#ffd23a','center',8,'#000',FDRIP);txt('SCAMBIO',0,36,22,'#fff','center',5,'#000',FTAG);ctx.restore()}
  if(VB.wind&&VB.phase!=='intro'){const w=VB.wind,km=Math.round(Math.abs(w)*1200);txt((w<0?'◀◀ ':'')+'VENTO '+km+' km/h'+(w>0?' ▶▶':''),W/2,H-62,20,'#cfefff','center',4,'#000',FTAG)}
  vbLegend();if(VB.kotc&&VB.phase!=='intro')vbKotcQueue();
  if(VB.phase==='serve'&&VB.server&&VB.server.team===vbMyTeam()&&VB.pt>20)
    txt('BATTUTA:  BAGHER dal basso · SCHIACCIA tesa · SCHIACCIA×2 float · ▲+SCHIACCIA in salto (ripremi al cerchio verde = MISSILE)',W/2,H-58,17,'#ffd23a','center',4,'#000',FTAG);
}
// effetti da film durante lo zoom sulla schiacciata
function vbCinema(){
  const on=VB.cam&&VB.cam.att&&VB.phase==='play'?1:0;VB.cine=(VB.cine||0)+(on-(VB.cine||0))*.18;const c=VB.cine,T=VB.camT||{k:1,fx:W/2,fy:H/2};
  if(c>.02){
    const a=VB.cam&&VB.cam.att,sx2=a?(a.x-T.fx)*T.k+W/2:W/2,sy2=a?(a.y-a.c.h*.7-T.fy)*T.k+H/2:H/2;
    ctx.save();
    // colori più intensi e bordi scuri
    const v=ctx.createRadialGradient(sx2,sy2,120,sx2,sy2,W*.62);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(.5,`rgba(20,0,40,${.4*c})`);v.addColorStop(1,`rgba(0,0,0,${.9*c})`);ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
    ctx.globalCompositeOperation='overlay';ctx.fillStyle=`rgba(255,110,30,${.3*c})`;ctx.fillRect(0,0,W,H);ctx.globalCompositeOperation='source-over';
    // linee di concentrazione da fumetto
    {let sd=Math.floor(G.frame/2)*7;const rr=()=>{sd=(sd*9301+49297)%233280;return sd/233280};ctx.fillStyle=`rgba(255,255,255,${.55*c})`;
      for(let i=0,n=fxLite()?36:60;i<n;i++){const an=rr()*6.283,w=.006+rr()*.014,r0=170+rr()*140;ctx.beginPath();ctx.moveTo(sx2+Math.cos(an)*r0,sy2+Math.sin(an)*r0);
        ctx.lineTo(sx2+Math.cos(an-w)*1600,sy2+Math.sin(an-w)*1600);ctx.lineTo(sx2+Math.cos(an+w)*1600,sy2+Math.sin(an+w)*1600);ctx.fill()}}
    // bande nere da cinema
    const bh=58*c;ctx.fillStyle='#000';ctx.fillRect(0,0,W,bh);ctx.fillRect(0,H-bh,W,bh);
    if(a&&c>.6)txt((VB_SIG[a.c.id]||['SCHIACCIATA'])[0],W/2,H-bh/2+10,26,(VB_SIG[a.c.id]||[0,'#fff'])[1],'center',4,'#000',FDRIP);
    ctx.restore()}
  // fotogramma negativo all'impatto, come nei picchiaduro
  if(VB.neg>0){VB.neg--;ctx.save();ctx.globalCompositeOperation='difference';ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);ctx.restore();
    if(VB.neg%2===0){ctx.save();ctx.globalCompositeOperation='saturation';ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);ctx.restore()}}
}
// ---- animazione principale di ogni punto -------------------------
function vbDrawFin(){
  const f=VB.fin;if(!f||VB.rpDraw||f.t>130)return;const t=f.t,x=f.x,fade=t<80?1:Math.max(0,1-(t-80)/30);if(fade<=0)return;
  let sd=Math.floor(f.seed);const rr=()=>{sd=(sd*9301+49297)%233280;return sd/233280};
  ctx.save();ctx.globalAlpha=fade;
  if(f.type==='kill'||f.type==='super'){   // la sabbia si spacca a raggiera
    const L=Math.min(1,t/12)*(f.type==='super'?340:230);ctx.globalCompositeOperation='lighter';
    for(let i=0;i<11;i++){const a=Math.PI+i/10*Math.PI+(rr()-.5)*.2;let px=x,py=FLOOR+6;ctx.strokeStyle=f.type==='super'?'#ff5a1a':'#ffb03a';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(px,py);
      for(let k=1;k<=6;k++){const d=L*k/6;px=x+Math.cos(a)*d+(rr()-.5)*18;py=FLOOR+6+Math.abs(Math.sin(a))*d*.12+(rr()-.5)*6;ctx.lineTo(px,py)}ctx.stroke()}
    ctx.globalCompositeOperation='source-over';
    const k=Math.min(1,t/30);ctx.strokeStyle='#fff';ctx.lineWidth=8*(1-k)+1;ctx.beginPath();ctx.ellipse(x,FLOOR+6,40+k*360,10+k*60,0,0,7);ctx.stroke()}
  if(f.type==='super'&&t<80){   // colonna di fuoco
    const hgt=Math.min(1,t/10)*640,w=90+Math.sin(t*.7)*14;const g=ctx.createLinearGradient(0,FLOOR,0,FLOOR-hgt);g.addColorStop(0,'rgba(255,255,220,.95)');g.addColorStop(.3,'rgba(255,150,30,.8)');g.addColorStop(1,'rgba(255,40,0,0)');
    ctx.globalCompositeOperation='lighter';ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(x-w,FLOOR);ctx.quadraticCurveTo(x-w*.4,FLOOR-hgt*.5,x-w*.2,FLOOR-hgt);ctx.lineTo(x+w*.2,FLOOR-hgt);ctx.quadraticCurveTo(x+w*.4,FLOOR-hgt*.5,x+w,FLOOR);ctx.fill();ctx.globalCompositeOperation='source-over'}
  if(f.type==='ace'){   // fulmine dal cielo sul punto di caduta
    if(t<22&&t%5<3){ctx.globalCompositeOperation='lighter';for(const [lw,c] of [[16,'rgba(120,200,255,.5)'],[6,'#fff']]){ctx.strokeStyle=c;ctx.lineWidth=lw;ctx.beginPath();let px=x+(rr()-.5)*200,py=-40;ctx.moveTo(px,py);
      sd=Math.floor(f.seed)+Math.floor(t/5);while(py<FLOOR){py+=40+rr()*40;px+=(rr()-.5)*70;if(py>FLOOR){py=FLOOR;px=x}ctx.lineTo(px,py)}ctx.stroke()}ctx.globalCompositeOperation='source-over'}
    ctx.fillStyle='rgba(20,10,0,.55)';ctx.beginPath();ctx.ellipse(x,FLOOR+8,70,16,0,0,7);ctx.fill();
    if(t<40){ctx.strokeStyle='#bfe8ff';ctx.lineWidth=3;for(let i=0;i<6;i++){const a=rr()*6.28,d=30+t*4;ctx.beginPath();ctx.moveTo(x,FLOOR-10);ctx.lineTo(x+Math.cos(a)*d,FLOOR-10-Math.abs(Math.sin(a))*d);ctx.stroke()}}}
  if(f.type==='block'){   // muro di energia a rete che poi va in frantumi
    const nt=vbNetTop(),dr=f.team===0?1:-1,R=26;
    for(let r=0;r<7;r++)for(let c=0;c<3;c++){const i=r*3+c,hx0=VB_NET-dr*(10+c*R*1.5)+(r%2)*R*.75*-dr,hy0=nt-150+r*R*1.7;
      const br=Math.max(0,t-22),vx=(rr()-.5)*8-dr*rr()*6,vy=-3-rr()*5,hx=hx0+vx*br,hy=hy0+vy*br+.35*br*br,rt=br*.15*(rr()-.5);if(hy>FLOOR+40)continue;
      const rise=Math.min(1,t/(6+i*.4));ctx.save();ctx.translate(hx,hy);ctx.rotate(rt);ctx.scale(rise,rise);ctx.beginPath();for(let k=0;k<6;k++){const a=k/6*6.283+Math.PI/6;ctx[k?'lineTo':'moveTo'](Math.cos(a)*R*.9,Math.sin(a)*R*.9)}ctx.closePath();
      ctx.fillStyle='rgba(120,220,255,.28)';ctx.fill();ctx.strokeStyle='#bff4ff';ctx.lineWidth=3;ctx.stroke();ctx.restore()}}
  if(f.type==='out'){   // croce rossa sulla sabbia
    const k=Math.min(1,t/10),k2=Math.min(1,Math.max(0,(t-6)/10)),s2=46;ctx.strokeStyle='#ff2a3a';ctx.lineWidth=12;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(x-s2,FLOOR-s2*.35);ctx.lineTo(x-s2+2*s2*k,FLOOR-s2*.35+s2*.7*k);ctx.stroke();
    if(k2>0){ctx.beginPath();ctx.moveTo(x+s2,FLOOR-s2*.35);ctx.lineTo(x+s2-2*s2*k2,FLOOR-s2*.35+s2*.7*k2);ctx.stroke()}
    const lz=f.loser;if(lz&&t>34&&t<100)txt('NOOO!',lz.x,lz.y-lz.c.h*1.35-Math.sin(t*.3)*4,30,'#ff4d5e','center',6,'#000',FDRIP)}
  if(f.type==='rally'||f.type==='super'){   // fuochi d'artificio
    ctx.globalCompositeOperation='lighter';for(let n=0;n<5;n++){const t0=n*12,bt=t-t0;if(bt<0||bt>40)continue;const bx=150+((n*271+f.seed)%(W-300)),by=90+((n*97)%180),cols=['#ffd23a','#ff4d5e','#7dff9b','#5ab4ff','#ff3df0'];
      for(let i=0;i<22;i++){const a=i/22*6.283,d=bt*4.2;ctx.globalAlpha=fade*Math.max(0,1-bt/40);ctx.fillStyle=cols[(n+i)%5];ctx.beginPath();ctx.arc(bx+Math.cos(a)*d,by+Math.sin(a)*d+bt*bt*.04,4,0,7);ctx.fill()}}
    ctx.globalCompositeOperation='source-over'}
  if(f.type==='tip'&&t<50){const k=t/50;ctx.strokeStyle='#7fd8ff';ctx.lineWidth=5*(1-k)+1;for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(x,FLOOR+6,20+k*120+i*24,6+k*30+i*7,0,0,7);ctx.stroke()}}
  ctx.restore();
  // il protagonista del punto
  const fp=f.type==='out'&&f.loser?null:f.p;
  if(fp&&t>34&&t<104){const nm=({kill:'KILL',super:'DISTRUZIONE',ace:'ACE',block:'MURO',rally:'SCAMBIO EPICO',tip:'PUNTO',out:''})[f.type];
    if(nm){const k=Math.min(1,(t-34)/8),s2=2.2-1.2*easeOut(k);ctx.save();ctx.translate(fp.x,fp.y-fp.c.h*1.55);ctx.rotate(-.06);ctx.scale(s2,s2);ctx.globalAlpha=Math.min(1,(104-t)/12);
      txt(fp.c.name,0,-30,20,'#fff','center',5,'#000',FTAG);txt(nm,0,8,44,f.team===0?'#ffd23a':'#ff4d5e','center',8,'#000',FDRIP);ctx.restore()}}
}
// riflettore sul protagonista del punto
function vbFinSpot(){
  const f=VB.fin;if(!f||VB.phase!=='point'||VB.rpDraw)return;const t=VB.pt;if(t<34||t>108)return;const p=f.type==='out'&&f.loser?f.loser:f.p;if(!p)return;
  const T=VB.camT||{k:1,fx:W/2,fy:H/2},x=(p.x-T.fx)*T.k+W/2,y=(p.y-p.c.h*.55-T.fy)*T.k+H/2,a=Math.min(1,(t-34)/10)*Math.min(1,(108-t)/12);
  ctx.save();const g=ctx.createRadialGradient(x,y,p.c.h*.5*T.k,x,y,W*.7);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.4,`rgba(0,0,0,${.45*a})`);g.addColorStop(1,`rgba(0,0,0,${.85*a})`);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  ctx.globalCompositeOperation='lighter';const c=f.type==='out'?'255,60,60':f.team===0?'255,220,120':'255,120,100';const g2=ctx.createLinearGradient(x,0,x,y);g2.addColorStop(0,`rgba(${c},${.35*a})`);g2.addColorStop(1,`rgba(${c},0)`);
  ctx.fillStyle=g2;ctx.beginPath();ctx.moveTo(x-40,0);ctx.lineTo(x+40,0);ctx.lineTo(x+p.c.h*.55*T.k,y+p.c.h*.6*T.k);ctx.lineTo(x-p.c.h*.55*T.k,y+p.c.h*.6*T.k);ctx.fill();ctx.restore();
}
function vbDrawCall(){
  const c=VB.call;if(!c)return;const k=c.t,pop=k<8?2.3-1.3*easeOut(k/8):1+Math.sin(k*.3)*.02,a=k>60?1-(k-60)/15:1;
  ctx.save();ctx.globalAlpha=a;ctx.translate(W/2+(k<10?(Math.random()-.5)*14:0),H*.36);ctx.rotate(c.rot-.06);
  // raggi a fumetto dietro la scritta
  ctx.save();ctx.rotate(k*.01);for(let i=0;i<18;i++){ctx.rotate(Math.PI*2/18);ctx.fillStyle=i%2?c.col:'#fff';ctx.globalAlpha=a*.22;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(420*pop,-26);ctx.lineTo(420*pop,26);ctx.fill()}ctx.restore();
  ctx.globalAlpha=a;const fit=Math.min(1,10/Math.max(1,c.txt.length)),pp=fit<1?1+(pop-1)*.4:pop;ctx.scale(pp*fit,pp*fit);
  txt(c.txt,6,6,c.big?120:90,'#000','center',0,'#000',FDRIP);
  txt(c.txt,0,0,c.big?120:90,c.col,'center',12,'#000',FDRIP);
  if(c.sub)txt(c.sub,0,c.big?82:66,34,'#fff','center',6,'#000',FTAG);
  ctx.restore();
}
function vbLegend(){
  if(VB.rpDraw)return;
  if((VB.cine||0)>.3)return;
  const touch=document.body.classList.contains('touch');
  const pads=typeof padCount==='function'?padCount():0;
  const t=(VB.coop||VB.vs)&&pads?'PAD: A schiaccia · B salta (muro/attacco) · X bagher · Y alzata · RT super · levetta: mira (avanti lungolinea, indietro cut, giù a picco)':touch?'LEVETTA muovi · SU salta · MURO (va a rete e salta da solo) · BAGHER · ALZATA · SCHIACCIA (levetta: avanti lungolinea, indietro CUT, giù A PICCO) · SUPER'
                :pads?'PAD: A schiaccia · B salta · LB/CF muro · X bagher · Y alzata · RT super · levetta in volo: avanti lungolinea, indietro CUT, giù A PICCO':'A D muovi · W salta · K muro · U bagher · I alzata · J schiaccia (in volo: D lungolinea, A cut, S a picco) · L super';
  ctx.save();ctx.globalAlpha=.85;ctx.fillStyle='#0a0a0c';roughPath(W/2-470,H-34,940,30,0,7,3);ctx.fill();ctx.restore();
  txt(t,W/2,H-12,17,'#fff','center',3,'#000',FTAG);
  if(VB.phase==='play'||VB.phase==='serve')txt('TOCCO VELOCE = colpo leggero · TIENI PREMUTO = colpo forte',W/2,H-40,15,'#9fe3ff','center',3,'#000',FTAG);
}


// cratere nella sabbia e vetro dello schermo che si crepa (tavole assets/fx/vb)
function vbFxImg(k,i){const F=IMG.vbfx&&IMG.vbfx[k];return F&&F[i]}
function vbDrawCrater(c){c.t++;const S=c.s||1,w=420*S;
  const fi=Math.min(2,Math.floor(c.t/5)),im=vbFxImg('sand',fi);
  if(im){const h=im.height*w/im.width;ctx.drawImage(im,c.x-w/2,FLOOR+18-h*.7,w,h)}
  if(c.t<30){const bi=3+Math.min(2,Math.floor(c.t/10)),bm=vbFxImg('sand',bi);if(bm){const w2=520*S,h2=bm.height*w2/bm.width;ctx.save();ctx.globalAlpha=Math.min(1,(30-c.t)/8);
    ctx.drawImage(bm,c.x-w2/2,FLOOR-h2*.9,w2,h2);ctx.translate(c.x,0);ctx.scale(-1,1);ctx.drawImage(bm,-w2/2+w2*.15,FLOOR-h2*.9,w2,h2);ctx.restore()}}
}
function vbDrawCrack(){const c=VB.crack;if(!c)return;c.t++;if(c.t>150){VB.crack=null;return}
  const fi=Math.min(5,Math.floor(c.t/3)),im=vbFxImg('crack',fi);if(!im)return;
  const a=c.t>110?(150-c.t)/40:1,w=W*1.15,h=im.height*w/im.width,x=Math.max(W*.3,Math.min(W*.7,c.x)),y=H*.46;
  ctx.save();ctx.globalAlpha=a;ctx.globalCompositeOperation='lighter';ctx.drawImage(im,x-w/2,y-h/2,w,h);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=a*.35;ctx.filter='invert(1)';ctx.drawImage(im,x-w/2+2,y-h/2+2,w,h);ctx.filter='none';ctx.restore();
  if(c.t<4){ctx.fillStyle='rgba(255,255,255,.6)';ctx.fillRect(0,0,W,H)}
}
// ---- colpo speciale: raggio laser dietro la palla -------------------
function vbDrawSpcBeam(f){
  const P=f.pts,n=P.length,lite=typeof fxLite==='function'&&fxLite();
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';ctx.lineJoin='round';
  const wob=(i)=>f.kind==='zig'?((i*7+f.t)%4<2?1:-1)*10*(i/n):f.kind==='claw'?Math.sin(i*.9+f.t*.4)*8:0;
  for(const [w,a,col] of [[46,.18,f.c1],[26,.45,f.c1],[10,.95,f.c2]]){
    ctx.strokeStyle=col;ctx.globalAlpha=a;ctx.lineWidth=w*(f.kind==='quake'?1.3:1);ctx.beginPath();
    P.forEach((q,i)=>{const y=q.y+wob(i);i?ctx.lineTo(q.x,y):ctx.moveTo(q.x,y)});ctx.stroke()}
  if(!lite){for(let i=0;i<n;i+=3){const q=P[i];ctx.globalAlpha=.8*i/n;ctx.fillStyle=i%2?f.c1:'#fff';const r=3+Math.random()*5;ctx.beginPath();ctx.arc(q.x+(Math.random()-.5)*30,q.y+(Math.random()-.5)*30,r,0,7);ctx.fill()}}
  if(f.kind==='zeus'||f.kind==='zig'){ctx.globalAlpha=.9;ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.beginPath();P.forEach((q,i)=>{const j=(Math.random()-.5)*36;i?ctx.lineTo(q.x+j,q.y+j*.6):ctx.moveTo(q.x,q.y)});ctx.stroke()}
  // anello d'energia sulla palla
  const b=P[n-1];ctx.globalAlpha=.9;ctx.strokeStyle=f.c2;ctx.lineWidth=5;ctx.beginPath();ctx.arc(b.x,b.y,VB_BR*1.9+Math.sin(f.t*.8)*5,0,7);ctx.stroke();
  ctx.restore();
}
// ---- colpo speciale: stacco stile Mario Strikers, con barra del tempo ----
function vbSpcFrame(id,i){const A=IMG.anim[id];return A&&A.vbX&&A.vbX[i]}
function vbDrawSpecial(){
  const c=VB.spc;if(!c||VB.freeze<=0||c.done)return;
  const p=c.p,t=c.t,left=p.team===0,col=(VB_SIG[c.id]||[0,p.c.color])[1],col2=(VB_SIG[c.id]||[0,0,'#fff'])[2];
  const inK=easeOut(Math.min(1,t/10));
  ctx.save();
  // sfondo: buio, raggi che girano nel colore del personaggio
  ctx.fillStyle=`rgba(4,6,16,${.72*inK})`;ctx.fillRect(0,0,W,H);
  const cx=left?W*.34:W*.66,cy=H*.48;
  ctx.save();ctx.translate(cx,cy);ctx.rotate(t*.012*(left?1:-1));ctx.globalCompositeOperation='lighter';
  for(let i=0;i<28;i++){const a=i/28*Math.PI*2;ctx.fillStyle=i%2?col:col2;ctx.globalAlpha=.16*inK;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(a)*1500,Math.sin(a)*1500);ctx.lineTo(Math.cos(a+.09)*1500,Math.sin(a+.09)*1500);ctx.closePath();ctx.fill()}
  ctx.restore();
  // mostro gigante dietro
  if(typeof drawMonster==='function'){ctx.save();ctx.globalAlpha=.55*inK;drawMonster(c.id,Math.floor(t/7)%4,left?W*.8:W*.2,H+80,H*1.25,left?-1:1);ctx.restore()}
  // il personaggio gigante: carica -> stacco -> colpo
  const fi=c.grade?2:t<26?0:1,fr=vbSpcFrame(c.id,fi);
  if(fr){const h=H*(fi===0?.62:.8)*(1+Math.sin(t*.5)*.01),w=fr.r[2]*h/fr.r[3],sh=c.grade&&t-c.gT<6?(Math.random()-.5)*18:0;
    ctx.save();ctx.translate(cx+sh-(left?0:0),H*.93);if(!left)ctx.scale(-1,1);
    ctx.shadowColor=col;ctx.shadowBlur=40;
    // contorno bianco come nei manga: la figura ripetuta e spostata
    ctx.globalAlpha=.9;ctx.drawImage(fr.atlas,fr.r[0],fr.r[1],fr.r[2],fr.r[3],-w*.5,-h,w,h);
    ctx.shadowBlur=0;ctx.globalAlpha=1;ctx.restore()}
  // nome del colpo che piomba dentro
  const nk=easeOut(Math.min(1,Math.max(0,t-6)/10)),nx=left?W*.97:W*.03;
  ctx.save();ctx.translate(nx+(left?1:-1)*(1-nk)*600,H*.2);ctx.rotate(left?-.06:.06);
  txt('COLPO SPECIALE',0,-46,24,col2,left?'right':'left',5,'#000',FTAG);
  const words=c.name.split(' ');const mid=Math.ceil(words.length/2);
  txt(words.slice(0,mid).join(' '),0,10,60,'#fff',left?'right':'left',10,'#000',FDRIP);
  if(words.length>1)txt(words.slice(mid).join(' '),0,72,60,col,left?'right':'left',10,'#000',FDRIP);
  ctx.restore();
  txt(p.c.name,left?W*.97:W*.03,H*.2+150,26,'#fff',left?'right':'left',6,'#000',FTAG);
  // barra del tempo: ferma la lancetta al centro
  const bw=560,bx=W/2-bw/2,by=H-110,x=c.stopX!=null?c.stopX:vbSpcPos(t);
  ctx.fillStyle='rgba(0,0,0,.7)';ctx.fillRect(bx-10,by-10,bw+20,44);
  ctx.fillStyle='#b8202a';ctx.fillRect(bx,by,bw,24);
  ctx.fillStyle='#ffd23a';ctx.fillRect(bx+bw*(.5-.23),by,bw*.46,24);
  ctx.fillStyle='#3dff7a';ctx.fillRect(bx+bw*(.5-.075),by,bw*.15,24);
  ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.strokeRect(bx,by,bw,24);
  const nx2=bx+bw*x;ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(nx2,by-4);ctx.lineTo(nx2-12,by-22);ctx.lineTo(nx2+12,by-22);ctx.closePath();ctx.fill();ctx.fillRect(nx2-3,by-4,6,32);
  if(!c.grade)txt(c.hum>=0?'PREMI UN TASTO SUL VERDE!':'...',W/2,by+62,22,G.frame%14<7?'#fff':'#ffd23a','center',5,'#000',FTAG);
  else{const g=c.grade,k=Math.min(1,(t-c.gT)/6),sc=2.2-1.2*easeOut(k);ctx.save();ctx.translate(W/2,by-70);ctx.scale(sc,sc);ctx.rotate(-.05);
    txt(g==='perf'?'PERFETTO!':g==='ok'?'BUONO!':'FIACCO...',0,0,54,g==='perf'?'#3dff7a':g==='ok'?'#ffd23a':'#ff5a5a','center',10,'#000',FDRIP);ctx.restore()}
  // lampo bianco all'inizio e al colpo
  if(t<4||(c.grade&&t-c.gT<3)){ctx.fillStyle='rgba(255,255,255,.75)';ctx.fillRect(0,0,W,H)}
  ctx.restore();
}
// stacco della super: banda diagonale col ritratto, come nel picchiaduro
function vbDrawMonster(){
  const s=VB.summon,a=Math.min(1,s.t/6)*Math.min(1,(150-s.t)/25),roar=s.t<10?0:s.t<60?1:s.t<120?5:s.t<138?1:7,sc=1+Math.min(1,s.t/12)*.15+Math.sin(s.t*.5)*.02;
  ctx.save();ctx.globalAlpha=a;const h=H*1.02*sc;
  drawMonsterM(s.p.c.id,roar,s.p.x-s.p.face*90,FLOOR+40,h,s.p.face);ctx.restore();
}
function vbDrawCutin(){
  const c=VB.cut;if(!c||VB.freeze<=0)return;const p=c.p,k=c.t/(c.duo?60:46),left=p.team===0,slide=easeOut(Math.min(1,k*3));
  ctx.save();ctx.fillStyle='rgba(0,0,0,.45)';ctx.fillRect(0,0,W,H);
  ctx.translate(left?-W*(1-slide):W*(1-slide),0);
  ctx.beginPath();ctx.moveTo(0,230);ctx.lineTo(W,180);ctx.lineTo(W,390);ctx.lineTo(0,440);ctx.closePath();
  const g=ctx.createLinearGradient(0,180,0,440);g.addColorStop(0,p.c.accent||p.c.color);g.addColorStop(1,'#120208');ctx.fillStyle=g;ctx.fill();
  ctx.save();ctx.clip();
  if(c.duo){const p2=IMG.portrait[c.duo.c.id];if(p2){const s=380;ctx.save();ctx.globalAlpha=.9;if(left)ctx.drawImage(p2,400,140,s,s);else{ctx.translate(W-400,0);ctx.scale(-1,1);ctx.drawImage(p2,0,140,s,s)}ctx.restore()}}   // il compagno dietro
  const pi=IMG.portrait[p.c.id];if(pi){const s=440;if(left)ctx.drawImage(pi,70,100,s,s);else{ctx.translate(W-70,0);ctx.scale(-1,1);ctx.drawImage(pi,0,100,s,s)}}
  ctx.restore();
  ctx.strokeStyle='#fff';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(0,230);ctx.lineTo(W,180);ctx.moveTo(W,390);ctx.lineTo(0,440);ctx.stroke();
  const mon=(typeof SPIRIT!=='undefined'&&SPIRIT[p.c.id]&&SPIRIT[p.c.id].name)||'';
  ctx.restore();ctx.save();if(VB.summon){ctx.globalAlpha=.9;drawMonster(p.c.id,3,left?W*.78:W*.22,H+60,H*1.1*slide,left?-1:1);ctx.globalAlpha=1}
  ctx.translate(left?-W*(1-slide):W*(1-slide),0);
  txt(c.title||'SUPER SCHIACCIATA',left?W-60:60,316,58,'#fff',left?'right':'left',10,'#000',FDRIP);
  txt(mon||p.c.name,left?W-60:60,252,28,p.c.color,left?'right':'left',6,'#000',FTAG);
  ctx.restore();
}
function vbFace(p,im,left,off,q,label,big){
  const s=big?1:.82,fw=250*s,fh=fw*(im.height/2)/(im.width/2),x=left?24-off:W-24-fw+off,y=150+(big?0:16),sw=im.width/2,sh=im.height/2,col=p.team===0?'#3dff7a':'#ff4d5e';
  ctx.save();ctx.translate(x+fw/2,y+fh/2);ctx.rotate(left?-.04:.04);ctx.translate(-fw/2,-fh/2);
  ctx.fillStyle='#000';ctx.beginPath();ctx.moveTo(-8,-8);ctx.lineTo(fw+18,-8);ctx.lineTo(fw+8,fh+8);ctx.lineTo(-18,fh+8);ctx.closePath();ctx.fill();
  ctx.save();ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(fw+10,0);ctx.lineTo(fw,fh);ctx.lineTo(-10,fh);ctx.closePath();ctx.clip();
  if(!left){ctx.translate(fw,0);ctx.scale(-1,1)}
  ctx.drawImage(im,(q%2)*sw,Math.floor(q/2)*sh,sw,sh,0,0,fw,fh);ctx.restore();
  ctx.strokeStyle=col;ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(fw+10,0);ctx.lineTo(fw,fh);ctx.lineTo(-10,fh);ctx.closePath();ctx.stroke();
  ctx.fillStyle=col;ctx.fillRect(left?-10:0,fh-4,fw+10,30);
  txt(p.c.name,left?4:fw-4,fh+12,20,'#000',left?'left':'right',0);
  ctx.restore();
  if(label)txt(label,left?x+fw*.55:x+fw*.45,y-14,44,'#ffd23a','center',8,'#000',FDRIP);
}
// dopo ogni punto: il ritratto grande di chi ha segnato entra di lato
function vbDrawPointCut(){
  const c=VB.pcut;if(!c||!c.p||VB.phase==='intro')return;const p=c.p,left=p.team===0,k=c.t;
  const inK=easeOut(Math.min(1,k/12)),outK=k>70?(k-70)/20:0,off=(1-inK+outK)*340;
  // volti di profilo: chi segna urla, l'avversario si arrabbia
  const fw=IMG.vbface&&IMG.vbface[p.c.id];
  if(fw){const opp=(VB.lastHit&&VB.lastHit.team!==p.team?VB.lastHit:null)||VB.P.find(q=>q.team!==p.team),fl=opp&&IMG.vbface[opp.c.id];
    vbFace(p,fw,left,off,k<34?(Math.floor(k/7)%2?3:1):3,'',true);
    if(fl){const k2=Math.max(0,k-8),in2=easeOut(Math.min(1,k2/12)),off2=(1-in2+outK)*340;vbFace(opp,fl,!left,off2,k2<20?2:(Math.floor(k2/9)%2?2:0),'',false)}
    return}
  const x=left?150-off:W-150+off,y=H*.5;
  vbCard(p,x,y,210,left?-.08:.08,!left,{hot:true});
  txt(p.team===VB.ptTeam?'PUNTO DI':'',x,y-128,22,'#fff','center',5,'#000',FTAG);
}
// presentazione 2 vs 2
function vbDrawIntro(){
  const t=VB.pt,P=VB.P;
  ctx.save();ctx.fillStyle='rgba(5,3,12,.72)';ctx.fillRect(0,0,W,H);
  // bande diagonali delle due squadre
  const sl=easeOut(Math.min(1,t/22));
  ctx.save();ctx.translate(-W*(1-sl),0);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(W*.56,0);ctx.lineTo(W*.44,H);ctx.lineTo(0,H);ctx.closePath();
  let g=ctx.createLinearGradient(0,0,W*.5,H);g.addColorStop(0,'rgba(40,160,90,.55)');g.addColorStop(1,'rgba(5,30,15,.75)');ctx.fillStyle=g;ctx.fill();ctx.restore();
  ctx.save();ctx.translate(W*(1-sl),0);ctx.beginPath();ctx.moveTo(W*.56,0);ctx.lineTo(W,0);ctx.lineTo(W,H);ctx.lineTo(W*.44,H);ctx.closePath();
  g=ctx.createLinearGradient(W,0,W*.5,H);g.addColorStop(0,'rgba(200,30,50,.55)');g.addColorStop(1,'rgba(40,5,10,.75)');ctx.fillStyle=g;ctx.fill();ctx.restore();
  // mostri alle spalle
  const A0=P.filter(p=>p.team===0),B0=P.filter(p=>p.team===1);
  if(t>30){const a=Math.min(1,(t-30)/25)*.45;ctx.save();ctx.globalAlpha=a;
    drawMonster(A0[0].c.id,0,250,H+30,H*.95,1);drawMonster(B0[0].c.id,0,W-250,H+30,H*.95,-1);ctx.restore()}
  // quattro riquadri grandi
  const S=VB.solo?300:230,cards=VB.solo?[[A0[0],300,H*.5,-.06,0],[B0[0],W-300,H*.5,.06,3]]:[[A0[0],170,250,-.07,0],[A0[1],390,420,.05,6],[B0[0],W-170,250,.07,3],[B0[1],W-390,420,-.05,9]];
  for(const [p,x,y,tl,d] of cards){const k=easeOut(Math.min(1,Math.max(0,(t-8-d*2)/16))),left=p.team===0;
    if(k<=0)continue;vbCard(p,left?x-(1-k)*600:x+(1-k)*600,y,S,tl,!left,{hot:true})}
  // VS
  if(t>34){const k=Math.min(1,(t-34)/10),s=2.6-1.6*easeOut(k);ctx.save();ctx.translate(W/2,H*.47);ctx.scale(s,s);ctx.rotate(-.06);
    txt('VS',0,0,150,'#ffd23a','center',14,'#000',FDRIP);ctx.restore();if(t===35){G.flash=10;G.shake=14}}
  txt(APP.vbCar?'CARRIERA · TAPPA '+(APP.vbCar.stage+1)+': '+VB_CAR[Math.min(APP.vbCar.stage,VB_CAR.length-1)][0]:VB.kotc?'KING OF THE COURT · SFIDATE IL RE':APP.vbTour?'TORNEO · '+['QUARTI DI FINALE','SEMIFINALE','FINALE'][APP.vbTour.round]:VB.solo?'BEACH VOLLEY · 1 VS 1':'BEACH VOLLEY · 2 VS 2',W/2,62,40,'#fff','center',7,'#000',FTAG);
  if(t>60){txt('NOI',W*.18,H-40,34,'#7dff9b','center',6,'#000',FDIRT);txt('LORO',W*.82,H-40,34,'#ff4d5e','center',6,'#000',FDIRT)}
  if(t>60&&G.frame%40<26)txt('TOCCA UN TASTO PER INIZIARE',W/2,H-40,22,'#fff','center',5,'#000',FTAG);
  ctx.restore();
}
// fine partita: i due vincitori in grande
function vbDrawKwait(){
  const K=APP.vbK,t=VB.pt;ctx.save();ctx.fillStyle='rgba(5,3,12,.75)';ctx.fillRect(0,0,W,H);
  txt('SIETE IN CODA',W/2,80,56,'#ff4d5e','center',9,'#000',FDRIP);txt('le altre coppie si sfidano per la corona',W/2,122,22,'#fff','center',5,'#000',FTAG);
  K.log.forEach((L,i)=>{if(t<i*28)return;const y=190+i*62,a=Math.min(1,(t-i*28)/10);ctx.globalAlpha=a;
    K.teams[L[0]].forEach((ci,j)=>vbCard({c:CHARS[ci],ci,glow:0},W/2-260+j*56,y,50,0,false,{}));
    txt(L[2]?'PUNTO DEL RE':'NUOVO RE!',W/2,y+10,26,L[2]?'#ffd23a':'#7dff9b','center',5,'#000',FTAG);
    K.teams[L[1]].forEach((ci,j)=>vbCard({c:CHARS[ci],ci,glow:0},W/2+204+j*56,y,50,0,true,{}));if(!L[2])vbCrown(W/2-232,y-40,.7)});
  ctx.globalAlpha=1;
  if(K.champ===undefined&&t>K.log.length*28)txt('TOCCA A VOI: SFIDATE IL RE!',W/2,H-60,30,'#7dff9b','center',6,'#000',FDRIP);
  ctx.restore();
}
function vbDrawWinners(){
  if(VB.kotc&&APP.vbK){const K=APP.vbK,k=Math.min(1,(VB.pt-150)/20),ord=[0,1,2,3].sort((a,b)=>K.pts[b]-K.pts[a]);
    ctx.save();ctx.globalAlpha=k;ctx.fillStyle='rgba(5,3,12,.75)';ctx.fillRect(0,0,W,H);
    txt(K.champ===0?'SIETE I RE DELLA SPIAGGIA!':'IL RE DELLA SPIAGGIA',W/2,86,54,K.champ===0?'#ffd23a':'#ff4d5e','center',9,'#000',FDRIP);
    ord.forEach((ti,r)=>{const y=190+r*118;ctx.fillStyle=ti===K.champ?'rgba(255,210,60,.35)':'rgba(255,255,255,.08)';roughPath(W/2-360,y-50,720,100,0,r*3+1,4);ctx.fill();
      txt((r+1)+'°',W/2-310,y+14,44,'#fff','center',6,'#000',FDIRT);K.teams[ti].forEach((ci,j)=>vbCard({c:CHARS[ci],ci,glow:0},W/2-170+j*100,y,84,0,false,{}));
      txt(ti===0?'NOI':'',W/2+20,y+12,26,'#7dff9b','center',5,'#000',FTAG);txt(K.pts[ti]+' PUNTI',W/2+220,y+14,40,'#ffd23a','center',6,'#000',FDIRT);if(ti===K.champ)vbCrown(W/2-170,y-58,1.1)});
    if(VB.pt>220&&G.frame%40<26)txt('TOCCA PER IL MENU',W/2,H-22,22,'#fff','center',5,'#000',FTAG);ctx.restore();vbDrawResult();return}
  const k=Math.min(1,(VB.pt-150)/20),w=VB.winner,Pw=VB.P.filter(p=>p.team===w),T=APP.vbTour;
  ctx.save();ctx.globalAlpha=k;ctx.fillStyle='rgba(5,3,12,.72)';ctx.fillRect(0,0,W,H);
  const champ=T&&w===0&&T.round===2;
  if(T){
    // tabellone del torneo
    const names=['QUARTI','SEMIFINALE','FINALE'];
    txt(champ?'CAMPIONI DEL TORNEO!':w===0?'AVANTI! PROSSIMO TURNO':'ELIMINATI',W/2,90,58,champ||w===0?'#ffd23a':'#ff4d5e','center',9,'#000',FDRIP);
    for(let r=0;r<3;r++){const y=200+r*140,done=r<T.round||(r===T.round&&w===0),lost=r===T.round&&w!==0,next=r===T.round+1&&w===0&&!champ;
      ctx.fillStyle=done?'rgba(40,160,90,.5)':lost?'rgba(200,30,50,.5)':next?'rgba(255,210,58,.35)':'rgba(255,255,255,.08)';roughPath(W/2-430,y-58,860,116,0,r*5+2,4);ctx.fill();
      txt(names[r],W/2-330,y+12,30,'#fff','center',5,'#000',FTAG);
      T.mine.forEach((ci,i)=>vbCard({c:CHARS[ci],ci,glow:0},W/2-150+i*100,y,90,-.04,false,{}));
      txt('VS',W/2+40,y+14,40,'#fff','center',6,'#000',FDRIP);
      T.opps[r].forEach((ci,i)=>vbCard({c:CHARS[ci],ci,glow:0},W/2+150+i*100,y,90,.04,true,{}));
      txt(done?'✔':lost?'✖':next?'▶':'',W/2+400,y+16,44,done?'#7dff9b':lost?'#ff4d5e':'#ffd23a','center',6,'#000',FTAG)}
    if(champ){const cx=W/2,cy=H-70,g=ctx.createLinearGradient(cx-40,0,cx+40,0);g.addColorStop(0,'#b8860b');g.addColorStop(.5,'#fff3a0');g.addColorStop(1,'#b8860b');ctx.fillStyle=g;
      ctx.beginPath();ctx.moveTo(cx-44,cy-60);ctx.lineTo(cx+44,cy-60);ctx.quadraticCurveTo(cx+40,cy-10,cx+8,cy);ctx.lineTo(cx+8,cy+14);ctx.lineTo(cx+26,cy+24);ctx.lineTo(cx-26,cy+24);ctx.lineTo(cx-8,cy+14);ctx.lineTo(cx-8,cy);ctx.quadraticCurveTo(cx-40,cy-10,cx-44,cy-60);ctx.fill();
      for(let i=0;i<40;i++){const x=(i*97+G.frame*(2+i%3))%W,y=(i*53+G.frame*(3+i%4))%H;ctx.fillStyle=['#ffd23a','#ff4d5e','#7dff9b','#5ab4ff'][i%4];ctx.fillRect(x,y,8,14)}}
  } else {
    if(Pw.length===1)vbCard(Pw[0],W/2,H*.48,300,-.04,w!==0,{hot:true});
    else{vbCard(Pw[0],W/2-150,H*.48,250,-.06,false,{hot:true});vbCard(Pw[1],W/2+150,H*.48,250,.06,true,{hot:true})}
    txt(w===vbMyTeam()?'HAI VINTO!':VB.net?'HA VINTO L\'AMICO':'HANNO VINTO LORO',W/2,H*.48-180,56,w===0?'#ffd23a':'#ff4d5e','center',9,'#000',FDRIP);
    txt(VB.score[0]+' - '+VB.score[1],W/2,H*.48+190,48,'#fff','center',8,'#000',FDIRT);
  }
  vbDrawResult();
  if(VB.pt>220&&G.frame%40<26)txt(T&&w===0&&!champ?'TOCCA PER LA PROSSIMA PARTITA':'TOCCA PER IL MENU',W/2,H-22,22,'#fff','center',5,'#000',FTAG);
  ctx.restore();
}
// ---- selezione: tu scegli te e il compagno, la CPU sceglie gli avversari ----
function vbPick(){
  const M=APP.vbMode||{size:2,tour:false},vs=APP.vbPlayers==='vs'&&!M.tour&&!M.kotc&&!M.car,need=M.size*(vs?2:1);
  APP.vbPicks=APP.vbPicks||[];APP.vbPicks.push(APP.cursor);
  const n=APP.vbPicks.length;APP._vbAll=APP.vbPicks.slice();
  if(n<need){APP.selecting=1;APP.cursor=(APP.cursor+1)%CHARS.length;highlight();
    $('#select-title').textContent=vs?(n<M.size?'G1: SCEGLI IL COMPAGNO':n===M.size?'G2: SCEGLI IL TUO':'G2: SCEGLI IL COMPAGNO'):'SCEGLI IL COMPAGNO';return}
  const mine=APP.vbPicks.slice(0,M.size),pool=[...CHARS.keys()].filter(i=>!APP.vbPicks.includes(i)).sort(()=>Math.random()-.5);
  const team=()=>{const o=[];for(let k=0;k<M.size;k++)o.push(pool.pop());return o};
  APP.vbPicks=[];APP.selecting=0;APP.vbK=null;
  if(M.car){const V=vbProg();APP.vbTour=null;APP.vbLast=null;APP.vbCar={stage:Math.min(V.car||0,VB_CAR.length-1),mine,opp:team(),diff0:APP.diff};vbCarStart();return}
  if(M.kotc){const t1=team(),t2=team(),t3=team();APP.vbTour=null;APP.vbLast=null;APP.vbK={teams:[mine,t1,t2,t3],pts:[0,0,0,0],king:1,onR:1,queue:[2,3],target:6,log:[]};startVolley(mine,t1);return}
  if(M.tour){APP.vbTour={mine,opps:[team(),team(),team()],round:0};APP.vbLast=null;startVolley(mine,APP.vbTour.opps[0])}
  else{APP.vbTour=null;const opp=vs?APP._vbAll.slice(M.size):team();APP.vbLast=[mine,opp];startVolley(mine,opp)}
}
function vbCarOpp(mine){const pool=[...CHARS.keys()].filter(i=>!mine.includes(i)).sort(()=>Math.random()-.5);return [pool[0],pool[1]]}
function vbCarStart(){const C=APP.vbCar,st=VB_CAR[Math.min(C.stage,VB_CAR.length-1)];APP.diff=st[1];startVolley(C.mine,C.opp);VB.boost=st[2];VB.win=C.stage<2?11:15}
function vbMenuPl(){const b=document.querySelector('#vb-pl');if(!b)return;const v=APP.vbPlayers||'1';b.firstChild.textContent='GIOCATORI: '+({'1':'1','coop':'2 IN SQUADRA','vs':'2 UNO CONTRO L\'ALTRO'}[v]);
  const sm=b.querySelector('small');if(sm)sm.textContent=v==='1'?'Collega 2 joypad (o dividi la tastiera) per giocare in due.':v==='coop'?'G1 e G2 nella stessa squadra contro il computer. Pad 1 e pad 2, oppure tastiera WASD e frecce.':'G1 contro G2 (partita e 1 vs 1). Pad 1 e pad 2, oppure tastiera WASD e frecce.'}
function vbMenuDiff(){vbMenuPl();const b=document.querySelector('#vb-diff');if(b)b.firstChild.textContent='DIFFICOLTÀ: '+({easy:'FACILE',normal:'NORMALE',hard:'DIFFICILE',expert:'CAMPIONE',master:'ESPERTO'}[APP.diff]||'NORMALE')}

// ---- adrenalina: scambio infuocato, match point, musica che accelera ----
function vbHeat(){return VB.phase==='play'&&VB.rally>=8}
function vbAdrenaline(){
  const heat=vbHeat(),s=VB.score||[0,0],mp=!VB.kotc&&VB.win&&(s[0]>=VB.win-1||s[1]>=VB.win-1)&&s[0]!==s[1];
  if(heat&&!VB.heatOn){VB.heatOn=1;vbPop(W/2,H*.3,'SCAMBIO INFUOCATO 🔥','#ff7a1a',46);G.shake=Math.max(G.shake,8);if(typeof crowdHype==='function')crowdHype(90)}
  if(!heat&&VB.phase!=='play')VB.heatOn=0;
  try{const m=AUDIO&&AUDIO.music;if(m){const r=heat?Math.min(1.14,1+(VB.rally-7)*.012):1;if(Math.abs((m.playbackRate||1)-r)>.005){m.preservesPitch=false;m.playbackRate=r}}}catch(e){}
  const F=G.frame;
  if(heat&&!fxLite()){const k=Math.min(1,(VB.rally-7)/10),a=(.3+.14*Math.sin(F*.2))*(.6+k*.4);ctx.save();
    const g=ctx.createRadialGradient(W/2,H/2,H*.38,W/2,H/2,H*.9);g.addColorStop(0,'rgba(255,90,0,0)');g.addColorStop(1,`rgba(255,${60+Math.floor(60*Math.sin(F*.13))},0,${a})`);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    for(let i=0;i<6+k*10;i++){const x=(i*197+F*3)%W,y=H-((F*4+i*83)%220);ctx.globalAlpha=.5;ctx.fillStyle=i%2?'#ffd23a':'#ff5a1a';ctx.beginPath();ctx.arc(x,y,2+i%3,0,7);ctx.fill()}ctx.restore()}
  if(mp&&VB.phase!=='over'){const beat=(F%50)<6||((F%50)>12&&(F%50)<17),a=beat?.32:.1;ctx.save();
    const g=ctx.createRadialGradient(W/2,H/2,H*.5,W/2,H/2,H);g.addColorStop(0,'rgba(255,0,40,0)');g.addColorStop(1,`rgba(255,0,40,${a})`);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    txt('MATCH POINT',W/2,H-92,beat?30:26,'#ff4d5e','center',5,'#000',FDRIP);ctx.restore()}
}

// forza del colpo dal tasto: rilasciato subito = leggero, tenuto fino al colpo = forte
function vbPower(p){const c=p.chg;if(!c)return .5;const full=c.k==='spike'?20:12;let k=Math.min(1,c.f/full);if(c.held)k=Math.max(k,.62);return Math.max(.1,k)}
function vbDrawCharge(){const C=VB.camT||{k:1,fx:W/2,fy:H/2};for(const p of VB.P){const c=p.chg;if(!c||!c.held||c.f<3||window.DIAG)continue;if(p.team===1&&!VB.vs)continue;
  const k=vbPower(p),x=(p.x-C.fx)*C.k+W/2,y=(p.y-p.c.h*1.55-C.fy)*C.k+H/2;ctx.save();ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(x-36,y,72,10);
  ctx.fillStyle=k<.42?'#9fe3ff':k>.8?'#ff5a1a':'#ffd23a';ctx.fillRect(x-34,y+2,68*k,6);ctx.restore()}}
