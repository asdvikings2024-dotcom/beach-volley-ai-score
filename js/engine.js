// ============================================================
//  KING OF THE COURT — motore di combattimento
//  Logica a passo fisso: 60 aggiornamenti al secondo.
// ============================================================
const W=1280,H=720,FLOOR=618,STAGE_W=1800,GRAV=.95;
// schermo intero: sui telefoni più lunghi del 16:9 la scena si allarga ai lati di OX (solo disegno, il gioco resta uguale)
let OX=0;
const ZDEPTH=240,ZHIT=36; // profondità del ring 2.5D
const zNear=(a,b)=>!G.ring||Math.abs((a.z||0)-(b.z||0))<ZHIT;
const DIRS_BACK=[1,4,7];

const G={ // stato globale della partita
  fighters:[],proj:[],sparks:[],texts:[],
  hitstop:0,freeze:0,freezeBy:null,slowmo:0,shake:0,flash:0,
  cam:{x:(STAGE_W-W)/2},
  timer:99,timerTick:0,round:1,phase:'menu',phaseT:0,banner:'',bannerT:0,
  mode:'arcade',training:false,frame:0,paused:false,
  events:[], // suoni e richieste per il resto dell'app
};
function emit(type,data){G.events.push({type,...data})}

// ------------------------------------------------------------
//  Creazione lottatore
// ------------------------------------------------------------
// ------------------------------------------------------------
//  SISTEMA DRIVE (stile Street Fighter 6): 6 barre verdi
//  · PARATA: tocca avanti (giù per i colpi bassi) proprio mentre arriva il colpo
//  · DRIVE IMPACT: PF+CF insieme (o tasto DRIVE) — assorbe 2 colpi e sfonda la guardia
//  · DRIVE RUSH: PF+CF (o DRIVE) mentre il tuo colpo tocca l'avversario — scatto e combo più lunghe
//  · BURNOUT: barra finita = niente Drive, la guardia si consuma finché non si ricarica
// ------------------------------------------------------------
const DRIVE_MAX=600,DRIVE_DI=100,DRIVE_RUSH=300;
function driveUse(f,n){f.drive-=n;if(f.drive<=0){f.drive=0;f.burnout=true;addText('BURNOUT!',f.x,f.y-f.c.h-50,'#9aa3b5');emit('sfx',{name:'block',rate:.5,vol:.8});emit('burnout',{who:f.side})}}
function driveImpactMove(f){
  return {key:'driveImpact',kind:'drive',drive:true,name:'DRIVE IMPACT',su:20,ac:4,rc:24,dmg:90,hs:0,bs:26,box:{x:10,y:-330,w:190,h:220},level:'mid',
    pose:POSE.strong,wind:POSE.block,lunge:46,armor:2,heavy:true,knockdown:true,stop:22,push:22,sfx:'heavy',rank:3}}
function driveStep(f){
  if(['wakeup','blockstun','knockdown'].includes(f.state))f.busyT=G.frame;
  if(f.rushT>0)f.rushT--;if(f.parryFx>0)f.parryFx--;
  if(f.burnout){f.drive+=1.25;if(f.drive>=DRIVE_MAX){f.drive=DRIVE_MAX;f.burnout=false;addText('DRIVE PRONTA!',f.x,f.y-f.c.h-50,'#5dff9e')}}
  else if(!['hitstun','blockstun','launched','knockdown','attack'].includes(f.state)&&f.drive<DRIVE_MAX)f.drive=Math.min(DRIVE_MAX,f.drive+(f.state==='walk'&&f.vx*f.face>0?.6:.4));
  // tocchi per la parata (solo da fermo o camminando)
  const h=f.hist,d=h[h.length-1],pd=h[h.length-2];
  if((d===6||d===9)&&!(pd===6||pd===9||pd===3))f.tapF=G.frame;
  if((d===2||d===3||d===1)&&!(pd===2||pd===3||pd===1))f.tapD=G.frame;
}
function tryParry(a,d,m,pt,fromProj){
  if(d.burnout||airborne(d)||!['idle','walk','crouch','land'].includes(d.state)||m.level==='throw')return false;
  let ok;
  if(d.control==='cpu'){const k={easy:.02,normal:.05,hard:.1,expert:.17,master:.3}[typeof APP!=='undefined'?APP.diff:G.difficulty]||.08;ok=canBlock(d,m.level)&&Math.random()<k}
  else ok=G.frame-(m.level==='low'?d.tapD:d.tapF)<=10&&G.frame-(m.level==='low'?d.tapD:d.tapF)>=0;
  if(!ok)return false;
  if(!fromProj){a.hasHit=true;a.contact=false}
  d.state=d.crouching?'crouch':'idle';d.vx=0;d.flash=8;d.parryFx=24;d.tapF=d.tapD=-99;
  d.drive=Math.min(DRIVE_MAX,d.drive+60);d.meter=Math.min(3000,d.meter+80);
  if(a.state==='attack'&&!fromProj)a.t=Math.max(0,a.t-6);   // chi viene parato resta scoperto
  G.hitstop=Math.max(G.hitstop,18);G.slowmo=Math.max(G.slowmo,18);G.flash=Math.max(G.flash,3);
  addSpark(pt.x,pt.y,'block');addSpark(pt.x,pt.y,'super');addText('PARATA!',d.x,d.y-d.c.h-40,'#4dd2ff');
  emit('sfx',{name:'block',rate:1.9,vol:1});emit('sfx',{name:'super',rate:2,vol:.4});emit('parry',{who:d.side,x:pt.x,y:pt.y});
  return true;
}
function makeFighter(side,ci,control){
  const ov=G.override&&G.override[side];
  let c=ov&&ov.c?{...CHARS[ci],...ov.c}:CHARS[ci];
  {const L=typeof charLevel==='function'&&control==='human'&&!(typeof NET!=='undefined'&&NET.live)?charLevel(c.id):1;   // livello del personaggio: +1% per livello, mai online
    if(L>1)c={...c,dmg:c.dmg*(1+(L-1)*.01),hp:Math.round(c.hp*(1+(L-1)*.01))}}
  return {side,ci,c,pal:ov&&ov.pal||null,sz:c.h/330,control,
    x:STAGE_W/2+(side===0?-230:230),y:FLOOR,vx:0,vy:0,push:0,face:side===0?1:-1,
    hp:c.hp,red:c.hp,redDelay:0,meter:0,
    state:'idle',t:0,move:null,key:null,hasHit:false,contact:false,lastHitT:-99,hitsDone:0,
    stun:0,combo:0,comboDmg:0,juggle:0,invuln:0,armor:0,
    crouching:false,superJump:false,usedAir:{},airAtk:0,chainLights:0,
    cmd:{dir:5,press:{},held:{},action:null,shortcut:false},
    hist:[],lastTap:{6:-99,4:-99},tapClean:{6:false,4:false},prevDir:5,
    flash:0,jitter:0,rot:0,afterimg:[],wins:0,ai:null,
    vis:{squash:0,hit:0,hitK:0,gut:false},dz:0,dzT:0,dizzyUsed:false,aura:0,
    drive:DRIVE_MAX,burnout:false,tapF:-99,tapD:-99,rushT:0,parryFx:0,
  };
}

