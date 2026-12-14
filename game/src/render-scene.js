// Scene rendering: sky, weather, water, the cutaway underwater world, the
// dock and its lanterns, the angler, the bending rod and the line itself.
// Each of the six spots paints its own mood from its palette + decor set.

import { SPOTS, dayPhase } from './fishing-spots.js';
import { WATER_Y, FLOOR_Y, schoolY } from './fish-behavior.js';
import { ANGLER, rodTip } from './cast-and-reel.js';
import { drawFish, hexA } from './render-fish.js';
import { clamp, lerp, TAU } from './seeded-random.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;

// Stable pseudo-random from an index, so decor never shimmers between frames.
const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export function drawScene(ctx, state, particles) {
  const spot = SPOTS[state.spotIdx];
  const t = state.t;
  const phase = dayPhase(state.clockMin);
  const night = phase.id === 'night' || spot.id === 'moonlit-deep' || spot.id === 'aurora-fjord';

  drawSky(ctx, state, spot, night);
  drawFarShore(ctx, state, spot);
  drawWaterBody(ctx, state, spot);
  drawUnderwaterDecor(ctx, state, spot);
  particles.drawAmbient(ctx, night ? '#9fe8ff' : '#dff6ff', t);

  // The ambient school, then the fish that matters.
  for (const fish of state.school) {
    drawFish(ctx, fish.species, fish.x, schoolY(fish) + Math.sin(fish.wobble) * 7,
      fish.size, fish.dir, t, { phase: fish.wobble });
  }
  drawHookedFish(ctx, state);
  drawLineAndBobber(ctx, state, spot);
  drawDockAndAngler(ctx, state, spot, night);
  drawWaterSurface(ctx, state, spot);
  particles.draw(ctx);
  drawWeatherOverlay(ctx, state);

  if (phase.tint !== 'rgba(255,255,255,0)') {
    ctx.fillStyle = phase.tint;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(230,240,255,${state.flash * 0.55})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  // Gentle vignette to keep the eye on the water.
  const vig = ctx.createRadialGradient(640, 400, 420, 640, 400, 880);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(2,8,18,0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function drawSky(ctx, state, spot, night) {
  const t = state.t;
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, spot.sky[0]);
  grad.addColorStop(0.62, spot.sky[1]);
  grad.addColorStop(1, spot.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, WATER_Y + 2);

  if (night || state.weatherIdx === 5) {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 110; i++) {
      const sx = hash(i * 3 + state.spotIdx) * VIEW_W;
      const sy = hash(i * 7 + 1) * (WATER_Y - 60);
      ctx.globalAlpha = 0.25 + 0.75 * Math.abs(Math.sin(t * 1.4 + i));
      ctx.fillRect(sx, sy, hash(i) > 0.9 ? 2.4 : 1.4, hash(i) > 0.9 ? 2.4 : 1.4);
    }
    ctx.globalAlpha = 1;
  }

  // Sun or moon rides the clock across the sky.
  const dayFrac = clamp((state.clockMin - 360) / 960, 0, 1);
  const orbX = lerp(180, 1120, dayFrac);
  const orbY = WATER_Y - 40 - Math.sin(dayFrac * Math.PI) * 190;
  const isMoon = night || state.clockMin > 1140;
  const orbGlow = ctx.createRadialGradient(orbX, orbY, 4, orbX, orbY, 130);
  orbGlow.addColorStop(0, isMoon ? 'rgba(200,220,255,0.55)' : 'rgba(255,190,90,0.65)');
  orbGlow.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = orbGlow;
  ctx.fillRect(orbX - 140, orbY - 140, 280, 280);
  ctx.fillStyle = isMoon ? '#eef3ff' : '#ffd98a';
  ctx.beginPath();
  ctx.arc(orbX, orbY, isMoon ? 26 : 34, 0, TAU);
  ctx.fill();
  if (isMoon) {
    ctx.fillStyle = spot.sky[1];
    ctx.beginPath();
    ctx.arc(orbX + 13, orbY - 7, 22, 0, TAU);
    ctx.fill();
  }

  if (state.weatherIdx === 5 || spot.id === 'aurora-fjord') drawAurora(ctx, t);

  // Clouds drift; storm clouds are heavier and lower.
  const stormy = state.weatherIdx === 4;
  for (let i = 0; i < (stormy ? 9 : 6); i++) {
    const cx = ((hash(i * 13 + state.spotIdx * 7) * 1500 + t * (stormy ? 26 : 9)) % 1500) - 110;
    const cy = 34 + hash(i * 5) * (stormy ? 90 : 120);
    const s = 46 + hash(i * 9) * 70;
    ctx.fillStyle = stormy ? 'rgba(40,48,66,0.85)' : night ? 'rgba(30,40,80,0.55)' : 'rgba(255,244,230,0.75)';
    for (const [ox, oy, r] of [[0, 0, 1], [-0.7, 0.16, 0.7], [0.72, 0.14, 0.78], [0.2, -0.3, 0.66]]) {
      ctx.beginPath();
      ctx.ellipse(cx + ox * s, cy + oy * s * 0.4, s * r, s * r * 0.34, 0, 0, TAU);
      ctx.fill();
    }
  }

  // Distant birds at dawn/dusk.
  if (!night && state.weatherIdx !== 4) {
    ctx.strokeStyle = 'rgba(30,26,50,0.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const bx = ((hash(i * 31) * 1400 + t * 22) % 1400) - 60;
      const by = 70 + hash(i * 17) * 90 + Math.sin(t * 2 + i) * 5;
      const flap = Math.sin(t * 7 + i * 2) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 11, by + flap);
      ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 4, bx + 11, by + flap);
      ctx.stroke();
    }
  }
}

