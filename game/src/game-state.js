// Lanterntide game state: the angler's purse, log book, day tally and quest
// progress, plus save/load. Transient cast/fight state lives in cast-and-reel.

import { SPECIES } from './species-catalog.js';
import { QUESTS, TACKLE } from './gear-and-quests.js';

export const SAVE_KEY = 'lanterntide-angler-save-v1';

export function createState() {
  return {
    t: 0,
    day: 1,
    clockMin: 17 * 60 + 20, // golden hour: the lagoon at its prettiest
    weatherIdx: 0,
    spotIdx: 0,
    rodIdx: 0,
    baitIdx: 0,
    ownedRods: [true, false, false, false, false, false, false, false],
    ownedBaits: [true, false, false, false, false, false, false, false],
    ownedTackle: {},
    coins: 120,
    xp: 0,
    level: 1,
    catchesTotal: 0,
    dayCatches: 0,
    dayCoins: 0,
    dayKg: 0,
    dayBest: null, // { name, kg }
    streak: 0,
    bestStreak: 0,
    epicPlus: 0,
    mythic: 0,
    spotsCaught: {}, // spotIdx -> true
    log: {}, // speciesId -> { count, bestKg }
    questsDone: {},
    phase: 'aim', // aim | charging | casting | waiting | bite | fight | caught | dayend
    panel: null, // null | log | shop | quests | help
    shopTab: 0, // 0 rods, 1 baits, 2 tackle
    shopCursor: 0,
    muted: false,
    toasts: [], // { text, sub, color, until }
    events: [], // drained by main.js for audio + particles
    clickZones: [],
    message: 'Hold SPACE or mouse to charge your cast — release to throw!',
    messageUntil: 14,
    lastCatch: null,
    school: [],
    cast: null,
    shake: 0,
    flash: 0,
    shotMode: null,
  };
}

export const hasTackle = (state, id) => !!state.ownedTackle[id];
export const discoveredCount = (state) => Object.keys(state.log).length;

export function questProgress(state, quest) {
  switch (quest.kind) {
    case 'dayCatches': return state.dayCatches;
    case 'species': return discoveredCount(state);
    case 'bestKg': {
      let best = 0;
      for (const entry of Object.values(state.log)) best = Math.max(best, entry.bestKg);
      return Math.floor(best * 10) / 10;
    }
    case 'epicPlus': return state.epicPlus;
    case 'mythic': return state.mythic;
    case 'dayCoins': return state.dayCoins;
    case 'streak': return state.bestStreak;
    case 'spots': return Object.keys(state.spotsCaught).length;
    default: return 0;
  }
}

export function toast(state, text, sub, color) {
  state.toasts.push({ text, sub: sub || '', color: color || '#ffd98a', until: state.t + 4.2 });
  if (state.toasts.length > 3) state.toasts.shift();
}

export function say(state, text, seconds = 4) {
  state.message = text;
  state.messageUntil = state.t + seconds;
}

// Record a landed fish: purse, XP/level, log book, day tally, quest checks.
export function recordCatch(state, caught) {
  const { species, kg, coins } = caught;
  state.coins += coins;
  state.dayCoins += coins;
  state.dayKg += kg;
  state.catchesTotal += 1;
  state.dayCatches += 1;
  state.streak += 1;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  state.spotsCaught[state.spotIdx] = true;
  if (species.rarity >= 3) state.epicPlus += 1;
  if (species.rarity >= 5) state.mythic += 1;
  if (!state.dayBest || kg > state.dayBest.kg) state.dayBest = { name: species.name, kg };
  const entry = state.log[species.id] || { count: 0, bestKg: 0 };
  const isNew = entry.count === 0;
  entry.count += 1;
  entry.bestKg = Math.max(entry.bestKg, kg);
  state.log[species.id] = entry;

  const xpGain = 6 + species.rarity * 9 + Math.floor(kg * 2);
  state.xp += xpGain;
  let levelled = false;
  while (state.xp >= state.level * 120) {
    state.xp -= state.level * 120;
    state.level += 1;
    levelled = true;
  }
  if (isNew) toast(state, `New species! ${species.name}`, `${discoveredCount(state)} of ${SPECIES.length} in the log book`, '#8fe8c8');
  if (levelled) {
    toast(state, `Angler level ${state.level}!`, 'New spots may have opened — press 1-6', '#ffd98a');
    state.events.push({ type: 'levelup' });
  }
  for (const quest of QUESTS) {
    if (state.questsDone[quest.id]) continue;
    if (questProgress(state, quest) >= quest.target) {
      state.questsDone[quest.id] = true;
      state.coins += quest.reward;
      toast(state, `Quest complete: ${quest.name}`, `+${quest.reward} coins from the lantern post`, '#ffb43a');
      state.events.push({ type: 'quest' });
    }
  }
  state.lastCatch = { ...caught, isNew, xpGain, at: state.t };
  return state.lastCatch;
}

export function breakStreak(state) {
  state.streak = 0;
}

// Roll into the next morning: fresh weather, fresh day tally, dawn clock.
export function startNextDay(state, rng) {
  state.day += 1;
  state.clockMin = 6 * 60 + 10;
  state.dayCatches = 0;
  state.dayCoins = 0;
  state.dayKg = 0;
  state.dayBest = null;
  state.streak = 0;
  // Aurora weather only makes sense at the fjord/deep; keep it rare elsewhere.
  let w = rng.weighted([0, 1, 2, 3, 4, 5], (i) => [34, 20, 14, 16, 7, 9][i]);
  if (w === 5 && state.spotIdx !== 5 && state.spotIdx !== 3) w = 2;
  state.weatherIdx = w;
  state.phase = 'aim';
  state.panel = null;
}

export function saveGame(state) {
  try {
    const keep = {
      day: state.day, clockMin: state.clockMin, weatherIdx: state.weatherIdx,
      spotIdx: state.spotIdx, rodIdx: state.rodIdx, baitIdx: state.baitIdx,
      ownedRods: state.ownedRods, ownedBaits: state.ownedBaits, ownedTackle: state.ownedTackle,
      coins: state.coins, xp: state.xp, level: state.level,
      catchesTotal: state.catchesTotal, dayCatches: state.dayCatches,
      dayCoins: state.dayCoins, dayKg: state.dayKg, dayBest: state.dayBest,
      bestStreak: state.bestStreak, epicPlus: state.epicPlus, mythic: state.mythic,
      spotsCaught: state.spotsCaught, log: state.log, questsDone: state.questsDone,
      muted: state.muted,
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(keep));
  } catch { /* private mode: play on without a save */ }
}

export function loadGame(state) {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const keep = JSON.parse(raw);
    Object.assign(state, keep);
    if (!Array.isArray(state.ownedRods) || state.ownedRods.length !== 8) return false;
    return true;
  } catch {
    return false;
  }
}

export const tackleById = (id) => TACKLE.find((t) => t.id === id);
