// HUD and panels: catch counter, coins, clock and weather, spot tabs,
// tension/distance/stamina fight bars, catch card, toasts, and the three
// big panels — log book (what the day was worth), shop, and quest board.

import { SPOTS, WEATHERS, dayPhase, formatClock } from './fishing-spots.js';
import { SPECIES, RARITIES } from './species-catalog.js';
import { RODS, BAITS, TACKLE, QUESTS } from './gear-and-quests.js';
import { discoveredCount, questProgress } from './game-state.js';
import { drawFish, hexA } from './render-fish.js';
import { clamp, TAU } from './seeded-random.js';

const INK = '#f4ecd8';
const GOLD = '#ffd98a';
const PANEL_BG = 'rgba(10,32,42,0.92)';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function chip(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  rr(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.45)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color = INK, align = 'left', weight = 700, font = 'Georgia, serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function bar(ctx, x, y, w, h, frac, fill, bg = 'rgba(255,255,255,0.16)') {
  ctx.fillStyle = bg;
  rr(ctx, x, y, w, h, h / 2);
  ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = fill;
    rr(ctx, x, y, Math.max(h, w * clamp(frac, 0, 1)), h, h / 2);
    ctx.fill();
  }
}

export function drawHud(ctx, state) {
  state.clickZones = [];
  drawTopBar(ctx, state);
  drawSpotTabs(ctx, state);
  drawGearChips(ctx, state);
  drawQuestTracker(ctx, state);
  if (state.phase === 'charging') drawChargeBar(ctx, state);
  if (state.phase === 'fight') drawFightBars(ctx, state);
  if (state.phase === 'caught' && state.cast?.recorded) drawCatchCard(ctx, state);
  drawToasts(ctx, state);
  drawMessage(ctx, state);
  if (state.panel === 'log') drawLogPanel(ctx, state);
  if (state.panel === 'shop') drawShopPanel(ctx, state);
  if (state.panel === 'quests') drawQuestPanel(ctx, state);
  if (state.panel === 'help') drawHelpPanel(ctx, state);
  if (state.phase === 'dayend') drawDayEnd(ctx, state);
}

function drawTopBar(ctx, state) {
  const spot = SPOTS[state.spotIdx];
  const weather = WEATHERS[state.weatherIdx];
  const phase = dayPhase(state.clockMin);
  chip(ctx, 14, 12, 1252, 58, 'rgba(8,26,38,0.82)');
  text(ctx, '🏮 LANTERNTIDE', 32, 41, 27, GOLD, 'left', 900);
  text(ctx, `Day ${state.day} · ${formatClock(state.clockMin)} ${phase.name}`, 330, 32, 19, INK);
  text(ctx, `${weather.icon} ${weather.name} · ${spot.name}`, 330, 56, 16, '#bfe3ea', 'left', 600, 'system-ui, sans-serif');
  // The catch counter the whole game is scored by, big and central.
  chip(ctx, 596, 18, 238, 46, 'rgba(255,180,58,0.20)');
  text(ctx, `🎣 CATCHES ${state.dayCatches}`, 715, 34, 23, '#ffe9b8', 'center', 900);
  text(ctx, `${state.catchesTotal} all-time · streak ${state.streak}`, 715, 56, 13.5, '#ffe9b8', 'center', 600, 'system-ui, sans-serif');
  text(ctx, `🪙 ${state.coins}`, 862, 32, 23, GOLD, 'left', 900);
  text(ctx, `Lv ${state.level} angler`, 862, 56, 14.5, '#bfe3ea', 'left', 600, 'system-ui, sans-serif');
  const buttons = [['📖 Log [L]', 'log', 74], ['🛒 Shop [B]', 'shop', 84], ['★ Quests [Q]', 'quests', 94], ['? [H]', 'help', 46]];
  let bx = 950;
  for (const [label, panel, w] of buttons) {
    chip(ctx, bx, 20, w, 42, state.panel === panel ? 'rgba(255,180,58,0.4)' : 'rgba(255,255,255,0.10)');
    text(ctx, label, bx + w / 2, 42, 14, INK, 'center', 700, 'system-ui, sans-serif');
    state.clickZones.push({ x: bx, y: 20, w, h: 42, action: 'panel', data: panel });
    bx += w + 5;
  }
}

