'use strict';

/* ============================================================
   Playable kombatants — procedural vector animation
   ============================================================ */
function actorDepth(y) {
  return 0.92 + clamp((y - WORLD.minY) / (WORLD.maxY - WORLD.minY), -0.25, 1.15) * 0.14;
}

function getPlayerPose(p, t) {
  const seed = p.seed || 0;
  const inAtk = p.state === 'attack' || p.state === 'special' || p.state === 'cinematic';
  const kind = inAtk ? p.attackKind : (p.state === 'dash' ? 'dash' : (p.state === 'menu' ? 'menu' : 'idle'));
  let u = inAtk ? clamp01((p.attackT || 0) / (p.attackDur || 1)) : 0;
  if (kind === 'cinematic') u = 0.55;
  const walk = (p.state === 'idle' || p.state === 'menu') ? (p.moveAmt || 0) * (kind === 'menu' ? 0 : 1) : 0;
  const ph = p.walkPhase || 0;
  let bob = Math.sin(ph * 2) * 1.8 * walk + Math.sin(t * 2.2 + seed) * 0.75;
  let crouch = 0, lunge = 0, stance = inAtk ? 0.55 : 0, jump = 0;
  let hand = { x: 19 + Math.sin(t * 2.2 + seed) * 0.8, y: -49 + Math.sin(ph * 2) * 1.4 * walk };
  let wa = -1.0 + Math.sin(t * 1.7 + seed) * 0.045;
  let off = { x: -17 + Math.sin(ph) * 4.5 * walk, y: -49 + Math.sin(ph * 2 + 1.2) * 2 * walk };
  let fanOpen = 0.8;

  if (kind === 'menu') {
    hand = { x: 24, y: -57 }; wa = -1.42; off = { x: -18, y: -44 }; fanOpen = 1; bob = Math.sin(t * 2) * 0.8;
  } else if (kind === 'dash') {
    hand = { x: 6, y: -52 }; wa = -0.6; off = { x: -24, y: -57 }; fanOpen = 0.3; lunge = 5; crouch = 5;
  } else if (inAtk) {
    const table = {
      slash1: { w: { x: -8, y: -77, wa: -2.55 }, s: { x: 38, y: -47, wa: 0.62 }, ph: [0.26, 0.58] },
      slash2: { w: { x: 33, y: -54, wa: 1.05 }, s: { x: 25, y: -64, wa: -1.32 }, ph: [0.25, 0.56] },
      slash3: { w: { x: 1, y: -88, wa: -2.95 }, s: { x: 42, y: -50, wa: 0.40 }, ph: [0.30, 0.63] },
      heavy: { w: { x: -14, y: -74, wa: -2.9 }, s: { x: 43, y: -48, wa: 0.42 }, ph: [0.38, 0.60] },
      special: { w: { x: -8, y: -64, wa: -1.9 }, s: { x: 36, y: -62, wa: -0.18 }, ph: [0.34, 0.54] },
      cinematic: { w: { x: 10, y: -70, wa: -1.9 }, s: { x: 42, y: -55, wa: -0.18 }, ph: [0.15, 0.45] },
    };
    const P = table[kind];
    if (P) {
      const idleP = { x: hand.x, y: hand.y, wa };
      const wEnd = P.ph[0], sEnd = P.ph[1];
      if (u < wEnd) {
        const k = easeOutCubic(u / wEnd);
        hand = { x: lerp(idleP.x, P.w.x, k), y: lerp(idleP.y, P.w.y, k) };
        wa = lerp(idleP.wa, P.w.wa, k);
        lunge = -2 * k; crouch = 2 * k; stance = 1;
        off = { x: lerp(-17, -21, k), y: lerp(-49, -53, k) };
      } else {
        const sk = clamp01((u - wEnd) / (sEnd - wEnd));
        const k = easeOutCubic(sk);
        hand = { x: lerp(P.w.x, P.s.x, k), y: lerp(P.w.y, P.s.y, k) };
        wa = lerp(P.w.wa, P.s.wa, k);
        lunge = lerp(-3, kind === 'heavy' ? 10 : kind === 'special' ? 2 : kind === 'cinematic' ? 4 : 7, k);
        crouch = lerp(3, kind === 'heavy' ? 2 : 0, k);
        stance = 1;
        jump = (kind === 'slash3' || kind === 'heavy') ? -Math.sin(sk * Math.PI) * 5 : 0;
        if (kind === 'slash1') off = { x: lerp(-21, -8, k), y: lerp(-53, -46, k) };
        else if (kind === 'slash2') off = { x: lerp(-17, 8, k), y: lerp(-50, -44, k) };
        else if (kind === 'slash3') off = { x: lerp(-21, -28, k), y: lerp(-53, -62, k) };
        else if (kind === 'heavy') off = { x: lerp(-21, 4, k), y: lerp(-53, -53, k) };
        else if (kind === 'special') off = { x: lerp(-21, -25, k), y: lerp(-53, -58, k) };
        else if (kind === 'cinematic') off = { x: lerp(-17, 2, k), y: lerp(-50, -56, k) };
        if (u > sEnd) {
          const r = (u - sEnd) / (1 - sEnd);
          lunge = lerp(lunge, 2, r); crouch = lerp(crouch, 0, r); stance = lerp(1, 0.4, r);
        }
      }
      fanOpen = kind === 'cinematic' ? 1 : (u < wEnd ? lerp(0.82, 0.32, easeOutCubic(u / wEnd)) : lerp(0.32, 1, easeOutCubic((u - wEnd) / (sEnd - wEnd))));
    }
  }
  const hipY = -35 + crouch + bob + jump;
  const shY = hipY - 29;
  const headY = shY - 11.5;
  const stride = Math.sin(ph) * walk * 11 * (1 - stance);
  const liftA = Math.max(0, Math.cos(ph)) * walk * 5 * (1 - stance);
  const liftB = Math.max(0, -Math.cos(ph)) * walk * 5 * (1 - stance);
  let legL = { x: -10 - stance * 4 + stride, y: -liftA };
  let legR = { x: 10 + stance * 4 - stride, y: -liftB };
  if (kind === 'dash') { legL = { x: -15, y: -3 }; legR = { x: 14, y: -7 }; }
  else if (walk < 0.05 && !inAtk) { legL = { x: -11 - stance * 3, y: 0 }; legR = { x: 11 + stance * 3, y: 0 }; }
  return { kind, u, walk, ph, bob, crouch, lunge, stance, jump, hand, wa, off, fanOpen, hipY, shY, headY, legL, legR };
}

/* ---------- weapons ---------- */
function drawKatana(c, hx, hy, wa, len, pal) {
  c.save();
  c.translate(hx, hy);
  c.rotate(wa);
  // grip
  fillPoly(c, [[-11, -2.4], [0, -2.9], [0, 2.9], [-11, 2.4]], pal.grip || '#5e1716', '#280b0c', 1);
  for (let i = -9; i < -1; i += 3) strokeLine(c, [[i, -2.2], [i + 2, 2.2]], 'rgba(255,190,110,0.55)', 0.9);
  // tsuba guard
  fillEllipse(c, 1.6, 0, 2.5, 6.4, pal.guard || '#e8b45a');
  strokeEllipse(c, 1.6, 0, 2.5, 6.4, '#fff1c9', 0.8);
  // blade
  c.save();
  c.shadowColor = pal.glow || '#ff7a24';
  c.shadowBlur = 11;
  fillPoly(c, [[4, -2.8], [len - 8, -2.35], [len, 0.2], [len - 6, 2.1], [4, 2.7]], linGrad(c, 4, 0, len, 0, [[0, pal.blade || '#c9ced8'], [0.62, '#f5f8ff'], [1, pal.edge || '#fff0c0']]));
  fillPoly(c, [[4, -1.2], [len - 4, -0.7], [len - 5, 0.25], [4, 0.6]], rgba(pal.edge || '#ffe6b0', 0.82));
  c.restore();
  strokeLine(c, [[5, 2.1], [len - 7, 1.8]], rgba(pal.edge || '#ffe6b0', 0.85), 0.9);
  strokeLine(c, [[5, -2.5], [len - 9, -2.05]], 'rgba(255,255,255,0.5)', 0.7);
  c.restore();
}

