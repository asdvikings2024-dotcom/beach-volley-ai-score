// ------------------------------------------------------------
//  Effetti speciali delle arene (solo estetica)
//  VIKINGS ARENA: fuochi che tremolano, braci, fulmini,
//                 schizzi di sangue sui colpi e macchie a terra
//  JUICE: fogli e post-it che volano a ogni colpo, insegna al neon
// ------------------------------------------------------------
const ARENA_Y = { vikings: -75 };                     // alza lo sfondo se il pavimento parte basso
const AFX = { p: [], stains: [], nextPaper: 120 };
// punti dell'immagine (coordinate su 1536x1024)
const AFX_PTS = {
  vikings: { fires: [[60, 455], [322, 528], [1213, 528], [1476, 455], [625, 712], [925, 712]] },
  juice: { neon: [1350, 330], screens: [[120, 455], [205, 450], [290, 455]], vent: [820, 30] },
  marcucci: { spots: [[220, 80], [370, 95], [1170, 80], [1320, 80]], printer: [200, 640], copiers: [[1090, 560], [1240, 560]] },
  cipollone: { lamps: [[200, 430], [1420, 440], [478, 230], [1078, 230]], sign: [780, 260] },
};
function afxReset() { AFX.p.length = 0; AFX.stains.length = 0; AFX.nextPaper = 120 }
function afxMap(x, y) {
  const im = IMG.arena[G.arena]; if (!im) return [x, y];
  const bh = Math.max(780, (W + 40) * im.height / im.width), bw = im.width * bh / im.height, off = -(G.cam.x / (STAGE_W - W)) * (bw - W);
  return [off + x / 1536 * bw, -58 + (ARENA_Y[G.arena] || 0) + y / 1024 * bh];
}
const afxRnd = (a, b) => a + Math.random() * (b - a);
function afxPapers(x, y, n, dir) {
  for (let i = 0; i < n; i++) {
    const sticky = Math.random() < .3;
    AFX.p.push({ k: 'paper', x: x + afxRnd(-30, 30), y: y + afxRnd(-40, 20), vx: (dir || (Math.random() < .5 ? -1 : 1)) * afxRnd(1, 7) + afxRnd(-2, 2), vy: afxRnd(-9, -3),
      rot: afxRnd(0, 6.3), vr: afxRnd(-.25, .25), w: sticky ? 14 : afxRnd(16, 22), h: sticky ? 14 : afxRnd(20, 28), ph: afxRnd(0, 6),
      col: sticky ? ['#ffe14d', '#ff9b3d', '#7dff9b'][i % 3] : '#f4f6fa', t: 0, life: afxRnd(300, 460), landed: false });
  }
}
function afxBlood(x, y, n, dir) {
  for (let i = 0; i < n; i++) AFX.p.push({ k: 'blood', x, y, vx: dir * afxRnd(2, 9) + afxRnd(-2, 2), vy: afxRnd(-8, -1), r: afxRnd(2, 5), t: 0, life: 60 });
}
function afxStain(x, big) { AFX.stains.push({ x: x + afxRnd(-40, 40), y: FLOOR + afxRnd(-4, 14), r: big ? afxRnd(30, 46) : afxRnd(10, 22), t: 0, life: 900, seed: Math.random() * 99 }); if (AFX.stains.length > 40) AFX.stains.shift() }
const AFX_ON = a => ['vikings', 'juice', 'marcucci', 'cipollone'].includes(a);
// volantini colorati (Marcucci): stessa fisica dei fogli
function afxFlyers(x, y, n, dir) { const s = AFX.p.length; afxPapers(x, y, n, dir); for (let i = s; i < AFX.p.length; i++) { const p = AFX.p[i]; p.col = ['#e8213a', '#7cc520', '#ffffff', '#e8213a'][i % 4]; p.flyer = true } }
function afxInk(x, y, n, dir) { for (let i = 0; i < n; i++) AFX.p.push({ k: 'ink', x, y, vx: dir * afxRnd(2, 10) + afxRnd(-2, 2), vy: afxRnd(-8, -1), r: afxRnd(2.5, 6), col: ['#e8213a', '#7cc520', '#1d7cff', '#ff2fa8'][Math.floor(Math.random() * 4)], t: 0, life: 70 }) }
// banconote e monete (commercialista)
function afxMoney(x, y, n, dir) {
  for (let i = 0; i < n; i++) {
    if (Math.random() < .45) AFX.p.push({ k: 'coin', x, y, vx: (dir || (Math.random() < .5 ? -1 : 1)) * afxRnd(1, 8), vy: afxRnd(-11, -4), r: afxRnd(5, 7), t: 0, life: afxRnd(260, 380), ph: afxRnd(0, 6), bounces: 0 });
    else { const s = AFX.p.length; afxPapers(x, y, 1, dir); const p = AFX.p[s]; p.bill = true; p.col = '#8fd19e'; p.w = 30; p.h = 15 }
  }
}
function afxEvent(e) {
  const a = G.arena;
  if (!AFX_ON(a)) return;
  if (a === 'marcucci' || a === 'cipollone') {
    const fx = a === 'marcucci' ? (x, y, n, d) => { afxFlyers(x, y, n, d); afxInk(x, y, n, d) } : afxMoney;
    if (e.type === 'hit' && e.x !== undefined) { const big = e.counter || e.punish || (e.super && e.last); fx(e.x, e.y, big ? 14 : e.heavy ? 6 : 2, e.face); if (a === 'cipollone' && (e.heavy || big)) sfx('menu_move', 2.2, .25) }
    if (e.type === 'ko') { const l = e.loser; fx(l.x, l.y - l.c.h * .5, 40, e.winner.face); if (a === 'cipollone') { AFX.receipt = 200; sfx('menu_ok', 1.6, .5) } else AFX.printer = 240 }
    if (e.type === 'floor' || e.type === 'slam') fx(e.x, FLOOR - 30, e.type === 'slam' ? 12 : 5, 0);
    if (e.type === 'super' && a === 'marcucci') AFX.printer = 160;
    return;
  }
  if (e.type === 'hit' && e.x !== undefined) {
    const big = e.counter || e.punish || (e.super && e.last), n = big ? 18 : e.heavy ? 9 : 3;
    if (a === 'vikings') { afxBlood(e.x, e.y, n, e.face); if (e.heavy || big) afxStain(e.x + e.face * 60, big) }
    else afxPapers(e.x, e.y, big ? 16 : e.heavy ? 7 : 2, e.face);
  }
  if (e.type === 'ko') {
    const l = e.loser, x = l.x, y = l.y - l.c.h * .5;
    if (a === 'vikings') { afxBlood(x, y, 30, e.winner.face); afxStain(x, true); afxStain(x + 50, true); sfx('thunder', 1, .7) }
    else afxPapers(x, y, 45, e.winner.face);
  }
  if ((e.type === 'floor' || e.type === 'slam') && a === 'juice') afxPapers(e.x, FLOOR - 30, e.type === 'slam' ? 14 : 6, 0);
  if ((e.type === 'floor' || e.type === 'slam') && a === 'vikings' && e.type === 'slam') afxStain(e.x, false);
}
function afxStep() {
  const a = G.arena;
  for (let i = AFX.p.length - 1; i >= 0; i--) {
    const p = AFX.p[i]; p.t++;
    if (p.k === 'paper') {
      if (!p.landed) {
        p.vy = Math.min(p.vy + .22, 1.7); p.vx *= .965; p.x += p.vx + Math.sin(p.t * .09 + p.ph) * 1.1; p.y += p.vy; p.rot += p.vr * (p.vy > 0 ? .6 : 1);
        if (p.y >= FLOOR + 6 + (p.ph % 1) * 18) { p.landed = true; p.vr = 0 }
      }
    } else if (p.k === 'blood') {
      p.vy += .5; p.x += p.vx; p.y += p.vy;
      if (p.y > FLOOR + 8) { if (Math.random() < .25 && AFX.stains.length < 40) AFX.stains.push({ x: p.x, y: FLOOR + afxRnd(0, 12), r: afxRnd(4, 9), t: 0, life: 700, seed: Math.random() * 99 }); p.t = p.life }
    } else if (p.k === 'ember') { p.x += p.vx + Math.sin(p.t * .1) * .3; p.y += p.vy }
    else if (p.k === 'ink') { p.vy += .5; p.x += p.vx; p.y += p.vy; if (p.y > FLOOR + 8) { if (Math.random() < .35 && AFX.stains.length < 40) AFX.stains.push({ x: p.x, y: FLOOR + afxRnd(0, 12), r: afxRnd(5, 11), t: 0, life: 800, seed: Math.random() * 99, col: p.col }); p.t = p.life } }
    else if (p.k === 'coin') { if (p.bounces < 3) { p.vy += .55; p.x += p.vx; p.y += p.vy; p.vx *= .99; if (p.y > FLOOR + 10) { p.y = FLOOR + 10; p.vy *= -.45; p.vx *= .6; p.bounces++; if (p.bounces === 1 && Math.random() < .3) sfx('block', 2.4, .08) } } }
    if (p.t >= p.life) AFX.p.splice(i, 1);
  }
  for (let i = AFX.stains.length - 1; i >= 0; i--) if (++AFX.stains[i].t >= AFX.stains[i].life) AFX.stains.splice(i, 1);
  if (a === 'vikings' && AFX.p.length < 160 && G.frame % 4 === 0) {
    const f = AFX_PTS.vikings.fires[Math.floor(Math.random() * 6)], [x, y] = afxMap(f[0], f[1]);
    AFX.p.push({ k: 'ember', sx: true, x: x + afxRnd(-12, 12), y: y - 20, vx: afxRnd(-.4, .4), vy: afxRnd(-2.2, -.8), r: afxRnd(1.2, 2.8), t: 0, life: afxRnd(40, 80) });
  }
  if (AFX.printer > 0) { AFX.printer--; if (a === 'marcucci' && AFX.printer % 10 === 0) { const [x, y] = afxMap(AFX_PTS.marcucci.printer[0], AFX_PTS.marcucci.printer[1]); afxFlyers(G.cam.x + x + 60, y - 30, 1, 1) } }
  if (AFX.receipt > 0) AFX.receipt--;
  if (a === 'marcucci' && --AFX.nextPaper <= 0) { AFX.nextPaper = 260 + Math.random() * 300; const c = AFX_PTS.marcucci.copiers[Math.random() < .5 ? 0 : 1], [x, y] = afxMap(c[0], c[1]); afxFlyers(G.cam.x + x, y, 1, Math.random() < .5 ? -1 : 1) }
  if (a === 'juice' && --AFX.nextPaper <= 0) { // dal bocchettone dell'aria ogni tanto cade un foglio
    AFX.nextPaper = 200 + Math.random() * 260; const [x, y] = afxMap(AFX_PTS.juice.vent[0], AFX_PTS.juice.vent[1]);
    afxPapers(G.cam.x + x, y + 30, 1, 1); const p = AFX.p[AFX.p.length - 1]; p.vy = 0; p.vx = afxRnd(-1, 1);
  }
}
// sopra lo sfondo, sotto i lottatori: luci dell'arena e macchie a terra
function afxDrawStains() {
  for (const s of AFX.stains) {
    const k = Math.min(1, s.t / 8), fade = Math.min(1, (s.life - s.t) / 120), x = s.x - G.cam.x;
    ctx.globalAlpha = .7 * fade; ctx.fillStyle = s.col || '#5a0010'; ctx.beginPath(); ctx.ellipse(x, s.y, s.r * k, s.r * .28 * k, 0, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function afxDrawBack() {
  const a = G.arena; if (!AFX_ON(a)) return;
  ctx.save();
  if (a === 'marcucci') {
    ctx.globalCompositeOperation = 'lighter';
    AFX_PTS.marcucci.spots.forEach((s, i) => { // fari che oscillano sul pavimento
      const [x, y] = afxMap(s[0], s[1]), sw = Math.sin(G.frame / 70 + i * 1.6) * 120, tx = x + sw + (i < 2 ? 140 : -140), al = .1 + (CROWD.hype > 0 ? .08 : 0);
      const g = ctx.createLinearGradient(x, y, tx, FLOOR); g.addColorStop(0, `rgba(255,240,200,${al * 1.6})`); g.addColorStop(1, 'rgba(255,240,200,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 10, y); ctx.lineTo(x + 10, y); ctx.lineTo(tx + 90, FLOOR + 20); ctx.lineTo(tx - 90, FLOOR + 20); ctx.fill();
    });
    if (AFX.printer > 0) { const [x, y] = afxMap(AFX_PTS.marcucci.printer[0], AFX_PTS.marcucci.printer[1]); ctx.fillStyle = `rgba(120,255,140,${.25 + .2 * Math.sin(G.frame * .6)})`; ctx.fillRect(x - 70, y - 120, 140, 8) }
    ctx.globalCompositeOperation = 'source-over'; afxDrawStains();
    for (const p of AFX.p) if (p.k === 'paper' && p.landed) afxDrawPaper(p);
  } else if (a === 'cipollone') {
    ctx.globalCompositeOperation = 'lighter';
    AFX_PTS.cipollone.lamps.forEach((l, i) => { const [x, y] = afxMap(l[0], l[1]), fl = .85 + .1 * Math.sin(G.frame * .05 + i), r = 130 * fl;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,200,110,.3)'); g.addColorStop(1, 'rgba(255,200,110,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2) });
    const [sx2, sy2] = afxMap(AFX_PTS.cipollone.sign[0], AFX_PTS.cipollone.sign[1]), sh = (G.frame % 300) / 300; // riflesso che scorre sulla targa di vetro
    if (sh < .3) { const xx = sx2 - 260 + sh / .3 * 520; const g = ctx.createLinearGradient(xx - 40, 0, xx + 40, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(xx - 40, sy2 - 110, 80, 220) }
    ctx.globalCompositeOperation = 'source-over';
    for (const p of AFX.p) if ((p.k === 'paper' && p.landed) || (p.k === 'coin' && p.bounces >= 3)) afxDrawPiece(p);
  }
  if (a === 'vikings' || a === 'juice') {
  if (a === 'vikings') {
    ctx.globalCompositeOperation = 'lighter';
    AFX_PTS.vikings.fires.forEach((f, i) => {
      const [x, y] = afxMap(f[0], f[1]), fl = .75 + Math.sin(G.frame * .31 + i * 1.7) * .12 + Math.sin(G.frame * .83 + i) * .08, r = (i >= 4 ? 150 : 110) * fl;
      const g = ctx.createRadialGradient(x, y - 20, 0, x, y - 20, r); g.addColorStop(0, `rgba(255,170,60,${.45 * fl})`); g.addColorStop(1, 'rgba(255,90,0,0)');
      ctx.fillStyle = g; ctx.fillRect(x - r, y - 20 - r, r * 2, r * 2);
    });
    ctx.globalCompositeOperation = 'source-over';
    for (const s of AFX.stains) {
      const k = Math.min(1, s.t / 8), fade = Math.min(1, (s.life - s.t) / 120), x = s.x - G.cam.x;
      ctx.globalAlpha = .75 * fade; ctx.fillStyle = '#5a0010'; ctx.beginPath(); ctx.ellipse(x, s.y, s.r * k, s.r * .28 * k, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#8a0018'; for (let j = 0; j < 4; j++) { const an = s.seed + j * 1.7; ctx.beginPath(); ctx.ellipse(x + Math.cos(an) * s.r * 1.1 * k, s.y + Math.sin(an) * s.r * .3 * k, s.r * .22 * k, s.r * .08 * k, 0, 0, 7); ctx.fill() }
    }
  } else {
    // insegna al neon e schermi che sfarfallano
    const [nx, ny] = afxMap(AFX_PTS.juice.neon[0], AFX_PTS.juice.neon[1]);
    const on = (G.frame % 240) > 6 && !((G.frame % 240) > 12 && (G.frame % 240) < 16);
    ctx.globalCompositeOperation = 'lighter';
    if (on) { const g = ctx.createRadialGradient(nx, ny, 0, nx, ny, 220); g.addColorStop(0, 'rgba(255,120,30,.28)'); g.addColorStop(1, 'rgba(255,120,30,0)'); ctx.fillStyle = g; ctx.fillRect(nx - 220, ny - 220, 440, 440) }
    AFX_PTS.juice.screens.forEach((s, i) => { const [x, y] = afxMap(s[0], s[1]), a2 = .12 + .08 * Math.sin(G.frame * .2 + i * 2); ctx.fillStyle = `rgba(120,190,255,${a2})`; ctx.beginPath(); ctx.ellipse(x, y, 60, 40, 0, 0, 7); ctx.fill() });
    ctx.globalCompositeOperation = 'source-over';
    for (const p of AFX.p) if (p.k === 'paper' && p.landed) afxDrawPaper(p);
  }
  }
  ctx.restore();
}
function afxDrawPiece(p) { if (p.k === 'coin') afxDrawCoin(p); else afxDrawPaper(p) }
function afxDrawCoin(p) {
  const fade = Math.min(1, (p.life - p.t) / 60), x = p.x - G.cam.x, sq = p.bounces >= 3 ? 1 : Math.abs(Math.cos(p.t * .3 + p.ph));
  ctx.save(); ctx.globalAlpha = fade; ctx.translate(x, p.y); ctx.scale(Math.max(.15, sq), p.bounces >= 3 ? .45 : 1);
  ctx.fillStyle = '#d9a520'; ctx.beginPath(); ctx.arc(0, 0, p.r, 0, 7); ctx.fill(); ctx.fillStyle = '#ffe680'; ctx.beginPath(); ctx.arc(-1, -1, p.r * .6, 0, 7); ctx.fill();
  ctx.fillStyle = '#a87800'; ctx.font = `900 ${p.r * 1.3}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('€', 0, 1); ctx.restore();
}
function afxDrawPaper(p) {
  const fade = Math.min(1, (p.life - p.t) / 60), x = p.x - G.cam.x;
  ctx.save(); ctx.globalAlpha = fade; ctx.translate(x, p.y); ctx.rotate(p.rot);
  if (p.landed) ctx.scale(1, .35); else ctx.scale(Math.cos(p.t * .12 + p.ph), 1); // gira su se stesso mentre cade
  ctx.fillStyle = p.col; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
  if (p.col === '#f4f6fa') { ctx.fillStyle = 'rgba(80,100,140,.55)'; for (let l = 0; l < 4; l++) ctx.fillRect(-p.w / 2 + 3, -p.h / 2 + 4 + l * 5, p.w - 6, 1.4) }
  if (p.bill) { ctx.fillStyle = '#4f9a62'; ctx.fillRect(-p.w / 2 + 2, -p.h / 2 + 2, p.w - 4, p.h - 4); ctx.fillStyle = '#d8f5df'; ctx.beginPath(); ctx.arc(0, 0, p.h * .3, 0, 7); ctx.fill(); ctx.fillStyle = '#2e6b40'; ctx.font = `900 ${p.h * .5}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('€', 0, 1) }
  if (p.flyer && p.col !== '#ffffff') { ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(0, -p.h * .1, p.w * .25, 0, 7); ctx.fill() }
  ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1; ctx.strokeRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
}
// sopra i lottatori: sangue, fogli in volo, braci
function afxDrawFront() {
  const a = G.arena; if (!AFX_ON(a)) return;
  ctx.save();
  if (a === 'cipollone' && AFX.receipt > 0) { const k = Math.min(1, (200 - AFX.receipt) / 40), al = Math.min(1, AFX.receipt / 30); ctx.globalAlpha = al; ctx.fillStyle = '#fbfbf4'; const h = 260 * k; ctx.fillRect(W - 250, 130, 180, h); ctx.fillStyle = '#222'; ctx.font = '700 15px ui-monospace,monospace'; ctx.textAlign = 'center';
    ['STUDIO CIPOLLONE', '----------------', 'PARCELLA K.O.', 'DANNI ......  ∞ €', 'IVA ......... 22%', '----------------', 'TOTALE: SALDATO'].forEach((l, i) => { if (26 + i * 30 < h) ctx.fillText(l, W - 160, 160 + i * 30) }); ctx.globalAlpha = 1 }
  for (const p of AFX.p) {
    if (p.k === 'paper' && !p.landed) afxDrawPaper(p);
    else if (p.k === 'coin' && p.bounces < 3) afxDrawCoin(p);
    else if (p.k === 'ink') { const k = p.t / p.life; ctx.globalAlpha = 1 - k * .3; ctx.fillStyle = p.col; ctx.beginPath(); ctx.ellipse(p.x - G.cam.x, p.y, p.r * 1.5, p.r, Math.atan2(p.vy, p.vx), 0, 7); ctx.fill(); ctx.globalAlpha = 1 }
    else if (p.k === 'blood') { const k = p.t / p.life; ctx.globalAlpha = 1 - k * .3; ctx.fillStyle = '#b0001c'; ctx.beginPath(); ctx.ellipse(p.x - G.cam.x, p.y, p.r * 1.5, p.r, Math.atan2(p.vy, p.vx), 0, 7); ctx.fill() }
    else if (p.k === 'ember') { const k = p.t / p.life; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (1 - k) * .9; ctx.fillStyle = k < .5 ? '#ffd36b' : '#ff5a1a'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); ctx.globalCompositeOperation = 'source-over' }
  }
  ctx.restore();
}

// ---- SANGUE in tutte le arene (la Vikings ha già il suo) ----
// gocce sui colpi forti, schizzo più grande su contro/punizione/super, pozza sotto chi va KO; macchie a terra che svaniscono
const BLD = { p: [], st: [], on: () => { try { return localStorage.getItem('kotc_sangue') !== '0' } catch (e) { return true } } };
function bldReset() { BLD.p.length = 0; BLD.st.length = 0 }
function bldSpray(x, y, n, dir, pow) {
  for (let i = 0; i < n && BLD.p.length < 220; i++) {
    const s = afxRnd(.4, 1) * (pow || 1);
    BLD.p.push({ x: x + afxRnd(-6, 6), y: y + afxRnd(-8, 8), vx: dir * afxRnd(2, 10) * s + afxRnd(-1.5, 1.5), vy: afxRnd(-9, -1) * s, r: afxRnd(1.6, 4.4), t: 0, life: 70 });
  }
  if (pow > 1.2) BLD.p.push({ mist: 1, x, y, vx: dir * 1.2, vy: -.4, r: 26 * pow, t: 0, life: 18 });
}
function bldStain(x, r) { BLD.st.push({ x, y: FLOOR + afxRnd(-2, 12), r, t: 0, life: 1100 }); if (BLD.st.length > 50) BLD.st.shift() }
function bloodEvent(e) {
  if (!BLD.on() || G.arena === 'vikings' || !G.fighters) return;
  if (e.type === 'hit' && e.x !== undefined && !e.blocked) {
    const big = e.counter || e.punish || (e.super && e.last);
    if (big) bldSpray(e.x, e.y, 22, e.face, 1.6); else if (e.heavy || e.special) bldSpray(e.x, e.y, 10, e.face, 1.1); else if (Math.random() < .35) bldSpray(e.x, e.y, 3, e.face, .7);
  }
  if (e.type === 'ko' && e.loser) { const l = e.loser; bldSpray(l.x, l.y - l.c.h * .55, 34, e.winner ? e.winner.face : 1, 1.8); bldStain(l.x, afxRnd(36, 52)) }
}
function bloodStep() {
  for (let i = BLD.p.length - 1; i >= 0; i--) {
    const p = BLD.p[i]; p.t++;
    if (p.mist) { p.x += p.vx; p.y += p.vy; p.r *= 1.04 }
    else { p.vy += .45; p.vx *= .985; p.x += p.vx; p.y += p.vy; if (p.y > FLOOR + 6) { if (Math.random() < .3) bldStain(p.x, afxRnd(4, 10)); p.t = p.life } }
    if (p.t >= p.life) BLD.p.splice(i, 1);
  }
  for (let i = BLD.st.length - 1; i >= 0; i--) if (++BLD.st[i].t >= BLD.st[i].life) BLD.st.splice(i, 1);
}
function bloodDrawBack() {
  if (!BLD.st.length) return; ctx.save();
  for (const s of BLD.st) { const k = Math.min(1, s.t / 10), f = Math.min(1, (s.life - s.t) / 200), x = s.x - G.cam.x;
    ctx.globalAlpha = .75 * f; ctx.fillStyle = '#4e000c'; ctx.beginPath(); ctx.ellipse(x, s.y, s.r * k, s.r * .26 * k, 0, 0, 7); ctx.fill();
    ctx.globalAlpha = .35 * f; ctx.fillStyle = '#9a0018'; ctx.beginPath(); ctx.ellipse(x - s.r * .15, s.y - 1, s.r * .55 * k, s.r * .12 * k, 0, 0, 7); ctx.fill() }
  ctx.restore();
}
function bloodDrawFront() {
  if (!BLD.p.length) return; ctx.save();
  for (const p of BLD.p) { const k = p.t / p.life, x = p.x - G.cam.x;
    if (p.mist) { ctx.globalAlpha = .35 * (1 - k); const g = ctx.createRadialGradient(x, p.y, 0, x, p.y, p.r); g.addColorStop(0, 'rgba(170,0,20,.9)'); g.addColorStop(1, 'rgba(120,0,15,0)'); ctx.fillStyle = g; ctx.fillRect(x - p.r, p.y - p.r, p.r * 2, p.r * 2); continue }
    const a = Math.atan2(p.vy, p.vx), sp = Math.min(2.6, 1 + Math.hypot(p.vx, p.vy) * .12);
    ctx.globalAlpha = 1 - k * .35; ctx.fillStyle = '#8a0014'; ctx.beginPath(); ctx.ellipse(x, p.y, p.r * sp, p.r, a, 0, 7); ctx.fill();
    ctx.fillStyle = '#d0102a'; ctx.beginPath(); ctx.ellipse(x - Math.cos(a) * p.r * .3, p.y - Math.sin(a) * p.r * .3 - p.r * .25, p.r * sp * .45, p.r * .4, a, 0, 7); ctx.fill() }
  ctx.restore();
}