function drawSpotTabs(ctx, state) {
  let x = 14;
  SPOTS.forEach((spot, i) => {
    const locked = state.level < spot.unlockLevel;
    const active = i === state.spotIdx;
    const w = 196;
    chip(ctx, x, 78, w, 40, active ? 'rgba(255,180,58,0.42)' : 'rgba(8,26,38,0.72)');
    text(ctx, `${i + 1} ${spot.name}`, x + w / 2, 93, 16.5, locked ? '#8aa4ae' : active ? '#2a1c08' : INK, 'center', 800);
    text(ctx, locked ? `🔒 angler Lv ${spot.unlockLevel}` : `${spot.depthM} m deep`,
      x + w / 2, 110, 12, locked ? '#8aa4ae' : active ? '#5e4020' : '#bfe3ea', 'center', 600, 'system-ui, sans-serif');
    state.clickZones.push({ x, y: 78, w, h: 40, action: 'spot', data: i });
    x += w + 8;
  });
}

function drawGearChips(ctx, state) {
  chip(ctx, 14, 706, 308, 80, 'rgba(8,26,38,0.78)');
  text(ctx, `🎣 ${RODS[state.rodIdx].name}`, 30, 728, 18, GOLD);
  text(ctx, `line holds ${RODS[state.rodIdx].lineKg} kg · reel ×${RODS[state.rodIdx].reel}`, 30, 750, 14, '#bfe3ea', 'left', 600, 'system-ui, sans-serif');
  text(ctx, `🪱 ${BAITS[state.baitIdx].name}  [Z/X]`, 30, 772, 16.5, INK);
  text(ctx, 'HOLD cast · strike on ! · HOLD reel · ←/→ lean · M mute · Enter end day',
    640, 786, 14.5, 'rgba(244,236,216,0.85)', 'center', 600, 'system-ui, sans-serif');
}

function drawQuestTracker(ctx, state) {
  const next = QUESTS.find((q) => !state.questsDone[q.id]);
  if (!next || state.panel) return;
  const progress = questProgress(state, next);
  chip(ctx, 958, 126, 308, 66, 'rgba(8,26,38,0.72)');
  text(ctx, `★ ${next.name}`, 974, 146, 16.5, GOLD);
  text(ctx, `${next.desc}  (${Math.min(progress, next.target)}/${next.target})`, 974, 168, 13.5, INK, 'left', 600, 'system-ui, sans-serif');
  bar(ctx, 974, 180, 276, 7, progress / next.target, '#ffb43a');
}

function drawChargeBar(ctx, state) {
  const c = state.cast;
  chip(ctx, 440, 640, 400, 54, 'rgba(8,26,38,0.85)');
  text(ctx, 'CAST POWER', 640, 656, 15, GOLD, 'center', 800, 'system-ui, sans-serif');
  bar(ctx, 462, 668, 356, 16, c.power, c.power > 0.85 ? '#ff8a5a' : '#ffd98a');
  // Sweet-spot marker: full power is not always the right power.
  ctx.fillStyle = '#4ae8b8';
  ctx.fillRect(462 + 356 * 0.72, 664, 4, 24);
}