function drawIceSword(c, hx, hy, wa, len, pal) {
  c.save();
  c.translate(hx, hy);
  c.rotate(wa);
  fillPoly(c, [[-11, -2.5], [0, -3], [0, 3], [-11, 2.5]], '#122234', '#060d16', 1);
  for (let i = -9; i < -1; i += 3) strokeLine(c, [[i, -2.3], [i + 2, 2.3]], '#6fb9df', 0.9);
  // jagged crossguard
  fillPoly(c, [[0, -8], [4, -5], [6, -2.4], [6, 2.4], [4, 5], [0, 8], [-2, 4], [-2, -4]], linGrad(c, 0, -8, 4, 8, [[0, '#e8fbff'], [0.5, '#5ba9e0'], [1, '#1d4c7a']]), '#d5f4ff', 1);
  c.save();
  c.shadowColor = '#48c8ff';
  c.shadowBlur = 13;
  fillPoly(c, [[6, -3.6], [12, -6.4], [18, -3.8], [26, -6.8], [33, -3.2], [42, -4.8], [len, 0], [43, 3.2], [34, 2.5], [27, 5.2], [19, 3.2], [12, 5.2], [6, 3.4]], linGrad(c, 6, -5, len, 5, [[0, '#bdeeff'], [0.4, '#58c5f3'], [0.72, '#e9fbff'], [1, '#9fe3ff']]), '#effcff', 1.3);
  c.restore();
  strokeLine(c, [[9, -1.4], [len - 8, -1.6]], 'rgba(255,255,255,0.75)', 1.1);
  strokeLine(c, [[17, 2.4], [36, 0.4]], 'rgba(27,90,146,0.6)', 1);
  strokeLine(c, [[25, -4.2], [31, 0.2]], 'rgba(255,255,255,0.5)', 0.8);
  // rune
  c.save();
  c.shadowColor = '#9fe9ff'; c.shadowBlur = 8;
  fillPoly(c, [[16, 0], [19, -2], [21, 0], [19, 2]], '#e9fcff');
  c.restore();
  // frost motes
  for (let i = 0; i < 3; i++) {
    const px = 12 + i * 13 + Math.sin(performance.now() * 0.004 + i) * 3;
    const py = -7 - (i % 2) * 3;
    fillPoly(c, [[px, py - 2.5], [px + 1.6, py], [px, py + 2.5], [px - 1.6, py]], 'rgba(205,245,255,0.8)');
  }
  c.restore();
}

function drawFan(c, hx, hy, angle, radius, open, pal, closed) {
  c.save();
  c.translate(hx, hy);
  c.rotate(angle);
  const op = closed ? 0.16 : open;
  c.save();
  c.shadowColor = pal.glow || '#86aaff';
  c.shadowBlur = 10;
  c.beginPath();
  c.moveTo(0, 0);
  c.arc(0, 0, radius, -op, op);
  c.closePath();
  c.fillStyle = linGrad(c, 0, 0, radius, 0, [[0, pal.inner || '#2f4f95'], [0.55, pal.mid || '#6c93de'], [1, pal.edge || '#e8f1ff']]);
  c.fill();
  c.restore();
  c.strokeStyle = pal.gold || '#f0c56d';
  c.lineWidth = 1.25;
  c.lineJoin = 'round';
  c.stroke();
  for (let i = 0; i <= 7; i++) {
    const a = lerp(-op, op, i / 7);
    const ex = Math.cos(a) * radius * 0.94, ey = Math.sin(a) * radius * 0.94;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(ex, ey);
    c.strokeStyle = i === 0 || i === 7 ? 'rgba(255,220,150,0.9)' : 'rgba(240,200,120,0.5)';
    c.lineWidth = i === 0 || i === 7 ? 1.5 : 0.9;
    c.stroke();
    fillEllipse(c, Math.cos(a) * radius * 1.0, Math.sin(a) * radius * 1.0, 1.6, 1.6, pal.tip || '#ffe5a6');
  }
  // small guard / pivot
  c.beginPath();
  c.arc(0, 0, 3, -op - 0.35, op + 0.35);
  c.strokeStyle = pal.gold || '#f0c56d';
  c.lineWidth = 2.1;
  c.stroke();
  fillEllipse(c, -1.5, 0, 3.2, 2.2, '#3a2415');
  fillEllipse(c, -1.5, 0, 1.1, 1.1, pal.gold || '#f0c56d');
  c.restore();
}

/* ============================================================
   SCORPION
   ============================================================ */
function drawScorpLeg(c, hx, hy, foot, back) {
  const kx = lerp(hx, foot.x, 0.52) + (foot.y < -1 ? 4.5 : 2.2);
  const ky = lerp(hy, foot.y, 0.52) - (foot.y < -1 ? 2 : 0);
  const dark = back ? '#111014' : '#18151a';
  const mid = back ? '#19161b' : '#221d23';
  limb(c, hx, hy, kx, ky, lerp(kx, foot.x, 0.4), lerp(ky, foot.y, 0.4), dark, 12);
  limb(c, kx, ky, lerp(kx, foot.x, 0.55), lerp(ky, foot.y, 0.55), foot.x, foot.y - 2.5, mid, 10);
  // knee guard
  fillEllipse(c, kx, ky, 5.8, 5.2, back ? '#2a201d' : '#3a2a22');
  strokeEllipse(c, kx, ky, 5.8, 5.2, back ? '#8a4720' : '#ff8a32', 1.2);
  fillEllipse(c, kx - 0.5, ky - 0.8, 2.2, 1.8, '#ffb35c');
  // boot
  fillPoly(c, [[foot.x - 6, foot.y - 6], [foot.x + 7, foot.y - 6], [foot.x + 10, foot.y + 1], [foot.x - 8, foot.y + 1]], back ? '#0c0b0e' : '#141116', '#3a3036', 1);
  strokeLine(c, [[foot.x - 4, foot.y - 4.5], [foot.x + 5, foot.y - 4.5]], back ? '#7d3f1d' : '#d86a24', 1.5);
}

