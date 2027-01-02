// ============================================================
//  KING OF THE COURT — avvio, menu, comandi, round, audio
// ============================================================
const $=s=>document.querySelector(s);
const ARENAS=['napoli','benevento','marche','abruzzo','stretto','lago','matera','castello'];
const ARENA_NAMES={napoli:'NAPOLI · VICOLO DEL MUNACIELLO',benevento:'BENEVENTO · IL NOCE DELLE JANARE',marche:'MARCHE · BORGO DELLA BEFANA',abruzzo:'ABRUZZO · LA PORTA DELL\'ORCO',stretto:'STRETTO DI MESSINA · MIRAGGIO',lago:'LAGO · OFFICINA DI TARANTASIO',matera:'MATERA · I TETTI DEI SASSI',castello:'CASTELLO · LA SALA DELLA DAMA'};
// casa di ogni leggenda: l'incontro si gioca nella città dell'avversario
const HOME={muna:'napoli',jana:'benevento',la_befa:'marche',ork:'abruzzo',morgana:'stretto',taras:'lago',lupo:'matera',dama:'castello'};
const APP={alt:[false,false],altPick:false,trainKind:'free',kinds:[],score:0,p1:0,p2:1,mode:'arcade',ladder:[],step:0,arena:'napoli',selecting:0,cursor:0,music:true,started:false};

// ------------------------------------------------------------
//  Caricamento
// ------------------------------------------------------------
function loadImg(src){return new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src})}
async function loadAll(){
  const jobs=[];let done=0,total=0;
  const add=(p,set)=>{total++;jobs.push(p.then(v=>{set(v);done++;$('#load-bar').style.width=(done/total*100)+'%'}))};
  for(const c of CHARS){
    IMG.chars[c.id+'_n']=[];add(loadImg(`assets/chars/${c.id}_n/0.webp`),v=>IMG.chars[c.id+'_n'][0]=v);
    IMG.chars[c.id]=[];
    for(let i=0;i<24;i++)add(loadImg(`assets/chars/${c.id}/${i}.webp`),v=>IMG.chars[c.id][i]=v);
    add(loadImg(`assets/chars/${c.id}/portrait.webp`),v=>IMG.portrait[c.id]=v);add(loadImg(`assets/chars/${c.id}_n/portrait.webp`),v=>IMG.portrait[c.id+'_n']=v);
  }
  // pose animate: un unico foglio (atlante) per personaggio
  // (gli atlanti delle pose si caricano dopo, vedi loadAnim)
  for(const a of ARENAS){add(loadImg(`assets/arenas/${a}.webp`),v=>IMG.arena[a]=v);add(loadImg(`assets/arenas/${a}_n.webp`),v=>IMG.arena[a+'_n']=v)}
  add(loadImg('assets/fx/ki-anime.webp'),v=>IMG.fx.ki=v);
  loadImg('assets/ui/sponsors.webp?v=2').then(v=>IMG.sponsors=v);loadImg('assets/fx/vb/balltrails.webp').then(v=>IMG.balltrail=v);
  IMG.vbfx={crack:[],sand:[]};for(let i=0;i<6;i++){loadImg(`assets/fx/vb/crack_${i}.webp`).then(v=>IMG.vbfx.crack[i]=v);loadImg(`assets/fx/vb/sand_${i}.webp`).then(v=>IMG.vbfx.sand[i]=v)}
  IMG.sig={};for(const c of CHARS){const o=IMG.sig[c.id]={};loadImg(`assets/fx/sig/${c.id}_t.webp`).then(v=>o.t=v);loadImg(`assets/fx/sig/${c.id}_i.webp`).then(v=>o.i=v)}
  add(loadImg('assets/fx/crowd.webp'),v=>IMG.fx.crowd=v);
  add(loadImg('assets/fx/boom.webp'),v=>IMG.fx.boom=v);
  add(loadImg('assets/fx/impact.webp'),v=>IMG.fx.imp=v);
  add(loadImg('assets/arenas/ring.webp'),v=>{IMG.arena.ring=v;IMG.arena.palazzetto=v});
  for(const [n,u] of [['KOTC','Knewave'],['KOTCDRIP','RubikWetPaint'],['KOTCTAG','SedgwickAveDisplay'],['KOTCDIRT','RubikDirt']])try{const ff=new FontFace(n,`url(assets/ui/fonts/${u}.woff)`);add(ff.load().catch(()=>null),v=>{if(v)document.fonts.add(v)})}catch(e){}
  await Promise.all(jobs);
}


// Pose animate: un atlante per personaggio (sono i file più pesanti, ~6MB l'uno).
// Non si aspettano all'avvio: si scaricano uno alla volta in sottofondo,
// e prima di un incontro si aspettano solo quelli dei lottatori in campo.
const ANIM_P={},ANIM_DONE={};
function animVer(id){const t=JSON.stringify(ANIM[id]);let h=0;for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;return (h>>>0).toString(36)+'m62'}
// Telefoni e tablet: atlanti a metà risoluzione (1/4 della memoria) e solo quelli dei lottatori in campo.
// Con gli atlanti interi (1,4 GB di memoria) Safari e i browser di Instagram/WhatsApp chiudevano la pagina.
const ANIM_LITE=(()=>{try{return matchMedia('(pointer:coarse)').matches||/iP(hone|ad|od)|Android/.test(navigator.userAgent)||(navigator.deviceMemory&&navigator.deviceMemory<=2)}catch(e){return true}})();
const ANIM_VER={},ANIM_HALF={},ANIM_MK=.62;   // atlanti telefono al 62%: metà memoria rispetto all' 85% (con le tavole nuove l'iPhone rallentava)
function loadAnim(id){
  if(!ANIM[id])return Promise.resolve();
  if(!ANIM_VER[id])ANIM_VER[id]=animVer(id);
  const file=ANIM_LITE?'anim_m':'anim';
  return ANIM_P[id]||(ANIM_P[id]=loadImg(`assets/chars/${id}/${file}.webp?v=${ANIM_VER[id]}`).then(atlas=>{if(!atlas)return;
    // atlante dimezzato: i riquadri si dimezzano e la scala raddoppia (le misure a schermo restano uguali)
    if(ANIM_LITE&&!ANIM_HALF[id]){ANIM_HALF[id]=true;for(const set in ANIM[id])for(const fr of ANIM[id][set])if(fr&&fr.r){fr.r=fr.r.map(v=>v*ANIM_MK);fr.k/=ANIM_MK}}
    IMG.anim[id]={};
    for(const set in ANIM[id])IMG.anim[id][set]=ANIM[id][set].map(fr=>fr.r?{atlas,r:fr.r,width:fr.r[2],height:fr.r[3]}:null)}).finally(()=>{ANIM_DONE[id]=true}));
}
async function loadAnimBg(){}   // niente più caricamento di tutti i 18 atlanti in sottofondo: troppa memoria (oltre 2 GB)
// sui telefoni si libera la memoria dei lottatori che non servono più
function animEvict(keep){for(const id in IMG.anim)if(!keep.includes(id)){delete IMG.anim[id];delete ANIM_P[id];delete ANIM_DONE[id]}}
let NEED_BUSY=false;
// login obbligatorio dopo la prima partita da ospite (se gli account online funzionano)
function loginGate(){
  if(APP.demo||(APP.mode==='training'&&APP.trainKind==='tutorial')||(typeof NET!=='undefined'&&NET.on))return false;
  if(typeof ONLINE==='undefined'||!ONLINE.on||ONLINE.user)return false;
  if(!(SAVE.guestPlays>0)){SAVE.guestPlays=1;try{saveGame()}catch(e){}return false}
  APP.loginGate=true;sfx('menu_ok',.8,.5);accountOpen();return true}
function needAnim(idx,fn){
  if(loginGate())return;
  const all=[...new Set(idx.flat(3).filter(i=>i!=null&&CHARS[i]).flatMap(i=>[CHARS[i].id,CHARS[i].id+'_n']))];   // MEZZANOTTE: anche la forma di notte
  if(!NEED_BUSY)animEvict(all);
  const ids=all.filter(id=>ANIM[id]&&!ANIM_DONE[id]);
  if(!ids.length)return fn();
  if(NEED_BUSY)return;NEED_BUSY=true;
  let o=document.getElementById('lazy-ld');
  if(!o){o=document.createElement('div');o.id='lazy-ld';o.style.cssText='position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:rgba(5,5,12,.82);color:#ffd23a;font:28px KOTC,Impact,sans-serif;letter-spacing:2px;text-shadow:0 3px 0 #000';
    o.innerHTML='<div>CARICAMENTO LOTTATORI…</div><div style="width:240px;height:8px;background:#222;border-radius:4px;overflow:hidden"><div id="lazy-bar" style="height:100%;width:0;background:linear-gradient(90deg,#ff7a1a,#ffd23a);transition:width .2s"></div></div>';document.body.appendChild(o)}
  o.style.display='flex';let d=0;const bar=o.querySelector('#lazy-bar');bar.style.width='8%';
  Promise.all(ids.map(id=>loadAnim(id).then(()=>{d++;bar.style.width=(8+d/ids.length*92)+'%'}))).then(()=>{o.style.display='none';NEED_BUSY=false;fn()});
}

// ------------------------------------------------------------
//  Audio
// ------------------------------------------------------------
const AUDIO={ctx:null,buf:{},music:null};
// file audio: quelli con le varianti suonano ogni volta in modo un po' diverso
const SFX_FILES=['block','body','breath','glove','heavy','step','whoosh','super','punch_l1','punch_l2','punch_l3','punch_h1','punch_h2','punch_h3',
  'body1','body2','swing_l1','swing_l2','swing_h1','swing_h2','block1','block2','counter','ko','fall','jump','land','dash','fireball','explode',
  'gong','menu_move','menu_ok','menu_back','cheer','ooh','victory','punch_x','kick_x','block_x','swing_x','charge','proj','ko_sting','bell'];
const SFX_VARS={glove:['punch_l1','punch_l2','punch_l3'],heavy:['punch_h1','punch_h2','punch_h3','punch_x','kick_x'],body:['body1','body2'],
  block:['block1','block2','block_x'],whoosh:['swing_l1','swing_l2'],whooshH:['swing_h1','swing_h2','swing_x'],crowd:['cheer'],fireball:['fireball','proj']};
const SFX_LAST={};
function initAudio(){
  if(AUDIO.ctx){if(AUDIO.ctx.state==='suspended')AUDIO.ctx.resume();return}
  try{AUDIO.ctx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return}
  synthSfx();
  // se ci sono i file audio veri, sostituiscono quelli sintetizzati
  loadVoices();
  for(const n of SFX_FILES)
    fetch(`assets/sfx/${n}.wav`).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>AUDIO.ctx.decodeAudioData(b)).then(d=>AUDIO.buf[n]=d).catch(()=>{});
}
// Effetti sonori generati dal codice (nessun file necessario)
function synthSfx(){
  const a=AUDIO.ctx,sr=a.sampleRate,TAU=Math.PI*2;
  const mk=(dur,fn)=>{const n=Math.floor(sr*dur),b=a.createBuffer(1,n,sr),d=b.getChannelData(0);let lp=0;
    const ln=k=>(lp+=((Math.random()*2-1)-lp)*k,lp);
    for(let i=0;i<n;i++){const t=i/sr,p=i/n;d[i]=Math.max(-1,Math.min(1,fn(t,p,ln)))}return b};
  const S=Math.sin;
  const defs={
    glove:[.18,(t,p,ln)=>ln(.45)*1.3*Math.exp(-t*40)+S(TAU*180*t)*Math.exp(-t*28)*.9],
    heavy:[.38,(t,p,ln)=>ln(.25)*1.5*Math.exp(-t*16)+S(TAU*(110-70*p)*t)*Math.exp(-t*10)*1.1],
    body:[.3,(t,p,ln)=>ln(.15)*1.2*Math.exp(-t*22)+S(TAU*72*t)*Math.exp(-t*14)*1.1],
    block:[.2,(t,p,ln)=>(Math.random()*2-1)*Math.exp(-t*75)*.6+S(TAU*1900*t)*Math.exp(-t*45)*.45+S(TAU*1250*t)*Math.exp(-t*38)*.3],
    whoosh:[.22,(t,p,ln)=>ln(.06+.3*S(Math.PI*p))*S(Math.PI*p)*1.6],
    step:[.1,(t,p,ln)=>S(TAU*62*t)*Math.exp(-t*40)+ln(.1)*Math.exp(-t*60)*.6],
    super:[.65,(t,p,ln)=>{const f=180+900*p*p;return ((((t*f)%1)*2-1)*.3+S(TAU*f*.5*t)*.35+ln(.3)*.2)*S(Math.PI*p)}],
    breath:[.45,(t,p,ln)=>ln(.05)*S(Math.PI*p)*.7],
    thunder:[2.6,(t,p,ln)=>(ln(.02)*2.2+ln(.15)*.6*Math.exp(-t*6))*Math.min(1,p*20)*Math.pow(1-p,1.6)],
    heart:[.18,(t,p,ln)=>S(TAU*(58-20*p)*t)*Math.exp(-t*22)*1.4],
    crowd:[2.2,(t,p,ln)=>{const sw=Math.min(1,p*6)*Math.pow(1-p,1.4);return (ln(.5)*.6+(Math.random()*2-1)*.25)*sw*(1+.25*S(TAU*7*t)*S(TAU*.9*t))}],
  };
  for(const k in defs)AUDIO.buf[k]=mk(defs[k][0],defs[k][1]);
}
// Base musicale sintetizzata (usata solo se manca il file mp3)
const SYNTH={on:false,timer:null,step:0,next:0,gain:null};
function startSynthMusic(){
  const a=AUDIO.ctx; if(!a||SYNTH.on)return; SYNTH.on=true;
  SYNTH.gain=a.createGain();SYNTH.gain.gain.value=.16;SYNTH.gain.connect(a.destination);
  SYNTH.next=a.currentTime+.1;SYNTH.step=0;
  const bpm=132,st=60/bpm/4;
  const prog=[[45,57,60,64],[41,53,57,60],[43,55,59,62],[40,52,55,59]]; // La-, Fa, Sol, Mi-
  const hz=n=>440*Math.pow(2,(n-69)/12);
  const note=(t,f,dur,type,vol,dest=SYNTH.gain)=>{const o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(f,t);
    g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g).connect(dest);o.start(t);o.stop(t+dur+.02)};
  const kick=t=>{const o=a.createOscillator(),g=a.createGain();o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(40,t+.12);
    g.gain.setValueAtTime(1,t);g.gain.exponentialRampToValueAtTime(.001,t+.2);o.connect(g).connect(SYNTH.gain);o.start(t);o.stop(t+.22)};
  const hit=(t,name,vol,rate)=>{const b=AUDIO.buf[name];if(!b)return;const s=a.createBufferSource(),g=a.createGain();s.buffer=b;s.playbackRate.value=rate;g.gain.value=vol;s.connect(g).connect(SYNTH.gain);s.start(t)};
  const tick=()=>{
    while(SYNTH.next<a.currentTime+.15){
      const t=SYNTH.next,i=SYNTH.step%16,bar=Math.floor(SYNTH.step/16)%4,ch=prog[bar];
      if(i%4===0||i===10)kick(t);
      if(i===4||i===12)hit(t,'block',.5,.55);
      if(i%2===1)hit(t,'block',.12,2.2);
      if(i%2===0)note(t,hz(ch[0]-12+(i%8===6?12:0)),st*1.8,'sawtooth',.35);
      if([0,3,6,10,13].includes(i))note(t,hz(ch[1+(i%3)]+12),st*1.5,'square',.09);
      SYNTH.next+=st;SYNTH.step++;
    }};
  SYNTH.timer=setInterval(tick,40);tick();
}
function stopSynthMusic(){if(!SYNTH.on)return;SYNTH.on=false;clearInterval(SYNTH.timer);try{SYNTH.gain.disconnect()}catch(e){}}
// Annunciatore
function pickVoice(){
  const V=speechSynthesis.getVoices();if(!V.length)return null;
  // prima le voci "naturali" (Edge, Windows 11, macOS/iOS migliorate), poi le maschili inglesi più profonde
  const rank=v=>{const n=v.name.toLowerCase();let r=0;
    if(!/^en/i.test(v.lang))return -1;
    if(/natural|neural|premium|enhanced/.test(n))r+=50;
    if(/guy|ryan|davis|tony|christopher|eric|brian|daniel|arthur|aaron|google uk english male|male/.test(n))r+=20;
    if(/en-gb/i.test(v.lang))r+=5;if(/female|zira|susan|samantha|karen|moira|tessa|hazel|libby|sonia|aria|jenny/.test(n))r-=30;
    return r};
  return V.filter(v=>rank(v)>=0).sort((x,y)=>rank(y)-rank(x))[0]||null;
}
// Annunciatore: voce del dispositivo, più grave e lenta, con un colpo sotto le frasi forti
// voci registrate (facoltative): se in assets/voice c'è il file, si sente quello al posto della voce del dispositivo
const VOICE_FILES={'round one':'round1','round two':'round2','round three':'round3','final round':'final','fight!':'fight','k.o.!':'ko','k.o.... perfect!':'perfect',
  'you win!':'youwin','you lose':'youlose','time!':'time','royal rumble!':'rumble','ready? fight!':'ready','player one wins':'p1wins','player two wins':'p2wins','last chance!':'lastchance','winner!':'winner'};
