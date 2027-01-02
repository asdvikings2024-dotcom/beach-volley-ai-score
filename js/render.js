function A_IDLE8(f){const A=typeof ANIM!=='undefined'&&ANIM[cidOf(f)];return !!(A&&A.idle&&A.idle.length>4)}
// ============================================================
//  KING OF THE COURT — disegno
// ============================================================
const IMG={chars:{},portrait:{},arena:{},fx:{},anim:{}};
let ctx,RS=1;
const FONT="'Pirata One', 'KOTC', Impact, 'Arial Black', sans-serif";
const FDRIP="'Pirata One', 'KOTCDRIP', 'KOTC', Impact, sans-serif",FTAG="'IM Fell English SC', 'KOTCTAG', 'KOTC', Impact, sans-serif",FDIRT="'Pirata One', 'KOTCDIRT', 'KOTC', Impact, sans-serif";

function sx(x){return x-G.cam.x}
// MEZZANOTTE: di notte il lottatore usa i disegni della sua forma leggendaria (cartella <id>_n)
function cidOf(f){return f.night&&IMG.chars[f.c.id+'_n']&&IMG.chars[f.c.id+'_n'][0]?f.c.id+'_n':f.c.id}
function charScale(f){const im=IMG.chars[cidOf(f)][0];return f.c.h/im.height}
const easeOut=t=>1-Math.pow(1-t,3);

// ------------------------------------------------------------
//  Quale disegno usare in questo frame
// ------------------------------------------------------------
function fighterLook(f){
  const L={pose:POSE.idle,dx:0,rot:0,sy:1,sxk:1,lift:0};
  const m=f.move,t=f.t;
  switch(f.state){
    case 'idle': L.pose=f.guardPose?POSE.block:POSE.idle; L.sy=1+Math.sin(G.frame/11+f.side*2)*(A_IDLE8(f)?0:.012); break;
    case 'walk':{
      const fwd=Math.sign(f.vx)===f.face, k=Math.floor(G.frame/(fwd?7:8))%4;
      L.pose=fwd?[POSE.walkA,POSE.backB,POSE.walkB,POSE.backA][k]:[POSE.backA,POSE.idle,POSE.backB,POSE.idle][k];
      L.lift=(k%2===0)?2:0; break}
    case 'crouch': L.pose=POSE.crouch; break;
    case 'prejump': L.pose=POSE.idle; L.sy=.93; break;
    case 'air': L.pose=f.vy>5&&FLOOR-f.y<60?POSE.land:POSE.jump; L.rot=f.superJump?(f.vy<0?-.1:.05):clamp(f.vx*f.face*.012,-.08,.08); break;
    case 'land': L.pose=f.t<2?POSE.land:POSE.idle; break;
    case 'dash': L.pose=f.dashDir>0?POSE.walkA:POSE.backA; L.rot=f.dashDir>0?.07:-.06; break;
    case 'attack':{
      if(!m){L.pose=POSE.idle;break}
      const act=t-m.su;
      if(t<m.su) L.pose=m.wind!==undefined&&t<m.su-1?m.wind:m.pose;
      else L.pose=m.pose;
      if(m.superRush&&t>=m.su)L.pose=POSE.strong;
      const recT=act-m.ac;
      if(m.kind==='normal'&&!m.air&&recT>m.rc*.55){L.pose=m.crouch?POSE.crouch:(m.wind!==undefined&&recT<m.rc*.8?m.wind:POSE.stance)}
      if(m.rise&&t<m.su)L.pose=POSE.crouch;
      // affondo: il corpo scatta in avanti nei frame attivi e rientra nel recupero
      if(m.lunge){
        if(t<m.su) L.dx=-m.lunge*.25*(t/m.su);
        else if(act<m.ac) L.dx=m.lunge*easeOut(Math.min(1,(act+1)/Math.max(2,m.ac*.6)));
        else L.dx=m.lunge*Math.max(0,1-(act-m.ac)/Math.max(1,m.rc*.8));
      }
      if(m.air){L.rot=m.pose===POSE.kickMid?-.18:m.pose===POSE.knee?-.08:-.05}
      if(m.dive&&t>=m.su){L.rot=.55}
      if(m.type==='rush'&&f.c.id==='fonzie'&&t>=m.su&&t<m.su+m.ac){L.rot=0;L.spin=true}
      if(t<m.su&&m.heavy)L.sy=.97;
      break}
    case 'hitstun': L.pose=f.stun<=4&&f.stun<900?POSE.stance:POSE.hit; L.dx=-8*Math.min(1,f.stun/10); break;
    case 'blockstun': L.pose=f.crouching?POSE.crouch:POSE.block; L.dx=-4; break;
    case 'launched': if(f.out){L.pose=POSE.hit;L.rot=-f.t*.09*f.face;break} if(f.bounced){L.pose=POSE.ko;L.sy=.92}else{L.pose=POSE.hit; L.rot=-clamp(.1+f.t*.03,0,.5)} break;
    case 'knockdown': case 'ko': L.pose=POSE.ko; if(f.t<6){L.sy=1-.08*(6-f.t)/6} break;
    case 'wakeup': L.pose=f.t<8?POSE.ko:POSE.idle; L.sy=f.t<8?.95:1; break;
    case 'throwing':{
      const cmd=f.throwMove.command;
      L.pose=cmd?(f.t<30?POSE.upper:POSE.land):(f.t<12?POSE.push:POSE.strong);
      if(!cmd&&f.t>=12)L.dx=24; break}
    case 'thrown': L.pose=POSE.hit; L.rot=f.rot||(-.2); break;
    case 'superRush': L.pose=f.rushPose??POSE.strong; L.dx=18; break;
    case 'win': L.pose=POSE.win; break;
    case 'dizzy': L.pose=POSE.hit; break;
    case 'taunt': L.pose=POSE.win; break;
    case 'powerup': L.pose=POSE.win; break;
    case 'defeated': L.pose=POSE.ko; break;
  }
  animLook(f,L);
  lookExtras(f,L);
  natural(f,L);smoothBody(f,L);
  if(f.vis.squash>0)L.sy*=1-.06*f.vis.squash/5;
  if(f.vis.squash<0)L.sy*=1+.05*(-f.vis.squash)/6;
  return L;
}

