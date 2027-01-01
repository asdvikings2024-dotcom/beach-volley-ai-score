// ------------------------------------------------------------
//  Replay del K.O.: il gioco ricorda gli ultimi fotogrammi e,
//  dopo il colpo decisivo, li rimostra al rallentatore con
//  bande nere, scritta REPLAY e inquadratura ravvicinata.
//  Durata fissa e decisa dalla simulazione: va bene anche online.
// ------------------------------------------------------------
const REC_MAX = 150;
function cloneF(f) {
  return { ...f, vis: { ...f.vis, trail: null }, afterimg: f.afterimg ? f.afterimg.slice() : [], cmd: f.cmd, target: null };
}
function recFrame() {
  if (G.rumble || G.training || APP.demo) return;
  G.recN = (G.recN || 0) + 1;
  const R = G.rec || (G.rec = []);
  R.push({ n: G.recN, fighters: G.fighters.map(cloneF), proj: G.proj.map(p => ({ ...p })), sparks: G.sparks.map(s => ({ ...s })),
    texts: G.texts.map(t => ({ ...t })), cam: { ...G.cam }, frame: G.frame });
  if (R.length > REC_MAX) R.shift();
}
function replayOnKO() { G.koN = G.recN || 0 }
function replayReset() { G.rec = []; G.recN = 0; G.koN = null; G.replay = null }
// chiamata dalla fase K.O.: parte dopo che il corpo è volato via
function replayMaybeStart() {
  if (G.koN == null || G.replay || G.rumble || G.training || APP.demo) return;
  const fr = (G.rec || []).filter(s => s.n >= G.koN - 70 && s.n <= G.koN + 34);
  if (fr.length < 30) return;
  const koI = Math.max(0, fr.findIndex(s => s.n >= G.koN));
  const sched = [];
  fr.forEach((s, i) => { const near = Math.abs(i - koI) < 7; for (let k = 0; k < (near ? 5 : 2); k++)sched.push(i) });
  const loserSide = fr[koI].fighters.findIndex(f => f.hp <= 0);
  G.replay = { fr, koI, sched, t: 0, len: sched.length, loser: Math.max(0, loserSide), played: false };
  G.koN = null;
}
// un passo di simulazione durante il replay: il resto del gioco è fermo
function replayStep() {
  G.replay.t++;
  vfxStep(); crowdStep();
  if (G.replay.t >= G.replay.len) { G.replay = null; vfxReset() }
}
function replaySkip() { if (G.replay && !(typeof NET !== 'undefined' && NET.on)) G.replay.t = G.replay.len - 1 }
// render: sostituisce per un attimo lo stato con il fotogramma registrato
function replayFrame() {
  const R = G.replay; if (!R) return null;
  const i = R.sched[Math.min(R.len - 1, R.t)], s = R.fr[i];
  if (i >= R.koI && !R.played) {
    R.played = true; sfx('ko', .8, 1); sfx('crowd', .9, .6);
    const l = s.fighters[R.loser]; if (l) vfxImpact(l.x, l.y - l.c.h * .55, '#ff3355', l.z, 12);
  }
  return s;
}
function withReplay(fn) {
  const s = replayFrame(); if (!s) return fn();
  const keep = { fighters: G.fighters, proj: G.proj, sparks: G.sparks, texts: G.texts, cam: G.cam, frame: G.frame, shake: G.shake, flash: G.flash, freeze: G.freeze, slowmo: G.slowmo };
  G.fighters = s.fighters; G.proj = s.proj; G.sparks = s.sparks; G.texts = s.texts; G.cam = s.cam; G.frame = s.frame; G.shake = 0; G.flash = 0; G.freeze = 0; G.slowmo = 0;
  try { fn() } finally { Object.assign(G, keep) }
}
// zoom dell'inquadratura durante il replay (verso chi cade)
function replayZoom() {
  const R = G.replay; if (!R) return null;
  const s = R.fr[R.sched[Math.min(R.len - 1, R.t)]], l = s.fighters[R.loser];
  return l ? { k: 1.35, x: l.x - s.cam.x, y: l.y - l.c.h * .45 } : null;
}
function drawReplayOverlay() {
  const R = G.replay; if (!R) return;
  const k = Math.min(1, R.t / 10, (R.len - R.t) / 10), bh = 70 * k;
  ctx.save();
  ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = 'rgba(128,128,128,.45)'; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, bh); ctx.fillRect(0, H - bh, W, bh);
  if (k > .5) {
    if (G.frame % 40 < 26) { ctx.fillStyle = '#ff2a3d'; ctx.beginPath(); ctx.arc(46, 36, 10, 0, 7); ctx.fill() }
    txt('REPLAY', 66, 48, 34, '#fff', 'left', 5);
    const slow = Math.abs(R.sched[Math.min(R.len - 1, R.t)] - R.koI) < 7;
    txt(slow ? '× 0.2' : '× 0.5', W - 40, 48, 24, '#ffcf2e', 'right', 4);
    if (!(typeof NET !== 'undefined' && NET.on)) txt('tocca o premi un tasto per saltare', W - 40, H - 26, 16, '#aab4c8', 'right', 3);
  }
  ctx.restore();
}