function loadVoices(){for(const k of new Set(Object.values(VOICE_FILES)))fetch(`assets/voice/${k}.mp3`).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>AUDIO.ctx.decodeAudioData(b)).then(d=>AUDIO.buf['vo_'+k]=d).catch(()=>{})}
function annCall(t,col,side){G.ann={t,col,side,at:G.frame};say(t.replace(/!$/,'!').toLowerCase())}
function say(text){
  const vf=VOICE_FILES[text.toLowerCase()];
  if(APP.voice&&vf==='perfect'&&AUDIO.buf.vo_ko&&AUDIO.buf.vo_perfect){sfx('vo_ko',1,1);setTimeout(()=>sfx('vo_perfect',1,1),950);return}
  if(APP.voice&&vf&&AUDIO.buf['vo_'+vf]){sfx('vo_'+vf,1,1);return}
  if(!APP.voice||!window.speechSynthesis)return;
  try{const u=new SpeechSynthesisUtterance(text);u.lang='en-US';
    const v=pickVoice();if(v){u.voice=v;u.lang=v.lang}
    const nat=v&&/natural|neural|premium|enhanced/i.test(v.name);
    u.rate=nat?.95:.9;u.pitch=nat?.8:.55;u.volume=1;
    speechSynthesis.cancel();speechSynthesis.speak(u);
    if(/^(fight|k\.?o|perfect|royal)/i.test(text))setTimeout(()=>sfx('explode',.75,.35),120);
  }catch(e){}
}
if(window.speechSynthesis)speechSynthesis.onvoiceschanged=()=>pickVoice();
const NATIVE_RANDOM=Math.random;   // i suoni non devono toccare il caso condiviso dell'online
function sfx(name,rate=1,vol=.8){
  if(name==='whoosh'&&rate<1){name='whooshH';rate*=1.15}
  const V=SFX_VARS[name];
  if(V){const ok=V.filter(v=>AUDIO.buf[v]);if(ok.length){let k=Math.floor(NATIVE_RANDOM()*ok.length);if(ok.length>1&&ok[k]===SFX_LAST[name])k=(k+1)%ok.length;SFX_LAST[name]=ok[k];name=ok[k]}}
  if(name==='cheer'){const now=AUDIO.ctx&&AUDIO.ctx.currentTime;if(SFX_LAST.cheerT&&now-SFX_LAST.cheerT<1.2)return;SFX_LAST.cheerT=now}
  const a=AUDIO.ctx,b=AUDIO.buf[name]; if(!a||!b)return;
  const s=a.createBufferSource(),g=a.createGain();s.buffer=b;s.playbackRate.value=rate;g.gain.value=vol;s.connect(g).connect(a.destination);s.start();
}
// Colonna sonora originale 8-bit: un brano per arena, uno per il round finale e uno per il ring
const ARENA_MUSIC={napoli:'sabbia-rovente',benevento:'tramonto-di-piombo',marche:'lungomare-furioso',abruzzo:'arrembaggio',stretto:'tempesta',lago:'notte-di-fuoco',matera:'la-torre',castello:'sangue-e-acciaio'};
function fightTrack(){
  if(G.rumble)return 'royal-rumble';
  if(G.round===3&&!G.training)return 'ultimo-round';
  if(APP.mode==='arcade'||(APP.mode==='versus'&&['survival','cpu'].includes(APP.vsKind)))return 'tema-arcade';
  return ARENA_MUSIC[G.arena]||'sabbia-rovente';
}
function menuMusic(){if(!APP.demo&&APP.started)playMusic('vs-schermo-titoli')}
function playMusic(track,once){
  if(!APP.music){stopMusic();return}
  if(APP.noMp3){startSynthMusic();return}
  if(!AUDIO.music){AUDIO.music=new Audio();AUDIO.music.loop=true;AUDIO.music.volume=.32;
    AUDIO.music.addEventListener('error',()=>{APP.noMp3=true;if(APP.music&&APP.screen!=='title')startSynthMusic()})}
  const src=`assets/music/${track}.mp3?v=3`;AUDIO.music.loop=!once;
  if(!AUDIO.music.src.endsWith(src)){AUDIO.music.src=src}else if(once){AUDIO.music.currentTime=0}
  AUDIO.music.play().catch(()=>{});
}
function stopMusic(){AUDIO.music&&AUDIO.music.pause();stopSynthMusic()}
function toggleMusic(){APP.music=!APP.music;document.querySelectorAll('.music-toggle').forEach(b=>b.textContent=APP.music?'♪ MUSICA ON':'♪ MUSICA OFF');
  if(!APP.music)stopMusic(); else if(G.phase!=='menu')playMusic(fightTrack()); else menuMusic()}
// Qualità effetti: MASSIMI (tutto) o LEGGERI (per telefoni economici)
function fxDefault(){try{const s=localStorage.getItem('kotc-fx');if(s)return s}catch(e){}
  const mob=/iP(hone|ad|od)|Android/.test(navigator.userAgent),weak=(navigator.deviceMemory&&navigator.deviceMemory<=2)||(mob&&navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4);return weak?'lite':'max'}
APP.fx=fxDefault();
function fxLite(){return APP.fx==='lite'}
function fxUi(){document.querySelectorAll('.fx-toggle').forEach(b=>b.textContent=fxLite()?'EFFETTI: LEGGERI':'EFFETTI: MASSIMI');
  const n=document.getElementById('fx-note');if(n)n.innerHTML=fxLite()
    ?'<b>Effetti leggeri:</b> niente crollo dell’arena, tempesta ridotta e grafica più leggera. Il gioco resta fluido anche sui telefoni economici. Mostri e FATALITY restano.'
    :'<b>Effetti massimi:</b> tempesta, fulmini, arena che crolla e mostri giganti. Se sul tuo telefono il gioco scatta, tocca <b>EFFETTI</b> e passa a LEGGERI.'}
function toggleFx(){APP.fx=fxLite()?'max':'lite';try{localStorage.setItem('kotc-fx',APP.fx)}catch(e){}fxUi();sfx('menu_ok',1,.5);dispatchEvent(new Event('resize'))}
function toggleVoice(){APP.voice=!APP.voice;document.querySelectorAll('.voice-toggle').forEach(b=>b.textContent=APP.voice?'VOCE ON':'VOCE OFF')}

// ------------------------------------------------------------
//  Comandi: tastiera, joypad, touch
// ------------------------------------------------------------
const KEYS={},TAPS={};
addEventListener('keydown',e=>{
  if(e.target&&/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName))return;
  if(e.repeat&&!['Tab'].includes(e.code)){KEYS[e.code]=true;return}
  KEYS[e.code]=true;TAPS[e.code]=true;initAudio();
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Tab'].includes(e.code))e.preventDefault();
  menuKey(e.code);
});
addEventListener('keyup',e=>{KEYS[e.code]=false});
addEventListener('blur',()=>{for(const k in KEYS)KEYS[k]=false});
const MAP1={AU:['KeyP'],TA:['KeyY'],TG:['KeyE'],AS:['KeyQ'],JU:['Space'],l:['KeyA'],r:['KeyD'],u:['KeyW'],d:['KeyS'],LP:['KeyU'],HP:['KeyI'],LK:['KeyJ'],HK:['KeyK'],SP:['KeyO'],SU:['KeyL'],DG:['KeyH','ShiftLeft']};
const MAP1_SOLO={AU:['Period'],TA:['KeyG'],TG:['KeyM'],AS:['Comma'],JU:['ShiftRight'],l:['ArrowLeft'],r:['ArrowRight'],u:['ArrowUp'],d:['ArrowDown'],LP:['KeyZ'],HP:['KeyX'],LK:['KeyC'],HK:['KeyV'],SP:['KeyB'],SU:['KeyN'],DG:['Slash'] };
const MAP2={AU:['Numpad9','Backslash'],TA:['Numpad7','Quote'],TG:['NumpadAdd','BracketRight'],AS:['NumpadSubtract','BracketLeft'],JU:['Enter','NumpadEnter'],l:['ArrowLeft'],r:['ArrowRight'],u:['ArrowUp'],d:['ArrowDown'],LP:['Numpad4','Digit7'],HP:['Numpad5','Digit8'],LK:['Numpad1','Digit9'],HK:['Numpad2','Digit0'],SP:['Numpad6','Minus'],SU:['Numpad3','Equal'],DG:['Numpad0','NumpadDecimal']};
const TOUCH={AU:0,TA:0,TG:0,AS:0,JU:0,l:0,r:0,u:0,d:0,LP:0,HP:0,LK:0,HK:0,SP:0,SU:0,DG:0};
function padState(i){
  const p=padList()[i]; if(!p)return null;
  const b=k=>p.buttons[k]&&p.buttons[k].pressed, ax=p.axes[0]||0, ay=p.axes[1]||0;
  return {l:b(14)||ax<-.45,r:b(15)||ax>.45,u:b(12)||ay<-.5,d:b(13)||ay>.5,LP:b(2),HP:b(3),LK:b(0),HK:b(1),SP:b(5),SU:b(7),JU:b(6),TG:b(4),AS:b(6),AU:b(11),TA:b(8),DG:b(10)};
}
function padCount(){return padList().length}
function twoPlayers(){return (APP.mode==='versus'&&['two','tag2'].includes(APP.vsKind)||tmBothHuman()||APP.mode==='volley'&&APP.vbPlayers&&APP.vbPlayers!=='1')&&!APP.demo}
// Chi usa cosa: in 2 giocatori con almeno un joypad, il G1 usa tutta la tastiera e il G2 il joypad;
// senza joypad la tastiera si divide (G1 W A S D, G2 frecce). Negli altri modi il G1 usa tutto.
function inputPlan(){
  if(!twoPlayers())return {k0:[MAP1,MAP1_SOLO],k1:[],p0:0,p1:-1};
  const n=padCount();
  if(n>=2)return {k0:[MAP1,MAP1_SOLO],k1:[],p0:0,p1:1};
  if(n===1)return {k0:[MAP1,MAP1_SOLO],k1:[],p0:-1,p1:0};
  return {k0:[MAP1],k1:[MAP2],p0:-1,p1:-1};
}
function rawFor(side){
  const P=inputPlan(),r={};const maps=side===0?P.k0:P.k1;
  for(const k in TOUCH){r[k]=maps.some(m=>m[k].some(c=>KEYS[c]||TAPS[c]))}
  const pi=side===0?P.p0:P.p1,pad=pi>=0?padState(pi):null; if(pad)for(const k in r)r[k]=r[k]||pad[k];
  if(side===0)for(const k in r)r[k]=r[k]||!!TOUCH[k]||!!TAPS['touch'+k];
  return r;
}
function pollInput(f){
  const raw=NET.on&&NET.live?netRaw(f.side):G.rumble&&f.pl!=null?rumbleRaw(f.pl):rawFor(f.side);
  if(G.ring){
    // ring 2.5D: su/giù = muoversi in profondità; salto col tasto SALTO; giù + attacco = colpo basso
    const atk=['LP','HP','LK','HK','SP','SU'].some(b=>raw[b]);
    f.cmd.zdir=atk?0:raw.u?1:raw.d?-1:0;
    raw.u=raw.JU;raw.d=raw.d&&(atk||f.crouching&&!raw.u);
  } else f.cmd.zdir=0;
  // tasto PARA sul telefono: finché è premuto il lottatore tiene la guardia (indietro), in basso se tieni anche giù
  if(f.side===0&&window.GUARD_ON&&!G.rumble&&!['LP','HP','LK','HK','SP','SU'].some(b=>raw[b])){const backL=(f.face||1)>0;raw.l=backL;raw.r=!backL;raw.u=false}
  f.cmd.dir=relDir(f,raw);
  for(const b of ['LP','HP','LK','HK','SP','SU','AU','TA','AS','DG']){
    const was=f.cmd.held[b];f.cmd.held[b]=raw[b];
    // durante il fermo immagine dei colpi il tasto resta in memoria (input buffer)
    if(raw[b]&&!was)f.cmd.press[b]=6; else if(f.cmd.press[b]>0&&G.hitstop===0&&G.freeze===0)f.cmd.press[b]--;
  }
}

