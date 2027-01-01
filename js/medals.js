// ------------------------------------------------------------
//  MEDAGLIE e SBLOCCHI
//  Ogni medaglia si conquista una volta e resta salvata.
//  Ogni tot medaglie si sblocca un premio.
// ------------------------------------------------------------
const MEDALS = [
  { id: 'win1', ico: '🥊', name: 'Prima vittoria', desc: 'Vinci un incontro.' },
  { id: 'perfect', ico: '💎', name: 'Perfetto', desc: 'Vinci un round senza subire danni.' },
  { id: 'combo10', ico: '🔥', name: 'Combo da 10', desc: 'Metti a segno una combo da 10 colpi.' },
  { id: 'superko', ico: '💥', name: 'Finale col botto', desc: 'Metti K.O. l’avversario con una super.' },
  { id: 'counter10', ico: '⚡', name: 'Contropiede', desc: 'Fai 10 COUNTER in totale.' },
  { id: 'laststand', ico: '🆘', name: 'Ultima spiaggia', desc: 'Vinci dopo essere entrato in ULTIMA SPIAGGIA.' },
  { id: 'story1', ico: '📖', name: 'Prima storia', desc: 'Finisci la Storia (Arcade) con un lottatore.' },
  { id: 'story5', ico: '📚', name: 'Cantastorie', desc: 'Finisci la Storia con 5 lottatori diversi.' },
  { id: 'shadow', ico: '🌑', name: 'Ombra battuta', desc: 'Sconfiggi l’Ombra del Court.' },
  { id: 'rumble', ico: '🤼', name: 'Re del ring', desc: 'Vinci un Royal Rumble.' },
  { id: 'elim3', ico: '🧹', name: 'Spazzaring', desc: 'Elimina 3 lottatori nello stesso Rumble.' },
  { id: 'tag', ico: '🤝', name: 'Gioco di squadra', desc: 'Vinci un incontro di tag team.' },
  { id: 'assist5', ico: '📣', name: 'Chiama il compagno', desc: 'Colpisci 5 volte con l’AIUTO del compagno.' },
  { id: 'tourney', ico: '🏆', name: 'Campione', desc: 'Vinci un torneo.' },
  { id: 'surv10', ico: '🛡️', name: 'Instancabile', desc: 'Batti 10 avversari in Sopravvivenza.' },
  { id: 'trials', ico: '🎓', name: 'Maestro', desc: 'Completa tutte le prove combo di un lottatore.' },
  { id: 'all13', ico: '🎭', name: 'Tutti in campo', desc: 'Gioca almeno una volta con tutti i 13 lottatori.' },
  { id: 'online', ico: '📱', name: 'Sfida a distanza', desc: 'Vinci una sfida tra due telefoni.' },
];
const REWARDS = [
  { n: 3, key: 'allAlt', name: 'COLORE 2 per tutti i lottatori' },
  { n: 6, key: 'arenaRing', name: 'Arena PALAZZETTO negli incontri normali' },
  { n: 10, key: 'shadowPal', name: 'Colore OMBRA per tutti i lottatori' },
  { n: 15, key: 'crown', name: 'Titolo RE DEL COURT nel menu' },
];
SAVE.medals = SAVE.medals || {}; SAVE.stats = SAVE.stats || {}; SAVE.played = SAVE.played || {};
const medalCount = () => MEDALS.filter(m => SAVE.medals[m.id]).length;
const MQ = { q: [], busy: false };
function medalGive(id) {
  if (SAVE.medals[id] || APP.demo) return;
  const m = MEDALS.find(x => x.id === id); if (!m) return;
  SAVE.medals[id] = Date.now();
  const before = REWARDS.filter(r => SAVE[r.key]).length;
  for (const r of REWARDS) if (medalCount() >= r.n) SAVE[r.key] = true;
  saveGame();
  MQ.q.push({ ico: m.ico, t: 'MEDAGLIA: ' + m.name.toUpperCase(), s: m.desc });
  REWARDS.filter(r => SAVE[r.key]).slice(before).forEach(r => MQ.q.push({ ico: '🎁', t: 'SBLOCCATO!', s: r.name }));
  medalPop(); medalTitle(); if (typeof arenaUnlockSync === 'function') arenaUnlockSync();
}
function medalPop() {
  if (MQ.busy || !MQ.q.length) return; MQ.busy = true;
  const it = MQ.q.shift(); let el = $('#medal-pop');
  if (!el) { el = document.createElement('div'); el.id = 'medal-pop'; document.body.appendChild(el) }
  el.innerHTML = `<span class="mi">${it.ico}</span><span><b>${it.t}</b><i>${it.s}</i></span>`;
  el.classList.add('on'); sfx('menu_ok', .8, .7); sfx('crowd', 1.2, .25);
  setTimeout(() => { el.classList.remove('on'); setTimeout(() => { MQ.busy = false; medalPop() }, 400) }, 3200);
}
// controlli sui dati salvati (storia, record...)
function medalScan() {
  if (Object.keys(SAVE.story || {}).filter(k => SAVE.story[k]).length >= 1) medalGive('story1');
  if (Object.keys(SAVE.story || {}).filter(k => SAVE.story[k]).length >= 5) medalGive('story5');
  if (SAVE.secret) medalGive('shadow');
  if (Object.values(SAVE.surv || {}).some(v => v >= 10)) medalGive('surv10');
  if (Object.values(SAVE.trials || {}).some(t => t && t.filter(Boolean).length >= 5)) medalGive('trials');
  if (Object.values(SAVE.rumble || {}).some(r => r.wins > 0)) medalGive('rumble');
  if ((SAVE.tourneyWins || 0) > 0) medalGive('tourney');
  if (CHARS.every(c => SAVE.played[c.id])) medalGive('all13');
}
// ---- sfida del giorno della lotta: cambia ogni giorno, +150 XP al lottatore usato ----
const F_DAILY = [['Vinci 2 incontri', 'win', 2], ['Fai una combo da 5 colpi', 'combo5', 1], ['Chiudi un round con un SUPER', 'superko', 1],
  ['Metti a segno 3 contro-colpi', 'counter', 3], ['Vinci un round senza farti toccare', 'perfect', 1], ['Metti a segno 3 TECNICHE', 'tech', 3], ['Vinci con il lottatore del giorno', 'winchar', 1]];