// ------------------------------------------------------------
//  Animazione "da cartone": elasticità, reazioni, stordimento, ingressi, vittorie
// ------------------------------------------------------------
const ENTRANCE={matteo:'pounce',dante:'pose',marco:'pounce',stallion:'spin',blueace:'drop',fonzie:'drop',pask:'pose',presidente:'walk',mamba:'slide',ironhand:'drop',showbird:'spin',titanico:'drop',cris:'walk',re:'pose',mirko:'pose',principe:'walk',bagheer:'pounce',coach:'walk'};
function introOffset(f){
  if(G.phase!=='intro'||G.round!==1||G.rumble||G.tag||G.training||f.state!=='idle')return null;
  const e=G.phaseT,type=ENTRANCE[f.c.id]||'walk',back=-f.face;
  if(type==='walk'){const k=Math.min(1,e/52);return {type,ox:back*(1-easeOut(k))*460,oy:0,k}}
  if(type==='slide'){const k=Math.min(1,e/30);return {type,ox:back*(1-easeOut(k))*520,oy:0,k}}
  if(type==='drop'){const k=Math.min(1,e/34);return {type,ox:0,oy:-(1-k*k)*760,k}}
  if(type==='pounce'){const k=Math.min(1,e/36);return {type,ox:back*(1-k)*560,oy:-Math.sin(k*Math.PI)*300,k}}
  if(type==='spin'){const k=Math.min(1,e/40);return {type,ox:back*(1-easeOut(k))*380,oy:-Math.sin(k*Math.PI)*90,k}}
  return {type,ox:0,oy:0,k:Math.min(1,e/60)};
}
function lookExtras(f,L){
  const A=ANIM[cidOf(f)]&&IMG.anim[cidOf(f)]?ANIM[cidOf(f)]:null;
  const set=(s,i)=>{if(A&&A[s]){L.anim={set:s,i:Math.max(0,Math.min(A[s].length-1,i))};return true}return false};
  // ingresso in arena (solo round 1)
  const io=introOffset(f);f.vis.io=io;
  if(io){
    const e=G.phaseT;L.rot=0;
    const IA={walk:52,slide:30,drop:34,pounce:36,spin:40,pose:0}[io.type]||0;
    if(A&&A.intro&&A.intro.length>=8&&e>=IA&&io.k>=1){const sc=Math.max(.55,Math.min(1,(116-IA)/105));set('intro',seqT((e-IA)/sc,[8,9,10,12,26,22,10,8]));return}
    if(io.type==='walk'&&io.k<1){const n=A&&A.walk?A.walk.length:4;set('walk',Math.floor(e/6)%n)}
    else if(io.type==='slide'&&io.k<1){set('crouch',2)||set('jump',0);L.rot=.05*f.face}
    else if(io.type==='drop'){if(io.k<1)set('jump',3);else if(e<46){set('crouch',1)||set('jump',0);L.sy=.9+.1*(e-34)/12}else if(e<70)set('win',1)}
    else if(io.type==='pounce'){if(io.k<1)set('jump',io.k<.5?1:3);else if(e<44){set('crouch',1);L.sy=.92}}
    else if(io.type==='spin'){if(io.k<1){set('jump',2);L.spin=true}else if(e<70)set('win',Math.min(2,Math.floor((e-40)/10)))}
    else if(io.type==='pose'){if(e<62)(A&&A.taunt?set('taunt',e<14?0:e<44?1:2):set('win',e<14?0:e<38?1:2));L.sy=1+.015*Math.sin(e*.3)}
    return;
  }
  // elasticità: chi colpisce si allunga sul colpo pesante, chi subisce si schiaccia
  if(f.state==='attack'&&f.move&&f.move.heavy&&!f.move.air){
    const a=f.t-f.move.su;
    if(a<0&&f.t>f.move.su-4){L.sy=(L.sy||1)*.985}
  }
  if(f.vis.hit>0&&['hitstun','launched'].includes(f.state)){
    const k=f.vis.hit/10*f.vis.hitK;L.sxk=(L.sxk||1)*(1-.09*k);L.sy=(L.sy||1)*(1+.04*k);
  }
  if(f.state==='launched'&&!f.bounced&&f.t<8&&!L.rot)L.rot=-.04*f.t;
  // stordito: barcolla
  if(f.state==='dizzy'){L.rot=Math.sin(G.frame*.09)*.12;L.dx=Math.sin(G.frame*.09+1)*10}
  // vittoria: piccolo saltello di gioia a tempo
  if(f.state==='win'&&f.t>=40&&!f._w2){const p=((f.t-40)%26)/26;L.lift=(L.lift||0)+Math.max(0,Math.sin(p*Math.PI))*(p<.5?14:0);if(p<.08)L.sy=(L.sy||1)*.95}
}
// fotogrammi da quando è iniziato un certo stato (camminata, accucciata): il contatore del motore non sempre riparte
// sequenza con tempi diversi per posa (le pose forti restano di più): restituisce l'indice per il tick e
function seqT(e,durs){let s=0;for(let i=0;i<durs.length;i++){s+=durs[i];if(e<s)return i}return durs.length-1}
function runT(f,k){const R=f._run||(f._run={}),r=R[k];if(!r||G.frame-r.last>3||G.frame<r.s){R[k]={s:G.frame,last:G.frame};return 0}r.last=G.frame;return G.frame-r.s}
// ---- naturalezza (stile Street Fighter): passaggi, peso, giro, vibrazione all'impatto ----
// il busto non si teletrasporta fra un disegno e l'altro: la testa scivola verso la nuova posizione in pochi tick
// (tranne sul fotogramma che colpisce, che deve restare secco)
function smoothBody(f,L){
  const S=f._sb||(f._sb={v:null,fr:-1}),a=L.anim,d=a&&ANIM[cidOf(f)]&&ANIM[cidOf(f)][a.set]&&ANIM[cidOf(f)][a.set][a.i];
  const ok=d&&d.h!=null&&(['idle','walk','crouch'].includes(f.state)||(f.state==='attack'&&f.move&&!f.move.air));
  if(!ok){S.v=null;return}
  const T=(d.h-d.a)*d.r[2]*d.k*charScale(f);
  const hit=f.state==='attack'&&f.t>=f.move.su&&f.t<f.move.su+f.move.ac;
  if(S.v==null||hit){S.v=T;S.fr=G.frame}
  else if(S.fr!==G.frame){const n=Math.min(4,Math.max(0,G.frame-S.fr));for(let i=0;i<n;i++)S.v+=(T-S.v)*.38;S.fr=G.frame}
  const off=S.v-T;if(Math.abs(off)>.5)L.dx=(L.dx||0)+off/(f.sz||1);
}
function natural(f,L){
  const N=f._nat||(f._nat={st:f.state,face:f.face,turn:-99,up:-99});
  if(N.st!==f.state){if(N.st==='crouch'&&(f.state==='idle'||f.state==='walk'))N.up=G.frame;N.st=f.state}
  if(N.face!==f.face){N.face=f.face;if(['idle','walk','crouch'].includes(f.state))N.turn=G.frame}
  const A=ANIM[cidOf(f)],a=L.anim;
  // alzarsi dall'accucciato: una posa di passaggio invece di scattare in piedi
  const du=G.frame-N.up;
  if(du>=0&&du<4&&A&&A.crouch&&a&&(a.set==='idle'||a.set==='walk')){L.anim={set:'crouch',i:0};L.sy=(L.sy||1)*(du<2?.97:1)}
  // girarsi: il corpo si stringe un attimo e si riapre (non si ribalta di colpo)
  const dt=G.frame-N.turn;if(dt>=0&&dt<5){L.sxk=(L.sxk||1)*(.8+.04*dt)}
  // atterraggio e stacco: il peso affonda nelle gambe
  if(f.state==='land'&&f.t<4)L.sy=(L.sy||1)*(.92+.02*f.t);
  if(f.state==='prejump')L.sy=(L.sy||1)*.94;
  // chi incassa vibra durante il fermo-immagine del colpo
  if(G.hitstop>0&&(f.state==='hitstun'||f.state==='launched'||f.state==='blockstun')&&f.vis.hit>0){L.dx=(L.dx||0)+((G.frame&2)?5:-5)*(f.state==='blockstun'?.5:1)}
}
// Sceglie il disegno giusto quando il personaggio ha sequenze animate
function animLook(f,L){
  const A=ANIM[cidOf(f)]; if(!A||!IMG.anim[cidOf(f)])return;
  const m=f.move,t=f.t;
  const use=(set,i)=>{if(!A[set])return false;L.anim={set,i:Math.max(0,Math.min(A[set].length-1,i|0))};L.rot=0;L.dx=(L.dx||0)*.3;return true};
  // avvio → disegno del colpo (indice act) → rientro, sincronizzati coi frame della mossa
  const phase=(set,act)=>{if(!A[set])return;const n=A[set].length,a=t-m.su;const mk=A[set].findIndex(fr=>fr.x);if(mk>=0)act=mk;
    // calci (tavola Q): ginocchio caricato che si vede, gamba tesa tenuta, ritorno col peso (non tutte le pose uguali)
    if(n>=8&&(set==='HK'||set==='LK')){const W=set==='HK'?{s:[2,6,3],r:[6,3,6,4,5,8]}:{s:[3,7],r:[5,3,4,4,6]};
      if(W.s.length===act&&W.r.length===n-act-1){
      if(t<m.su)return use(set,seqT(t/m.su*W.s.reduce((x,y)=>x+y),W.s));if(a<m.ac)return use(set,act);
      const R=W.r.reduce((x,y)=>x+y);return use(set,Math.min(n-1,act+1+seqT((a-m.ac)/Math.max(1,m.rc)*R,W.r)))}}
    // tavole fluide (8+ pose): ogni posa resta a schermo lo stesso tempo, nessuna saltata
    if(n>=8){if(t<m.su)return use(set,Math.min(act-1,Math.floor(t/m.su*act)));if(a<m.ac)return use(set,act);
      return use(set,Math.min(n-1,act+1+Math.floor((a-m.ac)/Math.max(1,m.rc)*(n-act-1))))}
    // caricamento: arriva presto alla posa di carica e la tiene (anticipazione), poi scatta sul colpo
    if(t<m.su)return use(set,Math.floor(Math.pow(t/Math.max(1,m.su),.6)*act));
    if(a<m.ac)return use(set,act);
    // rientro: resta un attimo sulla posa dopo il colpo, poi torna in guardia più svelto
    const r=Math.pow((a-m.ac)/Math.max(1,m.rc),1.5);
    if(act<n-1)use(set,Math.min(n-1,act+1+Math.floor(r*(n-act-1))));
    else use(set,Math.max(0,act-1-Math.floor(r*act)))};  // nessuna posa di rientro: torna indietro
  // calcio con 6 pose (guardia, ginocchio, estensione, colpo, ritorno, guardia): ginocchio caricato, scatto, poi
  // la gamba RIPIEGA sul ginocchio prima di tornare in guardia, come nei picchiaduro arcade (niente salto da gamba tesa a guardia)
  const kick=set=>{const su=m.su,a=t-su;
    if(t<su)return use(set,t<1?0:t<su-2?1:2);
    if(a<m.ac)return use(set,3);
    const r=(a-m.ac)/Math.max(1,m.rc);
    use(set,r<.3?4:r<.68?1:5)};
  // avvio → colpo → rientro con pose scelte a mano (accovacciato, presa, super)
  const seq=(set,s0,a0,r0)=>{if(!A[set])return false;return use(set,t<m.su?s0:t<m.su+m.ac?a0:r0)};
  if(f.trans&&A.trans)use('trans',Math.min(7,seqT(G.midT||0,[8,10,10,12,12,12,10,999])));
  else switch(f.state){
    case 'dodge': if(A.dodge&&A.dodge.length>=6){use('dodge',[1,2,2,3,4,5][seqT(f.t,[2,4,8,4,3,99])]);break}use('walkB',1);break;
    case 'idle': case 'crouch': if(f.parryFx>0&&A.parry){use('parry',f.parryFx>16?0:f.parryFx>8?1:2);break}
      if(f.state==='crouch'){const ct=runT(f,'cr');if(A.crouch)use('crouch',ct<3?0:(A.crouch.length>=5?1+Math.floor(ct/12)%4:1));break}
      if(f.guardPose){if(A.block)use('block',0)}else use('idle',Math.floor((G.frame+f.side*20)/(A.idle.length>4?8:9))%A.idle.length); break;
    case 'blockstun': if(A.block){if(A.block.length>=6)use('block',f.crouching?(f.t<3?4:f.stun>3?5:3):(f.t<3?1:f.stun>3?1:2));else use('block',f.crouching?1:f.t<5&&f.stun>=10?2:0)} break;
    case 'throwing': if(f.throwMove&&f.throwMove.grabPath&&A[f.throwMove.techSet]){const T=GRAB_T[f.throwMove.grabPath]||50;use(f.throwMove.techSet,t<T?1+Math.min(3,Math.floor(t/T*4)):5);break}
      if(f.throwMove&&f.throwMove.command&&A.sp_grab&&A.sp_grab.length>=8){const T=30;use('sp_grab',f.t<T*.25?2:f.t<T*.5?3:f.t<T*.75?4:f.t<T+3?5:6);break}
      if(A.throw&&A.throw.length>=8){const T=f.throwMove&&f.throwMove.command?30:14;use('throw',f.throwMove&&f.throwMove.command?(t<T?2+Math.min(2,Math.floor(t/T*3)):Math.min(7,5+Math.floor((t-T)/6))):seqT(t,[0,0,6,10,12,6,6,99]));break}
      if(A.throw){const T=f.throwMove&&f.throwMove.command?30:14;use('throw',t<T*.4?0:t<T*.8?1:t<T+3?2:3)} break;
    case 'thrown':{const g=G.fighters.find(o=>o!==f&&o.state==='throwing'),tm=g&&g.throwMove;
      if(tm&&!tm.command&&!tm.grabPath){const t2=g.t;   // presa normale: testa indietro quando afferra, piegato quando tira, poi spinto
        if(t2<16&&A.hitH&&A.hitH.length>=5){use('hitH',t2<6?1:2);L.rot=t2<6?0:.06}else if(A.koA&&A.koA.length>=6){use('koA',0);L.rot=0}else use('hit',1);
        if(t2<3)L.dx=(L.dx||0)+((G.frame&2)?4:-4);break}
      if(A.hit){use('hit',1);L.rot=f.rot||-.2} break}
    case 'superRush': if(A.super){if(A.super.length>=8)use('super',f.rushHits?4+(f.rushHits%3):3);else use('super',f.rushHits?(f.rushHits%2?2:1):1)} break;
    case 'walk':{if(!A.walk)break;const fwd=Math.sign(f.vx)===f.face,n=A.walk.length;
      // indietro: stessa camminata in guardia ma al contrario e più lenta (come Street Fighter)
      const wt=runT(f,fwd?'wf':'wb');if(!fwd&&A.walkB&&A.walkB.length>=8){use('walkB',Math.floor(wt/6)%8);L.lift=0;break}   // indietro in guardia (tavola I)
      if(!fwd&&A.walk){const n=A.walk.length;use('walk',n-1-Math.floor(G.frame/7)%n);L.lift=0;break}
      if(!fwd&&A.walkB){use('walkB',Math.floor(G.frame/6)%A.walkB.length);L.lift=0;break}
      const k=Math.floor(wt/(fwd?5:6))%n;use('walk',fwd?k:n-1-k);L.lift=0;break}
    case 'prejump': use('jump',0); break;
    case 'land': if(A.jump&&A.jump.length>=6&&f.t<4)use('jump',5); else if(f.t<2)use('jump',0); else if(A.idle)use('idle',0); break;
    case 'air': if(A.jump&&A.jump.length>=6)use('jump',f.vy<-9?1:f.vy<-3?2:f.vy<3?3:4); else use('jump',f.vy<-7?1:f.vy<5?2:3); break;
    case 'attack':{
      if(!m)break;
      if(m.techSet&&A[m.techSet]){const S=m.techSet,n=A[S].length,acts=m.acts||[m.act??3],first=acts[0],last=acts[acts.length-1];
        if(t<m.su)use(S,Math.floor(t/Math.max(1,m.su)*first));
        else if(t<m.su+m.ac){use(S,acts[Math.min(acts.length-1,Math.floor((t-m.su)/Math.max(1,m.ac)*acts.length))]);
          if(m.hop||m.hopGrab)L.lift=(L.lift||0)+Math.sin((t-m.su)/m.ac*Math.PI)*(m.hopGrab?70:45)}
        else{const r=(t-m.su-m.ac)/Math.max(1,m.rc);use(S,m.grabPath?(r<.6?1:n-1):Math.min(n-1,last+1+Math.floor(r*(n-1-last))))}
        break}
      if(m.air&&/^j[LH][PK]$/.test(m.key)){const JS=/P$/.test(m.key)?'jP':'jK';if(A[JS]&&A[JS].length>=6){const a=t-m.su;use(JS,t<m.su?Math.min(1,Math.floor(t/Math.max(1,m.su)*2)):a<m.ac*.65?2:a<m.ac?3:Math.min(5,4+Math.floor((a-m.ac)/Math.max(1,m.rc)*2)));break}const S={jLP:'LP',jHP:'HP',jLK:(A.HK&&A.HK.length>=6)?'HK':'LK',jHK:'HK'}[m.key];if(A[S]){const n=A[S].length,mk=A[S].findIndex(fr=>fr.x),act=n>=6&&S==='HK'?(m.key==='jLK'?2:3):mk>=0?mk:Math.min(n-1,2);
        use(S,t<m.su?Math.max(0,act-1):t<m.su+m.ac?act:Math.min(n-1,act+1));L.rot=(m.key==='jHK'?-.18:-.08)*(t<m.su+m.ac?1:.5);break}}
      if(m.key==='cLP'&&seq('crouch',1,2,1))break;
      if((m.key==='cLK'||m.key==='cHK')&&A[m.key]&&A[m.key].length>=8){phase(m.key,3);break}
      if((m.key==='cLK'||m.key==='cHK')&&A[m.key]&&A[m.key].length>=6){const S=m.key;use(S,t<m.su?Math.min(2,Math.floor(t/Math.max(1,m.su)*3)):t<m.su+m.ac?3:t<m.su+m.ac+m.rc*.5?4:5);break}
      if((m.key==='cLK'||m.key==='cHK')&&seq('crouch',1,3,1))break;
      if(m.key==='throw'&&A.throw&&A.throw.length>=8){use('throw',t<m.su?1:t<m.su+m.ac?2:(t-m.su-m.ac)<m.rc*.5?6:7);break}
      if(m.key==='throw'&&seq('throw',0,0,0))break;
      if(m.super&&A.super){
        if(A.super.length>=8){const k=Math.min(3,Math.floor(t/Math.max(1,m.su)*4));   // concentrazione, carica, grido, scatto
          if(m.superRush){use('super',t<m.su?k:3);break}
          use('super',t<m.su?k:t<m.su+m.ac?4:t<m.su+m.ac+10?(t<m.su+m.ac+5?5:6):7);break}
        if(m.superRush){use('super',t<m.su?0:3);break}
        if(seq('super',0,2,t<m.su+m.ac+12?2:3))break;
      }
      if(m.drive&&A.drive){phase('drive',2);break}
      // tavola S: mosse speciali firmate, 8 pose ciascuna
      if(m.key==='counterHit'&&A.sp_counter&&A.sp_counter.length>=8){const T=m.su+m.ac+m.rc;use('sp_counter',t<m.su?3:t<m.su+m.ac?4:Math.min(7,5+Math.floor((t-m.su-m.ac)/Math.max(1,m.rc)*3)));break}
      if(!m.super&&m.type&&A['sp_'+m.type]&&A['sp_'+m.type].length>=8){const ty=m.type,S='sp_'+ty,a=t-m.su,r=(a-m.ac)/Math.max(1,m.rc),fin=k=>Math.min(7,k+Math.floor(Math.max(0,r)*(8-k)));
        if(ty==='fireball'){if(t<m.su)use(S,Math.min(3,Math.floor(t/m.su*4)));else if(a<8)use(S,4);else use(S,Math.min(7,5+Math.floor((a-8)/Math.max(1,m.ac+m.rc-8)*3)))}
        else if(ty==='rush'){if(t<m.su)use(S,Math.min(2,Math.floor(t/m.su*3)));else if(a<m.ac)use(S,a<Math.min(6,m.ac*.3)?3:4);else use(S,fin(5))}
        else if(ty==='rising'){if(t<m.su)use(S,1);else if(airborne(f))use(S,f.vy<-6?(a<2?2:3):f.vy<1?4:5);else use(S,a<m.ac?2:fin(6))}
        else if(ty==='dive'){if(t<m.su)use(S,t*2<m.su?0:1);else if(airborne(f))use(S,f.vy<0?4:a<3?1:2);else use(S,fin(6))}
        else if(ty==='counter'){if(t<m.su)use(S,1);else if(a<m.ac)use(S,Math.floor(a/8)%2?2:1);else use(S,fin(6))}
        else if(ty==='grab'){if(t<m.su)use(S,t*2<m.su?0:1);else if(a<m.ac)use(S,2);else use(S,r<.4?2:fin(6))}
        break}
      if(m.key==='LP')phase('LP',2);
      else if(m.key==='HP')phase('HP',2);
      else if((m.key==='LK'||m.key==='HK')&&A[m.key]&&A[m.key].length===6)kick(m.key);
      else if(m.key==='LK')phase('LK',1);
      else if(m.key==='HK')phase(A.HK?'HK':'LK',3);
      else if(m.key==='cHP')phase('upper',2);
      else if((m.type==='rising'||m.key==='risingX')&&A.upper){const up=Math.max(0,A.upper.findIndex(fr=>fr.x));const u=up||2;use('upper',t<m.su?Math.max(0,u-2):airborne(f)?(f.vy<0?u:Math.min(A.upper.length-1,u+1)):Math.max(0,u-1))}
      else if(m.type==='rush'&&A.special)phase('special',2);
      else if(m.type==='fireball'||(m.super&&m.proj))phase('fireball',2);
      break}
    case 'hitstun': {const HS=f.vis.gut?A.hitB:A.hitH; if(HS&&HS.length>=5&&f.stun<900){use(f.vis.gut?'hitB':'hitH',f.stun<=4?4:f.stun<=10?3:f.t<3?1:2);L.rot=0;break}} if(f.stun<=4&&f.stun<900)use('hit',2);else{const g=f.vis.gut;use('hit',g?(f.t<3?0:1):0);L.rot=(g?.07:-.09)*Math.min(1,f.vis.hit/6+.3)*(f.vis.hitK+.4)} break;
    case 'dizzy': if(A.hitB&&A.hitB.length>=5){use('hitB',f.t<6?3:2);break} use('hit',f.t<6?2:1); break;
    case 'taunt': if(A.taunt)use('taunt',f.t<12?0:f.t<44?1:2); else use('win',f.t<12?0:1); break;
    case 'powerup': if(A.super)use('super',A.super.length>=8?(Math.floor(f.t/10)%2?1:2):0); else use('win',1); break;
    case 'launched':{
      if(A.koA&&A.koA.length>=6){if(f.out){use('koA',2);L.rot=-f.t*.09;break}use('koA',f.bounced?4:f.t<4?0:f.vy<0?1:2);break}
      const F=A.fall; if(!F)break;
      if(f.out){use('fall',1);L.rot=-f.t*.09;break}
      // in volo: la posa più "distesa" tra le prime due, mai una posa raccolta; dopo il rimbalzo: quasi a terra
      const flat=i=>F[i]&&F[i].r?F[i].r[2]/F[i].r[3]:0;
      if(f.bounced)use('fall',2);
      else if(f.t<6||flat(1)<.95)use('fall',0);
      else use('fall',1);
      if(!f.bounced&&f.t>=6&&flat(1)<.95)L.rot=-clamp((f.t-6)*.02,0,.35);
      break}
    case 'dash': if(A.dash&&(f.dashDir>0||f.rush)){use('dash',f.t<2?1:f.t<(f.rush?16:9)?2:3);break} if(A.walkB&&f.dashDir<0){use('walkB',Math.min(A.walkB.length-1,f.t>>2));break} break;
    case 'knockdown': case 'ko': case 'defeated': if(f.state==='defeated'&&f.hp>0&&A.lose&&A.lose.length>=6){use('lose',[0,1,2,5][seqT(f.t,[12,14,16,999])]);break}
      if(A.koA&&A.koA.length>=6&&!(f.quickRise&&A.roll&&f.state==='knockdown')){if(f.state==='knockdown')use('koA',f.t<5?3:5);else use('koB',0);break} if(f.quickRise&&A.roll&&f.state==='knockdown'){use('roll',f.t<6?0:1);break} use('fall',A.rise?3:2); break;
    case 'wakeup': if(A.koB&&A.koB.length>=6&&!(f.rolled&&A.roll)){use('koB',Math.min(5,1+Math.floor(f.t/3)));break} if(f.rolled&&A.roll){use('roll',f.t<8?2:3);break} if(A.rise){use('rise',f.t<5?0:f.t<10?1:2);break} if(f.t<9)use('fall',3); else if(A.idle)use('idle',0); break;
    case 'win':{if(f._w2r!==G.round){f._w2r=G.round;f._w2=!!(A.win2&&A.win2.length>=8&&Math.random()<.5)}
      if(f._w2){use('win2',seqT(f.t,[8,9,10,12,40,26,16,999]));break}
      const n=A.win.length;if(f.t<8)use('win',0);else if(f.t<40)use('win',Math.min(1,n-1));else use('win',n-1-(Math.floor((f.t-40)/26)%2&&n>2?1:0));break}
  }
}
// ------------------------------------------------------------
//  Colori alternativi: 'alt' cambia i vestiti, 'shadow' è il boss segreto
// ------------------------------------------------------------
function rgb2hsv(r,g,b){const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;let h=0;
  if(d){if(mx===r)h=((g-b)/d)%6;else if(mx===g)h=(b-r)/d+2;else h=(r-g)/d+4;h*=60;if(h<0)h+=360}
  return [h,mx?d/mx:0,mx/255]}