// Touch: levetta a sinistra, tasti a destra
function setupTouch(){
  // levetta: si tocca in qualsiasi punto della metà sinistra, la levetta si sposta sotto il dito
  const zone=$('#t-zone'),stick=$('#t-stick'),knob=$('#t-knob');let sid=null,cx=0,cy=0,home=null;
  let lastDir='';
  const upd=(x,y)=>{const max=stick.offsetWidth*.3;let dx=x-cx,dy=y-cy,d=Math.hypot(dx,dy);
    // la base segue il dito: invertire direzione è immediato
    if(d>max){const k=(d-max)/d;cx+=dx*k;cy+=dy*k;dx=x-cx;dy=y-cy;d=max;
      const r=stick.getBoundingClientRect();stick.style.left=(cx-r.width/2)+'px';stick.style.bottom=(innerHeight-cy-r.height/2)+'px'}
    knob.style.transform=`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px))`;
    const a=Math.atan2(dy,dx),dead=d<max*.14;
    TOUCH.r=!dead&&Math.cos(a)>.38;TOUCH.l=!dead&&Math.cos(a)<-.38;TOUCH.d=!dead&&Math.sin(a)>.5;TOUCH.u=!dead&&Math.sin(a)<-.5;
    const nd=(TOUCH.l?'l':'')+(TOUCH.r?'r':'')+(TOUCH.u?'u':'')+(TOUCH.d?'d':'');
    if(nd!==lastDir){lastDir=nd;if(nd&&navigator.vibrate)try{navigator.vibrate(6)}catch(e){}}};
  zone.addEventListener('touchstart',e=>{e.preventDefault();initAudio();const t=e.changedTouches[0];sid=t.identifier;
    const r=stick.getBoundingClientRect();home=home||{l:stick.style.left,b:stick.style.bottom};
    stick.style.left=(t.clientX-r.width/2)+'px';stick.style.bottom=(innerHeight-t.clientY-r.height/2)+'px';
    cx=t.clientX;cy=t.clientY;upd(cx,cy)},{passive:false});
  zone.addEventListener('touchmove',e=>{e.preventDefault();for(const t of e.changedTouches)if(t.identifier===sid)upd(t.clientX,t.clientY)},{passive:false});
  addEventListener('touchmove',e=>{if(sid==null||e.target===zone)return;for(const t of e.changedTouches)if(t.identifier===sid)upd(t.clientX,t.clientY)},{passive:true});
  addEventListener('touchend',e=>{if(sid!=null&&e.target!==zone)end(e)},{passive:true});
  const end=e=>{for(const t of e.changedTouches)if(t.identifier===sid){sid=null;knob.style.transform='';TOUCH.l=TOUCH.r=TOUCH.u=TOUCH.d=0;lastDir='';
    if(home){stick.style.left=home.l;stick.style.bottom=home.b}}};
  zone.addEventListener('touchend',end);zone.addEventListener('touchcancel',end);
  // al primo tocco dello schermo i comandi compaiono (salvo che siano stati spenti a mano)
  addEventListener('touchstart',()=>{let s=null;try{s=localStorage.getItem('kotc-touch')}catch(e){}
    if(s!=='0'&&!document.body.classList.contains('touch')){document.body.classList.add('touch');
      document.querySelectorAll('.touch-toggle').forEach(b=>b.textContent='TASTI A SCHERMO: ON')}},{passive:true});
  document.querySelectorAll('[data-btn]').forEach(el=>{
    const k=el.dataset.btn;
    const keys=k==='DR'?['HP','HK']:k==='TE'?['HK']:[k];   // DRIVE = PF+CF insieme; TECNICA = CF con la tecnica (← per la seconda)
    if(k==='GU'){el.addEventListener('touchstart',e=>{e.preventDefault();window.GUARD_ON=1;el.classList.add('on')},{passive:false});const offG=e=>{e.preventDefault();window.GUARD_ON=0;el.classList.remove('on')};el.addEventListener('touchend',offG,{passive:false});el.addEventListener('touchcancel',offG,{passive:false});return}
    el.addEventListener('touchstart',e=>{e.preventDefault();initAudio();if(k==='TE')window.TECH_TAP=G.frame;let ks=keys;
      // tasti semplici: PUGNO e CALCIO diventano FORTI se tieni la levetta verso l'avversario (meno tasti sullo schermo)
      if((k==='LP'||k==='LK')&&document.body.classList.contains('tsimple')&&!document.body.classList.contains('volley')){const me=G.fighters&&G.fighters.find(x=>x.side===0&&x.control==='human');
        if(me&&(me.face>0?TOUCH.r:TOUCH.l))ks=[k==='LP'?'HP':'HK'];else if(me&&k==='LP'&&TOUCH.d)ks=['LK'];else if(me&&k==='LP'&&(me.face>0?TOUCH.l:TOUCH.r))ks=['HK']}el._ks=ks;for(const q of ks){TOUCH[q]=1;TAPS['touch'+q]=true}el.classList.add('on')},{passive:false});
    const off=e=>{e.preventDefault();for(const q of (el._ks||keys))TOUCH[q]=0;TOUCH.HK=k==='LK'?0:TOUCH.HK;el.classList.remove('on')};
    el.addEventListener('touchend',off,{passive:false});el.addEventListener('touchcancel',off,{passive:false});
  });
}

// tasto SUPER sul telefono: si riempie con la barra e pulsa quando il super e' pronto (basta premerlo, niente mezzelune)
(function asBtnLoop(){const tick=()=>{const b=document.querySelector('[data-btn=AS]');if(b&&document.body.classList.contains('touch')){const f=G.fighters&&G.fighters.find(x=>x.side===0&&x.control==='human');const k=f&&f.assistBar!=null?f.assistBar/1000:0;b.style.setProperty('--afill',Math.round(k*100)+'%');b.classList.toggle('ready',k>=1)}setTimeout(tick,150)};tick()})();
(function suBtnLoop(){const b=document.querySelector('[data-btn=SU]');let last='';const tag=()=>b.querySelector('i')||b.appendChild(document.createElement('i'));
  const tick=()=>{if(b&&document.body.classList.contains('touch')){const f=!(typeof VB!=='undefined'&&VB.on)&&G.fighters&&G.fighters.find(x=>x.side===0&&x.control==='human');
    if(!f){if(last!=='v'){last='v';b.style.removeProperty('--fill');b.classList.remove('ready','fs');tag().textContent=''}requestAnimationFrame(tick);return}
    const m=f?f.meter|0:0,st=(f?Math.min(100,(m%1000)/10|0):0)+'|'+(m/1000|0);
    if(st!==last){last=st;b.classList.add('fs');const n=m/1000|0;b.style.setProperty('--fill',(n>=1?100:(m%1000)/10)+'%');b.classList.toggle('ready',n>=1);tag().textContent=n>1?'x'+n:''}}
    requestAnimationFrame(tick)};requestAnimationFrame(tick)})();
// ------------------------------------------------------------
//  Menu
// ------------------------------------------------------------
function show(id){if(id==='title'&&typeof medalScan==='function'){medalScan();medalTitle()}
document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('active',s.id===id));APP.screen=id;document.body.dataset.scr=id||'fight';
  if(['title','select','vs-menu','vb-menu','train-menu','modes','medals','records','tourney-setup','rumble-menu','account','leader'].includes(id)&&G.phase==='menu')menuMusic();
  document.body.classList.toggle('in-fight',!id);
  {let h=document.getElementById('home-btn');if(!h){h=document.createElement('button');h.id='home-btn';h.textContent='⌂ MENU';h.onclick=()=>{try{if(typeof stopDemo==='function')stopDemo()}catch(e){}APP.selecting=0;show('title')};document.body.appendChild(h)}
   h.style.display=(id&&!['title','loading','vs','pause','result'].includes(id))?'block':'none'}}
