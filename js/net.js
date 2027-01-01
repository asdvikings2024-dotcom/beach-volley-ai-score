// ------------------------------------------------------------
//  Versus tra due telefoni: collegamento diretto (WebRTC) senza server.
//  Uno crea la partita e manda un codice, l'altro risponde con un codice.
//  Durante l'incontro i due telefoni si scambiano solo i tasti premuti
//  e avanzano insieme fotogramma per fotogramma (lockstep).
// ------------------------------------------------------------
const NET={on:false,live:false,pc:null,dc:null,host:false,side:0,m:0,f:0,sent:0,delay:3,
  loc:new Map(),rem:new Map(),stallT:0,picks:[null,null],hash:new Map(),desync:false,prevSpeed:null,
  ping:0,pingT:0,remotePause:false,wantRematch:false};
const NET_BITS=['l','r','u','d','LP','HP','LK','HK','SP','SU','JU','AU','TA','AS'];
const NET_ICE=[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302','stun:stun.cloudflare.com:3478']},
  // ripiego gratuito quando i due telefoni non si vedono direttamente (reti mobili diverse)
  {urls:['turn:openrelay.metered.ca:80','turn:openrelay.metered.ca:443','turn:openrelay.metered.ca:443?transport=tcp'],username:'openrelayproject',credential:'openrelayproject'}];
const nkey=(m,f)=>m*1e7+f;

// ---------- codici da scambiare ----------
const b64u={enc:u8=>{let s='';for(let i=0;i<u8.length;i+=8192)s+=String.fromCharCode(...u8.subarray(i,i+8192));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')},
  dec:s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}};
async function zip(str,inflate){
  if(typeof CompressionStream==='undefined')return null;
  const cs=inflate?new DecompressionStream('deflate-raw'):new CompressionStream('deflate-raw');
  const data=inflate?str:new TextEncoder().encode(str);
  const out=new Response(new Blob([data]).stream().pipeThrough(cs));
  return inflate?await out.text():new Uint8Array(await out.arrayBuffer());
}
// tolgo dall'SDP le righe che non servono per accorciare il codice
function slimSDP(s){return s.split('\r\n').filter(l=>l&&!/^a=(extmap|rtcp-fb|ssrc|msid)/.test(l)).join('\r\n')+'\r\n'}
async function encodeDesc(d){
  const json=JSON.stringify({t:d.type[0],s:slimSDP(d.sdp)});
  const z=await zip(json);return z?'KOTC1-'+b64u.enc(z):'KOTC0-'+b64u.enc(new TextEncoder().encode(json));
}
async function decodeDesc(txt){
  const m=String(txt).replace(/[\r\n]+/g,'').match(/KOTC([01])-([A-Za-z0-9_-]+)/);if(!m)throw new Error('codice');
  const u=b64u.dec(m[2]);const json=m[1]==='1'?await zip(u,true):new TextDecoder().decode(u);
  const o=JSON.parse(json);return {type:o.t==='o'?'offer':'answer',sdp:o.s};
}
function gatherDone(pc){return new Promise(res=>{if(pc.iceGatheringState==='complete')return res();
  const t=setTimeout(res,3000);pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);res()}})})}