function hsv2rgb(h,s,v){const c=v*s,x=c*(1-Math.abs((h/60)%2-1)),m=v-c;let r,g,b;
  [r,g,b]=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];
  return [(r+m)*255,(g+m)*255,(b+m)*255]}
function palImg(im,pal){
  if(!im)return im;
  const cache=im._pal||(im._pal={}); if(cache[pal])return cache[pal];
  const c=document.createElement('canvas');c.width=im.width;c.height=im.height;
  const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);
  try{
    const d=x.getImageData(0,0,c.width,c.height),p=d.data;
    for(let i=0;i<p.length;i+=4){
      if(p[i+3]<8)continue;
      const r=p[i],g=p[i+1],b=p[i+2];
      if(pal==='shadow'){
        const l=(r*.3+g*.59+b*.11)/255;
        p[i]=40+l*120;p[i+1]=10+l*40;p[i+2]=70+l*170;
      } else {
        let [h,sa,v]=rgb2hsv(r,g,b);
        // pelle, capelli castani, barba, catenine d'oro: arancio-marroni, restano naturali
        const warm=h>=4&&h<=52&&v>.12;
        if(pal==='gold'||pal[0]==='h'){
          if(warm||sa<.3)continue; // pelle intatta; neri, grigi e bianchi intatti
          if(pal==='gold'){[p[i],p[i+1],p[i+2]]=hsv2rgb(44+(v-.5)*10,Math.min(.95,.55+sa*.4),Math.min(1,.28+v*.85));continue}
          h=(h+(+pal.slice(1)))%360;
          // il nuovo colore non deve finire nella zona della pelle (sembrerebbe un altro incarnato)
          if(h>=4&&h<=52)h=h<28?350:62;
          [p[i],p[i+1],p[i+2]]=hsv2rgb(h,Math.min(1,sa*1.08),v);continue}
        const skin=h>=8&&h<=42&&sa>.18&&sa<.72&&v>.35;
        if(skin)continue;
        if(sa<.22&&v<.35){ // nero/grigio scuro dei vestiti -> blu notte
          [p[i],p[i+1],p[i+2]]=hsv2rgb(215,.55,Math.max(.12,v*1.1));continue}
        if(sa<.15)continue; // bianchi e grigi
        h=(h+150)%360;[p[i],p[i+1],p[i+2]]=hsv2rgb(h,Math.min(1,sa*1.05),v);
      }
    }
    x.putImageData(d,0,0);
  }catch(e){return cache[pal]=im}
  return cache[pal]=c;
}
function warmPalette(f){
  if(!f.pal)return;
  const id=f.c.id;(IMG.chars[id]||[]).forEach(im=>palImg(im,f.pal));palImg(IMG.portrait[id],f.pal);
  const A=IMG.anim[id];if(A){const fr=Object.values(A).flat().find(x=>x);if(fr)palImg(fr.atlas,f.pal)}
}
// con l'AURA il lottatore si gonfia: più alto e più grosso (cresce durante la carica, si sgonfia alla fine)
// corporatura: [larghezza, altezza] (gli ultimi arrivati più massicci, lo Stallion più alto di tutti)
const BODY={blueace:[1.16,1.02],marco:[1.16,1.02],stallion:[1.2,1.1]};
function bodyScale(ctx,f){const b=BODY[f.c.id];if(b)ctx.scale(b[0],b[1])}
function auraGrow(f){
  if(!f||f.state==='x')return 0;
  if(f.state==='powerup'){const k=G.freeze>0&&G.freezeAura?1-G.freeze/36:1;const e=Math.min(1,k*1.15);return e<1?e+Math.sin(e*Math.PI*5)*.08*(1-e):1}
  if(f.aura>0)return Math.min(1,f.aura/40)*(1+.025*Math.sin(G.frame*.18));
  return 0;
}
// contorno scuro dei lottatori (come nei picchiaduro arcade): calcolato per fotogramma a mezza risoluzione, pochi in memoria
const OUTL=new Map();
function outlineOf(src,r,w,h){
  const s=Math.max(.5,RS*.5),key=(src.src||src._k||(src._k=Math.random().toString(36)))+'|'+(r?r.join(','):'')+'|'+Math.round(w)+'|'+s;
  let o=OUTL.get(key);if(o){OUTL.delete(key);OUTL.set(key,o);return o}
  const p=Math.max(2,Math.round(2.2*s)),cw=Math.ceil(w*s)+p*2,ch=Math.ceil(h*s)+p*2,c=document.createElement('canvas');c.width=cw;c.height=ch;const q=c.getContext('2d');
  const d=(ox,oy)=>r?q.drawImage(src,r[0],r[1],r[2],r[3],p+ox,p+oy,cw-p*2,ch-p*2):q.drawImage(src,p+ox,p+oy,cw-p*2,ch-p*2);
  for(const [ox,oy] of [[-p,0],[p,0],[0,-p],[0,p],[-p*.7,-p*.7],[p*.7,-p*.7],[-p*.7,p*.7],[p*.7,p*.7]])d(ox,oy);
  q.globalCompositeOperation='source-in';q.fillStyle='rgba(14,8,20,.88)';q.fillRect(0,0,cw,ch);
  o={c,p:p/s};OUTL.set(key,o);if(OUTL.size>40)OUTL.delete(OUTL.keys().next().value);return o}
function drawFighterImage(f,L,alpha=1,x=f.x,y=f.y,face=f.face,mode){
  let im=null,anc,k=charScale(f);
  if(L.anim){const fr=IMG.anim[cidOf(f)]?.[L.anim.set]?.[L.anim.i];if(fr){im=fr;const d=ANIM[cidOf(f)][L.anim.set][L.anim.i];anc=d.a;k*=d.k}}
  if(!im){const ci=cidOf(f),pi=ci===f.c.id?L.pose:0;im=IMG.chars[ci][pi];anc=ANCHORS[ci][pi]}
  if(!im)return;
  let src=im,r=null;
  if(im.atlas){src=im.atlas;r=im.r}
  if(f.pal)src=palImg(src,f.pal);
  const w=im.width*k,h=im.height*k;
  ctx.save();
  ctx.globalAlpha=alpha;
  if(mode)ctx.globalCompositeOperation=mode;
  const amp=3+8*(f.vis&&f.vis.hitK||.4);
  let px=sx(x)+(f.jitter>0?(G.frame%2?amp:-amp)*Math.min(1,f.jitter/6+.3):0)+(L.ox||0), py=y-(L.lift||0)+(L.oy||0);
  ctx.translate(px,py);
  ctx.scale(face,1);
  if(L.lying){
    ctx.translate(h*.5,-anc*w*.92);
    ctx.rotate(L.rot);
  } else if(L.rot){
    ctx.translate(0,-h*.45);ctx.rotate(L.rot);ctx.translate(0,h*.45);
  }
  if(L.spin){ctx.translate(0,-h*.5);ctx.scale(Math.cos(G.frame*.5)>0?1:-1,1);ctx.translate(0,h*.5)}
  bodyScale(ctx,f);{const g=auraGrow(f);if(g)ctx.scale(1+.17*g,1+.13*g)}
  ctx.scale(L.sxk||1,L.sy||1);
  if(r)ctx.drawImage(src,r[0],r[1],r[2],r[3],-anc*w+(L.dx||0)*f.sz,-h,w,h);
  else ctx.drawImage(src,-anc*w+(L.dx||0)*f.sz,-h,w,h);
  ctx.restore();
}

// fotogramma intermedio: per 2 tick dopo un cambio di posa nei colpi resta una traccia della posa precedente,
// così il passaggio sembra un movimento continuo e non uno scatto fra disegni fermi
function blendPrev(f,L){
  const a=L.anim,B=f._bl||(f._bl={k:'',prev:null,at:-9});
  if(!a){B.k='';B.prev=null;return}
  const k=a.set+'|'+a.i;
  if(k!==B.k){if(B.k&&f.state==='attack'){B.prev=B.cur;B.at=G.frame}else B.prev=null;B.k=k;B.cur={set:a.set,i:a.i}}
  const d=G.frame-B.at;
  const NA=ANIM[cidOf(f)]&&ANIM[cidOf(f)][a.set];if(B.prev&&NA&&NA.length<8&&d>=0&&d<3&&f.state==='attack'){const P=Object.assign({},L,{anim:B.prev});
    drawFighterImage(f,P,d<1?.45:d<2?.25:.12)}
}
function drawFighter(f,noSpirit){
  if(typeof FATAL!=='undefined'&&FATAL&&FATAL.l===f&&FATAL.t>=36){drawFatalLoser(f);return}
  const L=fighterLook(f);
  if(f.vis.io){L.ox=f.vis.io.ox;L.oy=f.vis.io.oy}
  // scie (scatti, super)
  if(f.vis.turn>0){L.sxk=1-.12*f.vis.turn/6}
  if(!noSpirit)drawSpirit(f,L);
  if(!fxLite())vfxTrail(f,L);
  if(f.aura>0||f.state==='powerup'||f.c.id==='blueace')drawAura(f,L,false);
  // Drive: alone verde (rush e impact), grigio (burnout), anello blu (parata)
  {const di=f.state==='attack'&&f.move&&f.move.drive,rush=f.state==='dash'&&f.rush||f.rushT>0&&f.state==='attack';
   if(di||rush){const cx=sx(f.x),cy=f.y-f.c.h*.5,r=f.c.h*(di?.75+Math.sin(G.frame*.6)*.06:.6),g=ctx.createRadialGradient(cx,cy,0,cx,cy,r);
     g.addColorStop(0,'rgba(120,255,170,.0)');g.addColorStop(.55,`rgba(60,240,130,${di?.45:.3})`);g.addColorStop(1,'rgba(20,200,90,0)');
     ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(cx,cy,r*.75,r,0,0,7);ctx.fill();
     if(di&&f.t<f.move.su)for(let i=0;i<6;i++){const a=G.frame*.25+i*1.05,rr=r*(1-(f.t/f.move.su)*.6);ctx.strokeStyle='rgba(140,255,190,.7)';ctx.lineWidth=4;ctx.beginPath();ctx.arc(cx,cy,rr,a,a+.6);ctx.stroke()}
     ctx.restore()}}
  blendPrev(f,L);
  if((f.night||(f.trans&&G.midT>30))&&typeof ctx.filter==='string'&&!fxLite()){ctx.save();ctx.filter=`drop-shadow(0 0 10px ${f.c.color}) drop-shadow(0 0 22px ${f.c.color})`;drawFighterImage(f,L,.85);ctx.restore()}
  if(f.burnout&&typeof ctx.filter==='string'){ctx.save();ctx.filter='saturate(.25) brightness(.85)';drawFighterImage(f,L,1);ctx.restore()}
  else drawFighterImage(f,L,1);
  if(f.state==='attack'&&f.move&&f.move.drive&&f.t<f.move.su&&G.frame%6<3)drawFighterImage(f,L,.35,f.x,f.y,f.face,'lighter');
  if(f.guardFx>0){const k=f.guardFx/14,cx=sx(f.x+f.face*f.c.h*.18),cy=f.y-f.c.h*(f.crouching?.35:.55);f.guardFx--;
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.75*k;ctx.strokeStyle='#7fd8ff';ctx.lineWidth=5;
    for(let i=0;i<2;i++){ctx.beginPath();ctx.ellipse(cx,cy,f.c.h*(.16+i*.06)*(1.15-k*.15),f.c.h*(.42+i*.08)*(1.15-k*.15),0,-1.2,1.2,f.face<0);ctx.stroke()}
    ctx.fillStyle='rgba(120,210,255,.18)';ctx.beginPath();ctx.ellipse(cx,cy,f.c.h*.2,f.c.h*.45,0,0,7);ctx.fill();ctx.restore()}
  if(f.parryFx>0){const k=1-f.parryFx/24,cx=sx(f.x),cy=f.y-f.c.h*.55;ctx.save();ctx.globalAlpha=1-k;ctx.strokeStyle='#4dd2ff';ctx.lineWidth=8*(1-k)+2;ctx.beginPath();ctx.ellipse(cx,cy,f.c.h*(.35+k*.6),f.c.h*(.55+k*.5),0,0,7);ctx.stroke();ctx.restore();
    if(f.parryFx>14)drawFighterImage(f,L,.6,f.x,f.y,f.face,'lighter')}
  if(f.burnout){ctx.save();ctx.globalAlpha=.5;for(let i=0;i<3;i++){const k=((G.frame+i*20)%60)/60;ctx.fillStyle='#8a8f99';ctx.beginPath();ctx.arc(sx(f.x)+Math.sin(G.frame*.05+i*2)*20,f.y-f.c.h*1.02-k*60,8+k*14,0,7);ctx.globalAlpha=.45*(1-k);ctx.fill()}ctx.restore()}
  if(f.aura>0||f.state==='powerup'||f.c.id==='blueace')drawAura(f,L,true);
  // onda della super del DJ
  if(f.state==='attack'&&f.move&&f.move.wave&&f.t>=f.move.su&&f.t<f.move.su+f.move.ac){
    const k=(f.t-f.move.su)/f.move.ac;
    for(let i=0;i<3;i++){const kk=(k*3+i/3)%1;kiCell(2,sx(f.x+f.face*80),f.y-f.c.h*.5,120+520*kk,G.frame*.1+i,1,(1-kk)*.9)}
  }
  if(f.flash>0) drawFighterImage(f,L,.55*f.flash/5,f.x,f.y,f.face,'lighter');
  if(f.state==='dizzy')drawDizzy(f);
  if(f.invuln>0&&f.state==='wakeup'&&G.frame%4<2) drawFighterImage(f,L,.25,f.x,f.y,f.face,'lighter');
  // scia del colpo: un arco che mostra la traiettoria di calci e pugni
  if(f.state==='attack'&&f.move&&f.move.box&&f.t>=f.move.su-2&&f.t<f.move.su+f.move.ac+4&&!fxLite()){
    const m=f.move,b=worldBox(f,m.box),kick=/K/.test(m.key||''),k=Math.min(1,(f.t-m.su+2)/(m.ac+3)),fade=f.t<m.su+m.ac?1:1-(f.t-m.su-m.ac)/4;
    const cx=sx(f.x),cy=f.y-f.c.h*(kick?.42:.62),tx=sx(f.face>0?b.x+b.w:b.x),ty=b.y+b.h/2,r=Math.hypot(tx-cx,ty-cy),a1=Math.atan2(ty-cy,tx-cx),sw=(kick?1.3:.7)*(m.heavy?1.2:1);
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
    for(const [w,al] of [[22,.12],[11,.3],[4,.75]]){ctx.strokeStyle=f.c.id==='blueace'?`rgba(255,215,80,${al*fade})`:`rgba(255,255,255,${al*fade})`;ctx.lineWidth=w*(m.heavy?1.3:1);ctx.beginPath();
      const s0=f.face>0?a1+sw*(1-k)+.05:a1-sw*(1-k)-.05;ctx.arc(cx,cy,r,f.face>0?a1+sw:a1-sw,f.face>0?Math.min(s0,a1+sw):Math.max(s0,a1-sw),f.face>0);ctx.arc(cx,cy,r,f.face>0?a1+sw:a1-sw,a1,f.face>0);ctx.stroke()}
    ctx.restore()}
  // linee di velocità nei colpi pesanti
  if(f.state==='attack'&&f.move&&f.move.heavy&&f.t>=f.move.su&&f.t<f.move.su+f.move.ac+2&&f.move.box){
    const b=worldBox(f,f.move.box);ctx.save();ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=3;
    for(let i=0;i<4;i++){const yy=b.y+b.h*(.2+.2*i);const x0=f.face>0?b.x-40:b.x+b.w+40;ctx.beginPath();ctx.moveTo(sx(x0),yy);ctx.lineTo(sx(x0-f.face*(60+i*15)),yy);ctx.stroke()}
    ctx.restore();
  }
}

