// ------------------------------------------------------------
//  MOSTRO AIUTANTE: una barra propria che si riempie combattendo;
//  quando e' piena il tasto MOSTRO (Q / , / tasto a schermo) richiama
//  il mostro del lottatore, che compare alle sue spalle e si lancia
//  sull'avversario. Parabile (colpo medio). Non nelle partite a squadre.
// ------------------------------------------------------------
const ASSIST_MAX = 1000, ASSIST_T = 58;
function assistOn() { return !G.tag && !G.rumble && G.fighters.length === 2 && !(typeof VB !== 'undefined' && VB.on) }
function assistReset() { G.assists = []; for (const f of G.fighters || []) f.assistBar = f.assistBar ?? 0 }
function assistCharge(f, n) { if (!assistOn() || !f) return; f.assistBar = Math.min(ASSIST_MAX, (f.assistBar || 0) + n) }
// chiamata dal motore a ogni passo
function assistStep() {
  if (!assistOn()) return;
  G.assists = G.assists || [];
  const live = G.phase === 'fight' && G.hitstop === 0 && G.freeze === 0;
  for (const f of G.fighters) {
    if (f.assistBar == null) f.assistBar = 0;
    if (f._ahp != null && f.hp < f._ahp) { const d = f._ahp - f.hp; f.assistBar = Math.min(ASSIST_MAX, f.assistBar + d * .9); const o2 = G.fighters.find(x => x !== f); if (o2) o2.assistBar = Math.min(ASSIST_MAX, (o2.assistBar || 0) + d * .35) }
    f._ahp = f.hp;
    if (live && !G.training) f.assistBar = Math.min(ASSIST_MAX, f.assistBar + 1.1);
    if (G.training) f.assistBar = ASSIST_MAX;
    const o = f.target || G.fighters.find(x => x !== f);
    const free = !['hit', 'launched', 'knockdown', 'ko', 'grabbed', 'wakeup', 'defeated'].includes(f.state);
    let want = f.cmd && f.cmd.press && f.cmd.press.AS === 6;
    if (f.control === 'cpu' && f.assistBar >= ASSIST_MAX && o && Math.abs(o.x - f.x) < 520 && (G.frame + f.side * 37) % 90 === 0) want = true;
    if (live && want && f.assistBar >= ASSIST_MAX && free && o && !G.assists.some(a => a.owner === f)) {
      f.assistBar = 0;
      G.assists.push({ owner: f, tgt: o, t: 0, x: f.x - f.face * 90, face: f.face, z: f.z || 0, hit: false, x0: f.x - f.face * 90 });
      emit('sfx', { name: 'super', rate: 1.25, vol: .7 }); G.flash = Math.max(G.flash, 4);
      if (typeof emit === 'function') emit('assist', { who: f.side, id: f.c.id });
    }
  }
  for (const a of G.assists) {
    if (G.hitstop > 0 || G.freeze > 0) continue;
    a.t++;
    const o = a.tgt;
    // 0-18 sorge alle spalle, 18-32 si lancia, 32-58 torna e svanisce
    if (a.t < 18) a.x = a.x0;
    else if (a.t < 32) { const k = (a.t - 18) / 14; a.x = a.x0 + ((o.x - a.face * 60) - a.x0) * (k * k * (3 - 2 * k)) }
    if (a.t === 28 && !a.hit && o && !o.out && !['ko', 'defeated'].includes(o.state) && Math.abs(o.x - a.x) < 190 && !o.invuln) {
      const hb = hurtboxes(o)[0];
      if (hb) {
        a.hit = true;
        const box = { x: a.x - 80, y: FLOOR - a.owner.c.h * .9, w: 160, h: a.owner.c.h * .8 };
        resolveHit(a.owner, o, { dmg: 75, hs: 16, bs: 14, level: 'mid', stop: 10, push: 18, special: true, heavy: true, sfx: 'heavy', knockdown: true, assist: true }, box, hb, null);
        G.shake = Math.max(G.shake, 14);
      }
    }
  }
  G.assists = G.assists.filter(a => a.t < ASSIST_T && G.phase !== 'menu');
}
// disegno: il mostro davanti ai lottatori
function drawAssists() {
  if (!G.assists || !G.assists.length || typeof drawMonster !== 'function') return;
  for (const a of G.assists) {
    const t = a.t, inK = Math.min(1, t / 10), outK = t > 44 ? Math.max(0, 1 - (t - 44) / 14) : 1;
    const pose = t < 10 ? 0 : t < 18 ? 1 : t < 24 ? 2 : t < 28 ? 3 : t < 38 ? 4 : t < 46 ? 1 : 7, h = a.owner.c.h * 1.2, lift = t >= 24 && t < 30 ? Math.sin((t - 24) / 6 * Math.PI) * 60 : 0;
    const x = sx(a.x), y = FLOOR + 30;
    ctx.save(); ctx.globalAlpha = .92 * inK * outK;
    // scia luminosa durante il lancio
    if (t >= 18 && t < 34) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .35 * outK; const g = ctx.createRadialGradient(x, y - h * .5, 10, x, y - h * .5, h * .7); g.addColorStop(0, a.owner.c.color); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - h, y - h * 1.2, h * 2, h * 1.4); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = .92 * inK * outK }
    drawMonsterM(a.owner.c.id, pose, x, y - lift, h, a.face);
    ctx.restore();
  }
}
// barretta MOSTRO sotto la barra DRIVE
function drawAssistBar(f) {
  if (!assistOn() || f.assistBar == null) return;
  const touch = document.body.classList.contains('touch'), left = f.side === 0, dw = touch ? 150 : 190, dh = 7, dy = (touch ? 166 : 120) + 18, dx = left ? 94 : W - 94 - dw;
  const k = f.assistBar / ASSIST_MAX, full = k >= 1;
  ctx.save(); ctx.fillStyle = 'rgba(5,8,16,.85)'; ctx.fillRect(dx - 2, dy - 2, dw + 4, dh + 4);
  ctx.fillStyle = full ? (G.frame % 30 < 15 ? '#fff1a8' : f.c.color) : '#7a5cff';
  left ? ctx.fillRect(dx, dy, dw * k, dh) : ctx.fillRect(dx + dw * (1 - k), dy, dw * k, dh);
  ctx.restore();
  txt(full ? 'MOSTRO PRONTO' : 'MOSTRO', left ? dx + dw + 8 : dx - 8, dy + 4, 12, full ? '#ffe16b' : '#b9a8ff', left ? 'left' : 'right', 3);
}