function drawFightBars(ctx, state) {
  const c = state.cast;
  const rarity = RARITIES[c.species.rarity];
  chip(ctx, 330, 612, 620, 118, 'rgba(8,26,38,0.88)');
  text(ctx, `⚔ ${c.species.name}`, 352, 634, 22, rarity.color, 'left', 900);
  text(ctx, `${c.caught.kg.toFixed(1)} kg · ${rarity.name} · ${c.species.behaviour}`,
    928, 634, 16, INK, 'right', 700, 'system-ui, sans-serif');
  // Tension bar with green / amber / red zones.
  text(ctx, 'LINE TENSION', 352, 660, 13.5, GOLD, 'left', 800, 'system-ui, sans-serif');
  const tx = 478, tw = 450;
  ctx.fillStyle = 'rgba(74,232,184,0.35)';
  ctx.fillRect(tx + tw * 0.28, 650, tw * 0.58, 18);
  ctx.fillStyle = 'rgba(255,90,80,0.5)';
  ctx.fillRect(tx + tw * 0.86, 650, tw * 0.14, 18);
  bar(ctx, tx, 650, tw, 18, c.tension / 114, c.tension > 92 ? '#ff5a4a' : c.tension > 70 ? '#ffb43a' : '#4ae8b8',
    'rgba(255,255,255,0.14)');
  text(ctx, c.tension > 92 ? 'EASE OFF!' : c.tension < 12 ? 'TOO SLACK!' : 'HOLD = reel',
    928, 659, 14, c.tension > 92 || c.tension < 12 ? '#ff9a8a' : '#bfe3ea', 'right', 800, 'system-ui, sans-serif');
  // Distance + stamina.
  text(ctx, 'DISTANCE', 352, 690, 13.5, GOLD, 'left', 800, 'system-ui, sans-serif');
  bar(ctx, 478, 682, 212, 14, c.distance, '#57b6e8');
  text(ctx, 'FISH STAMINA', 706, 690, 13.5, GOLD, 'left', 800, 'system-ui, sans-serif');
  bar(ctx, 820, 682, 108, 14, c.stamina / c.staminaMax, '#ff8fb0');
  // Surge telegraph: a huge arrow the player must lean against.
  if (c.surgePhase === 'warn') {
    const arrow = c.surgeDir < 0 ? '◀◀ SURGE! LEAN ▶ (D)' : 'SURGE! LEAN ◀ (A) ▶▶';
    const pulse = 1 + Math.sin(state.t * 16) * 0.06;
    ctx.save();
    ctx.translate(640, 566);
    ctx.scale(pulse, pulse);
    chip(ctx, -230, -27, 460, 54, 'rgba(180,40,30,0.9)');
    text(ctx, arrow, 0, 1, 27, '#ffe9b8', 'center', 900, 'system-ui, sans-serif');
    ctx.restore();
  } else if (c.surgePhase === 'surge') {
    text(ctx, 'IT RUNS! Ease the reel, lean against it!', 640, 566, 24, '#ffb0a0', 'center', 900);
  }
}

function drawCatchCard(ctx, state) {
  const caught = state.lastCatch;
  if (!caught) return;
  const { species, kg, coins, trophy, isNew } = caught;
  const rarity = RARITIES[species.rarity];
  const pop = clamp((state.t - caught.at) * 3.2, 0, 1);
  ctx.save();
  ctx.translate(880, 392);
  ctx.scale(0.7 + pop * 0.3, 0.7 + pop * 0.3);
  chip(ctx, -218, -128, 436, 256, 'rgba(10,34,46,0.95)');
  ctx.strokeStyle = rarity.color;
  ctx.lineWidth = 3.5;
  rr(ctx, -218, -128, 436, 256, 14);
  ctx.stroke();
  text(ctx, trophy ? '🏆 TROPHY CATCH!' : '🎣 CAUGHT!', 0, -102, 21, GOLD, 'center', 900);
  drawFish(ctx, species, 0, -34, 118, 1, state.t, { phase: 1 });
  text(ctx, species.name, 0, 34, 30, INK, 'center', 900);
  text(ctx, `${'★'.repeat(rarity.stars)} ${rarity.name} · ${kg.toFixed(1)} kg`,
    0, 64, 19, rarity.color, 'center', 800, 'system-ui, sans-serif');
  text(ctx, `+${coins} coins${isNew ? ' · NEW SPECIES!' : ''} · day catch #${state.dayCatches}`,
    0, 94, 18, '#ffe9b8', 'center', 800, 'system-ui, sans-serif');
  ctx.restore();
}

function drawToasts(ctx, state) {
  let y = 140;
  for (const toastItem of state.toasts) {
    if (state.t > toastItem.until) continue;
    const w = Math.max(360, toastItem.text.length * 13 + 60);
    chip(ctx, 640 - w / 2, y, w, toastItem.sub ? 56 : 40, 'rgba(10,34,46,0.9)');
    text(ctx, toastItem.text, 640, y + 20, 20, toastItem.color, 'center', 900);
    if (toastItem.sub) text(ctx, toastItem.sub, 640, y + 42, 14.5, INK, 'center', 600, 'system-ui, sans-serif');
    y += 64;
  }
}