// ------------------------------------------------------------
//  AURA: fiamme di energia attorno al lottatore (5 secondi)
// ------------------------------------------------------------
function drawAura(f,L,front){
  const fade=f.state==='powerup'?1:f.aura>0?Math.min(1,f.aura/40):(f.c.id==='blueace'?.6:0),pulse=.8+.2*Math.sin(G.frame*.35);
  const x=sx(f.x)+(L.ox||0),y=f.y+(L.oy||0),h=f.c.h*(1+.13*auraGrow(f)),w=h*.42*(1+.1*auraGrow(f)),col=f.c.color||'#ffcf2e',T=G.frame;
  ctx.save();
  if(!front){
    const g=ctx.createRadialGradient(x,y-h*.5,10,x,y-h*.5,h*.8);
    g.addColorStop(0,col+'66');g.addColorStop(.5,col+'22');g.addColorStop(1,col+'00');
    ctx.fillStyle=g;ctx.globalAlpha=fade*pulse;ctx.beginPath();ctx.ellipse(x,y-h*.5,w*1.7,h*.8,0,0,Math.PI*2);ctx.fill();
    ctx.restore();if(!fxLite())auraSilhouette(f,L,x,col,fade*pulse);ctx.save();
  }
  // lingue di fuoco che salgono dal corpo
  const n=front?6:14;
  for(let i=0;i<n;i++){
    const ph=(T*.05+i*.618+(front?.31:0))%1,side=((i*37)%17)/17-.5;
    const bx=x+side*w*1.4+Math.sin(T*.13+i)*8*f.sz,by=y-10-ph*h*.95,len=(100+((i*53)%60))*(1-ph*.4)*(front?.6:1)*f.sz,wid=(9+((i*29)%8))*(1-ph*.5)*f.sz;
    ctx.globalAlpha=Math.min(1,fade*(1-ph)*(front?.6:.95));
    const gr=ctx.createLinearGradient(bx,by,bx,by-len);gr.addColorStop(0,col);gr.addColorStop(.6,col+'99');gr.addColorStop(1,col+'00');
    ctx.fillStyle=gr;ctx.beginPath();ctx.moveTo(bx-wid,by);
    ctx.quadraticCurveTo(bx-wid*.7+Math.sin(T*.2+i)*8,by-len*.55,bx+Math.sin(T*.25+i*2)*10,by-len);
    ctx.quadraticCurveTo(bx+wid*.7+Math.sin(T*.18+i)*8,by-len*.55,bx+wid,by);ctx.fill();
    ctx.globalCompositeOperation='lighter';ctx.globalAlpha*=.5;ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(bx,by-len*.25,wid*.3,len*.2,0,0,Math.PI*2);ctx.fill();ctx.globalCompositeOperation='source-over';
  }
  if(front)for(let i=0;i<12;i++){const ph=(T*.03+i*.137)%1;ctx.globalAlpha=fade*(1-ph);ctx.fillStyle=i%2?'#fff':col;
    ctx.fillRect(x+Math.sin(i*2.3+T*.05)*w*1.3,y-h*(.1+ph*1.1),5,5)}
  ctx.restore();
  if(front&&G.frame%3===0)drawFighterImage(f,L,.18*fade,f.x,f.y,f.face,'lighter');
  if(f.state==='powerup'){const k=G.freeze>0&&G.freezeAura?1-G.freeze/36:Math.min(1,f.t/22);ctx.save();ctx.strokeStyle=col;ctx.lineWidth=12*(1-k)+2;ctx.globalAlpha=1-k;
    ctx.beginPath();ctx.ellipse(x,y-h*.5,40+k*h*.9,20+k*h*.6,0,0,Math.PI*2);ctx.stroke();ctx.restore()}
}
const AURA_CV=document.createElement('canvas');
function auraSilhouette(f,L,x,col,a){
  let im=null,anc,k=charScale(f);
  if(L.anim){const fr=IMG.anim[cidOf(f)]?.[L.anim.set]?.[L.anim.i];if(fr){im=fr;const d=ANIM[cidOf(f)][L.anim.set][L.anim.i];anc=d.a;k*=d.k}}
  if(!im){im=IMG.chars[f.c.id][L.pose];anc=ANCHORS[f.c.id][L.pose]}
  if(!im)return;
  const src=im.atlas||im,r=im.r||[0,0,im.width,im.height],w=Math.round(im.width*k),h=Math.round(im.height*k);
  const c=AURA_CV;if(c.width<w+40)c.width=w+40;if(c.height<h+40)c.height=h+40;const g=c.getContext('2d');
  g.clearRect(0,0,c.width,c.height);g.globalCompositeOperation='source-over';g.drawImage(src,r[0],r[1],r[2],r[3],20,20,w,h);
  g.globalCompositeOperation='source-in';g.fillStyle=col;g.fillRect(0,0,c.width,c.height);
  ctx.save();
  ctx.translate(x,f.y+(L.oy||0));ctx.scale(f.face,1);bodyScale(ctx,f);{const gg=auraGrow(f);if(gg)ctx.scale(1+.17*gg,1+.13*gg)}ctx.scale(L.sxk||1,L.sy||1);
  const ox=-anc*w+(L.dx||0)*f.sz-20,oy=-h-20,sp=(5+2*Math.sin(G.frame*.3))*f.sz;
  for(const [dx,dy,al] of [[-sp,0,.7],[sp,0,.7],[0,-sp*1.3,.75],[-sp*.7,-sp*.7,.6],[sp*.7,-sp*.7,.6]]){ctx.globalAlpha=a*al;ctx.drawImage(c,0,0,w+40,h+40,ox+dx,oy+dy,w+40,h+40)}
  ctx.restore();
}
function drawDizzy(f){
  const cx=sx(f.x)+Math.sin(G.frame*.09+1)*10,cy=f.y-f.c.h*1.02;
  ctx.save();
  for(let i=0;i<5;i++){
    const a=G.frame*.11+i*Math.PI*2/5,x=cx+Math.cos(a)*62*f.sz,y=cy+Math.sin(a)*16*f.sz,s=(Math.sin(a)>0?1:.7)*13*f.sz;
    ctx.globalAlpha=Math.sin(a)>0?1:.6;ctx.fillStyle=i%2?'#ffe14d':'#fff6c2';ctx.strokeStyle='#7a4a00';ctx.lineWidth=2;
    ctx.beginPath();for(let k=0;k<10;k++){const r=k%2?s*.45:s,t=k*Math.PI/5-Math.PI/2+G.frame*.05;ctx.lineTo(x+Math.cos(t)*r,y+Math.sin(t)*r)}ctx.closePath();ctx.fill();ctx.stroke();
  }
  ctx.restore();
}
function drawShadow(f){if(typeof FATAL!=='undefined'&&FATAL&&FATAL.l===f&&FATAL.gone)return;
  const hgt=FLOOR-f.y, s=Math.max(.35,1-hgt/420);
  ctx.save();ctx.fillStyle=`rgba(0,0,0,${.38*s})`;ctx.beginPath();
  const lying=f.state==='knockdown'||f.state==='ko';
  const io=f.vis&&f.vis.io,ox=io?io.ox:0,ks=io?Math.max(.2,1+io.oy/700):1;
  ctx.ellipse(sx(f.x+ox),FLOOR+4,(lying?95:70)*f.sz*s*ks,14*s*ks,0,0,Math.PI*2);ctx.fill();ctx.restore();
}

// ------------------------------------------------------------
//  Effetti
// ------------------------------------------------------------
function kiCell(i,x,y,w,rot=0,flip=1,alpha=1){
  const im=IMG.fx.ki; if(!im)return;
  const cw=im.width/2,ch=im.height/2,h=w*ch/cw;
  ctx.save();ctx.globalAlpha=alpha;ctx.globalCompositeOperation='lighter';ctx.translate(x,y);ctx.rotate(rot);ctx.scale(flip,1);
  ctx.drawImage(im,(i%2)*cw,Math.floor(i/2)*ch,cw,ch,-w/2,-h/2,w,h);ctx.restore();
}
// scia firmata del personaggio: la testa del disegno sta sul punto (x,y), la coda dietro
function drawSigTrail(id,x,y,dir,len,al,ang){const S=IMG.sig&&IMG.sig[id];if(!S||!S.t)return false;const im=S.t,h=len*im.height/im.width;
  ctx.save();ctx.globalAlpha=al==null?1:al;ctx.translate(x,y);if(ang)ctx.rotate(ang);ctx.scale(dir<0?-1:1,1);ctx.drawImage(im,-len*.97,-h/2,len,h);ctx.restore();return true}
function drawSigImpact(id,x,y,size,al,rot){const S=IMG.sig&&IMG.sig[id];if(!S||!S.i)return false;const im=S.i,w=size,h=size*im.height/im.width;
  ctx.save();ctx.globalAlpha=al;ctx.translate(x,y);if(rot)ctx.rotate(rot);ctx.drawImage(im,-w/2,-h/2,w,h);ctx.restore();return true}
function drawSigFx(){if(!G.sigFx)return;for(const s of G.sigFx){const k=s.t/s.life,pop=k<.15?.5+k/.15*.6:1.1+k*.25;drawSigImpact(s.id,sx(s.x),s.y,s.size*pop,k<.6?1:1-(k-.6)/.4,s.rot)}}
// colpi di energia disegnati (fuoco, energia blu, palla di fuoco, fulmine viola, energia verde)
const FXP={img:null,ok:false};
// contorno degli effetti: bordo scuro netto attorno all'energia, così non sembra un adesivo sfocato
function fxOutline(img,cols){try{const W=img.naturalWidth,H=img.naturalHeight,c=document.createElement('canvas');c.width=W;c.height=H;const q=c.getContext('2d');
  // contorno di luce: alone sfumato del colore dell'energia attorno alla forma (non un bordo disegnato)
  const m=document.createElement('canvas');m.width=W;m.height=H;const mq=m.getContext('2d');mq.drawImage(img,0,0);const d=mq.getImageData(0,0,W,H),a=d.data;
  for(let i=0;i<a.length;i+=4){const v=a[i+3]>60?255:0;a[i]=a[i+1]=a[i+2]=0;a[i+3]=v}mq.putImageData(d,0,0);
  const RH=128;
  for(let r=0;r*RH<H;r++){const col=cols[r];if(!col)continue;
    const g=document.createElement('canvas');g.width=W;g.height=RH;const gq=g.getContext('2d');
    for(const [rad,al] of [[16,.10],[11,.16],[7,.24],[4,.34],[2,.45]]){gq.globalAlpha=al;for(let k=0;k<12;k++){const t=k/12*Math.PI*2;gq.drawImage(m,0,r*RH,W,RH,Math.cos(t)*rad,Math.sin(t)*rad,W,RH)}}
    gq.globalAlpha=1;gq.globalCompositeOperation='source-in';gq.fillStyle=col;gq.fillRect(0,0,W,RH);
    gq.globalCompositeOperation='destination-out';gq.globalAlpha=.85;gq.drawImage(m,0,r*RH,W,RH,0,0,W,RH);
    q.drawImage(g,0,r*RH)}
  q.drawImage(img,0,0);return c}catch(e){return img}}
function fxpLoad(){if(FXP.img)return;const im=new Image();FXP.img=im;im.onload=()=>{FXP.img=fxOutline(im,['rgba(255,150,50,.9)','rgba(90,180,255,.9)','rgba(255,120,40,.9)','rgba(185,110,255,.9)','rgba(90,255,150,.9)']);FXP.ok=true};im.src='assets/ui/fxproj.webp?v=3'}
function fxpRow(p){if(p.super)return 2;const col=(p.owner&&p.owner.c.color)||'#ff8b3d';const m=/^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(col);if(!m)return 0;
  const r=parseInt(m[1],16),g=parseInt(m[2],16),b=parseInt(m[3],16),mx=Math.max(r,g,b),mn=Math.min(r,g,b);if(mx-mn<40)return 1;
  let h=mx===r?((g-b)/(mx-mn))%6:mx===g?(b-r)/(mx-mn)+2:(r-g)/(mx-mn)+4;h*=60;if(h<0)h+=360;
  return h<55||h>=335?0:h<160?4:h<255?1:3}
function drawFxProj(p,x,y,flip){fxpLoad();if(!FXP.ok)return false;const t=p.t||0,fr=t<3?0:t<6?1:t<9?2:(Math.floor(t/4)%2?3:4),row=fxpRow(p);
  const w=p.size*(p.super?4.4:3.3),h=w/2;ctx.save();ctx.translate(x,y);ctx.scale(flip<0?-1:1,1);
  // alone di luce attorno all'energia (contorno luminoso: non sembra più un adesivo)
  const GC=['255,140,40','80,170,255','255,110,30','170,90,255','70,255,140'][row]||'255,180,80',gr=h*(.9+.08*Math.sin(t*.5));
  ctx.globalCompositeOperation='lighter';const gg=ctx.createRadialGradient(-w*.12,0,0,-w*.12,0,gr);gg.addColorStop(0,`rgba(${GC},.55)`);gg.addColorStop(.5,`rgba(${GC},.18)`);gg.addColorStop(1,`rgba(${GC},0)`);
  ctx.fillStyle=gg;ctx.beginPath();ctx.ellipse(-w*.2,0,gr*1.5,gr,0,0,7);ctx.fill();ctx.globalCompositeOperation='source-over';
  const W2=w*1.5,X2=-w*.34-W2/2;
  ctx.drawImage(FXP.img,fr*384,row*128,384,128,X2,-h/2,W2,h);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.35;ctx.drawImage(FXP.img,fr*384,row*128,384,128,X2,-h/2,W2,h);ctx.restore();return true}