function drawScorpion(c, p, pose, t) {
  const { hipY, shY, headY, legL, legR, hand, off, wa } = pose;
  const accent = '#ff7a24', gold = '#e8b45a';
  // dark crimson tattered cape behind
  const sway = Math.sin(t * 2.6) * 2.2 + 3;
  c.fillStyle = linGrad(c, 0, shY, 0, -6, [[0, '#7d1e1b'], [0.55, '#4e1315'], [1, '#290a0d']]);
  c.beginPath();
  c.moveTo(-15, shY + 2);
  c.quadraticCurveTo(-26 - sway * 0.5, shY + 24, -25 - sway, -11);
  c.lineTo(-16 - sway * 0.6, -4);
  c.lineTo(-9 - sway * 0.45, -15);
  c.lineTo(-1 - sway * 0.3, -3);
  c.lineTo(8 - sway * 0.5, -14);
  c.lineTo(15 - sway * 0.4, -2);
  c.quadraticCurveTo(21 + sway * 0.4, shY + 25, 15, shY + 2);
  c.closePath();
  c.fill();
  c.strokeStyle = 'rgba(255,150,70,0.32)'; c.lineWidth = 1.1;
  c.beginPath(); c.moveTo(-18 - sway * 0.5, -8); c.lineTo(-9 - sway * 0.45, -17); c.lineTo(-1 - sway * 0.3, -6); c.lineTo(8 - sway * 0.5, -16); c.stroke();
  // torn hem notch
  fillPoly(c, [[-15 - sway * 0.6, -5], [-11 - sway * 0.5, -11], [-8 - sway * 0.45, -14], [-12, -1]], 'rgba(15,6,8,0.45)');

  // back arm
  const osx = -14, osy = shY + 5;
  const oex = lerp(osx, off.x, 0.5) - 4, oey = lerp(osy, off.y, 0.5) + 2.5;
  limb(c, osx, osy, oex, oey, off.x, off.y, '#151217', 9);
  limb(c, lerp(oex, off.x, 0.35), lerp(oey, off.y, 0.35), off.x, off.y, '#262127', 7.5);
  strokeLine(c, [[lerp(oex, off.x, 0.55) - 1, lerp(oey, off.y, 0.55) - 2.6], [off.x - 1, off.y - 1]], accent, 2.2);
  fillEllipse(c, off.x, off.y, 4.2, 4.2, '#1b1619');
  strokeLine(c, [[off.x - 2.8, off.y - 1.2], [off.x + 2.8, off.y - 1.2]], '#ff9a3c', 1.6);

  // legs
  drawScorpLeg(c, -6, hipY, legL, true);
  drawScorpLeg(c, 6, hipY, legR, false);

  // waist wrap + tails
  c.fillStyle = '#1b161a';
  roundRect(c, -11.5, hipY - 5.5, 23, 10.5, 3); c.fill();
  fillPoly(c, [[-11, hipY - 3], [11, hipY - 3], [10, hipY + 4.5], [-9, hipY + 4.5]], '#8f201b');
  c.fillStyle = '#b23024';
  c.beginPath();
  c.moveTo(4, hipY + 1); c.quadraticCurveTo(12 + sway * 0.6, hipY + 12, 6 + sway * 1.7, -9); c.lineTo(12 + sway * 1.7, -10); c.quadraticCurveTo(17 + sway * 0.6, hipY + 11, 10, hipY);
  c.closePath(); c.fill();
  c.fillStyle = '#6e1a17';
  c.beginPath(); c.moveTo(-9, hipY + 2); c.quadraticCurveTo(-15 - sway * 0.8, hipY + 9, -13 - sway * 1.4, -15); c.lineTo(-8 - sway * 1.4, -14); c.quadraticCurveTo(-8 - sway * 0.5, hipY + 8, -4, hipY + 3); c.closePath(); c.fill();
  // belt medallion
  fillEllipse(c, 0, hipY, 4, 4, gold);
  fillEllipse(c, 0, hipY, 2.3, 2.3, '#ff8a2a');
  fillEllipse(c, -0.5, hipY - 0.6, 0.9, 0.9, '#fff0c2');

  // torso
  c.fillStyle = linGrad(c, -15, shY, 16, hipY, [[0, '#322b31'], [0.45, '#1c181d'], [1, '#100e12']]);
  c.beginPath();
  c.moveTo(-15, shY + 3);
  c.quadraticCurveTo(-18, shY + 16, -11, hipY - 2);
  c.lineTo(11, hipY - 2);
  c.quadraticCurveTo(18, shY + 16, 15, shY + 3);
  c.quadraticCurveTo(0, shY - 4, -15, shY + 3);
  c.fill();
  // crossed sashes
  strokeLine(c, [[-12.5, shY + 5], [5, hipY - 6.5]], '#9a241c', 4.4);
  strokeLine(c, [[12.5, shY + 5], [-4, hipY - 5.5]], '#701b16', 3.6);
  strokeLine(c, [[-12.5, shY + 4.5], [5, hipY - 7]], 'rgba(255,160,80,0.5)', 1.1);
  // chest armor plate
  fillPoly(c, [[-11.5, shY + 9], [0, shY + 6], [11.5, shY + 9], [8.5, shY + 18.5], [0, shY + 22], [-8.5, shY + 18.5]], linGrad(c, 0, shY + 6, 0, shY + 22, [[0, '#453a3c'], [0.55, '#2a2226'], [1, '#161317']]), '#5b4739', 1.1);
  fillPoly(c, [[-7.5, shY + 10], [0, shY + 8], [7.5, shY + 10], [5, shY + 16], [0, shY + 18.5], [-5, shY + 16]], 'rgba(255,255,255,0.045)', 'rgba(255,170,90,0.35)', 0.8);
  fillPoly(c, [[0, shY + 9.5], [3.4, shY + 12.5], [0, shY + 18], [-3.4, shY + 12.5]], accent, '#ffd58a', 0.8);
  // side ribs
  strokeLine(c, [[-8, shY + 22], [-6.5, hipY - 5]], '#413034', 1.6);
  strokeLine(c, [[8, shY + 22], [6.5, hipY - 5]], '#413034', 1.6);

  // shoulder guards
  fillEllipse(c, -16, shY + 4, 9.5, 7.2, '#241d20', -0.25);
  strokeEllipse(c, -16, shY + 4, 9.5, 7.2, '#5a4031', 1.3, -0.25);
  fillEllipse(c, 15.5, shY + 4, 10.5, 8.2, linGrad(c, 8, shY - 4, 23, shY + 12, [[0, '#4a3a33'], [1, '#211a1d']]), 0.25);
  strokeEllipse(c, 15.5, shY + 4, 10.5, 8.2, accent, 1.5, 0.25);
  fillEllipse(c, 14.5, shY + 1, 5.5, 2.4, 'rgba(255,180,100,0.22)', 0.2);
  fillEllipse(c, 19, shY + 7.5, 1.5, 1.5, gold);

  // neck
  fillPoly(c, [[-5, shY - 1], [5, shY - 1], [4.5, shY + 6], [-4.5, shY + 6]], '#110e12');

  // hood
  c.fillStyle = linGrad(c, -11, headY - 12, 11, headY + 12, [[0, '#39343d'], [0.5, '#1b171d'], [1, '#0d0b0f']]);
  c.beginPath();
  c.moveTo(0.5, headY - 14);
  c.quadraticCurveTo(13.5, headY - 11, 11.5, headY + 2);
  c.quadraticCurveTo(9.5, headY + 12, 0, headY + 13.5);
  c.quadraticCurveTo(-11.5, headY + 12, -12.5, headY + 1);
  c.quadraticCurveTo(-12.5, headY - 11, 0.5, headY - 14);
  c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.06)'; c.lineWidth = 1; c.stroke();
  fillPoly(c, [[-2, headY - 13], [-8, headY - 19.5], [4.5, headY - 13.5]], '#1b171c');
  // hood folds
  strokeLine(c, [[-10, headY - 6], [-8.5, headY + 5]], 'rgba(255,255,255,0.07)', 1.2);
  strokeLine(c, [[10, headY - 7], [9, headY + 3]], 'rgba(255,140,60,0.22)', 1.2);
  // face mask
  fillPoly(c, [[-7.5, headY - 3.5], [9, headY - 3.5], [7, headY + 10], [0.5, headY + 13.5], [-6, headY + 10]], linGrad(c, 0, headY - 3, 0, headY + 12, [[0, '#2e282d'], [1, '#161216']]), '#574432', 1.1);
  strokeLine(c, [[-4.5, headY + 3.5], [3.5, headY + 2.4]], '#8a6c48', 1.2);
  strokeLine(c, [[-3.5, headY + 7.5], [3, headY + 6.5]], '#8a6c48', 1.2);
  strokeLine(c, [[-2.5, headY + 11], [1.5, headY + 10.2]], '#6f5638', 1);
  // brow V
  fillPoly(c, [[-9, headY - 6.5], [1, headY - 2.2], [10.5, headY - 7], [9.5, headY - 3.2], [1, headY + 1.2], [-9, headY - 3]], '#0a090c');
  // eyes
  c.save();
  c.shadowColor = accent; c.shadowBlur = 10; c.fillStyle = '#ffe28c';
  fillPoly(c, [[-5.2, headY - 1.4], [0.4, headY - 0.1], [-1.2, headY + 1.6], [-5.6, headY + 0.6]], '#ffe28c');
  fillPoly(c, [[3.4, headY - 0.2], [9.2, headY - 2.2], [8.5, headY + 0.6], [4.8, headY + 1.3]], '#ffe28c');
  c.restore();

  // front arm
  const sx = 13, sy = shY + 4;
  const ex = lerp(sx, hand.x, 0.5) + 3, ey = lerp(sy, hand.y, 0.5) + 5.5;
  limb(c, sx, sy, ex, ey, hand.x, hand.y, '#1b171c', 10.5);
  limb(c, ex, ey, hand.x, hand.y, '#2d262b', 8.8);
  const bx = lerp(ex, hand.x, 0.52), by = lerp(ey, hand.y, 0.52);
  strokeLine(c, [[bx, by], [hand.x, hand.y]], '#3a261d', 8.6);
  strokeLine(c, [[bx, by - 2.7], [hand.x, hand.y - 2.7]], accent, 2);
  strokeLine(c, [[bx + 1, by + 2.6], [hand.x, hand.y + 2.6]], '#ffd28a', 0.8);
  fillEllipse(c, hand.x, hand.y, 4.6, 4.4, '#c7946c');
  fillEllipse(c, hand.x + 0.5, hand.y + 0.6, 2.2, 2.4, '#8d5d3e');
  // blade
  drawKatana(c, hand.x, hand.y, wa, 50, { blade: '#c9ced8', edge: '#fff0c2', glow: '#ff7a24', grip: '#6e1a17', guard: gold });
}