function drawMessage(ctx, state) {
  if (state.t > state.messageUntil || state.panel) return;
  const w = Math.min(920, state.message.length * 10.4 + 56);
  chip(ctx, 640 - w / 2, 744, w, 38, 'rgba(8,26,38,0.82)');
  text(ctx, state.message, 640, 764, 17.5, INK, 'center', 700, 'system-ui, sans-serif');
}

function panelShell(ctx, state, title, subtitle) {
  ctx.fillStyle = 'rgba(3,12,20,0.55)';
  ctx.fillRect(0, 0, 1280, 800);
  chip(ctx, 104, 128, 1072, 576, PANEL_BG);
  ctx.strokeStyle = 'rgba(255,217,138,0.7)';
  ctx.lineWidth = 2.4;
  rr(ctx, 104, 128, 1072, 576, 16);
  ctx.stroke();
  text(ctx, title, 640, 164, 34, GOLD, 'center', 900);
  text(ctx, subtitle, 640, 196, 17, '#bfe3ea', 'center', 600, 'system-ui, sans-serif');
  chip(ctx, 1108, 142, 52, 40, 'rgba(255,255,255,0.12)');
  text(ctx, '✕', 1134, 163, 20, INK, 'center', 900, 'system-ui, sans-serif');
  state.clickZones.push({ x: 1108, y: 142, w: 52, h: 40, action: 'panel', data: null });
}

function drawLogPanel(ctx, state) {
  panelShell(ctx, state, '📖 LANTERN LOG BOOK',
    `${discoveredCount(state)} of ${SPECIES.length} species discovered · press L or ✕ to close`);
  // Species grid: 6 columns x 6 rows of portraits with counts and best weight.
  const gx = 132, gy = 222, cw = 118, ch = 76;
  SPECIES.forEach((species, i) => {
    const x = gx + (i % 6) * cw;
    const y = gy + Math.floor(i / 6) * ch;
    const entry = state.log[species.id];
    chip(ctx, x, y, cw - 8, ch - 8, entry ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.03)');
    if (entry) {
      drawFish(ctx, species, x + (cw - 8) / 2, y + 24, 44, 1, state.t, { phase: i });
      text(ctx, species.name, x + (cw - 8) / 2, y + 50, species.name.length > 15 ? 10.5 : 12.5, RARITIES[species.rarity].color, 'center', 800, 'system-ui, sans-serif');
      text(ctx, `×${entry.count} · best ${entry.bestKg.toFixed(1)} kg`, x + (cw - 8) / 2, y + 64, 11.5, INK, 'center', 600, 'system-ui, sans-serif');
    } else {
      text(ctx, '?', x + (cw - 8) / 2, y + 26, 30, '#5e7a86', 'center', 900);
      text(ctx, 'undiscovered', x + (cw - 8) / 2, y + 54, 11.5, '#5e7a86', 'center', 600, 'system-ui, sans-serif');
    }
  });
  // What the day was worth — the ledger column.
  const lx = 872;
  chip(ctx, lx, 222, 276, 456, 'rgba(255,180,58,0.13)');
  text(ctx, `DAY ${state.day} LEDGER`, lx + 138, 248, 21, GOLD, 'center', 900);
  const rows = [
    ['🎣 Catches today', `${state.dayCatches}`],
    ['🪙 Coins earned', `${state.dayCoins}`],
    ['⚖ Total weight', `${state.dayKg.toFixed(1)} kg`],
    ['🏆 Best fish', state.dayBest ? `${state.dayBest.name}` : '—'],
    ['', state.dayBest ? `${state.dayBest.kg.toFixed(1)} kg` : ''],
    ['🔥 Best streak', `${state.bestStreak}`],
    ['🐟 Species found', `${discoveredCount(state)} / ${SPECIES.length}`],
    ['💰 Purse', `${state.coins} coins`],
    ['⭐ Angler level', `${state.level}`],
  ];
  let y = 292;
  for (const [label, value] of rows) {
    if (label) text(ctx, label, lx + 20, y, 16.5, INK, 'left', 700, 'system-ui, sans-serif');
    text(ctx, value, lx + 256, y, 17, '#ffe9b8', 'right', 800, 'system-ui, sans-serif');
    y += 38;
  }
  text(ctx, 'Enter ends the day:', lx + 138, y + 8, 15, '#bfe3ea', 'center', 600, 'system-ui, sans-serif');
  text(ctx, 'summary, then a new dawn.', lx + 138, y + 30, 15, '#bfe3ea', 'center', 600, 'system-ui, sans-serif');
}

