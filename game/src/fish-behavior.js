// Fish behaviour: the ambient school that swims each spot, which species
// decides to bite (rarity x bait x weather x time x depth), and how big
// and valuable the hooked fish turns out to be.

import { SPECIES, RARITIES, speciesAtSpot } from './species-catalog.js';
import { WEATHERS, dayPhase } from './fishing-spots.js';
import { BAITS } from './gear-and-quests.js';
import { hasTackle } from './game-state.js';
import { clamp, TAU } from './seeded-random.js';

export const WATER_Y = 302;
export const FLOOR_Y = 764;

// A living backdrop: a dozen fish cruising at their preferred depths.
export function spawnSchool(state, rng) {
  const pool = speciesAtSpot(state.spotIdx);
  state.school = [];
  for (let i = 0; i < 15; i++) {
    const species = rng.weighted(pool, (s) => RARITIES[s.rarity].weight);
    state.school.push({
      species,
      x: rng.range(330, 1260),
      depth: clamp(species.depth + rng.range(-0.12, 0.12), 0.06, 0.96),
      dir: rng.chance(0.5) ? 1 : -1,
      speed: rng.range(14, 42) * (species.behaviour === 'darter' ? 1.7 : 1),
      size: rng.range(26, 54) * (1 + species.rarity * 0.16),
      wobble: rng.range(0, TAU),
      dartAt: rng.range(2, 9),
    });
  }
}

export function updateSchool(state, dt) {
  for (const fish of state.school) {
    fish.wobble += dt * (2 + fish.speed / 30);
    fish.dartAt -= dt;
    let speed = fish.speed;
    if (fish.species.behaviour === 'darter' && fish.dartAt < 0.35 && fish.dartAt > 0) speed *= 4.2;
    if (fish.dartAt <= 0) fish.dartAt = 3 + Math.random() * 6;
    fish.x += fish.dir * speed * dt;
    if (fish.x > 1300) { fish.x = 1300; fish.dir = -1; }
    if (fish.x < 315) { fish.x = 315; fish.dir = 1; }
  }
}

export const schoolY = (fish) => WATER_Y + 46 + fish.depth * (FLOOR_Y - WATER_Y - 90);

// Which species takes the bait. Depth match matters: a glowgrub sunk deep
// finds deep fish; a moonmoth on the surface finds jumpers.
export function pickBiteSpecies(state, rng, lureDepth) {
  const pool = speciesAtSpot(state.spotIdx);
  const bait = BAITS[state.baitIdx];
  const weather = WEATHERS[state.weatherIdx];
  const phase = dayPhase(state.clockMin);
  const lanternBonus = hasTackle(state, 'lucky-lantern') ? 1.3 : 1;
  return rng.weighted(pool, (s) => {
    let w = RARITIES[s.rarity].weight;
    const depthMatch = 1 - Math.abs(s.depth - lureDepth);
    w *= 0.25 + depthMatch * depthMatch * 1.6;
    if (s.rarity >= 2) w *= (1 + bait.rareBonus) * weather.rareMul * phase.rareMul * lanternBonus;
    if (s.pattern === 'glow' && (phase.id === 'night' || state.weatherIdx === 5)) w *= 2.2;
    if (s.behaviour === 'jumper' && (phase.id === 'dawn' || phase.id === 'dusk')) w *= 1.8;
    return w;
  });
}

// Seconds until the next bite, given bait, weather and tackle.
export function biteDelay(state, rng) {
  const bait = BAITS[state.baitIdx];
  const weather = WEATHERS[state.weatherIdx];
  let base = rng.range(2.6, 6.4) / (bait.attract * weather.biteMul);
  if (hasTackle(state, 'chum-bucket')) base *= 0.65;
  return Math.max(1.1, base);
}

// Roll the hooked individual's size and coin value. Weight is skewed small;
// a near-max roll is a "trophy" worth double.
export function rollCatch(state, rng, species) {
  const roll = Math.pow(rng.next(), 1.6);
  const kg = Math.round((species.minKg + (species.maxKg - species.minKg) * roll) * 10) / 10;
  const trophy = roll > 0.86;
  let coins = Math.round(species.coins * (0.55 + roll * 1.5) * (trophy ? 2 : 1));
  if (hasTackle(state, 'gilded-hook')) coins = Math.round(coins * 1.25);
  return { species, kg, coins, trophy, roll };
}

export { SPECIES };