// ---------- schermata di collegamento ----------
function netOpen(game){netClose(true);NET.game=game==='volley'?'volley':'fight';show('net');netView('home')}
// generatore di numeri casuali uguale sui due telefoni (beach volley online)
function netRng(){let t=NET.rs=(NET.rs+0x6D2B79F5)>>>0;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}
function netWithRng(fn){const R=Math.random;Math.random=netRng;try{return fn()}finally{Math.random=R}}
function netView(st,extra=''){
  const b=$('#net-body'),share=!!navigator.share;
  const codeBox=(id,ro,ph)=>`<textarea id="${id}" ${ro?'readonly':''} spellcheck="false" placeholder="${ph||''}"></textarea>`;
  const V={
    home:`${NET.game==='volley'?'<p class="net-p" style="color:#ffd23a"><b>🏐 BEACH VOLLEY · 1 VS 1 ONLINE</b></p>':''}<p class="net-p">Giocate ognuno sul proprio telefono o tablet. Funziona meglio con <b>lo stesso Wi-Fi</b> o con l'hotspot di uno dei due telefoni.<br>Uno <b>crea</b> la partita, l'altro <b>entra</b>: vi scambiate due codici (per esempio su WhatsApp) e si gioca.</p>
      ${ONLINE.on?`<button id="n-quick" class="primary">⚡ PARTITA VELOCE<small>Sfida subito chi è online adesso, da qualsiasi rete</small></button>
      <button id="n-room">🔗 INVITA UN AMICO CON UN LINK<small>Crei la stanza e mandi il link: l'amico lo tocca e si gioca</small></button>
      <button id="n-rcode">🔑 HO UN CODICE STANZA<small>5 lettere ricevute dall'amico</small></button>
      <p class="net-p" style="opacity:.7;margin-top:10px">Senza internet (stesso Wi-Fi), scambiandovi codici lunghi:</p>`:''}
      <button id="n-host" class="${ONLINE.on?'':'primary'}">CREA PARTITA<small>Sarai il Giocatore 1 e sceglierai l'arena</small></button>
      <button id="n-join">ENTRA IN PARTITA<small>Hai ricevuto un codice dall'amico</small></button>
      <button id="n-back">INDIETRO</button>`,
    wait:`<p class="net-p">${extra||'Preparo il codice…'}</p><button id="n-cancel">ANNULLA</button>`,
    host1:`<p class="net-p"><b>1.</b> Manda questo codice all'amico.</p>${codeBox('n-code',1)}
      <div class="net-row"><button id="n-copy">COPIA</button>${share?'<button id="n-share">CONDIVIDI</button>':''}</div>
      <p class="net-p"><b>2.</b> Incolla qui il codice di risposta che ti rimanda.</p>${codeBox('n-in',0,'incolla qui il codice KOTC…')}
      <div class="net-row"><button id="n-paste">INCOLLA</button><button id="n-go" class="primary">COLLEGA</button></div>
      <button id="n-cancel">ANNULLA</button>`,
    guest1:`<p class="net-p">Incolla qui il codice che ti ha mandato l'amico.</p>${codeBox('n-in',0,'incolla qui il codice KOTC…')}
      <div class="net-row"><button id="n-paste">INCOLLA</button><button id="n-go" class="primary">AVANTI</button></div>
      <button id="n-cancel">ANNULLA</button>`,
    guest2:`<p class="net-p">Ora manda <b>questo codice di risposta</b> all'amico e aspetta che lo incolli.</p>${codeBox('n-code',1)}
      <div class="net-row"><button id="n-copy">COPIA</button>${share?'<button id="n-share">CONDIVIDI</button>':''}</div>
      <p class="net-p net-wait">In attesa del collegamento…</p><button id="n-cancel">ANNULLA</button>`,
    room:`<p class="net-p">Manda il link all'amico: appena lo tocca, la partita parte.</p>
      <div class="room-code">${NET.room||''}</div><div class="net-row"><button id="n-rshare" class="primary">INVIA IL LINK</button><button id="n-rcopy">COPIA</button></div>
      <p class="net-p net-wait">${extra||'In attesa dell’amico…'}</p><button id="n-cancel">ANNULLA</button>`,
    roomjoin:`<p class="net-p">Scrivi il codice della stanza (5 lettere).</p><input id="n-rin" maxlength="5" autocapitalize="characters" autocomplete="off" class="room-in" placeholder="ABCDE">
      <div class="net-row"><button id="n-rgo" class="primary">ENTRA</button></div><button id="n-cancel">ANNULLA</button>`,
    quick:`<div class="room-code" style="font-size:34px">⚡ ${NET.game==='volley'?'BEACH VOLLEY':'LOTTA'}</div><p class="net-p net-wait">${extra||'Cerco un avversario…'}</p>
      <p class="net-p" style="opacity:.75">Intanto puoi mandare il link a un amico: <b>${NET.room||''}</b></p><div class="net-row"><button id="n-rshare">INVITA UN AMICO</button></div><button id="n-cancel">ANNULLA</button>`,
    error:`<p class="net-p net-err">${extra}</p><button id="n-retry" class="primary">RIPROVA</button><button id="n-back">INDIETRO</button>`,
  };
  b.innerHTML=V[st];
  const on=(id,fn)=>{const e=document.getElementById(id);if(e)e.onclick=fn};
  on('n-host',netHost);on('n-quick',netQuick);on('n-room',()=>netRoomHost(false));on('n-rcode',()=>netView('roomjoin'));
  on('n-rshare',netRoomShare);on('n-rcopy',()=>{navigator.clipboard&&navigator.clipboard.writeText(netRoomLink()).then(()=>toast('LINK COPIATO'),()=>toast(netRoomLink()))});
  on('n-rgo',()=>{const c=($('#n-rin').value||'').trim().toUpperCase();if(c.length<5)return toast('Il codice ha 5 lettere');netRoomJoin(c)});on('n-join',()=>netView('guest1'));
  on('n-back',()=>{const v=NET.game==='volley';netClose(true);if(v){show('vb-menu');if(typeof vbMenuProg==='function')vbMenuProg()}else{show('vs-menu');updatePadInfo()}});
  on('n-cancel',()=>{netRoomCleanup(true);netClose(true);netView('home')});on('n-retry',()=>{netClose(true);netView('home')});
  on('n-copy',()=>netCopy());on('n-share',()=>netShare());
  on('n-paste',async()=>{try{const t=await navigator.clipboard.readText();$('#n-in').value=t}catch(e){$('#n-in').focus();toast('Tieni premuto nel riquadro e scegli Incolla')}});
  on('n-go',()=>st==='host1'?netHostAnswer():netJoin());
  if(NET.code&&$('#n-code'))$('#n-code').value=NET.code;
  const first=b.querySelector('button.primary')||b.querySelector('button');first&&first.focus();
}
function netCopy(){
  const ta=$('#n-code');if(!ta)return;const t=ta.value;
  const ok=()=>toast('CODICE COPIATO');
  const old=()=>{ta.focus();ta.select();ta.setSelectionRange(0,t.length);try{document.execCommand('copy')?ok():toast('Seleziona il codice e copialo')}catch(e){toast('Seleziona il codice e copialo')}};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(ok,old);else old();
}
function netShare(){navigator.share({text:NET.code}).catch(()=>netCopy())}
// ---------- stanze online (Firebase): link da toccare, codice di 5 lettere, partita veloce ----------
const ROOM_ABC='ABCDEFGHJKLMNPQRSTUVWXYZ';
function netRoomLink(){return location.origin+location.pathname+'?stanza='+NET.room}
function netRoomShare(){const url=netRoomLink(),txt=`Sfidami a King of the Court${NET.game==='volley'?' · Beach Volley':''}! Tocca il link: ${url}`;
  if(navigator.share)navigator.share({text:txt}).catch(()=>{});else if(navigator.clipboard)navigator.clipboard.writeText(url).then(()=>toast('LINK COPIATO'))}
