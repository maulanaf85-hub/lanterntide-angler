// Lanterntide — a lantern-lit fishing game of 36 species, 6 spots, 8 rods,
// 8 baits and 12 quests. Boot, the main loop, player actions (travel, shop,
// panels, day rollover) and wiring events to audio + particles.

import { createState, loadGame, saveGame, say, toast, startNextDay } from './game-state.js';
import { SPOTS, WEATHERS } from './fishing-spots.js';
import { RODS, BAITS, TACKLE } from './gear-and-quests.js';
import { spawnSchool, updateSchool, WATER_Y } from './fish-behavior.js';
import { beginCharge, updateCast, cancelCast, rodTip } from './cast-and-reel.js';
import { drawScene, VIEW_W, VIEW_H } from './render-scene.js';
import { drawHud } from './render-hud.js';
import { Particles } from './particles.js';
import { AudioEngine } from './procedural-audio.js';
import { Input } from './input-controls.js';
import { setupShot } from './screenshot-scenes.js';
import { makeRng, seedFromString, clamp } from './seeded-random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const rng = makeRng(seedFromString(params.get('seed') || 'lanterntide'));

const state = createState();
state.aimAngle = -0.72;
const particles = new Particles();
const audio = new AudioEngine();

if (shotName) {
  setupShot(state, shotName, rng, particles);
} else {
  loadGame(state);
  audio.setMuted(state.muted);
  spawnSchool(state, rng);
  say(state, '🏮 Lanterntide — hold SPACE or mouse to charge, release to cast. H for help!', 7);
}