function drawProjectile(p){
  if(p.fx==='none')return;
  const x=sx(p.x),y=p.y,flip=Math.sign(p.vx)||1;
  if(drawFxProj(p,x,y,flip))return;
  if(p.owner&&drawSigTrail(p.owner.c.id,x+flip*p.size*.4,y,flip,(p.super?620:420)*(p.size/90),1)){if(p.super)kiCell(1,x,y,p.size*.8,G.frame*.2,1,.55);return}
  if(p.fx===0){ // cometa
    kiCell(0,x-flip*p.size*.25,y,p.size*1.6,0,flip,.95);
    if(p.super){kiCell(1,x,y,p.size*.9,G.frame*.2,1,.7)}
  } else if(p.fx===2){ // onda sonora
    const pul=1+Math.sin(p.t*.5)*.08;kiCell(2,x,y,p.size*1.15*pul,p.t*.15,flip,.95);
  } else if(p.fx===3){ kiCell(3,x,y,p.size*1.2,p.t*.3,1,.95);kiCell(3,x-flip*30,y,p.size*.8,-p.t*.2,1,.5)
  } else { kiCell(1,x,y,p.size*1.05*(1+Math.sin(p.t*.4)*.05),p.t*.12,1,.95) }
}
// foglio effetti disegnati: 0 scintilla, 1 esplosione, 2 sabbia, 3 onda d'urto (6 fotogrammi ciascuno)
const FXH={img:null,ok:false};
function fxhLoad(){if(FXH.img)return;const im=new Image();FXH.img=im;im.onload=()=>{FXH.img=fxOutline(im,['rgba(255,220,120,.85)','rgba(255,140,50,.85)',null,'rgba(110,190,255,.85)']);FXH.ok=true};im.src='assets/ui/fxhit.webp?v=2'}
function fxhDraw(row,k,x,y,w,base){fxhLoad();if(!FXH.ok)return false;const fr=Math.min(5,Math.floor(k*6)),h=w/2;ctx.drawImage(FXH.img,fr*384,row*128,384,128,x-w*.75,base?y-h*.88:y-h/2,w*1.5,h);return true}
function drawSpark(s){
  const k=s.t/s.life, x=sx(s.x), y=s.y;
  if(s.kind==='light'||s.kind==='heavy'||s.kind==='super'||s.kind==='dustfx'){ctx.save();
    const ok=s.kind==='light'?fxhDraw(0,k,x,y,230):s.kind==='heavy'?fxhDraw(1,k,x,y,300):s.kind==='super'?fxhDraw(1,k,x,y,420):fxhDraw(2,k,x,y,s.r,true);
    ctx.restore();if(ok)return;if(s.kind==='dustfx')return}
  ctx.save();
  if(s.kind==='ember'){const k2=s.t/s.life;ctx.globalCompositeOperation='lighter';ctx.globalAlpha=(1-k2)*.9;ctx.fillStyle=k2<.4?'#ffd36b':'#ff4d2a';ctx.beginPath();ctx.arc(sx(s.x+s.vx*s.t),s.y+s.vy*s.t,s.r*(1-k2*.5),0,7);ctx.fill();ctx.restore();return}
  if(s.kind==='dust'){ctx.globalAlpha=(1-k)*.5;ctx.fillStyle='#d9c3a0';ctx.beginPath();ctx.arc(x+s.vx*s.t,y+s.vy*s.t,s.r*(1+k),0,7);ctx.fill();ctx.restore();return}
  const big=s.kind==='super'?2.1:s.kind==='heavy'?1.45:s.kind==='block'?1:.95;
  const col=s.kind==='block'?'#7fd8ff':s.kind==='armor'?'#ff9b3d':s.kind==='super'?'#fff27a':'#fff4c2';
  ctx.globalCompositeOperation='lighter';
  if(s.kind!=='block'&&k<.6) kiCell(3,x,y,150*big*(.6+k),s.rot,1,(1-k/.6)*.9);
  ctx.strokeStyle=col;ctx.lineWidth=Math.max(1,5*big*(1-k));ctx.globalAlpha=1-k;
  const n=s.kind==='block'?6:10;
  for(let i=0;i<n;i++){
    const a=s.rot+i*(Math.PI*2/n)+(s.kind==='block'?Math.PI/2:0), r0=18*big*k+6, r1=r0+(40+((i*37)%30))*big*(1-k*.5);
    ctx.beginPath();ctx.moveTo(x+Math.cos(a)*r0,y+Math.sin(a)*r0);ctx.lineTo(x+Math.cos(a)*r1,y+Math.sin(a)*r1);ctx.stroke();
  }
  ctx.beginPath();ctx.arc(x,y,(14+50*k)*big,0,7);ctx.lineWidth=3*(1-k);ctx.stroke();
  if(s.kind==='block'){ctx.globalAlpha=(1-k)*.5;ctx.fillStyle='#4cc3ff';ctx.beginPath();ctx.arc(x,y,30*(1-k)+10,0,7);ctx.fill()}
  ctx.restore();
}

// ------------------------------------------------------------
//  Stage
// ------------------------------------------------------------
// striscioni degli sponsor appesi nello sfondo (coordinate sull'immagine larga 720)
const SPONSOR_POS=[[0,203],[213,128],[351,109],[470,374],[854,165],[1029,215]],SPONSOR_H=128;
const ARENA_BANNERS={};
// MEZZANOTTE: a mezzanotte l'arena diventa indaco, esce la luna e le luci al neon
function midnightSky(){   // lampo bianco al rintocco (il cielo notturno è già nel disegno dell'arena)
  if(!G.midnight||G.midT<40||G.midT>=64)return;ctx.save();ctx.globalAlpha=.85*(1-(G.midT-40)/24);ctx.fillStyle='#fff';ctx.fillRect(-OX,0,W+2*OX,H);ctx.restore();
}
function drawArenaBanners(ox,oy,s){
  const L=ARENA_BANNERS[G.arena],im=IMG.sponsors;if(!L||!im)return;
  ctx.save();if(G.arena==='beach'||G.arena==='moon')ctx.filter='brightness(.72) saturate(.85)';
  for(const [x,y,h,i] of L){const [sx,sw]=SPONSOR_POS[i],hh=h*s,ww=sw*hh/SPONSOR_H,X=ox+x*s,Y=oy+y*s-hh;
    const sway=Math.sin(G.frame*.03+x)*.012;
    ctx.save();ctx.translate(X,Y);ctx.rotate(sway);
    ctx.strokeStyle='rgba(30,30,30,.8)';ctx.lineWidth=Math.max(1,s*.6);ctx.beginPath();ctx.moveTo(-ww*.5+3,2);ctx.lineTo(-ww*.5-4,-6*s);ctx.moveTo(ww*.5-3,2);ctx.lineTo(ww*.5+4,-6*s);ctx.stroke();
    ctx.globalAlpha=.92;ctx.drawImage(im,sx,0,sw,SPONSOR_H,-ww/2,0,ww,hh);ctx.restore()}
  ctx.restore();
}
// fotogramma d'impatto (stile SF6): lampo di raggi dal punto colpito e onda d'urto a terra
// prese delle tecniche: sfera di energia sulle mani di chi afferra (copre l'aggancio con l'avversario)
function drawGrabAura(){
  for(const f of G.fighters){
    const m=f.state==='throwing'?f.throwMove:f.state==='attack'?f.move:null;if(!m||!m.grabPath)continue;
    const o=G.fighters.find(g=>g!==f&&!g.out),h=f.c.h*(f.sz||1);let x,y;
    if(f.state==='throwing'&&o&&o.state!=='thrown')continue;
    if(f.state==='throwing'&&o){x=(f.x+f.face*h*.28+o.x)/2;y=Math.min(f.y-h*.5,o.y-o.c.h*.5)}
    else{x=f.x+f.face*h*.36;y=f.y-h*.56}
    const X=sx(x),pulse=.85+.15*Math.sin(G.frame*.5),r=h*.2*pulse,col=f.c.color;
    ctx.save();ctx.globalCompositeOperation='lighter';
    const g=ctx.createRadialGradient(X,y,0,X,y,r*1.9);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.25,col);g.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=g;ctx.globalAlpha=.95;ctx.beginPath();ctx.arc(X,y,r*1.9,0,7);ctx.fill();
    ctx.strokeStyle=col;ctx.lineWidth=3;ctx.globalAlpha=.9;
    for(let i=0;i<5;i++){const a=G.frame*.3+i*1.26;let px=X,py=y;ctx.beginPath();ctx.moveTo(px,py);
      for(let j=0;j<4;j++){px+=Math.cos(a+j*.7*(i%2?1:-1))*r*.45;py+=Math.sin(a+j*.7)*r*.45;ctx.lineTo(px+(Math.random()-.5)*8,py+(Math.random()-.5)*8)}ctx.stroke()}
    ctx.restore();
  }
}
function drawImpactFrame(){
  const I=G.impact;if(I){I.t++;if(I.t>14){G.impact=null}else{const k=I.t/14,x=sx(I.x),y=I.y,n=I.big?18:12;
    ctx.save();ctx.globalCompositeOperation='lighter';
    for(let i=0;i<n;i++){const a=i/n*Math.PI*2+(i%2)*.12,r0=20+k*40,r1=r0+(I.big?260:170)*(1-k*.6)*(.6+.4*((i*37)%10)/10);
      ctx.strokeStyle=i%3?`rgba(255,255,255,${.85*(1-k)})`:I.col;ctx.globalAlpha=1-k;ctx.lineWidth=(i%3?3:6)*(1-k)+1;ctx.beginPath();ctx.moveTo(x+Math.cos(a)*r0,y+Math.sin(a)*r0);ctx.lineTo(x+Math.cos(a)*r1,y+Math.sin(a)*r1);ctx.stroke()}
    ctx.globalAlpha=(1-k)*.9;ctx.strokeStyle='#fff';ctx.lineWidth=5*(1-k)+1;ctx.beginPath();ctx.arc(x,y,30+k*(I.big?150:100),0,7);ctx.stroke();ctx.restore()}}
  const R=G.shock;if(R){R.t++;if(R.t>24){G.shock=null}else{const k=R.t/24;ctx.save();fxhDraw(3,k,sx(R.x),FLOOR+6,520);ctx.restore();ctx.save();ctx.globalAlpha=(1-k)*.8;ctx.strokeStyle=R.col;ctx.lineWidth=6*(1-k)+1;ctx.beginPath();ctx.ellipse(sx(R.x),FLOOR+4,40+k*240,10+k*30,0,0,7);ctx.stroke();
    ctx.strokeStyle='rgba(255,255,255,.7)';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(sx(R.x),FLOOR+4,30+k*180,7+k*22,0,0,7);ctx.stroke();ctx.restore()}}
}
// ora vera del giocatore sull'arena: alba, tramonto, notte con luci
function todPhase(){const d=new Date(),h=d.getHours()+d.getMinutes()/60;
  if(APP.tod!==undefined)return APP.tod;
  return h>=21||h<5.5?'night':h>=18.5?'dusk':h<8?'dawn':'day'}
