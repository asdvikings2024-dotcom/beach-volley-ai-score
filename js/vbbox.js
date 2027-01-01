// ---------- MYSTERY BOX nel Beach Volley ----------
// Ogni tanto dal cielo scende una cassa col paracadute. Chi la tocca (giocatore o pallone) la apre:
// esce un imprevisto che cambia la partita per qualche secondo.
const MB_FX = [
  { id: 'vento', name: 'VENTO FORTE!', sub: 'il pallone vola via', col: '#9fe8ff', T: 720 },
  { id: 'gigante', name: 'PALLONE GIGANTE!', sub: 'enorme e lento', col: '#ffd23a', T: 720 },
  { id: 'luna', name: 'GRAVITÀ LUNARE!', sub: 'salti e palloni altissimi', col: '#c9b8ff', T: 720 },
  { id: 'pazzo', name: 'PALLONE IMPAZZITO!', sub: 'fa curve strane', col: '#ff7ad9', T: 600 },
  { id: 'mostri', name: 'RINFORZI! 4 CONTRO 2', sub: 'i mostri difendono la rete', col: '#3dff7a', T: 720 },
  { id: 'buio', name: 'BLACKOUT!', sub: 'si vede solo il pallone', col: '#ffffff', T: 540 },
  { id: 'fuoco', name: 'PALLA DI FUOCO!', sub: 'velocissima', col: '#ff5a1a', T: 600 },
];
const MB = { box: null, next: 900, fx: null, t: 0, team: -1, wind0: 0, blocks: 0 };
function mbReset() { MB.box = null; MB.fx = null; MB.next = 600 + Math.random() * 600; MB.blocks = 0 }
function mbOn() { return VB.on && !VB.net && !window.DIAG_NOBOX && APP.vbBoxes !== false }
function vbBoxStep() {
  if (!mbOn()) return;
  // effetto in corso
  if (MB.fx) {
    MB.t++; const b = VB.ball, live = b && !b.held && VB.phase === 'play';
    if (MB.fx.id === 'luna' && live) b.vy -= (b.g || VB_G) * .45;
    if (MB.fx.id === 'pazzo' && live) { b.vx += Math.sin(G.frame * .09) * .16; b.vy += Math.cos(G.frame * .07) * .05 }
    if (MB.fx.id === 'gigante' && live) b.vy -= (b.g || VB_G) * .25;
    if (MB.fx.id === 'fuoco' && live) { const s = Math.hypot(b.vx, b.vy); if (s > 4 && s < 22) { b.vx *= 1.012; b.vy *= 1.006 } b.hot = 1 }
    if (MB.fx.id === 'mostri' && live) {   // la squadra che ha aperto la cassa ha due mostri a muro
      const side = MB.team === 0 ? -1 : 1, crossing = Math.sign(b.x - VB_NET) === side && Math.abs(b.x - VB_NET) < 60 && Math.sign(b.vx) === side;
      if (crossing && b.y > FLOOR - 380 && MB.cool <= 0) { b.vx = -b.vx * .7; b.vy = -Math.abs(b.vy) * .4 - 5; b.x = VB_NET + side * 2; MB.cool = 30; MB.hitT = 14; G.shake = Math.max(G.shake, 10); sfx('heavy', 1, .8); if (typeof vbBanner === 'function' && MB.blocks++ < 1) vbBanner('MURO DEI MOSTRI!', '', 60, '#3dff7a') }
      MB.cool = (MB.cool || 0) - 1; if (MB.hitT > 0) MB.hitT--;
    }
    if (MB.t >= MB.fx.T) mbEnd();
  }
  // cassa
  if (!MB.box) {
    if ((VB.phase === 'play' || VB.phase === 'serve') && !MB.fx && --MB.next <= 0) {
      const side = Math.random() < .5 ? -1 : 1;
      MB.box = { x: VB_NET + side * (180 + Math.random() * 330), y: -80, vy: 0, st: 'fall', t: 0 };
      sfx('whoosh', .7, .6);
    }
    return;
  }
  const X = MB.box; X.t++;
  if (X.st === 'fall') { X.vy = Math.min(3.2, X.vy + .08); X.y += X.vy; X.x += (VB.wind || 0) * 30 * .3 + Math.sin(X.t * .05) * .6; if (X.y >= FLOOR - 4) { X.y = FLOOR - 4; X.st = 'land'; X.t = 0; G.shake = Math.max(G.shake, 5); if (typeof vbSand === 'function') vbSand(X.x, FLOOR, 14, .8, 0) } }
  // apertura: un giocatore la tocca, o il pallone la colpisce, o dopo 9 secondi a terra
  let opener = null;
  for (const p of VB.P) if (Math.abs(p.x - X.x) < 64 && p.y > X.y - 150 && (X.st === 'land' || Math.abs(p.y - p.c.h * .5 - X.y) < 120)) { opener = p; break }
  const b = VB.ball; const ballHit = b && !b.held && Math.abs(b.x - X.x) < 60 && Math.abs(b.y - (X.y - 30)) < 60;
  if (opener || ballHit || (X.st === 'land' && X.t > 540)) mbOpen(opener ? opener.team : ballHit && VB.lastHit ? VB.lastHit.team : (X.x < VB_NET ? 0 : 1));
}
function mbOpen(team) {
  const X = MB.box; MB.box = null; MB.next = 1300 + Math.random() * 900;
  let pool = MB_FX; if (VB.solo) pool = pool.filter(f => f.id !== 'mostri' || true);
  const fx = pool[Math.floor(Math.random() * pool.length)];
  MB.fx = fx; MB.t = 0; MB.team = team; MB.blocks = 0; MB.ox = X.x;
  if (fx.id === 'vento') { MB.wind0 = VB.wind || 0; VB.wind = (Math.random() < .5 ? -1 : 1) * (.05 + Math.random() * .02) }
  if (typeof vbBanner === 'function') vbBanner(fx.name, fx.id === 'mostri' ? (team === 0 ? 'per NOI' : 'per LORO') : fx.sub, 110, fx.col);
  G.flash = Math.max(G.flash || 0, 5); G.shake = Math.max(G.shake, 8);
  sfx('explode', 1.2, .6); if (typeof crowdHype === 'function') crowdHype(80);
  if (typeof vfxImpact === 'function') vfxImpact(X.x, X.y - 40, fx.col, 0, 10);
  MB.pop = { x: X.x, y: X.y, t: 0 };
}
function mbEnd() { if (MB.fx && MB.fx.id === 'vento') VB.wind = MB.wind0; MB.fx = null }
function vbBoxBallScale() { return MB.fx && MB.fx.id === 'gigante' ? 2.1 : 1 }
// disegno (coordinate del campo)
function vbBoxDraw() {
  if (!mbOn()) return;
  const X = MB.box;
  if (X) {
    ctx.save(); ctx.translate(X.x, X.y);
    const sw = X.st === 'land' ? Math.sin(X.t * .25) * .05 * Math.max(0, 1 - X.t / 60) : Math.sin(X.t * .06) * .12; ctx.rotate(sw);
    if (X.st === 'fall') {   // paracadute
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-28, -60); ctx.lineTo(-60, -150); ctx.moveTo(28, -60); ctx.lineTo(60, -150); ctx.moveTo(0, -60); ctx.lineTo(0, -160); ctx.stroke();
      const g = ctx.createLinearGradient(-80, -200, 80, -150); g.addColorStop(0, '#ff3355'); g.addColorStop(.5, '#ffd23a'); g.addColorStop(1, '#3d8bff');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -150, 84, 46, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#000'; ctx.lineWidth = 3; ctx.stroke();
    }
    const glow = .5 + .5 * Math.sin(G.frame * .2);
    ctx.shadowColor = '#ffd23a'; ctx.shadowBlur = 18 + glow * 14;
    ctx.fillStyle = '#7a3d12'; ctx.fillRect(-32, -62, 64, 62); ctx.shadowBlur = 0;
    ctx.fillStyle = '#a65a1e'; ctx.fillRect(-28, -58, 56, 54);
    ctx.strokeStyle = '#3a1a05'; ctx.lineWidth = 4; ctx.strokeRect(-32, -62, 64, 62); ctx.beginPath(); ctx.moveTo(-32, -62); ctx.lineTo(32, 0); ctx.moveTo(32, -62); ctx.lineTo(-32, 0); ctx.stroke();
    ctx.fillStyle = '#ffd23a'; ctx.strokeStyle = '#000'; ctx.lineWidth = 5; ctx.font = '900 44px "Arial Black",Arial'; ctx.textAlign = 'center'; ctx.strokeText('?', 0, -14); ctx.fillText('?', 0, -14);
    ctx.restore();
  }
  // mostri a muro (4 contro 2)
  if (MB.fx && MB.fx.id === 'mostri') {
    const team = MB.team, P = VB.P.filter(p => p.team === team), side = team === 0 ? -1 : 1, a = Math.min(1, MB.t / 12) * Math.min(1, (MB.fx.T - MB.t) / 20);
    P.forEach((p, i) => { ctx.save(); ctx.globalAlpha = .82 * a; const fr = MB.t < 12 ? 0 : MB.hitT > 0 ? 4 : MB.t > MB.fx.T - 14 ? 7 : 1;
      drawMonsterM(p.c.id, fr, VB_NET + side * (75 + i * 120), FLOOR + 20, H * .44, -side); ctx.restore() });
  }
  if (MB.pop) { const P = MB.pop; P.t++; if (P.t > 30) MB.pop = null; else { ctx.save(); ctx.globalAlpha = 1 - P.t / 30; ctx.strokeStyle = '#ffd23a'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(P.x, P.y - 30, 20 + P.t * 6, 0, 7); ctx.stroke(); ctx.restore() } }
}
// sopra a tutto: blackout e cronometro dell'imprevisto
function vbBoxOverlay() {
  if (!mbOn() || !MB.fx) return;
  if (MB.fx.id === 'buio') {
    const b = VB.ball, T = VB.camT || { k: 1, fx: W / 2, fy: H / 2 };
    const bx = b ? (b.x - T.fx) * T.k + W / 2 : W / 2, by = b ? (b.y - T.fy) * T.k + H / 2 : H / 2;
    const a = Math.min(1, MB.t / 15) * Math.min(1, (MB.fx.T - MB.t) / 20);
    ctx.save(); const g = ctx.createRadialGradient(bx, by, 40, bx, by, 300); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.35, `rgba(0,0,8,${.55 * a})`); g.addColorStop(1, `rgba(0,0,8,${.93 * a})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
  const k = 1 - MB.t / MB.fx.T, w = 220;
  ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(W / 2 - w / 2 - 4, 118, w + 8, 30);
  ctx.fillStyle = MB.fx.col; ctx.fillRect(W / 2 - w / 2, 136, w * k, 8);
  txt('❓ ' + MB.fx.name.replace('!', ''), W / 2, 130, 15, '#fff', 'center', 4); ctx.restore();
}