/* ============================================================
   SUB-ZERO
   ============================================================ */
function drawSubLeg(c, hx, hy, foot, back) {
  const kx = lerp(hx, foot.x, 0.52) + (foot.y < -1 ? 4.5 : 2.2);
  const ky = lerp(hy, foot.y, 0.52) - (foot.y < -1 ? 2 : 0);
  const dark = back ? '#0c1622' : '#122234';
  const mid = back ? '#132235' : '#1c3652';
  limb(c, hx, hy, kx, ky, lerp(kx, foot.x, 0.4), lerp(ky, foot.y, 0.4), dark, 12);
  limb(c, kx, ky, lerp(kx, foot.x, 0.55), lerp(ky, foot.y, 0.55), foot.x, foot.y - 2.5, mid, 10);
  // ice shin guard
  fillEllipse(c, kx, ky, 6, 5.4, back ? '#1d3a58' : '#28547c');
  strokeEllipse(c, kx, ky, 6, 5.4, back ? '#4c97c9' : '#8fe6ff', 1.3);
  fillPoly(c, [[kx - 1.5, ky - 13], [kx + 3, ky - 9], [kx + 1, ky - 5], [kx - 3, ky - 9]], 'rgba(180,240,255,0.55)');
  fillPoly(c, [[foot.x - 6, foot.y - 6], [foot.x + 7, foot.y - 6], [foot.x + 10, foot.y + 1], [foot.x - 8, foot.y + 1]], back ? '#080e17' : '#0d1622', '#3f6f94', 1);
  strokeLine(c, [[foot.x - 4, foot.y - 4.5], [foot.x + 5, foot.y - 4.5]], back ? '#3e78a4' : '#74c9ef', 1.5);
}