function buildSelect(){
  const grid=$('#roster');grid.innerHTML='';
  CHARS.forEach((c,i)=>{
    const el=document.createElement('button');el.className='card';el.dataset.i=i;el.style.setProperty('--c',c.color);
    el.innerHTML=`<img src="assets/chars/${c.id}/portrait.webp" alt="${c.name}"><b style="--nl:${c.name.length}">${c.name}</b><span class="tag"></span>`;
    el.onclick=()=>{initAudio();
      if(APP.dual){const D=APP.dual,pl=D.ready[0]?1:0;if(D.ready[pl])return;if(D.cur[pl]===i)dualAct(pl,'ok');else{D.cur[pl]=i;APP.cursor=i;APP.dualLast=pl;highlight();sfx('menu_move',1,.5)}return}
      if(APP.cursor===i){pick()}else{APP.cursor=i;highlight();sfx('menu_move',1,.5)}};
    el.onmouseenter=()=>{if(APP.dual)return;APP.cursor=i;highlight()};
    grid.appendChild(el);
  });
  const ar=$('#arenas');ar.innerHTML='';
  ARENAS.forEach(a=>{const b=document.createElement('button');b.className='arena'+(a===APP.arena?' sel':'');b.innerHTML=`<img src="assets/arenas/${a}.webp" alt=""><span>${ARENA_NAMES[a]}</span>`;
    b.onclick=()=>{APP.arena=a;selArena(0)};ar.appendChild(b)});
  $('#arenas').style.display=APP.mode==='arcade'?'none':'';
  $('#arena-pick').style.visibility=APP.mode==='arcade'?'hidden':'';selArena(0);
}
// telefono: frecce, conferma, cambio arena e scorrimento col dito sul lottatore
function selMove(d){
  const n=CHARS.length;
  if(APP.dual){const D=APP.dual,pl=D.ready[0]?1:0;if(D.ready[pl])return;D.cur[pl]=(D.cur[pl]+d+n)%n;APP.cursor=D.cur[pl];APP.dualLast=pl}
  else APP.cursor=(APP.cursor+d+n)%n;
  highlight();sfx('menu_move',1,.5);
}
function selOk(){initAudio();const el=document.querySelectorAll('#roster .card')[APP.cursor];if(el)el.onclick()}
function selArena(d){
  const i=Math.max(0,ARENAS.indexOf(APP.arena));APP.arena=ARENAS[(i+d+ARENAS.length)%ARENAS.length];
  $('#ar-name').textContent=ARENA_NAMES[APP.arena]||APP.arena;$('#select').style.setProperty('--ar',`url(assets/arenas/${APP.arena}.webp)`);
  document.querySelectorAll('.arena').forEach((x,k)=>x.classList.toggle('sel',ARENAS[k]===APP.arena));if(d)sfx('menu_move',1.2,.5);
}
function setupSelectPhone(){
  $('#sel-prev').onclick=()=>selMove(-1);$('#sel-next').onclick=()=>selMove(1);$('#sel-ok').onclick=selOk;
  $('#ar-prev').onclick=()=>selArena(-1);$('#ar-next').onclick=()=>selArena(1);
  let sx0=null,sy0=0;const sel=$('#select');
  sel.addEventListener('touchstart',e=>{const t=e.touches[0];if(t.clientX<innerWidth*.45&&t.clientY<innerHeight-90){sx0=t.clientX;sy0=t.clientY}else sx0=null},{passive:true});
  sel.addEventListener('touchend',e=>{if(sx0==null)return;const t=e.changedTouches[0],dx=t.clientX-sx0,dy=t.clientY-sy0;
    if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy))selMove(dx<0?1:-1);else if(Math.abs(dx)<10&&Math.abs(dy)<10)selOk();sx0=null},{passive:true});
}
function dossier(i){
  const c=CHARS[i],s=c.specials;
  const st=(n,v,k)=>`<div class="stat"><span>${n}</span><i style="--v:${Math.max(.5,Math.min(5,v))}"></i>${k?`<b>${k}</b>`:''}</div>`;
  const S=c.stats||{v:5,p:5,r:5},pw=S.p/2,sp=S.v/2,df=S.r/2,LV=typeof charLevel==='function'?charLevel(c.id):1,lvR=typeof charRec==='function'?charRec(c.id):{xp:0},lvTxt=`<small class="lvl">LIVELLO ${LV}${LV<10?` · ${lvR.xp}/${chNeed(LV)} XP`:' · MAX'}</small>`;
  const list=Object.values(s).map(x=>x.name).concat([c.super.name+' (SUPER)']);
  if(APP.mode==='volley'&&typeof VB_ST!=='undefined'){const v=VB_ST[c.id]||[3,3,3,3],g=VB_SIG[c.id]||['SCHIACCIATA'];
    return `<img src="assets/chars/${c.id}/portrait.webp" alt=""><div><div class="dh"><h3 style="color:${c.color}">${c.name}</h3><small class="sty">Beach volley</small></div>${lvTxt}
    ${st('POTENZA',v[0])}${st('SALTO',v[1])}${st('DIFESA',v[2])}${st('MURO',v[3])}<ul><li>Schiacciata firmata: <b>${g[0]}</b></li></ul><button id="pal-btn" class="locked" style="display:none"></button></div>`}
  const sty=String(c.style||'').split('·'),sty2=(sty[sty.length-1]||'').trim();
  return `<img src="assets/chars/${c.id}/portrait.webp" alt=""><div><div class="dh"><h3 style="color:${c.color}">${c.name}</h3><small class="sty">${sty2}</small></div>${lvTxt}
    ${st('POTENZA',pw,S.p)}${st('VELOCITÀ',sp,S.v)}${st('RESISTENZA',df,S.r)}<ul>${Object.values(s).map(x=>`<li>${x.name}</li>`).join('')}<li>${c.super.name} · <em>SUPER</em></li></ul>
    <button id="pal-btn" class="${palOptions(c.id).length>1?'':'locked'}">${palOptions(c.id).length>1?'DIVISA: '+PAL_NAME[APP.altPick]:'DIVISA ORIGINALE · '+(palNextLock(c.id)?palNextLock(c.id)[0]+' 🔒 LIV. '+palNextLock(c.id)[1]:'')}</button>
    ${SAVE.best[c.id]?`<small class="best">Record: ${SAVE.best[c.id].toLocaleString('it-IT')}${SAVE.story[c.id]?' · Storia ✔':''}</small>`:''}</div>`;
}
function selFaces(){
  const D=APP.dual,two=APP.mode==='versus';let L=null,R=null;
  if(D){L=D.cur[0];R=D.cur[1]}
  else if(APP.tagSel||(APP.mode==='rumble'&&(APP.rumbleN||1)>1)){L=APP.cursor}
  else if(APP.selecting>0){L=APP.p1;R=APP.cursor}else L=APP.cursor;
  for(const [k,i] of [['l',L],['r',R]]){const el=$('#sface-'+k);if(!el)continue;
    if(i==null||!CHARS[i]){el.classList.remove('on');el.dataset.i='';continue}
    const c=CHARS[i];if(el.dataset.i!==String(i)){el.dataset.i=i;el.querySelector('img').src=`assets/chars/${c.id}/face.webp`;el.querySelector('b').textContent=c.name;el.style.setProperty('--fc',c.color);el.style.setProperty('--nl',Math.max(5,c.name.length));
      el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop')}
    {const em=el.querySelector('em');if(em)em.textContent=APP.mode==='volley'?'Beach volley':String(c.style||'').split('·')[0].trim()}
    el.classList.add('on')}
}
function highlight(){try{selFaces()}catch(e){}
  document.querySelectorAll('.card').forEach((el,i)=>{
    el.classList.toggle('cur',i===APP.cursor);
    el.querySelector('.tag').textContent=APP.selecting>0&&i===APP.p1?'G1':'';
  });
  const d=$('#dossier');d.innerHTML=dossier(APP.cursor);d.style.setProperty('--c',CHARS[APP.cursor].color);$('#select').style.setProperty('--selc',CHARS[APP.cursor].color);
  const cur=document.querySelectorAll('#roster .card')[APP.cursor];if(cur&&innerHeight<=500)cur.scrollIntoView({inline:'center',block:'nearest',behavior:'smooth'});
  if(!palOptions(CHARS[APP.cursor].id).includes(APP.altPick))APP.altPick=false;
  palApply(d.querySelector('img'),`assets/chars/${CHARS[APP.cursor].id}/portrait.webp`,APP.altPick);
  {const fi=document.querySelector('#sface-l img'),cc=CHARS[APP.cursor];if(fi&&cc&&!APP.dual)palApply(fi,`assets/chars/${cc.id}/face.webp`,APP.altPick)}
  $('#pal-btn').onclick=e=>{e.stopPropagation();const o=palOptions(CHARS[APP.cursor].id);if(o.length>1){APP.altPick=o[(o.indexOf(APP.altPick)+1)%o.length];highlight();sfx('menu_move',1.3,.5)}};
  const two=APP.mode==='versus'&&APP.vsKind==='two';
  {const ok=$('#sel-ok'),fin=APP.selecting>0||APP.mode==='arcade'||(APP.mode==='training'&&APP.trainKind!=='free')||(APP.mode==='versus'&&['survival','net'].includes(APP.vsKind));if(ok)ok.textContent=fin?'ENTRA IN ARENA':'CONFERMA'}
  if(APP.dual)return dualHighlight();
  if(APP.tagSel)return tagSelHighlight();
  if(APP.mode==='rumble'&&(APP.rumbleN||1)>1){document.querySelectorAll('.card').forEach((el,i)=>{el.querySelector('.tag').textContent=APP.rumblePicks.map((c,k)=>c===i?'G'+(k+1):'').filter(Boolean).join(' · ')});
    $('#select-title').textContent='G'+(APP.rumblePicks.length+1)+' · SCEGLI IL LOTTATORE';return}
  $('#select-title').textContent=APP.selecting===0?(two?'GIOCATORE 1 · SCEGLI':'SCEGLI IL TUO LOTTATORE'):(two?'GIOCATORE 2 · SCEGLI':APP.mode==='versus'?'SCEGLI L’AVVERSARIO':APP.mode==='volley'?'SCEGLI IL COMPAGNO':'SCEGLI IL MANICHINO');
}
function openSelect(mode){
  APP.mode=mode;APP.selecting=0;APP.cursor=APP.p1||0;APP.dual=null;APP.rumblePicks=[];
  APP.tagSel=mode==='versus'&&/^tag/.test(APP.vsKind)?{step:0,picks:[[],[]]}:null;
  if(mode==='versus'&&APP.vsKind==='two')dualStart();
  if(typeof netSelectOpen==='function')netSelectOpen();
  buildSelect();highlight();show('select');
}
// scelta delle squadre nel tag team: G1 sceglie 2 lottatori, poi G2 (o la CPU)
function tagPick(){
  const S=APP.tagSel,pl=S.step<2?0:1,n=CHARS.length;S.picks[pl].push(APP.cursor);S.step++;
  if(S.step===2&&APP.vsKind==='tagcpu'){
    const pool=[...Array(n).keys()].filter(i=>!S.picks[0].includes(i));
    for(let k=0;k<2;k++){const j=Math.floor(Math.random()*pool.length);S.picks[1].push(pool.splice(j,1)[0])}
    S.step=4;
  }
  if(S.step>=4){APP.tagPicks=S.picks;APP.tagSel=null;APP.alt=[false,false];APP.altPick=false;startMatch(S.picks[0][0],S.picks[1][0]);return}
  APP.cursor=(APP.cursor+1)%n;highlight();
}
function tagSelHighlight(){
  const S=APP.tagSel;
  document.querySelectorAll('.card').forEach((el,i)=>{const t=[];if(S.picks[0].includes(i))t.push('G1');if(S.picks[1].includes(i))t.push('G2');el.querySelector('.tag').textContent=t.join(' · ')});
  const two=APP.vsKind==='tag2';
  $('#select-title').textContent=[two?'G1 · PRIMO LOTTATORE':'SCEGLI IL PRIMO LOTTATORE',two?'G1 · IL COMPAGNO':'SCEGLI IL COMPAGNO','G2 · PRIMO LOTTATORE','G2 · IL COMPAGNO'][S.step];
}
function pick(){
  sfx('menu_ok',1,.6);
  if(APP.mode==='volley')return vbPick();
  if(APP.tagSel)return tagPick();
  if(APP.selecting===0){
    APP.p1=APP.cursor;APP.alt=[APP.altPick,false];APP.altPick=false;
    if(APP.mode==='arcade')return startArcade(APP.p1);
    if(APP.mode==='training'&&APP.trainKind!=='free')return startMatch(APP.p1,APP.p1===1?0:1);
    if(APP.mode==='versus'&&APP.vsKind==='survival')return startSurvival();
    if(APP.mode==='rumble'){APP.rumblePicks.push(APP.p1);if(APP.rumblePicks.length>=(APP.rumbleN||1))return startRumble(APP.rumblePicks);APP.cursor=(APP.p1+1)%CHARS.length;highlight();return}
    if(APP.mode==='versus'&&APP.vsKind==='net')return netPick(APP.p1);
    APP.selecting=1;APP.cursor=(APP.p1+1)%CHARS.length;highlight();return;
  }
  APP.alt[1]=APP.mode==='versus'&&APP.vsKind==='two'&&APP.altPick;APP.altPick=false;
  APP.p2=APP.cursor;startMatch(APP.p1,APP.p2);
}
function menuKey(code){
  if(APP.screen==='story'){if(['Enter','Space','KeyU','KeyZ','KeyJ','Numpad4'].includes(code))storyNext();if(code==='Escape')storyEnd();return}
  if(G.training&&code==='Tab'&&!APP.screen&&G.trial){G.trial.i=(G.trial.i+1)%TRIALS.length;G.trial.hits=[];G.trial.prog=0;return}
  if(APP.screen==='select'){
    if(APP.dual)return dualKey(code);
    const n=CHARS.length;
    const cols=getComputedStyle($('#roster')).gridTemplateColumns.split(' ').length;
    if(['KeyA','ArrowLeft'].includes(code)){APP.cursor=(APP.cursor+n-1)%n;highlight();sfx('menu_move',1,.5)}
    if(['KeyD','ArrowRight'].includes(code)){APP.cursor=(APP.cursor+1)%n;highlight();sfx('menu_move',1,.5)}
    if(['KeyW','ArrowUp'].includes(code)){APP.cursor=(APP.cursor-cols+n)%n;highlight();sfx('menu_move',1,.5)}
    if(['KeyS','ArrowDown'].includes(code)){APP.cursor=(APP.cursor+cols)%n;highlight();sfx('menu_move',1,.5)}
    if(['Enter','KeyU','Space','KeyZ','Numpad4'].includes(code))pick();
    if(['KeyO','KeyB'].includes(code))$('#pal-btn')?.click();
    if(code==='Escape'&&!NET.on)show('title');
  } else if(APP.screen==='title'){
    if(code==='Enter')openSelect('arcade');
  } else if(!APP.screen&&(code==='Escape'||code==='KeyP')&&['fight','intro'].includes(G.phase)){pause(true)}
  else if(APP.screen==='pause'&&(code==='Escape'||code==='KeyP'))pause(false);
  if(G.training&&code==='Tab'&&!APP.screen){G.dummyMode=DUMMY_NEXT[G.dummyMode]||'stand'}
  if(G.training&&!APP.screen&&code==='KeyR')trainRecToggle();
  if(G.training&&!APP.screen&&code==='KeyB')G.showBoxes=!G.showBoxes;
  if(code==='KeyM')toggleMusic();
  if(code==='KeyH')document.body.classList.toggle('nohelp');
}
function pause(on){
  G.paused=on; if(NET.on)netSend({t:'pause',on}); if(on){show('pause');stopMusic();setTimeout(()=>$('#p-resume').focus(),30)} else {show(null);playMusic(fightTrack())}
}
function moveListHTML(ci){
  const c=CHARS[ci],s=c.specials,row=(n,k,d='')=>`<tr><td>${n}</td><td class="k">${k}</td><td>${d}</td></tr>`;
  let h=`<h3 style="color:${c.color}">${c.name}</h3><table>`;
  if(s.fireball)h+=row(s.fireball.name,'↓ → + PUGNO','a distanza (anche ↓↘→)');
  if(s.rising)h+=row(s.rising.name,'→ ↓ + PUGNO','anti-aereo, invincibile all’inizio');
  if(s.rush)h+=row(s.rush.name,'↓ ← + CALCIO',s.rush.armor?'carica con armatura':'carica in avanti');
  if(s.grab)h+=row(s.grab.name,'← ↓ → + PUGNO','presa di comando, non si para');
  if(s.dive)h+=row(s.dive.name,'in salto ↓ → + CALCIO','picchiata, va parata in piedi');
  if(s.counter)h+=row(s.counter.name,'↓ ← + PUGNO','para e risponde se ti colpiscono');
  const T=TECH[c.id];if(T){const ds=t=>t.grab?'presa, non si para':t.counter?'para e contrattacca':t.level==='low'?'bassa':t.level==='high'?'va parata in piedi':t.launch?'lancia in aria':t.armor?'con armatura':'';
    h+=row('<span style="color:#ffcf2e">'+T.A.name+'</span>','→ + CALCIO FORTE',ds(T.A));h+=row('<span style="color:#ffcf2e">'+T.B.name+'</span>','← + CALCIO FORTE',ds(T.B))}
  h+=row('SUPER · '+c.super.name,'↓ → ↓ → + PUGNO','oppure tasto SUPER · costa 1 barra');
  h+=row('LAUNCHER','↓ + PUGNO FORTE','poi ↑ per il super salto e combo aerea');
  h+=row('SPAZZATA','↓ + CALCIO FORTE','atterra, va parata bassa');
  h+=row('PRESA','→ o ← + PUGNO FORTE da vicino','');
  h+=row('SCATTO','→ → oppure ← ←','');
  h+=row('<span style="color:#5dff9e">DRIVE IMPACT</span>','PUGNO FORTE + CALCIO FORTE','assorbe 2 colpi, sfonda la guardia all’angolo · 1 tacca');
  h+=row('<span style="color:#5dff9e">DRIVE RUSH</span>','PF + CF mentre il tuo colpo tocca','scatto e combo più lunghe · 3 tacche');
  h+=row('<span style="color:#4dd2ff">PARATA</span>','tocca → quando arriva il colpo (↓ per i bassi)','zero danni, ricarica la Drive, l’avversario resta scoperto');
  h+=row('AURA','↓ + PF + CF (con 1 barra super)','');
  h+=row('SCORCIATOIA SP','SP / SP+↑ / SP+→ / SP+↓','speciali con un tasto (−15% danno)');
  h+=row('MOSSE EX','speciale con DUE pugni o DUE calci','più forte, costa mezza barra');
  h+=row('LIBERARSI','PL + CL appena ti afferrano','annulla le prese normali');
  h+=row('RIALZATA RAPIDA','premi un tasto quando cadi','non dopo prese di comando e super');
  return h+'</table>';
}

// ------------------------------------------------------------
//  Partita e round
// ------------------------------------------------------------
function startMatch(p1,p2){
  const tag=APP.mode==='versus'&&/^tag/.test(APP.vsKind||'')&&APP.tagPicks?APP.tagPicks:[];
  return needAnim([p1,p2,tag],()=>startMatchNow(p1,p2));
}
function startMatchNow(p1,p2){
  if(typeof vbStop==='function')vbStop();
  G.rumble=null;G.ring=null;document.body.classList.remove('rumble');
  APP.p1=p1;APP.p2=p2;
  G.training=APP.mode==='training';G.dummyMode='stand';G.trainInfo=null;document.body.classList.toggle('training',G.training);
  const kind=matchSetup(p1,p2);
  G.arena=(APP.mode!=='arcade'&&typeof HOME!=='undefined'&&CHARS[p2]&&HOME[CHARS[p2].id])||APP.arena;   // MEZZANOTTE: si combatte a casa dell'avversario
  const ctrl2=APP.mode==='versus'?(['two','net','tag2'].includes(APP.vsKind)?'human':'cpu'):APP.mode==='training'?'dummy':'cpu';
  G.fighters=[makeFighter(0,p1,'human'),makeFighter(1,p2,ctrl2)];
  G.tag=null;if(APP.mode==='versus'&&/^tag/.test(APP.vsKind)&&APP.tagPicks)tagSetup(APP.tagPicks);
  document.body.classList.toggle('tag',!!G.tag);
  if(APP.mode==='arcade'){const base={easy:'easy',normal:'normal',hard:'hard',expert:'expert',master:'master'}[APP.diff];G.difficulty=base}
  else G.difficulty=APP.diff;
  if(APP.vsKind==='survival'&&APP.mode==='versus')survivalSetup();
  G.round=1;
  if(G.training)trainingStart(APP.trainKind);
  setTimeout(()=>G.fighters.forEach(warmPalette),60);
  // schermata VS
  $('#vs-l').src=`assets/chars/${CHARS[p1].id}/card.webp`;$('#vs-r').src=`assets/chars/${CHARS[p2].id}/card.webp`;$('#vs-lm').src=`assets/spirits/${CHARS[p1].id}.webp`;$('#vs-rm').src=`assets/spirits/${CHARS[p2].id}.webp`;{const v=$('#vs');v.querySelectorAll('.vs-card,.vs-mon,.name span').forEach(e=>{e.style.animation='none';void e.offsetWidth;e.style.animation=''})}
  const [f1,f2]=G.fighters;
  $('#vs-ln').textContent=G.tag?tagTeamName(0):f1.c.name;$('#vs-rn').textContent=G.tag?tagTeamName(1):f2.c.name;
  $('#vs-lq').textContent='«'+CHARS[p1].quote+'»';$('#vs-rq').textContent=kind==='secret'?'«...»':'«'+CHARS[p2].quote+'»';
  palApply($('#vs-l'),`assets/chars/${CHARS[p1].id}/card.webp`,f1.pal);palApply($('#vs-r'),`assets/chars/${CHARS[p2].id}/card.webp`,f2.pal);
  const label=kind==='rival'?'RIVALE · ':kind==='boss'?'BOSS FINALE · ':kind==='secret'?'??? · ':'';
  $('#vs-info').textContent=APP.mode==='arcade'?`${label}INCONTRO ${APP.step+1} / ${APP.ladder.length} · ${ARENA_NAMES[G.arena]}`:ARENA_NAMES[G.arena];
  tmControls();medalPlayed();
  document.body.classList.toggle('two',twoPlayers()&&padCount()===0);
  if(twoPlayers()){const n=padCount();
    $('#vs-info').textContent=n>=2?'G1: JOYPAD 1 · G2: JOYPAD 2':n===1?'G1: TASTIERA · G2: JOYPAD':'G1: W A S D + U I J K   ·   G2: FRECCE + 7 8 9 0'}
  if(APP.mode==='versus'&&APP.vsKind==='survival')$('#vs-info').textContent=`SOPRAVVIVENZA · AVVERSARIO ${APP.surv+1}`;
  show('vs');sfx('super',.8,.7);
  G.round=1;playMusic(fightTrack());
  setTimeout(()=>{show(null);startRound()},G.training?300:3000);
}
// MEZZANOTTE: quando il tempo scende a 60 o uno dei due va sotto metà vita, rintocca la mezzanotte e tutti si trasformano
function midnightCheck(){
  if(G.midnight){G.midT=(G.midT||0)+1;
    if(G.midT===84)for(const f of G.fighters){f.trans=false;f.night=true;f.flash=8;f.hp=Math.min(f.c.hp,f.hp+f.c.hp*.08);f.meter=Math.min(3000,(f.meter||0)+500)}
    if(G.midT===40){sfx('super',.6,.75);G.shake=Math.max(G.shake||0,10)}
    return}
  if(G.phase!=='fight')return;
  if(!(G.timer<=60||G.fighters.some(f=>f.hp<f.c.hp*.5)||(G.training&&(G.fightT=(G.fightT||0)+1)>900)))return;
  G.midnight=true;G.midT=0;G.freeze=Math.max(G.freeze,100);G.shake=Math.max(G.shake||0,14);
  setBanner('MEZZANOTTE','le leggende si risvegliano',130,'#8fe8ff');sfx('bell',.8,1);sfx('super',.55,.8);
  for(const f of G.fighters){f.trans=true;f.flash=10}
}
function startRound(){G.midnight=false;G.midT=0;G.fightT=0;
  vfxReset();afxReset();bldReset();replayReset();fatalReset();if(typeof liveReset==='function'){G.assists=[];liveReset()}if(typeof weatherRound==='function')weatherRound();
  for(const f of G.fighters){
    const keep={wins:f.wins,meter:G.round===1?0:f.meter};
    Object.assign(f,makeFighter(f.side,f.ci,f.control),keep);
  }
  tagReset();
  if(G.training){G.fighters[0].meter=3000}
  if(survivalOn()&&APP.survHP!=null){const f=G.fighters[0];f.hp=f.red=Math.round(APP.survHP);f.meter=APP.survMeter||0}
  G.koWinner=undefined;G.koFx=null;  G.proj=[];G.sparks=[];G.texts=[];G.cam.x=(STAGE_W-W)/2;G.timer=99;G.timerTick=0;G.hitstop=0;G.freeze=0;G.slowmo=0;G.events=[];
  if(G.training){G.phase='fight';return}
  G.firstHit=false;G.phase='intro';G.phaseT=0;if(AUDIO.buf&&AUDIO.buf.bell)sfx('bell',G.round===3?.9:1,.8);else sfx('gong',G.round===3?.85:1,.55);setBanner(survivalOn()?'AVVERSARIO '+(APP.surv+1):G.round===3?'RINTOCCO FINALE':'RINTOCCO '+['','I','II','III','IV','V'][G.round]||G.round,'',70);
  say(G.round===3?'Final round':'Round '+['one','two','three'][G.round-1]);
  if(G.round===3){sfx('crowd',.9,.7);playMusic(fightTrack())}
}
function setBanner(t,sub,frames,color){G.banner=t;G.sub=sub;G.bannerT=frames;G.bannerAge=0;G.bannerColor=color}
function handleEvents(){
  for(const e of G.events){
    vfxEvent(e);spiritEvent(e);crowdEvent(e);medalEvent(e);afxEvent(e);bloodEvent(e);
    if(e.type==='sfx')sfx(e.name,e.rate,e.vol);
    if(e.type==='super'){sfx('charge',1,.9);sfx('super',1,.7);sfx('breath',1,.7);ambientFlashes(10);sfx('crowd',1,.35)}
    if(e.type==='elim')rumbleOnElim(e);
    if(e.type==='aura'){const f=G.fighters.find(g=>g.side===e.who);sfx('super',.8,1);sfx('breath',.8,.8);sfx('explode',.7,.6);sfx('crowd',1.1,.5);ambientFlashes(14);buzz(e.who,200,1)}
    if(e.type==='auraEnd'){sfx('whoosh',.6,.5)}
    if(e.type==='taunt'){sfx('ooh',1.15,.4)}
    if(e.type==='dizzy'){addText('STORDITO!',e.x,e.y-40,'#ffe14d');sfx('ooh',1,.7);sfx('crowd',1.15,.45);buzz(e.who,120,.6)}
    if(e.type==='laststand'){const f=G.fighters.find(g=>g.side===e.who);setBanner("ALL'ULTIMO FIATO!",f.c.name+' · +1 BARRA SUPER',80,'#ff4d6d');sfx('super',.7,.8);sfx('crowd',1.1,.5);say('Last chance!')}
    if(e.type==='wall'){ambientWall(e.x,e.y,e.dir,e.big);G.shake=Math.max(G.shake,e.big?9:5);sfx('body',.55,.8)}
    if(e.type==='combo'){comboCallout(e);const cf=G.fighters.find(g=>g.side===e.who);if(cf)cf.comboShow={n:e.n,dmg:e.dmg,at:G.frame};if(e.who===0&&G.ms)G.ms.maxCombo=Math.max(G.ms.maxCombo,e.n)}
    if(e.type==='hit'&&G.training)trialOnHit(e);
    if(e.type==='hit')hitBuzz(e);
    // annunciatore da sala giochi
    if(e.type==='hit'&&G.phase==='fight'&&!G.training&&!APP.demo){
      if(!G.firstHit){G.firstHit=true;annCall('FIRST ATTACK!','#ffcf2e',e.who)}
      else if(e.reversal)annCall('REVERSAL!','#ff9b3d',e.who);
      else if(e.punish&&e.n===1)annCall('PUNISH COUNTER!','#ff4d6d',e.who);
      else if(e.counter&&e.n===1)annCall('COUNTER!','#ff4d6d',e.who);
      else if(e.n===10||e.n===15)annCall(e.n+' HIT COMBO!','#7dff9b',e.who)}
    if(e.type==='parry'&&!G.training&&(G.parryCall=(G.parryCall||0)+1)%3===1)annCall('PARRY!','#4dd2ff',e.who);
    if(e.type==='drive'&&e.kind==='crush')annCall('GUARD CRUSH!','#5dff9e',e.who);
    if(e.type==='burnout')annCall('BURNOUT!','#9aa3b5',1-e.who);
    if(e.type==='hit'){
      if(e.key==='proj')sfx('explode',e.super?.9:1.3,e.super?.9:.5);
      if(e.super&&e.last)sfx('explode',.85,1);
      if(e.counter||e.punish){sfx('counter',1,.75);sfx('ooh',1,.45)}
      if(e.n===5)sfx('crowd',1.05,.45);
    }
    if(e.type==='ko'&&G.phase==='fight'&&G.tag&&tagOnKO(e)){}
    else if(e.type==='ko'&&G.phase==='fight'){fatalCheck(e);replayOnKO();G.phase='ko';G.phaseT=0;G.koWinner=e.winner;
      const perfect=e.winner.hp>=e.winner.c.hp;setBanner('SPENTO!',perfect?'SENZA UN GRAFFIO':'',FATAL?42:150,'#ff3355');sfx('ko',1,1);sfx('ko_sting',1,.85);say(perfect?'K.O.... Perfect!':'K.O.!');buzz(e.loser.control==='human'?e.loser.side:e.winner.side,260,1);ambientFlashes(perfect?30:18);sfx('crowd',.95,perfect?.8:.6)}
  }
  G.events.length=0;
}
function phaseStep(){
  G.phaseT++;fatalStep();crumbleStep();
  if(G.phase==='intro'){
    if(G.round===1&&!G.rumble&&!G.tag)for(const f of G.fighters){const ty=ENTRANCE[f.c.id];
      if((ty==='drop'&&G.phaseT===34)||(ty==='pounce'&&G.phaseT===36)){G.shake=Math.max(G.shake,ty==='drop'&&f.c.h>335?12:7);addDust(f.x,FLOOR,1.4);sfx('land',.8,1);sfx('heavy',.6,.6)}
      if((ty==='walk'||ty==='slide')&&G.phaseT<(ty==='slide'?30:52)&&G.phaseT%12===0)sfx('step',1,.35);
      if(ty==='slide'&&G.phaseT===1)sfx('dash',1,.6);
      if(ty==='spin'&&G.phaseT===1)sfx('whoosh',1,.6);
      if(ty==='pose'&&G.phaseT===16)sfx('crowd',1.1,.35)}
    const LONGI=G.round===1&&!G.rumble&&!G.tag&&!G.training,FT=LONGI?118:70;
    if(G.phaseT===FT){setBanner('LOTTA!','',45,'#fbf1d6');sfx('super',1.3,.6);say('Fight!')}
    if(G.phaseT>=FT+18){G.phase='fight'}
  } else if(G.phase==='fight'&&!G.training&&!G.rumble){
    if(G.hitstop===0&&G.freeze===0&&++G.timerTick>=60){G.timerTick=0;G.timer--;
      if(G.timer<=0){G.phase='ko';G.phaseT=0;const [a,b]=G.fighters,ra=a.hp/a.c.hp,rb=b.hp/b.c.hp;
        const ta=G.tag?tagTeamHp(0):ra,tb=G.tag?tagTeamHp(1):rb;G.koWinner=ta===tb?null:(ta>tb?a:b);setBanner("È L'ALBA",'tempo scaduto',150,'#f5d98a');say('Time!')}}
  } else if(G.phase==='ko'){
    if(G.phaseT===120&&!FATAL)replayMaybeStart();
    const w=G.koWinner,l=w?G.fighters[1-w.side]:null;
    if(G.phaseT>90&&w&&['idle','walk','crouch','land'].includes(w.state)){w.state='win';w.t=0}
    if(G.phaseT===(FATAL?340:200)){
      if(w)w.wins++;
      if(w&&APP.mode==='arcade'){if(w.side===1)APP.lostRound=true;else if(w.hp>=w.c.hp&&G.ms)G.ms.perfects++}
      if(!w&&APP.mode==='arcade')APP.lostRound=true;
      const winner=G.fighters.find(f=>f.wins>=(survivalOn()||G.tag?1:2));
      if(winner)endMatch(winner); else {G.round++;startRound()}
    }
  }
}
function endMatch(w){
  if(APP.demo){setTimeout(stopDemo,2500);return}
  G.phase='over';medalMatchEnd(w);
  const loser=G.fighters[1-w.side];if(loser.state!=='knockdown')loser.state='defeated';
  w.state='win';
  const humanWon=w.side===0||APP.mode==='versus';
  setTimeout(()=>say(APP.mode==='versus'?(w.side===0?'Player one wins':'Player two wins'):(w.side===0?'You win!':'You lose')),900);
  if(!APP.demo)setTimeout(()=>{stopMusic();if(humanWon){playMusic('vittoria',true);sfx('victory',1,.35)}else playMusic('sconfitta',true)},1400);
  setTimeout(()=>{
    $('#res-title').textContent=G.tag?tagTeamName(w.side)+' VINCONO':w.c.name+' VINCE';
    $('#res-quote').textContent='«'+w.c.winq+'»';
    $('#res-img').src=`assets/chars/${w.c.id}/portrait.webp`;
    let sub='',btns='';
    $('#res-tally').innerHTML='';
    if(APP.mode==='arcade'){({sub,btns}=arcadeResult(w))}
    else if(APP.mode==='tourney'){({sub,btns}=tourneyResult(w))}
    else if(survivalOn()){({sub,btns}=survivalResult(w))}
    else btns='<button data-act="rematch" class="primary">RIVINCITA</button><button data-act="select">CAMBIA LOTTATORI</button><button data-act="menu">MENU</button>';
    $('#res-sub').textContent=sub;$('#res-btns').innerHTML=btns;
    $('#res-btns').querySelectorAll('button').forEach(b=>b.onclick=()=>resultAction(b.dataset.act));medalScan();
    show('result');
    const first=$('#res-btns button');first&&first.focus();
  },1800);
}
function resultAction(a){
  if(NET.on&&netResult(a))return;
  if(a==='menu'){G.phase='menu';stopMusic();show('title')}
  if(a==='records'){G.phase='menu';stopMusic();showRecords()}
  if(a==='next')nextArcadeMatch();
  if(a==='ending')playEnding();
  if(a==='retry'){APP.continued=true;APP.score=0;startMatch(APP.p1,APP.ladder[APP.step])}
  if(a==='rematch')startMatch(APP.p1,APP.p2);
  if(a==='surv-next')startMatch(APP.p1,APP.p2);
  if(a==='surv-retry')startSurvival();
  if(a==='select')openSelect(APP.mode);
  if(a==='tourney'){G.phase='menu';stopMusic();tmShowBracket()}
}

// ------------------------------------------------------------
//  Manichino dell'allenamento
// ------------------------------------------------------------
function dummyThink(f,o){
  f.cmd.action=null;f.cmd.press={};
  if(G.dummyMode==='block'){
    const lvl=o.state==='attack'&&o.move?o.move.level:null;
    f.cmd.dir=airborne(o)||lvl==='high'?4:1;
  } else if(G.dummyMode==='jump'){f.cmd.dir=f.state==='idle'&&G.frame%50<4?8:5}
  else if(G.dummyMode==='attack'||G.dummyMode==='attackLow'){
    const d=Math.abs(o.x-f.x),near=d<=150*f.sz;f.cmd.dir=near?5:6;
    if(!near&&f.state==='walk')f.x+=Math.sign(o.x-f.x)*4.5;
    f.atkT=(f.atkT||0)+1;
    if(near&&['idle','walk'].includes(f.state)&&f.atkT>55){f.atkT=0;if(G.dummyMode==='attack')f.cmd.press.HP=6;else{f.cmd.dir=2;f.cmd.press.LK=6}}
    if(G.dummyMode==='attackLow'&&f.state==='attack')f.cmd.dir=2;
  }
  else if(G.dummyMode==='parry'){f.cmd.dir=5;const m=o.state==='attack'&&o.move;if(m&&o.t===m.su-3){f.cmd.dir=m.level==='low'?2:6}f.tapF=f.tapF;}
  else if(G.dummyMode==='replay'&&G.trec&&G.trec.seq.length){const s=G.trec.seq[G.trec.i%G.trec.seq.length];G.trec.i++;f.cmd.dir=s.dir;for(const b of s.pr)f.cmd.press[b]=6}
  else f.cmd.dir=5;
}
const DUMMY_NEXT={stand:'block',block:'parry',parry:'jump',jump:'attack',attack:'attackLow',attackLow:'stand',replay:'stand'};
const DUMMY_NAME={stand:'MANICHINO FERMO',block:'MANICHINO PARA',parry:'MANICHINO PARATA PERFETTA',jump:'MANICHINO SALTA',attack:'MANICHINO ATTACCA',attackLow:'MANICHINO ATTACCA BASSO',replay:'MANICHINO RIPETE LA REGISTRAZIONE'};

// ------------------------------------------------------------
//  Ciclo principale (60 aggiornamenti al secondo)
// ------------------------------------------------------------
let acc=0,lastT=0;
function tick(now){
  requestAnimationFrame(tick);
  const dt=Math.min(.1,(now-lastT)/1000||0);lastT=now;
  acc+=dt*(APP.speed||1);let steps=0;
  while(acc>=1/60&&steps<4){acc-=1/60;steps++;lerpSnap();fixedStep()}
  padPoll();
  if(G.phase!=='menu'){const a=Math.min(1,acc*60);lerpApply(a);try{render()}finally{lerpRestore()}}
}
// movimento fluido: il gioco avanza a passi fissi, lo schermo disegna le posizioni a meta' strada tra un passo e l'altro
const LERP=[];
function lerpSnap(){for(const f of G.fighters||[]){f._px=f.x;f._py=f.y}for(const p of G.proj||[]){p._px=p.x;p._py=p.y}if(G.cam)G.cam._pcxv=G.cam.x}
function lerpApply(a){LERP.length=0;if(G.paused||G.hitstop>0||G.freeze>0)return;
  const mix=(o,k,pk)=>{const v=o[k],p=o[pk];if(typeof p!=='number'||Math.abs(v-p)>160)return;LERP.push([o,k,v]);o[k]=p+(v-p)*a};
  for(const f of G.fighters||[]){mix(f,'x','_px');mix(f,'y','_py')}for(const p of G.proj||[]){mix(p,'x','_px');mix(p,'y','_py')}
  if(G.cam)mix(G.cam,'x','_pcxv')}
function lerpRestore(){for(let i=LERP.length-1;i>=0;i--){const[o,k,v]=LERP[i];o[k]=v}LERP.length=0}
function fixedStep(){if(G.fighters&&G.fighters.length&&(G.phase==='fight'||G.midnight))midnightCheck();
  if(netGate()){ // partita tra due telefoni: si avanza solo quando ci sono i tasti di entrambi
    const r=netAdvance();
    if(r.sampled)for(const k in TAPS)delete TAPS[k];
    if(!r.go)return;
    if(VB.on&&APP.mode==='volley')netWithRng(fixedInner);else fixedInner();netAfterFrame();return;
  }
  fixedInner();
  for(const k in TAPS)delete TAPS[k];
}
function fixedInner(){
  if(G.paused||G.phase==='menu')return;
  if(VB.on&&APP.mode==='volley'){vbStep();return}
  // effetti
  for(const s of G.sparks)s.t++;G.sparks=G.sparks.filter(s=>s.t<s.life);
  if(G.sigFx){for(const s of G.sigFx)s.t++;G.sigFx=G.sigFx.filter(s=>s.t<s.life)}
  for(const t of G.texts)t.t++;G.texts=G.texts.filter(t=>t.t<t.life);
  if(G.shake>0)G.shake=Math.max(0,G.shake-.8);if(G.flash>0)G.flash--;
  if(G.bannerT>0){G.bannerT--;G.bannerAge++}
  if(G.replay){replayStep();return}
  // rallentatore dopo il K.O.
  if(G.slowmo>0){G.slowmo--;if(G.slowmo%3!==0){phaseStep();return}}
  const live=G.phase==='fight';
  if(!G.rumble&&G.fighters.length===2){const [a,b]=G.fighters;a.target=b;b.target=a}
  for(const f of G.fighters){
    if(!live||f.out||f.tagDead){f.cmd.dir=5;f.cmd.press={};f.cmd.action=null;continue}
    if(f.control==='human')pollInput(f);
    else if(!f.target){f.cmd.dir=5;f.cmd.action=null}
    else if(f.control==='cpu'&&G.hitstop===0&&G.freeze===0){aiThink(f,f.target);
      if(G.ring){// la CPU si allinea in profondità prima di attaccare
        const dz=(f.target.z||0)-(f.z||0);f.cmd.zdir=Math.abs(dz)>14?Math.sign(dz):0;
        if(Math.abs(dz)>40&&f.cmd.action&&!/jump|dash/i.test(String(f.cmd.action)))f.cmd.action=null;
        if(Math.abs(dz)>40)f.cmd.press={};
      }}
    else if(f.control==='dummy')dummyThink(f,f.target);
  }
  simStep();
  if(typeof assistStep==='function'){assistStep();liveStep()}if(typeof hyperStep==='function')hyperStep();
  if(G.tag)tagStep();
  if(G.phase==='fight'||G.phase==='ko')recFrame();
  if(G.rumble)rumbleStep();
  ambientStep();weatherStep();vfxStep();crowdStep();afxStep();bloodStep();
  adrenalineStep();
  if(G.training){trainingTrack();trainingStep(G.fighters[0],G.fighters[1]);trialsTick()}
  handleEvents();
  phaseStep();
}
// Allenamento: registra quello che fai tu (max 10 s) e il manichino lo ripete
function trainRecToggle(){G.trec=G.trec||{seq:[]};if(G.trec.on)trainRecStop();else{G.trec={on:true,seq:[]};setBanner('REGISTRAZIONE','fai la sequenza: il manichino la ripeterà · premi di nuovo REC per fermare',90,'#ff4d6d')}}
function trainRecStop(){if(!G.trec)return;G.trec.on=false;if(G.trec.seq.length>10){G.dummyMode='replay';G.trec.i=0;setBanner('RIPRODUZIONE','il manichino ripete la tua sequenza a ciclo',80,'#7dff9b')}}
// Allenamento: cronologia comandi, danni combo, vantaggio in frame
function trainingTrack(){
  const T=G.trainInfo||(G.trainInfo={inputs:[]}),[a,d]=G.fighters;
  const btn=['LP','HP','LK','HK','SP','SU'].filter(b=>a.cmd.held[b]&&!T.prevHeld?.[b]).map(b=>({LP:'PL',HP:'PF',LK:'CL',HK:'CF',SP:'SP',SU:'SU'})[b]).join('+');
  T.prevHeld={...a.cmd.held};
  if(G.trec&&G.trec.on){const pr=['LP','HP','LK','HK','SP','SU'].filter(b=>a.cmd.press[b]>=5);G.trec.seq.push({dir:a.cmd.dir,pr});if(G.trec.seq.length>=600)trainRecStop()}
  const last=T.inputs[T.inputs.length-1];
  if(!last||last.dir!==a.cmd.dir||btn){T.inputs.push({dir:a.cmd.dir,btn,n:1});if(T.inputs.length>40)T.inputs.shift()}else last.n++;
  if(d.combo>0)T.combo={n:d.combo,dmg:d.comboDmg};
  // vantaggio: chi torna libero prima
  const aBusy=['attack','throwing','superRush','land'].includes(a.state), dBusy=['hitstun','blockstun','launched','knockdown','wakeup'].includes(d.state);
  if(aBusy&&dBusy&&!T.tracking){T.tracking=true;T.aFree=null;T.dFree=null;T.advBlock=d.state==='blockstun'}
  if(T.tracking){
    if(!aBusy&&T.aFree===null)T.aFree=G.frame;
    if(!dBusy&&T.dFree===null)T.dFree=G.frame;
    if(T.aFree!==null&&T.dFree!==null){T.adv=T.dFree-T.aFree;T.tracking=false}
    if(d.state==='knockdown'||d.state==='launched'){T.tracking=false}
  }
}

// ------------------------------------------------------------
//  Avvio
// ------------------------------------------------------------
// schermata iniziale: copertina animata, scintille, "PREMI START"
function splashSparks(){
  const cv=$('#ld-sparks'),x=cv.getContext('2d'),P=[];
  const loop=()=>{if(!$('#loading').classList.contains('active'))return;
    const w=cv.clientWidth,h=cv.clientHeight;if(cv.width!==w){cv.width=w;cv.height=h}
    x.clearRect(0,0,w,h);if(P.length<90)P.push({x:Math.random()*w,y:h+10,vx:(Math.random()-.5)*.8,vy:-(1+Math.random()*2.6),r:1+Math.random()*3,l:0,L:90+Math.random()*120,c:Math.random()<.7?'255,170,60':'120,190,255'});
    for(let i=P.length-1;i>=0;i--){const p=P[i];p.x+=p.vx+Math.sin(p.l/14)*.4;p.y+=p.vy;p.l++;const a=Math.sin(Math.PI*p.l/p.L);
      x.fillStyle=`rgba(${p.c},${a*.9})`;x.beginPath();x.arc(p.x,p.y,p.r,0,7);x.fill();if(p.l>=p.L)P.splice(i,1)}
    requestAnimationFrame(loop)};
  loop();
}
function splashWait(){
  return new Promise(res=>{
    const ld=$('#loading');ld.classList.add('ready');
    $('#press-start').textContent=matchMedia('(pointer:coarse)').matches?'TOCCA PER INIZIARE':'PREMI START';
    APP.screen='loading';let gone=false;
    const go=()=>{if(gone)return;gone=true;window.splashGo=null;initAudio();autoFullscreen();APP.started=true;G.phase='menu';menuMusic();sfx('super',1.2,.8);sfx('crowd',1,.4);
      ld.classList.add('go');removeEventListener('keydown',go);ld.removeEventListener('pointerdown',go);setTimeout(res,520);setTimeout(firstTimeTip,1400)};
    window.splashGo=go;addEventListener('keydown',go);ld.addEventListener('pointerdown',go);
    const pp=()=>{if(gone)return;if(padList().some(p=>p.buttons[0]?.pressed||p.buttons[9]?.pressed))go();else requestAnimationFrame(pp)};pp();
  });
}
// schermo intero e installazione come app
function fullscreenToggle(){
  const d=document,el=d.documentElement;
  const on=d.fullscreenElement||d.webkitFullscreenElement;
  try{if(on)(d.exitFullscreen||d.webkitExitFullscreen).call(d);
    else{const p=(el.requestFullscreen||el.webkitRequestFullscreen).call(el);
      if(p&&p.then)p.then(()=>{try{screen.orientation.lock('landscape').catch(()=>{})}catch(e){}}).catch(()=>toast('Schermo intero non disponibile qui'))}}
  catch(e){toast('Schermo intero non disponibile qui')}
}
const IS_IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const IS_STANDALONE=matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||navigator.standalone;
// sui telefoni Android il primo tocco mette a schermo intero e blocca in orizzontale
function autoFullscreen(){
  if(!matchMedia('(pointer:coarse)').matches||IS_STANDALONE)return;
  const el=document.documentElement,f=el.requestFullscreen||el.webkitRequestFullscreen;
  if(f&&!document.fullscreenElement){try{const p=f.call(el);p&&p.then&&p.then(()=>{try{screen.orientation.lock('landscape').catch(()=>{})}catch(e){}}).catch(()=>{})}catch(e){}}
}
function iosHint(){
  if(!IS_IOS||IS_STANDALONE)return;try{if(localStorage.getItem('kotc-ioshint'))return}catch(e){}
  const d=document.createElement('div');d.id='ios-hint';
  d.innerHTML='<b>📲 SCHERMO INTERO SU IPHONE</b>Tocca <span class="ios-share">⬆︎</span> <b>Condividi</b> in basso, poi <b>"Aggiungi alla schermata Home"</b>. Il gioco si aprirà come un\'app, a tutto schermo.<button>OK, HO CAPITO</button>';
  document.body.appendChild(d);d.querySelector('button').onclick=()=>{d.remove();try{localStorage.setItem('kotc-ioshint','1')}catch(e){}};
}
function pwaSetup(){
  const can=document.fullscreenEnabled||document.webkitFullscreenEnabled;
  const b=$('#b-full');if(b){if(IS_STANDALONE)b.style.display='none';else b.onclick=()=>{initAudio();if(can)fullscreenToggle();else{try{localStorage.removeItem('kotc-ioshint')}catch(e){}iosHint()}}}
  setTimeout(iosHint,1500);
  addEventListener('fullscreenchange',()=>{if(b)b.textContent=document.fullscreenElement?'⛶ ESCI':'⛶ SCHERMO INTERO'});
  // il service worker serve solo quando il gioco è aperto dal suo sito (non dentro un'altra pagina)
  let top=true;try{top=window.top===window}catch(e){top=false}
  if('serviceWorker' in navigator&&top&&(location.protocol==='https:'||location.hostname==='localhost')){const had=!!navigator.serviceWorker.controller;let rl=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!rl&&APP.screen!=='fight'&&G.phase!=='fight'){rl=true;location.reload()}});navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>r.update()).catch(()=>{})}
}
// premio delle medaglie: il palazzetto del Rumble diventa un'arena normale
function arenaUnlockSync(){if(SAVE.arenaRing&&!ARENAS.includes('palazzetto')){ARENAS.push('palazzetto');ARENA_NAMES.palazzetto='PALAZZETTO'}}
async function boot(){
  const cv=$('#game');ctx=cv.getContext('2d');
  // disegna alla risoluzione reale dello schermo (più nitido su schermi grandi e retina)
  const fit=()=>{const r=cv.getBoundingClientRect(),dpr=devicePixelRatio||1;
    // schermo intero: la scena si allarga fino ai bordi (max 25% in più); il beach volley resta 16:9
    const asp=r.height>0?r.width/r.height:W/H,wide=!(typeof VB!=='undefined'&&VB.on)&&asp>W/H+.02;
    const LW=wide?Math.min(W*1.25,Math.round(H*asp)):W;OX=(LW-W)/2;
    const shown=Math.min(r.width,r.height*LW/H)*dpr;RS=Math.max(1,Math.min(fxLite()?1.5:2.25,Math.round(shown/LW*4)/4));
    const cw=Math.round(LW*RS),ch=Math.round(H*RS);if(cv.width!==cw||cv.height!==ch){cv.width=cw;cv.height=ch}};
  fit();addEventListener('resize',fit);setInterval(fit,1000);window.fitGame=fit;
  // i riquadri a tutto schermo (sfondi, lampi, oscuramenti) coprono anche i lati extra
  for(const fn of ['fillRect','clearRect']){const o=ctx[fn].bind(ctx);ctx[fn]=function(x,y,w,h){if(OX>0&&x<=0&&x+w>=W){w+=x+OX*2-x;x=-OX;w=Math.max(w,W+OX*2)}return o(x,y,w,h)}}
  APP.diff='normal';APP.voice=true;
  splashSparks();pwaSetup();arenaUnlockSync();onlineInit();if(typeof netCheckLink==='function')netCheckLink();
  $('#b-account').onclick=()=>{initAudio();accountOpen()};$('#to-acc').onclick=()=>{initAudio();accountOpen()};$('#to-admin').onclick=()=>{initAudio();accountOpen();setTimeout(()=>{if(typeof adminOpen==='function')adminOpen()},60)};
  // telefono in verticale: scegliendo una modalità prova a girare lo schermo da solo (Android), altrimenti compare GIRA IL TELEFONO
  document.querySelectorAll('#title .tmenu button').forEach(b=>b.addEventListener('click',()=>{try{if(matchMedia('(orientation:portrait) and (pointer:coarse)').matches){const d=document.documentElement,lk=()=>screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{});if(!document.fullscreenElement&&d.requestFullscreen)d.requestFullscreen().then(lk).catch(()=>{});else lk()}}catch(e){}},true));$('#b-leader').onclick=()=>{initAudio();leaderOpen()};
  $('#b-medals').onclick=()=>{initAudio();showMedals()};medalTitle();
  document.querySelectorAll('[data-tsize]').forEach(b=>b.onclick=()=>{TM.size=+b.dataset.tsize;tmDefaultSlots(TM.size);tmRenderSetup();sfx('menu_move',1,.5)});
  $('#tm-go').onclick=()=>tourneyStart();$('#tm-back').onclick=()=>{show('vs-menu');updatePadInfo()};
  $('#tb-quit').onclick=()=>{G.phase='menu';show('title')};
  addEventListener('keydown',()=>{if(G.replay&&!APP.screen)replaySkip()});
  $('#game').addEventListener('pointerdown',()=>{if(G.replay)replaySkip()});
  await loadAll();spiritLoad();loadAnimBg();
  await splashWait();
  $('#loading').classList.remove('active');show('title');
  try{APP.speed=+localStorage.getItem('kotc-speed4')||1}catch(e){APP.speed=1}
  document.querySelectorAll('[data-speed]').forEach(b=>{b.classList.toggle('sel',+b.dataset.speed===APP.speed);b.onclick=()=>{APP.speed=+b.dataset.speed;
    try{localStorage.setItem('kotc-speed4',APP.speed)}catch(e){}document.querySelectorAll('[data-speed]').forEach(x=>x.classList.toggle('sel',x===b))}});
  document.querySelectorAll('[data-diff]').forEach(b=>{b.classList.toggle('sel',b.dataset.diff===APP.diff);b.onclick=()=>{APP.diff=b.dataset.diff;document.querySelectorAll('[data-diff]').forEach(x=>x.classList.toggle('sel',x===b))}});
  $('#b-arcade').onclick=()=>{initAudio();openSelect('arcade')};
  $('#b-versus').onclick=()=>{initAudio();show('vs-menu');updatePadInfo()};
  document.querySelectorAll('[data-vs]').forEach(b=>b.onclick=()=>{if(b.dataset.vs==='net')return netOpen();if(b.dataset.vs==='tourney')return tourneyOpen();APP.vsKind=b.dataset.vs;openSelect('versus')});
  $('#b-training').onclick=()=>{initAudio();show('train-menu')};
  $('#b-volley').onclick=()=>{initAudio();vbMenuDiff();vbMenuProg();show('vb-menu')};
  $('#vb-skin').onclick=()=>{vbNextSkin();sfx('menu_move',1.2,.5)};
  $('#vb-online').onclick=()=>{initAudio();netOpen('volley')};
  $('#vb-cost').onclick=()=>{vbNextCost();sfx('menu_move',1.2,.5)};
  $('#vb-rank').onclick=()=>{initAudio();typeof leaderOpen==='function'?leaderOpen('volley'):toast('Classifica non disponibile')};
  $('#vb-pl').onclick=()=>{APP.vbPlayers={'1':'coop',coop:'vs',vs:'1'}[APP.vbPlayers||'1'];vbMenuPl();sfx('menu_move',1.2,.5)};
  document.querySelectorAll('[data-vb]').forEach(b=>b.onclick=()=>{const k=b.dataset.vb;APP.vbMode={size:k.endsWith('1')?1:2,tour:k[0]==='t',kotc:k[0]==='k',car:k[0]==='c'};APP.vbTour=null;APP.vbK=null;APP.vbCar=null;APP.arena='beach';APP.vbPicks=[];openSelect('volley')});
  $('#vb-diff').onclick=()=>{APP.diff={easy:'normal',normal:'hard',hard:'expert',expert:'master',master:'easy'}[APP.diff]||'normal';vbMenuDiff()};
  document.querySelectorAll('[data-train]').forEach(b=>b.onclick=()=>{APP.trainKind=b.dataset.train;openSelect('training')});
  $('#b-tag').onclick=()=>{initAudio();APP.vsKind='tagcpu';openSelect('versus')};
  $('#b-rumble').onclick=()=>{initAudio();show('rumble-menu');$('#rp-info').textContent=rumbleControlsText(1)};
  document.querySelectorAll('[data-rp]').forEach(b=>{b.onmouseenter=b.onfocus=()=>{$('#rp-info').textContent=rumbleControlsText(+b.dataset.rp)};b.onclick=()=>{APP.rumbleN=+b.dataset.rp;openSelect('rumble')}});
  $('#b-records').onclick=()=>{initAudio();showRecords()};
  $('#story').addEventListener('click',()=>storyNext());$('#st-skip').addEventListener('click',e=>{e.stopPropagation();storyEnd()});
  $('#b-help').onclick=()=>{initAudio();show('help')};
  document.querySelectorAll('.back').forEach(b=>b.onclick=()=>show('title'));
  document.querySelectorAll('.music-toggle').forEach(b=>b.onclick=toggleMusic);
  document.querySelectorAll('.fx-toggle').forEach(b=>b.onclick=toggleFx);fxUi();
  document.querySelectorAll('.voice-toggle').forEach(b=>b.onclick=toggleVoice);
  const setTouch=(on,save)=>{document.body.classList.toggle('touch',on);if(save)try{localStorage.setItem('kotc-touch',on?'1':'0')}catch(e){}
    document.querySelectorAll('.touch-toggle').forEach(b=>b.textContent=on?'TASTI A SCHERMO: ON':'TASTI A SCHERMO: OFF')};
  let saved=null;try{saved=localStorage.getItem('kotc-touch')}catch(e){}
  setTouch(saved===null?document.body.classList.contains('touch'):saved==='1',false);
  document.querySelectorAll('.touch-toggle').forEach(b=>b.onclick=()=>setTouch(!document.body.classList.contains('touch'),true));
  $('#p-resume').onclick=()=>pause(false);
  $('#p-moves').onclick=()=>{$('#movelist').innerHTML=moveListHTML(APP.p1);show('moves')};
  $('#m-back').onclick=()=>show('pause');
  $('#p-replay').onclick=()=>{if(VB.net){toast('Online non si può rivedere l’azione');return}if(!VB.on||!VB.lastRec){toast('Nessuna azione da rivedere: gioca prima un punto');return}G.paused=false;show(null);playMusic(fightTrack());vbStartReplay(VB.lastRec)};
  $('#p-save').onclick=()=>{if(!VB.on||!VB.lastRec){toast('Nessuna azione da salvare: gioca prima un punto');return}G.paused=false;show(null);if(vbStartReplay(VB.lastRec)){vbRecordStart();toast('Registrazione in corso…',2500)}};
  $('#p-restart').onclick=()=>{G.paused=false;if(APP.mode==='volley'&&APP.vbLast)startVolley(...APP.vbLast);else if(G.rumble)startRumble(APP.p1);else startMatch(APP.p1,APP.p2)};
  $('#p-menu').onclick=()=>{if(typeof vbStop==='function')vbStop();if(NET.on){netSend({t:'bye'});netClose(true)}G.paused=false;G.phase='menu';stopMusic();show('title')};
  $('#t-pause').addEventListener('click',()=>{if(['fight','intro'].includes(G.phase))pause(true)});
  const gp=()=>{const r=$('#game').getBoundingClientRect(),b=$('#g-pause'),k=Math.min(r.width/W,r.height/H),oy=r.top+(r.height-H*k)/2;b.style.top=(oy+100*k)+'px';b.style.left=(r.left+r.width/2)+'px'};gp();addEventListener('resize',gp);setInterval(gp,1000);
  $('#g-pause').addEventListener('click',e=>{e.stopPropagation();initAudio();if(['fight','intro'].includes(G.phase)&&!G.replay)pause(true);else if(G.phase==='ko'||G.replay){replaySkip()}});
  $('#t-dummy').addEventListener('click',()=>{if(G.trial){G.trial.i=(G.trial.i+1)%TRIALS.length;G.trial.hits=[];G.trial.prog=0;return}
    if(G.tut)return;G.dummyMode=DUMMY_NEXT[G.dummyMode]||'stand'});
  $('#t-rec').addEventListener('click',()=>{if(G.training&&!G.tut&&!G.trial)trainRecToggle()});
  $('#t-box').addEventListener('click',()=>{if(G.training)G.showBoxes=!G.showBoxes});
  $('#help-moves').innerHTML=CHARS.map((c,i)=>moveListHTML(i)).join('');
  setupTouch();setupSelectPhone();
  menuFxStart();
  requestAnimationFrame(tick);
}
boot();

