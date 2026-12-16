// ------------------------------------------------------------
//  TAG TEAM 2 contro 2 (stile Marvel vs Capcom)
//  - ogni squadra ha 2 lottatori: uno combatte, l'altro aspetta fuori
//  - CAMBIO: il compagno entra saltando, chi esce recupera vita rossa
//  - AIUTO: il compagno entra un attimo, fa la sua mossa e riesce
//  - quando un lottatore va K.O. entra il compagno; vince chi
//    mette K.O. tutta la squadra avversaria
//  Tasti: G1 E = cambio, Q = aiuto · G2 + / - del tastierino
//  Joypad: LB = cambio, LT = aiuto · Touch: CAMBIO / AIUTO
// ------------------------------------------------------------
const TAG_CD = 80, ASSIST_CD = 330;
function tagOn() { return !!G.tag }
function tagSetup(picks) {
  // picks: [[a0,a1],[b0,b1]]; G.fighters contiene già i due titolari
  const teams = [0, 1].map(side => {
    const point = G.fighters[side], other = picks[side][1];
    const mate = makeFighter(side, other, point.control);
    if (other === picks[side][0]) mate.pal = 'alt';
    return { m: [point, mate], act: 0, cdTag: 0, cdAs: 0, prev: {}, pending: null };
  });
  G.tag = { teams, leavers: [], assists: [] };
}
function tagReset() { // a inizio round: ricrea anche i compagni in panchina
  if (!G.tag) return;
  for (const T of G.tag.teams) {
    const bench = T.m[1 - T.act];
    Object.assign(bench, makeFighter(bench.side, bench.ci, bench.control), { pal: bench.pal });
    T.cdTag = 0; T.cdAs = 0; T.pending = null;
  }
  G.tag.leavers = []; G.tag.assists = [];
}
const tagPoint = side => G.tag.teams[side].m[G.tag.teams[side].act];
const tagBench = side => G.tag.teams[side].m[1 - G.tag.teams[side].act];
function tagTeamName(side) { const T = G.tag.teams[side]; return T.m[0].c.name + ' & ' + T.m[1].c.name }
function tagTeamHp(side) { const T = G.tag.teams[side]; return T.m.reduce((s, f) => s + Math.max(0, f.hp) / f.c.hp, 0) / 2 }

