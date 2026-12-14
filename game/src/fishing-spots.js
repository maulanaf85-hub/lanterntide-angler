// Six lantern-lit fishing spots, the weather that rolls over them, and the
// shape of a Lanterntide day. Spot palettes carry the mood of each biome.

export const SPOTS = [
  {
    id: 'ember-lagoon', name: 'Ember Lagoon', unlockLevel: 1, depthM: 9,
    tagline: 'Sunset water, lanterns on the dock, koi at your feet.',
    sky: ['#2e2a5e', '#b84a6e', '#ffb36b'], water: ['#2a7a8c', '#0d3a4a'],
    land: '#3a2a4a', accent: '#ffb43a', decor: 'lagoon',
  },
  {
    id: 'misty-mangrove', name: 'Misty Mangrove', unlockLevel: 2, depthM: 7,
    tagline: 'Fog between the roots; whiskered things wait below.',
    sky: ['#3a5a5e', '#7aa8a0', '#d8e8d0'], water: ['#2e6e5e', '#0f352c'],
    land: '#22382c', accent: '#8fe8c8', decor: 'mangrove',
  },
  {
    id: 'coral-shallows', name: 'Coral Shallows', unlockLevel: 3, depthM: 12,
    tagline: 'A rainbow reef in gin-clear water. Mind the grouper.',
    sky: ['#1e6ab8', '#4ab8e8', '#c8f2ff'], water: ['#1e9ab8', '#0a4a6e'],
    land: '#7a5a3a', accent: '#ff8fb0', decor: 'coral',
  },
  {
    id: 'moonlit-deep', name: 'Moonlit Deep', unlockLevel: 5, depthM: 40,
    tagline: 'Black water, glowing fish, things with their own lamps.',
    sky: ['#060a24', '#16224e', '#3a4a7e'], water: ['#123a5e', '#04101f'],
    land: '#10182e', accent: '#a8c8ff', decor: 'deep',
  },
  {
    id: 'storm-reef', name: 'Storm Reef', unlockLevel: 7, depthM: 18,
    tagline: 'Breakers, thunder, and fish built like torpedoes.',
    sky: ['#2a3448', '#5a6a82', '#a8b8c8'], water: ['#2a5e7e', '#0d2c40'],
    land: '#2c3440', accent: '#f2d13a', decor: 'reef',
  },
  {
    id: 'aurora-fjord', name: 'Aurora Fjord', unlockLevel: 9, depthM: 30,
    tagline: 'Ice cliffs under sky-fire; the serpent dances here.',
    sky: ['#04101f', '#0d2c40', '#1a5e5e'], water: ['#145e6e', '#06222e'],
    land: '#dceef2', accent: '#4ae8b8', decor: 'fjord',
  },
];

// Weather changes the bite: rain wakes fish up, storms favour monsters,
// fog favours the shy, aurora nights favour the glowing and the rare.
export const WEATHERS = [
  { id: 'clear',  name: 'Clear & Calm', icon: '☀', biteMul: 1.0,  rareMul: 1.0, desc: 'Honest fishing weather.' },
  { id: 'rain',   name: 'Soft Rain',    icon: '☂', biteMul: 1.45, rareMul: 1.15, desc: 'Rain rings wake every fish.' },
  { id: 'fog',    name: 'Lantern Fog',  icon: '≋', biteMul: 0.85, rareMul: 1.5, desc: 'Shy fish forget to be shy.' },
  { id: 'wind',   name: 'Trade Wind',   icon: '➤', biteMul: 1.15, rareMul: 1.05, desc: 'Casts drift; bait dances.' },
  { id: 'storm',  name: 'Thunderstorm', icon: '⚡', biteMul: 0.75, rareMul: 2.1, desc: 'Only monsters feed in this.' },
  { id: 'aurora', name: 'Aurora Night', icon: '✦', biteMul: 1.1,  rareMul: 1.9, desc: 'Sky-fire stirs the deep ones.' },
];

// A day runs 06:00 to 22:00. Phase tints the sky and shifts which fish feed.
export function dayPhase(clockMin) {
  if (clockMin < 480) return { id: 'dawn', name: 'Dawn', rareMul: 1.25, tint: 'rgba(255,160,90,0.10)' };
  if (clockMin < 1020) return { id: 'day', name: 'Day', rareMul: 0.9, tint: 'rgba(255,255,255,0)' };
  if (clockMin < 1170) return { id: 'dusk', name: 'Dusk', rareMul: 1.45, tint: 'rgba(255,110,70,0.13)' };
  return { id: 'night', name: 'Night', rareMul: 1.7, tint: 'rgba(10,16,60,0.34)' };
}

export const formatClock = (clockMin) => {
  const h = Math.floor(clockMin / 60) % 24;
  const m = Math.floor(clockMin % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};