function drawSubZero(c, p, pose, t) {
  const { hipY, shY, headY, legL, legR, hand, off, wa } = pose;
  const accent = '#63d8ff', ice = '#c8f4ff';
  const sway = Math.sin(t * 2.5) * 1.8 + 2;

  // half cape / frost cloak behind
  c.fillStyle = linGrad(c, 0, shY, 0, -10, [[0, '#17395a'], [0.5, '#0f243c'], [1, '#091321']]);
  c.beginPath();
  c.moveTo(-16, shY + 3);
  c.quadraticCurveTo(-28 - sway * 0.5, shY + 24, -27 - sway, -8);
  c.lineTo(-21 - sway * 0.7, -2);
  c.lineTo(-14 - sway * 0.5, -11);
  c.lineTo(-8 - sway * 0.4, -20);
  c.lineTo(-2, shY + 12);
  c.closePath(); c.fill();
  c.strokeStyle = 'rgba(130,225,255,0.38)'; c.lineWidth = 1.2;
  c.beginPath(); c.moveTo(-16 - sway * 0.6, -9); c.quadraticCurveTo(-24 - sway * 0.4, shY + 26, -17, shY + 8); c.stroke();
  // icy hem crystals
  fillPoly(c, [[-27 - sway, -8], [-24 - sway * 0.85, -16], [-21 - sway * 0.7, -2]], 'rgba(150,230,255,0.55)');
  fillPoly(c, [[-14 - sway * 0.5, -11], [-11 - sway * 0.4, -18], [-8 - sway * 0.4, -9]], 'rgba(150,230,255,0.45)');

  // back arm
  const osx = -14, osy = shY + 5;
  const oex = lerp(osx, off.x, 0.5) - 4, oey = lerp(osy, off.y, 0.5) + 2.5;
  limb(c, osx, osy, oex, oey, off.x, off.y, '#0e1c2c', 9.5);
  limb(c, lerp(oex, off.x, 0.35), lerp(oey, off.y, 0.35), off.x, off.y, '#183550', 8);
  strokeLine(c, [[lerp(oex, off.x, 0.55) - 1, lerp(oey, off.y, 0.55) - 2.6], [off.x - 1, off.y - 1]], '#5cbbe6', 2.2);
  fillEllipse(c, off.x, off.y, 4.4, 4.4, '#152f48');
  strokeLine(c, [[off.x - 2.8, off.y - 1.2], [off.x + 2.8, off.y - 1.2]], accent, 1.6);

  // legs
  drawSubLeg(c, -6, hipY, legL, true);
  drawSubLeg(c, 6, hipY, legR, false);

  // waist tabard
  c.fillStyle = '#0f2135';
  roundRect(c, -11.5, hipY - 5.5, 23, 10.5, 3); c.fill();
  fillPoly(c, [[-11, hipY - 3.5], [11, hipY - 3.5], [10, hipY + 3.5], [-9, hipY + 3.5]], '#2a5c8a');
  // long blue tabard with split
  c.fillStyle = linGrad(c, 0, hipY, 0, -6, [[0, '#2b6396'], [0.55, '#1a3e64'], [1, '#10263f']]);
  c.beginPath(); c.moveTo(-7, hipY + 2); c.lineTo(-11 - sway * 0.6, -5); c.lineTo(-4 - sway * 0.5, -12); c.lineTo(0, -7); c.lineTo(2, hipY + 4); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(2, hipY + 2); c.lineTo(2 + sway * 0.6, -9); c.lineTo(9 + sway * 0.8, -5); c.lineTo(9, hipY + 2); c.closePath(); c.fill();
  strokeLine(c, [[-7, hipY + 1], [-11 - sway * 0.6, -5]], 'rgba(160,230,255,0.65)', 1.1);
  strokeLine(c, [[3, hipY + 1], [3 + sway * 0.6, -8]], 'rgba(160,230,255,0.55)', 1.1);
  // belt medallion (frost crystal)
  fillPoly(c, [[0, hipY - 4.5], [4, hipY], [0, hipY + 4.5], [-4, hipY]], ice, '#2c7eae', 1);
  fillPoly(c, [[0, hipY - 2.5], [2, hipY], [0, hipY + 2.5], [-2, hipY]], '#4fbfe9');

  // torso
  c.fillStyle = linGrad(c, -15, shY, 16, hipY, [[0, '#214868'], [0.45, '#132c44'], [1, '#0b1929']]);
  c.beginPath();
  c.moveTo(-15, shY + 3);
  c.quadraticCurveTo(-18, shY + 16, -11, hipY - 2);
  c.lineTo(11, hipY - 2);
  c.quadraticCurveTo(18, shY + 16, 15, shY + 3);
  c.quadraticCurveTo(0, shY - 4, -15, shY + 3);
  c.fill();
  // dark chest harness
  fillPoly(c, [[-13, shY + 5], [0, shY + 9], [13, shY + 5], [11, shY + 12], [0, shY + 16], [-11, shY + 12]], '#0b1a2b');
  // plate segments
  for (let i = 0; i < 3; i++) {
    const yy = shY + 15 + i * 6;
    strokeLine(c, [[-10 + i * 0.8, yy], [0, yy + 2.5], [10 - i * 0.8, yy]], i === 1 ? 'rgba(120,215,255,0.5)' : 'rgba(80,160,210,0.32)', 1.3);
  }
  // chest crystal emblem
  c.save(); c.shadowColor = accent; c.shadowBlur = 9;
  fillPoly(c, [[0, shY + 9], [4.5, shY + 15.5], [0, shY + 23], [-4.5, shY + 15.5]], linGrad(c, 0, shY + 9, 0, shY + 23, [[0, '#f2fdff'], [0.5, '#62cef5'], [1, '#1e6c9e']]), '#d7f7ff', 0.9);
  c.restore();
  strokeLine(c, [[0, shY + 11.5], [0, shY + 20.5]], 'rgba(255,255,255,0.55)', 0.8);

  // shoulder mantles + ice spikes
  fillEllipse(c, -16, shY + 4, 10, 7.6, '#173450', -0.25);
  strokeEllipse(c, -16, shY + 4, 10, 7.6, '#427ea8', 1.3, -0.25);
  fillEllipse(c, 15.5, shY + 4, 11, 8.6, linGrad(c, 8, shY - 4, 23, shY + 12, [[0, '#2b608a'], [1, '#132c45']]), 0.25);
  strokeEllipse(c, 15.5, shY + 4, 11, 8.6, '#8fe5ff', 1.5, 0.25);
  // ice shards on shoulders
  fillPoly(c, [[-23, shY - 1], [-28, shY - 12], [-19, shY - 4]], linGrad(c, -28, shY - 12, -18, shY, [[0, '#e9fbff'], [1, '#4aa9db']]), '#d6f7ff', 0.8);
  fillPoly(c, [[-17, shY - 2], [-19, shY - 14], [-12, shY - 4]], linGrad(c, -19, shY - 14, -12, shY, [[0, '#e9fbff'], [1, '#3c94c7']]), '#d6f7ff', 0.8);
  fillPoly(c, [[21, shY - 1], [27, shY - 13], [28, shY - 1]], linGrad(c, 22, shY - 13, 28, shY, [[0, '#f0fdff'], [1, '#52b5e5']]), '#e1f9ff', 0.8);
  fillPoly(c, [[15, shY - 3], [18, shY - 15], [23, shY - 3]], linGrad(c, 17, shY - 15, 23, shY, [[0, '#e9fbff'], [1, '#3f9ed1']]), '#d6f7ff', 0.8);
  fillEllipse(c, 16, shY + 7.6, 2.2, 2.2, '#b9efff');

  // neck
  fillPoly(c, [[-5, shY - 1], [5, shY - 1], [4.5, shY + 6], [-4.5, shY + 6]], '#0a1420');

  // hood
  c.fillStyle = linGrad(c, -11, headY - 12, 11, headY + 12, [[0, '#2d628c'], [0.5, '#153650'], [1, '#0a1b2c']]);
  c.beginPath();
  c.moveTo(0.5, headY - 14);
  c.quadraticCurveTo(13.5, headY - 11, 11.5, headY + 2);
  c.quadraticCurveTo(9.5, headY + 12, 0, headY + 13.5);
  c.quadraticCurveTo(-11.5, headY + 12, -12.5, headY + 1);
  c.quadraticCurveTo(-12.5, headY - 11, 0.5, headY - 14);
  c.fill();
  c.strokeStyle = 'rgba(150,230,255,0.22)'; c.lineWidth = 1; c.stroke();
  fillPoly(c, [[-2, headY - 13], [-8, headY - 19], [4.5, headY - 13.5]], '#122d46');
  // hood frost trim
  strokeLine(c, [[-11, headY - 4], [-9.5, headY + 7]], 'rgba(160,235,255,0.35)', 1.4);
  // mask
  fillPoly(c, [[-7.5, headY - 3.5], [9, headY - 3.5], [7, headY + 10], [0.5, headY + 13.5], [-6, headY + 10]], linGrad(c, 0, headY - 3, 0, headY + 12, [[0, '#7fcceb'], [0.5, '#3e90c2'], [1, '#1b527c']]), '#bdefff', 1);
  // mask vents
  strokeLine(c, [[-4.5, headY + 3.8], [4, headY + 2.8]], '#143a5a', 1.5);
  strokeLine(c, [[-3.8, headY + 7.5], [3.2, headY + 6.5]], '#143a5a', 1.5);
  strokeLine(c, [[-2.5, headY + 11], [1.8, headY + 10.2]], '#143a5a', 1.3);
  fillPoly(c, [[-2, headY + 3.2], [0.5, headY + 5.2], [-2, headY + 7]], 'rgba(230,252,255,0.6)');
  // brow
  fillPoly(c, [[-9, headY - 6.5], [1, headY - 2.2], [10.5, headY - 7], [9.5, headY - 3.2], [1, headY + 1.2], [-9, headY - 3]], '#07131f');
  // eyes
  c.save();
  c.shadowColor = accent; c.shadowBlur = 11; c.fillStyle = '#e9fbff';
  fillPoly(c, [[-5.2, headY - 1.4], [0.4, headY - 0.1], [-1.2, headY + 1.5], [-5.6, headY + 0.5]], '#bdf3ff');
  fillPoly(c, [[3.4, headY - 0.2], [9.2, headY - 2.2], [8.5, headY + 0.6], [4.8, headY + 1.2]], '#bdf3ff');
  c.restore();

  // front arm
  const sx = 13, sy = shY + 4;
  const ex = lerp(sx, hand.x, 0.5) + 3, ey = lerp(sy, hand.y, 0.5) + 5.5;
  limb(c, sx, sy, ex, ey, hand.x, hand.y, '#122b43', 11);
  limb(c, ex, ey, hand.x, hand.y, '#214d72', 9.3);
  const bx = lerp(ex, hand.x, 0.52), by = lerp(ey, hand.y, 0.52);
  strokeLine(c, [[bx, by], [hand.x, hand.y]], '#1a3d5e', 9);
  strokeLine(c, [[bx, by - 2.8], [hand.x, hand.y - 2.8]], accent, 2);
  fillEllipse(c, hand.x, hand.y, 4.6, 4.4, '#1b4262');
  fillEllipse(c, hand.x - 0.5, hand.y - 0.6, 2, 2, '#7fd6f5');
  // ice sword
  drawIceSword(c, hand.x, hand.y, wa, 52, {});
  // hanging frost motes
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.55 + i * 0.37) % 1;
    const px = 20 + i * 11 + Math.sin(t * 2 + i * 2) * 6;
    const py = -68 - k * 26;
    c.globalAlpha = (1 - k) * 0.8;
    fillPoly(c, [[px, py - 2.4], [px + 1.5, py], [px, py + 2.4], [px - 1.5, py]], '#c8f4ff');
    c.globalAlpha = 1;
  }
}

/* ============================================================
   KITANA
   ============================================================ */