// il nuovo titolare entra saltando dal bordo dello schermo, dietro alla sua squadra
function tagSwap(side, forced) {
  const T = G.tag.teams[side], out = T.m[T.act], inn = T.m[1 - T.act];
  if (inn.hp <= 0) return false;
  const opp = G.fighters[1 - side], face = Math.sign(opp.x - out.x) || (side ? -1 : 1);
  // chi esce salta fuori all'indietro (solo disegno)
  if (!forced) G.tag.leavers.push({ f: { ...out, vis: { ...out.vis, trail: null } }, x: out.x, y: out.y, vx: -face * 11, vy: -13, t: 0 });
  inn.meter = out.meter; // la barra super è della squadra
  inn.x = clamp(out.x - face * 260, G.cam.x - 40, G.cam.x + W + 40); inn.y = FLOOR - 2; inn.face = face;
  inn.state = 'air'; inn.t = 0; inn.vx = face * 7.5; inn.vy = -13; inn.move = null; inn.invuln = 28; inn.combo = 0;
  inn.cmd = out.cmd; inn.vis = inn.vis || {}; inn.afterimg = [];
  out.cmd = { dir: 5, press: {}, held: {}, action: null };
  T.act = 1 - T.act; G.fighters[side] = inn; T.cdTag = TAG_CD;
  addDust(inn.x, FLOOR, 1.2);
  addText(forced ? inn.c.name + ' ENTRA!' : 'CAMBIO!', inn.x, FLOOR - 420, inn.c.color);
  emit('sfx', { name: 'dash', rate: .9, vol: .8 }); emit('sfx', { name: 'whoosh', rate: .8, vol: .6 });
  return true;
}
function tagCanSwap(side) {
  const T = G.tag.teams[side], p = T.m[T.act], b = T.m[1 - T.act];
  return G.phase === 'fight' && !T.pending && T.cdTag <= 0 && b.hp > 0 && ['idle', 'walk', 'crouch'].includes(p.state) && G.hitstop === 0 && G.freeze === 0;
}
function tagCanAssist(side) {
  const T = G.tag.teams[side], p = T.m[T.act], b = T.m[1 - T.act];
  return G.phase === 'fight' && !T.pending && T.cdAs <= 0 && b.hp > 0 && !['hitstun', 'launched', 'knockdown', 'thrown', 'wakeup'].includes(p.state) && G.freeze === 0;
}
// AIUTO: il compagno appare dietro, fa la sua mossa (palla di fuoco o carica) e se ne va
function tagAssist(side) {
  const T = G.tag.teams[side], p = T.m[T.act], b = T.m[1 - T.act], opp = G.fighters[1 - side];
  const face = Math.sign(opp.x - p.x) || p.face, x = p.x - face * 120;
  const fire = !!b.c.specials.fireball;
  const A = { side, mate: b, owner: p, face, x, y: FLOOR, t: 0, kind: fire ? 'fire' : 'rush', proj: null };
  G.tag.assists.push(A); T.cdAs = ASSIST_CD;
  addText('AIUTO!', x, FLOOR - 400, b.c.color); emit('sfx', { name: 'whoosh', rate: .7, vol: .7 });
}
function tagAssistStep(A) {
  A.t++;
  if (A.kind === 'fire' && A.t === 16) {
    const s = A.mate.c.specials.fireball, sz = A.mate.sz;
    const pr = { owner: A.owner, z: 0, x: A.x + A.face * 110 * sz, y: FLOOR - A.mate.c.h * .62, vx: A.face * 11, size: s.size, w: s.size * .55, h: s.size * .45,
      hits: 1, dmg: 60, fx: s.fx, super: false, life: 200, cool: 0, t: 0, x0: G.frame,
      mv: { dmg: 60, hs: 19, bs: 14, level: 'mid', stop: 9, push: 12, special: true, heavy: true, sfx: 'heavy' } };
    pr.assist = true; G.proj.push(pr); A.proj = pr; emit('sfx', { name: 'fireball', rate: 1.05, vol: .8 });
  }
  if (A.kind === 'rush') {
    if (A.t === 10) {
      const pr = { owner: A.owner, z: 0, x: A.x + A.face * 60, y: FLOOR - A.mate.c.h * .5, vx: A.face * 17, size: 120, w: 110, h: 200,
        hits: 1, dmg: 70, fx: 'none', super: false, life: 30, cool: 0, t: 0, x0: G.frame,
        mv: { dmg: 70, hs: 20, bs: 14, level: 'mid', stop: 10, push: 16, special: true, heavy: true, sfx: 'heavy', launch: true } };
      pr.assist = true; G.proj.push(pr); A.proj = pr; emit('sfx', { name: 'dash', rate: 1.1, vol: .8 });
    }
    if (A.t > 10 && A.t < 40) A.x += A.face * 17;
  }
  return A.t < (A.kind === 'fire' ? 44 : 46);
}
// chiamata dagli eventi: true = il K.O. non chiude l'incontro, entra il compagno
function tagOnKO(e) {
  if (!G.tag) return false;
  const side = e.loser.side, T = G.tag.teams[side], b = T.m[1 - T.act];
  if (b.hp <= 0) return false;
  e.loser.tagDead = true; T.pending = { t: 70 };
  setBanner('K.O.!', b.c.name + ' ENTRA IN CAMPO', 90, '#ff3355');
  sfx('ko', 1, .9); sfx('crowd', 1, .6); say('K.O.!');
  return true;
}
// passo di simulazione (deterministico)
function tagStep() {
  if (!G.tag) return;
  for (const T of G.tag.teams) {
    if (T.cdTag > 0) T.cdTag--; if (T.cdAs > 0) T.cdAs--;
    const bench = T.m[1 - T.act];
    if (bench.hp > 0 && bench.hp < bench.red) bench.hp = Math.min(bench.red, bench.hp + .35); // chi riposa recupera la vita rossa
    const p = T.m[T.act];
    if (p.tagDead && !['launched'].includes(p.state)) { p.state = 'knockdown'; p.t = 0; p.vx = 0 }
    if (T.pending && G.slowmo === 0 && G.hitstop === 0) {
      if (--T.pending.t <= 0) { T.pending = null; tagSwap(p.side, true) }
    }
  }
  for (let i = G.tag.leavers.length - 1; i >= 0; i--) {
    const L = G.tag.leavers[i]; L.t++; L.x += L.vx; L.y += L.vy; L.vy += .9;
    if (L.t > 40) G.tag.leavers.splice(i, 1);
  }
  G.tag.assists = G.tag.assists.filter(tagAssistStep);
  // comandi: umani (tasti CAMBIO/AIUTO) e CPU
  for (let side = 0; side < 2; side++) {
    const T = G.tag.teams[side], p = T.m[T.act];
    if (p.control === 'human') {
      const raw = (typeof NET !== 'undefined' && NET.on) ? {} : rawFor(side), pv = T.prev;
      if (raw.TG && !pv.TG && tagCanSwap(side)) tagSwap(side, false);
      if (raw.AS && !pv.AS && tagCanAssist(side)) tagAssist(side);
      T.prev = { TG: raw.TG, AS: raw.AS };
    } else if (p.control === 'cpu' && G.phase === 'fight') {
      const b = T.m[1 - T.act], opp = G.fighters[1 - side], d = Math.abs(opp.x - p.x);
      if (tagCanSwap(side) && p.hp < p.c.hp * .33 && b.hp > b.c.hp * .5 && Math.random() < .02) tagSwap(side, false);
      else if (tagCanAssist(side) && d > 260 && d < 700 && Math.random() < .012) tagAssist(side);
    }
  }
}
// ---------- disegno ----------
function drawTagWorld() {
  if (!G.tag) return;
  for (const L of G.tag.leavers) {
    const f = L.f; ctx.save(); ctx.globalAlpha = Math.max(0, 1 - L.t / 40);
    const look = { anim: ANIM[f.c.id] && ANIM[f.c.id].jump ? { set: 'jump', i: 1 } : null, pose: POSE.jump || 0 };
    drawFighterImage(f, look, 1, L.x, L.y, -L.vx > 0 ? 1 : -1); ctx.restore();
  }
  for (const A of G.tag.assists) {
    const f = A.mate, k = A.t, alpha = Math.min(1, k / 6, (A.kind === 'fire' ? 44 : 46) - k > 8 ? 1 : ((A.kind === 'fire' ? 44 : 46) - k) / 8);
    let look;
    if (A.kind === 'fire') look = { anim: { set: 'fireball', i: k < 10 ? 0 : k < 16 ? 1 : k < 30 ? 2 : 3 } };
    else look = { anim: { set: k < 10 ? 'jump' : 'HK', i: k < 10 ? 0 : 3 } };
    if (!ANIM[f.c.id] || !ANIM[f.c.id][look.anim.set]) look = { pose: 0 };
    const y = A.y - (A.kind === 'fire' ? 0 : (k < 10 ? 0 : Math.sin(Math.min(1, (k - 10) / 30) * Math.PI) * 30));
    drawFighterImage(f, look, .25 * alpha, A.x - A.face * 30, y, A.face, 'lighter');
    drawFighterImage(f, look, alpha, A.x, y, A.face);
  }
}
function drawTagHud(f) {
  if (!G.tag) return;
  const side = f.side, T = G.tag.teams[side], b = T.m[1 - T.act], left = side === 0;
  const bw = 220, bh = 10, y = document.body.classList.contains('touch') ? 160 : 108, x0 = left ? 94 : W - 94 - bw;
  ctx.save();
  ctx.fillStyle = 'rgba(5,8,16,.8)'; ctx.fillRect(x0 - 3, y - 3, bw + 6, bh + 6);
  const r = Math.max(0, b.hp / b.c.hp), rr = Math.max(0, b.red / b.c.hp);
  const fill = (k, c) => { ctx.fillStyle = c; left ? ctx.fillRect(x0, y, bw * k, bh) : ctx.fillRect(x0 + bw - bw * k, y, bw * k, bh) };
  fill(rr, '#e8213a'); fill(r, b.hp > 0 ? '#9fe8ff' : '#444');
  const pi = IMG.portrait[b.c.id], px = left ? 52 : W - 52 - 34;
  ctx.fillStyle = b.c.color; ctx.fillRect(px - 2, y - 14, 38, 38);
  if (pi) { if (b.hp <= 0) ctx.filter = 'grayscale(1) brightness(.5)'; if (!left) { ctx.translate(px + 34, 0); ctx.scale(-1, 1); ctx.drawImage(pi, 0, y - 12, 34, 34) } else ctx.drawImage(pi, px, y - 12, 34, 34) }
  ctx.restore();
  txt(b.hp > 0 ? b.c.name : b.c.name + ' K.O.', left ? x0 : x0 + bw, y + 30, 15, b.hp > 0 ? '#dfe7f5' : '#ff5470', left ? 'left' : 'right', 4);
  // pronti? cambio e aiuto
  const ax = left ? x0 + bw + 14 : x0 - 14, al = left ? 'left' : 'right';
  const rdyA = b.hp > 0 && T.cdAs <= 0, rdyT = b.hp > 0 && T.cdTag <= 0;
  txt(rdyA ? 'AIUTO ✔' : 'AIUTO ' + Math.ceil(T.cdAs / 60), ax, y + 9, 14, rdyA ? '#7dff9b' : '#8a93a8', al, 3);
  txt(rdyT ? 'CAMBIO ✔' : 'CAMBIO', ax, y + 27, 14, rdyT ? '#ffcf2e' : '#8a93a8', al, 3);
}