function netRoomCleanup(del){try{NET.roomUnsub&&NET.roomUnsub()}catch(e){}NET.roomUnsub=null;clearTimeout(NET.quickT);clearTimeout(NET.takenT);NET.takenT=null;
  if(del&&NET.room&&NET.roomMine&&ONLINE.on){const F=ONLINE.fb;F.deleteDoc(F.doc(ONLINE.db,'rooms',NET.room)).catch(()=>{})}if(del){NET.room=null;NET.roomMine=false}}
async function netRoomHost(quick,msg){
  if(!netSupported())return;if(!ONLINE.on)return netView('error','Online non disponibile: controlla la connessione.');
  netView('wait','Preparo la stanza…');NET.host=true;NET.side=0;
  try{
    const pc=netNewPC();netBindDC(pc.createDataChannel('kotc',{ordered:true}));
    await pc.setLocalDescription(await pc.createOffer());await gatherDone(pc);
    const offer=await encodeDesc(pc.localDescription),F=ONLINE.fb;let code='';
    for(let i=0;i<5;i++)code+=ROOM_ABC[Math.floor(Math.random()*ROOM_ABC.length)];
    await F.setDoc(F.doc(ONLINE.db,'rooms',code),{game:NET.game||'fight',offer,answer:'',state:'open',quick:!!quick,t:Date.now()});
    NET.room=code;NET.roomMine=true;netView(quick?'quick':'room',msg);
    NET.roomUnsub=F.onSnapshot(F.doc(ONLINE.db,'rooms',code),async snap=>{const d=snap.data();if(!d)return;
      if(d.state==='taken'&&!NET.takenT){NET.takenT=setTimeout(()=>{NET.takenT=null;if(!NET.on&&APP.screen==='net'&&NET.roomMine){const q=!!quick;netRoomCleanup(true);netClose(true);netRoomHost(q,'L’avversario non è riuscito a collegarsi: ti rimetto in attesa…')}},30000)}
      if(d.state==='taken'&&!d.answer&&(APP.screen==='net'))$('#net-body .net-wait')&&($('#net-body .net-wait').textContent='Avversario trovato! Collego…');
      if(d.state==='taken')netRelayArm(code,7000);
      if(d.answer&&NET.pc&&!NET.pc.remoteDescription){try{await NET.pc.setRemoteDescription(await decodeDesc(d.answer));netTimeout(25000)}catch(e){console.warn(e)}}});
  }catch(e){console.error(e);netView('error','Non riesco a creare la stanza. Riprova tra poco.')}
}
async function netRoomJoin(code,room){
  if(!netSupported())return;if(!ONLINE.on)return netView('error','Online non disponibile: controlla la connessione.');
  netView('wait','Entro nella stanza '+code+'…');const F=ONLINE.fb,ref=F.doc(ONLINE.db,'rooms',code);
  try{
    let d=room;
    if(!d){await F.runTransaction(ONLINE.db,async tr=>{const s2=await tr.get(ref);if(!s2.exists())throw new Error('nostanza');const v=s2.data();if(v.state!=='open')throw new Error('piena');tr.update(ref,{state:'taken'});d=v})}
    NET.game=d.game==='volley'?'volley':'fight';NET.host=false;NET.side=1;NET.room=code;NET.roomMine=false;
    const pc=netNewPC();pc.ondatachannel=e=>netBindDC(e.channel);
    await pc.setRemoteDescription(await decodeDesc(d.offer));await pc.setLocalDescription(await pc.createAnswer());await gatherDone(pc);
    await F.updateDoc(ref,{answer:await encodeDesc(pc.localDescription),state:'taken'});
    netView('wait','Collegamento in corso…');netTimeout(30000);netRelayArm(code,6000);
  }catch(e){console.warn(e);netView('error',e.message==='nostanza'?'Stanza '+code+' non trovata: chiedi un nuovo link all’amico.':e.message==='piena'?'Questa stanza è già piena.':'Non riesco a entrare nella stanza. Riprova.')}
}
async function netQuick(){
  if(!ONLINE.on)return netView('error','Online non disponibile: controlla la connessione.');
  netView('wait','Cerco un avversario…');const F=ONLINE.fb,g=NET.game||'fight';
  try{
    const snap=await F.getDocs(F.query(F.collection(ONLINE.db,'rooms'),F.where('quick','==',true),F.limit(30)));
    const open=snap.docs.map(x=>({id:x.id,...x.data()})).filter(r=>r.state==='open'&&r.game===g&&Math.abs(Date.now()-(r.t||0))<300000).sort((a,b)=>b.t-a.t);
    for(const r of open){let ok=false,v=null;try{await F.runTransaction(ONLINE.db,async tr=>{const s2=await tr.get(F.doc(ONLINE.db,'rooms',r.id));v=s2.data();if(!s2.exists()||v.state!=='open')throw 0;tr.update(F.doc(ONLINE.db,'rooms',r.id),{state:'taken'});ok=true})}catch(e){}
      if(ok)return netRoomJoin(r.id,v)}
  }catch(e){console.warn(e)}
  await netRoomHost(true,'Nessuno in attesa: sei in coda. Appena qualcuno cerca una partita, si parte!');
  NET.quickT=setTimeout(()=>{if(APP.screen==='net'&&!NET.on){const w=$('#net-body .net-wait');if(w)w.textContent='Ancora nessuno… invita un amico col link o riprova più tardi.'}},90000);
}
// link aperto: ?stanza=ABCDE
function netCheckLink(){
  const m=location.search.match(/[?&]stanza=([A-Za-z]{5})/);if(!m)return;
  const go=()=>{if(!ONLINE.on||APP.screen!=='title'){if((NET.linkTry=(NET.linkTry||0)+1)<60)setTimeout(go,500);return}
    history.replaceState(null,'',location.pathname);show('net');netRoomJoin(m[1].toUpperCase())};go()}