function drawKitanaLeg(c, hx, hy, foot, back, t) {
  const kx = lerp(hx, foot.x, 0.52) + (foot.y < -1 ? 4.5 : 2);
  const ky = lerp(hy, foot.y, 0.52) - (foot.y < -1 ? 2 : 0);
  const skin = back ? '#b6886b' : '#dfaf8d';
  const skinHi = back ? '#9f7459' : '#efc4a2';
  // bare thigh
  limb(c, hx, hy, kx, ky, skin, 9.2);
  strokeLine(c, [[lerp(hx, kx, 0.2) - 1.5, lerp(hy, ky, 0.2)], [lerp(hx, kx, 0.72) - 1.5, lerp(hy, ky, 0.72)]], skinHi, 2.2);
  // thigh-high blue boot
  const bootTopX = lerp(hx, kx, 0.68), bootTopY = lerp(hy, ky, 0.68);
  limb(c, bootTopX, bootTopY, kx, ky, lerp(kx, foot.x, 0.55), lerp(ky, foot.y, 0.55), back ? '#111c38' : '#1a2c58', 9.6);
  limb(c, kx, ky, lerp(kx, foot.x, 0.55), lerp(ky, foot.y, 0.55), foot.x, foot.y - 2.5, back ? '#152447' : '#22396d', 9.2);
  // gold boot top trim
  const dx = kx - bootTopX, dy = ky - bootTopY, dl = Math.hypot(dx, dy) || 1;
  strokeLine(c, [[bootTopX - dy / dl * 4.8, bootTopY + dx / dl * 4.8], [bootTopX + dy / dl * 4.8, bootTopY - dx / dl * 4.8]], '#e8c16a', 2);
  // knee gold guard
  fillPoly(c, [[kx, ky - 6.2], [kx + 5, ky - 1.5], [kx + 1.5, ky + 4.5], [kx - 4, ky + 2.5], [kx - 4.5, ky - 2]], linGrad(c, kx, ky - 6, kx, ky + 4, [[0, '#ffe6a6'], [0.5, '#e2ab4f'], [1, '#8a5420']]), '#ffe9b6', 0.9);
  // boot
  fillPoly(c, [[foot.x - 5.5, foot.y - 6], [foot.x + 6.5, foot.y - 6], [foot.x + 9.5, foot.y + 1], [foot.x - 7.5, foot.y + 1]], back ? '#0c142c' : '#142248', '#d1a34e', 1);
  strokeLine(c, [[foot.x - 4, foot.y - 4.5], [foot.x + 5, foot.y - 4.5]], back ? '#6f5426' : '#e8c16a', 1.4);
}

