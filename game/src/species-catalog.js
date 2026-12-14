// The Lanterntide species catalog: 36 original fish across 6 rarity tiers.
// Every species carries its own behaviour, depth preference, home spots,
// palette and pattern, so a catch reads as that species and no other.

export const RARITIES = [
  { name: 'Common',    color: '#b8c7c9', stars: 1, weight: 100 },
  { name: 'Uncommon',  color: '#7fd08c', stars: 2, weight: 52 },
  { name: 'Rare',      color: '#57b6e8', stars: 3, weight: 24 },
  { name: 'Epic',      color: '#b07fe8', stars: 4, weight: 10 },
  { name: 'Legendary', color: '#ffb43a', stars: 5, weight: 3.4 },
  { name: 'Mythic',    color: '#ff5f8f', stars: 6, weight: 1.1 },
];

// Behaviour drives the fight: how the fish surges, rests and telegraphs.
//   cruiser - steady pull, honest surges
//   darter  - short violent dashes, long rests
//   lurker  - hangs deep, then one huge run
//   jumper  - leaps at the surface, slack-line danger
//   bulldog - never stops pulling, stamina fight
//   dancer  - weaves left/right, lean to counter
export const BEHAVIOURS = {
  cruiser: { surgePower: 0.55, surgeEvery: [2.6, 4.2], stamina: 1.0, label: 'steady cruiser' },
  darter:  { surgePower: 0.95, surgeEvery: [1.8, 3.4], stamina: 0.8, label: 'violent darter' },
  lurker:  { surgePower: 1.25, surgeEvery: [4.2, 6.5], stamina: 1.25, label: 'deep lurker' },
  jumper:  { surgePower: 0.75, surgeEvery: [2.2, 3.6], stamina: 0.9, label: 'surface jumper' },
  bulldog: { surgePower: 0.45, surgeEvery: [3.4, 5.0], stamina: 1.6, label: 'tireless bulldog' },
  dancer:  { surgePower: 0.7,  surgeEvery: [1.6, 2.8], stamina: 0.95, label: 'weaving dancer' },
};

// sp(name, rarity, minKg, maxKg, baseCoins, behaviour, depth 0..1, spots,
//    [body, belly, fin], pattern, shape 0 round / 1 sleek / 2 long, note)
function sp(name, rarity, minKg, maxKg, coins, behaviour, depth, spots, colors, pattern, shape, note) {
  return { id: name.toLowerCase().replace(/[^a-z]+/g, '-'), name, rarity, minKg, maxKg, coins,
           behaviour, depth, spots, colors, pattern, shape, note };
}