function drawShopPanel(ctx, state) {
  panelShell(ctx, state, '🛒 DOCKSIDE SHOP',
    `Purse: ${state.coins} coins · click a row or ↑/↓ + Enter to buy/equip · Tab switches shelf`);
  const tabs = ['🎣 8 RODS', '🪱 8 BAITS', '🧰 6 TACKLE'];
  tabs.forEach((label, i) => {
    const x = 300 + i * 236;
    chip(ctx, x, 216, 220, 44, state.shopTab === i ? 'rgba(255,180,58,0.45)' : 'rgba(255,255,255,0.09)');
    text(ctx, label, x + 110, 239, 19, INK, 'center', 900, 'system-ui, sans-serif');
    state.clickZones.push({ x, y: 216, w: 220, h: 44, action: 'shopTab', data: i });
  });

  const items = state.shopTab === 0 ? RODS : state.shopTab === 1 ? BAITS : TACKLE;
  items.forEach((item, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 140 + col * 512;
    const y = 276 + row * 102;
    const owned = state.shopTab === 0 ? state.ownedRods[i]
      : state.shopTab === 1 ? state.ownedBaits[i] : !!state.ownedTackle[item.id];
    const equipped = (state.shopTab === 0 && state.rodIdx === i) || (state.shopTab === 1 && state.baitIdx === i);
    const afford = state.coins >= item.price;
    chip(ctx, x, y, 496, 92,
      equipped ? 'rgba(74,232,184,0.20)' : state.shopCursor === i ? 'rgba(255,217,138,0.20)' : 'rgba(255,255,255,0.06)');
    if (item.color) {
      ctx.fillStyle = item.color;
      ctx.beginPath();
      ctx.arc(x + 34, y + 34, 15, 0, TAU);
      ctx.fill();
    }
    text(ctx, item.name, x + 62, y + 28, 21, INK, 'left', 900);
    const stats = state.shopTab === 0
      ? `cast ×${item.power} · reel ×${item.reel} · line ${item.lineKg} kg`
      : state.shopTab === 1
        ? `attract ×${item.attract} · rare +${Math.round(item.rareBonus * 100)}% · depth ${Math.round(item.depth * 100)}%`
        : 'one-time upgrade';
    text(ctx, stats, x + 62, y + 52, 14.5, '#bfe3ea', 'left', 600, 'system-ui, sans-serif');
    text(ctx, item.desc, x + 62, y + 74, 14, '#d8e6ea', 'left', 500, 'system-ui, sans-serif');
    const badge = equipped ? 'EQUIPPED' : owned ? 'OWNED — equip' : item.price === 0 ? 'FREE' : `🪙 ${item.price}`;
    chip(ctx, x + 358, y + 16, 124, 38, equipped ? 'rgba(74,232,184,0.4)' : afford || owned ? 'rgba(255,180,58,0.4)' : 'rgba(255,90,80,0.3)');
    text(ctx, badge, x + 420, y + 36, 14, INK, 'center', 900, 'system-ui, sans-serif');
    state.clickZones.push({ x, y, w: 496, h: 92, action: 'shopItem', data: i });
  });
}

