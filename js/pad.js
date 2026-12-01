// ------------------------------------------------------------
//  Joypad: menu col pad, scelta simultanea in 2 giocatori,
//  avvisi di collegamento, pausa automatica se un pad si stacca
// ------------------------------------------------------------
function padList(){return [...(navigator.getGamepads?navigator.getGamepads():[])].filter(Boolean)}

function toast(msg,ms=2200){
  let t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';document.body.appendChild(t)}
  t.textContent=msg;t.classList.add('on');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('on'),ms);
}
function padInfoText(){
  const n=padList().length;
  if(n>=2)return 'JOYPAD COLLEGATI: 2 ✔ · G1 joypad 1 · G2 joypad 2';
  if(n===1)return 'JOYPAD COLLEGATI: 1 · G1 tastiera o tasti a schermo · G2 joypad';
  return 'Nessun joypad: premi un tasto su ogni joypad per farlo riconoscere';
}
function updatePadInfo(){const el=$('#pad-info');if(el)el.textContent=padInfoText()}
addEventListener('gamepadconnected',e=>{toast('JOYPAD '+(padList().indexOf(e.gamepad)+1||padList().length)+' COLLEGATO');updatePadInfo();
  try{e.gamepad.vibrationActuator&&e.gamepad.vibrationActuator.playEffect('dual-rumble',{duration:120,strongMagnitude:.5,weakMagnitude:.3})}catch(err){}});
addEventListener('gamepaddisconnected',()=>{toast('JOYPAD SCOLLEGATO');updatePadInfo();
  if(!APP.screen&&['fight','intro'].includes(G.phase)&&!(typeof NET!=='undefined'&&NET.on)&&G.fighters.some(f=>f.control==='human'))pause(true)});

// ---------- scelta simultanea dei lottatori (2 giocatori) ----------
function dualOn(){return APP.screen==='select'&&APP.dual}
function dualStart(){APP.dual={cur:[APP.p1||0,((APP.p1||0)+1)%CHARS.length],ready:[false,false]};APP.cursor=APP.dual.cur[0]}
function dualAct(pl,act){
  const D=APP.dual,n=CHARS.length;if(!D)return;
  const cols=getComputedStyle($('#roster')).gridTemplateColumns.split(' ').length;
  if(['l','r','u','d'].includes(act)){
    if(D.ready[pl])return;
    const step={l:-1,r:1,u:-cols,d:cols}[act];D.cur[pl]=(D.cur[pl]+step+n)%n;APP.cursor=D.cur[pl];APP.dualLast=pl;
    highlight();sfx('menu_move',pl?1.12:1,.5);return;
  }
  if(act==='ok'&&!D.ready[pl]){
    D.ready[pl]=true;APP.cursor=D.cur[pl];APP.dualLast=pl;sfx('menu_ok',pl?1.12:1,.6);buzz(pl,60,.4);highlight();
    if(D.ready[0]&&D.ready[1]){
      APP.p1=D.cur[0];APP.p2=D.cur[1];APP.alt=[APP.altPick||false,false];APP.altPick=false;
      setTimeout(()=>{if(APP.dual&&APP.dual.ready[0]&&APP.dual.ready[1]){APP.dual=null;startMatch(APP.p1,APP.p2)}},450);
    }
    return;
  }
  if(act==='back'){if(D.ready[pl]){D.ready[pl]=false;highlight();sfx('menu_back',1,.5)}else if(pl===0){APP.dual=null;show('vs-menu');updatePadInfo()}}
}
function dualHighlight(){
  const D=APP.dual;
  document.querySelectorAll('.card').forEach((el,i)=>{
    el.classList.toggle('cur',i===D.cur[0]);el.classList.toggle('cur2',i===D.cur[1]);
    const t=[];if(i===D.cur[0])t.push('G1'+(D.ready[0]?' ✔':''));if(i===D.cur[1])t.push('G2'+(D.ready[1]?' ✔':''));
    el.querySelector('.tag').textContent=t.join(' · ');
  });
  const s=k=>D.ready[k]?'PRONTO ✔':'SCEGLI';
  $('#select-title').innerHTML=`<span style="color:#7dff9b">G1 ${s(0)}</span> &nbsp;·&nbsp; <span style="color:#7fd8ff">G2 ${s(1)}</span>`;
}
// tasto della tastiera → giocatore e azione nella scelta simultanea
function dualKey(code){
  const P=inputPlan(),split=P.k1.length>0;
  const in2=split&&Object.values(MAP2).some(a=>a.includes(code));
  const pl=in2?1:0,M=in2?MAP2:null;
  const has=(k)=>(M?[M]:[MAP1,MAP1_SOLO]).some(m=>m[k].includes(code));
  if(has('l'))return dualAct(pl,'l');if(has('r'))return dualAct(pl,'r');
  if(has('u'))return dualAct(pl,'u');if(has('d'))return dualAct(pl,'d');
  if(has('LP')||(!in2&&['Enter','Space'].includes(code)))return dualAct(pl,'ok');
  if(has('HP')||code==='Escape'||code==='Backspace')return dualAct(pl,'back');
  if(!in2&&has('SP'))$('#pal-btn')?.click();
}