// ------------------------------------------------------------
//  Sopravvivenza: una sola barra di vita, quanti ne batti?
// ------------------------------------------------------------
function survivalOn(){return APP.mode==='versus'&&APP.vsKind==='survival'}
function startSurvival(){APP.surv=0;APP.survHP=null;APP.survMeter=0;APP.survOrder=CHARS.map((c,i)=>i).filter(i=>i!==APP.p1).sort(()=>Math.random()-.5);survivalNext()}
function survivalNext(){const o=APP.survOrder;APP.p2=o[APP.surv%o.length];APP.arena=ARENAS[Math.floor(Math.random()*ARENAS.length)];startMatch(APP.p1,APP.p2)}
function survivalSetup(){
  const n=APP.surv;G.difficulty=n<3?'easy':n<7?'normal':'hard';G.bossLevel=n>=10?1:0;
}
function survivalResult(w){
  const cid=CHARS[APP.p1].id;SAVE.surv=SAVE.surv||{};
  if(w.side===0){
    APP.surv++;APP.survHP=Math.min(w.c.hp,w.hp+w.c.hp*.3);APP.survMeter=w.meter;
    const o=APP.survOrder;APP.p2=o[APP.surv%o.length];APP.arena=ARENAS[Math.floor(Math.random()*ARENAS.length)];
    $('#res-tally').innerHTML=`<div class="tl on tot"><span>SCONFITTI</span><b>${APP.surv}</b></div><div class="tl on"><span>VITA RECUPERATA</span><b>+30%</b></div>`;
    return {sub:`Prossimo: ${CHARS[APP.p2].name}`,btns:'<button data-act="surv-next" class="primary">AVANTI</button><button data-act="menu">MI FERMO QUI</button>'};
  }
  const rec=APP.surv>(SAVE.surv[cid]||0);if(rec)SAVE.surv[cid]=APP.surv;saveGame();
  $('#res-tally').innerHTML=`<div class="tl on tot"><span>AVVERSARI SCONFITTI</span><b>${APP.surv}</b></div>`+(rec?'<div class="tl on rec"><span>NUOVO RECORD!</span><b>★</b></div>':`<div class="tl on"><span>RECORD</span><b>${SAVE.surv[cid]||0}</b></div>`);
  return {sub:'',btns:'<button data-act="surv-retry" class="primary">RIPROVA</button><button data-act="menu">MENU</button>'};
}
// ------------------------------------------------------------
//  Annunci delle combo e vibrazione
// ------------------------------------------------------------
const CALLOUTS={4:'GOOD!',6:'GREAT!',9:'FANTASTIC!',13:'INCREDIBLE!'};
function comboCallout(e){const t=CALLOUTS[e.n];if(!t)return;G.callout={txt:t,side:e.who,t:G.frame};say(t.replace('!',''));sfx('crowd',1.2,.3)}
function buzz(side,ms,strong=.6){
  if(APP.demo)return;
  const f=G.fighters.find(g=>g.side===side);if(!f||f.control!=='human')return;
  if(NET.on&&side!==NET.side)return;
  if(side===(NET.on?NET.side:0)&&navigator.vibrate&&document.body.classList.contains('touch'))try{navigator.vibrate(ms)}catch(e){}
  const P=inputPlan(),pi=NET.on?0:side===0?P.p0:P.p1,pad=pi>=0?padList()[pi]:null;
  if(pad&&pad.vibrationActuator)try{pad.vibrationActuator.playEffect('dual-rumble',{duration:ms,strongMagnitude:strong,weakMagnitude:strong*.6})}catch(e){}
}
function hitBuzz(e){const v=1-e.who;buzz(v,e.super?120:45,e.super?.9:.5);buzz(e.who,14,.2)}

