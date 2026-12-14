// ---------- RE DEL COURT DELLA SETTIMANA ----------
// Punti settimanali: vittoria 3, sconfitta 1. Settimana = lunedì-domenica (ora italiana circa, UTC).
// Nel cloud: wscore = indice_settimana*1e6 + punti  (così l'ordinamento mette prima la settimana in corso)
//            wprev  = indice_settimana_precedente*1e6 + punti della settimana chiusa
function weekIdx(t = Date.now()) { return Math.floor((t / 864e5 + 3) / 7) } // 1/1/1970 era giovedì -> settimane da lunedì
function weekData() {
  const w = weekIdx(); SAVE.week = SAVE.week || { i: w, p: 0, prev: null };
  if (SAVE.week.i !== w) { SAVE.week = { i: w, p: 0, prev: SAVE.week.i === w - 1 ? { i: w - 1, p: SAVE.week.p } : null } }
  return SAVE.week;
}
function weekAdd(won) {
  if (typeof SAVE === 'undefined') return;
  const W = weekData(); W.p += won ? 3 : 1; saveGame();
  if (typeof onlinePush === 'function') onlinePush();
}
function weekStats() {
  const W = weekData(), o = { wscore: W.i * 1e6 + Math.min(W.p, 999999) };
  if (W.prev) o.wprev = W.prev.i * 1e6 + Math.min(W.prev.p, 999999);
  return o;
}
// chi è il re della settimana scorsa (visibile a tutti nel menu)
const KING = { name: '', cid: '', uid: '', t: 0 };
async function kingLoad() {
  if (!ONLINE.on || Date.now() - KING.t < 300000) return kingShow();
  KING.t = Date.now();
  try {
    const F = ONLINE.fb, last = weekIdx() - 1, lo = last * 1e6, hi = (last + 1) * 1e6, C = F.collection(ONLINE.db, 'players');
    const [a, b] = await Promise.all([
      F.getDocs(F.query(C, F.where('wscore', '<', hi), F.orderBy('wscore', 'desc'), F.limit(1))),
      F.getDocs(F.query(C, F.where('wprev', '<', hi), F.orderBy('wprev', 'desc'), F.limit(1)))]);
    let best = null;
    for (const [s, k] of [[a, 'wscore'], [b, 'wprev']]) for (const d of s.docs) { const r = d.data(), v = r[k]; if (v >= lo && v - lo > 0 && (!best || v - lo > best.p)) best = { p: v - lo, name: r.name, cid: r.fav, uid: d.id } }
    if (best) Object.assign(KING, best); else KING.name = '';
  } catch (e) { console.warn('re del court', e) }
  kingShow();
}
function kingShow() {
  let el = $('#king-week');
  if (!el) { const lg = $('#t-logo'); if (!lg) return; el = document.createElement('div'); el.id = 'king-week'; lg.appendChild(el); el.onclick = () => leaderOpen('week') }
  if (!KING.name) { el.style.display = 'none'; return }
  const me = ONLINE.user && ONLINE.user.uid === KING.uid;
  el.style.display = ''; el.className = me ? 'me' : '';
  el.innerHTML = `<span class="kw-c">👑</span> RE DEL COURT DELLA SETTIMANA: <b>${escH(KING.name)}</b> <small>${KING.p} pt</small>`;
  const t = $('#crown-tag'); if (t && me) t.style.display = '';
}