// ------------------------------------------------------------
//  Utilità di geometria
// ------------------------------------------------------------
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function worldBox(f,b){
  const s=f.sz;
  const x0=f.face>0? f.x+b.x*s : f.x-(b.x+b.w)*s;
  return {x:x0,y:f.y+b.y*s,w:b.w*s,h:b.h*s};
}
function overlap(a,b){return a&&b&&a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
function airborne(f){return f.y<FLOOR-0.5}
function hurtboxes(f){
  if(f.out||f.invuln>0||['knockdown','wakeup','ko'].includes(f.state))return [];
  if(f.state==='thrown')return [];
  const h=f.c.h, out=[];
  const low=f.crouching||(f.state==='attack'&&f.move.crouch)||f.state==='prejump'&&false;
  if(airborne(f)) out.push(worldBox(f,{x:-50,y:-h*.92+20,w:100,h:h*.78}));
  else if(low) out.push(worldBox(f,{x:-55,y:-h*.62,w:110,h:h*.62}));
  else out.push(worldBox(f,{x:-50,y:-h*.95,w:100,h:h*.95}));
  // durante l'attacco anche l'arto è colpibile: così le mosse a vuoto si puniscono
  if(f.state==='attack'&&f.move.box&&!f.move.noLimb&&f.t>=f.move.su){
    const b=f.move.box; out.push(worldBox(f,{x:b.x,y:b.y+b.h*.15,w:b.w*.7,h:b.h*.7}));
  }
  return out;
}
function dist(a,b){return Math.abs(a.x-b.x)}
function relDir(f,raw){ // raw = {l,r,u,d} -> notazione numerica relativa (6 = avanti)
  let fx=(raw.r?1:0)-(raw.l?1:0); fx*=f.face;
  const vy=raw.u?3:raw.d?-3:0;
  return 5+fx+vy;
}
function holdingBack(f){return DIRS_BACK.includes(f.cmd.dir)}

// ------------------------------------------------------------
//  Lettura dei comandi: mezzaluna, dragon, ecc.
// ------------------------------------------------------------
function motion(h,seq,win){
  let i=seq.length-1;
  for(let k=h.length-1;k>=Math.max(0,h.length-win);k--){
    if(h[k]===seq[i]){i--;if(i<0)return true}
  }
  return false;
}
const isUp=d=>d>=7, isDown=d=>d<=3;

// ------------------------------------------------------------
//  Costruzione delle mosse (normali e speciali) per un personaggio
// ------------------------------------------------------------
function normalMove(f,key){const m=BASE_MOVES[key];return m?{...m,key,kind:'normal'}:null}
function specialMove(f,type,lvl){ // lvl 0 = leggero, 1 = forte, 2 = EX (mezza barra)
  const sp=f.c.specials[type]; if(!sp)return null;
  if(lvl===2){const m=specialMove(f,type,1);return exify(m,type)}
  const base={key:type+(lvl?'H':'L'),kind:'special',special:true,type,lvl,name:sp.name,rank:5,level:'mid',sfx:'heavy',heavy:true,stop:12};
  if(type==='fireball') return {...base,su:13,ac:1,rc:lvl?31:28,pose:POSE.push,wind:POSE.wind,lunge:14,spawn:13,proj:{speed:sp.speed[lvl],dmg:sp.dmg,fx:sp.fx,size:sp.size},noLimb:true};
  if(type==='rising') return {...base,su:3,ac:lvl?14:11,rc:18,pose:POSE.upper,wind:POSE.crouch,lunge:0,dmg:sp.dmg[lvl],hs:0,bs:22,
    box:{x:-5,y:-440,w:120,h:340},invulnTo:lvl?10:6,rise:sp.vy[lvl],riseVx:lvl?3.2:2.2,knockdown:true,multi:lvl?2:1,rehit:6,antiAir:true,stop:13};
  if(type==='rush') return {...base,su:9,ac:Math.round(240/sp.speed[lvl]),rc:17,pose:sp.pose,wind:POSE.wind,lunge:0,dmg:sp.dmg,hs:18,bs:14,
    box:{x:5,y:-310,w:140,h:200},move:sp.speed[lvl],multi:sp.hits[lvl],rehit:7,armor:sp.armor?1:0,knockdownLast:true,push:10,afterimg:true};
  if(type==='grab') return {...base,su:6,ac:3,rc:56,pose:POSE.push,wind:POSE.wind,lunge:26,dmg:sp.dmg,level:'throw',command:true,box:{x:0,y:-300,w:125,h:260},stop:16};
  if(type==='counter') return {...base,su:4,ac:22,rc:16,pose:POSE.block,wind:POSE.wind,lunge:0,counter:true,dmg:sp.dmg,noLimb:true,level:'mid'};
  if(type==='dive') return {...base,su:5,ac:60,rc:10,pose:POSE.kickMid,lunge:0,dmg:sp.dmg,hs:19,bs:13,box:{x:20,y:-140,w:120,h:120},level:'high',dive:true,air:true,stop:10,push:12};
  return null;
}
function exify(m,type){
  m={...m,key:type+'X',ex:true,dmg:Math.round((m.dmg||0)*1.25),stop:(m.stop||12)+2};
  if(type==='fireball')m.proj={...m.proj,speed:m.proj.speed*1.2,hits:2,dmg:Math.round(m.proj.dmg*.7),size:m.proj.size*1.15};
  if(type==='rising'){m.invulnTo=m.su+m.ac;m.multi=3;m.dmg=Math.round(m.dmg*.55)}
  if(type==='rush'){m.armor=1;m.multi=(m.multi||1)+1;m.dmg=Math.round(m.dmg*.85)}
  if(type==='dive'){m.dmg=Math.round(m.dmg*1.1)}
  if(type==='counter'){m.ac+=8}
  return m;
}
function superMove(f){
  const s=f.c.super;
  const b={key:'super',kind:'super',special:true,super:true,name:s.name,rank:9,level:'mid',sfx:'super',heavy:true,stop:14,invulnTo:16};
  if(s.kind==='beam') return {...b,su:14,ac:1,rc:40,pose:POSE.push,wind:POSE.wind,lunge:18,spawn:14,proj:{speed:12,dmg:s.dmg,fx:s.fx,size:250,hits:s.hits,super:true},noLimb:true};
  if(s.kind==='wave') return {...b,su:10,ac:34,rc:30,pose:POSE.upper,wind:POSE.crouch,lunge:0,dmg:s.dmg,hs:16,bs:10,box:{x:-170,y:-420,w:500,h:420},multi:s.hits,rehit:6,knockdownLast:true,launchLast:true,wave:true};
  return {...b,su:8,ac:30,rc:30,pose:POSE.strong,wind:POSE.wind,lunge:0,dmg:s.dmg,hs:20,bs:12,box:{x:0,y:-320,w:150,h:240},move:15,superRush:true,multi:1,afterimg:true};
}

// ------------------------------------------------------------
//  Stati: chi può agire
// ------------------------------------------------------------
function neutral(f){return ['idle','walk','crouch','air'].includes(f.state)}
function canCancel(f,next){
  if(f.state!=='attack'||!f.contact)return false;
  const m=f.move, sinceHit=f.t-f.lastHitT;
  if(sinceHit>14)return false;
  if(next.super) return m.kind!=='super';
  if(next.special) return m.kind==='normal'&&!m.launch||(m.launch&&false);
  if(next.kind==='normal'){
    if(m.kind!=='normal')return false;
    if(!!m.air!==!!next.air)return false;
    if(m.air&&f.usedAir[next.key])return false;
    if(next.key===m.key) return !!m.chainSelf&&f.chainLights<2;
    return next.rank>=m.rank&&!(m.rank===2&&next.rank===2&&!m.air);
  }
  return false;
}

// ------------------------------------------------------------
//  Avvio di un'azione
// ------------------------------------------------------------
function startMove(f,mv){
  if(f.state==='attack'&&f.move&&mv.key===f.move.key)f.chainLights++; else if(!(f.state==='attack'))f.chainLights=0;
  f.atkId=(f.atkId||0)+1;f.revId=(mv.special||mv.super)&&G.frame-(f.busyT??-99)<=4?f.atkId:-1;
  f.state='attack';f.move=mv;f.key=mv.key;f.t=0;f.hasHit=false;f.contact=false;f.hitsDone=0;f.lastHitT=-99;
  f.armor=mv.armor||0;
  if(mv.air)f.usedAir[mv.key]=true;
  if(mv.invulnTo)f.invuln=mv.invulnTo;
  if(!mv.air&&!airborne(f)){f.vx=0}
  if(mv.super){
    f.meter-=1000;G.freeze=SUPER_T;G.freezeBy=f;G.freezeAura=false;emit('super',{f});
  } else if(mv.ex){f.meter-=500;f.flash=8;addText('EX',f.x,f.y-f.c.h-20,'#ffcf2e');emit('sfx',{name:'super',rate:1.6,vol:.5})}
  else if(mv.special){f.meter=Math.min(3000,f.meter+30);emit('sfx',{name:'whoosh',rate:.8})}
  else emit('sfx',{name:'whoosh',rate:mv.heavy?.85:1.25,vol:.35});
}
function tryAction(f,o,a){
  // a: chiave dell'azione: normale, 'fireballL', 'super', 'jump7', 'dashF', 'throw', 'superjump'
  let mv=null;
  if(a==='super'){ if(f.meter<1000)return false; mv=superMove(f); }
  else if(a==='aura'){
    if(f.meter<1000||f.aura>0||airborne(f)||!(['idle','walk','crouch'].includes(f.state)||f.state==='attack'&&f.contact&&!f.move.super))return false;
    f.meter-=1000;f.aura=300;f.state='powerup';f.t=0;f.move=null;f.vx=0;f.invuln=30;G.freeze=36;G.freezeBy=f;G.freezeAura=true;G.flash=Math.max(G.flash,5);
    emit('aura',{who:f.side,x:f.x,y:f.y-f.c.h*.5,col:f.c.color});return true;
  }
  else if(a==='taunt'){
    if(!['idle','walk','crouch'].includes(f.state)||airborne(f))return false;
    f.state='taunt';f.t=0;f.vx=0;f.move=null;emit('taunt',{who:f.side});return true;
  }
  else if(/^(fireball|rising|rush|grab|dive|counter)[LHX]$/.test(a)){
    const type=a.slice(0,-1),lvl=a.endsWith('X')?2:a.endsWith('H')?1:0;
    if(lvl===2&&f.meter<500)return tryAction(f,o,type+'H');
    mv=specialMove(f,type,lvl); if(!mv)return false;
    if(type==='dive'&&!airborne(f))return false;
    if(type!=='dive'&&airborne(f))return false;
    if(type==='fireball'&&G.proj.some(p=>p.owner===f&&!p.super))return false;
  }
  else if(a==='driveImpact'){
    if(f.burnout||f.drive<DRIVE_DI||airborne(f)||!(['idle','walk','crouch','land'].includes(f.state)||f.state==='dash'&&f.rush))return false;
    driveUse(f,DRIVE_DI);mv=driveImpactMove(f);startMove(f,mv);f.flash=10;G.freeze=Math.max(G.freeze,10);G.freezeBy=f;
    addText('DRIVE IMPACT!',f.x,f.y-f.c.h-40,'#5dff9e');emit('sfx',{name:'super',rate:1.4,vol:.7});emit('drive',{who:f.side,kind:'impact'});return true;
  }
  else if(a==='driveRush'){
    if(f.burnout||f.drive<DRIVE_RUSH||airborne(f)||!(f.state==='attack'&&f.contact&&f.move.kind==='normal'))return false;
    driveUse(f,DRIVE_RUSH);f.state='dash';f.t=0;f.dashDir=1;f.rush=true;f.rushT=70;f.vx=f.face*f.c.dash*1.45;f.move=null;
    addText('DRIVE RUSH!',f.x,f.y-f.c.h-40,'#5dff9e');emit('sfx',{name:'dash',rate:.8,vol:.9});emit('drive',{who:f.side,kind:'rush'});return true;
  }
  else if(a==='techA'||a==='techB'){ mv=techMove(f,a.slice(4)); if(!mv||airborne(f))return false; }
  else if(a==='throw'){ mv=normalMove(f,'throw'); }
  else if(a==='superjump'){
    if(f.state==='attack'&&f.move.launch&&f.hasHit&&f.t-f.lastHitT<22){doJump(f,9,true);return true}
    return false;
  }
  else if(a.startsWith('jump')){ if(!['idle','walk','crouch'].includes(f.state))return false; doJump(f,+a.slice(4),false); return true; }
  else if(a==='dodge'){
    // SCHIVA: il corpo si sposta indietro col busto, invulnerabile per 14 fotogrammi; si può anche dalla guardia
    if(!(['idle','walk','crouch','land'].includes(f.state)||f.state==='blockstun'&&f.stun<=6)||(f.dodgeCd|0)>0)return false;
    f.state='dodge';f.t=0;f.invuln=20;f.dodgeCd=34;f.vx=-f.face*5.5;f.crouching=false;f.move=null;
    emit('sfx',{name:'dash',rate:1.25,vol:.55});return true;
  }
  else if(a==='dashF'||a==='dashB'){
    if(!['idle','walk','crouch'].includes(f.state))return false;
    f.state='dash';f.t=0;f.dashDir=a==='dashF'?1:-1;f.vx=f.face*f.dashDir*f.c.dash*(a==='dashF'?1.5:1.35);
    if(a==='dashB')f.invuln=8; emit('sfx',{name:'dash',rate:1,vol:.6}); return true;
  }
  else mv=normalMove(f,a);
  if(!mv)return false;
  if(mv.air&&!airborne(f))return false;
  if(!mv.air&&airborne(f))return false;
  const free=(neutral(f)||f.state==='dash'&&f.rush&&f.t>=4||f.state==='dash'&&!f.rush&&f.dashDir>0&&f.t>=6)&&(!mv.air||f.state==='air');
  if(free){
    if(mv.air&&f.airAtk>=1&&!f.superJump)return false;
    if(mv.air&&f.usedAir[mv.key]&&f.superJump)return false;
  }
  if(!free&&!canCancel(f,mv))return false;
  if(mv.air)f.airAtk++;
  startMove(f,mv);
  return true;
}
function doJump(f,dir,sup){
  f.state='prejump';f.t=0;f.jumpDir=dir;f.superJump=sup;f.usedAir={};f.airAtk=0;
  if(sup){f.state='air';launchJump(f)}
}
function launchJump(f){
  const d=f.jumpDir, fx=(d===9?1:d===7?-1:0);
  f.vy=f.superJump?-26:-20.5;   // salti più alti e più lunghi in aria (circa 0,7 s), come nei picchiaduro arcade
  if(f.superJump){const o=f.target||f;f.vx=clamp((o.x-f.x)/30,-6,6);}
  else f.vx=fx*f.face*f.c.jumpX*.87;   // stessa distanza di prima: più tempo in aria, passo più corto
  f.jumpStart=G.frame;
  f.y=FLOOR-1;f.state='air';f.t=0;f.vis.squash=-6;emit('sfx',{name:'jump',rate:1,vol:.45});
}

// ------------------------------------------------------------
//  Interpretazione dei comandi umani
// ------------------------------------------------------------
function readHuman(f,o){
  const c=f.cmd,p=c.press,d=c.dir,h=f.hist;
  const P=p.LP||p.HP, K=p.LK||p.HK;
  // ricorda quando è stato premuto ogni tasto: due tasti entro 3 frame valgono come "insieme"
  f.recent=f.recent||{};for(const k of ['LP','HP','LK','HK'])if(p[k]>=5)f.recent[k]=G.frame;
  const both=(x,y)=>(p[x]||p[y])&&Math.abs((f.recent[x]??-99)-(f.recent[y]??-199))<=3&&G.frame-Math.min(f.recent[x],f.recent[y])<=5;
  const exP=both('LP','HP')&&f.meter>=500, exK=both('LK','HK')&&f.meter>=500;
  const LV=(ex,h)=>ex?'X':h?'H':'L';
  const lvlP=p.HP?1:0, lvlK=p.HK?1:0;
  const want=[];
  // sulla levetta a schermo la diagonale finale (giù-avanti) basta per la mezzaluna
  const touchy=f.side===0&&!(typeof NET!=='undefined'&&NET.live)&&!G.replay&&typeof document!=='undefined'&&document.body.classList.contains('touch');
  // super: tasto dedicato o doppia mezzaluna + pugno
  if(p.AU||both('HP','HK')&&isDown(d)&&f.meter>=1000&&!f.aura) want.push('aura');
  if(p.DR||both('HP','HK')&&!isDown(d)) want.push(f.state==='attack'&&f.contact&&f.move&&f.move.kind==='normal'?'driveRush':'driveImpact');
  if(p.TA) want.push('taunt');
  if(p.DG) want.push('dodge');
  if(p.SU||((P||K)&&(motion(h,[2,6,2,6],80)||touchy&&motion(h,[2,3,2,3],80)))) want.push('super');
  // scorciatoia speciale (tasto SP): neutro=colpo a distanza, su=anti-aereo, avanti=carica, giù=presa/picchiata
  if(p.SP){
    const s=f.c.specials,lv=1;
    const pick=[];
    if(airborne(f)){ if(s.dive)pick.push('dive') }
    else if(isUp(d)) pick.push('rising','rush','fireball');
    else if(d===6) pick.push('rush','fireball','rising');
    else if(isDown(d)) pick.push('grab','counter','rising','fireball');
    else pick.push('fireball','rush','rising');
    for(const t of pick)if(s[t]){want.push(t+(lv?'H':'L'));c.shortcut=true;break}
  }
  // comandi alla Street Fighter, tolleranti: la diagonale si può saltare (giù poi avanti basta)
  const dp=motion(h,[6,2,3],30)||motion(h,[6,3,2,3],32)||motion(h,[6,2],20)||motion(h,[6,3],16);   // → ↓ basta
  const hcf=motion(h,[4,1,2,3,6],46)||motion(h,[4,2,6],42),hcb=motion(h,[6,3,2,1,4],46)||motion(h,[6,2,4],42);
  const qcf=motion(h,[2,3,6],40)||motion(h,[2,6],32)||touchy&&motion(h,[2,3],26)&&d===3,qcb=motion(h,[2,1,4],40)||motion(h,[2,4],32)||touchy&&motion(h,[2,1],26)&&d===1;
  const add=(L,lv)=>{const t=L.find(x=>f.c.specials&&f.c.specials[x]&&(x!=='dive'||airborne(f)));if(t)want.push(t+lv)};   // la prima speciale che il personaggio ha
  if(P){const lv=LV(exP,lvlP);
    if(dp) add(['rising','rush'],lv);
    if(hcf) add(['grab'],lv);
    if(qcf) add(['fireball','rush','rising'],lv);
    if(qcb||hcb) add(['counter','rush','fireball'],lv);
  }
  if(K){const lv=LV(exK,lvlK);
    if(airborne(f)&&qcf) add(['dive'],lv);
    if(dp) add(['rising'],lv);
    if(qcf&&!airborne(f)) add(['rush','fireball'],lv);
    if(qcb||hcb) add(['rush','counter','fireball'],lv);
  }
  // presa: PL+CL insieme (come in SF) oppure avanti/indietro + pugno forte, da vicino
  const throwable=zNear(f,o)&&!airborne(f)&&dist(f,o)<(95+40)*f.sz&&!airborne(o)&&!['hitstun','blockstun','knockdown','wakeup','thrown'].includes(o.state);
  if(both('LP','LK')&&(neutral(f)||f.state==='attack'&&f.t<4&&!f.contact)){ if(throwable){f.state='idle';want.push('throw')} }
  // presa normale: avanti/indietro + pugno forte da vicino
  if(p.HP&&(d===6||d===4)&&!airborne(f)&&dist(f,o)<(95+40)*f.sz&&!airborne(o)&&!['hitstun','blockstun','knockdown','wakeup','thrown'].includes(o.state)&&neutral(f))want.push('throw');
  // tecniche: avanti + calcio forte / indietro + calcio forte (a terra)
  const teBtn=f.side===0&&f.control==='human'&&typeof window!=='undefined'&&window.TECH_TAP!=null&&G.frame-window.TECH_TAP<10;
  if(p.HK&&!airborne(f)&&TECH[f.c.id]){const fw=d===6||teBtn&&!DIRS_BACK.includes(d),bk=d===4||teBtn&&DIRS_BACK.includes(d);if(fw)want.push('techA');else if(bk)want.push('techB');if(teBtn)window.TECH_TAP=null}
  // super salto dopo il launcher
  if(isUp(d)&&f.state==='attack'&&f.move.launch&&f.hasHit)want.push('superjump');
  // normali
  const air=airborne(f)||f.state==='prejump', cr=isDown(d)&&!air;
  const pre=air?'j':cr?'c':'';
  for(const b of ['HK','HP','LK','LP'])if(p[b])want.push(pre+b);
  for(const a of want){ if(tryAction(f,o,a)){ for(const b of ['LP','HP','LK','HK','SP','SU','AU','TA','DR','DG'])p[b]=0; return; } }
  c.shortcut=false;
  // salti e scatti
  if(['idle','walk','crouch'].includes(f.state)){
    if(isUp(d)&&!isUp(f.prevDir)) tryAction(f,o,'jump'+d);
    else if(d===6&&f.prevDir===5){ if(G.frame-f.lastTap[6]<16&&f.tapClean[6])tryAction(f,o,'dashF'); f.lastTap[6]=G.frame;f.tapClean[6]=true }
    else if(d===4&&f.prevDir===5){ if(G.frame-f.lastTap[4]<16&&f.tapClean[4])tryAction(f,o,'dashB'); f.lastTap[4]=G.frame;f.tapClean[4]=true }
    // un tocco vale per lo scatto solo se è avanti/indietro puro, seguito dal neutro
    if(d!==6&&d!==5)f.tapClean[6]=false; if(d!==4&&d!==5)f.tapClean[4]=false;
    else if(isUp(d)&&f.state!=='prejump') tryAction(f,o,'jump'+d);
  }
}

// ------------------------------------------------------------
//  Aggiornamento di un lottatore (1 frame)
// ------------------------------------------------------------
function updateFighter(f,o){
  G.curZ=f.z||0;
  f.t++;
  if(f.invuln>0)f.invuln--;if(f.dodgeCd>0)f.dodgeCd--;
  if(f.flash>0)f.flash--;
  if(f.vis.squash>0)f.vis.squash--; else if(f.vis.squash<0)f.vis.squash++;
  if(f.vis.turn>0)f.vis.turn--;
  if(f.vis.hit>0)f.vis.hit--;
  if(f.aura>0&&--f.aura===0)emit('auraEnd',{who:f.side});
  if(!['hitstun','launched','knockdown','dizzy'].includes(f.state)&&++f.dzT>90&&f.dz>0)f.dz=Math.max(0,f.dz-5);
  // memoria direzioni per le mezzelune
  f.hist.push(f.cmd.dir); if(f.hist.length>96)f.hist.shift();
  driveStep(f);

  // azione: umano o CPU
  if(f.control==='cpu'){ if(f.cmd.action){const a=f.cmd.action;f.cmd.action=null;tryAction(f,o,a)} }
  else readHuman(f,o);

  const d=f.cmd.dir;
  if(DIRS_BACK.includes(d)){f.backT=G.frame;f.backDir=d}
  switch(f.state){
    case 'idle':case 'walk':case 'crouch':{
      f.crouching=isDown(d);
      const threat=incomingThreat(o,f);
      if(f.crouching){f.state='crouch';f.vx=0}
      else if(d===6){f.state='walk';f.vx=f.face*f.c.walkF*(f.aura>0?1.25:1);if(G.frame%13===0)stepDust(f)}
      else if(d===4){ if(threat){f.state='idle';f.vx=0;f.guardPose=true} else {f.state='walk';f.vx=-f.face*f.c.walkB*1.2/*passi indietro più svelti*/;if(G.frame%14===0)stepDust(f)} }
      else {f.state='idle';f.vx=0}
      if(G.ring&&f.cmd.zdir&&!f.crouching){f.z=clamp((f.z||0)+f.cmd.zdir*f.c.walkF*.8,0,ZDEPTH);if(f.state==='idle')f.state='walk'}
      f.guardPose=threat&&holdingBack(f);
      break}
    case 'prejump': f.crouching=false; if(f.t>=4){launchJump(f);addDust(f.x,FLOOR,.7)} break;
    case 'air': break;
    case 'land': if(f.t>=4){f.state='idle'} break;
    case 'dodge': f.vx*=.82; if(f.t===2&&f.afterimg)f.afterimg.push({x:f.x,y:f.y,pose:POSE.backA,face:f.face}); if(f.t>=22){f.state='idle';f.vx=0} break;
    case 'dash': if(f.t===1||f.t===7)addDust(f.x,FLOOR,.6);if(f.t%2===0)f.afterimg.push({x:f.x,y:f.y,pose:f.dashDir>0?POSE.walkA:POSE.backA,face:f.face,rush:!!f.rush}); f.vx*=f.rush?.94:.84; if(f.t>=(f.rush?20:f.dashDir>0?13:15)){f.state='idle';f.vx=0;f.rush=false} break;
    case 'attack': updateAttack(f,o); break;
    case 'hitstun': case 'blockstun':
      if(f.state==='blockstun')f.crouching=isDown(d);
      f.stun--; if(f.stun<=0){if(f.state==='hitstun'&&dizzyCheck(f))break;f.state=f.crouching?'crouch':'idle';f.combo=0;f.juggle=0}
      break;
    case 'launched': if(f.t>200&&!f.out){f.y=FLOOR;f.vy=0;f.state='knockdown';f.t=0;f.rot=0} break;
    case 'knockdown':{
      f.vx*=.86;if(Math.abs(f.vx)>1&&G.frame%3===0)addDust(f.x,FLOOR,.35);
      if(f.t<12&&!f.hardKD&&!f.quickRise){
        const want=f.control==='cpu'?(f.t===6&&Math.random()<DIFFICULTY[G.difficulty].block*.7):Object.values(f.cmd.press).some(v=>v>0);
        if(want){f.quickRise=true;addText('RIALZATA',f.x,f.y-150,'#cfd6e6')}
      }
      const lie=f.quickRise?18:f.hardKD?48:36;
      if(f.t>=(f.hp<=0?9999:lie)){f.state='wakeup';f.t=0;f.invuln=16;f.rolled=!!f.quickRise;f.quickRise=false;f.hardKD=false}
      break}
    case 'wakeup': if(f.t>=14){if(dizzyCheck(f))break;f.state='idle';f.combo=0;f.juggle=0} break;
    case 'powerup': f.vx=0; if(f.t>=22){f.state='idle';f.t=0} break;
    case 'taunt': f.vx=0; if(f.t===38){f.meter=Math.min(3000,f.meter+300);emit('sfx',{name:'crowd',rate:1.2,vol:.4})} if(f.t>=62){f.state='idle';f.t=0} break;
    case 'dizzy':{
      f.vx=0;
      if(f.control!=='cpu'){const pr=Object.values(f.cmd.press).some(v=>v>0);if(pr&&!f.mashHeld)f.mash+=5;f.mashHeld=pr;if(f.cmd.dir!==f.prevDir)f.mash+=2}
      if(f.t+f.mash>=110){f.state='idle';f.t=0}
      break}
    case 'throwing': updateThrow(f,o); break;
    case 'thrown':
      // presa interrotta (chi afferrava è stato colpito o ha smesso): liberalo invece di lasciarlo bloccato
      if((o&&o.state!=='throwing'&&o.state!=='superRush')||f.t>70){f.state='launched';f.t=0;f.vy=-6;f.vx=0;f.rot=0;f.y=Math.min(f.y,FLOOR-2);f.bounced=true}
      break;
    case 'superRush': updateSuperRush(f,o); break;
    case 'win': case 'ko': f.vx*=.8; break;
  }
  if(['idle','walk','crouch','attack','air','prejump','dash','land'].includes(f.state)){f.combo=0;f.juggle=0}

  // fisica
  if(f.push){f.x+=f.push;f.push*=.8;if(Math.abs(f.push)<.3)f.push=0}
  if(f.state!=='thrown'){
    f.x+=f.vx;
    if(f.y<FLOOR||f.vy<0||f.out){  // anche mezzo pixel sopra il suolo: deve ricadere (prima restava sospeso e scivolava)
      f.y+=f.vy;f.vy+=f.state==='launched'?.78:GRAV;
      if(f.y>=FLOOR&&!f.out){ f.y=FLOOR;land(f,o) }
    }
  }
  if(f.afterimg.length&&(G.frame%2===0))f.afterimg.shift();
}
function land(f,o){
  const vy=f.vy; f.vy=0;
  if(f.state==='launched'&&!f.bounced&&vy>5){
    // primo impatto: rimbalzo a terra
    f.bounced=true;f.vy=-Math.min(7,vy*.38);f.vx*=.55;f.y=FLOOR-1;f.t=0;
    G.shake=Math.max(G.shake,7);G.hitstop=Math.max(G.hitstop,4);emit('sfx',{name:'body',rate:.55,vol:1});emit('sfx',{name:'heavy',rate:.5,vol:.5});
    addDust(f.x,FLOOR,1.6);return;
  } else if(f.state==='launched'){
    // secondo impatto: scivola e resta a terra
    f.state='knockdown';f.t=0;f.vx*=.9;f.invuln=40;f.bounced=false;G.shake=Math.max(G.shake,3);emit('floor',{x:f.x,z:f.z||0});emit('sfx',{name:'fall',rate:1,vol:.75});
    addDust(f.x,FLOOR,1);
  } else if(f.state==='attack'&&f.move.air){
    f.state='land';f.t=0;f.vx=0;f.move=null;
  } else if(f.state==='attack'&&f.move.rise){
    f.state='land';f.t=-f.move.rc+4;f.vx=0;
  } else if(f.state==='air'||f.state==='prejump'){
    f.state='land';f.t=0;f.vx=0;f.vis.squash=5;addDust(f.x,FLOOR,.6);emit('sfx',{name:'land',rate:1,vol:.5});
  } else if(f.state==='hitstun'){ f.vx=0 }
  else if(f.state==='ko'){}
  f.superJump=false;
}
function incomingThreat(o,f){
  // ci si ferma in guardia solo se il colpo sta davvero per arrivare (vicino), altrimenti si continua a indietreggiare
  if(o.state==='attack'&&o.t>=o.move.su-6&&o.t<o.move.su+(o.move.ac||0)+2&&dist(o,f)<215*o.sz)return true;
  return G.proj.some(p=>p.owner===o&&Math.abs(p.x-f.x)<170&&Math.sign(p.vx)===Math.sign(f.x-p.x));
}

function updateAttack(f,o){
  const m=f.move,t=f.t;
  // spostamento in avanti durante i frame attivi
  if(m.move&&t>=m.su&&t<m.su+m.ac){f.vx=f.face*m.move;if(m.afterimg)f.afterimg.push({x:f.x,y:f.y,pose:m.pose,face:f.face})}
  else if(m.move&&t>=m.su+m.ac)f.vx*=.75;
  if(m.step&&t<m.su&&!airborne(f))f.x+=f.face*m.step*f.sz/m.su;
  if(m.rise&&t===m.su){f.vy=m.rise;f.vx=f.face*m.riseVx;f.y=FLOOR-1}
  if(m.dive&&t===m.su){f.vy=11.5;f.vx=f.face*8.5}
  if(m.spawn&&t===m.spawn)spawnProjectile(f,m);
  if(m.tech&&t===m.su){
    if(m.quake){G.shake=Math.max(G.shake,14);addDust(f.x+f.face*130*f.sz,FLOOR,2.4);G.shock={x:f.x+f.face*130*f.sz,t:0,col:f.c.color}}
    if(m.bolt){G.flash=Math.max(G.flash,3);emit('sfx',{name:'super',rate:1.5,vol:.5})}
    emit('sfx',{name:'whoosh',rate:.7,vol:.8});
  }
  if(m.wave&&t===m.su){G.shake=14;emit('sfx',{name:'super',rate:.7})}
  const total=m.su+m.ac+m.rc;
  if(m.rise&&airborne(f))return; // atterra prima di finire
  if(m.dive&&airborne(f))return;
  if(t>=total){
    if(airborne(f)){f.state='air'}
    else {f.state=isDown(f.cmd.dir)?'crouch':'idle';f.vx=0}
    f.move=null;f.armor=0;
  }
}

function activeBox(f){
  if(f.state!=='attack')return null;
  const m=f.move; if(!m.box)return null;
  if(f.t<m.su||f.t>=m.su+m.ac)return null;
  if(f.hasHit&&!(m.multi&&f.hitsDone<m.multi&&f.t-f.lastHitT>=m.rehit))return null;
  return worldBox(f,m.box);
}

// ------------------------------------------------------------
//  Colpi
// ------------------------------------------------------------
// guardia facile: su telefono e in Facile/Normale tenere indietro para sia alti che bassi
function easyGuard(d){return d.control==='human'&&((typeof document!=='undefined'&&document.body&&document.body.classList.contains('touch'))||!['expert','master'].includes(typeof APP!=='undefined'?APP.diff:G.difficulty))}
function canBlock(d,level){
  // guardia in aria (come in Alpha/Marvel): tenendo indietro durante il salto si para tutto tranne le prese
  const airOk=d.control==='human'&&airborne(d)&&(d.state==='air'||d.state==='blockstun')&&level!=='throw';
  const okState=airOk||['idle','walk','crouch','blockstun','land','taunt'].includes(d.state)||(d.state==='dash'&&d.dashDir<0)||(d.state==='wakeup'&&d.t>=8)||(d.state==='prejump'&&d.t<3);
  if(!okState)return false;
  if(airborne(d)&&!airOk)return false;
  let dir=d.cmd.dir;
  // tolleranza: indietro premuto negli ultimi 9 fotogrammi vale ancora
  if(!DIRS_BACK.includes(dir)&&d.control==='human'&&G.frame-(d.backT??-99)<=9)dir=d.backDir||4;
  if(airOk)return DIRS_BACK.includes(dir)||[7].includes(dir);
  if(!DIRS_BACK.includes(dir))return false;
  if(level==='throw')return false;
  if(easyGuard(d))return true;
  if(level==='low')return dir===1;
  if(level==='high')return dir===4||dir===7;
  return true;
}
function checkHits(){
  const act=G.fighters.filter(f=>!f.out), res=[];
  for(const x of act){
    const box=activeBox(x); if(!box)continue;
    for(const y of act){ if(y===x||!zNear(x,y))continue;
      const hurts=hurtboxes(y); const hb=hurts.find(h=>overlap(box,h)); if(!hb)continue;
      res.push([x,y,box,hb,x.move]); break;
    }
  }
  // CLASH: due colpi normali che si prendono a vicenda nello stesso istante
  for(const r1 of res)for(const r2 of res){
    if(r1===r2||r1[1]!==r2[0]||r2[1]!==r1[0]||r1.done||r2.done)continue;
    if(![r1,r2].every(r=>r[4]&&r[4].kind==='normal'&&r[4].level!=='throw'))continue;
    r1.done=r2.done=true;
    for(const [x] of [r1,r2]){x.hasHit=true;x.contact=false;x.push=-x.face*11}
    const px=(r1[0].x+r2[0].x)/2,py=(r1[2].y+r2[2].y)/2;
    G.hitstop=14;G.shake=Math.max(G.shake,8);G.flash=Math.max(G.flash,4);
    addSpark(px,py,'super');addText('CLASH!',px,py-80,'#9fe8ff');
    emit('sfx',{name:'block',rate:.6,vol:1});emit('sfx',{name:'heavy',rate:1.4,vol:.7});
  }
  for(const [x,y,box,hb,mv,done] of res.map(r=>[...r,r.done])){ if(mv&&!done)resolveHit(x,y,mv,box,hb) }
}
function contactPoint(box,hb){
  const x0=Math.max(box.x,hb.x),x1=Math.min(box.x+box.w,hb.x+hb.w),y0=Math.max(box.y,hb.y),y1=Math.min(box.y+box.h,hb.y+hb.h);
  return {x:(x0+x1)/2,y:(y0+y1)/2};
}
function resolveHit(a,d,m,box,hb,fromProj){
  G.curZ=d.z||0;
  const pt=contactPoint(box,hb);
  if(m.level==='throw'){
    if(airborne(d)||['hitstun','blockstun','knockdown','wakeup','thrown','launched'].includes(d.state)||d.state==='prejump')return;
    if(d.state==='attack'&&d.move.level==='throw'&&!m.command){ // presa contro presa: si annullano
      a.push=-a.face*10;d.push=-d.face*10;a.state='idle';d.state='idle';emit('sfx',{name:'block'});addSpark(pt.x,pt.y,'block');return}
    startThrow(a,d,m);return;
  }
  if(d.state==='attack'&&d.move&&d.move.counter&&d.t>=d.move.su&&d.t<d.move.su+d.move.ac&&!fromProj&&!m.super&&m.level!=='throw'){
    a.hasHit=true;
    const sp=d.move.tech?{name:d.move.name,dmg:d.move.dmg}:d.c.specials.counter,tA=d.move.tech?{techSet:d.move.techSet,act:3}:{};
    G.hitstop=12;G.flash=6;addSpark(pt.x,pt.y,'armor');addText('CONTRO!',d.x,d.y-d.c.h-30,d.c.color);emit('sfx',{name:'block',rate:.6,vol:1});
    startMove(d,{key:'counterHit',kind:'special',special:true,name:sp.name,su:1,ac:4,rc:22,pose:POSE.strong,wind:POSE.block,lunge:30,dmg:sp.dmg,
      hs:0,bs:18,box:{x:0,y:-320,w:190,h:220},level:'mid',heavy:true,knockdown:true,stop:16,push:16,sfx:'heavy',...tA});
    d.invuln=8;return;
  }
  if(tryParry(a,d,m,pt,fromProj))return;
  if((m.special||m.super||m.drive||fromProj||a.c.id==='blueace')&&!canBlock(d,m.level)){G.sigFx=G.sigFx||[];if(G.sigFx.length<6)G.sigFx.push({id:a.c.id,x:pt.x,y:pt.y,t:0,life:m.super?40:26,size:m.super?380:m.drive?300:230,rot:(Math.random()-.5)*.4})}
  if(!fromProj){a.hasHit=true;a.contact=true;a.lastHitT=a.t;a.hitsDone++}
  // armatura (assorbe un colpo)
  if(d.armor>0&&!m.super&&!fromProj?.super){d.armor--;d.flash=6;G.hitstop=8;emit('sfx',{name:'block',rate:.7});addSpark(pt.x,pt.y,'armor');d.hp-=Math.round(m.dmg*.5);d.red=d.red;return}
  const lastOfMulti=m.multi&&a.hitsDone>=m.multi;
  if(canBlock(d,m.level)){
    d.state='blockstun';d.stun=(m.bs||12)+(d.burnout?4:0)+(a.rushT>0&&m.kind==='normal'?4:0);d.t=0;
    if(m.drive){ // il Drive Impact sfonda: in burnout o contro il muro la guardia si rompe
      const wall=G.ring?false:d.x<52+120||d.x>STAGE_W-52-120;
      if(d.burnout||wall){d.state='hitstun';d.stun=44;d.dz+=200;d.dzT=0;G.hitstop=Math.max(G.hitstop,24);G.shake=Math.max(G.shake,14);G.flash=Math.max(G.flash,6);
        addText(wall?'MURO! GUARDIA ROTTA':'GUARDIA ROTTA!',d.x,d.y-d.c.h-40,'#5dff9e');addSpark(pt.x,pt.y,'super');emit('sfx',{name:'explode',rate:.8,vol:.9});emit('drive',{who:a.side,kind:'crush'});pushApart(a,d,6);return}
      if(!d.burnout)driveUse(d,80)}
    const chip=m.special||fromProj?Math.round(m.dmg*.15):d.burnout?Math.round(m.dmg*.1):0;
    if(chip){d.hp=Math.max(G.training?1:0,d.hp-chip); if(d.hp<=0)return koHit(a,d,pt,m)}
    pushApart(a,d,(m.push||8)*1.1);if(m.heavy)addDust(d.x-a.face*30,FLOOR,.5);
    if(!fromProj&&!airborne(a)){const corner=!G.ring&&(d.x<52+140||d.x>STAGE_W-52-140);a.push=(a.push||0)-a.face*((m.heavy?6:3.5)+(corner?5:0))}
    a.meter=Math.min(3000,a.meter+(m.dmg*.25|0));d.meter=Math.min(3000,d.meter+(m.dmg*.45|0));if(!m.drive&&!d.burnout)d.drive=Math.min(DRIVE_MAX,d.drive+12);d.guardFx=14;
    G.hitstop=Math.max(G.hitstop,Math.round((m.stop||8)*.8));
    addSpark(pt.x,pt.y,'block');emit('sfx',{name:'block',rate:m.heavy?.85:1.1});
    return;
  }
  // colpo andato a segno
  d.lastHitBy=a;
  const counter=d.state==='attack'&&d.t<d.move.su+(d.move.ac||0);
  const punish=!counter&&d.combo===0&&((d.state==='attack'&&d.move&&d.t>=d.move.su+(d.move.ac||0)&&d.move.rc>=14)||(d.state==='land'&&d.t<0));
  if(airborne(d)||d.state==='launched'){ if(d.juggle>=9)return; d.juggle++ }
  d.combo++;
  const n=d.combo, scale=n<=2?1:Math.max(.3,1-(n-2)*.12);
  let dmg=Math.round(m.dmg*a.c.dmg*scale*(counter?1.2:punish?1.15:1)*(a.cmd.shortcut&&m.special&&!m.super?.85:1)*(a.aura>0?1.3:1)*(G.difficulty==='master'&&a.control==='cpu'?1.2:1));
  d.hp-=dmg; d.comboDmg=(n===1?0:d.comboDmg)+dmg; d.redDelay=40; d.flash=5;
  if(d.state!=='dizzy'){d.dz+=dmg;d.dzT=0}
  d.vis.hit=10;d.vis.hitK=m.super?1:m.heavy?.85:.45;d.vis.gut=!!(m.box&&m.box.y>-235)||m.level==='low';
  a.meter=Math.min(3000,a.meter+(m.super?0:Math.round(dmg*1.1)));d.meter=Math.min(3000,d.meter+Math.round(dmg*.6));
  G.hitstop=Math.max(G.hitstop,Math.round((m.stop||8)*1.1)+(counter?4:punish?5:0)+(m.heavy?1:0));if((counter||punish)&&m.heavy&&!m.super)G.slowmo=Math.max(G.slowmo||0,6);if(m.heavy||m.special||counter||punish){G.impact={x:pt.x,y:pt.y,t:0,big:!!(counter||punish||m.special),col:a.c.id==='blueace'?'#ffd23a':a.c.color};if(!d.y||d.y>=FLOOR-4)G.shock={x:d.x,t:0,col:a.c.color}}
  if(m.heavy)G.shake=Math.max(G.shake,m.super?10:5);
  addSpark(pt.x,pt.y,m.super||a.c.id==='blueace'?'super':m.heavy?'heavy':'light');
  emit('sfx',{name:m.sfx==='glove'?'glove':m.heavy?'heavy':'body',rate:.9+Math.random()*.2,vol:m.heavy?1:.8});
  if(counter){addText('COUNTER!',d.x,d.y-d.c.h-40,'#ff4d6d');emit('sfx',{name:'heavy',rate:1.3,vol:.6})}
  if(punish){addText('PUNISH!',d.x,d.y-d.c.h-40,'#ff9b3d');emit('sfx',{name:'crowd',rate:1.35,vol:.35});G.shake=Math.max(G.shake,6)}
  emit('hit',{who:a.side,n,reversal:!fromProj&&a.revId===a.atkId&&n===1,key:m.key||'proj',assist:!!(fromProj&&fromProj.assist),special:!!(m.special&&!m.super),super:!!m.super,air:!!m.air||(m.key||'').startsWith('j'),x:pt.x,y:pt.y,heavy:!!m.heavy,counter:!!counter,punish:!!punish,face:a.face,col:a.c.color,z:G.curZ||0});
  if(n>=2)emit('combo',{who:a.side,n,dmg:d.comboDmg});
  if(d.hp<=0&&!G.training)return koHit(a,d,pt,m);
  if(G.training&&d.hp<=0)d.hp=1;
  d.armor=0;
  const toAir=airborne(d)||d.state==='launched';
  if(m.launch||toAir||m.knockdown&&(!m.multi||lastOfMulti)||(m.knockdownLast&&lastOfMulti)||m.airFinisher&&toAir){
    d.state='launched';d.t=0;d.move=null;d.bounced=false;
    if(m.launch){d.vy=-17.5;d.vx=a.face*1.2;d.y=Math.min(d.y,FLOOR-2)}
    else if(m.airFinisher&&a.superJump){d.vy=14;d.vx=a.face*3}
    else if(toAir){d.vy=Math.min(d.vy,-6.5);d.vx=a.face*2.2}
    else if(m.launchLast&&lastOfMulti){d.vy=-15;d.vx=a.face*4}
    else if(m.level==='low'){d.vy=-5;d.vx=a.face*2.5;d.y=Math.min(d.y,FLOOR-2)} // spazzata: inciampa
    else {d.vy=-9.5;d.vx=a.face*4.2;d.y=Math.min(d.y,FLOOR-2)}
    if(a.superJump&&airborne(a)&&!m.airFinisher){a.vy=Math.min(a.vy,-3.2)} // resta in aria per proseguire la combo
  } else {
    d.state='hitstun';d.t=0;d.move=null;d.stun=(m.hs||16)+(counter?3:0)+(a.rushT>0&&m.kind==='normal'?4:0);d.vx=0;if(a.rushT>0&&m.kind==='normal')a.rushT=0;
    d.jitter=G.hitstop;
    pushApart(a,d,m.push||8);
  }
  if(m.dive){a.vy=-9;a.vx=-a.face*2.5;a.state='air';a.move=null}
  if(m.superRush&&!fromProj){startSuperRush(a,d)}
}
function dizzyCheck(f){
  if(G.training||G.rumble||f.dizzyUsed||f.hp<=0||f.dz<f.c.hp*.3)return false;
  f.state='dizzy';f.t=0;f.dizzyUsed=true;f.dz=0;f.vx=0;f.combo=0;f.juggle=0;f.mash=0;
  emit('dizzy',{who:f.side,x:f.x,y:f.y-f.c.h});return true;
}
function pushApart(a,d,amt){
  // chi subisce scivola indietro; contro il muro respinge l'attaccante
  const B=bounds();
  const atWall=(a.face>0&&d.x>=B.hi-4)||(a.face<0&&d.x<=B.lo+4);
  if(G.rumble&&atWall){ropeBounce(d,a.face,amt);return}
  if(atWall&&!airborne(a))a.push=-a.face*amt; else d.push=a.face*amt;
  if(atWall&&amt>=8&&!d.wallHit){d.wallHit=true;emit('wall',{x:d.x+a.face*40,y:d.y-d.c.h*.5,dir:a.face,big:amt>=13})}
}
function koHit(a,d,pt,m){
  if(G.rumble){addSpark(pt.x,pt.y,'super');return rumbleEliminate(d,a,a.face||1,'ko')}
  d.hp=0;d.state='launched';d.vy=-13;d.vx=a.face*5;d.y=Math.min(d.y,FLOOR-2);d.t=0;d.move=null;
  G.slowmo=90;G.hitstop=22;G.shake=16;G.flash=10;G.koFx={t:0,x:d.x,y:d.y-d.c.h*.55};
  addSpark(pt.x,pt.y,'super');emit('ko',{winner:a,loser:d,super:!!(m&&m.super)});
}

// ------------------------------------------------------------
//  Tecniche (2 per personaggio, ispirate ai picchiaduro 3D): → + CF e ← + CF
//  f: fotogrammi del set (6 pose): act = posa del colpo, acts = pose in sequenza nei colpi multipli
// ------------------------------------------------------------
const TECH={
 fonzie:{A:{name:'MEZZALUNA DI SABBIA',su:12,ac:4,rc:20,dmg:105,box:{x:10,y:-380,w:190,h:150},level:'high',knockdown:true,act:3,step:30},
         B:{name:'RAFFICA DEL GABBIANO',su:8,ac:18,rc:18,dmg:42,box:{x:10,y:-260,w:180,h:230},multi:3,rehit:6,acts:[1,2,3],step:20,lastKD:true}},
 pask:{A:{name:'GIRANDOLA DEL DJ',grab:'spin',dmg:150,su:7,ac:3,rc:36,box:{x:0,y:-300,w:130,h:260}},
       B:{name:'SUPLEX DA CONSOLLE',grab:'suplex',dmg:175,su:9,ac:3,rc:40,box:{x:0,y:-300,w:120,h:260}}},
 presidente:{A:{name:'PUGNO PRESIDENZIALE',su:22,ac:4,rc:24,dmg:150,box:{x:20,y:-300,w:190,h:130},level:'mid',knockdown:true,act:3,step:34,armor:1,wall:true},
             B:{name:'SPALLATA DI STATO',su:12,ac:16,rc:22,dmg:115,box:{x:20,y:-300,w:150,h:240},move:10,act:3,armor:1,knockdown:true}},
 mamba:{A:{name:'SCIVOLATA VELENOSA',su:9,ac:14,rc:20,dmg:85,box:{x:30,y:-110,w:190,h:110},level:'low',move:11,act:3,knockdown:true},
        B:{name:'CODA DI SERPENTE',su:14,ac:5,rc:24,dmg:110,box:{x:0,y:-420,w:200,h:260},level:'high',act:3,knockdown:true,step:24}},
 ironhand:{A:{name:'MONTANTE DI FERRO',su:9,ac:5,rc:26,dmg:110,box:{x:0,y:-440,w:140,h:330},act:3,launch:true,invulnTo:8,antiAir:true},
           B:{name:'GANCIO A VALANGA',su:11,ac:4,rc:20,dmg:95,box:{x:20,y:-330,w:180,h:140},act:3,step:46,knockdown:true}},
 showbird:{A:{name:'CAPRIOLA DEL FENICOTTERO',su:6,ac:10,rc:22,dmg:105,box:{x:-10,y:-470,w:170,h:330},act:3,rise:-15,riseVx:1.5,antiAir:true,invulnTo:7,knockdown:true},
           B:{name:'VITE VOLANTE',su:9,ac:14,rc:20,dmg:100,box:{x:20,y:-330,w:190,h:180},act:3,move:13,hop:true,knockdown:true}},
 titanico:{A:{name:'SOLLEVAMENTO TITANICO',grab:'lift',dmg:170,su:8,ac:3,rc:42,box:{x:0,y:-300,w:130,h:260}},
           B:{name:'TERREMOTO',grab:'slam',dmg:185,su:10,ac:3,rc:44,box:{x:0,y:-300,w:120,h:260}}},
 cris:{A:{name:'DOPPIO LAMPO',su:7,ac:14,rc:18,dmg:55,box:{x:20,y:-320,w:170,h:150},multi:2,rehit:7,acts:[2,3],move:12,lastKD:true},
       B:{name:'SPAZZATA RAPIDA',su:7,ac:5,rc:22,dmg:70,box:{x:30,y:-90,w:220,h:90},level:'low',act:3,knockdown:true}},
 re:{A:{name:'LEVA DEL SOVRANO',grab:'arm',dmg:150,su:6,ac:3,rc:36,box:{x:0,y:-300,w:140,h:260}},
     B:{name:'PRESA DELLA CORONA',grab:'choke',dmg:165,su:8,ac:3,rc:38,box:{x:0,y:-330,w:140,h:290}}},
 mirko:{A:{name:'VENTAGLIO DEL SOLE',su:12,ac:4,rc:20,dmg:100,box:{x:10,y:-390,w:200,h:170},level:'high',act:3,knockdown:true},
        B:{name:'GOMITO DI SABBIA',su:9,ac:4,rc:18,dmg:85,box:{x:20,y:-330,w:150,h:140},act:3,step:44}},
 principe:{A:{name:'PARATA DEL PRINCIPE',counter:true,su:3,ac:24,rc:16,dmg:130,act:1},
           B:{name:'RUOTA REALE',su:12,ac:6,rc:22,dmg:105,box:{x:0,y:-440,w:210,h:300},level:'high',act:3,step:40,knockdown:true}},
 bagheer:{A:{name:'BALZO DELLA PANTERA',grab:'takedown',dmg:155,su:8,ac:12,rc:34,box:{x:0,y:-320,w:140,h:300},move:13,hopGrab:true},
          B:{name:'ARTIGLI E GINOCCHIA',grab:'knees',dmg:160,su:6,ac:3,rc:36,box:{x:0,y:-300,w:130,h:260}}},
 coach:{A:{name:'CARICA DEL COACH',su:12,ac:18,rc:22,dmg:120,box:{x:20,y:-320,w:160,h:250},move:12,act:3,armor:2,knockdown:true},
        B:{name:'MARTELLO DOPPIO',su:16,ac:5,rc:26,dmg:135,box:{x:20,y:-420,w:180,h:420},level:'high',act:3,knockdown:true,quake:true}},
 stallion:{A:{name:'RAFFICA TRICOLORE',su:8,ac:22,rc:18,dmg:34,box:{x:20,y:-330,w:190,h:150},multi:4,rehit:5,acts:[1,2,3,4],step:26,lastKD:true},
          B:{name:'CALCIO DEL COLOSSO',su:9,ac:16,rc:20,dmg:52,box:{x:20,y:-330,w:200,h:300},multi:2,rehit:8,acts:[2,3,4],step:20,lastKD:true}},
 marco:{A:{name:'BALZO FELINO',su:10,ac:10,rc:22,dmg:110,box:{x:20,y:-330,w:190,h:220},act:3,move:12,hop:true,level:'high',knockdown:true},
        B:{name:'ARTIGLIO ROTANTE',su:10,ac:6,rc:20,dmg:105,box:{x:10,y:-380,w:210,h:200},act:3,hop:true,step:28,knockdown:true}},
 matteo:{A:{name:'PRESA DEL BAIOKKO',grab:'takedown',dmg:155,su:7,ac:10,rc:34,box:{x:0,y:-320,w:140,h:300},move:10},
        B:{name:'LEVA DELLA TIGRE',grab:'arm',dmg:165,su:6,ac:3,rc:36,box:{x:0,y:-300,w:130,h:260}}},
 dante:{A:{name:'GOMITATA SOLARE',su:7,ac:6,rc:18,dmg:100,box:{x:10,y:-360,w:170,h:200},act:2,step:30,level:'high',knockdown:true},
        B:{name:'PALMI DI DIO',su:12,ac:8,rc:22,dmg:125,box:{x:20,y:-360,w:210,h:280},act:3,step:34,knockdown:true,armor:1}},
 blueace:{A:{name:'MONTANTE FULMINANTE',su:10,ac:5,rc:24,dmg:125,box:{x:0,y:-460,w:150,h:360},act:3,launch:true,invulnTo:9,antiAir:true,bolt:true},
          B:{name:'MULINELLO AZZURRO',su:11,ac:5,rc:20,dmg:110,box:{x:10,y:-390,w:210,h:180},level:'high',act:3,knockdown:true,step:26}},
};
const SUPER_T=76,SUPER_EYES=24;   // durata dello stacco del super: prima gli occhi, poi la scena col mostro
function techMove(f,which){
  const T=TECH[f.c.id]&&TECH[f.c.id][which]; if(!T)return null;
  const set='t'+which; if(typeof ANIM!=='undefined'&&ANIM[f.c.id]&&!ANIM[f.c.id][set])return null;
  const m={key:set,kind:'special',special:true,tech:which,techSet:set,type:'tech',lvl:1,name:T.name,rank:5,level:T.level||'mid',sfx:'heavy',heavy:true,stop:13,
    su:T.su,ac:T.ac,rc:T.rc,dmg:T.dmg,hs:20,bs:14,box:T.box,lunge:T.step||0,pose:POSE.strong,wind:POSE.wind,push:12};
  for(const k of ['multi','rehit','move','armor','invulnTo','launch','knockdown','antiAir','counter','rise','riseVx','act','acts','quake','bolt','hop','wall'])if(T[k]!==undefined)m[k]=T[k];
  if(T.lastKD)m.knockdownLast=true;
  if(T.grab){m.level='throw';m.command=true;m.grabPath=T.grab;m.act=1;m.hs=0;m.bs=0;m.stop=16;m.rc=(m.rc||36)+16;m.dmg=Math.round(m.dmg*.9);if(T.hopGrab)m.hopGrab=true}
  if(T.counter){m.box=null;m.noLimb=true}
  if(m.rise){m.multi=1}
  return m;
}
// Prese delle tecniche: dove sta l'avversario (avanti dx, su dy, rotazione) mentre si avanza da 0 a 1
const GRAB_T={spin:58,suplex:56,lift:60,slam:60,takedown:40,knees:54,arm:46,choke:52};
function techThrow(a,d,m){
  const T=GRAB_T[m.grabPath]||50,k=Math.min(1,a.t/T),s=a.sz,h=a.c.h,face=a.face,path=m.grabPath;
  let dx=95,dy=0,rot=0,hitAt=[.72],end=null;
  if(path==='spin'){const an=Math.min(1,k/.75)*Math.PI*3;dx=95*Math.cos(an);dy=40+30*Math.sin(an*.5);rot=-face*.5;d.drawBehind=Math.sin(an)<0;
    hitAt=[.78];end={vx:13,vy:-9,x:110}}
  else if(path==='suplex'){const th=Math.min(1,k/.72)*Math.PI;dx=100*Math.cos(th);dy=Math.sin(th)*h*.55;rot=-face*th;hitAt=[.72];end={vx:-2,vy:-4,x:-115,ground:true}}
  else if(path==='lift'){const up=Math.min(1,k/.55);dx=70-40*up;dy=up*h*.72;rot=-face*Math.PI/2*up;hitAt=[.8];end={vx:12,vy:-7,x:90}}
  else if(path==='slam'){const up=Math.min(1,k/.45),dn=Math.max(0,(k-.55)/.2);dx=60+70*Math.min(1,dn);dy=up*h*.75*(1-Math.min(1,dn));rot=-face*Math.PI/2*up;hitAt=[.75];end={vx:2,vy:-4,x:130,ground:true}}
  else if(path==='takedown'){dx=105+20*k;dy=0;rot=-face*Math.min(1,k/.5)*Math.PI/2;hitAt=[.5];end={vx:2,vy:-3,x:125,ground:true}}
  else if(path==='knees'){dx=88;dy=0;rot=face*.35;hitAt=[.3,.5,.72];end={vx:9,vy:-6,x:100}}
  else if(path==='arm'){dx=100;dy=0;rot=face*(.2+.35*Math.min(1,k/.5));hitAt=[.55];end={vx:7,vy:-5,x:105}}
  else if(path==='choke'){const up=Math.min(1,k/.6);dx=100;dy=up*h*.35;rot=-face*.15;hitAt=[.75];end={vx:9,vy:-6,x:110}}
  if(a.t<=T){d.x=a.x+face*dx*s;d.y=FLOOR-dy;d.rot=rot}
  const n=hitAt.length;
  for(let i=0;i<n;i++)if(a.t===Math.round(hitAt[i]*T)){
    const last=i===n-1,dmg=Math.round(m.dmg*a.c.dmg*(n>1?(last?.5:.25):1));d.hp-=dmg;d.redDelay=40;d.flash=5;
    G.hitstop=last?14:6;G.shake=last?16:5;if(last)G.flash=3;
    addSpark(d.x,d.y-d.c.h*.5,last?'super':'heavy');emit('sfx',{name:last?'heavy':'body',rate:last?.6:.9,vol:1});
    G.impact={x:d.x,y:d.y-d.c.h*.5,t:0,big:last,col:a.c.color};
    if(last){
      a.meter=Math.min(3000,a.meter+100);
      d.x=a.x+face*end.x*s;d.rot=0;d.drawBehind=false;d.state='launched';d.t=0;d.vx=face*end.vx;d.vy=end.vy;d.y=Math.min(FLOOR-2,d.y);d.combo=1;d.hardKD=true;
      if(end.ground){d.y=FLOOR-2;addDust(d.x,FLOOR,2.2);emit('slam',{x:d.x,col:a.c.color,big:true,z:d.z||0});G.shock={x:d.x,t:0,col:a.c.color}}
      addText(m.name,a.x,a.y-a.c.h-50,a.c.color);
      if(d.hp<=0)koHit(a,d,{x:d.x,y:d.y-80},m);
    }
  }
  if(a.t>=T+16){a.state='idle';a.vx=0}
}

// ------------------------------------------------------------
//  Prese
// ------------------------------------------------------------
function startThrow(a,d,m){
  a.state='throwing';a.t=0;a.throwMove=m;a.hasHit=true;
  d.state='thrown';d.t=0;d.move=null;d.vx=0;d.vy=0;d.combo=0;d.lastHitBy=a;if(G.ring)d.z=a.z;
  emit('sfx',{name:'glove',rate:.7});G.hitstop=6;
}
// distanza delle mani di chi afferra (dalla posa della presa disegnata): così l'avversario resta davvero tra le sue mani
function grabReach(a,i){try{const A=ANIM[a.c.id],d=A&&A.throw&&A.throw[i];if(!d||d.hr==null||typeof charScale!=='function')return 95*(a.sz||1);
  return Math.max(40,(d.hr-d.a)*d.r[2]*d.k*charScale(a)*(a.sz||1))}catch(e){return 95*(a.sz||1)}}
function updateThrow(a,d){
  const m=a.throwMove,t=a.t,cmd=m.command;
  if(m.grabPath)return techThrow(a,d,m);
  if(!cmd){
    const tech=d.control==='cpu'?(t===5&&Math.random()<DIFFICULTY[G.difficulty].block*.45):(t<9&&d.cmd.press.LP&&d.cmd.press.LK);
    if(t<9&&tech){
      a.state='idle';d.state='idle';a.push=-a.face*14;d.push=a.face*14;G.hitstop=8;
      addSpark((a.x+d.x)/2,a.y-a.c.h*.6,'block');addText('LIBERATO!',d.x,d.y-d.c.h-30,'#9fe8ff');emit('sfx',{name:'block',rate:.8,vol:1});return;
    }
    if(t===1)emit('sfx',{name:'body',rate:1.15,vol:.7});
    if(t<22){   // chi è preso resta attaccato alle mani: afferra, viene tirato a sé e sollevato, poi spinto via
      const i=t<6?2:t<16?3:4,tx=a.x+a.face*(grabReach(a,i)+d.c.h*.1*(d.sz||1)),lift=t<6?0:t<16?(t-6)*1.6:16+(t-16)*2.5;
      d.x+=(tx-d.x)*(t<2?1:.45);d.y=FLOOR-lift;}
    if(t===22){
      d.state='launched';d.vy=-11;d.vx=a.face*6.5;d.y=FLOOR-2;d.combo=1;
      const dmg=Math.round(m.dmg*a.c.dmg);d.hp-=dmg;d.redDelay=40;G.shake=8;G.hitstop=8;
      addSpark(d.x,d.y-d.c.h*.6,'heavy');emit('sfx',{name:'heavy',rate:.75});emit('slam',{x:d.x,col:a.c.color,z:d.z||0});
      a.meter=Math.min(3000,a.meter+60);
      if(d.hp<=0)koHit(a,d,{x:d.x,y:d.y-200},m);
    }
    if(t>=44){a.state='idle';a.vx=0}
  } else {
    // presa di comando: solleva e schianta
    if(t<30){const k=Math.min(1,t/16);d.x=a.x+a.face*(80-60*k)*a.sz;d.y=FLOOR-k*a.c.h*.95;d.rot=-a.face*Math.PI*k}
    if(t===30){
      d.x=a.x+a.face*110*a.sz;d.y=FLOOR-2;d.rot=0;d.state='launched';d.vy=-5;d.vx=a.face*2;d.combo=1;d.hardKD=true;
      const dmg=Math.round(m.dmg*a.c.dmg);d.hp-=dmg;d.redDelay=40;G.shake=18;G.hitstop=14;G.flash=4;
      addSpark(d.x,FLOOR-40,'super');addDust(d.x,FLOOR,2.2);emit('slam',{x:d.x,col:a.c.color,big:true,z:d.z||0});emit('sfx',{name:'heavy',rate:.55,vol:1});emit('sfx',{name:'body',rate:.5});
      a.meter=Math.min(3000,a.meter+90);
      if(d.hp<=0)koHit(a,d,{x:d.x,y:d.y-80},m);
    }
    if(t>=48){a.state='idle';a.vx=0}
  }
}

// ------------------------------------------------------------
//  Super a raffica (Presidente, Mamba)
// ------------------------------------------------------------
function startSuperRush(a,d){
  if(G.ring)a.z=d.z;
  a.state='superRush';a.t=0;a.rushHits=0;a.vx=0;a.invuln=999;
  d.state='hitstun';d.stun=999;d.vx=0;
}
const RUSH_POSES=[POSE.jab,POSE.strong,POSE.kickMid,POSE.jab,POSE.kickHigh,POSE.strong,POSE.knee,POSE.kickMid,POSE.upper];
function updateSuperRush(a,d){
  const s=a.c.super, every=6;
  a.x=d.x-a.face*125*a.sz; a.vx=0;
  if(a.t%every===0&&a.rushHits<s.hits){
    a.rushHits++;
    const last=a.rushHits===s.hits;
    a.rushPose=last?POSE.upper:RUSH_POSES[(a.rushHits-1)%RUSH_POSES.length];
    a.afterimg.push({x:a.x-a.face*20,y:a.y,pose:a.rushPose,face:a.face});
    d.combo++;const n=d.combo,scale=n<=2?1:Math.max(.45,1-(n-2)*.06);
    const dmg=Math.round(s.dmg*a.c.dmg*scale);d.hp-=dmg;d.comboDmg=(n===1?0:d.comboDmg)+dmg;d.redDelay=40;d.flash=4;d.jitter=4;
    G.hitstop=last?16:3;G.shake=last?14:3;
    addSpark(d.x-a.face*20,d.y-d.c.h*(.45+Math.random()*.3),last?'super':'heavy');
    emit('sfx',{name:last?'heavy':(a.rushHits%2?'glove':'body'),rate:.9+Math.random()*.3,vol:.8});
    emit('hit',{who:a.side,n,key:'super',special:false,super:true,air:false,x:d.x-a.face*20,y:d.y-d.c.h*.55,heavy:true,last,face:a.face,col:a.c.color,z:d.z||0});
    emit('combo',{who:a.side,n,dmg:d.comboDmg});
    if(last||d.hp<=0){
      a.state='attack';a.move={...a.move,su:0,ac:0,rc:22,box:null};a.t=0;a.invuln=0;
      if(d.hp<=0&&!G.training)return koHit(a,d,{x:d.x,y:d.y-200},a.move);
      if(G.training&&d.hp<=0)d.hp=1;
      d.state='launched';d.vy=-16;d.vx=a.face*3;d.y=FLOOR-2;d.stun=0;d.hardKD=true;
    }
  }
}

// ------------------------------------------------------------
//  Proiettili
// ------------------------------------------------------------
function spawnProjectile(f,m){
  const p=m.proj;
  G.proj.push({owner:f,z:f.z||0,x:f.x+f.face*120*f.sz,y:f.y-f.c.h*.62,vx:f.face*p.speed,size:p.size,w:p.size*.55,h:p.size*.45,
    hits:p.hits||1,dmg:p.dmg,fx:p.fx,super:!!p.super,life:240,cool:0,t:0,x0:G.frame,
    mv:{dmg:p.dmg,hs:19,bs:15,level:'mid',stop:p.super?6:10,push:12,special:true,heavy:true,sfx:'heavy',super:!!p.super,knockdownLast:!!p.super}});
  emit('sfx',{name:'fireball',rate:p.super?.8:1,vol:p.super?1:.75});
}
function updateProjectiles(){
  for(const p of G.proj){
    p.t++;p.x+=p.vx;p.life--;if(p.cool>0)p.cool--;
    const box={x:p.x-p.w/2,y:p.y-p.h/2,w:p.w,h:p.h};
    let tgt=null,hb=null;
    for(const f of G.fighters){if(f===p.owner||(G.tag&&f.side===p.owner.side)||f.out||(G.ring&&Math.abs((f.z||0)-(p.z||0))>=ZHIT))continue;const h=hurtboxes(f).find(h=>overlap(box,h));if(h){tgt=f;hb=h;break}}
    if(p.cool<=0){
      if(hb){
        p.hits--;p.cool=p.super?5:(p.hits>0?10:0);
        const mv={...p.mv}; if(p.super&&p.hits<=0){mv.knockdown=true}
        if(p.super&&p.hits>0){mv.hs=30}
        // il colpo proviene dal proiettile
        p.owner.contact=true;if(p.owner.state==='attack')p.owner.lastHitT=p.owner.t;
        resolveHit(p.owner,tgt,mv,box,hb,p);
        if(p.hits<=0)p.life=0;
      }
    }
    // scontro tra proiettili
    for(const q of G.proj){ if(q===p||q.owner===p.owner||q.life<=0||p.life<=0)continue;
      if(Math.abs(q.x-p.x)<(q.w+p.w)/2&&Math.abs(q.y-p.y)<(q.h+p.h)/2){
        const ph=p.hits,qh=q.hits;p.hits-=qh;q.hits-=ph;
        if(p.hits<=0)p.life=0; if(q.hits<=0)q.life=0;
        addSpark((p.x+q.x)/2,p.y,'heavy');emit('sfx',{name:'heavy',rate:1.2});
      }}
    if(p.x<G.cam.x-200||p.x>G.cam.x+W+200)p.life=0;
  }
  G.proj=G.proj.filter(p=>p.life>0);
}

// ------------------------------------------------------------
//  Collisioni dei corpi, orientamento, telecamera
// ------------------------------------------------------------
function bounds(){
  if(G.ring)return {lo:G.ring.lo,hi:G.ring.hi};
  return {lo:Math.max(52,G.cam.x+52),hi:Math.min(STAGE_W-52,G.cam.x+W-52)};
}
function separate(a,b){
  if(a.out||b.out||a.state==='thrown'||b.state==='thrown')return;
  if(['knockdown','wakeup'].includes(a.state)||['knockdown','wakeup'].includes(b.state))return;
  const pw=(a.sz+b.sz)*40;
  if(!zNear(a,b))return;
  if(Math.abs(a.y-b.y)>=Math.min(a.c.h,b.c.h)*.7)return;
  const dx=b.x-a.x;if(Math.abs(dx)>=pw)return;
  const over=pw-Math.abs(dx), s=dx===0?(a.face>0?1:-1):Math.sign(dx);
  a.x-=s*over/2;b.x+=s*over/2;
}
function resolveBodies(){
  const act=G.fighters;
  for(let i=0;i<act.length;i++)for(let j=i+1;j<act.length;j++)separate(act[i],act[j]);
  // limiti: bordi dello stage e dello schermo (o le corde del ring)
  const {lo,hi}=bounds();
  for(const f of G.fighters){
    if(f.out||f.entering)continue;
    if(G.rumble&&(f.x<lo||f.x>hi)&&ropeCheck(f,lo,hi))continue;
    const hard=Math.abs(f.push)>2||Math.abs(f.vx)>2, hurt=['hitstun','launched'].includes(f.state);
    if(!hurt)f.wallHit=false;
    if(!G.rumble&&(f.x<lo||f.x>hi)&&hard&&hurt&&!f.wallHit){f.wallHit=true;const dir=f.x<lo?-1:1;
      emit('wall',{x:f.x+dir*40,y:f.y-f.c.h*.5,dir:-dir,big:f.state==='launched'||Math.abs(f.push)>9})}
    if(f.x<lo){f.x=lo; if(f.push<0)f.push=0}
    if(f.x>hi){f.x=hi; if(f.push>0)f.push=0}
  }
  // se uno è spinto contro il bordo ripeti la separazione
  for(let i=0;i<act.length;i++)for(let j=i+1;j<act.length;j++){const a=act[i],b=act[j];
    if(a.out||b.out||a.entering||b.entering||!zNear(a,b))continue;
    const pw=(a.sz+b.sz)*40;
    if(Math.abs(a.y-b.y)<Math.min(a.c.h,b.c.h)*.7&&Math.abs(b.x-a.x)<pw&&!['knockdown','wakeup','thrown'].includes(a.state)&&!['knockdown','wakeup','thrown'].includes(b.state)){
      const s=Math.sign(b.x-a.x)||1;if(a.x<=lo+1||a.x>=hi-1)b.x=a.x+s*pw;else if(b.x<=lo+1||b.x>=hi-1)a.x=b.x-s*pw;else a.x=b.x-s*pw}}
}
// Ogni lottatore ha un bersaglio: nell'1 contro 1 è sempre l'altro
function pickTargets(){
  const act=G.fighters.filter(f=>!f.out);
  if(!G.rumble&&G.fighters.length===2){const [a,b]=G.fighters;a.target=b;b.target=a;return}
  for(const f of act){
    const opp=act.filter(o=>o!==f&&!o.entering);
    if(!opp.length){f.target=null;continue}
    const valid=f.target&&opp.includes(f.target);
    if(f.control==='human'){
      let best=null;for(const o of opp){const d=Math.abs(o.x-f.x)+(Math.sign(o.x-f.x)!==f.face&&airborne(f)?999:0);if(!best||d<best.d)best={o,d}}
      if(!valid||Math.abs(best.o.x-f.x)<Math.abs(f.target.x-f.x)-60)f.target=best.o;
    } else if(!valid||G.frame>=(f.tgtUntil||0)){
      let best=null;
      for(const o of opp){const d=Math.abs(o.x-f.x);
        const w=600/(80+d)+(o.control==='human'?(G.rumble?G.rumble.humanBias:0):0)+(1-o.hp/o.c.hp)*.7+(o.elims||0)*.15+Math.random()*.9;
        if(!best||w>best.w)best={o,w}}
      f.target=best.o;f.tgtUntil=G.frame+80+Math.random()*140;
    }
  }
}
function ghostOf(f){return {z:f.z||0,x:f.x+f.face*900,y:FLOOR,vx:0,vy:0,state:'idle',c:f.c,sz:f.sz,move:null,t:0,face:-f.face,hp:1,cmd:{dir:5,press:{},held:{}},side:-1,combo:0,hasHit:false}}
function updateFacing(){
  for(const f of G.fighters){
    const o=f.target; if(!o||f.out)continue;
    if(['idle','walk','crouch','land','blockstun','hitstun','wakeup','prejump','dash'].includes(f.state)&&!airborne(f)){
      if(G.rumble&&f.state==='dash')continue;
      if(Math.abs(o.x-f.x)>6){const nf=Math.sign(o.x-f.x); if(nf!==f.face){f.face=nf;f.vis.turn=6; if(f.state==='walk')f.vx=0}}
    }
  }
}
function updateCamera(){
  if(G.ring){G.cam.x+=((STAGE_W-W)/2-G.cam.x)*.2;return}
  const [a,b]=G.fighters;
  const target=clamp((a.x+b.x)/2-W/2,0,STAGE_W-W);
  G.cam.x+=(target-G.cam.x)*.18;
}

// ------------------------------------------------------------
//  Ring: corde, rimbalzi, eliminazioni sopra la terza corda
// ------------------------------------------------------------
function ropeWobble(side,amt){if(G.ring)G.ring.wob[side>0?1:0]=Math.max(G.ring.wob[side>0?1:0],amt)}
function ropeBounce(d,dir,amt){
  // spinto contro le corde: rimbalza verso il centro (si può farlo uscire se è già debole)
  if(d.hp<d.c.hp*.35&&amt>=12&&d.lastHitBy){return rumbleEliminate(d,d.lastHitBy,dir,'corde')}
  d.push=-dir*amt*.7;ropeWobble(dir,8+amt*.5);emit('sfx',{name:'step',rate:.5,vol:.7});
}
function ropeCheck(f,lo,hi){
  const side=f.x<lo?-1:1, fast=Math.abs(f.vx)>3||Math.abs(f.push)>6;
  if(['launched','hitstun'].includes(f.state)&&fast&&f.hp<f.c.hp*.35&&f.lastHitBy){rumbleEliminate(f,f.lastHitBy,side,'corde');return true}
  if(f.state==='dash'&&Math.sign(f.vx)===side){ // rimbalzo sulle corde: torna indietro più veloce
    f.x=side<0?lo:hi;f.vx=-f.vx*1.35;f.face=-side;f.t=Math.min(f.t,6);ropeWobble(side,16);
    emit('sfx',{name:'step',rate:.45,vol:.9});addText('RIMBALZO!',f.x,f.y-f.c.h-20,'#9fe8ff');return true}
  if(fast&&['hitstun','launched'].includes(f.state)){
    f.x=side<0?lo:hi;f.push=-side*Math.max(4,Math.abs(f.push)*.6);f.vx=-f.vx*.4;ropeWobble(side,12);
    emit('sfx',{name:'step',rate:.5,vol:.8});return true}
  ropeWobble(side,3);return false;
}
function rumbleEliminate(f,by,dir,how){
  if(f.out)return;
  f.out=true;f.hp=0;f.state='launched';f.move=null;f.t=0;f.invuln=999;
  f.vy=-15;f.vx=dir*8.5;f.y=Math.min(f.y,FLOOR-2);f.bounced=false;
  G.slowmo=Math.max(G.slowmo,30);G.hitstop=Math.max(G.hitstop,16);G.shake=Math.max(G.shake,12);G.flash=Math.max(G.flash,6);
  ropeWobble(dir,22);
  if(by&&by!==f)by.elims=(by.elims||0)+1;
  emit('elim',{who:f.side,by:by?by.side:-1,how});
}

// ------------------------------------------------------------
//  Effetti visivi (solo dati: li disegna render.js)
// ------------------------------------------------------------
function addSpark(x,y,kind){G.sparks.push({x,y,z:G.curZ||0,kind,t:0,life:kind==='super'?22:kind==='heavy'?16:kind==='block'?12:11,rot:Math.random()*6.28,seed:Math.random()})}
function stepDust(f){if(f.y<FLOOR-2||(G.sparks.length>140))return;for(let i=0;i<4;i++)G.sparks.push({x:f.x+(Math.random()-.5)*40-f.vx*3,y:FLOOR,z:G.curZ||0,kind:'dust',t:0,life:18,vx:-f.vx*.25+(Math.random()-.5)*1.5,vy:-Math.random()*1.4,r:6+Math.random()*8})}
function addDust(x,y,s){if(s>=1.6)G.sparks.push({x,y,z:G.curZ||0,kind:'dustfx',t:0,life:30,r:200*Math.min(1.6,s/1.6)});for(let i=0;i<8;i++)G.sparks.push({x:x+(Math.random()-.5)*60*s,y,z:G.curZ||0,kind:'dust',t:0,life:24,vx:(Math.random()-.5)*5*s,vy:-Math.random()*2.5*s,r:10+Math.random()*16*s})}
function addText(txt,x,y,color){G.texts.push({txt,x,y,z:G.curZ||0,color,t:0,life:50})}

// ------------------------------------------------------------
//  Passo di simulazione completo
// ------------------------------------------------------------
function simStep(){
  G.frame++;
  if(G.freeze>0){G.freeze--;return}
  if(G.hitstop>0){G.hitstop--;for(const f of G.fighters)if(f.jitter>0)f.jitter--;return}
  pickTargets();
  for(const f of G.fighters)updateFighter(f,f.target||ghostOf(f));
  if(G.rumble)G.fighters=G.fighters.filter(f=>!(f.out&&(f.y>H+260||f.t>150)));
  resolveBodies();
  checkHits();
  updateProjectiles();
  updateFacing();
  updateCamera();
  for(const f of G.fighters){
    if(!G.training&&!f.lastStand&&f.hp>0&&f.hp<f.c.hp*.25&&(!G.rumble||f.control==='human')){
      f.lastStand=true;f.meter=Math.min(3000,f.meter+1000);G.hitstop=Math.max(G.hitstop,18);G.shake=Math.max(G.shake,5);
      emit('laststand',{who:f.side});
    }
    if(f.lastStand&&f.hp>0&&G.frame%3===0)G.sparks.push({x:f.x+(Math.random()-.5)*90*f.sz,y:f.y-Math.random()*f.c.h*.9,kind:'ember',t:0,life:34,vx:(Math.random()-.5)*.6,vy:-1.2-Math.random()*1.4,r:2+Math.random()*3});
    if(f.redDelay>0)f.redDelay--; else if(f.red>f.hp)f.red=Math.max(f.hp,f.red-6);
    if(f.red<f.hp)f.red=f.hp;
    f.prevDir=f.cmd.dir;
    if(G.training&&['idle','crouch','walk'].includes(f.state)&&f.combo===0){f.hp=Math.min(f.c.hp,f.hp+8);f.meter=f.side===0?3000:f.meter}
  }
}