function drawAurora(ctx, t) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let band = 0; band < 3; band++) {
    const colors = ['rgba(74,232,184,0.30)', 'rgba(87,182,232,0.24)', 'rgba(176,127,232,0.20)'];
    ctx.fillStyle = colors[band];
    ctx.beginPath();
    ctx.moveTo(-40, 120 + band * 34);
    for (let x = -40; x <= 1320; x += 60) {
      const y = 96 + band * 36 + Math.sin(x * 0.006 + t * 0.55 + band * 1.7) * 34
        + Math.sin(x * 0.017 - t * 0.8) * 12;
      ctx.lineTo(x, y);
    }
    for (let x = 1320; x >= -40; x -= 60) {
      const y = 170 + band * 36 + Math.sin(x * 0.006 + t * 0.55 + band * 1.7) * 34;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawFarShore(ctx, state, spot) {
  const t = state.t;
  ctx.fillStyle = hexA(spot.land, 0.72);
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= VIEW_W; x += 40) {
    const peak = spot.decor === 'fjord' || spot.decor === 'reef' ? 120 : 64;
    const y = WATER_Y - 8 - Math.abs(Math.sin(x * 0.004 + state.spotIdx * 2.4)) * peak
      - hash(Math.floor(x / 40) + state.spotIdx * 40) * 26;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW_W, WATER_Y);
  ctx.closePath();
  ctx.fill();

  // A little lighthouse on the far point, sweeping its beam at night.
  const lx = 1152, ly = WATER_Y - 96;
  ctx.fillStyle = '#f2ead8';
  ctx.fillRect(lx - 11, ly, 22, 92);
  ctx.fillStyle = '#c94a4a';
  ctx.fillRect(lx - 11, ly + 22, 22, 15);
  ctx.fillRect(lx - 11, ly + 56, 22, 15);
  ctx.fillStyle = '#2a2f3e';
  ctx.fillRect(lx - 14, ly - 14, 28, 15);
  const beamOn = state.clockMin > 1050 || spot.id === 'moonlit-deep' || spot.id === 'aurora-fjord';
  ctx.fillStyle = beamOn ? '#ffe9a8' : '#8a94a8';
  ctx.beginPath();
  ctx.arc(lx, ly - 6, 6, 0, TAU);
  ctx.fill();
  if (beamOn) {
    const a = Math.sin(t * 0.45) * 0.5 - 2.75;
    const beam = ctx.createLinearGradient(lx, ly - 6, lx + Math.cos(a) * 430, ly - 6 + Math.sin(a) * 430);
    beam.addColorStop(0, 'rgba(255,233,168,0.30)');
    beam.addColorStop(1, 'rgba(255,233,168,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(lx, ly - 6);
    ctx.lineTo(lx + Math.cos(a - 0.07) * 430, ly - 6 + Math.sin(a - 0.07) * 430);
    ctx.lineTo(lx + Math.cos(a + 0.07) * 430, ly - 6 + Math.sin(a + 0.07) * 430);
    ctx.closePath();
    ctx.fill();
  }

  if (spot.decor === 'mangrove') {
    ctx.strokeStyle = '#1d3326';
    ctx.lineWidth = 7;
    for (let i = 0; i < 7; i++) {
      const tx = 420 + i * 128 + hash(i * 3) * 40;
      ctx.beginPath();
      ctx.moveTo(tx, WATER_Y + 4);
      ctx.quadraticCurveTo(tx + 12, WATER_Y - 90, tx - 8, WATER_Y - 150 - hash(i) * 50);
      ctx.stroke();
      ctx.fillStyle = 'rgba(34,74,48,0.9)';
      ctx.beginPath();
      ctx.ellipse(tx - 8, WATER_Y - 168 - hash(i) * 50, 62, 30, 0, 0, TAU);
      ctx.fill();
    }
  }
}

function drawWaterBody(ctx, state, spot) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, VIEW_H);
  grad.addColorStop(0, spot.water[0]);
  grad.addColorStop(1, spot.water[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, VIEW_W, VIEW_H - WATER_Y);

  // Sun/moon glitter path and god rays.
  const dayFrac = clamp((state.clockMin - 360) / 960, 0, 1);
  const orbX = lerp(180, 1120, dayFrac);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const rx = orbX - 190 + i * 92 + Math.sin(state.t * 0.7 + i) * 14;
    const ray = ctx.createLinearGradient(rx, WATER_Y, rx + 130, FLOOR_Y);
    ray.addColorStop(0, 'rgba(255,240,200,0.13)');
    ray.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(rx, WATER_Y);
    ctx.lineTo(rx + 54, WATER_Y);
    ctx.lineTo(rx + 190, FLOOR_Y);
    ctx.lineTo(rx + 90, FLOOR_Y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawUnderwaterDecor(ctx, state, spot) {
  const t = state.t;
  // Seabed.
  ctx.fillStyle = spot.decor === 'fjord' ? '#9fc4cc' : spot.decor === 'coral' ? '#c9a86a' : '#274b52';
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H);
  for (let x = 0; x <= VIEW_W; x += 48) {
    ctx.lineTo(x, FLOOR_Y + Math.sin(x * 0.01 + state.spotIdx) * 12 + hash(x / 48) * 8);
  }
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.closePath();
  ctx.fill();

  // Kelp / reeds swaying from the floor.
  const kelpColor = spot.decor === 'coral' ? '#2e9a72' : spot.decor === 'fjord' ? '#2a7a8c' : '#1f6e52';
  ctx.strokeStyle = kelpColor;
  for (let i = 0; i < 26; i++) {
    const kx = 330 + hash(i * 11 + state.spotIdx * 90) * 930;
    const kh = 60 + hash(i * 7) * 150;
    ctx.lineWidth = 3 + hash(i * 3) * 4;
    ctx.beginPath();
    ctx.moveTo(kx, FLOOR_Y + 16);
    ctx.quadraticCurveTo(kx + Math.sin(t * 1.1 + i) * 16, FLOOR_Y - kh * 0.55,
      kx + Math.sin(t * 1.4 + i * 2) * 26, FLOOR_Y - kh);
    ctx.stroke();
  }

  if (spot.decor === 'coral' || spot.decor === 'lagoon') {
    const coralColors = ['#ff8fb0', '#ffb36b', '#b07fe8', '#ff6a7a'];
    for (let i = 0; i < 15; i++) {
      const cx = 370 + hash(i * 19 + state.spotIdx) * 880;
      const cy = FLOOR_Y + 4 - hash(i * 5) * 22;
      const s = 15 + hash(i * 13) * 30;
      ctx.fillStyle = coralColors[i % coralColors.length];
      for (let b = 0; b < 4; b++) {
        ctx.beginPath();
        ctx.ellipse(cx + (b - 1.5) * s * 0.4, cy - s * (0.3 + hash(i + b) * 0.5), s * 0.3, s * 0.52, (b - 1.5) * 0.3, 0, TAU);
        ctx.fill();
      }
    }
  }
  if (spot.decor === 'mangrove') {
    ctx.strokeStyle = '#3a2c1e';
    ctx.lineWidth = 9;
    for (let i = 0; i < 9; i++) {
      const rx = 400 + i * 104 + hash(i * 7) * 30;
      ctx.beginPath();
      ctx.moveTo(rx, WATER_Y - 6);
      ctx.quadraticCurveTo(rx + 34, WATER_Y + 120, rx + 66, FLOOR_Y + 10);
      ctx.stroke();
    }
  }
  if (spot.decor === 'deep' || spot.decor === 'fjord') {
    // Glowing vents / ice shards on the floor.
    for (let i = 0; i < 11; i++) {
      const vx = 380 + hash(i * 23 + state.spotIdx) * 860;
      const glow = ctx.createRadialGradient(vx, FLOOR_Y, 2, vx, FLOOR_Y, 66);
      glow.addColorStop(0, hexA(spot.accent, 0.4));
      glow.addColorStop(1, hexA(spot.accent, 0));
      ctx.fillStyle = glow;
      ctx.fillRect(vx - 70, FLOOR_Y - 70, 140, 84);
      ctx.fillStyle = hexA(spot.accent, 0.85);
      ctx.beginPath();
      ctx.moveTo(vx - 13, FLOOR_Y + 14);
      ctx.lineTo(vx, FLOOR_Y - 26 - hash(i) * 30);
      ctx.lineTo(vx + 13, FLOOR_Y + 14);
      ctx.closePath();
      ctx.fill();
    }
  }
  if (spot.decor === 'reef') {
    ctx.fillStyle = '#33404e';
    for (let i = 0; i < 13; i++) {
      const rx = 350 + hash(i * 29) * 900;
      const rh = 36 + hash(i * 7) * 96;
      ctx.beginPath();
      ctx.moveTo(rx - 42, FLOOR_Y + 18);
      ctx.lineTo(rx - 8, FLOOR_Y - rh);
      ctx.lineTo(rx + 30, FLOOR_Y - rh * 0.55);
      ctx.lineTo(rx + 48, FLOOR_Y + 18);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawHookedFish(ctx, state) {
  const c = state.cast;
  if (!c || !c.species) return;
  const t = state.t;
  const size = clamp(58 + c.caught.kg * 7.5, 62, 196);
  if (state.phase === 'fight') {
    const dir = c.surgePhase === 'surge' ? c.surgeDir : (c.fishX > 560 ? 1 : -1);
    const leaping = c.distance < 0.3 && Math.sin(t * 2.6) > 0.55;
    const fy = leaping ? WATER_Y - 44 - Math.sin(t * 2.6) * 26 : c.fishY;
    drawFish(ctx, c.species, c.fishX, fy, size, dir, t,
      { thrash: true, rotation: leaping ? dir * -0.5 : 0 });
    c.mouthX = c.fishX + dir * size * 0.55;
    c.mouthY = fy;
  } else if (state.phase === 'caught') {
    // The victory leap: an arc from the water into the dock crate.
    const k = clamp(c.leapT, 0, 1);
    const x = lerp(c.fishX || 640, 322, k);
    const y = lerp(WATER_Y + 10, WATER_Y - 26, k) - Math.sin(k * Math.PI) * 190;
    drawFish(ctx, c.species, x, y, size * (1 - k * 0.25), -1, t,
      { thrash: k < 1, rotation: -0.7 + k * 1.5 });
    c.mouthX = x - size * 0.5;
    c.mouthY = y;
  }
}

function drawLineAndBobber(ctx, state, spot) {
  const c = state.cast;
  const tip = rodTip(state);
  const t = state.t;
  ctx.strokeStyle = 'rgba(240,248,255,0.92)';
  ctx.lineWidth = 1.8;

  if (!c || state.phase === 'aim') {
    // Idle line dangling from the tip, bait swinging gently.
    const bx = tip.x + 26 + Math.sin(t * 1.6) * 7;
    const by = tip.y + 118 + Math.cos(t * 1.6) * 5;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 30, tip.y + 60, bx, by);
    ctx.stroke();
    drawBait(ctx, state, bx, by);
    return;
  }

  if (state.phase === 'charging') {
    // Aim guide: dotted arc preview of the throw.
    const speed = (430 + c.power * 620) * 1.05;
    let px = tip.x, py = tip.y;
    let vx = Math.cos(c.angle) * speed, vy = Math.sin(c.angle) * speed;
    ctx.fillStyle = 'rgba(255,230,160,0.85)';
    for (let i = 0; i < 26; i++) {
      vy += 780 * 0.055;
      px += vx * 0.055; py += vy * 0.055;
      if (py > WATER_Y) break;
      if (i % 2 === 0) { ctx.beginPath(); ctx.arc(px, py, 3.2, 0, TAU); ctx.fill(); }
    }
    drawBait(ctx, state, tip.x + 14, tip.y + 16);
    return;
  }

  if (state.phase === 'casting') {
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + c.x) / 2, Math.min(tip.y, c.y) - 30, c.x, c.y);
    ctx.stroke();
    drawBait(ctx, state, c.x, c.y);
    return;
  }

  if (state.phase === 'waiting' || state.phase === 'bite') {
    const bobY = WATER_Y - 4 + Math.sin(t * 2.4) * 3 + c.dip * 13;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + c.bobberX) / 2, Math.min(tip.y, bobY) + 46, c.bobberX, bobY);
    ctx.stroke();
    // Sinking line to the lure at depth.
    ctx.strokeStyle = 'rgba(220,240,255,0.55)';
    ctx.beginPath();
    ctx.moveTo(c.bobberX, bobY);
    ctx.quadraticCurveTo(c.bobberX + Math.sin(t * 1.8) * 12, (bobY + c.lureY) / 2, c.bobberX + 6, c.lureY);
    ctx.stroke();
    drawBait(ctx, state, c.bobberX + 6, c.lureY);
    // Bobber: red-and-white lantern float.
    ctx.fillStyle = '#e8483f';
    ctx.beginPath(); ctx.arc(c.bobberX, bobY, 10, Math.PI, TAU); ctx.fill();
    ctx.fillStyle = '#fff6e8';
    ctx.beginPath(); ctx.arc(c.bobberX, bobY, 10, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(c.bobberX - 1.6, bobY - 20, 3.2, 11);
    ctx.beginPath(); ctx.arc(c.bobberX, bobY - 22, 3.6, 0, TAU); ctx.fill();
    if (state.phase === 'bite') {
      const pulse = 1 + Math.sin(t * 18) * 0.16;
      ctx.save();
      ctx.translate(c.bobberX, bobY - 74);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#ffdf4a';
      ctx.strokeStyle = '#7a4a00';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 27, 0, TAU);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#7a2a00';
      ctx.font = '900 40px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, 2);
      ctx.restore();
    }
    return;
  }

  if (state.phase === 'fight' || state.phase === 'caught') {
    const mx = c.mouthX ?? c.fishX;
    const my = c.mouthY ?? c.fishY;
    const taut = state.phase === 'fight' ? c.tension / 100 : 0.3;
    ctx.strokeStyle = taut > 0.86 ? 'rgba(255,120,100,0.98)' : 'rgba(240,248,255,0.95)';
    ctx.lineWidth = 1.6 + taut * 1.3;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    const sag = (1 - taut) * 90;
    ctx.quadraticCurveTo((tip.x + mx) / 2, (tip.y + my) / 2 + sag, mx, my);
    ctx.stroke();
    // Spray where the line cuts the surface.
    if (my > WATER_Y) {
      const cutX = lerp(tip.x, mx, (WATER_Y - tip.y) / Math.max(1, my - tip.y));
      ctx.fillStyle = 'rgba(230,248,255,0.9)';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(cutX + Math.sin(t * 13 + i * 2.4) * 9, WATER_Y - 3 - Math.abs(Math.sin(t * 9 + i)) * 9, 2.4, 0, TAU);
        ctx.fill();
      }
    }
  }
}

