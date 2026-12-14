// Procedural fish portraits: every species is drawn from its catalog entry —
// body shape, palette, pattern and tail-beat — so a Void Angler never looks
// like a Pebble Perch, in the water, on the line, or in the log book.

import { TAU } from './seeded-random.js';

// size = body length in px. dir = 1 faces right, -1 faces left.
// bend = tail-beat phase; struggle adds violent thrash rotation.
export function drawFish(ctx, species, x, y, size, dir, t, opts = {}) {
  const [body, belly, fin] = species.colors;
  const shapeLen = [0.92, 1.12, 1.5][species.shape];
  const L = size * shapeLen;
  const H = size * [0.52, 0.42, 0.3][species.shape];
  const beat = Math.sin(t * (opts.thrash ? 22 : 7) + (opts.phase || 0));
  const rot = (opts.rotation || 0) + (opts.thrash ? Math.sin(t * 18) * 0.34 : Math.sin(t * 2.2 + (opts.phase || 0)) * 0.05);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(dir, 1);

  if (species.pattern === 'glow') {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, L * 0.95);
    glow.addColorStop(0, hexA(body, 0.5));
    glow.addColorStop(1, hexA(body, 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, L * 0.95, 0, TAU);
    ctx.fill();
  }

  // Tail fin, wagging with the beat.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.42, 0);
  ctx.quadraticCurveTo(-L * 0.72, -H * 0.75 + beat * H * 0.22, -L * 0.8, -H * 0.62 + beat * H * 0.3);
  ctx.quadraticCurveTo(-L * 0.64, beat * H * 0.16, -L * 0.8, H * 0.62 + beat * H * 0.3);
  ctx.quadraticCurveTo(-L * 0.72, H * 0.75 + beat * H * 0.22, -L * 0.42, 0);
  ctx.fill();

  // Body: a tapered almond, nose to the right.
  const grad = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
  grad.addColorStop(0, body);
  grad.addColorStop(0.55, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(L * 0.52, 0);
  ctx.quadraticCurveTo(L * 0.3, -H * 0.56, -L * 0.08, -H * 0.5);
  ctx.quadraticCurveTo(-L * 0.44, -H * 0.34, -L * 0.5, 0);
  ctx.quadraticCurveTo(-L * 0.44, H * 0.34, -L * 0.08, H * 0.5);
  ctx.quadraticCurveTo(L * 0.3, H * 0.56, L * 0.52, 0);
  ctx.fill();

  // Pattern, clipped to the body.
  ctx.save();
  ctx.clip();
  if (species.pattern === 'stripes') {
    ctx.fillStyle = hexA(fin, 0.75);
    for (let i = 0; i < 4; i++) {
      const sx = L * (0.26 - i * 0.19);
      ctx.beginPath();
      ctx.ellipse(sx, 0, L * 0.045, H * 0.56, 0.24, 0, TAU);
      ctx.fill();
    }
  } else if (species.pattern === 'bands') {
    ctx.fillStyle = hexA(fin, 0.55);
    for (let i = 0; i < 3; i++) ctx.fillRect(L * (0.18 - i * 0.26), -H / 2, L * 0.11, H);
  } else if (species.pattern === 'spots') {
    ctx.fillStyle = hexA(fin, 0.8);
    const spots = [[0.24, -0.16], [0.02, 0.14], [-0.2, -0.1], [0.34, 0.18], [-0.34, 0.16], [0.1, -0.3]];
    for (const [fx, fy] of spots) {
      ctx.beginPath();
      ctx.arc(L * fx, H * fy, H * 0.11, 0, TAU);
      ctx.fill();
    }
  } else if (species.pattern === 'glow') {
    ctx.fillStyle = 'rgba(255,255,230,0.95)';
    for (let i = 0; i < 5; i++) {
      const gx = L * (0.32 - i * 0.18);
      const pulse = 0.7 + 0.3 * Math.sin(t * 4 + i * 1.3);
      ctx.beginPath();
      ctx.arc(gx, H * 0.22, H * 0.07 * pulse + 1, 0, TAU);
      ctx.fill();
    }
    // The lure stalk every deep glowing fish seems to grow.
    ctx.strokeStyle = fin;
    ctx.lineWidth = Math.max(1.4, size * 0.03);
    ctx.beginPath();
    ctx.moveTo(L * 0.34, -H * 0.42);
    ctx.quadraticCurveTo(L * 0.52, -H * 0.95, L * 0.66, -H * 0.8);
    ctx.stroke();
    ctx.fillStyle = '#fff8c8';
    ctx.beginPath();
    ctx.arc(L * 0.67, -H * 0.79, H * 0.1 + 1.5, 0, TAU);
    ctx.fill();
  }
  // Scale sheen along the flank.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.ellipse(L * 0.08, -H * 0.24, L * 0.34, H * 0.13, -0.08, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Dorsal + pectoral fins.
  ctx.fillStyle = hexA(fin, 0.9);
  ctx.beginPath();
  ctx.moveTo(L * 0.12, -H * 0.46);
  ctx.quadraticCurveTo(-L * 0.08, -H * 0.92, -L * 0.3, -H * 0.4);
  ctx.quadraticCurveTo(-L * 0.06, -H * 0.34, L * 0.12, -H * 0.46);
  ctx.fill();
  ctx.beginPath();
  const flap = Math.sin(t * 9 + (opts.phase || 0)) * 0.3;
  ctx.moveTo(L * 0.14, H * 0.18);
  ctx.quadraticCurveTo(L * 0.02, H * (0.62 + flap * 0.2), -L * 0.14, H * 0.52);
  ctx.quadraticCurveTo(L * 0.02, H * 0.3, L * 0.14, H * 0.18);
  ctx.fill();

  // Gill curve, eye, mouth.
  ctx.strokeStyle = hexA(fin, 0.8);
  ctx.lineWidth = Math.max(1.2, size * 0.028);
  ctx.beginPath();
  ctx.arc(L * 0.3, 0, H * 0.34, -1.15, 1.15);
  ctx.stroke();
  const eyeR = Math.max(2.2, H * 0.11);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(L * 0.36, -H * 0.13, eyeR, 0, TAU); ctx.fill();
  ctx.fillStyle = '#14202a';
  ctx.beginPath(); ctx.arc(L * 0.375, -H * 0.13, eyeR * 0.55, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(L * 0.39, -H * 0.17, eyeR * 0.2, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(20,32,42,0.75)';
  ctx.lineWidth = Math.max(1.2, size * 0.03);
  ctx.beginPath();
  if (opts.thrash) ctx.arc(L * 0.47, H * 0.08, H * 0.1, 0, TAU);
  else { ctx.moveTo(L * 0.52, H * 0.04); ctx.quadraticCurveTo(L * 0.44, H * 0.12, L * 0.38, H * 0.1); }
  ctx.stroke();

  ctx.restore();
  // Where the hook sits, for the line to attach to.
  return { mouthX: x + dir * L * 0.5 * Math.cos(rot), mouthY: y + dir * L * 0.5 * Math.sin(rot) };
}

export function hexA(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}