// ---------- navigazione dei menu col joypad ----------
const PADM={prev:[],rep:[]};
function visibleButtons(){
  const s=APP.screen&&document.getElementById(APP.screen);if(!s)return [];
  return [...s.querySelectorAll('button')].filter(b=>b.offsetParent!==null&&!b.disabled);
}
function focusMove(d){
  const bs=visibleButtons();if(!bs.length)return;
  let i=bs.indexOf(document.activeElement);i=i<0?0:(i+d+bs.length)%bs.length;bs[i].focus();sfx('menu_move',1,.45);
}
function padPoll(){
  const pads=padList();
  pads.forEach((p,pi)=>{
    const b=k=>!!(p.buttons[k]&&p.buttons[k].pressed),ax=p.axes[0]||0,ay=p.axes[1]||0;
    const now={l:b(14)||ax<-.5,r:b(15)||ax>.5,u:b(12)||ay<-.5,d:b(13)||ay>.5,ok:b(0),back:b(1),alt:b(3),start:b(9),sel:b(8)};
    const was=PADM.prev[pi]||{},rep=PADM.rep[pi]||(PADM.rep[pi]={});
    const edge=k=>now[k]&&!was[k];
    // ripetizione per le direzioni tenute
    const dirFire=k=>{if(!now[k]){rep[k]=0;return false}if(!was[k]){rep[k]=performance.now()+320;return true}
      if(performance.now()>=rep[k]){rep[k]=performance.now()+110;return true}return false};
    PADM.prev[pi]=now;
    padAct(pi,now,edge,dirFire);
  });
}
function padAct(pi,now,edge,dirFire){
  const scr=APP.screen;
  if(!scr){ // in partita: START mette in pausa
    if(edge('start')&&['fight','intro'].includes(G.phase))pause(true);
    if((edge('ok')||edge('start'))&&G.replay)replaySkip();
    return;
  }
  if(scr==='loading'){if((edge('ok')||edge('start'))&&window.splashGo)window.splashGo();return}
  if(edge('ok')||edge('start')||edge('back'))initAudio();
  if(scr==='story'){if(edge('ok')||edge('start'))storyNext();if(edge('back'))storyEnd();return}
  if(scr==='pause'&&edge('start'))return pause(false);
  if(scr==='select'){
    if(APP.dual){
      const P=inputPlan(),pl=P.p1===pi?1:P.p0===pi?0:(P.p1<0&&P.p0<0?0:-1);if(pl<0)return;
      for(const k of ['l','r','u','d'])if(dirFire(k))dualAct(pl,k);
      if(edge('ok')||edge('start'))dualAct(pl,'ok');if(edge('back'))dualAct(pl,'back');
      if(edge('alt')&&pl===0)$('#pal-btn')?.click();
      return;
    }
    const map={l:'ArrowLeft',r:'ArrowRight',u:'ArrowUp',d:'ArrowDown'};
    for(const k in map)if(dirFire(k))menuKey(map[k]);
    if(edge('ok')||edge('start'))menuKey('Enter');if(edge('back'))menuKey('Escape');if(edge('alt'))menuKey('KeyO');
    return;
  }
  if(dirFire('u')||dirFire('l'))focusMove(-1);
  if(dirFire('d')||dirFire('r'))focusMove(1);
  if(edge('ok')||edge('start')){const a=document.activeElement,bs=visibleButtons();(bs.includes(a)?a:bs[0])?.click()}
  if(edge('back')){const bk=visibleButtons().find(x=>x.classList.contains('back')||/INDIETRO|RIPRENDI/.test(x.textContent));bk&&bk.click()}
}