// ---- manutenzione: interruttore remoto (config/manutenzione = true) ----
(function(){
  const URL0='https://king-of-the-court-d79a7-default-rtdb.europe-west1.firebasedatabase.app/config/manutenzione_mz.json';
  function show(on,msg){let d=document.getElementById('maint');
    if(!on){if(d)d.remove();return}
    if(!d){d=document.createElement('div');d.id='maint';d.style.cssText='position:fixed;inset:0;z-index:99999;background:radial-gradient(circle at 50% 40%,#1b2340,#05070d);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#fff;font-family:system-ui;padding:24px';
      d.innerHTML='<div style="font-size:64px">🛠️</div><div style="font:900 clamp(28px,6vw,56px)/1.1 system-ui;color:#ffcf2e;letter-spacing:.04em;margin:12px 0">IN MANUTENZIONE</div><div id="maint-msg" style="font-size:clamp(15px,2.6vw,22px);opacity:.85;max-width:620px">Stiamo migliorando il gioco. Torna tra pochi minuti!</div>';document.body.appendChild(d)}
    if(msg)document.getElementById('maint-msg').textContent=msg}
  function check(){if(typeof G!=='undefined'&&G.phase==='fight'&&document.getElementById('maint')==null&&window.__maintSeen)return;
    fetch(URL0+'?t='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.json():null).then(v=>{
      const on=v===true||(v&&v.on===true);const was=!!document.getElementById('maint');
      show(on,v&&v.msg);if(was&&!on)location.reload()}).catch(()=>{})}
  check();setInterval(check,45000);
})();

