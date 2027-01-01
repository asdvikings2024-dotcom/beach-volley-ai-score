// ============================================================
//  KING OF THE COURT — CPU
//  Usa le stesse regole del giocatore (stessi frame, stesse
//  cancellazioni). Reagisce con un ritardo umano e sbaglia in
//  base alla difficoltà.
// ============================================================
G.difficulty='normal';
// Stile di ogni personaggio: aggressività, voglia di punire, parata, uso dei proiettili
const PERSONA={
  fonzie:{aggro:.9,fireball:1.3}, pask:{aggro:1.1,punish:.05}, presidente:{aggro:.65,punish:.15,block:.08},
  mamba:{aggro:1.45,block:-.08}, ironhand:{aggro:1,punish:.12}, showbird:{aggro:1.1,fireball:1.2},
  titanico:{aggro:.8,block:.05}, cris:{aggro:1.4,block:-.06}, re:{aggro:.8,fireball:1.3,punish:.08},
  mirko:{aggro:1,fireball:1.2}, principe:{aggro:.9,punish:.12,block:.05}, bagheer:{aggro:1.25}, blueace:{aggro:1.1,fireball:1.1,punish:.1}, stallion:{aggro:1.05,fireball:1}, marco:{aggro:1.2,fireball:.9}, matteo:{aggro:1.1,punish:.1}, dante:{aggro:1,fireball:1.1,block:.05}, coach:{aggro:.85,punish:.1,block:.06},
};
function aiParams(f){
  const D={...DIFFICULTY[G.difficulty]},p=PERSONA[f.c.id]||{};
  D.aggro=Math.min(.95,D.aggro*(p.aggro||1));D.fireball=Math.min(.9,D.fireball*(p.fireball||1));
  D.punish=Math.min(.97,D.punish+(p.punish||0));D.block=Math.max(.05,Math.min(.95,D.block+(p.block||0)));
  if(G.bossLevel){D.block=Math.min(.95,D.block+.12*G.bossLevel);D.aa=Math.min(.95,D.aa+.15*G.bossLevel);D.punish=Math.min(.97,D.punish+.15*G.bossLevel);
    D.react=Math.max(5,D.react-3*G.bossLevel);D.combo=Math.min(5,D.combo+G.bossLevel)}
  return D;
}
const STYLE_RANGE={fonzie:[360,520],pask:[340,500],presidente:[260,420],mamba:[150,260],ironhand:[170,280],showbird:[330,480],titanico:[200,320],cris:[150,260],re:[320,480],mirko:[300,460],principe:[170,280],bagheer:[160,270],coach:[200,320],blueace:[220,380],stallion:[240,400],marco:[200,340],matteo:[150,270],dante:[200,330]};

