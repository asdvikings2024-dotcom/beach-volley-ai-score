// ============================================================
//  MEZZANOTTE — schermate proprie: menu sulla saracinesca e scelta al citofono
//  (stanno sopra le schermate ereditate e ne usano la logica: APP.cursor, selOk, highlight)
// ============================================================
(function(){
const $=s=>document.querySelector(s);
const ART={muna:'IL MUNACIELLO',jana:'LA JANARA',la_befa:'LA BEFANA',ork:"L'ORCO",morgana:'LA FATA MORGANA',taras:'IL TARANTASIO',lupo:'IL LUPO MANNARO',dama:'LA DAMA BIANCA'};
function stage(id,bg){const w=document.createElement('div');w.className='mz-wrap';w.id=id;w.innerHTML=`<div class="mz-stage" style="background-image:url(${bg})"></div>`;return w}
// ---------- MENU (saracinesca) ----------
const ITEMS=[{y:180,h:95,t:'STORIA'},{y:312,h:80,t:'SCONTRO'},{y:405,h:82,t:'ARCADE'},{y:492,h:85,t:'ALLENAMENTO'},{y:588,h:80,t:'ARCHIVIO'},{y:686,h:82,t:'OPZIONI'}];
const GO=[()=>$('#b-arcade').click(),()=>{const b=document.querySelector('[data-vs=cpu]');b?b.click():$('#b-versus').click()},
  ()=>{const b=document.querySelector('[data-vs=survival]');b?b.click():$('#b-versus').click()},()=>$('#b-training').click(),()=>$('#b-help').click(),
  ()=>{const t=$('#t-settings');if(t)t.classList.add('on')}];
let mi=0;
function buildMenu(){
  const host=$('#title');if(!host||$('#mz-menu'))return;
  const w=stage('mz-menu','assets/ui/mz_menu.webp'),st=w.firstChild;
  ITEMS.forEach((it,i)=>{const b=document.createElement('button');b.className='mz-hot mz-item';b.style.cssText=`left:200px;top:${it.y}px;width:640px;height:${it.h}px`;b.setAttribute('aria-label',it.t);
    b.onpointerenter=()=>menuSel(i);b.onclick=e=>{e.stopPropagation();menuSel(i);menuGo()};st.appendChild(b)});
  const br=document.createElement('img');br.src='assets/ui/mz_brush.png';br.className='mz-brush';st.appendChild(br);
  host.appendChild(w);menuSel(0,true);
}
function menuSel(i,quiet){mi=(i+ITEMS.length)%ITEMS.length;const it=ITEMS[mi],br=$('#mz-menu .mz-brush');if(br){br.style.top=(it.y+it.h-16)+'px';br.style.width=Math.min(560,140+it.t.length*44)+'px'}
  document.querySelectorAll('#mz-menu .mz-item').forEach((b,k)=>b.classList.toggle('on',k===mi));if(!quiet&&typeof sfx==='function')sfx('menu_move',1.2,.5)}
function menuGo(){if(typeof initAudio==='function')initAudio();if(typeof sfx==='function')sfx('menu_ok',1,.7);GO[mi]()}
addEventListener('keydown',e=>{const t=$('#title');if(!t||!t.classList.contains('active')||$('#t-settings.on'))return;
  const k=e.code;if(['ArrowUp','KeyW'].includes(k)){menuSel(mi-1);e.preventDefault();e.stopImmediatePropagation()}
  else if(['ArrowDown','KeyS'].includes(k)){menuSel(mi+1);e.preventDefault();e.stopImmediatePropagation()}
  else if(['Enter','Space','KeyU','KeyJ'].includes(k)){menuGo();e.preventDefault();e.stopImmediatePropagation()}},true);
// ---------- SCELTA (citofono) ----------
const PL=[];for(let r=0;r<4;r++)for(let c=0;c<2;c++)PL.push({x:c?392:82,y:450+r*107,w:c?262:262,h:74});
let form='giorno';
function buildSel(){
  const host=$('#select');if(!host||$('#mz-sel'))return;
  const w=stage('mz-sel','assets/ui/mz_select.webp'),st=w.firstChild;
  st.insertAdjacentHTML('beforeend',`<div class="mz-mon"><img class="mz-ghost" alt=""><img class="mz-hero" alt=""><div class="mz-clock">00:00</div><div class="mz-who"></div><div class="mz-scan"></div></div>
    <div class="mz-name"></div><div class="mz-leg"></div>
    <button class="mz-hot mz-form" data-f="giorno" style="left:862px;top:684px;width:244px;height:82px" aria-label="Giorno"></button>
    <button class="mz-hot mz-form" data-f="notte" style="left:1145px;top:684px;width:246px;height:82px" aria-label="Notte"></button>
    <button class="mz-hot mz-ring" style="left:760px;top:846px;width:800px;height:74px" aria-label="Suona per confermare"></button>
    <button class="mz-hot mz-back" style="left:90px;top:10px;width:360px;height:100px" aria-label="Indietro"></button>`);
  PL.forEach((p,i)=>{const b=document.createElement('button');b.className='mz-hot mz-plate';b.style.cssText=`left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px`;
    b.innerHTML='<i class="mz-led"></i>';b.onclick=e=>{e.stopPropagation();if(typeof initAudio==='function')initAudio();
      if(APP.cursor===i){ring();return}APP.cursor=i;if(typeof highlight==='function')highlight();if(typeof sfx==='function')sfx('menu_move',1.3,.5)};st.appendChild(b)});
  st.querySelectorAll('.mz-form').forEach(b=>b.onclick=e=>{e.stopPropagation();form=b.dataset.f;selDraw();if(typeof sfx==='function')sfx('menu_move',form==='notte'?.7:1.2,.5)});
  st.querySelector('.mz-ring').onclick=e=>{e.stopPropagation();ring()};
  st.querySelector('.mz-back').onclick=e=>{e.stopPropagation();const b=$('#sel-back');if(b)b.click()};
  host.appendChild(w);
}
function ring(){if(typeof sfx==='function')sfx('bell',1.4,.5);const st=$('#mz-sel .mz-stage');st.classList.remove('ding');void st.offsetWidth;st.classList.add('ding');setTimeout(()=>{if(typeof selOk==='function')selOk()},180)}
function selDraw(){
  const root=$('#mz-sel');if(!root||typeof CHARS==='undefined')return;const i=APP.cursor||0,c=CHARS[i];if(!c)return;
  root.querySelectorAll('.mz-plate').forEach((b,k)=>b.classList.toggle('on',k===i));
  root.querySelectorAll('.mz-form').forEach(b=>b.classList.toggle('on',b.dataset.f===form));
  const n=form==='notte',hero=root.querySelector('.mz-hero'),gh=root.querySelector('.mz-ghost');
  hero.src=`assets/chars/${c.id}${n?'_n':''}/0.webp`;gh.src=`assets/chars/${c.id}${n?'':'_n'}/0.webp`;
  root.querySelector('.mz-mon').style.setProperty('--c',c.color);root.querySelector('.mz-mon').classList.toggle('night',n);
  root.querySelector('.mz-name').textContent=c.name;root.querySelector('.mz-leg').textContent=ART[c.id]||c.legend||'';
  root.querySelector('.mz-who').textContent=APP.selecting>0?(APP.mode==='versus'&&APP.vsKind==='two'?'GIOCATORE 2':'AVVERSARIO'):'GIOCATORE 1';
  const d=new Date();root.querySelector('.mz-clock').textContent=n?'00:00':String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
}

// ---------- VERSUS (manifesti strappati) ----------
function buildVs(){
  const host=$('#vs');if(!host||$('#mz-vs'))return;
  const w=stage('mz-vs','assets/ui/mz_versus.webp'),st=w.firstChild;
  st.insertAdjacentHTML('beforeend',`<img class="mz-vcard l" alt=""><img class="mz-vcard r" alt=""><div class="mz-vname l"></div><div class="mz-vname r"></div><div class="mz-varena"></div><div class="mz-vflash"></div>`);
  host.appendChild(w);
}
function vsDraw(){
  const root=$('#mz-vs');if(!root||typeof APP==='undefined')return;
  const a=CHARS[APP.p1],b=CHARS[APP.p2];if(!a||!b)return;
  root.querySelector('.mz-vcard.l').src=`assets/ui/carte/${a.id}.webp?v=1`;root.querySelector('.mz-vcard.r').src=`assets/ui/carte/${b.id}.webp?v=1`;
  root.querySelector('.mz-vname.l').textContent=a.name;root.querySelector('.mz-vname.r').textContent=b.name;
  const inf=$('#vs-info');root.querySelector('.mz-varena').textContent=(inf&&inf.textContent||'').replace(/ · /g,' • ');
  const st=root.querySelector('.mz-stage');st.classList.remove('go');void st.offsetWidth;st.classList.add('go');
}
// ---------- VITTORIA (saracinesca) ----------
function buildRes(){
  const host=$('#result');if(!host||$('#mz-res'))return;
  const w=stage('mz-res','assets/ui/mz_vittoria.webp'),st=w.firstChild;
  st.insertAdjacentHTML('beforeend',`<img class="mz-rhero" alt=""><div class="mz-rname"></div><div class="mz-rsub"></div><div class="mz-rquote"></div>
    <button class="mz-hot mz-rbtn" data-k="0" style="left:897px;top:659px;width:340px;height:113px" aria-label="Ancora"></button>
    <button class="mz-hot mz-rbtn" data-k="1" style="left:1264px;top:659px;width:338px;height:113px" aria-label="Menu"></button>`);
  st.querySelectorAll('.mz-rbtn').forEach(b=>b.onclick=e=>{e.stopPropagation();const bs=[...document.querySelectorAll('#res-btns button')];if(!bs.length)return;
    const t=b.dataset.k==='0'?bs[0]:(bs.find(x=>x.dataset.act==='menu')||bs[bs.length-1]);if(typeof sfx==='function')sfx('bell',1.3,.45);t.click()});
  host.appendChild(w);
}
function resDraw(){
  const root=$('#mz-res');if(!root||typeof G==='undefined'||!G.fighters)return;
  const w=G.fighters.find(f=>f.state==='win')||G.fighters[0],id=w.c.id+(w.night?'_n':'');
  const h=root.querySelector('.mz-rhero');h.src=`assets/chars/${id}/0.webp`;h.style.setProperty('--c',w.c.color);
  const t=($('#res-title')&&$('#res-title').textContent)||'';root.querySelector('.mz-rname').textContent=t.replace(/\s+VINC(E|ONO)$/,'');
  root.querySelector('.mz-rquote').textContent=(($('#res-quote')&&$('#res-quote').textContent)||'').trim();
  root.querySelector('.mz-rsub').textContent=($('#res-sub')&&$('#res-sub').textContent)||'';
  const st=root.querySelector('.mz-stage');st.classList.remove('go');void st.offsetWidth;st.classList.add('go');
}
addEventListener('keydown',e=>{const r=$('#result');if(!r||!r.classList.contains('active'))return;
  if(['Escape','Backspace'].includes(e.code)){const m=document.querySelector('#res-btns [data-act=menu]');if(m){m.click();e.preventDefault()}}},true);
function hook(){if(typeof highlight==='function'&&!highlight._mz){const h=highlight;window.highlight=function(){const r=h.apply(this,arguments);try{selDraw()}catch(e){}return r};window.highlight._mz=1}}
function init(){buildMenu();buildSel();buildVs();buildRes();hook();selDraw();
  new MutationObserver(()=>{if($('#vs.active'))vsDraw()}).observe($('#vs'),{attributes:true,attributeFilter:['class']});
  new MutationObserver(()=>{if($('#result.active'))resDraw()}).observe($('#result'),{attributes:true,attributeFilter:['class']});
  new MutationObserver(()=>{if($('#select.active'))selDraw()}).observe($('#select'),{attributes:true,attributeFilter:['class']})}
if(document.readyState==='loading')addEventListener('DOMContentLoaded',init);else init();
})();
