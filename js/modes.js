// ============================================================
//  KING OF THE COURT — Storia, punteggio, record, sbloccabili,
//  tutorial e prove combo
// ============================================================
const cidx=id=>CHARS.findIndex(c=>c.id===id);

// ------------------------------------------------------------
//  Salvataggio sul dispositivo
// ------------------------------------------------------------
const SAVE=(()=>{let s=null;try{s=JSON.parse(localStorage.getItem('kotc-save')||'null')}catch(e){}
  return Object.assign({best:{},story:{},alt:{},secret:false,trials:{},tut:false,top:[]},s||{})})();
function saveGame(){try{localStorage.setItem('kotc-save',JSON.stringify(SAVE))}catch(e){}if(typeof onlinePush==='function')onlinePush()}

// ------------------------------------------------------------
//  Dialoghi della Storia
// ------------------------------------------------------------
const STORYUI={lines:[],i:0,typed:0,timer:null,done:null,pL:null,pR:null};
function storyPlay(lines,pL,pR,done,bg){
  STORYUI.lines=lines;STORYUI.i=0;STORYUI.done=done;STORYUI.pL=pL;STORYUI.pR=pR;
  const L=$('#st-l'),R=$('#st-r');
  L.style.display=pL?'':'none';R.style.display=pR?'':'none';
  if(pL){L.src=pL.src;L.style.setProperty('--pf',pL.filter||'brightness(1)')}if(pR){R.src=pR.src;R.style.setProperty('--pf',pR.filter||'brightness(1)')}
  $('#story').style.backgroundImage=`linear-gradient(rgba(5,7,12,.55),rgba(5,7,12,.9)),url(assets/arenas/${bg||'moon'}.webp)`;
  show('story');storyShowLine();
}
function storyShowLine(){
  const ln=STORYUI.lines[STORYUI.i];if(!ln)return storyEnd();
  const who=ln.who,name=who==='p'?STORYUI.pL?.name:who==='o'?STORYUI.pR?.name:'';
  $('#st-name').textContent=name||'';$('#st-name').style.display=name?'':'none';
  $('#st-name').style.background=who==='p'?STORYUI.pL?.color:who==='o'?STORYUI.pR?.color:'';
  $('#st-l').classList.toggle('dim',who!=='p');$('#st-r').classList.toggle('dim',who!=='o');
  $('#st-box').classList.toggle('narr',who==='n');
  const el=$('#st-text');el.textContent='';STORYUI.typed=0;clearInterval(STORYUI.timer);
  STORYUI.timer=setInterval(()=>{STORYUI.typed+=3;el.textContent=ln.text.slice(0,STORYUI.typed);
    if(STORYUI.typed%6===0)sfx('step',2.2,.12);if(STORYUI.typed>=ln.text.length)clearInterval(STORYUI.timer)},22);
}
function storyNext(){
  const ln=STORYUI.lines[STORYUI.i];
  if(ln&&STORYUI.typed<ln.text.length){STORYUI.typed=ln.text.length;$('#st-text').textContent=ln.text;clearInterval(STORYUI.timer);return}
  STORYUI.i++;sfx('glove',1.6,.25);storyShowLine();
}
function storyEnd(){clearInterval(STORYUI.timer);const d=STORYUI.done;STORYUI.done=null;d&&d()}
const who=(ci,pal)=>({name:ci===null?'':(pal==='shadow'?'OMBRA DEL COURT':CHARS[ci].name),color:pal==='shadow'?'#6b2bd6':CHARS[ci].color,
  src:`assets/chars/${CHARS[ci].id}/portrait.webp`,filter:pal==='shadow'?'brightness(.45) saturate(2.4) hue-rotate(230deg) contrast(1.3)':pal==='alt'?'hue-rotate(150deg)':''});