const TOD_LIGHTS=[.08,.19,.33,.47,.61,.74,.88];
function drawTimeOfDay(off,bw){
  const p=todPhase();if(p==='day'||['moon','pontile','chiringuito','porto','stadio'].includes(G.arena))return;
  const wt=typeof WX!=='undefined'?WX.type:'';
  ctx.save();ctx.globalCompositeOperation='multiply';
  ctx.fillStyle=p==='night'?(wt==='night'?'rgb(170,180,225)':'rgb(105,120,190)'):p==='dusk'?'rgb(255,190,150)':'rgb(255,215,225)';
  ctx.fillRect(0,0,W,H);ctx.restore();
  ctx.save();ctx.globalCompositeOperation='lighter';
  if(p==='dusk'||p==='dawn'){const g=ctx.createLinearGradient(0,0,0,FLOOR);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.75,p==='dusk'?'rgba(255,110,40,.22)':'rgba(255,170,190,.18)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,FLOOR)}
  if(p==='night'){ // lampioni e luci calde che respirano
    const y=FLOOR-215;
    for(let i=0;i<TOD_LIGHTS.length;i++){const x=off+TOD_LIGHTS[i]*bw;if(x<-80||x>W+80)continue;
      const k=.75+.25*Math.sin((G.frame||0)/37+i*1.7),r=95*k,g=ctx.createRadialGradient(x,y,2,x,y,r);
      g.addColorStop(0,'rgba(255,230,160,.9)');g.addColorStop(.12,'rgba(255,190,90,.45)');g.addColorStop(.4,'rgba(255,150,60,.15)');g.addColorStop(1,'rgba(255,140,40,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)}
    const s=ctx.createLinearGradient(0,FLOOR-60,0,H);s.addColorStop(0,'rgba(255,170,90,0)');s.addColorStop(1,'rgba(255,160,80,.10)');ctx.fillStyle=s;ctx.fillRect(0,FLOOR-60,W,H);
  }
  ctx.restore();
}
function drawStage(){
  if(G.arena==='ring')return drawRingBack();
  const im=typeof lookArena==='function'&&!fxLite()?lookArena(IMG.arena[G.arena],G.arena):IMG.arena[G.arena];if(typeof lookArena==='function'&&fxLite())lookArena(IMG.arena[G.arena],G.arena);
  ctx.fillStyle='#0a0d16';ctx.fillRect(0,0,W,H);
  if(im){
    const bh=Math.max(780,(W+40)*im.height/im.width),bw=im.width*bh/im.height,slack=bw-W;
    const off=-(G.cam.x/(STAGE_W-W))*slack,by=-58+(ARENA_Y[G.arena]||0);
    const paint=img=>{ctx.drawImage(img,off,by,bw,bh);
      if(OX>0){ // lati extra dello schermo intero: l'arena continua specchiata
        if(off>-OX){ctx.save();ctx.translate(off,0);ctx.scale(-1,1);ctx.drawImage(img,0,by,bw,bh);ctx.restore()}
        if(off+bw<W+OX){ctx.save();ctx.translate(off+2*bw,0);ctx.scale(-1,1);ctx.drawImage(img,0,by,bw,bh);ctx.restore()}}};
    paint(im);
    // MEZZANOTTE: a mezzanotte l'arena di giorno sfuma in quella di notte (stessa inquadratura)
    const night=IMG.arena[G.arena+'_n']&&!fxLite()&&typeof lookArena==='function'?lookArena(IMG.arena[G.arena+'_n'],G.arena+'_n'):IMG.arena[G.arena+'_n'];if(G.midnight&&night){ctx.save();ctx.globalAlpha=Math.max(0,Math.min(1,((G.midT||0)-20)/50));paint(night);ctx.restore()}
  }
  if(typeof ctx.filter==='string')ctx.filter='none';
  midnightSky();
  const g=ctx.createLinearGradient(0,FLOOR-40,0,H);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.55)');ctx.fillStyle=g;ctx.fillRect(0,FLOOR-40,W,H);
  const v=ctx.createRadialGradient(W/2,H/2,H*.45,W/2,H/2,H*.95);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.45)');ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
}

// ------------------------------------------------------------
//  HUD
// ------------------------------------------------------------
const FCLEAN='"Arial Black","Helvetica Neue",Arial,sans-serif';
function txt(s,x,y,size,color='#fff',align='center',stroke=6,strokeCol='#000',font=FONT){
  if(size<24&&font!==FDRIP){ctx.font=`italic 900 ${size}px ${FCLEAN}`;if(stroke>4)stroke=4}else ctx.font=`${size}px ${font}`;ctx.textAlign=align;ctx.textBaseline='middle';
  if(stroke){ctx.lineWidth=stroke;ctx.strokeStyle=strokeCol;ctx.lineJoin='round';ctx.strokeText(s,x,y)}
  ctx.fillStyle=color;ctx.fillText(s,x,y);
}
function drawBars(){
  const [a,b]=G.fighters,bw=486,bh=30,y=40;
  for(const f of [a,b]){
    const left=f.side===0, x0=left?94:W-94-bw;
    if(typeof mzBar==='function')mzBar(f,left);else{
    const r=Math.max(0,f.hp/f.c.hp), rr=Math.max(0,f.red/f.c.hp);
    ctx.save();
    // cornice
    ctx.fillStyle='#0b0f1a';ctx.fillRect(x0-4,y-4,bw+8,bh+8);
    ctx.fillStyle='#331018';ctx.fillRect(x0,y,bw,bh);
    // danno recuperabile (rosso) e vita
    const fill=(ratio,col)=>{const w=bw*ratio;ctx.fillStyle=col;left?ctx.fillRect(x0,y,w,bh):ctx.fillRect(x0+bw-w,y,w,bh)};
    fill(rr,'#e8213a');
    const low=r<.25;
    const g=ctx.createLinearGradient(0,y,0,y+bh);
    if(low&&G.frame%30<15){g.addColorStop(0,'#ff8a5b');g.addColorStop(1,'#d23b1d')} else {g.addColorStop(0,'#fff27a');g.addColorStop(.5,'#ffcf2e');g.addColorStop(1,'#e8961a')}
    fill(r,g);
    ctx.fillStyle='rgba(255,255,255,.35)';left?ctx.fillRect(x0,y+3,bw*r,5):ctx.fillRect(x0+bw-bw*r,y+3,bw*r,5);
    ctx.strokeStyle='#e9eef7';ctx.lineWidth=2;ctx.strokeRect(x0-1,y-1,bw+2,bh+2);
    ctx.restore();
    // ritratto
    const pim=(f.night&&IMG.portrait[f.c.id+'_n'])||IMG.portrait[f.c.id],pi=f.pal?palImg(pim,f.pal):pim, px=left?14:W-14-72;
    ctx.save();ctx.fillStyle=f.c.color;ctx.fillRect(px-3,y-17,78,78);
    if(pi){ctx.save();if(!left){ctx.translate(px+72,0);ctx.scale(-1,1);ctx.drawImage(pi,0,y-14,72,72)}else ctx.drawImage(pi,px,y-14,72,72);ctx.restore()}
    ctx.restore();
    txt(f.c.name,left?x0:x0+bw,y+bh+22,24,'#fff',left?'left':'right',5);
    // round vinti
    for(let i=0;i<(G.tag?0:2);i++){
      const cx=left?x0+bw-16-i*30:x0+16+i*30, cy=y+bh+22, won=f.wins>i;
      ctx.beginPath();ctx.arc(cx,cy,10,0,7);ctx.fillStyle=won?'#ffcf2e':'rgba(0,0,0,.6)';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#fff';ctx.stroke();
    }
    drawDrive(f);
    // barra super
    drawMeter(f);drawTagHud(f);}

    // contatore combo
    if(f.comboShow&&G.frame-f.comboShow.at<80){
      const c=f.comboShow,al=Math.min(1,(80-(G.frame-c.at))/20),pop=1+Math.max(0,6-(G.frame-c.at))*.06;
      ctx.save();ctx.globalAlpha=al;
      const big=Math.min(70,Math.max(0,c.n-2)*8),cx=left?60:W-60,sh=c.n>=5&&G.frame-c.at<10?(Math.random()-.5)*6:0;ctx.translate(cx+sh,250+big*.4);ctx.scale(pop,pop);ctx.rotate(left?-.05:.05);
      txt(c.n+'',0,0,74+big,c.n>=8&&G.frame%8<4?'#fff':f.c.color,left?'left':'right',8+big/10);
      txt(c.n>=3?'COLPI!':'HIT COMBO',left?4:-4,48+big*.35,26+big*.25,c.n>=3?'#ffcf2e':'#fff',left?'left':'right',5);
      txt(c.dmg+' DANNI',left?4:-4,78,20,'#ffcf2e',left?'left':'right',4);
      ctx.restore();
    }
  }
  // annuncio combo (GREAT!, FANTASTIC!...)
  const C=G.callout;if(C&&G.frame-C.t<70){const age=G.frame-C.t,left=C.side===0,pop=age<6?1.5-age*.08:1;
    ctx.save();ctx.globalAlpha=Math.min(1,(70-age)/15);ctx.translate(left?150:W-150,480);ctx.rotate(left?-.06:.06);ctx.scale(pop,pop);
    txt(C.txt,0,0,48,'#ffcf2e','center',8,'#c8102e');ctx.restore()}
  // timer
  if(typeof mzClock==='function'){mzClock();return}
  ctx.save();ctx.fillStyle='rgba(8,10,20,.85)';ctx.fillRect(W/2-46,22,92,72);ctx.strokeStyle='#e9eef7';ctx.lineWidth=2;ctx.strokeRect(W/2-46,22,92,72);ctx.restore();
  txt(G.training?'∞':String(Math.max(0,Math.ceil(G.timer))).padStart(2,'0'),W/2,60,58,G.timer<=10&&!G.training?'#ff5470':'#fff','center',6);
}
// barra DRIVE: 6 tacche verdi (grigie in burnout)
function drawDrive(f){
  if(f.drive==null||G.rumble)return;
  const touch=document.body.classList.contains('touch'),left=f.side===0,dw=touch?230:300,dh=10,dy=touch?166:120,dx=left?(touch?94:94):W-94-dw,seg=dw/6;
  ctx.save();ctx.fillStyle='rgba(5,8,16,.85)';ctx.fillRect(dx-3,dy-3,dw+6,dh+6);
  for(let i=0;i<6;i++){const k=Math.max(0,Math.min(1,f.drive/100-i)),sxx=left?dx+i*seg:dx+dw-(i+1)*seg;ctx.fillStyle='#16241c';ctx.fillRect(sxx+1,dy,seg-2,dh);
    if(k>0){ctx.fillStyle=f.burnout?'#6b7280':k>=1?(f.drive>=600&&G.frame%40<20?'#b6ffcf':'#2fe07a'):'#1c8a4c';left?ctx.fillRect(sxx+1,dy,(seg-2)*k,dh):ctx.fillRect(sxx+1+(seg-2)*(1-k),dy,(seg-2)*k,dh)}}
  ctx.restore();
  txt(f.burnout?'BURNOUT':'DRIVE',left?dx+dw+8:dx-8,dy+5,15,f.burnout?(G.frame%20<10?'#ff5470':'#9aa3b5'):'#5dff9e',left?'left':'right',3);
  if(typeof drawAssistBar==='function')drawAssistBar(f);
}
function drawMeter(f){
  const touch=document.body.classList.contains('touch');
  const left=f.side===0, w=touch?230:300,h=16,y=touch?128:H-44, x0=left?(touch?94:40):W-(touch?94:40)-w;
  const lvl=Math.floor(f.meter/1000), part=(f.meter%1000)/1000;
  ctx.save();
  ctx.fillStyle='rgba(5,8,16,.8)';ctx.fillRect(x0-3,y-3,w+6,h+6);
  for(let i=0;i<3;i++){
    const sx0=left?x0+i*w/3:x0+w-(i+1)*w/3, fillW=i<lvl?1:i===lvl?part:0;
    const sw=w/3-3;
    ctx.fillStyle='#1c2233';ctx.fillRect(sx0+1,y,sw,h);
    if(fillW>0){
      const full=i<lvl;
      ctx.fillStyle=full?(G.frame%20<10?f.c.color:'#ffffff'):f.c.accent;
      left?ctx.fillRect(sx0+1,y,sw*fillW,h):ctx.fillRect(sx0+1+sw*(1-fillW),y,sw*fillW,h);
    }
  }
  ctx.restore();
  txt(String(lvl),left?x0+w+30:x0-30,y+8,40,lvl>0?f.c.color:'#556',  'center',6);
  txt('SUPER',left?x0:x0+w,y-16,16,'#cfd6e6',left?'left':'right',4);
  if(f.aura>0){
    const k=f.aura/300,ay=touch?y+26:y-40,aw=w*k;
    ctx.save();ctx.fillStyle='rgba(5,8,16,.8)';ctx.fillRect(x0-3,ay-3,w+6,14);
    ctx.fillStyle=G.frame%8<4?'#fff':f.c.color;left?ctx.fillRect(x0,ay,aw,8):ctx.fillRect(x0+w-aw,ay,aw,8);ctx.restore();
    txt('AURA '+Math.ceil(f.aura/60),left?x0+w/2:x0+w/2,ay-12,18,f.c.color,'center',4);
  } else if(f.meter>=1000&&!G.rumble){
    txt(document.body.classList.contains('touch')?'AURA PRONTA':'AURA: ↓+PF+CF',left?x0+w:x0,y-16,14,G.frame%40<20?'#fff':f.c.color,left?'right':'left',4);
  }
}
function drawBanner(){
  if(G.bannerT<=0)return;
  const age=G.bannerAge||0, pop=age<8?1.6-age*.075:1;
  ctx.save();ctx.translate(W/2,H*.40);ctx.scale(pop,pop);
  txt(G.banner,0,0,G.banner.length>10?84:120,G.bannerColor||'#fff',  'center',12);
  if(G.sub)txt(G.sub,0,84,32,'#ffcf2e','center',6);
  ctx.restore();
}
function drawTexts(){
  for(const t of G.texts){if(G.ring){ctx.save();zT(t.z||0)}const k=t.t/t.life;ctx.save();ctx.globalAlpha=1-k;txt(t.txt,sx(t.x),t.y-k*40,34,t.color,'center',6);ctx.restore();if(G.ring)ctx.restore()}
}
// stacco iniziale del super: striscia con gli occhi del lottatore che attraversa lo schermo (stile Marvel vs Capcom)
function drawSuperEyes(f,t,left,col){
  const p=f.pal&&typeof palImg==='function'?palImg(IMG.portrait[f.c.id],f.pal):IMG.portrait[f.c.id],dir=left?1:-1;
  const inK=easeOut(Math.min(1,t/6)),out=t>SUPER_EYES-5?easeOut((t-(SUPER_EYES-5))/5):0,bh=H*.3*(1-out*.9),by=H*.42;
  ctx.save();ctx.fillStyle=`rgba(4,6,16,${.8*inK})`;ctx.fillRect(0,0,W,H);
  ctx.globalCompositeOperation='lighter';ctx.strokeStyle=col;ctx.lineWidth=3;   // linee di velocità
  for(let i=0;i<26;i++){const y=(i*97+t*13)%H,x=((i*211+t*90*dir)%(W*1.4)+W*1.4)%(W*1.4)-W*.2;ctx.globalAlpha=.35*inK;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-dir*260,y);ctx.stroke()}
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
  ctx.fillStyle=col;ctx.fillRect(0,by-bh/2-8,W,bh+16);
  ctx.save();ctx.beginPath();ctx.rect(0,by-bh/2,W,bh);ctx.clip();ctx.fillStyle='#000';ctx.fillRect(0,by-bh/2,W,bh);
  if(p&&p.width){const sw=p.width,sh=p.height*.3,sy=p.height*.18,dw=W,dh=dw*sh/sw,slide=(1-inK)*W*dir+t*1.6*dir;   // fascia degli occhi, ingrandita
    ctx.save();ctx.translate(W/2+slide-dir*20,by);if(!left)ctx.scale(-1,1);ctx.drawImage(p,0,sy,sw,sh,-dw/2,-dh/2,dw,dh);ctx.restore();
    const g=ctx.createLinearGradient(0,0,W,0);g.addColorStop(0,'rgba(0,0,0,.9)');g.addColorStop(.22,'rgba(0,0,0,0)');g.addColorStop(.78,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.9)');ctx.fillStyle=g;ctx.fillRect(0,by-bh/2,W,bh)}
  ctx.restore();
  txt(f.c.super.name,left?W*.04:W*.96,by+bh/2+52,40,'#fff',left?'left':'right',8,'#000',typeof FDRIP!=='undefined'?FDRIP:undefined);
  if(t<2){ctx.fillStyle='rgba(255,255,255,.8)';ctx.fillRect(0,0,W,H)}
  ctx.restore();
}
function drawSuperCutin(){
  const f=G.freezeBy; if(!f||G.freeze<=0)return;
  if(G.freezeAura){const k=1-G.freeze/36;ctx.save();ctx.fillStyle='rgba(0,0,0,'+(.5*(1-k*.6))+')';ctx.fillRect(0,0,W,H);ctx.restore();
    const s=1.8-.8*easeOut(Math.min(1,k*3));ctx.save();ctx.translate(W/2,H*.3);ctx.scale(s,s);txt('AURA',0,0,110,f.c.color,'center',10);ctx.restore();
    txt(f.c.name+' · 5 SECONDI DI POTENZA',W/2,H*.3+80,30,'#fff','center',6);return}
  const t0=SUPER_T-G.freeze,left=f.side===0,col=f.c.color,col2=f.c.accent||'#fff';
  if(t0<SUPER_EYES){drawSuperEyes(f,t0,left,col);return}
  const t=t0-SUPER_EYES,inK=easeOut(Math.min(1,t/8));
  ctx.save();
  // stile Mario Strikers: buio, raggi che girano, mostro gigante, il lottatore enorme in posa
  ctx.fillStyle=`rgba(4,6,16,${.75*inK})`;ctx.fillRect(0,0,W,H);
  const cx=left?W*.32:W*.68,cy=H*.5;
  ctx.save();ctx.translate(cx,cy);ctx.rotate(t*.02*(left?1:-1));ctx.globalCompositeOperation='lighter';
  for(let i=0;i<28;i++){const a=i/28*Math.PI*2;ctx.fillStyle=i%2?col:col2;ctx.globalAlpha=.17*inK;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(a)*1500,Math.sin(a)*1500);ctx.lineTo(Math.cos(a+.09)*1500,Math.sin(a+.09)*1500);ctx.closePath();ctx.fill()}
  ctx.restore();
  if(typeof drawMonster==='function'){const mg=.85+.2*easeOut(Math.min(1,t/18)),mr=t>=18&&t<30?(Math.random()-.5)*10:0;   // il mostro cresce e ruggisce
    ctx.save();ctx.globalAlpha=.72*inK;drawMonster(f.c.id,Math.floor(t/7)%4,(left?W*.8:W*.2)+mr,H+80+mr,H*1.25*mg,left?-1:1);ctx.restore();
    if(t===18&&typeof sfx==='function')sfx('heavy',.7,.9)}
  {const A=IMG.anim[cidOf(f)],set=A&&(A.super||A.win),fr=set&&set[Math.min(set.length-1,t<20?0:1)];
   if(fr){const h=H*.82*(1+Math.sin(t*.5)*.01),w=fr.r[2]*h/fr.r[3],sh=t>=20&&t<24?(Math.random()-.5)*16:0;let src=fr.atlas;if(f.pal&&typeof palImg==='function')src=palImg(src,f.pal);
     ctx.save();ctx.translate(cx+sh,H*.95);if(!left)ctx.scale(-1,1);ctx.shadowColor=col;ctx.shadowBlur=40;
     ctx.drawImage(src,fr.r[0],fr.r[1],fr.r[2],fr.r[3],-w*.5,-h,w,h);ctx.restore()}}
  const nk=easeOut(Math.min(1,Math.max(0,t-5)/10)),nx=left?W*.97:W*.03;
  ctx.save();ctx.translate(nx+(left?1:-1)*(1-nk)*600,H*.24);ctx.rotate(left?-.06:.06);
  txt('SUPER',0,-50,28,col,left?'right':'left',6,'#000',FTAG);
  const words=f.c.super.name.split(' '),mid=Math.ceil(words.length/2);
  txt(words.slice(0,mid).join(' '),0,12,62,'#fff',left?'right':'left',10,'#000',FDRIP);
  if(words.length>1)txt(words.slice(mid).join(' '),0,76,62,col,left?'right':'left',10,'#000',FDRIP);
  ctx.restore();
  txt(f.c.name,nx,H*.24+150,26,'#fff',left?'right':'left',6,'#000',FTAG);
  if(t<3||t===20||t===21){ctx.fillStyle='rgba(255,255,255,.7)';ctx.fillRect(0,0,W,H)}
  ctx.restore();
  if(t<30)return;   // per la prima parte solo la scena gigante
  // il personaggio resta illuminato sopra il buio
  ctx.save();
  if(Math.abs(ZOOM.k-1)>.002){const fx=clamp(ZOOM.x,W/(2*ZOOM.k),W-W/(2*ZOOM.k)),fy=clamp(ZOOM.y,H/(2*ZOOM.k),H-H/(2*ZOOM.k));
    ctx.translate(W/2,H/2);ctx.scale(ZOOM.k,ZOOM.k);ctx.translate(-fx,-fy)}
  drawFighter(f);ctx.restore();
}

