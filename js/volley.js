// ============================================================
//  KING OF THE COURT — BEACH VOLLEY 2 vs 2 (stile Power Spikes)
//  Vista laterale, rete al centro. Un tasto per colpire: il gioco
//  sceglie da solo bagher, palleggio o schiacciata.
// ============================================================
const VB={on:false};
const VB_NET=640,VB_L=56,VB_R=1224,VB_G=.3,VB_BR=17,VB_WIN=15;
function vbNetTop(){return FLOOR-262}
// ---- creazione ------------------------------------------------
function vbPlayer(ci,team,slot,control){
  const base=CHARS[ci],c={...base,h:base.h*.72};
  const p={ci,c,team,slot,control,sz:c.h/330,pal:null,vis:{squash:0,hit:0,hitK:0},jitter:0,
    face:team===0?1:-1,x:0,y:FLOOR,vx:0,vy:0,state:'ready',t:0,hitBuf:0,anim:0,
    speed:3.3+(base.walkF||5)*.42,jump:-(13.2+(base.jumpX||4.4)*.35),power:base.dmg||1,meter:0,cool:0};
  return p;
}
function startVolley(teamA,teamB){
  APP.mode='volley';G.rumble=null;G.ring=null;G.tag=null;G.training=false;G.fighters=[];G.proj=[];G.sparks=[];G.texts=[];
  G.arena=APP.arena||'beach';G.cam.x=(STAGE_W-W)/2;G.shake=0;G.flash=0;G.hitstop=0;G.freeze=0;G.slowmo=0;G.bannerT=0;
  if(typeof fatalReset==='function')fatalReset();
  const P=[vbPlayer(teamA[0],0,0,'human'),vbPlayer(teamA[1],0,1,'cpu'),vbPlayer(teamB[0],1,0,'cpu'),vbPlayer(teamB[1],1,1,'cpu')];
  Object.assign(VB,{on:true,P,ball:null,score:[0,0],serveTeam:0,serveSlot:[0,0],touches:0,lastTeam:-1,lastHit:null,phase:'serve',pt:0,
    trail:[],superBall:false,msg:null,winner:null,rally:0});
  document.body.classList.add('volley');const lp=document.querySelector('#t-btns [data-btn=LP]');if(lp)lp.textContent='COLPISCI';
  show(null);G.phase='fight';G.paused=false;
  playMusic(typeof ARENA_MUSIC!=='undefined'?(ARENA_MUSIC[G.arena]||'sabbia-rovente'):'sabbia-rovente');
  sfx('gong',1,.55);vbBanner('BEACH VOLLEY','PRIMO A '+VB_WIN,110);
  vbSetupServe();
}
function vbStop(){VB.on=false;document.body.classList.remove('volley');const lp=document.querySelector('#t-btns [data-btn=LP]');if(lp)lp.textContent='PL'}
function vbBanner(t,sub,n,col){G.banner=t;G.sub=sub||'';G.bannerT=n||80;G.bannerAge=0;G.bannerColor=col||'#ffd23a'}
function vbSetupServe(){
  const tm=VB.serveTeam,P=VB.P;VB.phase='serve';VB.pt=0;VB.touches=0;VB.lastTeam=-1;VB.superBall=false;VB.trail=[];VB.rally=0;
  for(const p of P){p.state='ready';p.vx=0;p.vy=0;p.y=FLOOR;p.t=0;p.face=p.team===0?1:-1;
    const side=p.team===0?-1:1;p.x=VB_NET+side*(p.slot===0?400:170)}
  const srv=P.find(p=>p.team===tm&&p.slot===VB.serveSlot[tm]);
  srv.x=tm===0?VB_L+40:VB_R-40;srv.state='serve';VB.server=srv;
  VB.ball={x:srv.x+srv.face*28,y:FLOOR-srv.c.h*.62,vx:0,vy:0,held:true,spin:0};
}
// ---- traiettorie ---------------------------------------------
// lancia la palla da (x,y) verso (tx,ty) con un'altezza di picco 'peak' sopra il punto più alto dei due
function vbLob(b,tx,ty,peak){
  let top=Math.min(b.y,ty)-peak;if((tx<VB_NET)!==(b.x<VB_NET))top=Math.min(top,vbNetTop()-110); // oltre la rete: passa sempre sopra
  const up=b.y-top,down=ty-top;
  const vy=-Math.sqrt(2*VB_G*Math.max(4,up)),T=(-vy/VB_G)+Math.sqrt(2*Math.max(4,down)/VB_G);
  b.vy=vy;b.vx=(tx-b.x)/T;
}
function vbSpikeTo(b,tx,speed){
  const ty=FLOOR-VB_BR,dx=tx-b.x,dy=ty-b.y,T=Math.max(14,Math.hypot(dx,dy)/speed);
  b.vx=dx/T;b.vy=(dy-.5*VB_G*T*T)/T;
}
// dove cadrà la palla (simulazione veloce)
function vbPredict(){
  const b=VB.ball;if(!b||b.held)return null;let x=b.x,y=b.y,vx=b.vx,vy=b.vy,n=0;
  while(y<FLOOR-VB_BR&&n<400){x+=vx;y+=vy;vy+=VB_G;n++;
    if(Math.abs(x-VB_NET)<VB_BR+4&&y>vbNetTop()&&Math.sign(vx)!==0){vx*=-.45}}
  return {x,t:n};
}
function vbBallAt(frames){const b=VB.ball;return {x:b.x+b.vx*frames,y:b.y+b.vy*frames+.5*VB_G*frames*frames}}
// ---- colpi ---------------------------------------------------
function vbReach(p){
  const h=p.c.h,air=p.y<FLOOR-6;
  return air?{x:p.x+p.face*h*.12,y:p.y-h*1.05,r:h*.42}:{x:p.x+p.face*h*.1,y:p.y-h*.62,r:h*.48};
}
function vbCanHit(p){
  const b=VB.ball;if(!b||b.held||VB.phase!=='play'||p.cool>0)return false;
  if(VB.lastHit===p&&VB.touches>0)return false;           // niente doppio tocco
  if((b.x<VB_NET)!==(p.team===0))return false;            // solo nel proprio campo
  // se la palla sta già andando nel campo avversario, non toccarla di nuovo
  if(VB.lastTeam===p.team&&VB.touches>0){const f=vbPredict();if(f&&(f.x<VB_NET)!==(p.team===0)&&Math.sign(b.vx)===(p.team===0?1:-1))return false}
  const R=vbReach(p);if(p.state==='dive')return Math.abs(b.x-(p.x+p.face*p.c.h*.5))<p.c.h*.55&&b.y>FLOOR-p.c.h*.45;
  return Math.hypot(b.x-R.x,b.y-R.y)<R.r+VB_BR;
}
function vbHit(p,kind,sup){
  const b=VB.ball,P=VB.P,mate=P.find(q=>q.team===p.team&&q!==p),dir=p.team===0?1:-1;
  VB.touches=VB.lastTeam===p.team?VB.touches+1:1;VB.lastTeam=p.team;VB.lastHit=p;p.cool=10;VB.rally++;VB.spiked=kind==='spike'?(sup?2:1):0;
  p.meter=Math.min(100,p.meter+(kind==='spike'?3:4));
  const opp=x=>VB_NET+dir*x; // punto nel campo avversario
  if(kind==='spike'){
    // mira dove non c'è nessuno
    let tx=opp(250),best=-1;for(let k=0;k<8;k++){const c=opp(70+Math.random()*470),d=Math.min(...P.filter(q=>q.team!==p.team).map(q=>Math.abs(q.x-c)));if(d>best){best=d;tx=c}}
    const sp=(16+p.power*4)*(sup?1.45:1);vbSpikeTo(b,tx,sp);b.spin=.6*dir;
    // se la traiettoria finirebbe in rete, diventa un pallonetto d'attacco sopra la rete
    {const tn=(VB_NET-b.x)/(b.vx||1e-3);const yn=b.y+b.vy*tn+.5*VB_G*tn*tn;if(tn<0||yn>vbNetTop()-14){vbLob(b,tx,FLOOR-VB_BR,60);b.vx*=1.15}}
    p.state='spike';p.t=0;G.shake=Math.max(G.shake,sup?22:9);sfx('heavy',.8,1);sfx('punch_h2',1,.8);
    if(sup){VB.superBall=true;p.meter=0;G.flash=10;sfx('explode',.5,1);sfx('super',.7,.9);sfx('crowd',1,.6);
      VB.summon={p,t:0};if(typeof summonFx==='function'){const pseudo={c:p.c,x:p.x+G.cam.x,y:p.y,sz:p.sz,face:p.face,side:p.team,z:0};try{summonFx(pseudo,3)}catch(e){}}}
    else VB.superBall=false;
    addVbFx(b.x,b.y,sup?'#ff3a0a':'#fff',sup?26:14);
  } else if(kind==='set'){
    // alzata: palla alta vicino alla rete per il compagno (o oltre la rete al terzo tocco)
    if(VB.touches>=3||!mate){vbLob(b,opp(250+Math.random()*250),FLOOR-VB_BR,170)}
    else vbLob(b,VB_NET-dir*(95+Math.random()*40),FLOOR-mate.c.h*1.3,230);
    p.state='set';p.t=0;sfx('glove',1.2,.7);
  } else if(kind==='serve'){
    const tx=opp(200+Math.random()*330);vbLob(b,tx,FLOOR-VB_BR,sup?120:200);if(sup){b.vx*=1.2;b.vy*=1.05}
    p.state='serveHit';p.t=0;sfx('glove',.8,1);sfx('whoosh',1,.6);VB.touches=0;VB.lastTeam=p.team;
  } else { // bagher
    if(VB.touches>=3)vbLob(b,opp(200+Math.random()*300),FLOOR-VB_BR,150);
    else{const tx=mate?Math.max(VB_L+60,Math.min(VB_R-60,VB_NET-dir*(180+Math.random()*60))):opp(300);vbLob(b,tx,FLOOR-(mate?mate.c.h*.75:VB_BR),VB.superBall?60:140)}
    if(VB.superBall){b.vx*=.6;p.state='dive';p.t=0;VB.superBall=false;G.shake=Math.max(G.shake,10)} // ricevere una super ti butta giù
    else{p.state=p.state==='dive'?'dive':'bump';p.t=0}
    sfx('body',1.2,.7);
  }
  b.held=false;
}
const VBFX=[];
function addVbFx(x,y,col,n){for(let i=0;i<n;i++)VBFX.push({x,y,vx:(Math.random()-.5)*12,vy:(Math.random()-.8)*10,t:0,life:20+Math.random()*14,col})}
// ---- controlli -----------------------------------------------
function vbHuman(p){
  const r=rawFor(0),hitPress=r.LP||r.HP||r.LK||r.HK||r.SP,sup=r.SU,jump=r.u||r.JU;
  const prev=VB.prevIn||{};VB.prevIn={hit:hitPress,sup,jump};
  if((hitPress&&!prev.hit)||(sup&&!prev.sup))p.hitBuf=10,p.supBuf=sup&&p.meter>=100;
  if(p.hitBuf>0)p.hitBuf--;
  if(p.state==='serve'){if(p.hitBuf>0){p.hitBuf=0;vbServe(p,jump||p.supBuf)}return}
  if(p.state==='serveToss'||p.state==='dive')return;
  if(['spike','set','serveHit'].includes(p.state)&&p.t<10)return;
  const ground=p.y>=FLOOR;
  let mv=(r.r?1:0)-(r.l?1:0);p.vx=mv*p.speed*(ground?1:.85);
  if(jump&&!prev.jump&&ground&&!['bump','set'].includes(p.state)){p.vy=p.jump;p.y=FLOOR-1;p.state='air';p.t=0;sfx('jump',1,.4)}
  if(ground&&p.state!=='bump'&&p.state!=='set')p.state=mv?'walk':'ready';
  // colpo: premuto, oppure aiuto automatico (bagher) se la palla ti arriva addosso
  if(vbCanHit(p)){
    const b=VB.ball,air=!ground,nearNet=Math.abs(p.x-VB_NET)<330;
    if(p.hitBuf>0&&air&&nearNet&&b.y<vbNetTop()+30){p.hitBuf=0;vbHit(p,'spike',p.supBuf);p.supBuf=false}
    else if(p.hitBuf>0&&b.y<p.y-p.c.h*.85){p.hitBuf=0;vbHit(p,'set')}
    else if(p.hitBuf>0||b.y>p.y-p.c.h*.85){p.hitBuf=0;vbHit(p,'bump')}
  } else if(p.hitBuf>0&&ground&&VB.ball&&!VB.ball.held&&VB.phase==='play'){
    // tuffo verso la palla bassa fuori portata
    const b=VB.ball,dx=b.x-p.x;if(b.y>FLOOR-p.c.h*.9&&Math.abs(dx)<p.c.h*1.4&&Math.abs(dx)>p.c.h*.35&&b.vy>0&&(b.x<VB_NET)===(p.team===0)){
      p.face=Math.sign(dx);p.state='dive';p.t=0;p.vx=Math.sign(dx)*p.speed*2.4;p.hitBuf=0;sfx('dash',1,.7)}
  }
}
function vbServe(p,jumpServe){
  p.state='serveToss';p.t=0;VB.ball.held=false;VB.ball.vy=-9.5;VB.ball.vx=p.face*.6;p.jumpServe=!!jumpServe;
}
function vbCpu(p){
  const b=VB.ball,P=VB.P,dir=p.team===0?1:-1,mine=x=>(x<VB_NET)===(p.team===0),mate=P.find(q=>q.team===p.team&&q!==p);
  const D=DIFFICULTY[APP.diff]||DIFFICULTY.normal,skill=Math.min(.97,.62+(D.block||.4)*.4);
  if(p.state==='serve'){p.wait=(p.wait||0)+1;if(p.wait>70){p.wait=0;vbServe(p,Math.random()<.4)}return}
  if(p.state==='serveToss')return;
  if(['spike','set','serveHit','dive'].includes(p.state)&&p.t<12)return;
  const ground=p.y>=FLOOR;let tx=p.x;
  const pred=b&&!b.held&&VB.phase==='play'?vbPredict():null;
  const comingHere=pred&&mine(pred.x);
  // chi prende la palla: il più vicino al punto di caduta; l'altro va a rete
  let role='base';
  if(comingHere){const me=Math.abs(pred.x-p.x),him=mate?Math.abs(pred.x-mate.x):999;role=(VB.lastHit===mate||me<=him)&&VB.lastHit!==p?'recv':'net'}
  if(VB.lastTeam===p.team&&VB.touches>=1&&VB.lastHit!==p)role='spiker';
  if(role==='recv')tx=pred.x-dir*p.c.h*.12;
  else if(role==='spiker'||role==='net')tx=VB_NET-dir*(p.c.h*.55);
  else tx=VB_NET-dir*(p.slot===0?380:180);
  // il ricevitore insegue la palla anche se ha già toccato il compagno
  if(role==='spiker'&&b&&!b.held&&mine(b.x)){const f=vbPredict();if(f&&Math.abs(f.x-VB_NET)>p.c.h*1.2)tx=f.x-dir*p.c.h*.1}
  tx=Math.max(VB_L+20,Math.min(VB_R-20,tx));if(p.team===0)tx=Math.min(tx,VB_NET-34);else tx=Math.max(tx,VB_NET+34);
  const dx=tx-p.x;p.vx=Math.abs(dx)<6?0:Math.sign(dx)*p.speed*(ground?1:.85);
  if(ground&&p.state!=='bump'&&p.state!=='set')p.state=Math.abs(p.vx)>.1?'walk':'ready';
  // salto per schiacciare
  if(ground&&role==='spiker'&&b&&!b.held&&b.vy>-2&&mine(b.x)){
    const fr=16,f=vbBallAt(fr);if(Math.abs(f.x-p.x)<p.c.h*.5&&f.y<FLOOR-p.c.h*1.2&&f.y>FLOOR-p.c.h*2.2){p.vy=p.jump;p.y=FLOOR-1;p.state='air';p.t=0}}
  // una sola "decisione" per ogni palla in arrivo: le schiacciate sono difficili da prendere
  if(p.rollId!==VB.rally){p.rollId=VB.rally;const ch=VB.spiked===2?skill*.25:VB.spiked?skill*.55:Math.min(.97,skill+.15);p.willHit=Math.random()<ch}
  if(vbCanHit(p)&&p.willHit){
    const air=!ground,nearNet=Math.abs(p.x-VB_NET)<330;
    if(air&&nearNet&&b.y<vbNetTop()+30)vbHit(p,'spike',p.meter>=100&&Math.random()<.35);
    else if(VB.touches===1&&VB.lastTeam===p.team&&b.y<p.y-p.c.h*.7)vbHit(p,'set');
    else if(b.y<p.y-p.c.h*.85&&VB.lastTeam!==p.team&&Math.random()<.3)vbHit(p,'set');
    else vbHit(p,'bump');
  } else if(ground&&comingHere&&role==='recv'&&b.vy>0&&b.y>FLOOR-p.c.h*.8&&Math.abs(b.x-p.x)>p.c.h*.4&&Math.abs(b.x-p.x)<p.c.h*1.3&&Math.random()<skill*.25){
    p.face=Math.sign(b.x-p.x);p.state='dive';p.t=0;p.vx=p.face*p.speed*2.4;
  }
}
// ---- passo di simulazione -------------------------------------
function vbStep(){
  if(G.shake>0)G.shake=Math.max(0,G.shake-.8);if(G.flash>0)G.flash--;if(G.bannerT>0){G.bannerT--;G.bannerAge++}
  for(const s of VBFX){s.t++;s.x+=s.vx;s.y+=s.vy;s.vy+=.4}for(let i=VBFX.length-1;i>=0;i--)if(VBFX[i].t>VBFX[i].life)VBFX.splice(i,1);
  if(VB.summon&&++VB.summon.t>80)VB.summon=null;
  const P=VB.P,b=VB.ball;VB.pt++;
  if(VB.phase==='point'||VB.phase==='over'){
    for(const p of P){p.t++;p.vx*=.8;p.x+=p.vx;if(p.y<FLOOR){p.y+=p.vy;p.vy+=.8;if(p.y>=FLOOR)p.y=FLOOR}}
    if(b){b.x+=b.vx*.3;if(b.y<FLOOR-VB_BR){b.y+=b.vy;b.vy+=VB_G}else{b.y=FLOOR-VB_BR;b.vx*=.9}}
    if(VB.phase==='point'&&VB.pt>110)vbSetupServe();
    if(VB.phase==='over'&&VB.pt>260){vbStop();G.phase='menu';stopMusic();show('title')}
    return;
  }
  for(const p of P){
    p.t++;if(p.cool>0)p.cool--;
    if(p.control==='human')vbHuman(p);else vbCpu(p);
    // lancio della battuta e colpo
    if(p.state==='serveToss'){p.vx=0;if(p.jumpServe&&p.t===14){p.vy=p.jump*.85;p.y=FLOOR-1}
      if(p.t>=(p.jumpServe?30:26)&&b.held===false&&VB.phase==='serve'){VB.phase='play';b.x=p.x+p.face*20;vbHit(p,'serve',p.jumpServe)}}
    if(p.state==='dive'){p.vx*=.93;if(p.t>34){p.state='ready';p.vx=0}}
    p.x+=p.vx;
    if(p.y<FLOOR||p.vy<0){p.y+=p.vy;p.vy+=.75;if(p.y>=FLOOR){p.y=FLOOR;p.vy=0;if(p.state==='air'||p.state==='spike'||p.state==='serveHit')p.state='ready';sfx('land',1,.25)}}
    // ogni squadra resta nel suo campo
    if(p.team===0)p.x=Math.max(VB_L-20,Math.min(VB_NET-30,p.x));else p.x=Math.max(VB_NET+30,Math.min(VB_R+20,p.x));
    if(p.state!=='dive'&&b&&!b.held&&Math.abs(b.x-p.x)>20&&p.state!=='serveToss')p.face=p.team===0?1:-1;
  }
  if(!b)return;
  if(b.held){const s=VB.server;b.x=s.x+s.face*28;b.y=s.y-s.c.h*.62+Math.sin(VB.pt*.15)*3;return}
  // palla
  b.x+=b.vx;b.y+=b.vy;b.vy+=VB_G;b.spin+=b.vx*.02;
  if(VB.superBall||Math.hypot(b.vx,b.vy)>14){VB.trail.push({x:b.x,y:b.y});if(VB.trail.length>14)VB.trail.shift()}else if(VB.trail.length)VB.trail.shift();
  // rete
  const nt=vbNetTop();
  if(Math.abs(b.x-VB_NET)<VB_BR+5&&b.y>nt-4){
    if(b.y<nt+12){b.vy=-Math.abs(b.vy)*.5;b.vx*=.6;sfx('block',.8,.5)}   // nastro: sobbalza
    else{b.vx=-b.vx*.45;b.x=VB_NET+Math.sign(b.x-VB_NET||1)*(VB_BR+6);sfx('block',.6,.6)}
  }
  // fuori dai lati: muri invisibili oltre lo schermo
  if(b.x<-40||b.x>W+40){vbPoint(VB.lastTeam===0?1:0,'FUORI!');return}
  if(b.y>=FLOOR-VB_BR){
    b.y=FLOOR-VB_BR;addVbFx(b.x,FLOOR-4,'#e9d6a3',16);G.shake=Math.max(G.shake,VB.superBall?16:5);sfx(VB.superBall?'explode':'land',VB.superBall?.6:1.2,.8);
    const inL=b.x>=VB_L&&b.x<VB_NET,inR=b.x>VB_NET&&b.x<=VB_R;
    if(!inL&&!inR){vbPoint(VB.lastTeam===0?1:0,'FUORI!');return}
    vbPoint(inL?1:0,VB.superBall?'SUPER SCHIACCIATA!':'PUNTO!');return;
  }
  // quattro tocchi
  if(VB.touches>3){vbPoint(VB.lastTeam===0?1:0,'4 TOCCHI!')}
}
function vbPoint(team,why){
  VB.phase='point';VB.pt=0;VB.score[team]++;const sc=VB.score;
  const P=VB.P;for(const p of P)if(p.team===team)p.meter=Math.min(100,p.meter+7);
  if(VB.serveTeam!==team){VB.serveSlot[team]=1-VB.serveSlot[team]}VB.serveTeam=team;
  sfx('crowd',1,.7);if(why!=='PUNTO!')sfx('ooh',1,.6);
  const win=(sc[team]>=VB_WIN&&sc[team]-sc[1-team]>=2)||sc[team]>=VB_WIN+4;
  if(win){VB.phase='over';VB.winner=team;vbBanner(team===0?'VITTORIA!':'SCONFITTA',sc[0]+' - '+sc[1],250,team===0?'#ffd23a':'#ff4d5e');
    sfx(team===0?'victory':'ko',1,.8);playMusic(team===0?'vittoria':'sconfitta',true);
    try{if(team===0){SAVE.volleyWins=(SAVE.volleyWins||0)+1;saveGame&&saveGame()}}catch(e){}
    return}
  vbBanner(why,(team===0?'NOI ':'LORO ')+sc[0]+' - '+sc[1],80,team===0?'#7dff9b':'#ff4d5e');
  if(sc[0]===VB_WIN-1||sc[1]===VB_WIN-1)setTimeout(()=>sfx('crowd',1.1,.6),400);
}
// ---- disegno -------------------------------------------------
function vbLook(p){
  const L={pose:POSE.idle,dx:0,rot:0,sy:1,sxk:1,lift:0},A=ANIM[p.c.id]&&IMG.anim[p.c.id]?ANIM[p.c.id]:null;
  const use=(s,i)=>{if(A&&A[s]){L.anim={set:s,i:Math.max(0,Math.min(A[s].length-1,i))};return true}return false};
  const xi=s=>A&&A[s]?Math.max(0,A[s].findIndex(f=>f.x)):0,t=p.t;
  switch(p.state){
    case 'ready':case 'serve':use('crouch',0)||use('idle',0);if(p.state==='serve')use('idle',Math.floor(G.frame/9)%4);break;
    case 'walk':{const n=A&&A.walk?A.walk.length:4;use('walk',Math.floor(G.frame/5)%n);break}
    case 'air':use('jump',p.vy<-6?1:p.vy<4?2:3);break;
    case 'bump':use('crouch',t<10?2:1)||use('hit',0);break;
    case 'set':use('upper',t<5?Math.max(0,xi('upper')-1):xi('upper'));break;
    case 'spike':use('HP',t<4?Math.max(0,xi('HP')-1):xi('HP'))||use('jump',2);L.rot=-.05;break;
    case 'serveToss':use('fireball',t<12?0:1);break;
    case 'serveHit':use('fireball',xi('fireball'));break;
    case 'dive':use('fall',t<8?1:2);break;
  }
  return L;
}
function drawVolley(){
  ctx.setTransform(RS,0,0,RS,0,0);ctx.imageSmoothingEnabled=true;
  ctx.save();if(G.shake>0)ctx.translate((Math.random()-.5)*G.shake*1.6,(Math.random()-.5)*G.shake);
  drawStage();
  // sabbia e linee del campo
  ctx.save();const sand=ctx.createLinearGradient(0,FLOOR-30,0,H);sand.addColorStop(0,'rgba(233,205,150,.0)');sand.addColorStop(.3,'rgba(233,205,150,.55)');sand.addColorStop(1,'rgba(200,170,110,.8)');
  ctx.fillStyle=sand;ctx.fillRect(0,FLOOR-30,W,H);ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(VB_L,FLOOR+6);ctx.lineTo(VB_R,FLOOR+6);ctx.stroke();
  for(const x of [VB_L,VB_R]){ctx.fillStyle='#2a6cff';ctx.fillRect(x-4,FLOOR-2,8,16)}ctx.restore();
  // segnale di caduta per la tua squadra
  const pred=VB.phase==='play'?vbPredict():null;
  if(pred&&pred.x<VB_NET&&pred.t>8){ctx.save();ctx.strokeStyle=G.frame%10<5?'#ffd23a':'#ff4d5e';ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(pred.x,FLOOR+8,22,7,0,0,7);ctx.stroke();ctx.restore()}
  // mostro della super schiacciata
  if(VB.summon){const s=VB.summon,a=Math.min(1,s.t/6)*Math.min(1,(80-s.t)/20);ctx.save();ctx.globalAlpha=a*.85;
    drawMonster(s.p.c.id,s.t<20?3:2,s.p.x-s.p.face*60,FLOOR+10,Math.min(H*.95,s.p.c.h*2.6),s.p.face);ctx.restore()}
  if(typeof drawSummonBack==='function')drawSummonBack();
  // giocatori (ombre poi corpi)
  for(const p of VB.P){const hgt=FLOOR-p.y,s=Math.max(.35,1-hgt/400);ctx.fillStyle=`rgba(0,0,0,${.35*s})`;ctx.beginPath();ctx.ellipse(p.x,FLOOR+4,60*p.sz*s,10*s,0,0,7);ctx.fill()}
  // rete
  const nt=vbNetTop();ctx.save();ctx.fillStyle='#d9d4c4';ctx.fillRect(VB_NET-5,nt-10,10,FLOOR-nt+16);
  // rete vista di tre quarti: pannello a maglie con banda bianca
  ctx.beginPath();ctx.moveTo(VB_NET-18,nt+4);ctx.lineTo(VB_NET+18,nt-8);ctx.lineTo(VB_NET+18,nt+88);ctx.lineTo(VB_NET-18,nt+100);ctx.closePath();
  ctx.fillStyle='rgba(10,10,20,.28)';ctx.fill();ctx.save();ctx.clip();ctx.strokeStyle='rgba(20,20,25,.7)';ctx.lineWidth=1.2;
  for(let y=nt-20;y<nt+110;y+=9){ctx.beginPath();ctx.moveTo(VB_NET-18,y+12);ctx.lineTo(VB_NET+18,y);ctx.stroke()}
  for(let x=-18;x<=18;x+=6){ctx.beginPath();ctx.moveTo(VB_NET+x,nt-20);ctx.lineTo(VB_NET+x,nt+110);ctx.stroke()}ctx.restore();
  ctx.strokeStyle='#fff';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(VB_NET-18,nt+4);ctx.lineTo(VB_NET+18,nt-8);ctx.stroke();
  ctx.strokeStyle='#2a6cff';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(VB_NET-18,nt+100);ctx.lineTo(VB_NET+18,nt+88);ctx.stroke();
  ctx.fillStyle='#c8102e';ctx.fillRect(VB_NET-3,nt-46,6,40);ctx.fillStyle='#fff';for(let i=0;i<4;i++)ctx.fillRect(VB_NET-3,nt-46+i*10,6,5);ctx.restore();
  // ombra della palla (fondamentale per capire dove cade)
  const b=VB.ball;
  if(b){const hgt=FLOOR-b.y,s=Math.max(.25,1-hgt/520);ctx.fillStyle=`rgba(0,0,0,${.45*s})`;ctx.beginPath();ctx.ellipse(b.x,FLOOR+5,VB_BR*1.6*s,VB_BR*.5*s,0,0,7);ctx.fill()}
  for(const p of VB.P){const L=vbLook(p);drawFighterImage(p,L,1,p.x+G.cam.x,p.y,p.face)}
  // palla con scia
  if(b){
    ctx.save();for(let i=0;i<VB.trail.length;i++){const t=VB.trail[i],k=i/VB.trail.length;ctx.globalAlpha=k*.6;ctx.fillStyle=VB.superBall?(i%2?'#ffd23a':'#ff3a0a'):'#ffffff';ctx.beginPath();ctx.arc(t.x,t.y,VB_BR*(.4+.6*k),0,7);ctx.fill()}ctx.restore();
    ctx.save();ctx.translate(b.x,b.y);ctx.rotate(b.spin);
    if(VB.superBall){const g=ctx.createRadialGradient(0,0,4,0,0,VB_BR*2.4);g.addColorStop(0,'rgba(255,240,150,.9)');g.addColorStop(1,'rgba(255,60,0,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,VB_BR*2.4,0,7);ctx.fill()}
    ctx.fillStyle='#fdfbf3';ctx.beginPath();ctx.arc(0,0,VB_BR,0,7);ctx.fill();
    ctx.strokeStyle='#ffd23a';ctx.lineWidth=4;ctx.beginPath();ctx.arc(-VB_BR*.9,0,VB_BR*1.1,-.9,.9);ctx.stroke();
    ctx.strokeStyle='#1f5fd6';ctx.beginPath();ctx.arc(VB_BR*.9,0,VB_BR*1.1,Math.PI-.9,Math.PI+.9);ctx.stroke();
    ctx.strokeStyle='#222';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,VB_BR,0,7);ctx.stroke();ctx.restore();
  }
  for(const s of VBFX){ctx.globalAlpha=1-s.t/s.life;ctx.fillStyle=s.col;ctx.fillRect(s.x,s.y,4,4)}ctx.globalAlpha=1;
  if(typeof drawSummonFront==='function')drawSummonFront();
  ctx.restore();
  if(G.flash>0){ctx.fillStyle=`rgba(255,255,255,${G.flash/14})`;ctx.fillRect(0,0,W,H)}
  drawVolleyHud();if(typeof drawBanner==='function')drawBanner();
}
function drawVolleyHud(){
  const sc=VB.score,P=VB.P;
  ctx.save();ctx.translate(W/2,52);
  const rt=(x,w)=>{ctx.fillStyle='#0a0a0c';roughPath(x,-34,w,68,0,x+7,5);ctx.fill()};
  rt(-190,380);
  txt(String(sc[0]),-80,2,64,'#7dff9b','center',7,'#000',FDIRT);txt(String(sc[1]),80,2,64,'#ff4d5e','center',7,'#000',FDIRT);
  txt('-',0,0,50,'#fff','center',6,'#000',FDRIP);ctx.restore();
  // ritratti e barre super delle due squadre
  for(const p of P){
    const left=p.team===0,i=p.slot,x=left?30+i*92:W-30-82-i*92,y=14,pi=IMG.portrait[p.c.id];
    ctx.save();ctx.translate(x+41,y+41);ctx.rotate(left?-.06:.06);ctx.fillStyle='#f3efe2';ctx.fillRect(-41,-41,82,82);ctx.fillStyle=p.c.color;ctx.fillRect(-37,-37,74,74);
    if(pi){if(!left)ctx.scale(-1,1);ctx.drawImage(pi,-36,-36,72,72)}ctx.restore();
    const bw=82,full=p.meter>=100;ctx.fillStyle='#0a0a0c';ctx.fillRect(x,y+92,bw,10);ctx.fillStyle=full?(G.frame%16<8?'#fff':p.c.color):p.c.color;ctx.fillRect(x+1,y+93,(bw-2)*p.meter/100,8);
    if(p.control==='human')txt(full?'SUPER!':'TU',x+41,y+118,18,full?'#ffd23a':'#fff','center',4,'#000',FTAG);
  }
  if(VB.phase==='serve'&&VB.server&&VB.server.control==='human'&&VB.pt>20)
    txt(document.body.classList.contains('touch')?'TOCCA COLPISCI PER BATTERE · TIENI SALTO = BATTUTA IN SALTO':'PREMI UN PUGNO/CALCIO PER BATTERE (SALTO + COLPO = IN SALTO)',W/2,H-30,20,'#fff','center',4,'#000',FTAG);
  if(VB.phase==='play'&&VB.lastTeam>=0)txt('TOCCHI '+(VB.touches||0)+'/3',VB.lastTeam===0?160:W-160,170,22,'#fff','center',4,'#000',FTAG);
}
// ---- selezione: tu scegli te e il compagno, la CPU sceglie gli avversari ----
function vbPick(){
  APP.vbPicks=APP.vbPicks||[];APP.vbPicks.push(APP.cursor);
  if(APP.vbPicks.length===1){APP.selecting=1;APP.cursor=(APP.cursor+1)%CHARS.length;highlight();
    $('#select-title').textContent='SCEGLI IL COMPAGNO';return}
  const mine=APP.vbPicks.slice(0,2),pool=[...CHARS.keys()].filter(i=>!mine.includes(i)),opp=[];
  for(let k=0;k<2;k++)opp.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
  APP.vbPicks=[];APP.selecting=0;APP.vbLast=[mine,opp];startVolley(mine,opp);
}