// ------------------------------------------------------------
//  Arcade / Storia: scaletta degli incontri
// ------------------------------------------------------------
function startArcade(p1){
  const st=STORY[CHARS[p1].id],boss=cidx(st.boss||'presidente'),rival=cidx(st.rival);
  const pool=CHARS.map((c,i)=>i).filter(i=>i!==p1&&i!==boss&&i!==rival).sort(()=>Math.random()-.5);
  APP.ladder=[pool[0],pool[1],pool[2],rival,pool[3],boss];
  APP.kinds=['','','','rival','','boss'];
  APP.step=0;APP.score=0;APP.lostRound=false;APP.continued=false;APP.secretDone=false;APP.newUnlocks=[];
  const me=who(p1,APP.alt[0]===true?'alt':APP.alt[0]||null);
  const first=!SAVE.seenIntro;SAVE.seenIntro=true;saveGame();
  storyPlay([...(first?STORY_INTRO_COMMON:[]),{who:'n',text:st.intro}],me,null,()=>nextArcadeMatch(),'marconi');
}
function nextArcadeMatch(){
  const kind=APP.kinds[APP.step],opp=APP.ladder[APP.step],st=STORY[CHARS[APP.p1].id];
  const me=who(APP.p1,APP.alt[0]===true?'alt':APP.alt[0]||null);
  if(kind==='rival')return storyPlay(st.rivalLines,me,who(opp),()=>startMatch(APP.p1,opp),'cascella');
  if(kind==='boss')return storyPlay(st.bossLines,me,who(opp,opp===APP.p1?'alt':null),()=>startMatch(APP.p1,opp),'marconi');
  if(kind==='secret')return storyPlay(SECRET_LINES,me,who(opp,'shadow'),()=>startMatch(APP.p1,opp),'moon');
  startMatch(APP.p1,opp);
}
function matchSetup(p1,p2){
  // colori, boss e arena prima di creare i lottatori
  G.override={};G.bossLevel=0;
  const kind=APP.mode==='arcade'?APP.kinds[APP.step]:'';
  const pn=v=>v===true?'alt':v;
  if(APP.alt[0])G.override[0]={pal:pn(APP.alt[0])};
  if((APP.mode==='versus'||APP.mode==='tourney')&&APP.alt[1])G.override[1]={pal:pn(APP.alt[1])};
  if(p1===p2)G.override[1]={pal:(APP.alt[0]?null:'alt')};
  if(kind==='boss')G.bossLevel=1;
  if(kind==='secret'){G.bossLevel=2;G.override[1]={pal:'shadow',c:{name:'OMBRA DEL COURT',hp:1450,dmg:1.18,walkF:4.4,dash:13}}}
  if(APP.mode==='arcade')APP.arena=kind==='boss'?'marconi':kind==='secret'?'moon':kind==='rival'?'cascella':ARENAS[(APP.step*2+1)%ARENAS.length];
  G.ms={maxCombo:0,perfects:0};
  return kind;
}

// ------------------------------------------------------------
//  Punteggio a fine incontro
// ------------------------------------------------------------
function matchTally(w){
  const kind=APP.kinds[APP.step]||'';
  const lines=[['VITTORIA',5000*(APP.step+1)*(kind==='secret'?2:1)],['TEMPO',Math.max(0,Math.ceil(G.timer))*100],
    ['VITA',Math.round(Math.max(0,w.hp)/w.c.hp*5000)]];
  if(G.ms.perfects)lines.push(['PERFECT ×'+G.ms.perfects,G.ms.perfects*10000]);
  if(G.ms.maxCombo>=2)lines.push(['COMBO MAX '+G.ms.maxCombo,G.ms.maxCombo*300]);
  if(kind==='boss')lines.push(['BOSS SCONFITTO',15000]);
  return lines;
}
function showTally(lines,prev){
  const box=$('#res-tally');box.innerHTML='';
  const total=lines.reduce((s,l)=>s+l[1],0);
  lines.forEach((l,i)=>{const r=document.createElement('div');r.className='tl';r.innerHTML=`<span>${l[0]}</span><b>0</b>`;box.appendChild(r);
    setTimeout(()=>{r.classList.add('on');countUp(r.querySelector('b'),l[1]);sfx('glove',1.5+i*.1,.3)},250+i*260)});
  const t=document.createElement('div');t.className='tl tot';t.innerHTML=`<span>PUNTEGGIO</span><b>${prev.toLocaleString('it-IT')}</b>`;box.appendChild(t);
  setTimeout(()=>{t.classList.add('on');countUp(t.querySelector('b'),prev+total,prev);sfx('super',1.4,.4)},250+lines.length*260);
  return total;
}
function countUp(el,to,from=0){const t0=performance.now(),d=500;const step=n=>{const k=Math.min(1,(n-t0)/d);
  el.textContent=Math.round(from+(to-from)*k).toLocaleString('it-IT');if(k<1)requestAnimationFrame(step)};requestAnimationFrame(step)}