// ---------- stile Marvel vs Capcom ----------
// SUPER DI SQUADRA: in Tag Team, con 2 barre piene e il compagno pronto, la super chiama anche il compagno
// che entra e spara la sua super insieme (costa 2 barre).
const _tagTryAction = tryAction;
tryAction = function (f, o, a) {
  const team = a === 'super' && G.tag && G.tag.teams && f === tagPoint(f.side) && f.meter >= 2000 && tagCanAssist(f.side) && !airborne(f);
  const r = _tagTryAction(f, o, a);
  if (r && team) tagTeamSuper(f.side);
  return r;
};
function tagTeamSuper(side) {
  const T = G.tag.teams[side], p = T.m[T.act], b = T.m[1 - T.act], opp = G.fighters[1 - side];
  p.meter = Math.max(0, p.meter - 1000);
  const face = Math.sign(opp.x - p.x) || p.face, x = p.x - face * 150;
  G.tag.assists.push({ side, mate: b, owner: p, face, x, y: FLOOR, t: 0, kind: 'hyper', proj: null });
  T.cdAs = ASSIST_CD;
  G.tagHero = { side, txt: 'SUPER DI SQUADRA!', name: p.c.name + ' & ' + b.c.name, id: b.c.id, col: b.c.color, at: G.frame };
  emit('sfx', { name: 'super', rate: .8, vol: 1 });
}
const _tagAssistStep = tagAssistStep;
tagAssistStep = function (A) {
  if (A.kind !== 'hyper') return _tagAssistStep(A);
  if (G.freeze > 0) return true;           // aspetta la fine dello stacco della super
  A.t++;
  if (A.t === 14) {
    const sz = A.mate.sz || 1, fb = A.mate.c.specials.fireball;
    const pr = { owner: A.owner, z: 0, x: A.x + A.face * 120 * sz, y: FLOOR - A.mate.c.h * .6, vx: A.face * 13, size: 230, w: 130, h: 110,
      hits: 5, dmg: 42, fx: fb ? fb.fx : 1, super: true, life: 160, cool: 0, t: 0, x0: G.frame, bx: A.x + A.face * 90 * sz,
      mv: { dmg: 42, hs: 18, bs: 12, level: 'mid', stop: 6, push: 10, special: true, heavy: true, sfx: 'heavy', super: true, knockdownLast: true } };
    pr.assist = true; G.proj.push(pr); A.proj = pr; emit('sfx', { name: 'fireball', rate: .8, vol: 1 });
  }
  return A.t < 70;
};
// disegno del compagno durante la super di squadra (pose della super o della palla di fuoco)
const _drawTagWorld = drawTagWorld;
drawTagWorld = function () {
  if (!G.tag) return;
  const hy = G.tag.assists.filter(A => A.kind === 'hyper'), rest = G.tag.assists.filter(A => A.kind !== 'hyper');
  G.tag.assists = rest; _drawTagWorld(); G.tag.assists = rest.concat(hy);
  for (const A of hy) {
    const f = A.mate, k = A.t, AN = ANIM[f.c.id] || {}, set = AN.super ? 'super' : AN.fireball ? 'fireball' : null;
    const alpha = Math.min(1, (k + 1) / 6, (70 - k) / 10);
    const look = set ? { anim: { set, i: AN[set].length >= 8 ? (k < 8 ? 0 : k < 14 ? 3 : 4) : Math.min(AN[set].length - 1, k < 8 ? 0 : k < 14 ? 1 : 2) } } : { pose: 0 };
    const y = A.y - (k < 8 ? Math.sin(k / 8 * Math.PI) * 60 : 0);
    drawFighterImage(f, look, .35 * alpha, A.x - A.face * 24, y, A.face, 'lighter');
    drawFighterImage(f, look, alpha, A.x, y, A.face);
  }
};
// NUOVO EROE: striscia gigante quando entra il compagno
const _tagSwap = tagSwap;
tagSwap = function (side, forced) {
  const r = _tagSwap(side, forced);
  if (r) { const f = G.tag.teams[side].m[G.tag.teams[side].act]; G.tagHero = { side, txt: 'NUOVO EROE!', name: f.c.name, id: f.c.id, col: f.c.color, at: G.frame } }
  return r;
};
function drawTagHero() {
  const B = G.tagHero; if (!B) return; const e = G.frame - B.at; if (e > 75 || e < 0) { if (e > 75) G.tagHero = null; return }
  const left = B.side === 0, k = Math.min(1, e / 8), out = e > 62 ? (e - 62) / 13 : 0, dir = left ? 1 : -1, y = H * .36;
  ctx.save(); ctx.translate((left ? -1 : 1) * (1 - k) * W + dir * out * W, 0);
  ctx.fillStyle = 'rgba(0,0,0,.75)'; ctx.beginPath(); ctx.moveTo(0, y - 56); ctx.lineTo(W, y - 76); ctx.lineTo(W, y + 44); ctx.lineTo(0, y + 64); ctx.fill();
  ctx.fillStyle = B.col; ctx.fillRect(0, y + 58 - 10 * 0, W, 6); ctx.fillRect(0, y - 70, W, 6);
  const pi = IMG.portrait && IMG.portrait[B.id];
  if (pi) { ctx.save(); ctx.globalAlpha = .9; const s = 150; left ? ctx.drawImage(pi, W * .08, y - s / 2, s, s) : (ctx.translate(W * .92, 0), ctx.scale(-1, 1), ctx.drawImage(pi, 0, y - s / 2, s, s)); ctx.restore() }
  ctx.translate(W / 2, y); ctx.rotate(-.03);
  const pop = e < 10 ? 1.6 - e * .06 : 1; ctx.scale(pop, pop);
  txt(B.txt, 0, -8, 64, '#fff', 'center', 10, '#000', typeof FDRIP !== 'undefined' ? FDRIP : undefined);
  txt(B.name, 0, 40, 30, B.col, 'center', 6, '#000', typeof FTAG !== 'undefined' ? FTAG : undefined);
  ctx.restore();
}