export const SPECIES = [
  // Ember Lagoon & everywhere shallows
  sp('Emberfin Dace',      0, 0.1, 0.6,   6, 'cruiser', 0.25, [0,1,2], ['#e8834a','#ffe3c2','#c2542a'], 'stripes', 1, 'Warm as a coal at dusk.'),
  sp('Pebble Perch',       0, 0.2, 0.9,   7, 'cruiser', 0.4,  [0,1,4], ['#8fa3a0','#e8f0e4','#5d7370'], 'bands',   0, 'Mottled like river stone.'),
  sp('Lantern Minnow',     0, 0.05,0.3,   5, 'darter',  0.15, [0,1,2,3],['#f2c94c','#fff3c4','#d99a26'], 'glow',   1, 'Its belly glows after dark.'),
  sp('Reedling',           0, 0.1, 0.5,   6, 'dancer',  0.2,  [1,0],   ['#7fae5a','#e6f2c8','#4e7a38'], 'stripes', 2, 'Slips between the mangrove roots.'),
  sp('Copper Koi',         1, 0.6, 2.4,  22, 'cruiser', 0.35, [0,2],   ['#d97b3f','#fff0dd','#a34d1e'], 'spots',   0, 'A lagoon regular, always hungry.'),
  sp('Sunset Gourami',     1, 0.4, 1.6,  20, 'dancer',  0.3,  [0,1],   ['#e86a92','#ffd9e2','#b83a63'], 'bands',   0, 'Painted by the last light.'),
  sp('Glass Eel',          2, 0.3, 1.4,  48, 'darter',  0.7,  [1,3],   ['#a8d8e8','#eefaff','#6aa8c4'], 'glow',    2, 'Nearly invisible until it runs.'),
  sp('Golden Arowtail',    4, 1.8, 6.5, 260, 'jumper',  0.3,  [0],     ['#f5b93a','#fff2c8','#c9821a'], 'stripes', 2, 'Leaps clean over the dock rail.'),

  // Misty Mangrove
  sp('Mudskipper Bream',   0, 0.2, 0.8,   7, 'bulldog', 0.45, [1,0],   ['#9a8a6a','#efe6cc','#6e6046'], 'spots',   0, 'Stubborn for its size.'),
  sp('Fogveil Catfish',    1, 0.8, 3.2,  26, 'lurker',  0.8,  [1,3],   ['#5a6e7e','#c8d6de','#39494f'], 'plain',   2, 'Whiskers first, questions later.'),
  sp('Jade Snakehead',     2, 0.9, 3.8,  55, 'darter',  0.5,  [1],     ['#3f9a6a','#d2f2dc','#256b45'], 'bands',   2, 'Strikes like a green whip.'),
  sp('Mangrove King',      3, 2.5, 9.0, 130, 'bulldog', 0.65, [1],     ['#4a7a4f','#e8f0c8','#2e5233'], 'spots',   0, 'Old ruler of the root maze.'),
  sp('Willowisp Tetra',    2, 0.05,0.25, 44, 'dancer',  0.2,  [1,3],   ['#8fe8d8','#eafff8','#3fbfa8'], 'glow',    1, 'A drifting spark in the fog.'),

  // Coral Shallows
  sp('Coral Damsel',       0, 0.05,0.35,  6, 'dancer',  0.25, [2],     ['#3a9ad9','#d8f2ff','#1e6aa8'], 'stripes', 0, 'Electric blue, endlessly busy.'),
  sp('Parrot Wrasse',      1, 0.5, 2.0,  24, 'cruiser', 0.4,  [2],     ['#2ec4a6','#e2fff4','#178a72'], 'bands',   1, 'Crunches coral, grins about it.'),
  sp('Clown Trigger',      1, 0.4, 1.5,  23, 'bulldog', 0.45, [2,4],   ['#f2a03a','#fff0d8','#c46a1a'], 'spots',   0, 'Small fish, enormous opinions.'),
  sp('Moonjelly Ray',      3, 3.0, 11.0,150, 'lurker',  0.75, [2,3],   ['#b8a8e8','#f2ecff','#7a68b8'], 'glow',    0, 'Drifts like a slow moon.'),
  sp('Rainbow Grouper',    3, 2.0, 8.0, 140, 'bulldog', 0.6,  [2,4],   ['#e85a7a','#ffe0e8','#a83a5a'], 'spots',   0, 'Every colour the reef owns.'),
  sp('Prism Seahorse',     2, 0.05,0.2,  52, 'dancer',  0.35, [2],     ['#f28fc4','#ffe8f4','#c45a96'], 'stripes', 2, 'Rare, delicate, priceless.'),

  // Moonlit Deep
  sp('Midnight Cod',       0, 0.5, 2.2,  10, 'lurker',  0.85, [3,5],   ['#3a4a6a','#b8c8e0','#232f47'], 'spots',   1, 'Comes up only for lantern light.'),
  sp('Starfall Herring',   0, 0.1, 0.5,   8, 'darter',  0.3,  [3,5],   ['#c8d8f2','#ffffff','#8aa8cc'], 'glow',    1, 'Scales like fallen stars.'),
  sp('Abyss Lanternfish',  1, 0.2, 0.9,  30, 'dancer',  0.9,  [3],     ['#2a3a5e','#a8c8ff','#16223e'], 'glow',    1, 'Carries its own streetlamp.'),
  sp('Silver Oarfish',     3, 4.0, 14.0,170, 'dancer',  0.8,  [3,5],   ['#d8e4ee','#ffffff','#9ab4c8'], 'bands',   2, 'A ribbon of moonlight, metres long.'),
  sp('Void Angler',        4, 2.0, 7.5, 300, 'lurker',  0.95, [3],     ['#2e2440','#8f7fc4','#171126'], 'glow',    0, 'Its lure outshines yours. Beware.'),
  sp('Aurora Leviathan',   5, 12.0,38.0,900, 'bulldog', 0.7,  [3,5],   ['#3fd8b8','#eafff6','#1a8a72'], 'glow',    2, 'The deep itself, wearing colours.'),

  // Storm Reef
  sp('Gale Mackerel',      0, 0.3, 1.2,   9, 'darter',  0.35, [4,0],   ['#4a8ab8','#e0f2ff','#2a5e82'], 'stripes', 1, 'Faster than the weather.'),
  sp('Breaker Bass',       1, 0.8, 3.4,  28, 'bulldog', 0.5,  [4,2],   ['#5e7a8a','#e4eef2','#3a505e'], 'bands',   1, 'Lives where waves break.'),
  sp('Lightning Pike',     2, 1.0, 4.2,  62, 'darter',  0.45, [4],     ['#f2d13a','#fff8d8','#c4a018'], 'stripes', 2, 'A yellow bolt with teeth.'),
  sp('Tempest Tuna',       3, 5.0, 18.0,190, 'cruiser', 0.55, [4],     ['#2a5e9e','#d8ecff','#173d68'], 'plain',   1, 'Pure muscle, storm-fed.'),
  sp('Storm Herald',       4, 3.0, 10.0,340, 'jumper',  0.4,  [4],     ['#7a8fe8','#eef0ff','#46579e'], 'glow',    1, 'Arrives with the thunder.'),
  sp('Crown of Squalls',   5, 8.0, 26.0,950, 'darter',  0.6,  [4],     ['#9a6ae8','#f2eaff','#5e3aa8'], 'glow',    1, 'Said to wear the storm as a crown.'),

  // Aurora Fjord
  sp('Frost Char',         0, 0.3, 1.4,  11, 'cruiser', 0.5,  [5],     ['#a8c8d8','#ffffff','#6a94aa'], 'spots',   1, 'Cold water, warm heart.'),
  sp('Glacier Salmon',     1, 1.2, 4.6,  34, 'jumper',  0.4,  [5],     ['#e88a7a','#ffe8e0','#b85444'], 'plain',   1, 'Leaps meltwater falls for fun.'),
  sp('Aurora Trout',       2, 0.6, 2.6,  68, 'dancer',  0.45, [5,3],   ['#5ad8a8','#eafff2','#2a9a72'], 'glow',    1, 'Striped with sky-fire.'),
  sp('Icebound Sturgeon',  3, 6.0, 22.0,210, 'bulldog', 0.85, [5],     ['#8a9aaa','#eef4f8','#5a6e7e'], 'bands',   2, 'Older than the fjord road.'),
  sp('Fjordlight Serpent', 5, 9.0, 30.0,980, 'dancer',  0.75, [5],     ['#4ae8d8','#eafffb','#1a9a8a'], 'glow',    2, 'It dances under the aurora.'),
];

export const speciesById = (id) => SPECIES.find((s) => s.id === id);
export const speciesAtSpot = (spotIdx) => SPECIES.filter((s) => s.spots.includes(spotIdx));
