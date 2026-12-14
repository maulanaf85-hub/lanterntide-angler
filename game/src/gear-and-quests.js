// The dockside shop: 8 rods, 8 baits, 6 tackle upgrades, and the 12 quests
// pinned to the lantern post. Gear genuinely changes the cast and the fight.

export const RODS = [
  { name: 'Bamboo Twig',      price: 0,    power: 1.0, reel: 1.0,  lineKg: 4,  color: '#c8a86a', desc: 'It bends. That is the whole feature list.' },
  { name: 'Reedwhistle Rod',  price: 90,   power: 1.15, reel: 1.1, lineKg: 6,  color: '#8ab86a', desc: 'Hums a note when a fish is near.' },
  { name: 'Copperwire Rod',   price: 220,  power: 1.3, reel: 1.22, lineKg: 9,  color: '#d98a4a', desc: 'Warm in the hand, strong in the surge.' },
  { name: 'Lanternwood Rod',  price: 480,  power: 1.45, reel: 1.35, lineKg: 13, color: '#ffb43a', desc: 'Carved from a retired harbour lantern.' },
  { name: 'Coralheart Rod',   price: 900,  power: 1.6, reel: 1.5,  lineKg: 18, color: '#ff8fb0', desc: 'Grown, not made. The reef approves.' },
  { name: 'Stormglass Rod',   price: 1600, power: 1.8, reel: 1.68, lineKg: 25, color: '#7a8fe8', desc: 'Fulgurite core; crackles before a bite.' },
  { name: 'Moonwhale Rod',    price: 2800, power: 2.05, reel: 1.9, lineKg: 36, color: '#a8c8ff', desc: 'Baleen and moonlight. Absurdly strong.' },
  { name: 'Aurora Serpent Rod', price: 5000, power: 2.4, reel: 2.2, lineKg: 55, color: '#4ae8b8', desc: 'It dances. So will the fish. Briefly.' },
];

export const BAITS = [
  { name: 'Dock Worm',       price: 0,   attract: 1.0,  rareBonus: 0,    depth: 0.35, color: '#e88a9a', desc: 'Honest worm, honest fish.' },
  { name: 'Ember Shrimp',    price: 60,  attract: 1.25, rareBonus: 0.15, depth: 0.3,  color: '#ff9a5a', desc: 'Lagoon fish lose their manners.' },
  { name: 'Glowgrub',        price: 140, attract: 1.15, rareBonus: 0.45, depth: 0.75, color: '#b8ff7a', desc: 'A green lantern the deep cannot ignore.' },
  { name: 'Silver Spinner',  price: 260, attract: 1.4,  rareBonus: 0.25, depth: 0.45, color: '#d8e4ee', desc: 'Flashes like a fleeing herring.' },
  { name: 'Coral Crab',      price: 420, attract: 1.3,  rareBonus: 0.55, depth: 0.6,  color: '#ff7a6a', desc: 'Reef royalty fights over these.' },
  { name: 'Thunder Lure',    price: 700, attract: 1.2,  rareBonus: 0.9,  depth: 0.5,  color: '#f2d13a', desc: 'Buzzes. Storm fish come to argue.' },
  { name: 'Moonmoth Fly',    price: 1100, attract: 1.35, rareBonus: 1.25, depth: 0.25, color: '#c8b8ff', desc: 'Only the night shift respects it.' },
  { name: 'Aurora Pearl',    price: 2000, attract: 1.5,  rareBonus: 1.8,  depth: 0.85, color: '#4ae8d8', desc: 'A pearl that remembers the sky-fire.' },
];

// Tackle: one-time upgrades that stack with rod and bait.
export const TACKLE = [
  { id: 'braided-line', name: 'Braided Line',    price: 180, desc: '+40% line strength before it snaps.' },
  { id: 'smooth-drag',  name: 'Silk Drag Reel',  price: 320, desc: 'Tension builds 25% slower while reeling.' },
  { id: 'lucky-lantern', name: 'Lucky Lantern',  price: 450, desc: 'Rare fish bite 30% more often.' },
  { id: 'wide-net',     name: 'Wide Landing Net', price: 600, desc: 'Fish count as landed from farther out.' },
  { id: 'chum-bucket',  name: 'Chum Bucket',     price: 800, desc: 'Bites come 35% faster at every spot.' },
  { id: 'gilded-hook',  name: 'Gilded Hook',     price: 1200, desc: 'Every catch sells for 25% more.' },
];

export const QUESTS = [
  { id: 'first-five',    name: 'Warm-Up Casts',     desc: 'Catch 5 fish in one day',        kind: 'dayCatches', target: 5,    reward: 60 },
  { id: 'dozen',         name: 'A Full Basket',     desc: 'Catch 12 fish in one day',       kind: 'dayCatches', target: 12,   reward: 160 },
  { id: 'collector-10',  name: 'Field Guide I',     desc: 'Discover 10 species',            kind: 'species',    target: 10,   reward: 200 },
  { id: 'collector-20',  name: 'Field Guide II',    desc: 'Discover 20 species',            kind: 'species',    target: 20,   reward: 450 },
  { id: 'collector-36',  name: 'The Whole Lantern', desc: 'Discover all 36 species',        kind: 'species',    target: 36,   reward: 2000 },
  { id: 'heavy-5',       name: 'Arms Like Rope',    desc: 'Land a fish over 5 kg',          kind: 'bestKg',     target: 5,    reward: 150 },
  { id: 'heavy-15',      name: 'Dockside Legend',   desc: 'Land a fish over 15 kg',         kind: 'bestKg',     target: 15,   reward: 600 },
  { id: 'epic-3',        name: 'Purple Fever',      desc: 'Catch 3 Epic-or-better fish',    kind: 'epicPlus',   target: 3,    reward: 400 },
  { id: 'mythic-1',      name: 'Touch the Myth',    desc: 'Catch a Mythic fish',            kind: 'mythic',     target: 1,    reward: 1500 },
  { id: 'rich-day',      name: 'Golden Day',        desc: 'Earn 800 coins in one day',      kind: 'dayCoins',   target: 800,  reward: 300 },
  { id: 'streak-6',      name: 'On Fire',           desc: 'Land 6 fish without a snap/escape', kind: 'streak', target: 6,    reward: 250 },
  { id: 'tourist',       name: 'Lantern Tourist',   desc: 'Catch a fish at 4 different spots', kind: 'spots',  target: 4,    reward: 350 },
];