function netSupported(){
  if(typeof RTCPeerConnection==='undefined'){netView('error','Questo browser non permette il collegamento diretto tra telefoni. Prova con Chrome o Safari aggiornati.');return false}
  return true;
}
function netNewPC(){
  const pc=new RTCPeerConnection({iceServers:NET_ICE});NET.pc=pc;
  pc.onconnectionstatechange=()=>{if(['failed','closed'].includes(pc.connectionState))netLost()};
  return pc;
}
async function netHost(){
  if(!netSupported())return;
  netView('wait');NET.host=true;NET.side=0;
  try{
    const pc=netNewPC();netBindDC(pc.createDataChannel('kotc',{ordered:true}));
    await pc.setLocalDescription(await pc.createOffer());await gatherDone(pc);
    NET.code=await encodeDesc(pc.localDescription);netView('host1');
  }catch(e){console.error(e);netView('error','Non riesco a creare la partita su questo dispositivo.')}
}
async function netHostAnswer(){
  try{const d=await decodeDesc($('#n-in').value);if(d.type!=='answer')throw 0;
    netView('wait','Collegamento in corso…');await NET.pc.setRemoteDescription(d);netTimeout()}
  catch(e){toast('Codice non valido: serve il codice di RISPOSTA dell’amico')}
}
async function netJoin(){
  if(!netSupported())return;
  let d;try{d=await decodeDesc($('#n-in').value);if(d.type!=='offer')throw 0}catch(e){return toast('Codice non valido: incolla il codice che ti ha mandato chi ha creato la partita')}
  netView('wait');NET.host=false;NET.side=1;
  try{
    const pc=netNewPC();pc.ondatachannel=e=>netBindDC(e.channel);
    await pc.setRemoteDescription(d);await pc.setLocalDescription(await pc.createAnswer());await gatherDone(pc);
    NET.code=await encodeDesc(pc.localDescription);netView('guest2');netTimeout(90000);
  }catch(e){console.error(e);netView('error','Non riesco a entrare: chiedi all’amico di creare una nuova partita.')}
}
function netTimeout(ms=20000){if(ONLINE.rtdb&&NET.room)ms=Math.max(ms,25000);clearTimeout(NET.toH);NET.toH=setTimeout(()=>{if(!NET.on&&APP.screen==='net')netView('error','Non riesco a collegare i due telefoni. Riprova; se non va, mettetevi sulla stessa rete Wi-Fi o usate l’hotspot di uno dei due.')},ms)}
function netConnected(){clearTimeout(NET.toH);clearTimeout(NET.relayT);NET.on=true;NET.code='';const rm=NET.room;netRoomCleanup(true);NET.relayRoom=NET.relayRoom||rm;
  toast(NET.relay?'COLLEGATI (VIA SERVER)! SCEGLIETE':'COLLEGATI! SCEGLIETE I LOTTATORI');sfx('super',1.2,.6);
  APP.mode='versus';APP.vsKind='net';openSelect('versus');netPingLoop()}