function fDaily() {
  const d = new Date().toISOString().slice(0, 10); let h = 7; for (const c of d) h = (h * 31 + c.charCodeAt(0)) % 9973;
  if (!SAVE.fDaily || SAVE.fDaily.date !== d) SAVE.fDaily = { date: d, i: h % F_DAILY.length, c: CHARS[(h >> 3) % CHARS.length].id, n: 0, done: false };
  return SAVE.fDaily;
}
const F_DAILY_HOW = { win: 'Vinci 2 incontri contro la CPU (Arcade o Versus).', combo5: 'Colpisci 5 volte di fila senza che l’altro si difenda: il contatore COLPI! arriva a 5.', superko: 'Quando la barra SUPER è piena, chiudi il round con la mossa SUPER.', counter: 'Colpisci l’avversario mentre sta attaccando: compare la scritta COUNTER!', perfect: 'Vinci un round senza perdere vita.', tech: 'Usa 3 mosse speciali (le trovi in COMANDI E MOSSE).', winchar: 'Scegli questo lottatore e vinci un incontro.' };
function fDailyName(D) { const t = F_DAILY[D.i]; return t[1] === 'winchar' ? 'Vinci con ' + (CHARS.find(c => c.id === D.c) || { name: '?' }).name : t[0] }
function fDailyAdd(kind, n, cid) {
  if (APP.demo || G.training) return; const D = fDaily(), t = F_DAILY[D.i]; if (D.done || t[1] !== kind) return;
  D.n += n || 1; if (D.n >= t[2]) { D.done = true; if (cid) charXP(cid, 150); setTimeout(() => { toast('✔ SFIDA DEL GIORNO COMPLETATA! +150 XP', 3000); sfx('super', 1.2, .6) }, 900) }
  try { saveGame() } catch (e) {} medalTitle();
}
// eventi della partita (chiamata da handleEvents)
function medalEvent(e) {
  if (APP.demo || G.training) return;
  const human = side => { const f = G.fighters.find(x => x.side === side); return f && f.control === 'human' && (!(typeof NET !== 'undefined' && NET.on) || side === NET.side) };
  if (e.type === 'combo' && e.n >= 10 && human(e.who)) medalGive('combo10');
  const me = side => { const f = G.fighters.find(x => x.side === side); return f && f.c.id };
  if (e.type === 'combo' && e.n === 5 && human(e.who)) fDailyAdd('combo5', 1, me(e.who));
  if (e.type === 'hit' && human(e.who) && e.counter) fDailyAdd('counter', 1, me(e.who));
  if (e.type === 'hit' && human(e.who) && /^t[AB]$/.test(e.key || '')) fDailyAdd('tech', 1, me(e.who));
  if (e.type === 'ko' && e.winner && human(e.winner.side)) { if (e.super) fDailyAdd('superko', 1, e.winner.c.id); if (e.winner.hp >= e.winner.c.hp && !G.rumble) fDailyAdd('perfect', 1, e.winner.c.id) }
  if (e.type === 'hit' && human(e.who)) {
    if (e.counter) { SAVE.stats.counters = (SAVE.stats.counters || 0) + 1; if (SAVE.stats.counters >= 10) medalGive('counter10'); else saveGame() }
    if (e.assist) { SAVE.stats.assists = (SAVE.stats.assists || 0) + 1; if (SAVE.stats.assists >= 5) medalGive('assist5'); else saveGame() }
  }
  if (e.type === 'ko' && !G.training && !APP.demo) { if (e.winner && human(e.winner.side)) charXP(e.winner.c.id, 60); if (e.loser && human(e.loser.side)) charXP(e.loser.c.id, 25) }
  if (e.type === 'ko' && e.winner && !G.rumble) { const loser = G.fighters.find(x => x.side !== e.winner.side); if (human(e.winner.side)) recAdd('rw'); else if (loser && human(loser.side)) recAdd('rl') }
  if (e.type === 'ko' && e.winner && human(e.winner.side)) {
    if (e.super) medalGive('superko');
    if (e.winner.hp >= e.winner.c.hp && !G.rumble) medalGive('perfect');
  }
}
// registro risultati (lo vede l'amministratore): vinte/perse per difficoltà, round, beach volley
function recAdd(k, n, diff) { const R = SAVE.rec = SAVE.rec || { d: {} }; R.d = R.d || {}; R[k] = (R[k] || 0) + (n || 1);
  if (diff) { const D = R.d[diff] = R.d[diff] || {}; D[k] = (D[k] || 0) + (n || 1) } R.last = Date.now() }