// ------------------------------------------------------------
//  Frame completo
// ------------------------------------------------------------
const ZOOM={k:1,x:W/2,y:H*.6};
let _fitVB=null;
function render(){{const v=!!(VB.on);if(v!==_fitVB){_fitVB=v;if(window.fitGame)fitGame()}}if(VB.on&&APP.mode==='volley')return drawVolley();withReplay(renderInner);drawReplayOverlay()}
function renderInner(){
  ctx.setTransform(RS,0,0,RS,RS*OX,0);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  // zoom: sulle super verso chi la lancia, al K.O. verso chi cade
  let tk=1,tx=W/2,ty=H*.6;
  if(G.freeze>0&&G.freezeBy){tk=1.22;tx=sx(G.freezeBy.x);ty=G.freezeBy.y-G.freezeBy.c.h*.5}
  else if(G.slowmo>0&&G.koWinner!==undefined){const l=G.fighters.find(f=>f.hp<=0);if(l){tk=1.18;tx=sx(l.x);ty=l.y-l.c.h*.4}}
  else if(typeof hyperZoom==='function'&&hyperZoom()){const vk=hyperZoom();tk=vk.k;tx=vk.x;ty=vk.y}
  else {const vk=replayZoom()||vfxZoom();if(vk){tk=vk.k;tx=vk.x;ty=vk.y}}
  // nessuna testa tagliata: con lo zoom le teste restano sotto le barre dell'energia
  if(tk>1.001&&G.fighters){const half=H/(2*tk),HUDM=120/tk;let top=1e9;for(const f of G.fighters){if(f.out||Math.abs(sx(f.x)-tx)>W/(2*tk)+80)continue;top=Math.min(top,f.y-charScale(f)*640*(f.sz||1))}
    if(top<1e9){if(top-HUDM<ty-half)ty=top-HUDM+half;
      if(ty+half<FLOOR+40){const span=FLOOR+40-(top-HUDM);tk=Math.max(1,Math.min(tk,H/span));ty=(FLOOR+40+top-HUDM)/2}}}
  ZOOM.k+=(tk-ZOOM.k)*.12;ZOOM.x+=(tx-ZOOM.x)*.12;ZOOM.y+=(ty-ZOOM.y)*.12;
  // anche durante il movimento della telecamera nessuna testa esce dallo schermo
  if(ZOOM.k>1.001&&G.fighters){let top=1e9;for(const f of G.fighters)if(!f.out)top=Math.min(top,f.y-charScale(f)*640*(f.sz||1));
    if(top<1e9){const m=110/ZOOM.k;for(let i=0;i<3;i++){const half=H/(2*ZOOM.k);if(top-m>=ZOOM.y-half)break;ZOOM.y=top-m+half;if(ZOOM.y+half<FLOOR+30){ZOOM.k=Math.max(1,Math.min(ZOOM.k,H/(FLOOR+30-(top-m))));ZOOM.y=(FLOOR+30+top-m)/2}}}}
  ctx.save();
  if(Math.abs(ZOOM.k-1)>.002){
    const fx=clamp(ZOOM.x,W/(2*ZOOM.k),W-W/(2*ZOOM.k)),fy=clamp(ZOOM.y,H/(2*ZOOM.k),H-H/(2*ZOOM.k));
    ctx.translate(W/2,H/2);ctx.scale(ZOOM.k,ZOOM.k);ctx.translate(-fx,-fy);
  }
  if(G.shake>0){ctx.translate((Math.random()-.5)*G.shake*1.6,(Math.random()-.5)*G.shake);}
  drawStage();
  const atkP=f=>(f.state==='attack'||f.state==='throwing'||f.state==='superRush'?1:0);
  const fs=[...G.fighters].sort((a,b)=>G.ring?((b.z||0)-(a.z||0))||atkP(a)-atkP(b):atkP(a)-atkP(b));
  const zs=(o,fn)=>{if(G.ring){ctx.save();zT(o.z||0);fn();ctx.restore()}else fn()};
  if(!G.ring){afxDrawBack();drawCrowd()}bloodDrawBack();
  drawCrumble();
  drawAmbientBack();drawWeatherBack();drawSummonBack();drawFatalBack();
  drawVfxBehind();if(typeof drawHyperBack==='function')drawHyperBack();
  for(const f of fs)zs(f,()=>drawShadow(f));
  // i mostri stanno dietro a TUTTI e due i lottatori: non coprono mai chi viene colpito
  for(const f of fs)zs(f,()=>drawSpirit(f,{oy:f.vis.io?f.vis.io.oy:0}));
  if(typeof drawLiveBack==='function'){drawLiveBack();drawSandBack()}
  for(const f of fs)zs(f,()=>drawFighter(f,true));
  if(typeof drawLiveBall==='function'){drawLiveBall();drawSandFront()}
  if(typeof drawAssists==='function')drawAssists();
  drawTagWorld();
  if(G.ring){drawRingFront();drawRumbleTags()}
  if(typeof drawHyperBeams==='function'&&!G.ring)drawHyperBeams();
  for(const p of G.proj)zs(p,()=>drawProjectile(p));
  drawSigFx();
  for(const s of G.sparks)zs(s,()=>drawSpark(s));
  drawVfxFront();afxDrawFront();bloodDrawFront();
  drawGrabAura();drawImpactFrame();
  drawAmbientFront();drawWeatherFront();drawSummonFront();
  drawTexts();
  ctx.restore();
  if(typeof lookGrade==='function')lookGrade();
  drawFatalFront();
  if(G.flash>0){ctx.fillStyle=`rgba(255,255,255,${G.flash/14})`;ctx.fillRect(0,0,W,H)}
  drawSuperCutin();if(typeof drawHyperFront==='function')drawHyperFront();if(typeof drawTagHero==='function'&&G.tag)drawTagHero();
  drawAdrenaline();
  if(G.phase!=='menu'){if(G.rumble)drawRumbleHUD();else drawBars();if(!G.replay)drawBanner()}
  if(G.training)drawTrainingInfo();
  if(G.ann&&G.frame-G.ann.at<70&&G.phase!=='menu'){const A=G.ann,e=G.frame-A.at,k=Math.min(1,e/6),x=A.side===0?40+(1-k)*-300:W-40+(1-k)*300;
    ctx.save();ctx.globalAlpha=e<55?1:1-(e-55)/15;ctx.translate(x,445);ctx.rotate(A.side===0?-.05:.05);
    txt(A.t,0,0,40,A.col,A.side===0?'left':'right',7,'#000',typeof FDRIP!=='undefined'?FDRIP:undefined);ctx.restore()}
  netOverlay();
}
const ARROW={1:'↙',2:'↓',3:'↘',4:'←',5:'•',6:'→',7:'↖',8:'↑',9:'↗'};
function drawTrainingInfo(){
  if(drawTrainingPanel())return;
  const T=G.trainInfo||{};
  txt('ALLENAMENTO · '+(typeof DUMMY_NAME!=='undefined'&&DUMMY_NAME[G.dummyMode]||'MANICHINO'),W/2,128,20,'#9fe8ff','center',4);
  txt('TAB/MANICHINO = comportamento · R/REC = registra · B/RIQUADRI = riquadri dei colpi',W/2,152,15,'#cfd6e6','center',3);
  if(G.trec&&G.trec.on&&G.frame%40<28)txt('● REC '+(G.trec.seq.length/60).toFixed(1)+'s',W-30,200,22,'#ff4d6d','right',4);
  if(G.showBoxes)for(const f of G.fighters){ctx.save();ctx.lineWidth=2;
    for(const b of hurtboxes(f)){ctx.fillStyle='rgba(60,140,255,.18)';ctx.strokeStyle='#5aa0ff';ctx.fillRect(sx(b.x),b.y,b.w,b.h);ctx.strokeRect(sx(b.x),b.y,b.w,b.h)}
    const ab=activeBox(f);if(ab){ctx.fillStyle='rgba(255,50,70,.35)';ctx.strokeStyle='#ff3346';ctx.fillRect(sx(ab.x),ab.y,ab.w,ab.h);ctx.strokeRect(sx(ab.x),ab.y,ab.w,ab.h)}
    if(f.state==='attack'&&f.move){const m=f.move,ph=f.t<m.su?'AVVIO':f.t<m.su+m.ac?'ATTIVO':'RECUPERO';txt(`${m.name||m.key} · ${m.su}/${m.ac}/${m.rc} · ${ph}`,sx(f.x),f.y+28,14,ph==='ATTIVO'?'#ff6b81':'#fff','center',3)}
    ctx.restore()}
  // cronologia comandi (→ = avanti)
  const hist=(T.inputs||[]).slice(-11);
  ctx.save();ctx.fillStyle='rgba(5,8,16,.55)';ctx.fillRect(14,176,150,hist.length*26+12);ctx.restore();
  hist.forEach((e,i)=>{const y=194+(hist.length-1-i)*26;
    txt(ARROW[e.dir],34,y,22,'#fff','center',3);
    txt(e.btn||'',62,y,18,e.btn?'#ffcf2e':'#fff','left',3);
    txt(String(Math.min(99,e.n)),156,y,14,'#8c96ab','right',2)});
  // ultima combo e vantaggio
  if(T.combo)txt(`COMBO ${T.combo.n} ${T.combo.n===1?'COLPO':'COLPI'} · ${T.combo.dmg} DANNI`,W/2,190,22,'#ffcf2e','center',4);
  if(T.adv!==undefined){const v=T.adv;txt(`VANTAGGIO ${v>0?'+':''}${v} FRAME ${T.advBlock?'(PARATO)':'(A SEGNO)'}`,W/2,218,20,v>=0?'#7dff9b':'#ff6b81','center',4)}
}