// ---- menu principale: barra opzioni compatta e pannello impostazioni ----
(function(){
  const q=s=>document.querySelector(s);if(!q('#t-opts'))return;
  const sync=()=>{const d=q('#t-settings .diff:not(.speed) button.sel'),v=q('#t-settings .diff.speed button.sel');
    if(d)q('#to-diff b').textContent=d.textContent;if(v)q('#to-speed b').textContent=v.textContent;
    q('#to-music').textContent=typeof APP!=='undefined'&&APP.music===false?'🔇':'🔊';
    q('#to-full').style.display=q('#b-full')&&q('#b-full').style.display==='none'?'none':''};
  const cyc=sel=>{const B=[...document.querySelectorAll(sel)],i=B.findIndex(b=>b.classList.contains('sel'));(B[(i+1)%B.length]||B[0]).click();setTimeout(sync,30)};
  q('#to-diff').onclick=()=>cyc('#t-settings .diff:not(.speed) button');
  q('#to-speed').onclick=()=>cyc('#t-settings .diff.speed button');
  q('#to-music').onclick=()=>{q('.music-toggle').click();setTimeout(sync,30)};
  q('#to-full').onclick=()=>q('#b-full').click();
  q('#to-trophy').onclick=()=>{const l=q('#b-leader');(l&&l.style.display!=='none'?l:q('#b-medals')).click()};
  q('#to-set').onclick=()=>{q('#t-settings').classList.add('on');setTimeout(()=>q('#t-settings button')?.focus(),30)};
  q('#ts-close').onclick=()=>{q('#t-settings').classList.remove('on');sync();q('#to-set').focus()};
  q('#t-settings').addEventListener('click',e=>{if(e.target.id==='t-settings')q('#ts-close').click()});
  setTimeout(sync,300);setInterval(()=>{if(APP.screen==='title')sync()},1500);
})();