function medalMatchEnd(w) {
  if (APP.demo || G.training || !w) return;
  { const N = typeof NET !== 'undefined' && NET.on, hs = G.fighters.filter(f => f.control === 'human' && (!N || f.side === NET.side));
    if (hs.length === 1 && typeof weekAdd === 'function') weekAdd(w === hs[0]);
    if (hs.length === 1) { const vsCpu = G.fighters.some(f => f.control !== 'human'), dk = N ? 'online' : vsCpu ? (G.difficulty || APP.diff || 'normal') : 'amico';
      recAdd(w === hs[0] || (G.tag && w.side === hs[0].side) ? 'fw' : 'fl', 1, dk); recAdd('m_' + (APP.mode || 'versus'), 1) } }
  const human = w.control === 'human' && (!(typeof NET !== 'undefined' && NET.on) || w.side === NET.side);
  if (human) {
    medalGive('win1'); fDailyAdd('win', 1, w.c.id); if (w.c.id === fDaily().c) fDailyAdd('winchar', 1, w.c.id);
    if (w.lastStand) medalGive('laststand');
    if (G.tag) medalGive('tag');
    if (typeof NET !== 'undefined' && NET.on) medalGive('online');
  }
  medalScan();
}
function medalPlayed() { for (const f of G.fighters) if (f.control === 'human') SAVE.played[f.c.id] = true; saveGame() }
// colori disponibili per un lottatore (normale, 2, ombra)
// divise alternative: si sbloccano salendo di livello con quel lottatore (stesso vestito, nuovi colori; la pelle resta com'è)
const DIVISE = [['TRAMONTO', 2, 'h40'], ['OCEANO', 3, 'h180'], ['GIUNGLA', 4, 'h100'], ['VIOLA', 5, 'h260'], ['ORO', 7, 'gold']];
function palOptions(id) { const o = [false], lv = charLevel(id); for (const d of DIVISE) if (lv >= d[1]) o.push(d[2]); if (SAVE.alt[id] || SAVE.allAlt) o.push('alt'); if (SAVE.shadowPal) o.push('shadow'); return o }
function palNextLock(id) { const lv = charLevel(id); return DIVISE.find(d => d[1] > lv) || null }
const PAL_FILTER = { alt: 'hue-rotate(150deg)', shadow: 'brightness(.45) saturate(2.4) hue-rotate(230deg) contrast(1.3)' };
const PAL_NAME = { false: 'ORIGINALE', alt: 'COLORE 2', shadow: 'OMBRA', h40: 'TRAMONTO', h180: 'OCEANO', h100: 'GIUNGLA', h260: 'VIOLA', gold: 'ORO' };
// immagine (ritratto, scheda) con i colori della divisa: stessa ricolorazione dei lottatori in gioco
const PAL_SRC = {};
function palApply(img, src, pal) {
  if (!img) return; img.style.filter = '';
  if (!pal || typeof palImg !== 'function') { if (img.getAttribute('src') !== src) img.src = src; return }
  const k = src + '|' + pal; img.dataset.palKey = k;
  if (PAL_SRC[k]) { img.src = PAL_SRC[k]; return }
  if (img.getAttribute('src') !== src) img.src = src;
  const im = new Image(); im.onload = () => { try { const c = palImg(im, pal); PAL_SRC[k] = c.toDataURL ? c.toDataURL('image/webp', .9) : src } catch (e) { PAL_SRC[k] = src } if (img.dataset.palKey === k) img.src = PAL_SRC[k] }; im.src = src
}
function medalTitle() {
  const t = $('#crown-tag'); if (t) t.style.display = SAVE.crown ? '' : 'none';
  const fd = $('#f-daily'); if (fd && typeof CHARS !== 'undefined') { const D = fDaily(), t = F_DAILY[D.i]; fd.className = D.done ? 'ok' : ''; const n = Math.min(D.n, t[2]); fd.innerHTML = '<div class="fd-h">🔥 SFIDA DEL GIORNO <span>' + (D.done ? '✔ FATTA' : '+150 XP') + '</span></div><div class="fd-t">' + fDailyName(D) + '</div><div class="fd-d">' + (F_DAILY_HOW[t[1]] || '') + '</div><div class="fd-bar"><i style="width:' + (n / t[2] * 100) + '%"></i><b>' + n + ' / ' + t[2] + '</b></div>' }
  if (typeof kingLoad === 'function') kingLoad();
  const b = $('#b-medals'); if (b) b.textContent = '🏅 MEDAGLIE ' + medalCount() + '/' + MEDALS.length;
}
function showMedals() {
  const n = medalCount();
  $('#md-body').innerHTML = `<div class="md-prog"><b>${n} / ${MEDALS.length}</b><div><i style="width:${n / MEDALS.length * 100}%"></i></div></div>
    <div class="md-rew">${REWARDS.map(r => `<span class="${SAVE[r.key] ? 'on' : ''}">${SAVE[r.key] ? '🎁' : '🔒'} ${r.n} medaglie · ${r.name}</span>`).join('')}</div>
    <div class="md-grid">${MEDALS.map(m => `<div class="md ${SAVE.medals[m.id] ? 'on' : ''}"><span class="mi">${SAVE.medals[m.id] ? m.ico : '🔒'}</span><b>${m.name}</b><i>${m.desc}</i></div>`).join('')}</div>`;
  show('medals');
}

