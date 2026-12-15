// ------------------------------------------------------------
//  ACCOUNT e CLASSIFICHE ONLINE (Firebase, piano gratuito)
//  - accesso con Google o email e password
//  - nome da lottatore scelto dal giocatore
//  - salvataggio dei progressi nel cloud (record, storie, medaglie)
//  - classifiche: punteggio Arcade, Sopravvivenza, Rumble vinti, medaglie
//  Se js/firebase-config.js è vuoto, tutto resta spento e il gioco va offline.
// ------------------------------------------------------------
const ONLINE = { on: false, fb: null, auth: null, db: null, user: null, profile: null, saveT: null };
const FB_VER = '10.12.2';
const ADMIN_EMAIL = 'asdvikings2024@gmail.com';
const isAdminMail = () => !!(ONLINE.user && (ONLINE.user.email || '').trim().toLowerCase() === ADMIN_EMAIL);
const isAdminUser = () => isAdminMail() && ONLINE.user.emailVerified;
async function onlineInit() {
  const cfg = window.KOTC_FIREBASE; if (!cfg) return;
  try {
    const base = `https://www.gstatic.com/firebasejs/${FB_VER}/`;
    const [app, auth, fs] = await Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-auth.js'), import(base + 'firebase-firestore.js')]);
    const a = app.initializeApp(cfg);
    ONLINE.fb = { ...auth, ...fs }; ONLINE.auth = auth.getAuth(a); ONLINE.db = fs.getFirestore(a); ONLINE.on = true;
    import(base + 'firebase-database.js').then(rd => { ONLINE.rd = rd; ONLINE.rtdb = rd.getDatabase(a) }).catch(e => console.warn('relay non disponibile', e));
    document.body.classList.add('online');
    auth.onAuthStateChanged(ONLINE.auth, u => onlineUser(u));
  } catch (e) { console.warn('online non disponibile', e) }
  onlineButton();
}
function onlineButton() {
  const b = $('#b-account'); if (!b) return;
  b.style.display = ONLINE.on ? '' : 'none';
  b.textContent = ONLINE.user ? '👤 ' + ((ONLINE.profile && ONLINE.profile.name) || 'PROFILO') : '👤 ACCEDI';
  const t = $('#to-acc'); if (t) { t.style.display = ONLINE.on ? '' : 'none'; t.innerHTML = '👤<span> ' + escH(b.textContent.replace('👤 ', '')) + '</span>' }
  const a = $('#to-admin'); if (a) a.style.display = isAdminMail() ? '' : 'none';
}
async function onlineUser(u) {
  ONLINE.user = u; ONLINE.profile = null;
  if (u) {
    const F = ONLINE.fb, ref = F.doc(ONLINE.db, 'players', u.uid);
    try {
      const snap = await F.getDoc(ref);
      if (snap.exists()) {
        ONLINE.profile = snap.data();
        if (ONLINE.profile.save) onlineMerge(JSON.parse(ONLINE.profile.save));
      }
    } catch (e) { console.warn(e) }
    onlineLog(u);
    if (!ONLINE.profile || !ONLINE.profile.name) { onlineButton(); return accountOpen(true) }
    toast('BENTORNATO ' + ONLINE.profile.name.toUpperCase() + '!'); onlinePush(true); if (APP.loginGate) { APP.loginGate = false; setTimeout(() => show('title'), 300) }
  }
  onlineButton(); if (APP.screen === 'account') accountRender();
}
// registro accessi (privato: lo vede solo l'amministratore)
async function onlineLog(u, extra) {
  try {
    const F = ONLINE.fb, ref = F.doc(ONLINE.db, 'private', u.uid), s = await F.getDoc(ref), now = F.serverTimestamp();
    const d = { email: u.email || '', provider: (u.providerData[0] && u.providerData[0].providerId) || 'password', last: now, n: F.increment(1), ...(extra || {}) };
    if (!s.exists()) { d.first = now; if (APP.consentAt) d.consent = APP.consentAt }
    if (ONLINE.profile && ONLINE.profile.name) d.name = ONLINE.profile.name;
    await F.setDoc(ref, d, { merge: true });
  } catch (e) { console.warn('registro accessi', e) }
}
// unisce i progressi del cloud con quelli del dispositivo (vince il migliore)
function onlineMerge(c) {
  const max = (a, b) => Math.max(a || 0, b || 0);
  for (const k in c.best || {}) SAVE.best[k] = max(SAVE.best[k], c.best[k]);
  for (const k of ['story', 'alt', 'medals', 'played']) SAVE[k] = Object.assign({}, c[k] || {}, SAVE[k] || {});
  SAVE.surv = SAVE.surv || {}; for (const k in c.surv || {}) SAVE.surv[k] = max(SAVE.surv[k], c.surv[k]);
  SAVE.rumble = SAVE.rumble || {}; for (const k in c.rumble || {}) { const a = SAVE.rumble[k] || { wins: 0, best: 9, elims: 0 }, b = c.rumble[k]; SAVE.rumble[k] = { wins: max(a.wins, b.wins), best: Math.min(a.best || 9, b.best || 9), elims: max(a.elims, b.elims) } }
  SAVE.trials = SAVE.trials || {}; for (const k in c.trials || {}) SAVE.trials[k] = (c.trials[k] || []).map((v, i) => v || (SAVE.trials[k] || [])[i]);
  for (const k of ['secret', 'tut', 'allAlt', 'arenaRing', 'shadowPal', 'crown']) SAVE[k] = SAVE[k] || c[k];
  if (c.vb && (!SAVE.vb || (c.vb.tot || 0) > (SAVE.vb.tot || 0))) SAVE.vb = c.vb;
  SAVE.tourneyWins = max(SAVE.tourneyWins, c.tourneyWins); SAVE.stats = SAVE.stats || {}; for (const k in c.stats || {}) SAVE.stats[k] = max(SAVE.stats[k], c.stats[k]);
  SAVE.top = [...(SAVE.top || []), ...(c.top || [])].sort((a, b) => b.score - a.score).filter((t, i, A) => i === A.findIndex(x => x.score === t.score && x.cid === t.cid && x.d === t.d)).slice(0, 10);
  saveGame(); if (typeof medalTitle === 'function') medalTitle(); if (typeof arenaUnlockSync === 'function') arenaUnlockSync();
}
function onlineStats() {
  const best = Math.max(0, ...Object.values(SAVE.best || {})), bestCid = Object.keys(SAVE.best || {}).sort((a, b) => SAVE.best[b] - SAVE.best[a])[0] || '';
  return { arcade: best, arcadeCid: bestCid, surv: Math.max(0, ...Object.values(SAVE.surv || {})),
    rumble: Object.values(SAVE.rumble || {}).reduce((s, r) => s + (r.wins || 0), 0), medals: typeof medalCount === 'function' ? medalCount() : 0,
    volley: Math.round((SAVE.vb && SAVE.vb.tot) || 0), volleyLvl: (SAVE.vb && SAVE.vb.lvl) || 1, ...(typeof weekStats === 'function' ? weekStats() : {}) };
}
// salva nel cloud (al massimo una volta ogni 4 secondi)
function onlinePush(now) {
  if (!ONLINE.on || !ONLINE.user || !ONLINE.profile || !ONLINE.profile.name) return;
  clearTimeout(ONLINE.saveT);
  ONLINE.saveT = setTimeout(async () => {
    const F = ONLINE.fb;
    try { await F.setDoc(F.doc(ONLINE.db, 'players', ONLINE.user.uid), { name: ONLINE.profile.name, fav: ONLINE.profile.fav || '', ...onlineStats(), save: JSON.stringify(SAVE).slice(0, 200000), updated: F.serverTimestamp() }, { merge: true }) }
    catch (e) { console.warn('salvataggio online fallito', e) }
  }, now ? 50 : 4000);
}
// ---------- schermata account ----------
function accountOpen(needName) { show('account'); accountRender(needName) }
function accountRender(needName) {
  const b = $('#acc-body'), U = ONLINE.user, P = ONLINE.profile;
  if (!ONLINE.on) { b.innerHTML = '<p class="net-p">Gli account online non sono ancora attivi in questa versione del gioco.</p>'; return }
  if (!U) {
    b.innerHTML = (APP.loginGate ? '<p class="net-p" style="color:#ffcf2e;font-weight:900;font-size:1.1em">🔒 Ti è piaciuto? Per continuare a giocare crea il tuo account gratis: ci vogliono 10 secondi.</p>' : '') + `<p class="net-p">Accedi per salvare i progressi online, ritrovarli su ogni dispositivo e comparire nelle classifiche.</p>
      <label class="acc-ok"><input type="checkbox" id="acc-priv"><span>Ho almeno 14 anni (o il permesso di un genitore) e ho letto l'<a href="privacy.html" target="_blank">informativa privacy</a></span></label>
      <button id="acc-google" class="primary">ACCEDI CON GOOGLE</button>
      <div class="acc-mail"><input id="acc-em" type="email" placeholder="email" autocomplete="email"><input id="acc-pw" type="password" placeholder="password (almeno 6 caratteri)" autocomplete="current-password"></div>
      <div class="net-row"><button id="acc-in">ENTRA CON EMAIL</button><button id="acc-up">CREA ACCOUNT</button></div>
      <button id="acc-forgot" class="acc-link">Password dimenticata?</button>`;
    const F = ONLINE.fb, em = () => $('#acc-em').value.trim(), pw = () => $('#acc-pw').value;
    const err = e => toast(({ 'auth/invalid-credential': 'Email o password sbagliate', 'auth/email-already-in-use': 'Email già registrata: usa ENTRA', 'auth/weak-password': 'Password troppo corta (minimo 6)', 'auth/invalid-email': 'Email non valida', 'auth/popup-blocked': 'Il browser ha bloccato la finestra di Google', 'auth/unauthorized-domain': 'Questo sito non è autorizzato in Firebase' })[e.code] || 'Accesso non riuscito', 3500);
    const okP = () => { if ($('#acc-priv').checked) { APP.consentAt = new Date().toISOString(); return true } toast('Prima spunta la casella dell’informativa privacy', 3000); return false };
    $('#acc-google').onclick = () => okP() && F.signInWithPopup(ONLINE.auth, new F.GoogleAuthProvider()).catch(e => e.code === 'auth/popup-blocked' ? F.signInWithRedirect(ONLINE.auth, new F.GoogleAuthProvider()) : err(e));
    $('#acc-in').onclick = () => F.signInWithEmailAndPassword(ONLINE.auth, em(), pw()).catch(err);
    $('#acc-up').onclick = () => okP() && F.createUserWithEmailAndPassword(ONLINE.auth, em(), pw()).catch(err);
    $('#acc-forgot').onclick = () => em() ? F.sendPasswordResetEmail(ONLINE.auth, em()).then(() => toast('Ti ho mandato un’email per cambiare password', 3500)).catch(err) : toast('Scrivi prima la tua email');
    return;
  }
  const opts = CHARS.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
  b.innerHTML = `${needName || !P || !P.name ? '<p class="net-p"><b>Ultimo passo:</b> scegli il tuo nome da lottatore. È quello che vedranno gli altri in classifica.</p>' : ''}
    <div class="acc-mail"><input id="acc-name" maxlength="16" placeholder="Nome da lottatore"><select id="acc-fav">${opts}</select></div>
    <button id="acc-save" class="primary">SALVA PROFILO</button>
    <div class="net-row"><button id="acc-lb">🏆 CLASSIFICHE</button><button id="acc-out">ESCI DALL’ACCOUNT</button></div>
    ${isAdminMail() ? '<button id="acc-admin" class="primary">👑 PANNELLO ADMIN</button>' : ''}
    <p class="net-p" style="font-size:12px;opacity:.7">Account: ${escH(U.email || 'Google')} · <a href="privacy.html" target="_blank">Privacy</a> · <button id="acc-del" class="acc-link">Elimina il mio account</button></p>`;
  if ($('#acc-admin')) $('#acc-admin').onclick = () => adminOpen();
  $('#acc-del').onclick = async () => {
    if (!confirm('Vuoi eliminare il tuo account e tutti i dati online? Non si può annullare.')) return;
    const F = ONLINE.fb, uid = U.uid;
    try { await F.deleteDoc(F.doc(ONLINE.db, 'players', uid)); await F.deleteDoc(F.doc(ONLINE.db, 'private', uid)); await U.delete(); toast('Account eliminato', 3000); show('title') }
    catch (e) { toast(e.code === 'auth/requires-recent-login' ? 'Per sicurezza esci, rientra e riprova' : 'Eliminazione non riuscita', 3500) }
  };
  $('#acc-name').value = (P && P.name) || ''; $('#acc-fav').value = (P && P.fav) || CHARS[0].id;
  $('#acc-save').onclick = async () => {
    const n = $('#acc-name').value.trim().replace(/\s+/g, ' ');
    if (n.length < 2) return toast('Scegli un nome di almeno 2 lettere');
    ONLINE.profile = { ...(ONLINE.profile || {}), name: n, fav: $('#acc-fav').value }; onlinePush(true); onlineLog(U, { name: n, n: ONLINE.fb.increment(0) }); onlineButton(); toast('PROFILO SALVATO'); sfx('menu_ok', 1, .6);
    setTimeout(() => show('title'), 400); if (APP.loginGate) { APP.loginGate = false; setTimeout(() => toast('ACCOUNT PRONTO! ORA PUOI GIOCARE QUANTO VUOI', 3000), 500) }
  };
  $('#acc-lb').onclick = () => leaderOpen();
  $('#acc-out').onclick = () => ONLINE.fb.signOut(ONLINE.auth).then(() => { toast('Sei uscito'); accountRender() });
}
// pannello amministratore: chi si e' registrato e quando ha giocato l'ultima volta
async function adminOpen() {
  const b = $('#acc-body'); if (!isAdminMail()) return;
  if (!ONLINE.user.emailVerified) {
    b.innerHTML = '<p class="net-p"><b>Manca un passo:</b> per sicurezza il pannello admin si apre solo con l’email verificata. Ti ho mandato un’email a <b>' + escH(ONLINE.user.email) + '</b>: apri il link, poi esci dall’account e rientra. In alternativa entra con il pulsante <b>ACCEDI CON GOOGLE</b>.</p><button id="adm-back">← PROFILO</button>';
    try { await ONLINE.fb.sendEmailVerification(ONLINE.user) } catch (e) {} $('#adm-back').onclick = () => accountRender(); return }
  b.innerHTML = '<p class="net-p">Carico i giocatori e i risultati…</p>';
  const pan = b.closest('.panel'); if (pan) pan.style.maxWidth = '1100px';
  const back = () => { if (pan) pan.style.maxWidth = '520px'; accountRender() };
  try {
    const F = ONLINE.fb, db = ONLINE.db;
    const [ps, pl] = await Promise.all([F.getDocs(F.query(F.collection(db, 'private'), F.orderBy('last', 'desc'), F.limit(1000))), F.getDocs(F.query(F.collection(db, 'players'), F.limit(1000))).catch(() => null)]);
    const P = {}; if (pl) pl.docs.forEach(d => P[d.id] = d.data());
    const rows = ps.docs.map(d => ({ id: d.id, ...d.data() })); const seen = new Set(rows.map(r => r.id));
    for (const id in P) if (!seen.has(id)) rows.push({ id, name: P[id].name });
    const wk = typeof weekIdx === 'function' ? weekIdx() : -1;
    for (const r of rows) {
      const p = P[r.id] || {}; let sv = {}; try { sv = JSON.parse(p.save || '{}') } catch (e) {}
      const R = sv.rec || {}; r.R = R; r.p = p;
      r.name = r.name || p.name; r.fav = p.fav;
      r.fw = R.fw || 0; r.fl = R.fl || 0; r.rw = R.rw || 0; r.rl = R.rl || 0; r.vw = R.vw || 0; r.vl = R.vl || 0; r.vpf = R.vpf || 0; r.vpa = R.vpa || 0;
      r.vlv = p.volleyLvl || (sv.vb && sv.vb.lvl) || 1; r.vxp = p.volley || 0; r.arc = p.arcade || 0; r.surv = p.surv || 0; r.rum = p.rumble || 0; r.med = p.medals || 0;
      r.wk = p.wscore && Math.floor(p.wscore / 1e6) === wk ? p.wscore % 1e6 : 0;
      r.chars = Object.keys(sv.played || {}).length; r.story = Object.keys(sv.story || {}).length;
    }
    const day = 864e5, now = Date.now();
    const ts = x => x && x.toDate ? x.toDate() : null, fmt = x => { const t = ts(x); return t ? t.toLocaleDateString('it-IT') + ' ' + t.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) : '—' };
    const today = rows.filter(r => ts(r.last) && now - ts(r.last) < day).length, week = rows.filter(r => ts(r.last) && now - ts(r.last) < 7 * day).length, newW = rows.filter(r => ts(r.first) && now - ts(r.first) < 7 * day).length;
    const games = rows.reduce((s, r) => s + r.fw + r.fl + r.vw + r.vl, 0);
    const DN = { easy: 'Facile', normal: 'Normale', hard: 'Difficile', expert: 'Campione', master: 'Esperto ☠', amico: 'Contro amico', online: 'Online' };
    const SORT = { last: ['Ultimo accesso', r => ts(r.last) ? ts(r.last).getTime() : 0], fw: ['Vittorie lotta', r => r.fw], rw: ['Round vinti', r => r.rw], vw: ['Vittorie volley', r => r.vw], vlv: ['Livello volley', r => r.vlv * 1e6 + r.vxp], arc: ['Punteggio arcade', r => r.arc], med: ['Medaglie', r => r.med], wk: ['Punti settimana', r => r.wk], n: ['Accessi', r => r.n || 0] };
    const pct = (w, l) => w + l ? Math.round(w / (w + l) * 100) + '%' : '—';
    const det = r => { const d = r.R.d || {}; const byD = Object.keys(DN).filter(k => d[k]).map(k => `<b>${DN[k]}</b>: lotta ${d[k].fw || 0}V ${d[k].fl || 0}P · volley ${d[k].vw || 0}V ${d[k].vl || 0}P`).join('<br>') || 'Nessuna partita registrata ancora';
      const c = typeof CHARS !== 'undefined' && CHARS.find(x => x.id === r.fav);
      return `<td colspan="10" class="adm-det">📧 ${escH(r.email || '—')} · accessi ${r.n || 1} · iscritto ${fmt(r.first)}<br>⭐ preferito: ${escH(c ? c.name : '—')} · lottatori usati: ${r.chars} · finali storia: ${r.story} · sopravvivenza: ${r.surv} · Royal Rumble vinti: ${r.rum}<br>🏐 punti fatti/subiti a volley: ${r.vpf} / ${r.vpa} · XP volley ${r.vxp}<br>🎚 <u>Per livello di difficoltà</u><br>${byD}</td>` };
    let key = 'last';
    const draw = () => {
      const q = ($('#adm-q') && $('#adm-q').value || '').toLowerCase(), f = SORT[key][1];
      const L = rows.filter(r => ((r.name || '') + ' ' + (r.email || '')).toLowerCase().includes(q)).sort((a, b) => f(b) - f(a));
      $('#adm-tb').innerHTML = L.map((r, i) => `<tr class="adm-r" data-i="${rows.indexOf(r)}"><td>${i + 1}</td><td><b>${escH(r.name || '—')}</b></td><td>${r.fw}-${r.fl} <small>${pct(r.fw, r.fl)}</small></td><td>${r.rw}-${r.rl}</td><td>${r.vw}-${r.vl} <small>${pct(r.vw, r.vl)}</small></td><td>LV ${r.vlv}</td><td>${r.arc}</td><td>${r.med}</td><td>${r.wk}</td><td>${fmt(r.last)}</td></tr>`).join('');
      b.querySelectorAll('.adm-r').forEach(tr => tr.onclick = () => { const nx = tr.nextElementSibling; if (nx && nx.classList.contains('adm-x')) return nx.remove(); const x = document.createElement('tr'); x.className = 'adm-x'; x.innerHTML = det(rows[+tr.dataset.i]); tr.after(x) });
    };
    b.innerHTML = `<div class="adm-k"><div><b>${rows.length}</b>iscritti</div><div><b>${today}</b>attivi oggi</div><div><b>${week}</b>attivi 7 giorni</div><div><b>${newW}</b>nuovi 7 giorni</div><div><b>${games}</b>partite registrate</div></div>
      <div class="adm-bar"><input id="adm-q" placeholder="Cerca nome o email"><select id="adm-sort">${Object.keys(SORT).map(k => `<option value="${k}">Ordina: ${SORT[k][0]}</option>`).join('')}</select></div>
      <div class="adm-t"><table><thead><tr><th>#</th><th>Nome</th><th>Lotta V-P</th><th>Round V-P</th><th>Volley V-P</th><th>Volley</th><th>Arcade</th><th>Medaglie</th><th>Settimana</th><th>Ultimo accesso</th></tr></thead><tbody id="adm-tb"></tbody></table></div>
      <p class="net-p" style="font-size:12px;opacity:.75">Tocca un giocatore per vedere email, dettagli e risultati per livello di difficoltà. Vittorie, round e partite di volley si contano da oggi in poi (prima il gioco non li salvava); arcade, medaglie e livello volley ci sono già.</p>
      <div class="net-row"><button id="adm-csv">⬇ SCARICA EXCEL (CSV)</button><button id="adm-back">← PROFILO</button></div>`;
    $('#adm-q').oninput = draw; $('#adm-sort').onchange = e => { key = e.target.value; draw() }; draw();
    $('#adm-back').onclick = back;
    $('#adm-csv').onclick = () => {
      const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
      const csv = 'Nome;Email;Accessi;Iscritto;Ultimo accesso;Lotta vinte;Lotta perse;Round vinti;Round persi;Volley vinte;Volley perse;Punti volley fatti;Punti volley subiti;Livello volley;Arcade;Medaglie;Punti settimana;Login\n' +
        rows.map(r => [r.name, r.email, r.n || 1, fmt(r.first), fmt(r.last), r.fw, r.fl, r.rw, r.rl, r.vw, r.vl, r.vpf, r.vpa, r.vlv, r.arc, r.med, r.wk, r.provider].map(q).join(';')).join('\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' })); a.download = 'giocatori_kotc.csv'; a.click();
    };
  } catch (e) { b.innerHTML = '<p class="net-p">Non riesco a leggere i giocatori (' + escH(e.code || e.message) + ').</p><button id="adm-back">← PROFILO</button>'; $('#adm-back').onclick = back }
}
const escH = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// ---------- classifiche ----------
const LB = [['week', '👑 RE DELLA SETTIMANA'], ['arcade', 'PUNTEGGIO ARCADE'], ['surv', 'SOPRAVVIVENZA'], ['rumble', 'RUMBLE VINTI'], ['medals', 'MEDAGLIE'], ['volley', 'BEACH VOLLEY']];
async function leaderOpen(kind = 'week') {
  show('leader');
  $('#lb-tabs').innerHTML = LB.map(([k, n]) => `<button data-lb="${k}" class="${k === kind ? 'sel' : ''}">${n}</button>`).join('');
  $('#lb-tabs').querySelectorAll('button').forEach(b => b.onclick = () => leaderOpen(b.dataset.lb));
  const body = $('#lb-body');
  if (!ONLINE.on) { body.innerHTML = '<p class="net-p">Classifiche online non attive.</p>'; return }
  if (kind === 'volley' && !ONLINE.user) body.innerHTML = '';
  const note = kind === 'volley' && !ONLINE.user ? '<p class="net-p">Entra con 👤 ACCEDI dal menu principale per comparire in classifica.</p>' : '';
  body.innerHTML = '<p class="net-p">Carico…</p>';
  try {
    const wk = kind === 'week', base = wk ? weekIdx() * 1e6 : 0;
    const F = ONLINE.fb, q = F.query(F.collection(ONLINE.db, 'players'), F.orderBy(wk ? 'wscore' : kind, 'desc'), F.limit(50));
    let rows = (await F.getDocs(q)).docs.map(d => ({ id: d.id, ...d.data() }));
    if (wk) rows = rows.filter(r => r.wscore >= base && r.wscore < base + 1e6).map(r => ({ ...r, week: r.wscore - base }));
    rows = rows.filter(r => r.name && r[kind] > 0);
    if (wk) { const end = new Date((weekIdx() + 1) * 7 * 864e5 - 3 * 864e5), gg = Math.max(0, Math.ceil((end - Date.now()) / 864e5));
      setTimeout(() => body.insertAdjacentHTML('afterbegin', `<p class="net-p">Vittoria = 3 punti, sconfitta = 1. Chi è primo a fine settimana diventa <b>👑 RE DEL COURT</b> e appare nel menu di tutti per 7 giorni. Mancano <b>${gg} giorni</b>.</p>` + (KING.name ? `<p class="net-p">Re in carica: <b>${escH(KING.name)}</b></p>` : '')), 0) }
    if (!rows.length) { body.innerHTML = note + '<p class="net-p">Ancora nessuno in classifica: sii il primo!</p>'; return }
    body.innerHTML = note + '<ol class="lb">' + rows.map((r, i) => {
      const c = CHARS.find(x => x.id === (kind === 'arcade' && r.arcadeCid ? r.arcadeCid : r.fav)) || CHARS[0], me = ONLINE.user && r.id === ONLINE.user.uid;
      return `<li class="${me ? 'me' : ''}"><b>${i + 1}</b><img src="assets/chars/${c.id}/portrait.webp" alt=""><span>${escH(r.name)}${kind === 'volley' && r.volleyLvl ? ' <small>LV ' + Number(r.volleyLvl) + '</small>' : ''}</span><i>${Number(r[kind]).toLocaleString('it-IT')}${kind === 'volley' ? ' XP' : kind === 'week' ? ' pt' : ''}</i></li>`;
    }).join('') + '</ol>';
  } catch (e) { console.warn(e); body.innerHTML = '<p class="net-p">Non riesco a caricare la classifica. Controlla la connessione.</p>' }
}
