// Casting and reeling: charge the throw, read the nibbles, strike on the
// bite, then fight the fish on a tension line — surge telegraphs, lean
// counters, slack danger and a line that really can snap.

import { RODS, BAITS } from './gear-and-quests.js';
import { BEHAVIOURS } from './species-catalog.js';
import { pickBiteSpecies, biteDelay, rollCatch, WATER_Y, FLOOR_Y } from './fish-behavior.js';
import { recordCatch, breakStreak, say, toast, hasTackle, saveGame } from './game-state.js';
import { clamp, lerp } from './seeded-random.js';

export const ANGLER = { x: 208, feetY: 290 };
export const rodTip = (state) => {
  const c = state.cast;
  const bend = c && state.phase === 'fight' ? c.tension / 100 : c && state.phase === 'charging' ? c.power * 0.7 : 0.12;
  const angle = c ? c.angle : -0.72;
  const len = 168;
  return {
    x: ANGLER.x + 34 + Math.cos(angle) * len,
    y: ANGLER.feetY - 96 + Math.sin(angle) * len + bend * 46,
    bend,
  };
};

export function newCast() {
  return {
    power: 0, angle: -0.72, x: 0, y: 0, vx: 0, vy: 0,
    bobberX: 0, lureDepth: 0.4, lureY: WATER_Y + 120,
    biteIn: 0, nibbleAt: [], biteWindow: 0, dip: 0,
    species: null, caught: null,
    distance: 0.8, tension: 20, stamina: 1, staminaMax: 1,
    surgePhase: 'calm', surgeT: 3, surgeDir: 1, surgePower: 0,
    slackT: 0, snapT: 0, fishX: 800, fishY: 520, leapT: 0, cardT: 0,
    recorded: false, splashRing: 0,
  };
}

export function beginCharge(state) {
  state.cast = newCast();
  state.cast.angle = state.aimAngle ?? -0.72;
  state.phase = 'charging';
}

export function releaseCast(state, rng) {
  const c = state.cast;
  const tip = rodTip(state);
  const rod = RODS[state.rodIdx];
  const speed = (430 + c.power * 620) * Math.sqrt(rod.power);
  c.x = tip.x; c.y = tip.y;
  c.vx = Math.cos(c.angle) * speed;
  c.vy = Math.sin(c.angle) * speed;
  state.phase = 'casting';
  state.events.push({ type: 'cast', power: c.power });
}

function landBobber(state, rng) {
  const c = state.cast;
  c.bobberX = clamp(c.x, 360, 1246);
  const bait = BAITS[state.baitIdx];
  c.lureDepth = clamp(bait.depth + (c.power - 0.5) * 0.22, 0.08, 0.95);
  c.lureY = WATER_Y + 52 + c.lureDepth * (FLOOR_Y - WATER_Y - 110);
  c.biteIn = biteDelay(state, rng);
  c.nibbleAt = [c.biteIn * 0.45, c.biteIn * 0.75];
  c.splashRing = 1;
  state.phase = 'waiting';
  state.events.push({ type: 'splash', x: c.bobberX, y: WATER_Y, big: c.power > 0.75 });
  say(state, 'Watch the bobber… strike (SPACE / click) the instant it plunges!', 5);
}

function startFight(state, rng) {
  const c = state.cast;
  c.species = pickBiteSpecies(state, rng, c.lureDepth);
  c.caught = rollCatch(state, rng, c.species);
  const beh = BEHAVIOURS[c.species.behaviour];
  const kgRatio = c.caught.kg / c.species.maxKg;
  c.distance = clamp((c.bobberX - 400) / 780, 0.42, 1);
  c.tension = 34;
  c.staminaMax = beh.stamina * (0.75 + kgRatio * 1.1) * (1 + c.species.rarity * 0.38);
  c.stamina = c.staminaMax;
  c.surgePhase = 'calm';
  c.surgeT = rng.range(beh.surgeEvery[0], beh.surgeEvery[1]);
  c.surgeDir = rng.chance(0.5) ? -1 : 1;
  c.slackT = 0; c.snapT = 0;
  state.phase = 'fight';
  state.shake = Math.max(state.shake, 2 + c.species.rarity * 1.6);
  state.events.push({ type: 'hook', rarity: c.species.rarity, x: c.bobberX, y: WATER_Y });
  say(state, `Hooked! Something ${beh.label} — hold to reel, ease off in the surge, lean ←/→ against its run!`, 6);
}