function aiThink(f,o){
  const D=aiParams(f);
  const ai=f.ai||(f.ai={t:0,tick:0,dir:5,defend:0,queue:[],air:false,seen:{},fbCool:60,react:{}});
  ai.t++;
  const c=f.cmd; c.action=null;
  const dd=Math.abs(o.x-f.x), s=f.c.specials, oAir=airborne(o);
  const roll=p=>Math.random()<p;
  const once=(key,fn)=>{ if(ai.seen[key])return; ai.seen[key]=true; fn() };
  const after=(key,frames)=>{ if(ai.react[key]===undefined)ai.react[key]=ai.t; return ai.t-ai.react[key]>=frames };
  if(ai.fbCool>0)ai.fbCool--;
  // ---- impara le abitudini dell'avversario (salti e prese ripetute) e si adatta
  ai.habit=ai.habit||{jump:0,grab:0,seenAtk:-1};
  if(o.state==='prejump'&&o.t===1)ai.habit.jump=Math.min(6,ai.habit.jump+1);
  if(o.state==='attack'&&o.move&&o.move.level==='throw'&&o.atkId!==ai.habit.seenAtk){ai.habit.seenAtk=o.atkId;ai.habit.grab=Math.min(6,ai.habit.grab+1)}
  if(ai.t%240===0){ai.habit.jump=Math.max(0,ai.habit.jump-1);ai.habit.grab=Math.max(0,ai.habit.grab-1)}
  D.aa=Math.min(.95,D.aa+.08*ai.habit.jump);

  // ---- Drive: risponde a un Drive Impact col proprio (come in SF6) e a volte lo usa per sfondare
  if(f.drive!=null&&!f.burnout&&f.drive>=100&&!airborne(f)&&['idle','walk','crouch'].includes(f.state)){
    if(o.state==='attack'&&o.move&&o.move.drive&&o.t<8&&dd<420&&roll({easy:.03,normal:.12,hard:.3,expert:.6,master:.85}[typeof APP!=='undefined'?APP.diff:G.difficulty]||.25)){c.action='driveImpact';return}
    if(dd>200&&dd<330&&(o.burnout||f.drive>=400)&&roll(o.burnout?.03:.004*(1+D.aggro))){c.action='driveImpact';return}
  }
  if(f.state==='attack'&&f.contact&&f.drive>=300&&!f.burnout&&o.state==='blockstun'&&f.move&&f.move.kind==='normal'&&f.t-f.lastHitT>=2&&roll(.02*(1+D.aggro))){c.action='driveRush';ai.queue=['LP','LK',finisher(f,D)];c.dir=5;return}
  // ---- durante la propria combo: prosegui se il colpo è andato a segno
  if(f.state==='attack'&&f.contact){
    const hitOk=['hitstun','launched'].includes(o.state);
    if(ai.queue.length&&f.t-f.lastHitT>=2){
      if(hitOk||roll(.25)){ c.action=ai.queue.shift(); if(c.action==='superjump')ai.air=true }
      else ai.queue=[];
    }
    c.dir=5; return;
  }
  // combo aerea dopo il super salto
  if(ai.air&&airborne(f)){
    if((f.state==='air'||f.state==='attack'&&f.contact)&&ai.queue.length&&Math.abs(o.y-f.y)<190&&dd<200)c.action=ai.queue.shift();
    c.dir=5; return;
  }
  if(!airborne(f))ai.air=false;

  // ---- in svantaggio: tieni la parata accovacciata pronta
  if(['hitstun','blockstun','knockdown','wakeup','launched','thrown'].includes(f.state)){
    const lowThreat=o.state==='attack'&&o.move&&o.move.level==='low';
    c.dir=roll(D.block)?(lowThreat?1:4):5; ai.dir=c.dir;
    if(f.state==='blockstun')c.dir=ai.lastGuard||4;
    return;
  }
  if(!['idle','walk','crouch','land','air'].includes(f.state)){c.dir=5;return}

  // ---- proiettile in arrivo
  const p=G.proj.find(q=>q.owner===o&&Math.sign(q.vx)===Math.sign(f.x-q.x)&&Math.abs(q.x-f.x)<460);
  if(p&&!airborne(f)){
    const key='p'+p.t0+'_'+G.proj.indexOf(p);
    if(!ai.seen['proj'+p.x0]){ai.seen['proj'+p.x0]=true;
      ai.projPlan=roll(D.block)?(roll(.35)&&dd<520&&!p.super?'jump':(s.fireball&&roll(.3)&&ai.fbCool===0?'fire':'block')):'none'}
    const dx=Math.abs(p.x-f.x);
    if(ai.projPlan==='jump'&&dx<230&&dx>120){c.action='jump9';return}
    if(ai.projPlan==='fire'){ c.action='fireballH';ai.fbCool=70;ai.projPlan='block';return}
    if(ai.projPlan==='block'||ai.projPlan==='jump'){c.dir=4;ai.lastGuard=4;return}
  }

  // ---- anti-aereo: l'avversario salta verso di noi
  if(oAir&&o.state!=='launched'&&Math.sign(o.vx||0)!==Math.sign(o.x-f.x)&&dd<420){
    const key='jump'+o.jumpStart;
    if(after(key,D.react)){
      once(key,()=>{ai.aaPlan=roll(D.aa)?'hit':roll(D.block)?'block':'none'});
      if(ai.aaPlan==='hit'&&o.vy>-2&&o.y>FLOOR-330*o.sz){
        const T=TECH[f.c.id],aa=T&&(T.A.antiAir?'A':T.B.antiAir?'B':null);
        if(aa&&dd<220&&roll(.5)){c.action='tech'+aa;return}
        if(s.rising&&dd<230){c.action='risingH';return}
        if(dd<190){c.action='cHP';return}
      }
      if(ai.aaPlan==='block'||ai.aaPlan==='hit'){c.dir=4;ai.lastGuard=4;return}
    }
  }

  // ---- l'avversario attacca da vicino
  if(o.state==='attack'&&!o.move.air&&dd<330){
    const key='atk'+o.atkId;
    if(after(key,Math.max(2,D.react-8))){
      once(key,()=>{ai.guardPlan=roll(D.block*.85)?(o.move.level==='low'||(o.move.crouch&&roll(.6))?1:4):0;
        if(f.c.specials.counter&&o.t<o.move.su&&roll(D.punish*.35)){ai.guardPlan=0;c.action='counterH'}});
      if(c.action)return;
      if(ai.guardPlan){c.dir=ai.guardPlan;ai.lastGuard=ai.guardPlan;
        // a vuoto o parato: punisci durante il recupero
      }
    }
    const rec=o.t>=o.move.su+(o.move.ac||0);
    if(rec&&o.move.rc>=14&&!o.hasHit){
      once('pun'+o.atkId,()=>{ai.punish=roll(D.punish)});
      if(ai.punish){planPunish(f,o,ai,D,dd);return}
    }
    if(ai.guardPlan)return;
  }

  // ---- contro chi abusa delle prese: da vicino scappa con uno scatto o un salto, oppure colpisce per primo
  if(ai.habit.grab>=2&&dd<170&&!oAir&&['idle','walk','crouch'].includes(f.state)&&!(o.state==='attack')&&roll(.06*ai.habit.grab*(D.block+.2))){
    const r=Math.random();c.action=r<.4?'dashB':r<.7?'jump7':'LP';return}
  // ---- gioco a distanza (neutral)
  ai.tick--;
  if(ai.tick<=0){
    ai.tick=8+Math.floor(Math.random()*10);
    const [lo,hi]=STYLE_RANGE[f.c.id]||[220,380];
    const want=lo+(hi-lo)*(1-D.aggro);
    if(dd>want+60) ai.dir=(dd>650&&roll(.25))?'dash':6;
    else if(dd<want-80) ai.dir=roll(.75)?4:6;
    else ai.dir=roll(.35)?5:roll(.3)?4:roll(.4)?3:6;   // fermo, indietro in guardia, avanzata bassa o passo avanti
    if(ai.dir==='dash'){c.action='dashF';ai.dir=6}
    // colpo a distanza
    if(s.fireball&&dd>380&&ai.fbCool===0&&roll(D.fireball)){c.action=roll(.5)?'fireballH':'fireballL';ai.fbCool=60+Math.random()*60}
    // salto offensivo
    else if(dd>220&&dd<430&&roll(.06+.08*D.aggro)){c.action='jump9';ai.jumpIn=true}
    // pressione da vicino
    else if(dd<235*f.sz&&roll(D.aggro)){
      const r=Math.random();
      if(TECH[f.c.id]&&!oAir&&r<.16){const T=TECH[f.c.id],w=roll(.5)?'A':'B';c.action=(!T[w].grab||dd<150)?'tech'+w:'LP';ai.queue=[]}
      else if(s.grab&&dd<150&&!oAir&&r<.22){c.action='grabH'}
      else if(dd<130&&!oAir&&r<.32){c.action='throw'}
      else { c.action=r<.35?'cLK':r<.7?'LP':'LK'; ai.queue=comboRoute(f,D,c.action,o) }
    }
    // stuzzica: calcio lungo
    else if(dd<290*f.sz&&roll(.25*D.aggro)){c.action=roll(.5)?'cHK':'HK';ai.queue=[]}
    // super a sorpresa contro un proiettile
    else if(f.meter>=1000&&f.c.super.kind==='beam'&&dd>500&&roll(.05)){c.action='super'}
    else if(f.meter>=1000&&!f.aura&&dd<380&&roll(.012*(1+D.aggro))){c.action='aura'}
    else if(o.state==='knockdown'&&o.t>8&&dd>240&&roll(.04)){c.action='taunt'}
  }
  // attacco in salto in avvicinamento
  if(airborne(f)&&ai.jumpIn&&f.state==='air'&&f.vy>0&&dd<230){c.action=roll(.5)?'jHK':'jHP';ai.jumpIn=false;ai.queue=['cLP','HP',finisher(f,D)]}
  c.dir=typeof ai.dir==='number'?ai.dir:5;
  if(c.dir===4&&incomingThreat(o,f))ai.lastGuard=4;
}

