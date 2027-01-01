// ---------- SUPER SCENOGRAFICHE (stile Marvel vs Capcom) ----------
// sfondo che si colora durante la super, raggio a tutto schermo per le super a distanza,
// colpo finale con zoom e lampo, contatore colpi gigante
const HY = { k: 0, f: null, punch: 0, px: 0, py: 0, seen: new Set() };
function hyperWho() {
  if (G.freeze > 0 && G.freezeBy && !G.freezeAura) return G.freezeBy;
  for (const f of G.fighters) if (f.state === 'superRush' || (f.state === 'attack' && f.move && f.move.super)) return f;
  const p = G.proj && G.proj.find(p => p.super && p.owner); return p ? p.owner : null;
}
function hyperStep() {
  if (!G.fighters || !G.fighters.length) return;
  const f = hyperWho();
  if (f) { HY.f = f; HY.k = Math.min(1, HY.k + .12) } else HY.k = Math.max(0, HY.k - .06);
  if (HY.punch > 0) HY.punch--;
  // colpo finale: chi subisce la super vola via
  if (HY.f && HY.k > .3) for (const d of G.fighters) {
    if (d === HY.f) continue;
    const down = d.state === 'launched' || d.state === 'ko' || d.state === 'defeated';
    if (down && !d._hyDown) { HY.punch = 22; HY.px = d.x; HY.py = d.y - d.c.h * .5; G.shake = Math.max(G.shake, 16); G.flash = Math.max(G.flash || 0, 4);
      if (typeof sfx === 'function') { sfx('explode', .8, .8); sfx('crowd', 1.15, .5) } }
    d._hyDown = down;
  }
}
// sfondo del colore del lottatore con raggi che corrono verso l'avversario (dietro ai lottatori)
function drawHyperBack() {
  if (HY.k <= 0 || !HY.f) return;
  const f = HY.f, col = f.c.color || '#ffcf2e', k = HY.k, T = G.frame, dir = f.face || 1;
  ctx.save(); ctx.setTransform(RS, 0, 0, RS, RS * OX, 0);
  ctx.globalAlpha = .55 * k; ctx.fillStyle = '#05060c'; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = .55 * k; ctx.fillStyle = col; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = .7 * k; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = .55 * k; const g = ctx.createRadialGradient(sx(f.x), f.y - f.c.h * .5, 20, sx(f.x), f.y - f.c.h * .5, W * .9);
  g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(.22, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.75)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // linee di velocità orizzontali
  ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#fff'; ctx.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const y = (i * 53.7 + Math.sin(i) * 40) % H, len = 120 + (i * 37) % 260, sp = 26 + (i * 13) % 30;
    const x = (((i * 211 + T * sp * dir) % (W + 600)) + W + 600) % (W + 600) - 300;
    ctx.globalAlpha = (.12 + (i % 5) * .05) * k; ctx.lineWidth = 2 + (i % 3) * 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - dir * len, y); ctx.stroke();
  }
  // retino (puntini) da fumetto
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = .18 * k; ctx.fillStyle = '#000';
  for (let y = 10; y < H; y += 22) for (let x = (y / 22 % 2) * 11; x < W; x += 22) { const r = 2 + 4 * (y / H); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill() }
  ctx.restore();
}
// raggio gigante per le super a distanza: dal lottatore fino al proiettile, spesso e vibrante
function drawHyperBeams() {
  for (const p of G.proj || []) {
    if (!p.super || !p.owner || p.fx === 'none') continue;
    const o = p.owner, x0 = sx(p.bx != null ? p.bx : o.x + o.face * 110 * (o.sz || 1)), x1 = sx(p.x), y = p.y, col = o.c.color || '#ffcf2e';
    const age = p.t || 0, th = Math.min(1, age / 6) * p.size * 1.25 * (1 + Math.sin(G.frame * .9) * .07);
    if (Math.abs(x1 - x0) < 10) continue;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const band = (h, c, a) => { ctx.globalAlpha = a; ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x0, y - h * .35);
      const n = 18; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, j = Math.sin(i * 1.7 + G.frame * .8) * h * .08; ctx.lineTo(x, y - h / 2 + j) }
      for (let i = n; i >= 0; i--) { const x = x0 + (x1 - x0) * i / n, j = Math.cos(i * 1.3 + G.frame * .7) * h * .08; ctx.lineTo(x, y + h / 2 + j) }
      ctx.lineTo(x0, y + h * .35); ctx.closePath(); ctx.fill() };
    band(th * 1.5, col, .35); band(th, col, .8); band(th * .45, '#fff', .95);
    // anelli lungo il raggio
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    for (let i = 0; i < 5; i++) { const q = ((G.frame * .05 + i / 5) % 1), x = x0 + (x1 - x0) * q; ctx.globalAlpha = .5 * (1 - q); ctx.beginPath(); ctx.ellipse(x, y, th * .18, th * .75, 0, 0, 7); ctx.stroke() }
    ctx.restore();
  }
}
// lampo e zoom sul colpo finale
function hyperZoom() { return HY.punch > 0 ? { k: 1 + .16 * Math.min(1, HY.punch / 10), x: sx(HY.px), y: HY.py } : null }
function drawHyperFront() {
  if (HY.punch > 18) { ctx.save(); ctx.setTransform(RS, 0, 0, RS, RS * OX, 0); ctx.fillStyle = `rgba(255,255,255,${(HY.punch - 18) / 5})`; ctx.fillRect(0, 0, W, H); ctx.restore() }
}