// ------------------------------------------------------------
//  ARENE VIVE: pallone da beach volley da calciare e onde che arrivano
// ------------------------------------------------------------
const BALL_ARENAS = []; // pallone tolto: poco realistico
const SAND_ARENAS = ['marconi', 'cascella', 'beach', 'silvi', 'moon', 'cerrano', 'shore', 'chiringuito', 'stadio'];
const WAVE_ARENAS = ['beach', 'moon', 'shore', 'cascella'];
const LIVE = { ball: null, wave: null, wet: 0, prints: [], grains: [], drops: [], kick: [] };
function liveOn() { return !G.rumble && !G.ring && G.fighters.length === 2 && !(typeof VB !== 'undefined' && VB.on) && !G.replay }
function liveReset() {
  LIVE.ball = liveOn() && BALL_ARENAS.includes(G.arena) ? { x: STAGE_W / 2 + ((G.round || 1) % 2 ? 140 : -140), y: FLOOR - 28, vx: 0, vy: 0, r: 26, rot: 0, by: null, cool: 0, sp: 0 } : null;
  if (typeof monM === 'function') for (const f of G.fighters) monM(f.c.id);
  LIVE.wave = null; LIVE.wet = 0; LIVE.next = 900; LIVE.prints = []; LIVE.drops = []; LIVE.kick = [];
  for (const f of G.fighters) { f._lpx = f.x; f._lhp = f.hp; f._lair = false }
}
function liveStep() {
  if (!liveOn()) return;
  if (G.hitstop > 0 || G.freeze > 0) return;
  const b = LIVE.ball;
  if (b) {
    b.vy += .55; b.x += b.vx; b.y += b.vy; b.rot += b.vx / b.r; if (b.cool > 0) b.cool--;
    if (b.y > FLOOR - b.r) { b.y = FLOOR - b.r; if (Math.abs(b.vy) > 3) { b.vy *= -.55; emit('sfx', { name: 'land', rate: 1.6, vol: .25 }) } else b.vy = 0; b.vx *= .92 }
    if (b.x < b.r + 10) { b.x = b.r + 10; b.vx = Math.abs(b.vx) * .7 } if (b.x > STAGE_W - b.r - 10) { b.x = STAGE_W - b.r - 10; b.vx = -Math.abs(b.vx) * .7 }
    b.sp = Math.hypot(b.vx, b.vy);
    for (const f of G.fighters) {
      if (f.out) continue;
      const ball = { x: b.x - b.r, y: b.y - b.r, w: b.r * 2, h: b.r * 2 };
      // calcio o pugno: il pallone parte
      const ab = activeBox(f);
      if (ab && b.cool <= 0 && ab.x <= ball.x + ball.w + 20 && ab.x + ab.w >= ball.x - 20 && b.y > ab.y - 40) {   // basta che il colpo passi sopra al pallone
        const hv = f.move && (f.move.heavy || f.move.special) ? 1.45 : 1;
        b.vx = f.face * 15 * hv; b.vy = (f.move && f.move.level === 'low' ? -6 : -10) * hv; b.by = f; b.cool = 12;
        emit('sfx', { name: 'glove', rate: 1.5, vol: .6 }); if (typeof addSpark === 'function') addSpark(b.x, b.y, 'light');
        continue;
      }
      // pallone veloce che colpisce l'avversario di chi l'ha calciato
      if (b.by && f !== b.by && b.sp > 9 && b.cool <= 6 && !f.invuln && !['ko', 'defeated', 'knockdown'].includes(f.state)) {
        const hb = hurtboxes(f).find(h => overlap(ball, h));
        if (hb) { resolveHit(b.by, f, { dmg: 34, hs: 10, bs: 8, level: 'mid', stop: 7, push: 10, sfx: 'glove', ball: true }, ball, hb, null);
          b.vx = -b.vx * .45; b.vy = -7; b.by = null; b.cool = 14; continue }
      }
      // camminandoci contro lo spinge piano
      if (b.y > FLOOR - b.r - 30 && Math.abs(f.x - b.x) < 46 + b.r && b.sp < 6) { b.vx += Math.sign(b.x - f.x || 1) * 1.6; b.vy = Math.min(b.vy, -2) }
    }
    b.sp = Math.hypot(b.vx, b.vy); if (b.sp < 2) b.by = null;
  }
  if (SAND_ARENAS.includes(G.arena)) sandStep();
  // onde: ogni tanto l'acqua arriva fino ai piedi e lascia la sabbia bagnata
  if (WAVE_ARENAS.includes(G.arena) && G.phase === 'fight') {
    if (!LIVE.wave && --LIVE.next <= 0) { LIVE.wave = { t: 0, life: 170 }; LIVE.next = 1100 + (G.frame % 7) * 90; emit('sfx', { name: 'whoosh', rate: .5, vol: .35 }) }
    if (LIVE.wave && ++LIVE.wave.t >= LIVE.wave.life) { LIVE.wave = null; LIVE.wet = 1 }
    if (LIVE.wet > 0) LIVE.wet = Math.max(0, LIVE.wet - .0025);
  }
}
// pavimento: sabbia bagnata e velo d'acqua (dietro ai lottatori)
function drawLiveBack() {
  if (!liveOn()) return;
  const wv = LIVE.wave;
  if (LIVE.wet > 0 || wv) {
    ctx.save(); const k = wv ? Math.min(1, wv.t / 40) : LIVE.wet;
    ctx.globalAlpha = .28 * k; ctx.fillStyle = '#5a3a1c'; ctx.fillRect(-80, FLOOR - 6, W + 160, H - FLOOR + 10); ctx.restore();
  }
  if (wv) {
    const p = wv.t / wv.life, reach = Math.sin(Math.min(1, p * 1.6) * Math.PI / 2) * (1 - Math.max(0, p - .6) / .4);
    const yTop = FLOOR - 10, yBot = yTop + 18 + reach * 70;
    ctx.save(); const g = ctx.createLinearGradient(0, yTop, 0, yBot); g.addColorStop(0, 'rgba(120,200,235,.0)'); g.addColorStop(.6, 'rgba(120,200,235,.35)'); g.addColorStop(1, 'rgba(255,255,255,.75)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-80, yTop);
    for (let x = -80; x <= W + 80; x += 40) ctx.lineTo(x, yBot + Math.sin(x * .02 + wv.t * .15) * 6);
    ctx.lineTo(W + 80, yTop); ctx.closePath(); ctx.fill();
    // schiuma
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3; ctx.beginPath();
    for (let x = -80; x <= W + 80; x += 40) { const y = yBot + Math.sin(x * .02 + wv.t * .15) * 6; x === -80 ? ctx.moveTo(x, y) : ctx.lineTo(x, y) } ctx.stroke(); ctx.restore();
  }
}
// pallone (davanti, insieme ai lottatori)
function drawLiveBall() {
  const b = LIVE.ball; if (!b || !liveOn()) return;
  const x = sx(b.x), y = b.y, r = b.r, hgt = Math.max(0, FLOOR - b.r - b.y);
  ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x, FLOOR + 2, r * (1 - Math.min(.5, hgt / 400)), r * .25, 0, 0, 7); ctx.fill();
  ctx.translate(x, y); ctx.rotate(b.rot);
  ctx.fillStyle = '#fbf6e8'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.clip();
  const cols = ['#ffcf2e', '#1f5fd6'];
  for (let i = 0; i < 3; i++) { ctx.rotate(Math.PI * 2 / 3); ctx.fillStyle = cols[i % 2]; ctx.beginPath(); ctx.ellipse(r * .55, 0, r * .75, r * .32, 0, 0, 7); ctx.fill() }
  ctx.restore();
  ctx.lineWidth = 2.5; ctx.strokeStyle = '#1b1b24'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(-r * .35, -r * .4, r * .25, 0, 7); ctx.fill();
  ctx.restore();
  if (b.sp > 9) { ctx.save(); ctx.globalAlpha = .35; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x - b.vx * i * 1.6, y - b.vy * i * 1.6 - 8 + i * 5); ctx.lineTo(x - b.vx * (i + 1) * 1.6, y - b.vy * (i + 1) * 1.6 - 8 + i * 5); ctx.stroke() } ctx.restore() }
}