// ---- livelli dei personaggi: crescono giocando (lotta e beach volley) ----
const CH_MAX = 10;
function chNeed(l) { return 120 + l * 80 }
function charRec(id) { SAVE.chLvl = SAVE.chLvl || {}; return SAVE.chLvl[id] = SAVE.chLvl[id] || { xp: 0, lvl: 1 } }
function charLevel(id) { return (SAVE.chLvl && SAVE.chLvl[id] && SAVE.chLvl[id].lvl) || 1 }
function charXP(id, n) {
  const R = charRec(id); if (R.lvl >= CH_MAX) return; R.xp += n; let up = false;
  while (R.lvl < CH_MAX && R.xp >= chNeed(R.lvl)) { R.xp -= chNeed(R.lvl); R.lvl++; up = true }
  if (up) { const c = CHARS.find(x => x.id === id), dv = DIVISE.find(d => d[1] === R.lvl); setTimeout(() => { toast((c ? c.name : id) + ' SALE AL LIVELLO ' + R.lvl + '!' + (R.lvl === CH_MAX ? ' MASSIMO!' : '') + (dv ? ' · NUOVA DIVISA: ' + dv[0] : ''), 3200); sfx('super', 1.3, .5) }, 600) }
  try { saveGame() } catch (e) {}
}
