// Deterministic screenshot scenes (?shot=cover|reel|log|shop&seed=...).
// Each one is a real game state rendered by the real renderer — the cover
// is the densest action moment: a legendary fish thrashing at the surface
// on a taut line, full HUD, quest toast, school below, lanterns lit.

import { SPECIES, speciesById } from './species-catalog.js';
import { newCast } from './cast-and-reel.js';
import { spawnSchool, WATER_Y } from './fish-behavior.js';
import { toast } from './game-state.js';

function richAngler(state, rng) {
  state.day = 4;
  state.coins = 2840;
  state.level = 8;
  state.xp = 640;
  state.catchesTotal = 87;
  state.dayCatches = 14;
  state.dayCoins = 962;
  state.dayKg = 38.6;
  state.dayBest = { name: 'Golden Arowtail', kg: 6.1 };
  state.streak = 5;
  state.bestStreak = 9;
  state.epicPlus = 6;
  state.mythic = 1;
  state.ownedRods = [true, true, true, true, true, false, false, false];
  state.ownedBaits = [true, true, true, true, true, false, false, false];
  state.ownedTackle = { 'braided-line': true, 'lucky-lantern': true, 'chum-bucket': true };
  state.rodIdx = 4;
  state.baitIdx = 3;
  state.spotsCaught = { 0: true, 1: true, 2: true, 3: true };
  state.questsDone = { 'first-five': true, dozen: true, 'collector-10': true, 'collector-20': true, 'heavy-5': true, 'rich-day': true };
  // 24 of 36 species in the log book, with believable counts and bests.
  SPECIES.slice(0, 24).forEach((species, i) => {
    state.log[species.id] = {
      count: 1 + Math.floor(rng.next() * 9),
      bestKg: Math.round((species.minKg + (species.maxKg - species.minKg) * (0.35 + rng.next() * 0.6)) * 10) / 10,
    };
    void i;
  });
  state.messageUntil = 0;
}

function fightScene(state, speciesId, kg, coins, distance, tension, fishX, fishY, surgePhase) {
  const species = speciesById(speciesId);
  const cast = newCast();
  cast.species = species;
  cast.caught = { species, kg, coins, trophy: kg > species.maxKg * 0.86, roll: 0.9 };
  cast.distance = distance;
  cast.tension = tension;
  cast.staminaMax = 1.6;
  cast.stamina = 0.72;
  cast.fishX = fishX;
  cast.fishY = fishY;
  cast.bobberX = fishX + 90;
  cast.lureY = fishY;
  cast.surgePhase = surgePhase;
  cast.surgeDir = 1;
  cast.surgeT = 0.6;
  cast.angle = -0.44; // rod lowered toward the fish in the fight
  state.cast = cast;
  state.phase = 'fight';
}

export function setupShot(state, name, rng, particles) {
  richAngler(state, rng);
  state.shotMode = name;
  state.t = 12.35;

  if (name === 'cover') {
    state.spotIdx = 0; // Ember Lagoon at golden dusk
    state.clockMin = 18 * 60 + 42;
    state.weatherIdx = 0;
    spawnSchool(state, rng);
    fightScene(state, 'golden-arowtail', 6.1, 612, 0.22, 79, 872, WATER_Y + 16, 'warn');
    toast(state, '★ Quest complete: A Full Basket', '+160 coins from the lantern post', '#ffb43a');
    particles.splash(872, WATER_Y, true);
    particles.splash(806, WATER_Y, false);
    particles.sparkle(872, WATER_Y - 70, '#ffd98a', 26);
    particles.bubbles(872, WATER_Y + 60, 14);
  } else if (name === 'reel') {
    state.spotIdx = 3; // Moonlit Deep under an aurora
    state.clockMin = 21 * 60 + 34;
    state.weatherIdx = 5;
    state.baitIdx = 2; // glowgrub down deep
    spawnSchool(state, rng);
    fightScene(state, 'void-angler', 7.2, 688, 0.54, 94, 918, 528, 'surge');
    state.cast.surgePower = 1.1;
    toast(state, '✦ Aurora Night — the deep ones are stirring', 'Rare fish bite almost twice as often', '#a8c8ff');
    particles.bubbles(918, 510, 22);
    particles.sparkle(918, 528, '#b07fe8', 20);
    particles.splash(560, WATER_Y, false);
  } else if (name === 'log') {
    state.spotIdx = 2; // Coral Shallows, bright day behind the log book
    state.clockMin = 11 * 60 + 20;
    state.weatherIdx = 1;
    spawnSchool(state, rng);
    state.phase = 'aim';
    state.panel = 'log';
  } else if (name === 'shop') {
    state.spotIdx = 5; // Aurora Fjord behind the dockside shop
    state.clockMin = 20 * 60 + 48;
    state.weatherIdx = 5;
    state.level = 9;
    spawnSchool(state, rng);
    state.phase = 'aim';
    state.panel = 'shop';
    state.shopTab = 0;
    state.shopCursor = 5;
  }
  for (const toastItem of state.toasts) toastItem.until = state.t + 999;
}