// ---------- realismo sulla sabbia: impronte, sabbia sollevata, sabbia nel vento, sudore ----------
function sandStep() {
  const P = LIVE.prints, rnd = Math.random;
  for (const f of G.fighters) {
    if (f.out) continue;
    const onG = f.y >= FLOOR - 1, ft = f.c.w ? f.c.w * .18 : 16;
    if (f._lpx === undefined) { f._lpx = f.x; f._lhp = f.hp; f._lair = !onG }
    // impronte: un passo ogni ~34 px percorsi a terra
    if (onG && Math.abs(f.x - f._lpx) > 34) {
      const dir = Math.sign(f.x - f._lpx); f._lstep = !f._lstep;
      P.push({ x: f.x + (f._lstep ? -ft : ft) * .6, a: 1, d: dir, big: 0, wet: LIVE.wet > .2 || !!LIVE.wave });
      f._lpx = f.x;
      if (Math.abs(f.vx || 0) > 5 || f.state === 'dash') for (let i = 0; i < 4; i++) LIVE.kick.push({ x: f.x - dir * 20, y: FLOOR - 4, vx: -dir * (1 + rnd() * 3), vy: -1.5 - rnd() * 3, l: 30 + rnd() * 20, t: 0, s: 1 + rnd() * 2 });
    } else if (!onG) f._lpx = f.x;
    // atterraggio: due impronte affiancate e sbuffo di sabbia
    if (onG && f._lair) { P.push({ x: f.x - ft * .7, a: 1, d: f.face, big: 1 }); P.push({ x: f.x + ft * .7, a: 1, d: f.face, big: 1 });
      for (let i = 0; i < 10; i++) LIVE.kick.push({ x: f.x + (rnd() - .5) * 60, y: FLOOR - 2, vx: (rnd() - .5) * 6, vy: -1 - rnd() * 3.5, l: 35 + rnd() * 25, t: 0, s: 1 + rnd() * 2.5 }) }
    f._lair = !onG;
    // sudore: gocce che schizzano dalla testa sui colpi forti
    if (f.hp < f._lhp - 25) {
      const n = Math.min(16, 5 + Math.round((f._lhp - f.hp) / 12)), hy = f.y - f.c.h * .86;
      for (let i = 0; i < n; i++) LIVE.drops.push({ x: f.x + (rnd() - .5) * 26, y: hy + (rnd() - .5) * 24, vx: -f.face * (2 + rnd() * 6) + (rnd() - .5) * 3, vy: -2 - rnd() * 5, t: 0, l: 40 + rnd() * 25 });
    }
    f._lhp = f.hp;
  }
  for (const p of P) p.a -= p.wet ? .0011 : .0016;   // svaniscono piano (~10 s)
  if (P.length > 90) P.splice(0, P.length - 90);
  LIVE.prints = P.filter(p => p.a > 0);
  for (const k of LIVE.kick) { k.t++; k.x += k.vx; k.y += k.vy; k.vy += .22; k.vx *= .96; if (k.y > FLOOR) { k.y = FLOOR; k.vy = 0 } }
  LIVE.kick = LIVE.kick.filter(k => k.t < k.l).slice(-160);
  for (const d of LIVE.drops) { d.t++; d.x += d.vx; d.y += d.vy; d.vy += .32; if (d.y > FLOOR + 4) d.t = d.l }
  LIVE.drops = LIVE.drops.filter(d => d.t < d.l).slice(-120);
  // granelli trasportati dal vento, rasoterra (coordinate schermo)
  const G2 = LIVE.grains; while (G2.length < 70) G2.push({ x: rnd() * W, y: FLOOR - rnd() * 40 + 30, v: 1.5 + rnd() * 3, o: rnd() * 7, a: .15 + rnd() * .35 });
  LIVE.gust = (LIVE.gust || 0) > 0 ? LIVE.gust - 1 : (rnd() < .002 ? 160 : 0);
  const gm = 1 + (LIVE.gust > 0 ? Math.sin(LIVE.gust / 160 * Math.PI) * 3.5 : 0);
  for (const g of G2) { g.x += g.v * gm; g.y += Math.sin((G.frame + g.o * 40) / 23) * .25; if (g.x > W + 10) { g.x = -10; g.y = FLOOR - rnd() * 40 + 30 } }
}
function drawSandBack() {
  if (!liveOn() || !SAND_ARENAS.includes(G.arena)) return;
  ctx.save();
  for (const p of LIVE.prints) {
    const x = sx(p.x), y = FLOOR + 8, w = p.big ? 17 : 14, h = p.big ? 6 : 5;
    if (x < -30 || x > W + 30) continue;
    ctx.globalAlpha = Math.min(1, p.a * 1.4) * (p.wet ? .7 : .55);
    ctx.fillStyle = p.wet ? '#2e1c0c' : '#4a2f14'; ctx.beginPath(); ctx.ellipse(x, y, w, h, 0, 0, 7); ctx.fill();
    ctx.globalAlpha *= .7; ctx.fillStyle = '#fff1d0'; ctx.beginPath(); ctx.ellipse(x + p.d * 4, y - 2.5, w * .8, 2, 0, 0, 7); ctx.fill(); // bordino di sabbia spostata
  }
  ctx.restore();
}
function drawSandFront() {
  if (!liveOn() || !SAND_ARENAS.includes(G.arena)) return;
  ctx.save();
  ctx.fillStyle = '#e8cfa0';
  for (const k of LIVE.kick) { ctx.globalAlpha = .7 * (1 - k.t / k.l); ctx.fillRect(sx(k.x), k.y, k.s, k.s) }
  ctx.fillStyle = '#f4e2bd';
  for (const g of LIVE.grains) { ctx.globalAlpha = g.a * (LIVE.gust > 0 ? 1.6 : 1); ctx.fillRect(g.x, g.y, LIVE.gust > 0 ? 4 : 2, 1.2) }
  if (LIVE.gust > 0) { // velo di sabbia nella raffica
    const k = Math.sin(LIVE.gust / 160 * Math.PI), gr = ctx.createLinearGradient(0, FLOOR - 70, 0, H);
    gr.addColorStop(0, 'rgba(235,205,150,0)'); gr.addColorStop(1, `rgba(235,205,150,${.22 * k})`); ctx.globalAlpha = 1; ctx.fillStyle = gr; ctx.fillRect(0, FLOOR - 70, W, H) }
  for (const d of LIVE.drops) {
    const a = 1 - d.t / d.l, x = sx(d.x); ctx.globalAlpha = .85 * a;
    ctx.fillStyle = 'rgba(210,235,255,.95)'; ctx.beginPath(); ctx.ellipse(x, d.y, 3, 4.4, Math.atan2(d.vy, d.vx) + Math.PI / 2, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(x - .6, d.y - 1.6, 1.2, 1.2);
  }
  ctx.restore();
}
