// ============================================================
//  KING OF THE COURT — BEACH VOLLEY 2 vs 2 (stile Power Spikes)
//  Vista laterale, rete al centro. Un tasto per colpire: il gioco
//  sceglie da solo bagher, palleggio o schiacciata.
//  Pose vere di pallavolo (tavola 10), palla con effetto e rimbalzo,
//  muro a rete, effetti del picchiaduro, presentazione 2 vs 2.
// ============================================================
const VB={on:false};
const VB_NET=640,VB_L=56,VB_R=1224,VB_G=.3,VB_BR=18,VB_WIN=15;
function vbNetTop(){return FLOOR-262}
const vbW=x=>x+G.cam.x; // da coordinate dello schermo al mondo (effetti del picchiaduro)
// ---- creazione ------------------------------------------------
function vbPlayer(ci,team,slot,control){
  const base=CHARS[ci],c={...base,h:base.h*.82};
  return {ci,c,team,slot,control,sz:c.h/330,pal:null,vis:{squash:0,hit:0,hitK:0},jitter:0,
    face:team===0?1:-1,x:0,y:FLOOR,vx:0,tvx:0,vy:0,state:'ready',t:0,hitBuf:0,anim:0,step:0,
    speed:3.4+(base.walkF||5)*.44,jump:-(13.4+(base.jumpX||4.4)*.35),power:base.dmg||1,meter:0,cool:0,glow:0};
}
function startVolley(teamA,teamB){
  APP.mode='volley';G.rumble=null;G.ring=null;G.tag=null;G.training=false;G.fighters=[];G.proj=[];G.sparks=[];G.texts=[];
  G.arena=APP.arena||'beach';G.cam.x=(STAGE_W-W)/2;G.shake=0;G.flash=0;G.hitstop=0;G.freeze=0;G.slowmo=0;G.bannerT=0;
  if(typeof fatalReset==='function')fatalReset();if(typeof vfxReset==='function')vfxReset();
  const P=[vbPlayer(teamA[0],0,0,'team'),vbPlayer(teamA[1],0,1,'team'),vbPlayer(teamB[0],1,0,'cpu'),vbPlayer(teamB[1],1,1,'cpu')];
  Object.assign(VB,{on:true,P,ball:null,score:[0,0],serveTeam:0,serveSlot:[0,0],touches:0,lastTeam:-1,lastHit:null,phase:'intro',pt:0,
    trail:[],superBall:false,winner:null,rally:0,hs:0,tm:[0,0],armed:[false,false],hitT:0,active:null,actKey:'',freeze:0,slow:0,cut:null,pcut:null,marks:[],pops:[],summon:null,blocked:0,endFx:0});
  for(const p of P){const side=p.team===0?-1:1;p.x=VB_NET+side*(p.slot===0?400:170)}VB.active=P[0];
  document.body.classList.add('volley');const lp=document.querySelector('#t-btns [data-btn=LP]');if(lp)lp.textContent='COLPISCI';
  show(null);G.phase='fight';G.paused=false;
  playMusic(typeof ARENA_MUSIC!=='undefined'?(ARENA_MUSIC[G.arena]||'sabbia-rovente'):'sabbia-rovente');
  sfx('gong',1,.55);setTimeout(()=>sfx('whoosh',.8,.7),250);setTimeout(()=>{sfx('explode',.6,.5);sfx('crowd',1,.6)},700);
}
function vbStop(){VB.on=false;document.body.classList.remove('volley');const lp=document.querySelector('#t-btns [data-btn=LP]');if(lp)lp.textContent='PL'}
function vbBanner(t,sub,n,col){G.banner=t;G.sub=sub||'';G.bannerT=n||80;G.bannerAge=0;G.bannerColor=col||'#ffd23a'}
function vbPop(x,y,t,col,size){VB.pops.push({x,y,t:0,txt:t,col:col||'#fff',size:size||30})}
function vbSetupServe(){
  const tm=VB.serveTeam,P=VB.P;VB.rid=(VB.rid||0)+1;VB.phase='serve';VB.pt=0;VB.touches=0;VB.lastTeam=-1;VB.superBall=false;VB.trail=[];VB.rally=0;VB.spiked=0;VB.lastHit=null;
  for(const p of P){p.state='ready';p.vx=p.tvx=0;p.vy=0;p.y=FLOOR;p.t=0;p.face=p.team===0?1:-1;p.wait=0;p.blockRoll=-1;
    const side=p.team===0?-1:1;p.x=VB_NET+side*(p.slot===0?400:170)}
  const srv=P.find(p=>p.team===tm&&p.slot===VB.serveSlot[tm]);
  srv.x=tm===0?VB_L+40:VB_R-40;srv.state='serve';VB.server=srv;
  const hh=vbHand(srv);VB.ball={x:hh.x,y:hh.y,vx:0,vy:0,g:VB_G,held:true,spin:0,rot:0,sq:0,sqA:0,float:0,bounces:0};
  const s=VB.score;if((s[0]>=VB_WIN-1||s[1]>=VB_WIN-1)&&s[0]!==s[1])vbBanner('MATCH POINT',(s[0]>s[1]?'NOI':'LORO')+' A UN PUNTO DALLA VITTORIA',90,'#ff4d5e');
}
// ---- traiettorie ---------------------------------------------
// lancia la palla da (x,y) verso (tx,ty) con un'altezza di picco 'peak' sopra il punto più alto dei due
function vbLob(b,tx,ty,peak){
  b.g=VB_G;b.float=0;
  let top=Math.min(b.y,ty)-peak;if((tx<VB_NET)!==(b.x<VB_NET))top=Math.min(top,vbNetTop()-110); // oltre la rete: passa sempre sopra
  const up=b.y-top,down=ty-top;
  const vy=-Math.sqrt(2*b.g*Math.max(4,up)),T=(-vy/b.g)+Math.sqrt(2*Math.max(4,down)/b.g);
  b.vy=vy;b.vx=(tx-b.x)/T;b.spin=-b.vx*.012;
}
// schiacciata: con effetto in avanti la palla "cade" più in fretta (gravità maggiore)
function vbSpikeTo(b,tx,speed){
  b.g=VB_G*1.9;b.float=0;
  const ty=FLOOR-VB_BR,dx=tx-b.x,dy=ty-b.y,T=Math.max(14,Math.hypot(dx,dy)/speed);
  b.vx=dx/T;b.vy=(dy-.5*b.g*T*T)/T;b.spin=Math.sign(dx)*.45;
}
// dove cadrà la palla (simulazione veloce)
function vbPredict(){
  const b=VB.ball;if(!b||b.held)return null;let x=b.x,y=b.y,vx=b.vx,vy=b.vy,n=0;const g=b.g||VB_G;
  while(y<FLOOR-VB_BR&&n<400){x+=vx;y+=vy;vy+=g;n++;
    if(Math.abs(x-VB_NET)<VB_BR+4&&y>vbNetTop()&&Math.sign(vx)!==0){vx*=-.45}}
  return {x,t:n};
}
function vbBallAt(frames){const b=VB.ball;return {x:b.x+b.vx*frames,y:b.y+b.vy*frames+.5*(b.g||VB_G)*frames*frames}}
// ---- colpi ---------------------------------------------------
function vbReach(p){
  const h=p.c.h,air=p.y<FLOOR-6;
  return air?{x:p.x+p.face*h*.12,y:p.y-h*1.05,r:h*(p.spikeQ?.58:.42)}:{x:p.x+p.face*h*.1,y:p.y-h*.62,r:h*.48};
}
function vbCanHit(p){
  const b=VB.ball;if(!b||b.held||VB.phase!=='play'||p.cool>0)return false;
  if(VB.lastHit===p&&VB.touches>0)return false;           // niente doppio tocco
  if(VB.lastTeam===p.team&&VB.touches>=3)return false;     // al massimo tre tocchi
  if((b.x<VB_NET)!==(p.team===0))return false;            // solo nel proprio campo
  // se la palla sta già andando nel campo avversario, non toccarla di nuovo
  if(VB.lastTeam===p.team&&VB.touches>0){const f=vbPredict();if(f&&(f.x<VB_NET)!==(p.team===0)&&Math.sign(b.vx)===(p.team===0?1:-1))return false}
  const R=vbReach(p);if(p.state==='dive')return Math.abs(b.x-(p.x+p.face*p.c.h*.5))<p.c.h*.6&&b.y>FLOOR-p.c.h*.5;
  return Math.hypot(b.x-R.x,b.y-R.y)<R.r+VB_BR;
}
// effetti del picchiaduro sul contatto
function vbImpact(kind,b,p){
  const x=vbW(b.x),y=b.y;
  if(kind==='super'){addSpark(x,y,'super');vfxImpact(x,y,p.c.color,0,8);vfxBoom(x,y,'fire',260,0);vfxKick(x,y,10,0);VB.hs=10;G.flash=8}
  else if(kind==='spike'){addSpark(x,y,'heavy');vfxKick(x,y,7,0);vfxDrops(x,y,p.face,6,0);VB.hs=6}
  else if(kind==='block'){addSpark(x,y,'block');addSpark(x,y,'heavy');vfxImpact(x,y,'#7fd8ff',0,6);vfxKick(x,y,8,0);VB.hs=9}
  else if(kind==='dig'){addSpark(x,y,'heavy');vfxDrops(x,y,-p.face,5,0);VB.hs=4}
  else {addSpark(x,y,'light');VB.hs=Math.max(VB.hs,1)}
  b.sq=7;b.sqA=Math.atan2(b.vy,b.vx);
}
function vbHit(p,kind,sup,auto){
  const b=VB.ball,P=VB.P,mate=P.find(q=>q.team===p.team&&q!==p),dir=p.team===0?1:-1;
  const wasSpiked=VB.spiked,wasSuper=VB.superBall;
  // precisione: palla presa in pieno = tocco pulito, palla presa di striscio = tocco sporco
  const R=vbReach(p),q=Math.min(1,Math.hypot(b.x-R.x,b.y-R.y)/(R.r+VB_BR)),err=()=>(Math.random()-.5)*2*q*q*(auto?1.5:1);
  if(kind==='spike'&&VB.armed[p.team])sup=true;
  const superServe=kind==='serve'&&VB.armed[p.team];
  if(sup&&kind==='spike'||superServe){VB.armed[p.team]=false;VB.tm[p.team]=0}
  VB.touches=VB.lastTeam===p.team?VB.touches+1:1;VB.lastTeam=p.team;VB.lastHit=p;p.cool=10;VB.rally++;VB.rid=(VB.rid||0)+1;VB.hitT=0;VB.spiked=kind==='spike'?(sup?2:1):0;VB.blocked=0;
  if(!(sup||superServe))VB.tm[p.team]=Math.min(100,VB.tm[p.team]+.7);p.glow=30;
  const shank=(p.team===0&&!window.DIAG&&q>.86||p.cpuShank&&p.team===1)&&kind!=='serve'&&kind!=='spike'&&!wasSuper;if(p.cpuShank)p.cpuShank=false;
  const opp=x=>VB_NET+dir*x; // punto nel campo avversario
  if(kind==='spike'){
    let tx;const r=p===VB.active?rawFor(0):null,aim=r?((r.r?1:0)-(r.l?1:0))*dir:0;
    if(aim>0)tx=opp(400+Math.random()*130);            // avanti: lungolinea profondo
    else if(aim<0)tx=opp(70+Math.random()*90);          // indietro: palla corta vicino a rete
    else{tx=opp(250);let best=-1;for(let k=0;k<8;k++){const c=opp(70+Math.random()*470),d=Math.min(...P.filter(o=>o.team!==p.team).map(o=>Math.abs(o.x-c)));if(d>best){best=d;tx=c}}}
    const sp=(17+p.power*4)*(sup?1.45:1);vbSpikeTo(b,tx,sp);
    const blocker=P.find(o=>o.team!==p.team&&o.y<FLOOR-30&&Math.abs(o.x-VB_NET)<110);
    if(!sup&&p.team===1&&blocker&&Math.random()<.5){vbLob(b,opp(330+Math.random()*180),FLOOR-VB_BR,55);b.vx*=1.1;VB.spiked=0;vbPop(b.x,b.y-40,'PALLONETTO','#fff',26)}
    // se la traiettoria finirebbe in rete, diventa un pallonetto d'attacco sopra la rete
    {const tn=(VB_NET-b.x)/(b.vx||1e-3);const yn=b.y+b.vy*tn+.5*b.g*tn*tn;if(tn<0||yn>vbNetTop()-14){vbLob(b,tx,FLOOR-VB_BR,60);b.vx*=1.15;VB.spiked=0;vbPop(b.x,b.y-40,'PALLONETTO','#fff',26)}}
    p.state='spike';p.t=0;G.shake=Math.max(G.shake,sup?22:10);sfx('heavy',.8,1);sfx('punch_h2',1,.8);
    if(sup){VB.superBall=true;sfx('explode',.5,1);sfx('super',.7,.9);sfx('crowd',1,.6);
      vbSuperFx(p,'SUPER SCHIACCIATA');vbImpact('super',b,p)}
    else{VB.superBall=false;vbImpact('spike',b,p);if(typeof crowdHype==='function')crowdHype(30)}
  } else if(kind==='set'){
    // alzata: palla alta vicino alla rete per il compagno (o oltre la rete al terzo tocco)
    if(VB.touches>=3||!mate){vbLob(b,opp(250+Math.random()*250),FLOOR-VB_BR,170)}
    else vbLob(b,VB_NET-dir*(95+Math.random()*40+err()*60),FLOOR-mate.c.h*1.3,230+err()*40);
    p.state='set';p.t=0;sfx('glove',1.2,.7);vbImpact('light',b,p);
    if(shank){vbLob(b,VB_NET-dir*(Math.random()<.6?150+Math.random()*350:600+Math.random()*120),FLOOR-VB_BR,120);vbPop(p.x,p.y-p.c.h*1.2,'ALZATA SBAGLIATA','#ff4d5e',26)}
  } else if(kind==='serve'){
    const tx=opp(200+Math.random()*330);vbLob(b,tx,FLOOR-VB_BR,superServe?45:sup?120:200);
    if(superServe){VB.superBall=true;VB.spiked=2;b.spin=.6*dir;vbSuperFx(p,'SUPER BATTUTA');vbImpact('super',b,p)}
    else if(sup){b.vx*=1.2;b.vy*=1.05;b.spin=.4*dir;vbImpact('spike',b,p);vbPop(b.x,b.y-50,'BATTUTA IN SALTO','#ffd23a',26)}
    else{b.float=1;b.spin=0;vbImpact('light',b,p)}   // battuta "float": la palla balla senza girare
    p.state='serveHit';p.t=0;sfx('glove',.8,1);sfx('whoosh',1,.6);VB.touches=0;VB.lastTeam=p.team;
  } else { // bagher
    if(VB.touches>=3)vbLob(b,opp(200+Math.random()*300),FLOOR-VB_BR,150);
    else{const tx=mate?Math.max(VB_L+60,Math.min(VB_R-60,VB_NET-dir*(180+Math.random()*60)+err()*150)):opp(300);vbLob(b,tx,FLOOR-(mate?mate.c.h*.75:VB_BR),(wasSuper?60:140)+err()*50)}
    if(wasSuper){b.vx*=.6;p.state='dive';p.t=0;p.vx=-p.face*4;G.shake=Math.max(G.shake,12);vbPop(p.x,p.y-p.c.h*1.2,'CHE BOTTA!','#ff4d5e',30)} // ricevere una super ti butta giù
    else{p.state=p.state==='dive'?'dive':'bump';p.t=0}
    VB.superBall=false;
    if(wasSpiked&&!shank){vbImpact('dig',b,p);vbPop(p.x,p.y-p.c.h*1.25,p.state==='dive'?'SALVATAGGIO!':'DIFESA!','#7dff9b',30);sfx('crowd',1.1,.45)}
    else vbImpact('light',b,p);
    if(shank){vbLob(b,VB_NET-dir*(Math.random()<.6?150+Math.random()*350:600+Math.random()*120),FLOOR-VB_BR,150);vbPop(p.x,p.y-p.c.h*1.2,'RICEZIONE SBAGLIATA','#ff4d5e',26)}
    if(p.team===0&&q<.3&&!wasSpiked&&!shank)vbPop(p.x,p.y-p.c.h*1.2,'PERFETTO!','#ffd23a',26);
    sfx('body',1.2,.7);
  }
  b.held=false;
}
function vbSuperFx(p,title){
  VB.freeze=46;VB.cut={p,t:0,title};VB.summon={p,t:0};if(typeof crowdHype==='function')crowdHype(140);
  sfx('super',.8,1);sfx('explode',.5,.9);
  if(typeof summonFx==='function'){try{summonFx({c:p.c,x:vbW(p.x),y:p.y,sz:p.sz,face:p.face,side:p.team,z:0},3)}catch(e){}}
}
function vbArm(team){
  VB.armed[team]=true;sfx('super',1,.8);sfx('crowd',1,.5);G.flash=6;
  for(const p of VB.P)if(p.team===team){p.glow=60;addSpark(vbW(p.x),p.y-p.c.h*.6,'super')}
  vbPop(team===0?320:W-320,H*.36,team===0?'SUPER PRONTA!':'ATTENTO: SUPER!',team===0?'#ffd23a':'#ff4d5e',40);
}
// ---- muro a rete ---------------------------------------------
function vbBlockCheck(){
  const b=VB.ball;if(!b||b.held||VB.phase!=='play'||VB.blocked>0||Math.abs(b.x-VB_NET)>70)return;
  for(const p of VB.P){
    if(p.y>FLOOR-14||Math.abs(p.x-VB_NET)>105||VB.lastTeam===p.team)continue;
    const dir=p.team===0?1:-1;if(Math.sign(b.vx)!==-dir&&Math.abs(b.vx)>.5)continue; // la palla deve venire verso di lui
    const hx=p.x+dir*p.c.h*.1,top=p.y-p.c.h*1.3,bot=p.y-p.c.h*.82;
    if(Math.abs(b.x-hx)<p.c.h*.28+VB_BR&&b.y>top-VB_BR&&b.y<bot){
      if(VB.superBall){ // la super sfonda il muro
        VB.blocked=1;p.state='dive';p.t=0;p.vx=-dir*5;p.vy=-4;G.shake=Math.max(G.shake,16);vbPop(p.x,p.y-p.c.h*1.4,'MURO SFONDATO!','#ff3a0a',32);sfx('heavy',.7,1);continue}
      VB.blocked=1;VB.lastTeam=p.team;VB.lastHit=p;VB.touches=1;VB.rally++;VB.rid=(VB.rid||0)+1;VB.hitT=0;VB.spiked=0;VB.tm[p.team]=Math.min(100,VB.tm[p.team]+10);p.glow=40;
      if(VB.armed[p.team]){VB.armed[p.team]=false;VB.tm[p.team]=0;VB.superBall=true;vbSuperFx(p,'MURO DEL MOSTRO')}
      b.g=VB_G*1.2;b.vx=dir*(2.5+Math.abs(b.vx)*.25);b.vy=Math.abs(b.vy)*.25+3.5;b.spin=dir*.3;
      b.x=VB_NET+dir*(VB_BR+8);
      vbImpact('block',b,p);sfx('block',1,1);sfx('heavy',.9,.8);sfx('crowd',1.15,.7);if(typeof crowdHype==='function')crowdHype(60);
      if(VB.superBall){b.vy+=4;b.vx*=1.4}
      vbPop(p.x,p.y-p.c.h*1.45,'MURO!','#7fd8ff',44);p.state='block';
      return;
    }
  }
}
const VBFX=[];
function addVbFx(x,y,col,n){for(let i=0;i<n;i++)VBFX.push({x,y,vx:(Math.random()-.5)*12,vy:(Math.random()-.8)*10,t:0,life:20+Math.random()*14,col})}
function vbMark(x,kind,w){VB.marks.push({x,kind,w:w||1,t:0,seed:Math.random()});if(VB.marks.length>90)VB.marks.shift()}
// ---- controlli -----------------------------------------------
// chi controlli: il gioco passa da solo al giocatore della tua squadra che deve toccare la palla
function vbPickActive(){
  const T=VB.P.filter(p=>p.team===0),b=VB.ball;
  if(VB.phase==='serve'&&VB.server&&VB.server.team===0){VB.active=VB.server;VB.actKey='srv';return}
  if(!b||b.held||VB.phase!=='play')return;
  const key=VB.rid+'_'+VB.lastTeam+'_'+VB.phase;if(VB.actKey===key)return;VB.actKey=key;
  if(VB.lastTeam===0&&VB.lastHit&&VB.lastHit.team===0&&VB.touches<3){VB.active=T.find(p=>p!==VB.lastHit)||VB.active;return}
  const pr=vbPredict();
  if(pr&&pr.x<VB_NET&&!(VB.lastTeam===0&&VB.touches>=1))VB.active=T.reduce((a,c)=>Math.abs(c.x-pr.x)<Math.abs(a.x-pr.x)?c:a);
  else if(VB.lastTeam===1)VB.active=T.reduce((a,c)=>Math.abs(c.x-VB_NET)<Math.abs(a.x-VB_NET)?c:a); // muro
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
function vbHuman(p){
  const r=rawFor(0),hitPress=r.LP||r.HP||r.LK||r.HK||r.SP,sup=r.SU,jump=r.u||r.JU;
  const prev=VB.prevIn||{};VB.prevIn={hit:hitPress,sup,jump};
  if(sup&&!prev.sup){if(VB.tm[0]>=100&&!VB.armed[0])vbArm(0);else if(!VB.armed[0])vbPop(p.x,p.y-p.c.h*1.3,'SUPER NON CARICA','#fff',22)}
  if(hitPress&&!prev.hit)p.hitBuf=10;
  if(p.hitBuf>0)p.hitBuf--;
  if(p.state==='serve'){if(p.hitBuf>0){p.hitBuf=0;vbServe(p,jump||VB.armed[0])}return}
  if(p.state==='serveToss'||p.state==='dive')return;
  if(['spike','set','serveHit'].includes(p.state)&&p.t<10)return;
  const ground=p.y>=FLOOR,b=VB.ball;
  let mv=(r.r?1:0)-(r.l?1:0);
  p.tvx=mv*p.speed;
  const attacker=VB.phase==='play'&&VB.lastTeam===0&&VB.touches===2&&b&&!b.held&&b.x<VB_NET;
  const doJump=()=>{p.vy=p.jump;p.y=FLOOR-1;p.state='air';p.t=0;sfx('jump',1,.4);vbMark(p.x,'jump')};
  if(jump&&!prev.jump&&ground&&!['bump','set'].includes(p.state))doJump();
  // attaccante: COLPISCI da terra = rincorsa e salto (il tempo lo decidi tu)
  if(attacker&&ground&&p.hitBuf>0&&b.y<p.y-p.c.h*.95&&Math.abs(p.x-VB_NET)<330){doJump();p.spikeQ=true;p.hitBuf=0}
  if(ground&&!['bump','set','land'].includes(p.state))p.state=Math.abs(p.tvx)>.3?'walk':'ready';
  if(ground)p.spikeQ=false;
  if(vbCanHit(p)&&(p.hitBuf>0||p.spikeQ)){
    const air=!ground,nearNet=Math.abs(p.x-VB_NET)<330;
    if(air&&nearNet&&b.y<vbNetTop()+40)vbHit(p,'spike',false);
    else if(p.spikeQ&&air)vbHit(p,'set');             // troppo lontano da rete: palla piazzata di là
    else if(p.hitBuf>0&&b.y<p.y-p.c.h*.85)vbHit(p,'set');
    else if(p.hitBuf>0)vbHit(p,'bump');
    p.hitBuf=0;p.spikeQ=false;
  } else if(p.hitBuf>0&&ground&&b&&!b.held&&VB.phase==='play'){
    // tuffo verso la palla bassa fuori portata
    const dx=b.x-p.x;if(b.y>FLOOR-p.c.h*.9&&Math.abs(dx)<p.c.h*1.5&&Math.abs(dx)>p.c.h*.35&&b.vy>0&&(b.x<VB_NET)===(p.team===0)){vbDive(p,Math.sign(dx));p.hitBuf=0}
  }
}
// il compagno che non controlli: si piazza bene ma non tocca mai la palla
function vbMate(p){
  const b=VB.ball,dir=p.team===0?1:-1,A=VB.active;
  if(p.state==='serveToss'||p.state==='dive'||p.state==='serve')return;
  let tx;
  if(!b||b.held)tx=VB_NET-dir*(p.slot===0?440:250);
  else{const pr=vbPredict(),mine=pr&&(pr.x<VB_NET)===(p.team===0);
    if(mine&&VB.lastTeam!==p.team)tx=Math.abs(A.x-VB_NET)>200?VB_NET-dir*p.c.h*.55:VB_NET-dir*330; // l'altro riceve: io vado ad alzare
    else if(VB.lastTeam===p.team)tx=VB_NET-dir*320;                                               // dopo il mio tocco mi preparo
    else tx=Math.abs(A.x-VB_NET)<200?VB_NET-dir*380:VB_NET-dir*150}
  tx=Math.max(VB_L+20,Math.min(VB_NET-34,tx));
  const dx=tx-p.x;p.tvx=Math.abs(dx)<6?0:Math.sign(dx)*p.speed*Math.min(1,Math.abs(dx)/30+.25);
  if(p.y>=FLOOR&&!['bump','set','land'].includes(p.state))p.state=Math.abs(p.tvx)>.3?'walk':'ready';
}
function vbDive(p,d){p.face=d;p.state='dive';p.t=0;p.vx=d*p.speed*2.5;p.vy=-4.5;p.y=FLOOR-1;sfx('dash',1,.7);addDust(vbW(p.x),FLOOR,.8)}
// punto delle mani nella posa "pronto": la palla appoggiata sui palmi
function vbHand(p){
  const d=ANIM[p.c.id]&&ANIM[p.c.id].vbA&&ANIM[p.c.id].vbA[0],im=IMG.anim[p.c.id]&&IMG.anim[p.c.id].vbA&&IMG.anim[p.c.id].vbA[0];
  if(!d||!im||d.hx===undefined)return {x:p.x+p.face*p.c.h*.18,y:p.y-p.c.h*.6};
  const k=charScale(p)*d.k,w=im.width*k,h=im.height*k,bob=p.state==='serve'?Math.sin(VB.pt*.12)*2:0;
  return {x:p.x+p.face*(d.hx*w-VB_BR*.55),y:p.y-d.hy*h-VB_BR*.75+bob};
}
function vbServe(p,jumpServe){
  p.state='serveToss';p.t=0;VB.ball.held=false;VB.ball.g=VB_G;VB.ball.vy=-9.5;VB.ball.vx=p.face*.6;VB.ball.spin=.1;p.jumpServe=!!jumpServe;
}
function vbCpu(p){
  const b=VB.ball,P=VB.P,dir=p.team===0?1:-1,mine=x=>(x<VB_NET)===(p.team===0),mate=P.find(q=>q.team===p.team&&q!==p);
  const lv=APP.diff==='easy'?0:APP.diff==='hard'?2:1,skill=[.8,.9,.97][lv],react=[16,9,4][lv],errP=[.12,.05,.02][lv];
  if(VB.tm[p.team]>=100&&!VB.armed[p.team]&&VB.phase==='play'&&Math.random()<.02)vbArm(p.team);
  if(p.state==='serve'){p.wait=(p.wait||0)+1;if(p.wait>70){p.wait=0;vbServe(p,VB.armed[p.team]||Math.random()<.5)}return}
  if(p.state==='serveToss')return;
  if(['spike','set','serveHit','dive'].includes(p.state)&&p.t<12)return;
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
  if(oppAttack){const meN=Math.abs(p.x-VB_NET),hisN=mate?Math.abs(mate.x-VB_NET):999;role=meN<=hisN?'block':'deep'}
  if(role==='recv')tx=pred.x-dir*p.c.h*.12;
  else if(role==='spiker'||role==='net')tx=VB_NET-dir*(p.c.h*.55);
  else if(role==='block')tx=VB_NET-dir*58;
  else if(role==='deep')tx=VB_NET-dir*360;
  else tx=VB_NET-dir*(p.slot===0?440:250);
  // il ricevitore insegue la palla anche se ha già toccato il compagno
  if(role==='spiker'&&b&&!b.held&&mine(b.x)){const f=vbPredict();if(f)tx=f.x-dir*p.c.h*(Math.abs(f.x-VB_NET)<p.c.h*1.3?.28:.1)}
  tx=Math.max(VB_L+20,Math.min(VB_R-20,tx));if(p.team===0)tx=Math.min(tx,VB_NET-34);else tx=Math.max(tx,VB_NET+34);
  // riflessi: appena la palla cambia direzione ci mette un attimo a reagire
  if(VB.hitT<react&&VB.lastTeam!==p.team&&p.tx!==undefined)tx=p.tx;p.tx=tx;
  const dx=tx-p.x;p.tvx=Math.abs(dx)<6?0:Math.sign(dx)*p.speed*1.12*Math.min(1,Math.abs(dx)/30+.25);
  if(ground&&!['bump','set','land'].includes(p.state))p.state=Math.abs(p.tvx)>.1?'walk':'ready';
  // muro: salta quando l'attaccante avversario salta
  if(role==='block'&&ground&&Math.abs(p.x-VB_NET)<110){
    if(p.blockRoll!==VB.rid){p.blockRoll=VB.rid;p.willBlock=Math.random()<skill*.6}
    const att=P.find(q=>q.team!==p.team&&q.y<FLOOR-30&&Math.abs(q.x-VB_NET)<300&&q.vy>-4);
    if(att&&p.willBlock&&Math.abs(b.x-VB_NET)<260&&b.y<vbNetTop()){p.vy=p.jump*.92;p.y=FLOOR-1;p.state='air';p.t=0;p.willBlock=false}
  }
  // salto per schiacciare
  if(ground&&role==='spiker'&&b&&!b.held&&b.vy>-2&&mine(b.x)){
    const fr=16,f=vbBallAt(fr);if(Math.abs(f.x-p.x)<p.c.h*.5&&f.y<FLOOR-p.c.h*1.2&&f.y>FLOOR-p.c.h*2.2){p.vy=p.jump;p.y=FLOOR-1;p.state='air';p.t=0;vbMark(p.x,'jump')}}
  // una sola "decisione" per ogni palla in arrivo: le schiacciate sono difficili da prendere
  if(p.rollId!==VB.rid){p.rollId=VB.rid;p.willHit=VB.spiked===2?Math.random()>.7:true;p.cpuShank=Math.random()<(VB.spiked===1?[.6,.42,.3][lv]:errP)}
  const incoming=VB.lastTeam!==p.team;
  if(vbCanHit(p)&&p.willHit&&!(incoming&&role==='net'&&Math.abs(b.x-p.x)>p.c.h*.25)){
    const air=!ground,nearNet=Math.abs(p.x-VB_NET)<330;
    if(air&&nearNet&&b.y<vbNetTop()+30)vbHit(p,'spike',false);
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
  for(const m of VB.marks)m.t++;VB.marks=VB.marks.filter(m=>m.t<900);
  for(const o of VB.pops)o.t++;VB.pops=VB.pops.filter(o=>o.t<60);
  if(VB.summon&&++VB.summon.t>150)VB.summon=null;
  if(VB.cut&&++VB.cut.t>50)VB.cut=null;
  if(VB.pcut&&++VB.pcut.t>90)VB.pcut=null;
  for(const p of VB.P)if(p.glow>0)p.glow--;
  try{vfxStep();crowdStep();afxStep();ambientStep();weatherStep()}catch(e){}
}
function vbStep(){
  vbFxStep();
  if(VB.freeze>0){VB.freeze--;return}           // stacco della super
  if(VB.hs>0){VB.hs--;return}                   // hitstop come nel picchiaduro
  if(VB.slow>0){VB.slow--;if(VB.slow%3)return}  // rallentatore sul punto finale
  const P=VB.P,b=VB.ball;VB.pt++;VB.hitT++;vbPickActive();
  if(VB.phase==='intro'){
    for(const p of P){p.t++;p.state='ready'}
    const r=rawFor(0),any=r.LP||r.HP||r.LK||r.HK||r.SP||r.SU;
    if(VB.pt>200||(VB.pt>45&&any&&!VB.introPrev)){VB.introPrev=true;vbBanner('BEACH VOLLEY','PRIMO A '+VB_WIN,100);vbSetupServe()}
    VB.introPrev=any;return;
  }
  if(VB.phase==='point'||VB.phase==='over'){
    for(const p of P){p.t++;p.vx*=.85;p.x+=p.vx;if(p.y<FLOOR||p.vy<0){p.y+=p.vy;p.vy+=.75;if(p.y>=FLOOR){p.y=FLOOR;p.vy=0}}
      if(p.y>=FLOOR&&p.t>14&&p.state!=='dive'||p.state==='dive'&&p.t>40){const win=p.team===(VB.phase==='over'?VB.winner:VB.ptTeam);p.state=win?'cheer':'sad'}}
    if(b)vbBallPhys(b,true);
    if(VB.phase==='point'&&VB.pt>120)vbSetupServe();
    if(VB.phase==='over'){
      if(VB.pt===40){for(const p of P)if(p.team===VB.winner&&typeof summonFx==='function'){try{summonFx({c:p.c,x:vbW(p.x),y:p.y,sz:p.sz,face:p.face,side:p.team,z:0},3)}catch(e){}}}
      const r=rawFor(0),any=r.LP||r.HP||r.LK||r.HK||r.SP;
      if(VB.pt>420||(VB.pt>200&&any)){vbStop();G.phase='menu';stopMusic();show('title')}
    }
    return;
  }
  for(const p of P){
    p.t++;if(p.cool>0)p.cool--;
    if(p.team===0&&!window.DIAG)(p===VB.active?vbHuman(p):vbMate(p));else vbCpu(p);
    // lancio della battuta e colpo
    if(p.state==='serveToss'){p.tvx=p.vx=0;if(p.jumpServe&&p.t===14){p.vy=p.jump*.85;p.y=FLOOR-1}
      if(p.t>=(p.jumpServe?30:26)&&b.held===false&&VB.phase==='serve'){VB.phase='play';b.x=p.x+p.face*20;vbHit(p,'serve',p.jumpServe)}}
    const ground=p.y>=FLOOR;
    if(p.state==='dive'){if(ground){p.vx*=.9;if(p.t%4===0&&Math.abs(p.vx)>1)addDust(vbW(p.x),FLOOR,.4)}if(p.t>36){p.state='ready';p.vx=p.tvx=0}}
    else if(!['serveToss'].includes(p.state)){ // sulla sabbia si accelera e si frena, non si scatta da fermi
      const acc=ground?.32:.06;p.vx+=(p.tvx-p.vx)*acc;
    }
    if(p.state==='land'&&p.t>7)p.state='ready';
    p.x+=p.vx;
    if(ground&&Math.abs(p.vx)>1.2){p.step+=Math.abs(p.vx);if(p.step>46){p.step=0;vbMark(p.x,'foot',p.sz)}}
    if(p.y<FLOOR||p.vy<0){p.y+=p.vy;p.vy+=.75;if(p.y>=FLOOR){p.y=FLOOR;p.vy=0;
      if(p.state==='dive'){addDust(vbW(p.x+p.face*p.c.h*.4),FLOOR,1);vbMark(p.x+p.face*p.c.h*.3,'trench',p.sz);G.shake=Math.max(G.shake,4);sfx('land',1,.5)}
      else{if(['air','spike','serveHit','block'].includes(p.state)){p.state='land';p.t=0}sfx('land',1,.25);addDust(vbW(p.x),FLOOR,.5);vbMark(p.x,'jump',p.sz)}}}
    // ogni squadra resta nel suo campo
    if(p.team===0)p.x=Math.max(VB_L-20,Math.min(VB_NET-30,p.x));else p.x=Math.max(VB_NET+30,Math.min(VB_R+20,p.x));
    if(p.state!=='dive'&&b&&!b.held&&Math.abs(b.x-p.x)>20&&p.state!=='serveToss')p.face=p.team===0?1:-1;
  }
  if(!b)return;
  if(b.held){const h=vbHand(VB.server);b.x=h.x;b.y=h.y;return}
  vbBallPhys(b,false);
  if(VB.phase!=='play'&&VB.phase!=='serve')return;
  vbBlockCheck();
  if(VB.touches>3){vbPoint(VB.lastTeam===0?1:0,'4 TOCCHI!')}
}
function vbBallPhys(b,dead){
  b.x+=b.vx;b.y+=b.vy;b.vy+=b.g||VB_G;b.rot+=b.spin+b.vx*.01;if(b.sq>0)b.sq--;
  if(b.float&&!dead)b.x+=Math.sin(VB.pt*.31)*.55;  // la float "balla" in aria
  const fast=VB.superBall||Math.hypot(b.vx,b.vy)>13;
  if(fast&&!dead){VB.trail.push({x:b.x,y:b.y});if(VB.trail.length>14)VB.trail.shift()}else if(VB.trail.length)VB.trail.shift();
  // rete
  const nt=vbNetTop();
  if(Math.abs(b.x-VB_NET)<VB_BR+5&&b.y>nt-4){
    if(b.y<nt+12){b.vy=-Math.abs(b.vy)*.5;b.vx*=.6;sfx('block',.8,.5);if(!dead)vbPop(VB_NET,nt-40,'NASTRO!','#fff',24)}   // nastro: sobbalza
    else{b.vx=-b.vx*.45;b.x=VB_NET+Math.sign(b.x-VB_NET||1)*(VB_BR+6);sfx('block',.6,.6)}
  }
  if(dead){ // dopo il punto: rimbalza sulla sabbia e si ferma
    if(b.y>=FLOOR-VB_BR){b.y=FLOOR-VB_BR;if(Math.abs(b.vy)>2.5){b.vy=-Math.abs(b.vy)*.28;b.vx*=.55}else{b.vy=0;b.vx*=.85;b.g=0}b.spin*=.8}
    return;
  }
  if(b.x<-40||b.x>W+40){vbPoint(VB.lastTeam===0?1:0,'FUORI!');return}
  if(b.y>=FLOOR-VB_BR){
    b.y=FLOOR-VB_BR;const sup=VB.superBall;b.sq=8;b.sqA=Math.PI/2;
    addDust(vbW(b.x),FLOOR,sup?2:1.1);vfxRing(vbW(b.x),sup?'#ff7a2a':'#e9d6a3',sup,0);if(sup)vfxBoom(vbW(b.x),FLOOR,'dust',300,0);else vfxBoom(vbW(b.x),FLOOR,'dust',150,0);
    vbMark(b.x,'crater',sup?1.8:1);addVbFx(b.x,FLOOR-4,'#e9d6a3',sup?30:14);
    G.shake=Math.max(G.shake,sup?18:6);sfx(sup?'explode':'land',sup?.6:1.2,.8);
    const inL=b.x>=VB_L&&b.x<VB_NET,inR=b.x>VB_NET&&b.x<=VB_R;
    b.vy=-Math.abs(b.vy)*.3;b.vx*=.5;
    if(!inL&&!inR){vbPoint(VB.lastTeam===0?1:0,'FUORI!');return}
    vbPoint(inL?1:0,sup?'SUPER SCHIACCIATA!':VB.spiked?'SCHIACCIATA!':VB.lastHit&&VB.lastHit.state==='block'?'MURO VINCENTE!':'PUNTO!');return;
  }
}
function vbPoint(team,why){
  VB.phase='point';VB.pt=0;VB.ptTeam=team;VB.score[team]++;const sc=VB.score;
  const P=VB.P;VB.tm[team]=Math.min(100,VB.tm[team]+10);VB.tm[1-team]=Math.min(100,VB.tm[1-team]+6);
  if(VB.serveTeam!==team){VB.serveSlot[team]=1-VB.serveSlot[team]}VB.serveTeam=team;
  sfx('crowd',1,.7);if(why!=='PUNTO!')sfx('ooh',1,.6);if(typeof crowdHype==='function')crowdHype(team===0?90:40);
  // chi ha fatto il punto: l'ultimo a toccare se è della squadra che segna, altrimenti chi serve
  const scorer=VB.lastHit&&VB.lastHit.team===team?VB.lastHit:P.find(p=>p.team===team&&p.slot===VB.serveSlot[team]);
  VB.pcut={p:scorer,t:0};
  const win=(sc[team]>=VB_WIN&&sc[team]-sc[1-team]>=2)||sc[team]>=VB_WIN+4;
  if(win){VB.phase='over';VB.winner=team;VB.slow=90;G.flash=12;
    if(VB.ball)vfxImpact(vbW(VB.ball.x),VB.ball.y,scorer.c.color,0,12);
    vbBanner('GAME!',sc[0]+' - '+sc[1],170,team===0?'#ffd23a':'#ff4d5e');
    sfx(team===0?'victory':'ko',1,.8);setTimeout(()=>playMusic(team===0?'vittoria':'sconfitta',true),900);
    try{if(team===0){SAVE.volleyWins=(SAVE.volleyWins||0)+1;saveGame&&saveGame()}}catch(e){}
    return}
  vbBanner(why,(team===0?'NOI ':'LORO ')+sc[0]+' - '+sc[1],80,team===0?'#7dff9b':'#ff4d5e');
  if(sc[0]===VB_WIN-1||sc[1]===VB_WIN-1)setTimeout(()=>sfx('crowd',1.1,.6),400);
}
// ---- disegno -------------------------------------------------
function vbLook(p){
  const L={pose:POSE.idle,dx:0,rot:0,sy:1,sxk:1,lift:0},A=ANIM[p.c.id]&&IMG.anim[p.c.id]?ANIM[p.c.id]:null;
  const use=(s,i)=>{if(A&&A[s]&&IMG.anim[p.c.id][s]){L.anim={set:s,i:Math.max(0,Math.min(A[s].length-1,i))};return true}return false};
  const t=p.t,b=VB.ball,ballOther=b&&!b.held&&(b.x<VB_NET)!==(p.team===0);
  const dir=p.team===0?1:-1,toNet=Math.sign(p.vx)===dir,ours=VB.phase==='play'&&VB.lastTeam===p.team;
  const has=s=>A&&A[s]&&IMG.anim[p.c.id]&&IMG.anim[p.c.id][s];
  switch(p.state){
    case 'ready':{
      // pronto a ricevere: più la palla si avvicina, più si abbassa
      let i=1;if(b&&!b.held&&VB.phase==='play'&&(b.x<VB_NET)===(p.team===0)&&b.vy>0){const d=Math.abs(b.x-p.x);i=d<p.c.h*.9?3:d<p.c.h*1.8?2:1}
      if(VB.phase==='serve'&&VB.serveTeam===p.team&&VB.server!==p)i=0;
      use('vbD',i)||use('vbA',0)||use('idle',0);L.sy=1+Math.sin(G.frame*.12+p.slot*2)*.012;break}
    case 'serve':use('vbA',0)||use('idle',0);L.sy=1+Math.sin(VB.pt*.12)*.01;break;
    case 'walk':{const ph=p.x*.09,st=Math.floor(Math.abs(p.x)/38)%2;
      if(ours&&toNet&&has('vbE'))use('vbE',st);                     // rincorsa verso rete
      else if(Math.abs(p.vx)>p.speed*.7&&has('walk'))use('walk',Math.floor(G.frame/4)%A.walk.length); // corsa: camminata delle vecchie tavole
      else if(has('vbD')){use('vbD',st?1:0);L.lift=Math.abs(Math.sin(ph))*5}   // passetti laterali in posizione
      else if(use('vbA',0))L.lift=Math.abs(Math.sin(ph))*7;
      L.rot=p.vx*p.face*.008;break}
    case 'land':use('vbF',3)||use('vbA',0);break;
    case 'air':case 'block':
      if(p.state==='block'||(ballOther&&Math.abs(p.x-VB_NET)<140))use('vbA',2)||use('jump',2); // muro: mani alte
      else if(has('vbE'))(t<4?use('vbE',2):p.vy<-3?use('vbE',3):use('vbF',0));              // stacco, salita, braccio caricato
      else use('vbB',2)||use('jump',2);break;
    case 'bump':use('vbA',1)||use('crouch',1);L.sy=t<4?.96:1;break;
    case 'set':use('vbA',2)||use('upper',1);L.lift=t<8?t*.8:Math.max(0,6-(t-8)*.6);break;
    case 'spike':(t<7?use('vbF',1):use('vbF',2))||use('vbB',3);break;
    case 'serveToss':if(p.jumpServe&&p.t>=14)use('vbF',0)||use('vbB',2);else use('vbB',0);break;
    case 'serveHit':p.y<FLOOR?(use('vbF',1)||use('vbB',3)):use('vbB',1);break;
    case 'dive':use('vbA',3)||use('fall',1);break;
    case 'cheer':{const ph=(G.frame+p.slot*13)%60;if(has('vbC'))use('vbC',ph<30?2:3);else{use('vbB',1);L.lift=ph<18?Math.sin(ph/18*Math.PI)*28:0}break}
    case 'sad':use('vbC',0)||use('vbA',0);L.sy=.98;break;
  }
  return L;
}
// palla 3D: base sferica, spicchi gialli e blu che ruotano, luce fissa, schiacciamento al contatto
function vbDrawBall(b){
  const r=VB_BR,sp=Math.hypot(b.vx,b.vy),ang=Math.atan2(b.vy,b.vx);
  ctx.save();ctx.translate(b.x,b.y);
  if(b.sq>0){const k=b.sq/8*.28;ctx.rotate(b.sqA);ctx.scale(1-k,1+k*.7);ctx.rotate(-b.sqA)}
  else if(sp>9&&!b.held){const k=Math.min(.32,(sp-9)/40);ctx.rotate(ang);ctx.scale(1+k,1-k*.5);ctx.rotate(-ang)}
  if(VB.superBall){const g=ctx.createRadialGradient(0,0,4,0,0,r*2.6);g.addColorStop(0,'rgba(255,240,150,.95)');g.addColorStop(1,'rgba(255,60,0,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,r*2.6,0,7);ctx.fill()}
  ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.fillStyle='#fbf7ea';ctx.fill();
  ctx.save();ctx.clip();ctx.rotate(b.rot);
  const bands=[['#f6c21a',1.15],['#fbf7ea',1.62],['#1e56c8',2.1]];
  for(const s of [1,-1])for(const [col,rr] of bands){ctx.strokeStyle=col;ctx.lineWidth=r*.5;ctx.beginPath();ctx.arc(s*r*2.05,0,r*rr,0,7);ctx.stroke()}
  ctx.strokeStyle='rgba(60,50,30,.55)';ctx.lineWidth=1.2;for(const s of [1,-1])for(const rr of [.9,1.4,1.86,2.35]){ctx.beginPath();ctx.arc(s*r*2.05,0,r*rr,0,7);ctx.stroke()}
  ctx.restore();
  // luce dall'alto a sinistra e ombra sul lato opposto (non ruotano)
  const sh=ctx.createRadialGradient(-r*.35,-r*.4,r*.1,0,0,r*1.05);sh.addColorStop(0,'rgba(255,255,255,.55)');sh.addColorStop(.45,'rgba(255,255,255,0)');sh.addColorStop(1,'rgba(40,30,10,.5)');
  ctx.fillStyle=sh;ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.85)';ctx.beginPath();ctx.ellipse(-r*.38,-r*.45,r*.22,r*.13,-.6,0,7);ctx.fill();
  ctx.strokeStyle='#2a2118';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.stroke();
  ctx.restore();
}
function vbDrawMarks(){
  ctx.save();
  for(const m of VB.marks){const a=Math.min(1,(900-m.t)/200)*.55;ctx.globalAlpha=a;
    if(m.kind==='foot'){ctx.fillStyle='#9c7d4c';ctx.beginPath();ctx.ellipse(m.x-6,FLOOR+10+m.seed*6,7*m.w,2.6,0,0,7);ctx.ellipse(m.x+7,FLOOR+14-m.seed*4,7*m.w,2.6,0,0,7);ctx.fill()}
    else if(m.kind==='jump'){ctx.fillStyle='#977745';ctx.beginPath();ctx.ellipse(m.x,FLOOR+11,26*m.w,5,0,0,7);ctx.fill()}
    else if(m.kind==='trench'){ctx.fillStyle='#8d6d3e';ctx.beginPath();ctx.ellipse(m.x,FLOOR+12,95*m.w,7,0,0,7);ctx.fill();ctx.fillStyle='#efd9a5';ctx.globalAlpha=a*.8;ctx.beginPath();ctx.ellipse(m.x,FLOOR+5,95*m.w,2.5,0,0,7);ctx.fill()}
    else if(m.kind==='crater'){ctx.fillStyle='#7f6136';ctx.beginPath();ctx.ellipse(m.x,FLOOR+9,24*m.w,6*m.w,0,0,7);ctx.fill();ctx.fillStyle='#f3dfae';ctx.beginPath();ctx.ellipse(m.x,FLOOR+4,30*m.w,3,0,Math.PI,7);ctx.fill()}
  }
  ctx.restore();
}
function drawVolley(){
  ctx.setTransform(RS,0,0,RS,0,0);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  // telecamera: spinta sui colpi forti, zoom sulla super
  let tk=1,tx=W/2,ty=H*.6;
  if(VB.cut&&VB.cut.p){tk=1.2;tx=VB.cut.p.x;ty=VB.cut.p.y-VB.cut.p.c.h*.7}
  else if(VB.phase==='over'&&VB.pt<120&&VB.ball){tk=1.15;tx=VB.ball.x;ty=FLOOR-120}
  else{const vk=typeof vfxZoom==='function'?vfxZoom():null;if(vk){tk=vk.k;tx=vk.x;ty=vk.y}}
  ZOOM.k+=(tk-ZOOM.k)*.14;ZOOM.x+=(tx-ZOOM.x)*.14;ZOOM.y+=(ty-ZOOM.y)*.14;
  ctx.save();
  if(Math.abs(ZOOM.k-1)>.002){const fx=clamp(ZOOM.x,W/(2*ZOOM.k),W-W/(2*ZOOM.k)),fy=clamp(ZOOM.y,H/(2*ZOOM.k),H-H/(2*ZOOM.k));
    ctx.translate(W/2,H/2);ctx.scale(ZOOM.k,ZOOM.k);ctx.translate(-fx,-fy)}
  if(G.shake>0)ctx.translate((Math.random()-.5)*G.shake*1.6,(Math.random()-.5)*G.shake);
  drawStage();
  try{afxDrawBack();drawCrowd()}catch(e){}
  if(typeof drawCrumble==='function')drawCrumble();
  try{drawAmbientBack();drawWeatherBack()}catch(e){}
  // sabbia e linee del campo
  ctx.save();const sand=ctx.createLinearGradient(0,FLOOR-30,0,H);sand.addColorStop(0,'rgba(233,205,150,.0)');sand.addColorStop(.3,'rgba(233,205,150,.55)');sand.addColorStop(1,'rgba(200,170,110,.8)');
  ctx.fillStyle=sand;ctx.fillRect(0,FLOOR-30,W,H);ctx.restore();
  vbDrawMarks();
  ctx.save();ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(VB_L,FLOOR+6);ctx.lineTo(VB_R,FLOOR+6);ctx.stroke();
  for(const x of [VB_L,VB_R]){ctx.fillStyle='#2a6cff';ctx.fillRect(x-4,FLOOR-2,8,16)}ctx.restore();
  // segnale di caduta per la tua squadra
  const pred=VB.phase==='play'?vbPredict():null;
  if(pred&&pred.x<VB_NET&&pred.t>8){ctx.save();ctx.strokeStyle=G.frame%10<5?'#ffd23a':'#ff4d5e';ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(pred.x,FLOOR+8,22,7,0,0,7);ctx.stroke();ctx.restore()}
  // mostro della super schiacciata
  // fine partita: i mostri dei vincitori enormi alle loro spalle
  if(VB.phase==='over'&&VB.pt>40){const a=Math.min(1,(VB.pt-40)/20);ctx.save();ctx.globalAlpha=a*.8;
    for(const p of VB.P)if(p.team===VB.winner)drawMonster(p.c.id,Math.floor(G.frame/12)%4,p.x-p.face*40,FLOOR+20,H*.98,p.face);ctx.restore()}
  if(typeof drawSummonBack==='function')drawSummonBack();
  if(VB.summon)vbDrawMonster();
  if(typeof drawVfxBehind==='function')drawVfxBehind();
  // giocatori (ombre poi corpi)
  for(const p of VB.P){const hgt=FLOOR-p.y,s=Math.max(.35,1-hgt/400),wide=p.state==='dive'?1.7:1;ctx.fillStyle=`rgba(0,0,0,${.35*s})`;ctx.beginPath();ctx.ellipse(p.x+(p.state==='dive'?p.face*p.c.h*.3:0),FLOOR+4,60*p.sz*s*wide,10*s,0,0,7);ctx.fill()}
  // rete
  const nt=vbNetTop();ctx.save();ctx.fillStyle='#d9d4c4';ctx.fillRect(VB_NET-5,nt-10,10,FLOOR-nt+16);
  ctx.beginPath();ctx.moveTo(VB_NET-18,nt+4);ctx.lineTo(VB_NET+18,nt-8);ctx.lineTo(VB_NET+18,nt+88);ctx.lineTo(VB_NET-18,nt+100);ctx.closePath();
  ctx.fillStyle='rgba(10,10,20,.28)';ctx.fill();ctx.save();ctx.clip();ctx.strokeStyle='rgba(20,20,25,.7)';ctx.lineWidth=1.2;
  // la rete vibra quando la palla la colpisce o dopo un muro
  const wob=VB.blocked||VB.netHit?Math.sin(G.frame*.9)*2:0;
  for(let y=nt-20;y<nt+110;y+=9){ctx.beginPath();ctx.moveTo(VB_NET-18,y+12);ctx.quadraticCurveTo(VB_NET+wob,y+6+wob,VB_NET+18,y);ctx.stroke()}
  for(let x=-18;x<=18;x+=6){ctx.beginPath();ctx.moveTo(VB_NET+x,nt-20);ctx.lineTo(VB_NET+x,nt+110);ctx.stroke()}ctx.restore();
  ctx.strokeStyle='#fff';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(VB_NET-18,nt+4);ctx.lineTo(VB_NET+18,nt-8);ctx.stroke();
  ctx.strokeStyle='#2a6cff';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(VB_NET-18,nt+100);ctx.lineTo(VB_NET+18,nt+88);ctx.stroke();
  ctx.fillStyle='#c8102e';ctx.fillRect(VB_NET-3,nt-46,6,40);ctx.fillStyle='#fff';for(let i=0;i<4;i++)ctx.fillRect(VB_NET-3,nt-46+i*10,6,5);ctx.restore();
  // ombra della palla (fondamentale per capire dove cade)
  const b=VB.ball;
  if(b){const hgt=FLOOR-b.y,s=Math.max(.25,1-hgt/520);ctx.fillStyle=`rgba(0,0,0,${.45*s})`;ctx.beginPath();ctx.ellipse(b.x,FLOOR+5,VB_BR*1.6*s,VB_BR*.5*s,0,0,7);ctx.fill()}
  for(const p of VB.P){const L=vbLook(p);
    // scia come negli scatti del picchiaduro
    if(!fxLite()&&(p.state==='dive'||p.state==='spike'&&p.t<8)){const T=p.tr||(p.tr=[]);T.push({x:p.x,y:p.y,L:{...L,anim:L.anim?{...L.anim}:null}});while(T.length>4)T.shift();
      T.forEach((a,i)=>drawFighterImage(p,a.L,.1+.08*i,vbW(a.x),a.y,p.face,'lighter'))}else p.tr=[];
    if(VB.superBall&&VB.lastHit===p&&VB.phase==='play'){ctx.save();const g=ctx.createRadialGradient(p.x,p.y-p.c.h*.5,10,p.x,p.y-p.c.h*.5,p.c.h*.8);g.addColorStop(0,p.c.color+'88');g.addColorStop(1,p.c.color+'00');ctx.fillStyle=g;ctx.fillRect(p.x-p.c.h,p.y-p.c.h*1.4,p.c.h*2,p.c.h*1.6);ctx.restore()}
    if(VB.armed[p.team]&&typeof drawAura==='function'){try{drawAura({c:p.c,x:vbW(p.x),y:p.y,sz:p.sz,face:p.face,state:'x',aura:300,vis:{},pal:null},L,false)}catch(e){}}
    drawFighterImage(p,L,1,vbW(p.x),p.y,p.face);
    if(VB.armed[p.team]&&typeof drawAura==='function'){try{drawAura({c:p.c,x:vbW(p.x),y:p.y,sz:p.sz,face:p.face,state:'x',aura:300,vis:{},pal:null},L,true)}catch(e){}}
    if(p===VB.active&&VB.phase!=='intro'&&VB.phase!=='over'){const y=p.y-p.c.h*1.12-(L.lift||0)-Math.abs(Math.sin(G.frame*.15))*8;ctx.save();ctx.fillStyle='#7dff9b';ctx.strokeStyle='#000';ctx.lineWidth=4;
      ctx.beginPath();ctx.moveTo(p.x-16,y-22);ctx.lineTo(p.x+16,y-22);ctx.lineTo(p.x,y);ctx.closePath();ctx.stroke();ctx.fill();ctx.restore()}}
  // palla con scia
  if(b){
    ctx.save();for(let i=0;i<VB.trail.length;i++){const t=VB.trail[i],k=i/VB.trail.length;ctx.globalAlpha=k*.5;ctx.fillStyle=VB.superBall?(i%2?'#ffd23a':'#ff3a0a'):'#fffbe8';ctx.beginPath();ctx.arc(t.x,t.y,VB_BR*(.35+.6*k),0,7);ctx.fill()}ctx.restore();
    vbDrawBall(b);
  }
  for(const s of G.sparks)drawSpark(s);
  if(typeof drawVfxFront==='function')drawVfxFront();
  for(const s of VBFX){ctx.globalAlpha=1-s.t/s.life;ctx.fillStyle=s.col;ctx.fillRect(s.x,s.y,4,4)}ctx.globalAlpha=1;
  try{afxDrawFront();drawAmbientFront();drawWeatherFront()}catch(e){}
  if(typeof drawSummonFront==='function')drawSummonFront();
  for(const o of VB.pops){const k=o.t/60,s=o.t<6?1.5-o.t/12:1;ctx.save();ctx.globalAlpha=Math.min(1,(1-k)*2);ctx.translate(o.x,o.y-k*40);ctx.scale(s,s);txt(o.txt,0,0,o.size,o.col,'center',6,'#000',FTAG);ctx.restore()}
  ctx.restore();
  if(G.flash>0){ctx.fillStyle=`rgba(255,255,255,${G.flash/14})`;ctx.fillRect(0,0,W,H)}
  if(VB.phase==='intro'){vbDrawIntro();return}
  drawVolleyHud();vbDrawPointCut();vbDrawCutin();if(typeof drawBanner==='function')drawBanner();
  if(VB.phase==='over'&&VB.pt>150)vbDrawWinners();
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
function drawVolleyHud(){
  const sc=VB.score,P=VB.P;
  // punteggio centrale
  ctx.save();ctx.translate(W/2,64);
  ctx.fillStyle='#0a0a0c';roughPath(-170,-50,340,100,0,11,5);ctx.fill();
  ctx.fillStyle='#7dff9b';roughPath(-162,-44,8,88,0,4,2);ctx.fill();ctx.fillStyle='#ff4d5e';roughPath(154,-44,8,88,0,5,2);ctx.fill();
  txt(String(sc[0]),-76,10,78,'#7dff9b','center',8,'#000',FDIRT);txt(String(sc[1]),76,10,78,'#ff4d5e','center',8,'#000',FDIRT);
  txt('VS',0,4,34,'#fff','center',5,'#000',FDRIP);
  txt('NOI',-76,-40,18,'#fff','center',4,'#000',FTAG);txt('LORO',76,-40,18,'#fff','center',4,'#000',FTAG);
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
    const bw=S,bx=cx-bw/2,by=cy+S/2+14;
    ctx.fillStyle='#0a0a0c';roughPath(bx-3,by-3,bw+6,18,0,p.ci+9,2);ctx.fill();
    const g=ctx.createLinearGradient(bx,0,bx+bw,0);g.addColorStop(0,p.c.accent||p.c.color);g.addColorStop(1,full&&G.frame%16<8?'#fff':p.c.color);
    ctx.fillStyle=arm?(G.frame%10<5?'#fff':'#ffd23a'):g;ctx.fillRect(bx,by,(bw)*(arm?1:VB.tm[p.team]/100),12);
    if(arm)txt(i===0?'SUPER ARMATA':'',left?150:W-150,by+36,22,G.frame%10<5?'#ffd23a':'#ff3a0a','center',5,'#000',FTAG);
    else if(full&&i===0)txt(left?'SUPER PRONTA · PREMI SUPER':'SUPER PRONTA',left?150:W-150,by+36,20,G.frame%16<8?'#ffd23a':'#fff','center',5,'#000',FTAG);
    else if(p===VB.active)txt('TU',cx,by+34,22,'#7dff9b','center',5,'#000',FTAG);
    if(VB.server===p&&VB.phase==='serve')txt('BATTE',cx,cy-S/2-12,18,'#ffd23a','center',4,'#000',FTAG);
  }
  // contatore dello scambio, come le combo
  if(VB.phase==='play'&&VB.rally>=4&&!(VB.cut&&VB.freeze>0)){const side=VB.lastTeam===0?0:1,x=side===0?150:W-150,pulse=1+Math.max(0,.3-(VB.pt%1000)*0)*0;
    ctx.save();ctx.translate(x,H*.42);ctx.rotate(side===0?-.08:.08);ctx.scale(pulse,pulse);txt(VB.rally+'',0,0,74,'#ffd23a','center',8,'#000',FDRIP);txt('SCAMBIO',0,36,22,'#fff','center',5,'#000',FTAG);ctx.restore()}
  vbLegend();
  if(VB.phase==='serve'&&VB.server&&VB.server.team===0&&VB.pt>20)
    txt(document.body.classList.contains('touch')?'TOCCA COLPISCI PER BATTERE · TIENI SALTO = BATTUTA IN SALTO':'PREMI UN PUGNO/CALCIO PER BATTERE (SALTO + COLPO = IN SALTO)',W/2,H-58,20,'#ffd23a','center',4,'#000',FTAG);
}
function vbLegend(){
  const touch=document.body.classList.contains('touch');
  const t=touch?'LEVETTA muovi  ·  COLPISCI bagher / palleggio / schiacciata  ·  SALTO salto e muro  ·  SUPER arma il super colpo'
                :'A D muovi  ·  U I J K colpisci (bagher / palleggio / schiacciata)  ·  W salto e muro  ·  L super  ·  P pausa';
  ctx.save();ctx.globalAlpha=.85;ctx.fillStyle='#0a0a0c';roughPath(W/2-470,H-34,940,30,0,7,3);ctx.fill();ctx.restore();
  txt(t,W/2,H-12,17,'#fff','center',3,'#000',FTAG);
}
// stacco della super: banda diagonale col ritratto, come nel picchiaduro
function vbDrawMonster(){
  const s=VB.summon,a=Math.min(1,s.t/6)*Math.min(1,(150-s.t)/25),roar=Math.floor(s.t/7)%4,sc=1+Math.min(1,s.t/12)*.15+Math.sin(s.t*.5)*.02;
  ctx.save();ctx.globalAlpha=a;const h=H*1.02*sc;
  drawMonster(s.p.c.id,roar,s.p.x-s.p.face*90,FLOOR+40,h,s.p.face);ctx.restore();
}
function vbDrawCutin(){
  const c=VB.cut;if(!c||VB.freeze<=0)return;const p=c.p,k=c.t/46,left=p.team===0,slide=easeOut(Math.min(1,k*3));
  ctx.save();ctx.fillStyle='rgba(0,0,0,.45)';ctx.fillRect(0,0,W,H);
  ctx.translate(left?-W*(1-slide):W*(1-slide),0);
  ctx.beginPath();ctx.moveTo(0,230);ctx.lineTo(W,180);ctx.lineTo(W,390);ctx.lineTo(0,440);ctx.closePath();
  const g=ctx.createLinearGradient(0,180,0,440);g.addColorStop(0,p.c.accent||p.c.color);g.addColorStop(1,'#120208');ctx.fillStyle=g;ctx.fill();
  ctx.save();ctx.clip();const pi=IMG.portrait[p.c.id];if(pi){const s=440;if(left)ctx.drawImage(pi,70,100,s,s);else{ctx.translate(W-70,0);ctx.scale(-1,1);ctx.drawImage(pi,0,100,s,s)}}ctx.restore();
  ctx.strokeStyle='#fff';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(0,230);ctx.lineTo(W,180);ctx.moveTo(W,390);ctx.lineTo(0,440);ctx.stroke();
  const mon=(typeof SPIRIT!=='undefined'&&SPIRIT[p.c.id]&&SPIRIT[p.c.id].name)||'';
  ctx.restore();ctx.save();if(VB.summon){ctx.globalAlpha=.9;drawMonster(p.c.id,3,left?W*.78:W*.22,H+60,H*1.1*slide,left?-1:1);ctx.globalAlpha=1}
  ctx.translate(left?-W*(1-slide):W*(1-slide),0);
  txt(c.title||'SUPER SCHIACCIATA',left?W-60:60,316,58,'#fff',left?'right':'left',10,'#000',FDRIP);
  txt(mon||p.c.name,left?W-60:60,252,28,p.c.color,left?'right':'left',6,'#000',FTAG);
  ctx.restore();
}
// dopo ogni punto: il ritratto grande di chi ha segnato entra di lato
function vbDrawPointCut(){
  const c=VB.pcut;if(!c||!c.p||VB.phase==='intro')return;const p=c.p,left=p.team===0,k=c.t;
  const inK=easeOut(Math.min(1,k/12)),outK=k>70?(k-70)/20:0,off=(1-inK+outK)*340;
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
  if(t>30){const a=Math.min(1,(t-30)/25)*.45;ctx.save();ctx.globalAlpha=a;
    drawMonster(P[0].c.id,0,250,H+30,H*.95,1);drawMonster(P[2].c.id,0,W-250,H+30,H*.95,-1);ctx.restore()}
  // quattro riquadri grandi
  const S=230,cards=[[P[0],170,250,-.07,0],[P[1],390,420,.05,6],[P[2],W-170,250,.07,3],[P[3],W-390,420,-.05,9]];
  for(const [p,x,y,tl,d] of cards){const k=easeOut(Math.min(1,Math.max(0,(t-8-d*2)/16))),left=p.team===0;
    if(k<=0)continue;vbCard(p,left?x-(1-k)*600:x+(1-k)*600,y,S,tl,!left,{hot:true})}
  // VS
  if(t>34){const k=Math.min(1,(t-34)/10),s=2.6-1.6*easeOut(k);ctx.save();ctx.translate(W/2,H*.47);ctx.scale(s,s);ctx.rotate(-.06);
    txt('VS',0,0,150,'#ffd23a','center',14,'#000',FDRIP);ctx.restore();if(t===35){G.flash=10;G.shake=14}}
  txt('BEACH VOLLEY · 2 VS 2',W/2,62,40,'#fff','center',7,'#000',FTAG);
  if(t>60){txt('NOI',W*.18,H-40,34,'#7dff9b','center',6,'#000',FDIRT);txt('LORO',W*.82,H-40,34,'#ff4d5e','center',6,'#000',FDIRT)}
  if(t>60&&G.frame%40<26)txt('TOCCA UN TASTO PER INIZIARE',W/2,H-40,22,'#fff','center',5,'#000',FTAG);
  ctx.restore();
}
// fine partita: i due vincitori in grande
function vbDrawWinners(){
  const k=Math.min(1,(VB.pt-150)/20),w=VB.winner,P=VB.P.filter(p=>p.team===w);
  ctx.save();ctx.globalAlpha=k;ctx.fillStyle='rgba(5,3,12,.6)';ctx.fillRect(0,0,W,H);
  vbCard(P[0],W/2-150,H*.48,250,-.06,false,{hot:true});vbCard(P[1],W/2+150,H*.48,250,.06,true,{hot:true});
  txt(w===0?'HAI VINTO!':'HANNO VINTO LORO',W/2,H*.48-180,56,w===0?'#ffd23a':'#ff4d5e','center',9,'#000',FDRIP);
  txt(VB.score[0]+' - '+VB.score[1],W/2,H*.48+190,48,'#fff','center',8,'#000',FDIRT);
  if(VB.pt>200&&G.frame%40<26)txt('TOCCA UN TASTO PER IL MENU',W/2,H-30,22,'#fff','center',5,'#000',FTAG);
  ctx.restore();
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