function drawKitana(c, p, pose, t) {
  const { hipY, shY, headY, legL, legR, hand, off, wa } = pose;
  const accent = '#7ea6ff', gold = '#efc46d', skin = '#e3b28f', skinHi = '#f4cba9';
  const sway = Math.sin(t * 2.7) * 2.2 + 2;

  // back sash / long hip cloth behind
  c.fillStyle = linGrad(c, 0, shY, 0, -8, [[0, '#2b4c98'], [0.5, '#1a3067'], [1, '#0e1c40']]);
  c.beginPath();
  c.moveTo(-8, hipY - 2);
  c.quadraticCurveTo(-22 - sway * 0.7, hipY + 14, -19 - sway * 1.3, -10);
  c.lineTo(-12 - sway * 1.1, -5);
  c.lineTo(-6 - sway * 0.6, -14);
  c.lineTo(0, hipY + 4);
  c.closePath(); c.fill();
  c.strokeStyle = 'rgba(239,196,109,0.6)'; c.lineWidth = 1.1;
  c.beginPath(); c.moveTo(-19 - sway * 1.3, -10); c.lineTo(-12 - sway * 1.1, -5); c.stroke();

  // ponytail behind torso
  const hairSway = Math.sin(t * 3.1) * 4 + 2;
  c.fillStyle = '#0d0c12';
  c.beginPath();
  c.moveTo(-4, headY - 7);
  c.bezierCurveTo(-21, headY - 12, -27 - hairSway * 0.4, headY + 10, -22 - hairSway, -56);
  c.bezierCurveTo(-26 - hairSway, -44, -17 - hairSway * 0.5, -48, -15, headY + 14);
  c.bezierCurveTo(-12, headY + 2, -8, headY - 2, -4, headY - 3);
  c.closePath(); c.fill();
  c.strokeStyle = 'rgba(130,160,255,0.24)'; c.lineWidth = 1.1;
  c.beginPath(); c.moveTo(-13, headY - 1); c.bezierCurveTo(-24, headY + 8, -22 - hairSway * 0.6, -58, -22 - hairSway, -52); c.stroke();
  // hair tie
  fillEllipse(c, -10, headY - 2, 3.2, 2.4, gold, -0.5);

  // back arm holding off-hand fan
  const osx = -12.5, osy = shY + 5;
  const oex = lerp(osx, off.x, 0.5) - 3, oey = lerp(osy, off.y, 0.5) + 2.5;
  limb(c, osx, osy, oex, oey, off.x, off.y, skin, 7);
  strokeLine(c, [[osx, osy], [lerp(osx, oex, 0.6), lerp(osy, oey, 0.6)]], '#1a2c58', 7.4);
  strokeLine(c, [[lerp(oex, off.x, 0.45), lerp(oey, off.y, 0.45)], [off.x, off.y]], '#284285', 7);
  strokeLine(c, [[lerp(oex, off.x, 0.5), lerp(oey, off.y, 0.5)], [off.x, off.y]], gold, 1.4);
  fillEllipse(c, off.x, off.y, 3.6, 3.6, '#c99a79');
  const offFanAngle = (pose.kind === 'menu') ? 1.9 : (pose.kind === 'dash' ? 2.5 : 1.75 + Math.sin(t * 2.2) * 0.12);
  drawFan(c, off.x, off.y, offFanAngle, 17, 0.68, { inner: '#243f80', mid: '#4f78c7', edge: '#dbe9ff', glow: '#7ea6ff', gold, tip: '#ffe2a0' }, false);

  // legs
  drawKitanaLeg(c, -5, hipY, legL, true, t);
  drawKitanaLeg(c, 5, hipY, legR, false, t);

  // hips / high-slit battle skirt panels
  c.fillStyle = '#162a58';
  c.beginPath(); c.moveTo(-10, hipY - 5); c.quadraticCurveTo(-15, hipY + 3, -13, hipY + 10); c.lineTo(-5, hipY + 7); c.lineTo(-3, hipY - 3); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(10, hipY - 5); c.quadraticCurveTo(16, hipY + 3, 14, hipY + 11); c.lineTo(6, hipY + 8); c.lineTo(3, hipY - 3); c.closePath(); c.fill();
  c.strokeStyle = gold; c.lineWidth = 1.2;
  c.beginPath(); c.moveTo(-13, hipY + 10); c.lineTo(-5, hipY + 7); c.stroke();
  c.beginPath(); c.moveTo(14, hipY + 11); c.lineTo(6, hipY + 8); c.stroke();
  // front loincloth panel
  c.beginPath();
  c.moveTo(-5, hipY - 2);
  c.lineTo(-7 - sway * 0.4, -9);
  c.lineTo(0, -18);
  c.lineTo(7 + sway * 0.4, -8);
  c.lineTo(5, hipY - 2);
  c.closePath();
  c.fillStyle = linGrad(c, 0, hipY, 0, -16, [[0, '#3258ad'], [0.55, '#1d3674'], [1, '#10224e']]);
  c.fill();
  c.strokeStyle = 'rgba(239,196,109,0.85)'; c.lineWidth = 1.2;
  c.beginPath(); c.moveTo(-5, hipY - 2); c.lineTo(-7 - sway * 0.4, -9); c.lineTo(0, -18); c.lineTo(7 + sway * 0.4, -8); c.lineTo(5, hipY - 2); c.stroke();
  fillEllipse(c, 0, -11, 2.3, 2.3, 'rgba(140,180,255,0.65)');
  // gold hip belt
  fillPoly(c, [[-10.5, hipY - 4.5], [10.5, hipY - 4.5], [9.5, hipY + 1.5], [-9.5, hipY + 1.5]], linGrad(c, -10, 0, 10, 0, [[0, '#8e5a22'], [0.3, '#f0c877'], [0.55, '#ffe9b4'], [0.8, '#d49a44'], [1, '#7c4a1d']]), '#5d3512', 0.8);
  fillPoly(c, [[0, hipY - 5.8], [4, hipY - 1.5], [0, hipY + 3.2], [-4, hipY - 1.5]], '#2c7fb5', '#d8f1ff', 0.8);

  // midriff
  fillPoly(c, [[-8.5, hipY - 5], [8.5, hipY - 5], [9.5, shY + 27], [-9.5, shY + 27]], linGrad(c, -9, 0, 9, 0, [[0, '#c19070'], [0.45, skinHi], [0.7, skin], [1, '#a87a5e']]));
  strokeLine(c, [[0, hipY - 7], [0, shY + 27]], 'rgba(110,65,45,0.28)', 1);
  fillEllipse(c, 0, shY + 36, 1.2, 1.2, 'rgba(110,65,45,0.45)');

  // torso: blue corset with gold trim
  c.fillStyle = linGrad(c, -14, shY, 15, shY + 30, [[0, '#3157a8'], [0.45, '#1c3777'], [1, '#0f214c']]);
  c.beginPath();
  c.moveTo(-13, shY + 4.5);
  c.quadraticCurveTo(-15, shY + 11, -11, shY + 18);
  c.quadraticCurveTo(-9.5, shY + 24, -9.5, shY + 29);
  c.quadraticCurveTo(0, shY + 33, 9.5, shY + 29);
  c.quadraticCurveTo(9.5, shY + 24, 11, shY + 18);
  c.quadraticCurveTo(15, shY + 11, 13, shY + 4.5);
  c.quadraticCurveTo(0, shY + 9, -13, shY + 4.5);
  c.fill();
  // neckline curve skin + gold trim
  strokeLine(c, [[-13, shY + 4.5], [-6, shY + 7.5], [0, shY + 9.5], [6, shY + 7.5], [13, shY + 4.5]], gold, 2.1);
  strokeLine(c, [[-9.5, shY + 29], [0, shY + 32.5], [9.5, shY + 29]], gold, 2.1);
  // corset boning and blue gem
  for (const xx of [-6.5, 0, 6.5]) {
    strokeLine(c, [[xx, shY + 11 + Math.abs(xx) * 0.2], [xx * 0.82, shY + 27]], 'rgba(5,12,30,0.55)', 1.3);
  }
  strokeLine(c, [[-9, shY + 12], [-8.5, shY + 26]], 'rgba(150,190,255,0.25)', 1);
  c.save(); c.shadowColor = accent; c.shadowBlur = 8;
  fillPoly(c, [[0, shY + 13], [4, shY + 18.5], [0, shY + 24.5], [-4, shY + 18.5]], linGrad(c, 0, shY + 13, 0, shY + 24, [[0, '#f4f9ff'], [0.5, '#7fb2ff'], [1, '#2a55a8']]), '#dbe9ff', 0.8);
  c.restore();
  // side lacing hints
  strokeLine(c, [[-10, shY + 17], [-6, shY + 20]], 'rgba(240,200,120,0.55)', 1);
  strokeLine(c, [[10, shY + 17], [6, shY + 20]], 'rgba(240,200,120,0.55)', 1);

  // shoulders (bare, toned) + gold armlet
  fillEllipse(c, -12.5, shY + 5, 5.4, 5, skin, -0.2);
  fillEllipse(c, 13, shY + 5, 5.8, 5.2, skinHi, 0.2);
  strokeLine(c, [[10, shY + 1.5], [16, shY + 3.5]], gold, 2);
  // collar / neck
  fillPoly(c, [[-4, shY - 1], [4, shY - 1], [4.8, shY + 8], [-4.8, shY + 8]], linGrad(c, 0, shY - 1, 0, shY + 8, [[0, '#b98a6b'], [1, skin]]));
  // gold collar
  strokeLine(c, [[-8, shY + 2.5], [0, shY + 6], [8, shY + 2.5]], gold, 2.2);
  fillEllipse(c, 0, shY + 6, 1.8, 1.8, '#8fd0ff');

  // head
  fillEllipse(c, 0, headY, 10.4, 11.5, linGrad(c, -9, headY - 9, 9, headY + 10, [[0, '#f5ceac'], [0.55, skin], [1, '#ae7d60']]));
  // hair cap pulled back
  c.fillStyle = '#0e0d13';
  c.beginPath();
  c.moveTo(10.4, headY - 3);
  c.quadraticCurveTo(10.5, headY - 13, 0, headY - 13.5);
  c.quadraticCurveTo(-10, headY - 14, -11.6, headY - 3.5);
  c.quadraticCurveTo(-7, headY - 7, -3, headY - 8);
  c.quadraticCurveTo(5, headY - 7.5, 10.4, headY - 3);
  c.closePath(); c.fill();
  // side hair strands framing face
  fillPoly(c, [[-11, headY - 4], [-12.6, headY + 5], [-9.8, headY + 1], [-9.4, headY - 5]], '#0e0d13');
  fillPoly(c, [[10.2, headY - 4], [11.8, headY + 3.5], [9.6, headY - 0.5], [8.8, headY - 5]], '#0e0d13');
  strokeLine(c, [[-7, headY - 10], [2, headY - 11.5]], 'rgba(120,150,255,0.3)', 1.3);
  // brow + eyes (visible, fierce)
  strokeLine(c, [[-7.2, headY - 4.3], [-2.2, headY - 2.7]], '#1a1318', 1.7);
  strokeLine(c, [[2.2, headY - 2.8], [7.5, headY - 4.6]], '#1a1318', 1.7);
  c.save(); c.shadowColor = accent; c.shadowBlur = 5;
  fillPoly(c, [[-6.4, headY - 2.2], [-2.4, headY - 1.2], [-3.2, headY + 0.8], [-6.2, headY + 0.2]], '#111018');
  fillPoly(c, [[2.6, headY - 1.2], [6.8, headY - 2.4], [6.6, headY + 0.4], [3.2, headY + 0.9]], '#111018');
  fillEllipse(c, -4.6, headY - 0.4, 1.25, 1.25, '#cfe4ff');
  fillEllipse(c, 4.8, headY - 0.6, 1.25, 1.25, '#cfe4ff');
  fillEllipse(c, -4.3, headY - 0.7, 0.55, 0.55, '#ffffff');
  fillEllipse(c, 5.1, headY - 0.9, 0.55, 0.55, '#ffffff');
  c.restore();
  // blue mask over nose & mouth
  fillPoly(c, [[-8.2, headY + 2.3], [-2.8, headY + 0.8], [0, headY + 1.6], [2.8, headY + 0.8], [8.4, headY + 2.1], [7.2, headY + 8], [3, headY + 11.6], [-2.6, headY + 11.4], [-7, headY + 8]], linGrad(c, 0, headY + 1, 0, headY + 11, [[0, '#4a6fbe'], [0.5, '#27488d'], [1, '#132757']]), '#9db9ee', 0.9);
  strokeLine(c, [[0, headY + 1.5], [0, headY + 11]], 'rgba(230,240,255,0.4)', 1.2);
  strokeLine(c, [[-6.5, headY + 5.2], [-2, headY + 6.6]], 'rgba(15,25,60,0.6)', 1);
  strokeLine(c, [[6.5, headY + 5.2], [2, headY + 6.6]], 'rgba(15,25,60,0.6)', 1);
  fillPoly(c, [[-2, headY + 8.5], [0, headY + 9.5], [2, headY + 8.5], [0, headY + 10.8]], gold);
  // gold tiara
  fillPoly(c, [[-9.5, headY - 6.8], [-5, headY - 9.5], [0, headY - 7.6], [5, headY - 9.5], [9.8, headY - 6.6], [6.5, headY - 5.8], [0, headY - 6.4], [-6.2, headY - 5.8]], linGrad(c, -9, 0, 9, 0, [[0, '#9c6428'], [0.3, '#ffe4a3'], [0.55, '#f0bd62'], [1, '#8e5822']]), '#ffe8b4', 0.7);
  c.save(); c.shadowColor = '#8fb8ff'; c.shadowBlur = 7;
  fillPoly(c, [[0, headY - 8.6], [2.6, headY - 5.9], [0, headY - 3.6], [-2.6, headY - 5.9]], '#8fc2ff');
  c.restore();

  // front arm (bare upper arm, blue bracer)
  const sx = 12.5, sy = shY + 5;
  const ex = lerp(sx, hand.x, 0.5) + 2.5, ey = lerp(sy, hand.y, 0.5) + 4.5;
  limb(c, sx, sy, ex, ey, hand.x, hand.y, skin, 7.4);
  strokeLine(c, [[lerp(sx, ex, 0.2), lerp(sy, ey, 0.2) - 1.2], [lerp(sx, ex, 0.75), lerp(sy, ey, 0.75) - 1.2]], skinHi, 2);
  // blue bracer
  const bx = lerp(ex, hand.x, 0.38), by = lerp(ey, hand.y, 0.38);
  limb(c, bx, by, lerp(ex, hand.x, 0.75), lerp(ey, hand.y, 0.75), hand.x, hand.y, '#213c7b', 8.2);
  strokeLine(c, [[bx, by], [bx + 1, by + 1]], gold, 2.2);
  strokeLine(c, [[lerp(bx, hand.x, 0.8), lerp(by, hand.y, 0.8)], [hand.x, hand.y]], gold, 1.8);
  fillEllipse(c, hand.x, hand.y, 3.9, 3.7, skinHi);
  // primary fan
  drawFan(c, hand.x, hand.y, wa, 23, pose.fanOpen, { inner: '#27458b', mid: '#5a84d8', edge: '#eef5ff', glow: '#8fb4ff', gold, tip: '#ffe3a1' }, pose.fanOpen < 0.42);
}