function finisher(f,D){
  const s=f.c.specials;
  if(f.meter>=1000&&Math.random()<.2+.15*D.combo)return 'super';
  const ex=f.meter>=500&&Math.random()<.15+.1*D.combo?'X':'H';
  if(s.rising&&Math.random()<.5)return 'rising'+ex;
  if(s.rush)return 'rush'+ex;
  if(s.fireball)return 'fireballH';
  return 'risingH';
}
function comboRoute(f,D,start,o){
  const n=D.combo;
  if(n>=5&&Math.random()<.4) return ['cLK','cHP','superjump','jLP','jLK','jHP','jHK'].slice(start==='cLK'?1:0);
  const route=start==='cLK'?['cLP','HP',finisher(f,D)]:['LK','HP',finisher(f,D)];
  return route.slice(Math.max(0,route.length-(n-1)));
}
function planPunish(f,o,ai,D,dd){
  const s=f.c.specials,c=f.cmd;
  if(f.meter>=1000&&Math.random()<.3&&dd<300){c.action='super';return}
  if(dd<160*f.sz){c.action='HP';ai.queue=[finisher(f,D)];return}
  if(s.rising&&dd<230){c.action='risingH';return}
  if(s.rush&&dd<380){c.action='rushH';return}
  c.action='HK';ai.queue=[];
}