function resize() {
  const scale = Math.min(innerWidth / VIEW_W, innerHeight / VIEW_H);
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
addEventListener('resize', resize);
resize();

// ---- player actions -------------------------------------------------------

function travelTo(spotIdx) {
  const spot = SPOTS[spotIdx];
  if (state.level < spot.unlockLevel) {
    say(state, `🔒 ${spot.name} opens at angler level ${spot.unlockLevel} — keep landing fish!`, 4);
    return;
  }
  if (spotIdx === state.spotIdx) return;
  state.spotIdx = spotIdx;
  state.phase = 'aim';
  state.cast = null;
  state.panel = null;
  spawnSchool(state, rng);
  toast(state, `🏮 ${spot.name}`, spot.tagline, '#ffd98a');
  if (state.weatherIdx === 5 && spotIdx !== 5 && spotIdx !== 3) state.weatherIdx = 0;
  saveGame(state);
}

function togglePanel(panel) {
  state.panel = state.panel === panel ? null : panel;
  if (state.panel === 'shop') state.shopCursor = 0;
}

function buyOrEquip(index) {
  const tab = state.shopTab;
  const item = tab === 0 ? RODS[index] : tab === 1 ? BAITS[index] : TACKLE[index];
  const owned = tab === 0 ? state.ownedRods[index]
    : tab === 1 ? state.ownedBaits[index] : !!state.ownedTackle[item.id];
  if (!owned) {
    if (state.coins < item.price) {
      say(state, `Not enough coins for ${item.name} — the fish owe you ${item.price - state.coins} more.`, 4);
      audio.escape();
      return;
    }
    state.coins -= item.price;
    if (tab === 0) state.ownedRods[index] = true;
    if (tab === 1) state.ownedBaits[index] = true;
    if (tab === 2) state.ownedTackle[item.id] = true;
    toast(state, `Bought ${item.name}!`, item.desc, '#4ae8b8');
    audio.coin();
  }
  if (tab === 0) state.rodIdx = index;
  if (tab === 1) state.baitIdx = index;
  if (tab !== 2) say(state, `${item.name} equipped. Close the shop and cast!`, 3.5);
  saveGame(state);
}

function endDay() {
  if (state.phase === 'dayend') {
    startNextDay(state, rng);
    spawnSchool(state, rng);
    const weather = WEATHERS[state.weatherIdx];
    toast(state, `☀ Day ${state.day} dawns`, `${weather.icon} ${weather.name} — ${weather.desc}`, '#ffd98a');
    audio.levelup();
    saveGame(state);
  } else if (!state.panel && ['aim', 'waiting'].includes(state.phase)) {
    state.phase = 'dayend';
    state.cast = null;
  }
}

function handleAction(action, data) {
  audio.ensure();
  if (action === 'press') return; // holding/pressed flags carry the press
  if (action === 'spot') travelTo(data);
  else if (action === 'panel') togglePanel(data);
  else if (action === 'escape') {
    if (state.panel) state.panel = null;
    else cancelCast(state);
  } else if (action === 'bait') {
    let next = state.baitIdx;
    for (let i = 0; i < BAITS.length; i++) {
      next = (next + data + BAITS.length) % BAITS.length;
      if (state.ownedBaits[next]) break;
    }
    state.baitIdx = next;
    say(state, `🪱 Bait: ${BAITS[next].name} — ${BAITS[next].desc}`, 3.5);
    saveGame(state);
  } else if (action === 'mute') {
    state.muted = !state.muted;
    audio.setMuted(state.muted);
    say(state, state.muted ? '🔇 Sound off' : '🔊 Sound on', 2.5);
    saveGame(state);
  } else if (action === 'enter') {
    if (state.panel === 'shop') buyOrEquip(state.shopCursor);
    else endDay();
  } else if (action === 'shopTabNext' && state.panel === 'shop') {
    state.shopTab = (state.shopTab + 1) % 3;
    state.shopCursor = 0;
  } else if ((action === 'up' || action === 'down')) {
    if (state.panel === 'shop') {
      const count = state.shopTab === 2 ? TACKLE.length : 8;
      state.shopCursor = (state.shopCursor + (action === 'down' ? 2 : -2) + count) % count;
    } else {
      state.aimAngle = clamp(state.aimAngle + (action === 'up' ? -0.05 : 0.05), -1.25, -0.18);
    }
  } else if (action === 'reelIn') cancelCast(state);
}

function handlePointer(x, y) {
  audio.ensure();
  for (const zone of state.clickZones) {
    if (x >= zone.x && x <= zone.x + zone.w && y >= zone.y && y <= zone.y + zone.h) {
      if (zone.action === 'panel') togglePanel(zone.data);
      else if (zone.action === 'spot') travelTo(zone.data);
      else if (zone.action === 'shopTab') { state.shopTab = zone.data; state.shopCursor = 0; }
      else if (zone.action === 'shopItem') { state.shopCursor = zone.data; buyOrEquip(zone.data); }
      else if (zone.action === 'nextDay') endDay();
      return true;
    }
  }
  return !!state.panel || state.phase === 'dayend';
}

const input = new Input(canvas, { onAction: handleAction, onPointer: handlePointer });

// ---- events -> sound and juice --------------------------------------------

function drainEvents() {
  for (const event of state.events) {
    switch (event.type) {
      case 'cast': audio.cast(event.power); break;
      case 'splash': audio.splash(event.big); particles.splash(event.x, event.y, event.big); break;
      case 'nibble': audio.nibble(); particles.ring(event.x, event.y, 34); break;
      case 'bite': audio.bite(); particles.splash(event.x, event.y, true); break;
      case 'spook': particles.splash(event.x, event.y, false); break;
      case 'missed': audio.escape(); break;
      case 'hook':
        audio.hook(event.rarity);
        particles.splash(event.x, WATER_Y, true);
        particles.bubbles(event.x, WATER_Y + 70, 12);
        break;
      case 'reelClick': audio.reelClick(); break;
      case 'surgeWarn': audio.surgeWarn(); break;
      case 'surge': particles.bubbles(event.x, event.y, 10); break;
      case 'thrash': particles.splash(event.x, WATER_Y, false); break;
      case 'snap': audio.snap(); break;
      case 'escape': audio.escape(); break;
      case 'land': particles.splash(330, WATER_Y, true); break;
      case 'catchCard': {
        audio.catchChime(event.rarity);
        audio.coin();
        particles.confetti(event.x, event.y, 34 + event.rarity * 16);
        particles.sparkle(event.x, event.y, '#ffd98a', 22);
        break;
      }
      case 'quest': audio.quest(); break;
      case 'levelup': audio.levelup(); particles.confetti(640, 200, 70); break;
      default: break;
    }
  }
  state.events = [];
}

// ---- main loop --------------------------------------------------------------

let last = performance.now();
let clockAcc = 0;
let frames = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  frames += 1;

  if (!state.shotMode) {
    state.t += dt;
    if (!state.panel && state.phase !== 'dayend') {
      clockAcc += dt;
      if (clockAcc > 0.55) {
        clockAcc = 0;
        state.clockMin += 1;
        if (state.clockMin >= 22 * 60) {
          state.phase = 'dayend';
          state.cast = null;
          toast(state, '🌙 The lanterns dim', 'The day is counted. Press Enter for dawn.', '#a8c8ff');
        }
      }
      // Aim follows the mouse while choosing the throw.
      if (state.phase === 'aim' || state.phase === 'charging') {
        const tip = rodTip(state);
        const angle = Math.atan2(input.mouseY - tip.y, Math.max(60, input.mouseX - tip.x));
        state.aimAngle = clamp(angle, -1.25, -0.18);
        if (state.cast) state.cast.angle = state.aimAngle;
      }
      if (state.phase === 'aim' && input.holding) beginCharge(state);
      updateCast(state, dt, input, rng);
    }
    updateSchool(state, dt);
    if (state.weatherIdx === 1 || state.weatherIdx === 4) {
      const drops = state.weatherIdx === 4 ? 7 : 4;
      for (let i = 0; i < drops; i++) particles.rainDrop();
      if (state.weatherIdx === 4 && Math.random() < dt * 0.14) {
        state.flash = 1;
        audio.thunder();
      }
    }
    state.flash = Math.max(0, state.flash - dt * 3.2);
    state.shake = Math.max(0, state.shake - dt * 9);
    particles.update(dt);
    drainEvents();
  } else {
    particles.update(0.016);
  }
  input.pressed = false;

  ctx.save();
  if (state.shake > 0.05) {
    ctx.translate((Math.random() - 0.5) * state.shake * 2, (Math.random() - 0.5) * state.shake * 2);
  }
  drawScene(ctx, state, particles);
  ctx.restore();
  drawHud(ctx, state);

  if (state.shotMode && frames >= 3) window.__shotReady = true;
}
requestAnimationFrame(frame);

// A tiny handle for playtest drivers; harmless in normal play.
window.__lanterntide = { state, travelTo, buyOrEquip };