function drawBait(ctx, state, x, y) {
  const colors = ['#e88a9a', '#ff9a5a', '#b8ff7a', '#d8e4ee', '#ff7a6a', '#f2d13a', '#c8b8ff', '#4ae8d8'];
  ctx.fillStyle = colors[state.baitIdx];
  ctx.beginPath();
  ctx.ellipse(x, y, 8, 5.5, 0.5, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(240,248,255,0.9)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(x + 5, y + 7, 5, -0.4, 2.4);
  ctx.stroke();
  if (state.baitIdx === 2 || state.baitIdx === 7) {
    const glow = ctx.createRadialGradient(x, y, 1, x, y, 34);
    glow.addColorStop(0, hexA(colors[state.baitIdx], 0.55));
    glow.addColorStop(1, hexA(colors[state.baitIdx], 0));
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, 34, 0, TAU); ctx.fill();
  }
}

function drawDockAndAngler(ctx, state, spot, night) {
  const t = state.t;
  // Dock planks and posts.
  ctx.fillStyle = '#6e4a2e';
  ctx.fillRect(-10, ANGLER.feetY, 356, 15);
  ctx.fillStyle = '#835c39';
  for (let x = 2; x < 346; x += 44) ctx.fillRect(x, ANGLER.feetY, 40, 6);
  ctx.fillStyle = '#54381f';
  for (const px of [26, 150, 292, 338]) ctx.fillRect(px, ANGLER.feetY + 10, 15, 190);
  // Crates, bucket, coiled rope: a working dock.
  ctx.fillStyle = '#8a6238';
  ctx.fillRect(38, ANGLER.feetY - 42, 46, 42);
  ctx.fillRect(48, ANGLER.feetY - 78, 38, 36);
  ctx.strokeStyle = '#5e4020';
  ctx.lineWidth = 3;
  ctx.strokeRect(38, ANGLER.feetY - 42, 46, 42);
  ctx.strokeRect(48, ANGLER.feetY - 78, 38, 36);
  ctx.fillStyle = '#4a6e7e';
  ctx.beginPath();
  ctx.moveTo(286, ANGLER.feetY - 34);
  ctx.lineTo(330, ANGLER.feetY - 34);
  ctx.lineTo(324, ANGLER.feetY);
  ctx.lineTo(292, ANGLER.feetY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#c9b088';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(128, ANGLER.feetY - 4, 26, 8, 0, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(128, ANGLER.feetY - 10, 19, 6, 0, 0, TAU);
  ctx.stroke();

  // Lantern posts: the namesake glow.
  for (const lx of [96, 318]) {
    ctx.fillStyle = '#3a2c1e';
    ctx.fillRect(lx - 3, ANGLER.feetY - 132, 6, 132);
    const flicker = 0.86 + Math.sin(t * 11 + lx) * 0.08 + Math.sin(t * 23 + lx * 2) * 0.06;
    const glow = ctx.createRadialGradient(lx, ANGLER.feetY - 142, 2, lx, ANGLER.feetY - 142, 92 * flicker);
    glow.addColorStop(0, 'rgba(255,196,90,0.55)');
    glow.addColorStop(1, 'rgba(255,196,90,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ANGLER.feetY - 142, 92 * flicker, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#2c2118';
    ctx.fillRect(lx - 11, ANGLER.feetY - 160, 22, 30);
    ctx.fillStyle = '#ffcf7a';
    ctx.fillRect(lx - 7, ANGLER.feetY - 156, 14, 22);
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.ellipse(lx, ANGLER.feetY - 145, 4.5, 8 * flicker, 0, 0, TAU);
    ctx.fill();
  }

  drawAngler(ctx, state);
}

function drawAngler(ctx, state) {
  const t = state.t;
  const tip = rodTip(state);
  const lean = state.phase === 'fight' ? (state.cast.tension / 100) * 10 : Math.sin(t * 1.4) * 1.6;
  const hipX = ANGLER.x + lean * 0.4;
  const hipY = ANGLER.feetY - 52;
  const shoulderX = ANGLER.x + 8 + lean;
  const shoulderY = ANGLER.feetY - 104;

  // Legs and boots.
  ctx.strokeStyle = '#33506e';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(ANGLER.x - 14, ANGLER.feetY - 4);
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(ANGLER.x + 22, ANGLER.feetY - 4);
  ctx.stroke();
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(ANGLER.x - 28, ANGLER.feetY - 8, 26, 9);
  ctx.fillRect(ANGLER.x + 12, ANGLER.feetY - 8, 26, 9);

  // Coat body.
  ctx.fillStyle = '#c2543a';
  ctx.beginPath();
  ctx.moveTo(hipX - 19, hipY + 8);
  ctx.quadraticCurveTo(shoulderX - 20, shoulderY + 16, shoulderX - 13, shoulderY - 6);
  ctx.lineTo(shoulderX + 17, shoulderY - 6);
  ctx.quadraticCurveTo(shoulderX + 22, shoulderY + 30, hipX + 19, hipY + 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(shoulderX - 4, shoulderY - 2, 7, 46);

  // Head, hat, scarf.
  const headX = shoulderX + 4, headY = shoulderY - 26;
  ctx.fillStyle = '#f2c49a';
  ctx.beginPath();
  ctx.arc(headX, headY, 16, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#2a2f3e';
  ctx.beginPath();
  ctx.arc(headX + 8, headY - 2, 2.4, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#8a5a3a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(headX + 7, headY + 5, 5, 0.2, 1.7);
  ctx.stroke();
  ctx.fillStyle = '#e8a83a';
  ctx.beginPath();
  ctx.ellipse(headX, headY - 11, 27, 7, -0.08, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(headX - 1, headY - 18, 15, 11, 0, Math.PI, TAU);
  ctx.fill();
  ctx.fillStyle = '#2e7a8c';
  ctx.fillRect(shoulderX - 12, shoulderY - 14, 30, 10);
  ctx.beginPath();
  ctx.moveTo(shoulderX - 12, shoulderY - 6);
  ctx.quadraticCurveTo(shoulderX - 34 - Math.sin(t * 3) * 5, shoulderY + 16, shoulderX - 26, shoulderY + 34);
  ctx.lineTo(shoulderX - 12, shoulderY + 22);
  ctx.closePath();
  ctx.fill();

  // Arms to the rod grip; the rod itself bends with the fight.
  const gripX = ANGLER.x + 34, gripY = ANGLER.feetY - 96;
  ctx.strokeStyle = '#c2543a';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(shoulderX + 8, shoulderY + 8);
  ctx.quadraticCurveTo(shoulderX + 34, shoulderY + 26, gripX + 16, gripY + 12);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(shoulderX + 2, shoulderY + 14);
  ctx.quadraticCurveTo(shoulderX + 26, shoulderY + 40, gripX + 2, gripY + 20);
  ctx.stroke();
  ctx.fillStyle = '#f2c49a';
  ctx.beginPath(); ctx.arc(gripX + 16, gripY + 12, 7, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(gripX + 2, gripY + 20, 7, 0, TAU); ctx.fill();

  const rodColors = ['#c8a86a', '#8ab86a', '#d98a4a', '#ffb43a', '#ff8fb0', '#7a8fe8', '#a8c8ff', '#4ae8b8'];
  ctx.strokeStyle = rodColors[state.rodIdx];
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(gripX - 16, gripY + 26);
  ctx.quadraticCurveTo((gripX + tip.x) / 2, (gripY + tip.y) / 2 - 14 - tip.bend * 10, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(gripX - 16, gripY + 24);
  ctx.quadraticCurveTo((gripX + tip.x) / 2, (gripY + tip.y) / 2 - 16 - tip.bend * 10, tip.x, tip.y);
  ctx.stroke();
  // Reel spool.
  ctx.fillStyle = '#8a94a8';
  ctx.beginPath();
  ctx.arc(gripX + 8, gripY + 24, 9, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#2a2f3e';
  ctx.beginPath();
  ctx.arc(gripX + 8, gripY + 24, 4, 0, TAU);
  ctx.fill();
}

function drawWaterSurface(ctx, state, spot) {
  const t = state.t;
  const rough = state.weatherIdx === 4 ? 2.2 : state.weatherIdx === 3 ? 1.5 : 1;
  ctx.strokeStyle = 'rgba(235,250,255,0.85)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let x = 0; x <= VIEW_W; x += 16) {
    const y = WATER_Y + Math.sin(x * 0.03 + t * 2.6) * 3.2 * rough + Math.sin(x * 0.011 - t * 1.7) * 2.4;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(200,235,255,0.35)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 3; row++) {
    ctx.beginPath();
    for (let x = 330; x <= VIEW_W; x += 26) {
      const y = WATER_Y + 14 + row * 17 + Math.sin(x * 0.04 + t * 2 + row * 2) * 2.6;
      if (x === 330) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Foam sparkles on the surface.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 42; i++) {
    const fx = 340 + hash(i * 41 + Math.floor(t * 1.5)) * 920;
    const fy = WATER_Y + 2 + hash(i * 13) * 26;
    ctx.globalAlpha = 0.25 + hash(i * 7 + Math.floor(t * 2)) * 0.6;
    ctx.fillRect(fx, fy, 7 + hash(i) * 12, 1.8);
  }
  ctx.globalAlpha = 1;
}

function drawWeatherOverlay(ctx, state) {
  if (state.weatherIdx === 2) {
    // Lantern fog: slow bands drifting over the water.
    for (let i = 0; i < 6; i++) {
      const fy = 210 + i * 62;
      const fx = ((state.t * (12 + i * 4) + i * 260) % 1600) - 220;
      const fog = ctx.createRadialGradient(fx, fy, 10, fx, fy, 330);
      fog.addColorStop(0, 'rgba(225,238,235,0.30)');
      fog.addColorStop(1, 'rgba(225,238,235,0)');
      ctx.fillStyle = fog;
      ctx.fillRect(fx - 340, fy - 90, 680, 180);
    }
  }
  if (state.weatherIdx === 4) {
    ctx.fillStyle = 'rgba(16,22,38,0.22)';
    ctx.fillRect(0, 0, VIEW_W, WATER_Y);
  }
  if (state.weatherIdx === 1) {
    ctx.fillStyle = 'rgba(40,60,90,0.13)';
    ctx.fillRect(0, 0, VIEW_W, WATER_Y);
  }
}