// Risultato dell'Arcade: punteggio, prossimo incontro, finale
function arcadeResult(w){
  let sub='',btns='';
  if(w.side===0){
    const prev=APP.score;APP.score+=showTally(matchTally(w),prev);
    APP.step++;
    if(APP.step<APP.ladder.length){
      const k=APP.kinds[APP.step];
      sub=k==='rival'?`Prossimo: il tuo rivale, ${CHARS[APP.ladder[APP.step]].name}`:k==='boss'?'Prossimo: il BOSS FINALE':`Prossimo: ${CHARS[APP.ladder[APP.step]].name}`;
      btns='<button data-act="next" class="primary">PROSSIMO INCONTRO</button><button data-act="menu">MENU</button>';
    } else if(!APP.secretDone&&!APP.lostRound&&!APP.continued&&APP.kinds[APP.step-1]==='boss'){
      APP.ladder.push(cidx('presidente'));APP.kinds.push('secret');APP.secretDone=true;
      sub='Nessun round perso... qualcosa si muove nell’ombra.';
      btns='<button data-act="next" class="primary">???</button>';
    } else {
      sub=APP.kinds[APP.step-1]==='secret'?'Hai sconfitto l’Ombra del Court!':'Hai conquistato il Court!';
      btns='<button data-act="ending" class="primary">GUARDA IL FINALE</button>';
    }
  } else {
    $('#res-tally').innerHTML=`<div class="tl on tot"><span>PUNTEGGIO</span><b>${APP.score.toLocaleString('it-IT')}</b></div>`;
    sub='Continuando, il punteggio riparte da zero e il segreto resta chiuso.';
    btns='<button data-act="retry" class="primary">CONTINUA</button><button data-act="menu">MENU</button>';
  }
  return {sub,btns};
}
function playEnding(){
  const cid=CHARS[APP.p1].id,st=STORY[cid];
  const beatSecret=APP.kinds[APP.kinds.length-1]==='secret';
  const lines=st.ending.map(t=>({who:'n',text:t}));
  if(beatSecret)SECRET_ENDING.forEach(t=>lines.push({who:'n',text:t}));
  // record e sbloccabili
  const un=[];
  if(!SAVE.story[cid]){SAVE.story[cid]=true;un.push('Finale di '+CHARS[APP.p1].name)}
  if(!SAVE.alt[cid]){SAVE.alt[cid]=true;un.push('COLORE 2 per '+CHARS[APP.p1].name)}
  if(beatSecret&&!SAVE.secret){SAVE.secret=true;un.push('L’Ombra del Court è stata sconfitta')}
  const rec=APP.score>(SAVE.best[cid]||0);if(rec)SAVE.best[cid]=APP.score;
  SAVE.top.push({cid,score:APP.score,d:new Date().toISOString().slice(0,10),c:APP.continued});SAVE.top.sort((a,b)=>b.score-a.score);SAVE.top=SAVE.top.slice(0,10);
  saveGame();
  storyPlay(lines,who(APP.p1,APP.alt[0]===true?'alt':APP.alt[0]||null),null,()=>{
    $('#res-title').textContent='FINE';$('#res-quote').textContent=STORY[cid]?'«'+CHARS[APP.p1].winq+'»':'';
    $('#res-img').src=`assets/chars/${cid}/portrait.webp`;
    $('#res-tally').innerHTML=`<div class="tl on tot"><span>PUNTEGGIO FINALE</span><b>${APP.score.toLocaleString('it-IT')}</b></div>`+
      (rec?'<div class="tl on rec"><span>NUOVO RECORD!</span><b>★</b></div>':'')+un.map(u=>`<div class="tl on unl"><span>SBLOCCATO: ${u}</span><b>🔓</b></div>`).join('');
    $('#res-sub').textContent=APP.continued?'Finito con dei continue: riprova senza perdere round per scoprire il segreto.':'';
    $('#res-btns').innerHTML='<button data-act="menu" class="primary">MENU PRINCIPALE</button><button data-act="records">RECORD</button>';
    $('#res-btns').querySelectorAll('button').forEach(b=>b.onclick=()=>resultAction(b.dataset.act));
    show('result');stopMusic();
  },'shore');
  say(beatSecret?'Perfect champion!':'Congratulations!');
}