// ---------- ripiego: i messaggi passano dal database in tempo reale (funziona da qualsiasi rete) ----------
function netRelayStart(room){
  if(NET.on||NET.relay||!ONLINE.rtdb)return;const R=ONLINE.rd,db=ONLINE.rtdb,me='s'+NET.side,him='s'+(1-NET.side),base='relay/'+room;
  const q=[],relay={readyState:'open',send:t=>q.push(t),close(){relay.readyState='closed';clearInterval(fl);clearInterval(hi);try{unsub()}catch(e){}R.remove(R.ref(db,base+'/'+me)).catch(()=>{})}};
  NET.relay=relay;NET.relayRoom=room;NET.relaySeen=performance.now();
  R.remove(R.ref(db,base+'/'+me)).catch(()=>{});try{R.onDisconnect(R.ref(db,base+'/'+me)).remove()}catch(e){}
  const fl=setInterval(()=>{if(!q.length)return;const pack=JSON.stringify(q.splice(0));R.push(R.ref(db,base+'/'+me),pack).catch(()=>{})},25);
  const hi=setInterval(()=>{if(!NET.on)relay.send(JSON.stringify({t:'hello'}));else if(performance.now()-NET.relaySeen>15000&&NET.dc===relay)netLost()},800);
  const unsub=R.onChildAdded(R.ref(db,base+'/'+him),snap=>{let arr;try{arr=JSON.parse(snap.val())}catch(e){return}NET.relaySeen=performance.now();
    if(!NET.on){NET.dc=relay;try{NET.pc&&NET.pc.close()}catch(e){}NET.pc=null;relay.send(JSON.stringify({t:'hello'}));netConnected()}
    if(NET.dc!==relay)return;for(const t of arr){let m;try{m=JSON.parse(t)}catch(e){continue}if(m.t!=='hello')netMsg(m)}});
  const w=$('#net-body .net-wait');if(w)w.textContent='Collegamento diretto lento: passo dal server…';
}
function netRelayArm(room,ms){clearTimeout(NET.relayT);NET.relayT=setTimeout(()=>{if(!NET.on)netRelayStart(room)},ms||6000)}
function netBindDC(dc){
  dc.onopen=()=>{if(NET.on)return;NET.dc=dc;netConnected()};
  dc.onclose=()=>{if(NET.dc===dc)netLost()};
  dc.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(err){return}netMsg(m)};
}
function netSend(o){try{NET.dc&&NET.dc.readyState==='open'&&NET.dc.send(JSON.stringify(o))}catch(e){}}
function netPingLoop(){clearInterval(NET.pingH);NET.pingH=setInterval(()=>netSend({t:'p',ts:performance.now()}),1500)}
function netClose(silent){
  clearInterval(NET.pingH);clearTimeout(NET.toH);
  const was=NET.on;NET.on=false;NET.live=false;NET.code='';
  clearTimeout(NET.relayT);try{NET.dc&&NET.dc.close()}catch(e){}try{NET.relay&&NET.relay!==NET.dc&&NET.relay.close()}catch(e){}NET.relay=null;try{NET.pc&&NET.pc.close()}catch(e){}
  NET.dc=null;NET.pc=null;NET.picks=[null,null];
  if(NET.prevSpeed!=null){APP.speed=NET.prevSpeed;NET.prevSpeed=null}
  if(NET.prevFx!=null){APP.fx=NET.prevFx;NET.prevFx=null}if(NET.prevPl!=null){APP.vbPlayers=NET.prevPl;NET.prevPl=null}
  document.body.classList.remove('net-guest','net');
  return was;
}
function netLost(){
  if(!NET.dc&&!NET.pc&&!NET.relay)return;
  const was=netClose(true);if(!was&&APP.screen!=='net')return;
  if(typeof VB!=='undefined'&&VB.on&&typeof vbStop==='function')vbStop();
  G.paused=false;G.phase='menu';stopMusic();show('net');
  netView('error','Collegamento perso con l’amico. Potete ricollegarvi creando una nuova partita.');
}