// Primo avvio: proposta del tutorial (una volta sola)
function firstTimeTip(){
  let asked=null;try{asked=localStorage.getItem('kotc-tutask')}catch(e){}
  if(asked||(typeof SAVE!=='undefined'&&SAVE.tut)||APP.screen!=='title')return;
  try{localStorage.setItem('kotc-tutask','1')}catch(e){}
  const o=document.createElement('div');o.id='tut-ask';
  o.style.cssText='position:fixed;inset:0;z-index:9998;display:flex;align-items:center;justify-content:center;background:rgba(5,5,12,.78)';
  o.innerHTML='<div style="max-width:min(520px,90vw);background:#0c1120;border:3px solid #ffcf2e;padding:22px 24px;text-align:center;color:#fff;font:16px system-ui,sans-serif">'+
    '<div style="font:30px KOTC,Impact,sans-serif;color:#ffcf2e;letter-spacing:1px;margin-bottom:8px">PRIMA VOLTA SUL COURT?</div>'+
    '<p style="margin:0 0 16px;line-height:1.4">In 2 minuti impari a muoverti, parare (anche in aria), fare combo, mosse speciali, tecniche e super.</p>'+
    '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><button id="tut-yes" class="primary" style="min-width:200px;font-size:20px;padding:12px 18px">SÌ, TUTORIAL</button><button id="tut-no" style="min-width:160px;font-size:18px;padding:12px 18px">GIOCO SUBITO</button></div></div>';
  document.body.appendChild(o);
  o.querySelector('#tut-yes').onclick=()=>{o.remove();APP.trainKind='tutorial';openSelect('training')};
  o.querySelector('#tut-no').onclick=()=>o.remove();
}
// sottomenu: titolo e info a sinistra, pulsanti in colonna a destra (come il menu principale)
;['vb-menu','train-menu','rumble-menu'].forEach(id=>{const sec=document.getElementById(id);if(!sec)return;const p=sec.querySelector('.panel');if(!p||p.querySelector('.sm-list'))return;sec.classList.add('sm');
  const side=document.createElement('div'),list=document.createElement('div');side.className='sm-side';list.className='sm-list';
  [...p.children].forEach(el=>{if(el.tagName==='BUTTON'&&!el.classList.contains('back'))list.appendChild(el);else side.appendChild(el)});
  const back=side.querySelector('.back');if(back)side.appendChild(back);p.appendChild(side);p.appendChild(list)});
// GIRA IL TELEFONO: se hai sbagliato pulsante torni indietro senza girare il telefono
{const rb=document.getElementById('rot-back');if(rb)rb.onclick=()=>{try{initAudio()}catch(e){}
  if(!APP.screen&&G.phase!=='menu'){pause(true);return}   // in partita: si apre la pausa (lì c'è MENU)
  try{if(typeof stopDemo==='function')stopDemo()}catch(e){}APP.selecting=0;if(APP.screen!=='pause')show('title')}}
// tasti semplici (6) o completi (tutti); di base semplici
{const setT=s=>{document.body.classList.toggle('tsimple',s);try{localStorage.setItem('kotc-tasti',s?'s':'f')}catch(e){}document.querySelectorAll('.tasti-toggle').forEach(b=>b.textContent=s?'TASTI: SEMPLICI':'TASTI: COMPLETI')};
 let s=true;try{s=localStorage.getItem('kotc-tasti')!=='f'}catch(e){}setT(s);document.querySelectorAll('.tasti-toggle').forEach(b=>b.onclick=()=>setT(!document.body.classList.contains('tsimple')))}

// ---- menu "da copertina": scena 1672×941 che si adatta allo schermo ----
{const fit=()=>{
   // misura lo schermo dal contenitore vero della scena (su iPhone, dopo aver girato il telefono, visualViewport/innerWidth
   // restavano a volte con le misure vecchie e la scena finiva spostata a sinistra)
   const vv=window.visualViewport,scr=document.querySelector('.stg-scr.active')||document.querySelector('.stg-scr'),rc=scr&&scr.getBoundingClientRect();
   let w=rc&&rc.width>50?rc.width:Math.max(innerWidth,document.documentElement.clientWidth,vv?vv.width:0),h=rc&&rc.height>50?rc.height:Math.max(innerHeight,document.documentElement.clientHeight,vv?vv.height:0);
   document.documentElement.style.setProperty('--k',Math.min(w/1672,h/941).toFixed(4));
   document.body.classList.add('stg-on');document.body.classList.toggle('tport',matchMedia('(orientation:portrait) and (max-width:820px)').matches)};
 fit();addEventListener('resize',fit);window.visualViewport&&(visualViewport.addEventListener('resize',fit),visualViewport.addEventListener('scroll',fit));setTimeout(fit,600);document.querySelectorAll('.stg-scr').forEach(e=>e.addEventListener('scroll',()=>{if(e.scrollLeft||e.scrollTop){e.scrollLeft=0;e.scrollTop=0}},{passive:true}));{let last='';setInterval(()=>{const sc=document.querySelector('.stg-scr.active'),r=sc&&sc.getBoundingClientRect(),k=r?r.width+'x'+r.height:'';if(k!==last){last=k;fit()}},400)}
 addEventListener('orientationchange',()=>{let n=0;const f=()=>{fit();if(++n<40)requestAnimationFrame(f)};f()});addEventListener('orientationchange',()=>setTimeout(fit,200));
 const act=(sel,def)=>{const a=document.activeElement;const bs=[...document.querySelectorAll(sel)];(bs.includes(a)?a:(bs.find(b=>b.matches(':hover'))||document.querySelector(def)))?.click()};
 const tc=document.getElementById('t-confirm');if(tc)tc.addEventListener('click',()=>{try{initAudio()}catch(e){}act('#title .tmenu button','#title .tmenu button.primary')});
 const vo=document.querySelector('#vs-menu .stg-ok');if(vo){let last=null;document.querySelectorAll('#vs-menu .vs-cards button').forEach(b=>b.addEventListener('focus',()=>last=b));
   vo.addEventListener('click',()=>{try{initAudio()}catch(e){}(last||document.querySelector('#vs-menu .vs-cards button.primary')).click()})}
 const sb=document.getElementById('sel-back');if(sb)sb.onclick=()=>{try{initAudio()}catch(e){}if(typeof NET!=='undefined'&&NET.on)return;if(APP.dual)APP.dual=null;APP.selecting=0;show('title')};
}