// ------------------------------------------------------------
//  Record
// ------------------------------------------------------------
function showRecords(){
  const rows=CHARS.map((c,i)=>{const t=SAVE.trials[c.id]||[];const nt=t.filter(Boolean).length;
    return `<tr><td><img src="assets/chars/${c.id}/portrait.webp" alt="">${c.name}</td><td class="n">${(SAVE.best[c.id]||0).toLocaleString('it-IT')}</td>
    <td>${SAVE.story[c.id]?'✔':'–'}</td><td>${SAVE.alt[c.id]?'✔':'–'}</td><td>${nt}/5</td><td class="n">${(SAVE.surv||{})[c.id]||0}</td><td class="n">${((SAVE.rumble||{})[c.id]||{}).wins||0}</td></tr>`}).join('');
  const top=SAVE.top.slice(0,5).map((t,i)=>`<li><b>${i+1}.</b> ${CHARS[cidx(t.cid)]?.name||t.cid} <span>${t.score.toLocaleString('it-IT')}</span>${t.c?' <i>(continue)</i>':''}</li>`).join('')||'<li>Nessuna partita completata.</li>';
  $('#rec-body').innerHTML=`<div class="rec-top"><h3>MIGLIORI PUNTEGGI</h3><ol>${top}</ol>
    <p>Tutorial: ${SAVE.tut?'completato ✔':'da fare'} · Ombra del Court: ${SAVE.secret?'sconfitta ✔':'??? (finisci l’Arcade senza perdere un round)'}</p></div>
    <table class="rec"><thead><tr><th>Lottatore</th><th>Record</th><th>Storia</th><th>Colore 2</th><th>Prove</th><th>Sopravv.</th><th>Rumble vinti</th></tr></thead><tbody>${rows}</tbody></table>`;
  show('records');
}