// ---------- messaggi ----------
function netMsg(m){
  if(m.t==='i'){NET.rem.set(nkey(m.m,m.f),m.b);return}
  if(m.t==='h'){const k=nkey(m.m,m.f),mine=NET.hash.get(k);if(mine!=null&&mine!==m.h)NET.desync=true;NET.hash.set(k,m.h);return}
  if(m.t==='p'){netSend({t:'q',ts:m.ts});return}
  if(m.t==='q'){const r=performance.now()-m.ts;NET.ping=NET.ping?NET.ping*.7+r*.3:r;return}
  if(m.t==='pick'){NET.picks[1-NET.side]={ci:m.ci,alt:m.alt};
    if(APP.screen==='select'&&!NET.picks[NET.side])toast(`L’AMICO HA SCELTO ${CHARS[m.ci].name}`);netMaybeStart();return}
  if(m.t==='start'){netBegin(m);return}
  if(m.t==='rematch'){if(NET.host)netRestart();else{NET.wantRematch=true;toast('L’AMICO VUOLE LA RIVINCITA')}return}
  if(m.t==='select'){NET.picks[1-NET.side]=null;if(APP.screen!=='select'){toast('L’AMICO HA CAMBIATO LOTTATORE');APP.mode='versus';APP.vsKind='net';openSelect('versus')}return}
  if(m.t==='pause'){NET.remotePause=!!m.on;return}
  if(m.t==='vbp'){if(NET.vbRec)NET.vbRec.set(m.n,m);return}
  if(m.t==='vbend'){if(typeof VB!=='undefined'&&VB.on&&VB.net)vbNetEnd(false);return}
  if(m.t==='bye'){toast('L’AMICO È USCITO');netLost();return}
}
// selezione: chiamata da openSelect
function netSelectOpen(){
  if(!(APP.mode==='versus'&&APP.vsKind==='net'&&NET.on))return;
  NET.picks[NET.side]=null;NET.live=false;
  document.body.classList.add('net');document.body.classList.toggle('net-guest',!NET.host);
}
function netPick(ci){
  NET.picks[NET.side]={ci,alt:APP.alt[0]||false};netSend({t:'pick',ci,alt:APP.alt[0]||false});
  $('#select-title').textContent=NET.picks[1-NET.side]?'SI PARTE!':'IN ATTESA DELL’AMICO…';
  netMaybeStart();
}
function netMaybeStart(){
  if(!NET.host||!NET.picks[0]||!NET.picks[1])return;
  if(APP.screen!=='select')return;
  netRestart();
}
function netRestart(){
  if(!NET.picks[0]||!NET.picks[1])return;
  // ritardo dei comandi in base al ping (circa 2 fotogrammi + metà del viaggio andata/ritorno)
  const delay=Math.max(2,Math.min(NET.relay&&NET.dc===NET.relay?16:8,Math.ceil((NET.ping/2)/16.7)+2));
  const msg={t:'start',m:NET.m+1,p1:NET.picks[0].ci,p2:NET.picks[1].ci,a1:NET.picks[0].alt,a2:NET.picks[1].alt,arena:NET.game==='volley'?'beach':APP.arena,speed:APP.speed,delay,game:NET.game||'fight',seed:(Math.random()*4294967295)>>>0,fx:APP.fx};
  netSend(msg);netBegin(msg);
}
function netBegin(m){return needAnim([m.p1,m.p2],()=>netBeginNow(m))}
function netBeginNow(m){
  NET.m=m.m;NET.f=0;NET.delay=m.delay||3;NET.sent=NET.delay;NET.stallT=0;NET.desync=false;NET.wantRematch=false;NET.remotePause=false;
  NET.loc.clear();NET.hash.clear();
  for(const k of [...NET.rem.keys()])if(Math.floor(k/1e7)<m.m)NET.rem.delete(k);
  for(let f=0;f<NET.delay;f++){NET.loc.set(nkey(m.m,f),0);NET.rem.set(nkey(m.m,f),0)}
  APP.mode='versus';APP.vsKind='net';APP.arena=m.arena;APP.alt=[m.a1||false,m.a2||false];
  if(NET.prevSpeed==null)NET.prevSpeed=APP.speed;APP.speed=m.speed;
  G.paused=false;G.phase='menu';G.frame=0;NET.live=true;
  if(m.game==='volley'){NET.game='volley';NET.seed=m.seed>>>0;NET.rs=NET.seed||1;NET.vbRec=new Map();
    if(NET.prevFx==null)NET.prevFx=APP.fx;APP.fx=m.fx||APP.fx;if(NET.prevPl==null)NET.prevPl=APP.vbPlayers;APP.vbPlayers='vs';APP.vbTour=null;APP.vbK=null;APP.vbCar=null;
    netWithRng(()=>startVolley([m.p1],[m.p2]));VB.net=true;VB.vs=true;VB.coop=false;VB.ptN=0;VB.fixed=0;VB.netHold=0;
    $('#vs-info').textContent='';toast(NET.side?'TU SEI G2 · A DESTRA':'TU SEI G1 · A SINISTRA',2500);return}
  startMatch(m.p1,m.p2);
  $('#vs-info').textContent=`DUE TELEFONI · ${ARENA_NAMES[G.arena]} · TU SEI ${NET.side?'G2 (DESTRA)':'G1 (SINISTRA)'}`;
}