function drawPlayer(c, p, t) {
  if (!p) return;
  const pose = getPlayerPose(p, t);
  const depth = actorDepth(p.y);
  c.save();
  const lx = pose.lunge * Math.cos(p.facing) * 0.65;
  const ly = pose.lunge * Math.sin(p.facing) * 0.35;
  c.translate(p.x + lx, p.y + ly);
  if (p.state === 'dead') {
    const u = clamp01((p.deadT || 0) / 0.7);
    c.rotate(-u * 1.15 * (p.dir || 1));
    c.globalAlpha = 0.9 - u * 0.25;
  } else if (p.invuln > 0 && p.hurtT > 0) {
    c.globalAlpha = 0.55 + 0.45 * Math.abs(Math.sin(t * 38));
  }
  c.scale((p.dir || 1) * depth, depth);
  if (p.char === 'scorpion') drawScorpion(c, p, pose, t);
  else if (p.char === 'subzero') drawSubZero(c, p, pose, t);
  else drawKitana(c, p, pose, t);
  c.restore();
}

/* ============================================================
   Portrait renderer (title cards + HUD medallion)
   ============================================================ */
function renderPortrait(canvas, char, mode) {
  if (!canvas) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.clientWidth || (mode === 'hud' ? 70 : 200);
  const h = canvas.clientHeight || (mode === 'hud' ? 70 : 160);
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const c = canvas.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, w, h);
  const f = FIGHTERS[char];
  const t = 0.8;
  if (mode === 'hud') {
    c.fillStyle = radGrad(c, w * 0.5, h * 0.38, 2, w * 0.75, [[0, rgba(f.accent, 0.32)], [0.55, '#241311'], [1, '#0b070a']]);
    c.fillRect(0, 0, w, h);
    c.save();
    c.translate(w * 0.5, h * 0.98);
    const sc = h / 112;
    c.scale(sc, sc);
    const fake = { char, x: 0, y: 0, facing: 0, dir: 1, state: 'menu', moveAmt: 0, walkPhase: 0, seed: 0.5 };
    c.save(); c.scale(1, 1);
    // draw actor relative to origin (feet at bottom)
    const pose = getPlayerPose(fake, t);
    if (char === 'scorpion') drawScorpion(c, fake, pose, t);
    else if (char === 'subzero') drawSubZero(c, fake, pose, t);
    else drawKitana(c, fake, pose, t);
    c.restore();
    c.restore();
    // soft top fade
    c.fillStyle = radGrad(c, w * 0.5, h * 0.45, w * 0.2, w * 0.62, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(8,5,8,0.42)']]);
    c.fillRect(0, 0, w, h);
    return;
  }
  // title card
  const bg = c.createRadialGradient(w * 0.5, h * 0.58, 4, w * 0.5, h * 0.55, w * 0.62);
  bg.addColorStop(0, rgba(f.accent, 0.34));
  bg.addColorStop(0.42, rgba(f.accent, 0.1));
  bg.addColorStop(1, 'rgba(8,5,8,0)');
  c.fillStyle = bg;
  c.fillRect(0, 0, w, h);
  // arcane ring behind fighter
  c.save();
  c.translate(w * 0.5, h * 0.56);
  c.strokeStyle = rgba(f.accent2 || f.accent, 0.22);
  c.lineWidth = 1.4;
  c.beginPath(); c.arc(0, 0, h * 0.37, 0, TAU); c.stroke();
  c.setLineDash([4, 8]);
  c.strokeStyle = rgba(f.accent, 0.36);
  c.beginPath(); c.arc(0, 0, h * 0.42, 0, TAU); c.stroke();
  c.setLineDash([]);
  // radial tick marks
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    c.beginPath();
    c.moveTo(Math.cos(a) * h * 0.33, Math.sin(a) * h * 0.33);
    c.lineTo(Math.cos(a) * h * 0.39, Math.sin(a) * h * 0.39);
    c.strokeStyle = rgba(f.accent, 0.34);
    c.stroke();
  }
  c.restore();
  // glow under hero
  drawGlow(c, w * 0.5, h * 0.82, w * 0.3, f.accent, 0.6);
  // actor
  c.save();
  c.translate(w * 0.5, h * 1.01);
  const sc = h / 150;
  c.scale(sc, sc);
  const fake = { char, x: 0, y: 0, facing: 0, dir: 1, state: 'menu', moveAmt: 0, walkPhase: 0, seed: 0.4 };
  const pose = getPlayerPose(fake, t);
  if (char === 'scorpion') drawScorpion(c, fake, pose, t);
  else if (char === 'subzero') drawSubZero(c, fake, pose, t);
  else drawKitana(c, fake, pose, t);
  c.restore();
  // floating sparks
  for (let i = 0; i < 9; i++) {
    const sx = w * (0.12 + hash(i * 3.1 + 1) * 0.78);
    const sy = h * (0.12 + ((hash(i * 7.3 + 2) + t * 0.06 * (0.4 + hash(i))) % 1) * 0.7);
    const a = 0.25 + hash(i * 1.7) * 0.4;
    fillEllipse(c, sx, sy, 1.2 + hash(i) * 1.3, 1.2 + hash(i) * 1.3, rgba(f.accent2 || f.accent, a));
  }
  // bottom fade into card body
  const fade = c.createLinearGradient(0, h * 0.72, 0, h);
  fade.addColorStop(0, 'rgba(12,8,11,0)');
  fade.addColorStop(1, 'rgba(12,8,11,0.92)');
  c.fillStyle = fade;
  c.fillRect(0, h * 0.7, w, h * 0.3);
}