function drawQuestPanel(ctx, state) {
  panelShell(ctx, state, '★ LANTERN-POST QUESTS',
    `${Object.keys(state.questsDone).length} of ${QUESTS.length} complete · rewards paid on the spot`);
  QUESTS.forEach((quest, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 140 + col * 512;
    const y = 224 + row * 78;
    const done = !!state.questsDone[quest.id];
    const progress = questProgress(state, quest);
    chip(ctx, x, y, 496, 68, done ? 'rgba(74,232,184,0.16)' : 'rgba(255,255,255,0.06)');
    text(ctx, `${done ? '✔' : '★'} ${quest.name}`, x + 20, y + 22, 19, done ? '#4ae8b8' : GOLD, 'left', 900);
    text(ctx, `🪙 ${quest.reward}`, x + 476, y + 22, 17, '#ffe9b8', 'right', 900, 'system-ui, sans-serif');
    text(ctx, quest.desc, x + 20, y + 46, 14.5, INK, 'left', 600, 'system-ui, sans-serif');
    text(ctx, `${Math.min(progress, quest.target)} / ${quest.target}`, x + 476, y + 46, 14.5, '#bfe3ea', 'right', 700, 'system-ui, sans-serif');
    bar(ctx, x + 300, y + 52, 120, 7, progress / quest.target, done ? '#4ae8b8' : '#ffb43a');
  });
}

function drawHelpPanel(ctx, state) {
  panelShell(ctx, state, '🏮 HOW TO FISH LANTERN TIDE',
    '36 species · 6 spots · 8 rods · 8 baits · 12 quests · one very patient lantern');
  const lines = [
    ['Aim', 'Mouse or ↑/↓ sets the cast angle; the dotted arc previews the throw.'],
    ['Cast', 'HOLD Space / mouse to charge power, RELEASE to throw. Farther + deeper bait = bigger fish.'],
    ['Strike', 'Nibbles dip the bobber. When it PLUNGES with a ! — strike instantly. Too early spooks it.'],
    ['Reel', 'HOLD Space / mouse to reel. Keep LINE TENSION in the green: red snaps, slack shakes the hook.'],
    ['Surge', 'A red arrow telegraphs the run: lean the other way (A/D or ←/→) and ease off the reel.'],
    ['Spots', 'Keys 1-6 travel. Dawn, dusk, night, rain, fog, storm and aurora all change what bites.'],
    ['Gear', 'B opens the shop, Z/X swap bait. Rods, baits and tackle genuinely change the fight.'],
    ['Day', 'L is the log book with the day ledger. Enter ends the day for a summary and a new dawn.'],
  ];
  let y = 252;
  for (const [key, desc] of lines) {
    chip(ctx, 170, y - 21, 110, 42, 'rgba(255,180,58,0.25)');
    text(ctx, key, 225, y, 18, GOLD, 'center', 900, 'system-ui, sans-serif');
    text(ctx, desc, 304, y, 17.5, INK, 'left', 600, 'system-ui, sans-serif');
    y += 54;
  }
}

function drawDayEnd(ctx, state) {
  panelShell(ctx, state, `🌙 DAY ${state.day} — THE LANTERNS DIM`,
    'What the day was worth, counted honestly on the dock');
  const rows = [
    ['🎣 Catches', `${state.dayCatches}`],
    ['🪙 Coins earned', `${state.dayCoins}`],
    ['⚖ Total weight', `${state.dayKg.toFixed(1)} kg`],
    ['🏆 Best fish', state.dayBest ? `${state.dayBest.name} — ${state.dayBest.kg.toFixed(1)} kg` : 'the one that got away'],
    ['🐟 Species in log', `${discoveredCount(state)} / ${SPECIES.length}`],
    ['💰 Purse', `${state.coins} coins`],
  ];
  let y = 300;
  for (const [label, value] of rows) {
    text(ctx, label, 430, y, 24, INK, 'left', 700, 'system-ui, sans-serif');
    text(ctx, value, 850, y, 24, '#ffe9b8', 'right', 900, 'system-ui, sans-serif');
    y += 52;
  }
  chip(ctx, 470, 612, 340, 56, 'rgba(255,180,58,0.45)');
  text(ctx, '☀ BEGIN THE NEXT DAY [Enter]', 640, 641, 20, INK, 'center', 900, 'system-ui, sans-serif');
  state.clickZones.push({ x: 470, y: 612, w: 340, h: 56, action: 'nextDay', data: null });
}

export { hexA };