// ---------- lockstep ----------
function netGate(){return NET.on&&NET.live&&!G.paused&&!['menu','over'].includes(G.phase)}
function netLocalBits(){
  const r={};for(const k of NET_BITS)r[k]=[MAP1,MAP1_SOLO].some(m=>m[k].some(c=>KEYS[c]||TAPS[c]));
  const pad=padState(0);if(pad)for(const k of NET_BITS)r[k]=r[k]||!!pad[k];
  for(const k of NET_BITS)r[k]=r[k]||!!TOUCH[k]||!!TAPS['touch'+k];
  let b=0;NET_BITS.forEach((k,i)=>{if(r[k])b|=1<<i});return b;
}
// true = si può avanzare di un fotogramma
function netAdvance(){
  let sampled=false;
  if(NET.sent<=NET.f+NET.delay){
    const b=netLocalBits(),f=NET.sent++;NET.loc.set(nkey(NET.m,f),b);netSend({t:'i',m:NET.m,f,b});sampled=true;
  }
  if(!NET.rem.has(nkey(NET.m,NET.f))){NET.stallT++;return {go:false,sampled}}
  NET.stallT=0;return {go:true,sampled};
}
function netRaw(side){
  const b=(side===NET.side?NET.loc:NET.rem).get(nkey(NET.m,NET.f))||0,r={};
  NET_BITS.forEach((k,i)=>r[k]=!!(b&(1<<i)));return r;
}
function netAfterFrame(){
  const k=nkey(NET.m,NET.f);NET.loc.delete(k);NET.rem.delete(k);
  if(NET.f%30===0){
    let h=0;const s=(typeof VB!=='undefined'&&VB.on&&VB.ball?`${VB.ball.x.toFixed(1)},${VB.ball.y.toFixed(1)},${VB.score}|`:'')+G.fighters.map(f=>`${f.x.toFixed(2)},${f.y.toFixed(2)},${f.hp.toFixed(1)},${f.state},${f.meter|0}`).join('|')+G.timer;
    for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;
    const mine=NET.hash.get(k);if(mine!=null&&mine!==h)NET.desync=true;NET.hash.set(k,h);netSend({t:'h',m:NET.m,f:NET.f,h});
    if(NET.hash.size>40)NET.hash.delete(NET.hash.keys().next().value);
  }
  NET.f++;
}
function netOverlay(){
  if(!NET.on||!NET.live)return;
  if(G.phase!=='menu')txt('▲ TU',NET.side?W-96:96,122,16,'#7dff9b',NET.side?'right':'left',4);
  txt(`PING ${Math.round(NET.ping)} ms`,W-12,H-12,13,NET.ping>120?'#ff4d6d':'#9fe8ff','right',3);
  if(NET.desync)txt('⚠ PARTITA FUORI SINCRONO',W/2,H-40,16,'#ff4d6d','center',4);
  if(NET.remotePause&&!G.paused)txt('PAUSA DELL’AMICO',W/2,H/2,44,'#ffcf2e','center',6);
  else if(NET.stallT>30&&netGate())txt('IN ATTESA DELL’AMICO…',W/2,H/2,36,'#fff','center',6);
}
// pulsanti della schermata finale
function netResult(a){
  if(a==='rematch'){if(NET.host)netRestart();else{netSend({t:'rematch'});toast(NET.wantRematch?'SI PARTE…':'RICHIESTA DI RIVINCITA INVIATA')}return true}
  if(a==='select'){netSend({t:'select'});openSelect('versus');return true}
  if(a==='menu'){netSend({t:'bye'});netClose(true);G.phase='menu';stopMusic();show('title');return true}
  return false;
}