function loseFish(state, why) {
  breakStreak(state);
  state.phase = 'aim';
  state.cast = null;
  if (why === 'snap') {
    say(state, 'SNAP! The line parted. Ease off when tension hits the red!', 5);
    toast(state, 'Line snapped!', 'A stronger rod or braided line would hold', '#ff8a7a');
    state.events.push({ type: 'snap' });
  } else if (why === 'slack') {
    say(state, 'It shook the hook in the slack. Keep gentle tension on!', 5);
    state.events.push({ type: 'escape' });
  } else {
    say(state, 'It slipped away at the dock…', 4);
    state.events.push({ type: 'escape' });
  }
  saveGame(state);
}

function landFish(state) {
  const c = state.cast;
  state.phase = 'caught';
  c.leapT = 0;
  c.cardT = 0;
  c.recorded = false;
  state.events.push({ type: 'land', rarity: c.species.rarity, x: 330, y: WATER_Y });
}

export function updateCast(state, dt, input, rng) {
  const c = state.cast;
  if (!c) return;
  const rod = RODS[state.rodIdx];

  if (state.phase === 'charging') {
    c.power = clamp(c.power + dt / 1.15, 0, 1);
    if (c.power >= 1) c.power = 1 - Math.abs(Math.sin(state.t * 9)) * 0.04; // max-power wobble
    if (!input.holding) releaseCast(state, rng);
    return;
  }

  if (state.phase === 'casting') {
    const wind = state.weatherIdx === 3 ? 46 : state.weatherIdx === 4 ? -70 : 0;
    c.vy += 780 * dt;
    c.vx += wind * dt;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    if (c.y >= WATER_Y && c.vy > 0) landBobber(state, rng);
    return;
  }

  if (state.phase === 'waiting') {
    c.dip = Math.max(0, c.dip - dt * 2.4);
    c.biteIn -= dt;
    while (c.nibbleAt.length && c.biteIn <= c.nibbleAt[0]) {
      c.nibbleAt.shift();
      c.dip = 0.55;
      state.events.push({ type: 'nibble', x: c.bobberX, y: WATER_Y });
    }
    if (input.pressed) {
      // Struck too soon: the fish spooks and the wait restarts longer.
      c.biteIn += rng.range(2.5, 5);
      c.nibbleAt = [c.biteIn * 0.5];
      c.dip = 1;
      say(state, 'Too soon! You spooked it. Wait for the plunge…', 3.5);
      state.events.push({ type: 'spook', x: c.bobberX, y: WATER_Y });
      return;
    }
    if (c.biteIn <= 0) {
      state.phase = 'bite';
      c.biteWindow = 0.85 + rod.power * 0.16;
      c.dip = 1.6;
      state.events.push({ type: 'bite', x: c.bobberX, y: WATER_Y });
    }
    return;
  }

  if (state.phase === 'bite') {
    c.biteWindow -= dt;
    c.dip = 1.6;
    if (input.pressed) { startFight(state, rng); return; }
    if (c.biteWindow <= 0) {
      breakStreak(state);
      state.phase = 'waiting';
      c.biteIn = biteDelay(state, rng) * 1.3;
      c.nibbleAt = [c.biteIn * 0.5];
      say(state, 'Missed it! The bobber pops back up, smug as anything.', 4);
      state.events.push({ type: 'missed' });
    }
    return;
  }

  if (state.phase === 'fight') {
    const beh = BEHAVIOURS[c.species.behaviour];
    const kgRatio = c.caught.kg / c.species.maxKg;
    const exhausted = c.stamina <= 0;

    // Surge cycle: calm -> telegraphed warning -> the run itself.
    c.surgeT -= dt;
    if (c.surgePhase === 'calm' && c.surgeT <= 0) {
      c.surgePhase = 'warn'; c.surgeT = 0.75;
      c.surgeDir = rng.chance(0.5) ? -1 : 1;
      state.events.push({ type: 'surgeWarn' });
    } else if (c.surgePhase === 'warn' && c.surgeT <= 0) {
      c.surgePhase = 'surge'; c.surgeT = rng.range(1.0, 1.7);
      state.events.push({ type: 'surge', x: c.fishX, y: c.fishY });
    } else if (c.surgePhase === 'surge' && c.surgeT <= 0) {
      c.surgePhase = 'calm';
      c.surgeT = rng.range(beh.surgeEvery[0], beh.surgeEvery[1]) * (exhausted ? 1.7 : 1);
    }
    const surging = c.surgePhase === 'surge';
    c.surgePower = surging ? beh.surgePower * (0.55 + kgRatio * 0.8) * (exhausted ? 0.4 : 1) : 0;

    const dragMul = hasTackle(state, 'smooth-drag') ? 0.75 : 1;
    const leanRight = input.lean !== 0 && input.lean === -c.surgeDir;
    const leanWrong = input.lean !== 0 && input.lean === c.surgeDir;

    if (input.holding) {
      const reelRate = 0.145 * rod.reel * (exhausted ? 1.7 : 1);
      c.distance -= dt * reelRate * (1 - c.surgePower * 0.72);
      c.tension += dt * (24 + c.surgePower * 52 + kgRatio * 10) * dragMul;
      const inGreen = c.tension > 28 && c.tension < 86;
      c.stamina -= dt * (inGreen ? 0.17 : 0.07) * (surging && leanRight ? 1.5 : 1);
      if (Math.random() < dt * 9) state.events.push({ type: 'reelClick' });
    } else {
      c.tension -= dt * 58;
      c.distance += dt * (0.012 + c.surgePower * 0.085);
      c.stamina = Math.min(c.staminaMax, c.stamina + dt * 0.012);
    }
    if (surging && leanRight) { c.tension -= dt * 34; c.distance -= dt * 0.02; }
    if (surging && leanWrong) c.tension += dt * 20;
    c.tension = clamp(c.tension, 0, 114);
    c.distance = clamp(c.distance, 0, 1.12);
    c.stamina = Math.max(0, c.stamina);

    // Slack line lets the hook fall out; red-line tension snaps it.
    if (c.tension < 7) { c.slackT += dt; if (c.slackT > 3.4) return loseFish(state, 'slack'); }
    else c.slackT = Math.max(0, c.slackT - dt * 2);
    const snapLimit = hasTackle(state, 'braided-line') ? 114 : 102;
    if (c.tension > snapLimit) { c.snapT += dt; if (c.snapT > 0.5) return loseFish(state, 'snap'); }
    else c.snapT = Math.max(0, c.snapT - dt * 2);
    if (c.distance >= 1.1) return loseFish(state, 'escape');

    // Fish position: out at the bobber, drawn toward the dock as you win.
    const targetX = lerp(430, c.bobberX, c.distance) + (surging ? c.surgeDir * 46 : Math.sin(state.t * 2.1) * 16);
    const surfacePull = c.distance < 0.3 ? (0.3 - c.distance) / 0.3 : 0;
    const targetY = lerp(c.lureY, WATER_Y + 26, surfacePull * 0.85) + Math.sin(state.t * 3.2) * 12;
    c.fishX = lerp(c.fishX || targetX, targetX, Math.min(1, dt * 5));
    c.fishY = lerp(c.fishY || targetY, targetY, Math.min(1, dt * 5));
    if (c.distance < 0.32 && Math.random() < dt * 2.2) {
      state.events.push({ type: 'thrash', x: c.fishX, y: WATER_Y });
    }

    const landDist = hasTackle(state, 'wide-net') ? 0.15 : 0.06;
    if (c.distance <= landDist || (exhausted && c.distance < 0.38)) landFish(state);
    return;
  }

  if (state.phase === 'caught') {
    c.leapT += dt / 1.05;
    if (c.leapT >= 1 && !c.recorded) {
      c.recorded = true;
      recordCatch(state, c.caught);
      state.shake = Math.max(state.shake, 1.5 + c.species.rarity);
      state.events.push({ type: 'catchCard', rarity: c.species.rarity, x: 330, y: WATER_Y - 60 });
      saveGame(state);
    }
    if (c.recorded) {
      c.cardT += dt;
      if (c.cardT > 3.4 || input.pressed) {
        state.phase = 'aim';
        state.cast = null;
        say(state, 'Cast again — or press B for the shop, L for the log book.', 4);
      }
    }
  }
}

// Reel in early / cancel a cast back to aiming.
export function cancelCast(state) {
  if (['waiting', 'bite', 'casting'].includes(state.phase)) {
    state.phase = 'aim';
    state.cast = null;
    say(state, 'Reeled in. Pick a spot (1-6), bait (Z/X), and cast again.', 4);
  }
}