// ------------------------------------------------------------
//  Tutorial guidato
// ------------------------------------------------------------
const TUTORIAL=[
 {t:'Cammina in avanti: tieni AVANTI',dummy:'stand',ok:(a,d,T)=>(a.state==='walk'&&Math.sign(a.vx)===a.face&&++T.cnt>40)},
 {t:'Salta: premi SU',ok:a=>a.state==='air'},
 {t:'Accovacciati: tieni GIÙ',ok:(a,d,T)=>(a.state==='crouch'&&++T.cnt>30)},
 {t:'Colpisci: prova PL, PF, CL e CF',ok:(a,d,T)=>{if(a.state==='attack'&&a.t===1&&a.move)T.used[a.move.key.replace(/^[cj]/,'')]=1;return ['LP','HP','LK','HK'].every(k=>T.used[k])},prog:T=>['LP','HP','LK','HK'].filter(k=>T.used[k]).length+'/4'},
 {t:'Para: tieni INDIETRO mentre il manichino attacca',dummy:'attack',ok:(a,d,T)=>(a.state==='blockstun'&&a.t===1&&!a.crouching&&++T.cnt>=2),prog:T=>T.cnt+'/2'},
 {t:'Para in basso: tieni GIÙ-INDIETRO contro il calcio basso',dummy:'attackLow',ok:(a,d,T)=>(a.state==='blockstun'&&a.t===1&&a.crouching&&++T.cnt>=2),prog:T=>T.cnt+'/2'},
 {t:'Combo: avvicinati e colpisci 3 volte di fila (es. GIÙ+CL, GIÙ+PL, PF)',ok:(a,d,T)=>T.combo>=3},
 {t:'Mossa speciale: ↓ → + pugno, oppure il tasto SP',ok:a=>a.state==='attack'&&a.move&&a.move.special&&!a.move.super},
 {t:'Tecnica: AVANTI + CF (sul telefono tasto TECNICA)',ok:a=>a.state==='attack'&&a.move&&a.move.tech||a.state==='throwing'&&a.throwMove&&a.throwMove.grabPath},
 {t:'Para in aria: salta e tieni INDIETRO quando il manichino attacca',dummy:'attack',ok:(a,d,T)=>(a.state==='blockstun'&&a.y<FLOOR-20)||(a.state==='blockstun'&&a.t===1&&++T.cnt>=3),prog:T=>T.cnt+'/3'},
 {t:'Presa: da vicino premi PL + CL insieme',ok:a=>a.state==='throwing'},
 {t:'SUPER: premi il tasto SUPER (o ↓→↓→ + pugno)',ok:a=>a.state==='superRush'||(a.state==='attack'&&a.move&&a.move.super)},
];
// ------------------------------------------------------------
//  Prove combo (uguali per tutti, con le speciali di ognuno)
// ------------------------------------------------------------
const TRIALS=[
 {seq:['cLK','cLP','HP'],txt:['↓CL','↓PL','PF']},
 {seq:['HP','SPECIAL'],txt:['PF','→ SPECIALE']},
 {seq:['jHK','cLP','HP'],txt:['SALTO + CF','↓PL','PF']},
 {seq:['cHP','AIR','AIR'],txt:['↓PF (lancia)','↑ poi colpo in aria','colpo in aria']},
 {seq:['HP','SPECIAL','SUPER'],txt:['PF','→ SPECIALE (non anti-aereo)','→ SUPER']},
];
function trainingStart(kind){
  G.tut=null;G.trial=null;
  const tb=$('#t-dummy');tb.textContent=kind==='trials'?'PROSSIMA PROVA':'MANICHINO';tb.style.visibility=kind==='tutorial'?'hidden':'';
  if(kind==='tutorial'){G.tut={i:0,cnt:0,used:{},combo:0,flash:0};G.dummyMode=TUTORIAL[0].dummy||'stand'}
  if(kind==='trials'){const id=CHARS[APP.p1].id,t=SAVE.trials[id]||[];let i=t.findIndex(x=>!x);G.trial={i:i<0?0:i,hits:[],prog:0,flash:0};G.dummyMode='stand'}
}
function trainingStep(a,d){
  if(G.tut){
    const T=G.tut,S=TUTORIAL[T.i];if(!S)return;
    if(T.flash>0){if(--T.flash===0){T.i++;T.cnt=0;T.used={};T.combo=0;const N=TUTORIAL[T.i];
      if(!N){SAVE.tut=true;saveGame();setBanner('TUTORIAL COMPLETATO!','Ora sei pronto per l’Arcade',150,'#7dff9b');say('Excellent!');G.tut=null;G.dummyMode='stand'}
      else G.dummyMode=N.dummy||'stand'}return}
    if(S.ok(a,d,T)){T.flash=60;sfx('super',1.5,.5);say('Good!')}
  }
  if(G.trial&&G.trial.flash>0&&--G.trial.flash===0){G.trial.i=(G.trial.i+1)%TRIALS.length;G.trial.hits=[];G.trial.prog=0}
}
function trialOnHit(e){
  if(e.who!==0)return;
  if(G.tut)G.tut.combo=Math.max(G.tut.combo,e.n);
  const T=G.trial;if(!T||T.flash>0)return;
  if(e.n===1){T.hits=[];T.prog=0}
  T.hits.push(e);
  const seq=TRIALS[T.i].seq;let k=0;
  for(const h of T.hits){if(k>=seq.length)break;const m=seq[k];
    if(m==='SPECIAL'?h.special:m==='SUPER'?h.super:m==='AIR'?h.air:h.key===m)k++}
  T.prog=k;
  if(k>=seq.length){T.flash=90;const id=CHARS[APP.p1].id;(SAVE.trials[id]=SAVE.trials[id]||[])[T.i]=1;saveGame();
    setBanner('RIUSCITA!','',60,'#7dff9b');sfx('super',1.4,.6);say('Great!')}
}
function trialsTick(){ // la combo è finita senza completare: riparti
  const T=G.trial;if(!T||T.flash>0)return;const d=G.fighters[1];
  if(d.combo===0&&T.prog>0&&!['hitstun','launched','knockdown'].includes(d.state)){T.hits=[];T.prog=0}
}
function drawTrainingPanel(){
  const T=G.tut,R=G.trial;if(!T&&!R)return false;
  ctx.save();ctx.fillStyle='rgba(5,8,16,.78)';ctx.fillRect(W/2-380,118,760,96);ctx.strokeStyle=R?'#ffcf2e':'#9fe8ff';ctx.lineWidth=2;ctx.strokeRect(W/2-380,118,760,96);ctx.restore();
  if(T){const S=TUTORIAL[T.i];if(!S)return true;
    txt(`TUTORIAL ${T.i+1}/${TUTORIAL.length}`,W/2,138,18,'#9fe8ff','center',3);
    txt(T.flash>0?'BRAVO!':S.t,W/2,170,T.flash>0?34:24,T.flash>0?'#7dff9b':'#fff','center',4);
    if(S.prog&&!T.flash)txt(S.prog(T),W/2,200,18,'#ffcf2e','center',3);
  } else {
    const tr=TRIALS[R.i],done=(SAVE.trials[CHARS[APP.p1].id]||[])[R.i];
    txt(`PROVA COMBO ${R.i+1}/${TRIALS.length}${done?'  ✔':''}`,W/2,138,18,'#ffcf2e','center',3);
    const parts=tr.txt,gap=16;ctx.font=`22px ${FONT}`;const ws=parts.map(p=>ctx.measureText(p).width);
    let x=W/2-(ws.reduce((a,b)=>a+b,0)+gap*(parts.length-1))/2;
    parts.forEach((p,i)=>{txt(p,x,172,22,i<R.prog||R.flash>0?'#7dff9b':'#fff','left',4);x+=ws[i]+gap});
    txt(R.flash>0?'RIUSCITA!':'TAB o tasto PROVA = salta alla prossima',W/2,202,R.flash>0?22:15,R.flash>0?'#7dff9b':'#cfd6e6','center',3);
  }
  return true;
}
