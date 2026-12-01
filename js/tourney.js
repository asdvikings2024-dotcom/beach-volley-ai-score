// ------------------------------------------------------------
//  TORNEO a eliminazione per 4 o 8 giocatori (umani o CPU),
//  a turno sullo stesso dispositivo, con tabellone.
// ------------------------------------------------------------
const TM = { size: 4, slots: [] };
function tmDefaultSlots(n) {
  const old = TM.slots;
  TM.slots = Array.from({ length: n }, (_, i) => old[i] || { name: i === 0 ? 'Giocatore 1' : 'CPU ' + (i + 1), ci: -1, human: i === 0 });
}
function tourneyOpen() { if (!TM.slots.length) tmDefaultSlots(TM.size); tmRenderSetup(); show('tourney-setup') }
function tmRenderSetup() {
  const opts = '<option value="-1">🎲 Casuale</option>' + CHARS.map((c, i) => `<option value="${i}">${c.name}</option>`).join('');
  const el = $('#tm-slots');
  el.innerHTML = TM.slots.map((s, i) => `<div class="tm-slot" style="--c:${s.ci >= 0 ? CHARS[s.ci].color : '#556'}">
    <span class="tm-n">${i + 1}</span>
    <input class="tm-name" data-i="${i}" maxlength="14" value="${s.name.replace(/"/g, '&quot;')}">
    <select class="tm-ci" data-i="${i}">${opts}</select>
    <button class="tm-h ${s.human ? 'on' : ''}" data-i="${i}">${s.human ? 'UMANO' : 'CPU'}</button></div>`).join('');
  el.querySelectorAll('.tm-ci').forEach(s => { s.value = TM.slots[+s.dataset.i].ci; s.onchange = () => { TM.slots[+s.dataset.i].ci = +s.value; tmRenderSetup() } });
  el.querySelectorAll('.tm-name').forEach(s => s.oninput = () => { TM.slots[+s.dataset.i].name = s.value || ('Giocatore ' + (+s.dataset.i + 1)) });
  el.querySelectorAll('.tm-h').forEach(b => b.onclick = () => {
    const s = TM.slots[+b.dataset.i]; s.human = !s.human;
    if (s.human && /^CPU/.test(s.name)) s.name = 'Giocatore ' + (+b.dataset.i + 1);
    if (!s.human && /^Giocatore/.test(s.name)) s.name = 'CPU ' + (+b.dataset.i + 1);
    sfx('menu_move', 1, .5); tmRenderSetup();
  });
  document.querySelectorAll('[data-tsize]').forEach(b => b.classList.toggle('sel', +b.dataset.tsize === TM.size));
}
function tourneyStart() {
  if (!TM.slots.some(s => s.human)) { toast('Serve almeno un giocatore UMANO'); return }
  const players = TM.slots.map(s => ({ name: s.name.trim() || 'Giocatore', human: s.human, ci: s.ci >= 0 ? s.ci : Math.floor(Math.random() * CHARS.length) }));
  // ordine casuale nel tabellone
  for (let i = players.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[players[i], players[j]] = [players[j], players[i]] }
  const rounds = []; let n = players.length / 2;
  rounds.push(Array.from({ length: n }, (_, i) => ({ a: 2 * i, b: 2 * i + 1, w: null })));
  while (n > 1) { n /= 2; rounds.push(Array.from({ length: n }, () => ({ a: null, b: null, w: null }))) }
  APP.tm = { players, rounds, champion: null };
  sfx('menu_ok', 1, .7); tmShowBracket();
}
function tmNext() {
  const T = APP.tm;
  for (let r = 0; r < T.rounds.length; r++) for (let i = 0; i < T.rounds[r].length; i++) {
    const m = T.rounds[r][i]; if (m.w == null && m.a != null && m.b != null) return { r, i, m };
  }
  return null;
}
const TM_ROUND = n => n === 1 ? 'FINALE' : n === 2 ? 'SEMIFINALI' : 'QUARTI';
function tmShowBracket() {
  const T = APP.tm, nx = tmNext();
  const cell = (pi, m) => {
    if (pi == null) return '<div class="tb-p empty">—</div>';
    const p = T.players[pi], c = CHARS[p.ci], cls = m.w == null ? '' : (m.w === pi ? 'win' : 'lose');
    return `<div class="tb-p ${cls}" style="--c:${c.color}"><img src="assets/chars/${c.id}/portrait.webp" alt=""><span><b>${p.name}</b><i>${c.name}${p.human ? '' : ' · CPU'}</i></span></div>`;
  };
  $('#tb-bracket').innerHTML = T.rounds.map((R, r) => `<div class="tb-col"><h3>${TM_ROUND(R.length)}</h3>${R.map((m, i) =>
    `<div class="tb-m ${nx && nx.r === r && nx.i === i ? 'next' : ''}">${cell(m.a, m)}${cell(m.b, m)}</div>`).join('')}</div>`).join('') +
    `<div class="tb-col champ"><h3>CAMPIONE</h3>${T.champion != null ? cell(T.champion, { w: T.champion }) : '<div class="tb-p empty">🏆</div>'}</div>`;
  const play = $('#tb-play'), sim = $('#tb-sim');
  if (T.champion != null) {
    const p = T.players[T.champion];
    $('#tb-next').innerHTML = `🏆 <b>${p.name}</b> vince il torneo con ${CHARS[p.ci].name}!`;
    play.textContent = 'NUOVO TORNEO'; play.onclick = () => { sfx('menu_ok', 1, .6); tourneyOpen() }; sim.style.display = 'none';
    sfx('victory', 1, .6); tmConfetti();
  } else {
    const A = T.players[nx.m.a], B = T.players[nx.m.b], both = !A.human && !B.human;
    $('#tb-next').innerHTML = `${TM_ROUND(T.rounds[nx.r].length)} · <b>${A.name}</b> (${CHARS[A.ci].name}) contro <b>${B.name}</b> (${CHARS[B.ci].name})` +
      (A.human && B.human ? '<br><small>Passatevi i comandi: G1 a sinistra, G2 a destra.</small>' : '');
    play.textContent = both ? 'GUARDA' : 'GIOCA'; play.onclick = () => tmPlay(nx);
    sim.style.display = both ? '' : 'none'; sim.onclick = () => { tmWinner(nx, Math.random() < .5 ? nx.m.a : nx.m.b); tmShowBracket() };
  }
  show('tourney'); setTimeout(() => play.focus(), 30);
}
function tmPlay(nx) {
  const T = APP.tm; let a = nx.m.a, b = nx.m.b;
  if (!T.players[a].human && T.players[b].human) [a, b] = [b, a]; // l'umano gioca a sinistra
  APP.tmMatch = { ...nx, slots: [a, b] };
  APP.mode = 'tourney'; APP.vsKind = null; APP.tagPicks = null;
  APP.arena = ARENAS[Math.floor(Math.random() * ARENAS.length)];
  APP.alt = [false, T.players[a].ci === T.players[b].ci];
  startMatch(T.players[a].ci, T.players[b].ci);
}
// dopo startMatch: chi è umano e chi CPU
function tmControls() {
  if (APP.mode !== 'tourney' || !APP.tmMatch) return;
  APP.tmMatch.slots.forEach((pi, side) => { G.fighters[side].control = APP.tm.players[pi].human ? 'human' : 'cpu' });
  $('#vs-ln').textContent = APP.tm.players[APP.tmMatch.slots[0]].name; $('#vs-rn').textContent = APP.tm.players[APP.tmMatch.slots[1]].name;
  $('#vs-info').textContent = 'TORNEO · ' + TM_ROUND(APP.tm.rounds[APP.tmMatch.r].length) + ' · ' + ARENA_NAMES[G.arena];
}
function tmBothHuman() { return APP.mode === 'tourney' && APP.tmMatch && APP.tmMatch.slots.every(pi => APP.tm.players[pi].human) }
function tmWinner(nx, pi) {
  const T = APP.tm; nx.m.w = pi;
  if (nx.r + 1 < T.rounds.length) { const M = T.rounds[nx.r + 1][Math.floor(nx.i / 2)]; if (nx.i % 2 === 0) M.a = pi; else M.b = pi }
  else { T.champion = pi; SAVE.tourneys = (SAVE.tourneys || 0) + 1; if (T.players[pi].human) SAVE.tourneyWins = (SAVE.tourneyWins || 0) + 1; saveGame(); medalScan() }
}
function tourneyResult(w) {
  const pi = APP.tmMatch.slots[w.side], p = APP.tm.players[pi]; tmWinner(APP.tmMatch, pi);
  const fin = APP.tm.champion != null;
  $('#res-title').textContent = p.name.toUpperCase() + (fin ? ' CAMPIONE!' : ' PASSA IL TURNO');
  return { sub: fin ? 'Ha vinto il torneo con ' + w.c.name + '!' : 'Con ' + w.c.name + '. Avanti il prossimo incontro.', btns: '<button data-act="tourney" class="primary">TABELLONE</button><button data-act="menu">MENU</button>' };
}
function tmConfetti() {
  const box = $('#tourney'); box.querySelectorAll('.confetto').forEach(e => e.remove());
  for (let i = 0; i < 80; i++) {
    const d = document.createElement('i'); d.className = 'confetto';
    d.style.cssText = `left:${Math.random() * 100}%;background:hsl(${Math.random() * 360},90%,60%);animation-delay:${Math.random() * 1.5}s;animation-duration:${2.5 + Math.random() * 2}s;transform:rotate(${Math.random() * 360}deg)`;
    box.appendChild(d);
  }
}