// ------------------------------------------------------------
//  Arene vive: gabbiani, riflessi, lucciole, flash, sabbia
// ------------------------------------------------------------
const AMBIENT={night:['moon','porto','stadio'],sea:{pontile:[360,470],stadio:[300,316],chiringuito:[322,400],porto:[360,500],marconi:[292,330],beach:[300,345],shore:[300,350],cascella:[330,380],cerrano:[300,350],silvi:[310,360],moon:[330,380]}};
G.amb={gulls:[],glints:[],flies:[],flashes:[],debris:[],init:''};
function ambientInit(){
  const A=G.amb;A.init=G.arena;A.gulls=[];A.glints=[];A.flies=[];A.flashes=[];A.debris=[];
  if(G.arena==='ring')return;
  const night=AMBIENT.night.includes(G.arena);
  if(!night)for(let i=0;i<4;i++)A.gulls.push({x:Math.random()*W,y:60+Math.random()*160,v:.35+Math.random()*.5,s:.6+Math.random()*.6,ph:Math.random()*6});
  const sea=AMBIENT.sea[G.arena];
  if(sea)for(let i=0;i<26;i++)A.glints.push({x:Math.random()*W,y:sea[0]+Math.random()*(sea[1]-sea[0]),ph:Math.random()*6,sp:.04+Math.random()*.05});
  if(night)for(let i=0;i<22;i++)A.flies.push({x:Math.random()*W,y:380+Math.random()*220,ph:Math.random()*6,vx:(Math.random()-.5)*.4});
}
function ambientStep(){
  if(G.amb.init!==G.arena)ambientInit();
  const A=G.amb;
  for(const g of A.gulls){g.x+=g.v;g.ph+=.18;if(g.x>W+40){g.x=-40;g.y=60+Math.random()*160}}
  for(const g of A.glints)g.ph+=g.sp;
  for(const f of A.flies){f.ph+=.05;f.x+=f.vx+Math.sin(f.ph)*.3;f.y+=Math.cos(f.ph*.7)*.4;if(f.x<0)f.x=W;if(f.x>W)f.x=0}
  for(const f of A.flashes)f.t++;A.flashes=A.flashes.filter(f=>f.t<f.life);
  for(const d of A.debris){d.t++;d.x+=d.vx;d.y+=d.vy;d.vy+=.55;d.r+=d.vr;if(d.y>FLOOR){d.y=FLOOR;d.vy*=-.3;d.vx*=.6}}
  A.debris=A.debris.filter(d=>d.t<d.life);
}
function ambientFlashes(n){for(let i=0;i<n;i++)G.amb.flashes.push({x:40+Math.random()*(W-80),y:230+Math.random()*230,t:-Math.floor(20+Math.random()*80),life:10+Math.random()*6,s:.6+Math.random()*.8})}
function ambientWall(x,y,dir,big){
  const n=big?16:9;
  for(let i=0;i<n;i++)G.amb.debris.push({x,y:y+(Math.random()-.5)*120,vx:-dir*(1+Math.random()*4),vy:-2-Math.random()*5,t:0,life:50+Math.random()*30,r:Math.random()*6,vr:(Math.random()-.5)*.4,s:3+Math.random()*(big?7:4),c:Math.random()<.5?'#e8d3a8':'#c9b083'});
  addDust(x,FLOOR,big?1.4:.8);
}
function drawAmbientBack(){
  const A=G.amb,night=AMBIENT.night.includes(G.arena);
  ctx.save();
  for(const g of A.glints){const a=Math.max(0,Math.sin(g.ph));if(a<.6)continue;ctx.globalAlpha=(a-.6)*1.6;ctx.fillStyle='#fffbe6';ctx.fillRect(g.x-3,g.y,7,1.6);ctx.fillRect(g.x-.8,g.y-1.6,1.6,4.8)}
  ctx.globalAlpha=1;ctx.strokeStyle=night?'#cfd6e6':'#1f2633';ctx.lineWidth=2;ctx.lineCap='round';
  for(const g of A.gulls){const w=10*g.s,f=Math.sin(g.ph)*4*g.s;ctx.beginPath();ctx.moveTo(g.x-w,g.y-f);ctx.quadraticCurveTo(g.x-w/2,g.y-4*g.s-f*.3,g.x,g.y);ctx.quadraticCurveTo(g.x+w/2,g.y-4*g.s-f*.3,g.x+w,g.y-f);ctx.stroke()}
  // luce del round finale: tramonto (o notte più profonda)
  if(G.round>=3&&!night){const gr=ctx.createLinearGradient(0,0,0,H);gr.addColorStop(0,'rgba(255,120,40,.22)');gr.addColorStop(.6,'rgba(255,80,60,.12)');gr.addColorStop(1,'rgba(60,10,40,.18)');ctx.globalAlpha=1;ctx.fillStyle=gr;ctx.fillRect(0,0,W,H)}
  if(G.round>=3&&night){ctx.fillStyle='rgba(20,0,60,.18)';ctx.fillRect(0,0,W,H)}
  ctx.restore();
}
function drawAmbientFront(){
  const A=G.amb;ctx.save();ctx.globalCompositeOperation='lighter';
  for(const f of A.flies){const a=.4+.6*Math.max(0,Math.sin(f.ph*2.3));ctx.globalAlpha=a;const g=ctx.createRadialGradient(f.x,f.y,0,f.x,f.y,9);g.addColorStop(0,'rgba(230,255,140,.9)');g.addColorStop(1,'rgba(230,255,140,0)');ctx.fillStyle=g;ctx.fillRect(f.x-9,f.y-9,18,18)}
  for(const f of A.flashes){if(f.t<0)continue;const k=f.t/f.life;ctx.globalAlpha=(1-k);const r=26*f.s*(1-k*.4);
    const g=ctx.createRadialGradient(f.x,f.y,0,f.x,f.y,r);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(220,235,255,.6)');g.addColorStop(1,'rgba(220,235,255,0)');ctx.fillStyle=g;ctx.fillRect(f.x-r,f.y-r,r*2,r*2)}
  ctx.globalCompositeOperation='source-over';
  for(const d of A.debris){ctx.globalAlpha=Math.min(1,(d.life-d.t)/15);ctx.fillStyle=d.c;ctx.save();ctx.translate(sx(d.x),d.y);ctx.rotate(d.r);ctx.fillRect(-d.s/2,-d.s/2,d.s,d.s*.7);ctx.restore()}
  ctx.restore();
}

// ------------------------------------------------------------
//  Meteo: un clima per ogni arena, più intenso nel round finale
// ------------------------------------------------------------
const WEATHER={pontile:'sunset',chiringuito:'sunset',porto:'rain',stadio:'night',marconi:'sun',cascella:'wind',beach:'sunset',silvi:'rain',moon:'night',cerrano:'fog',shore:'sand',vikings:'rain',juice:'dust',marcucci:'dust',cipollone:'dust',kore:'sparks',palazzetto:'dust'};
const WX={type:'',p:[],t:0,bolt:0,boltX:0,next:300,star:null,force:null,storm:false,fade:1,msg:null};
// il clima cambia durante l'incontro: dal secondo round puo' arrivare pioggia, temporale, tempesta di sabbia, nebbia o vento
const WX_NEXT=[['rain',false,'🌧 ARRIVA LA PIOGGIA'],['rain',true,'⛈ SCOPPIA IL TEMPORALE'],['sand',false,'🌪 TEMPESTA DI SABBIA'],['fog',false,'🌫 SALE LA NEBBIA'],['wind',false,'🍃 SI ALZA IL VENTO'],['sunset',false,'🌅 ESCE IL SOLE']];
function weatherRound(){
  if(G.round<=1||G.training||APP.demo){WX.force=null;return}
  if(Math.random()<.5){const cur=WX.type+(WX.storm?'!':''),opts=WX_NEXT.filter(o=>o[0]+(o[1]?'!':'')!==cur),o=opts[Math.floor(Math.random()*opts.length)];WX.force=[o[0],o[1]];WX.msg={t:o[2],at:0}}
}
const wxWant=()=>WX.force?WX.force[0]:(WEATHER[G.arena]||''),wxStorm=()=>WX.force?WX.force[1]:false;
function weatherInit(){
  const was=WX.type;WX.type=wxWant();WX.storm=wxStorm();WX.fade=was&&was!==WX.type?0:1;WX.p=[];WX.t=0;WX.bolt=0;WX.next=240+Math.random()*300;WX.star=null;
  const lite=typeof fxLite==='function'&&fxLite(),n=Math.round(({rain:380,wind:48,sand:420,sunset:70,fog:10,sun:44,night:0,dust:70,sparks:60}[WX.type]||0)*(lite?.5:1));
  for(let i=0;i<n;i++)WX.p.push(weatherParticle(true));
}
function weatherParticle(first){
  const r=Math.random,t=WX.type;
  if(t==='rain')return {x:r()*(W+300)-150,y:first?r()*H:-20-r()*80,v:16+r()*8,l:14+r()*16};
  if(t==='wind')return {x:first?r()*W:W+20+r()*200,y:120+r()*(FLOOR-120),vx:-(2.5+r()*3),vy:(r()-.5)*.6,rot:r()*6,vr:(r()-.5)*.25,s:6+r()*7,c:['#5f8f3a','#87a94a','#a7863f','#c9a24f'][Math.floor(r()*4)],ph:r()*6};
  if(t==='sand')return {x:first?r()*W:W+r()*120,y:FLOOR+30-r()*330,vx:-(6+r()*8),s:1.5+r()*2.8,a:.4+r()*.5};
  if(t==='sunset'||t==='sun')return {x:r()*W,y:first?r()*H:H+10,vy:-(.15+r()*.35),vx:.1+r()*.3,s:1+r()*2.4,ph:r()*6};
  if(t==='dust')return {x:r()*W,y:first?120+r()*(FLOOR-120):FLOOR,vy:-(.08+r()*.25),vx:(r()-.5)*.25,s:.8+r()*2,ph:r()*6};
  if(t==='sparks')return {x:W*(r()<.5?.08+r()*.12:.82+r()*.12),y:FLOOR-150-r()*120,vx:(r()-.5)*5,vy:-2-r()*5,life:first?r()*60:0,s:1+r()*2};
  if(t==='fog')return {x:r()*W*1.4-W*.2,y:FLOOR-60-r()*260,vx:.3+r()*.4,w:520+r()*420,h:140+r()*110,a:.26+r()*.14};
  return {};
}
function weatherStep(){
  if(WX.type!==wxWant()||WX.storm!==wxStorm())weatherInit();
  WX.t++;WX.fade=Math.min(1,WX.fade+1/90);if(WX.msg)WX.msg.at++;const storm=G.round>=3||WX.storm;
  for(let i=0;i<WX.p.length;i++){const p=WX.p[i],t=WX.type;
    if(t==='rain'){p.y+=p.v;p.x-=p.v*(storm?.42:.22);if(p.y>FLOOR+30){if(Math.random()<.55)G.amb.debris.push({x:p.x+G.cam.x,y:FLOOR,vx:(Math.random()-.5)*2,vy:-1.5-Math.random()*2,t:0,life:14,r:0,vr:0,s:2,c:'#cfe3ff'});WX.p[i]=weatherParticle(false)}}
    else if(t==='wind'){p.x+=p.vx*(storm?1.6:1);p.ph+=.08;p.y+=p.vy+Math.sin(p.ph)*1.1;p.rot+=p.vr;if(p.x<-30)WX.p[i]=weatherParticle(false)}
    else if(t==='sand'){p.x+=p.vx*(storm?1.5:1)*(1+.5*Math.sin(WX.t/40));if(p.x<-10)WX.p[i]=weatherParticle(false)}
    else if(t==='sunset'||t==='sun'){p.y+=p.vy;p.x+=p.vx;p.ph+=.05;if(p.y<-10)WX.p[i]=weatherParticle(false)}
    else if(t==='fog'){p.x+=p.vx;if(p.x-p.w/2>W)p.x=-p.w/2}
    else if(t==='dust'){p.y+=p.vy;p.x+=p.vx+Math.sin(p.ph)*.15;p.ph+=.03;if(p.y<60)WX.p[i]=weatherParticle(false)}
    else if(t==='sparks'){p.x+=p.vx;p.y+=p.vy;p.vy+=.22;p.life++;if(p.y>FLOOR||p.life>70)WX.p[i]=weatherParticle(false)}
  }
  if(WX.type==='rain'&&(storm||!WX.force)||(storm&&WX.type==='night')){if(--WX.next<=0){WX.bolt=14;WX.boltX=100+Math.random()*(W-200);WX.next=(storm?150:360)+Math.random()*300;
    setTimeout(()=>typeof sfx==='function'&&sfx('thunder',.8+Math.random()*.3,storm?1:.7),300+Math.random()*500)}}
  if(WX.bolt>0)WX.bolt--;
  if(WX.type==='night'&&!WX.star&&Math.random()<.004)WX.star={x:200+Math.random()*900,y:40+Math.random()*120,t:0};
  if(WX.star&&++WX.star.t>40)WX.star=null;
}
function drawWeatherBack(){
  const t=WX.type;ctx.save();ctx.globalAlpha=WX.fade;
  if(t==='rain'||t==='fog'){ctx.fillStyle=`rgba(15,22,40,${(WX.storm||G.round>=3?.32:.18)*WX.fade})`;ctx.fillRect(-80,-80,W+160,FLOOR+80)}
  if(t==='sun'){ // raggi di sole che si muovono piano
    ctx.globalCompositeOperation='lighter';
    for(let i=0;i<5;i++){const a=-.9+i*.18+Math.sin(WX.t/240+i)*.04;ctx.save();ctx.translate(W*.82,-40);ctx.rotate(a);
      const g=ctx.createLinearGradient(0,0,0,H*1.2);g.addColorStop(0,'rgba(255,245,200,.24)');g.addColorStop(1,'rgba(255,245,200,0)');
      ctx.fillStyle=g;ctx.fillRect(-28-i*6,0,56+i*12,H*1.3);ctx.restore()}
  }
  if(t==='sunset'){const g=ctx.createRadialGradient(W*.55,H*.32,10,W*.55,H*.32,W*.55);g.addColorStop(0,'rgba(255,170,80,.34)');g.addColorStop(1,'rgba(255,120,60,0)');
    ctx.globalCompositeOperation='lighter';ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
  if(t==='night'&&WX.star){const s=WX.star,k=s.t/40;ctx.strokeStyle=`rgba(255,255,255,${1-k})`;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(s.x+k*160,s.y+k*60);ctx.lineTo(s.x+k*160-60,s.y+k*60-22);ctx.stroke()}
  if(t==='night'||t==='fog'){ // foschia bassa
    const g=ctx.createLinearGradient(0,FLOOR-160,0,FLOOR+40);g.addColorStop(0,'rgba(190,205,230,0)');g.addColorStop(1,t==='fog'?'rgba(200,210,225,.5)':'rgba(120,140,200,.18)');ctx.fillStyle=g;ctx.fillRect(0,FLOOR-160,W,200)}
  ctx.restore();
}
function drawWeatherFront(){
  const t=WX.type,storm=G.round>=3||WX.storm;ctx.save();ctx.globalAlpha=WX.fade;
  if(t==='rain'){
    ctx.fillStyle=`rgba(20,30,50,${storm?.28:.16})`;ctx.fillRect(0,0,W,H);
    ctx.strokeStyle='rgba(200,220,255,.6)';ctx.lineWidth=1.6;ctx.beginPath();
    const sl=storm?.42:.22;for(const p of WX.p){ctx.moveTo(p.x,p.y);ctx.lineTo(p.x+p.l*sl,p.y-p.l)}ctx.stroke();
  }
  if(t==='wind')for(const p of WX.p){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.fillStyle=p.c;ctx.beginPath();ctx.ellipse(0,0,p.s,p.s*.45,0,0,7);ctx.fill();ctx.restore()}
  if(t==='sand'){ctx.fillStyle=`rgba(225,200,150,${storm?.16:.08})`;ctx.fillRect(0,0,W,H);ctx.fillStyle='#e3cc98';for(const p of WX.p){ctx.globalAlpha=p.a;ctx.fillRect(p.x,p.y,p.s*4,p.s)}ctx.globalAlpha=1;
    const g=ctx.createLinearGradient(0,FLOOR-140,0,H);g.addColorStop(0,'rgba(220,190,130,0)');g.addColorStop(1,`rgba(220,190,130,${storm?.38:.24})`);ctx.fillStyle=g;ctx.fillRect(0,FLOOR-140,W,H)}
  if(t==='sunset'||t==='sun'){ctx.globalCompositeOperation='lighter';for(const p of WX.p){ctx.globalAlpha=.25+.35*Math.max(0,Math.sin(p.ph));ctx.fillStyle=t==='sun'?'#fff6d0':'#ffc078';ctx.beginPath();ctx.arc(p.x,p.y,p.s,0,7);ctx.fill()}}
  if(t==='dust'){ctx.globalCompositeOperation='lighter';for(const p of WX.p){ctx.globalAlpha=.18+.3*Math.max(0,Math.sin(p.ph*2));ctx.fillStyle='#ffe9b8';ctx.beginPath();ctx.arc(p.x,p.y,p.s,0,7);ctx.fill()}ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}
  if(t==='sparks'){ctx.globalCompositeOperation='lighter';ctx.lineCap='round';for(const p of WX.p){const a=Math.max(0,1-p.life/70);ctx.strokeStyle=`rgba(255,${180+Math.round(60*a)},90,${a})`;ctx.lineWidth=p.s;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-p.vx*2.2,p.y-p.vy*2.2);ctx.stroke()}
    if(WX.t%90<4){ctx.fillStyle='rgba(140,190,255,.10)';ctx.fillRect(0,0,W,H)}ctx.globalCompositeOperation='source-over'}
  if(t==='fog'){for(const p of WX.p){const g=ctx.createRadialGradient(p.x,p.y,10,p.x,p.y,p.w/2);g.addColorStop(0,`rgba(215,222,235,${p.a*(storm?1.6:1)})`);g.addColorStop(1,'rgba(215,222,235,0)');
    ctx.fillStyle=g;ctx.save();ctx.translate(p.x,p.y);ctx.scale(1,p.h/p.w);ctx.translate(-p.x,-p.y);ctx.fillRect(p.x-p.w/2,p.y-p.w/2,p.w,p.w);ctx.restore()}}
  if(WX.msg&&WX.msg.at<150&&G.phase!=='menu'){const e=WX.msg.at,k=Math.min(1,e/10)*Math.min(1,(150-e)/20);ctx.save();ctx.globalAlpha=k;ctx.globalCompositeOperation='source-over';
    txt(WX.msg.t,W/2,H*.27,34,'#ffffff','center',7,'#0a1430',typeof FTAG!=='undefined'?FTAG:undefined);ctx.restore()}
  if(WX.bolt>0){const k=WX.bolt/14;ctx.globalCompositeOperation='source-over';ctx.fillStyle=`rgba(235,240,255,${(WX.bolt%4<2?.55:.25)*k})`;ctx.fillRect(0,0,W,H);
    if(WX.bolt>8){ctx.strokeStyle='rgba(255,255,255,.95)';ctx.lineWidth=3;ctx.beginPath();let x=WX.boltX,y=0;ctx.moveTo(x,y);
      for(let i=0;i<9;i++){x+=(Math.random()-.5)*60;y+=40+Math.random()*20;ctx.lineTo(x,y)}ctx.stroke()}}
  ctx.restore();
}
