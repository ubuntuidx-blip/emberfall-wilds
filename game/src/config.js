// Emberfall Wilds — every tuning number in one place.
// The view is a fixed 1280x720 logical canvas; the world itself is much larger
// and a camera follows the survivor through it.

export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 2600, height: 1800 };
export const STEP = 1 / 60;

export const DAY_LENGTH = 150; // seconds for a full day + night cycle
export const DAY_START = 0.28; // cycle fraction where a fresh run begins (morning)

export const SURVIVOR = {
  radius: 16,
  speed: 218,
  sprintSpeed: 320,
  reach: 78,
  gatherTime: 0.55,
  attackTime: 0.32,
  attackDamage: 34,
  maxHealth: 100,
  maxHunger: 100,
  maxWarmth: 100,
};

export const NEEDS = {
  hungerPerSecond: 100 / 210, // an empty belly in about three and a half minutes
  starveHealthPerSecond: 4.2,
  coldHealthPerSecond: 2.6,
  nightWarmthPerSecond: 3.4,
  fireWarmthPerSecond: 26,
  regenHealthPerSecond: 2.2,
  berryHunger: 22,
  berryHealth: 4,
  cookedMeatHunger: 46,
  cookedMeatHealth: 10,
  rawMeatHunger: 16,
};

export const COSTS = {
  campfire: { wood: 5, stone: 3 },
  tent: { wood: 8, fiber: 6 },
  wall: { wood: 4 },
  spikes: { wood: 3, stone: 2 },
  torch: { wood: 2, fiber: 1 },
};

export const WOLF = {
  radius: 17,
  speed: 148,
  chaseSpeed: 196,
  damage: 11,
  health: 70,
  sight: 340,
  fireFear: 120,
};

export const DEER = { radius: 15, speed: 120, fleeSpeed: 235, health: 40 };

export const PALETTE = {
  grassLight: '#5d9c4e',
  grass: '#4c8a41',
  grassDark: '#3a7034',
  dirt: '#8a6b46',
  sand: '#c9b078',
  water: '#2e6f8e',
  waterDeep: '#245a76',
  wood: '#7a5230',
  woodDark: '#5d3d22',
  leaf: '#2f6b2f',
  leafLight: '#3f8a3a',
  stone: '#8d9299',
  stoneDark: '#62676e',
  berry: '#d94f6a',
  night: '#0a1428',
  fire: '#ff9a3c',
  fireCore: '#ffd23c',
  hudPanel: 'rgba(18,26,18,0.82)',
  hudEdge: '#d8c690',
  text: '#f4ecd8',
  muted: '#cbbf9f',
  health: '#e5534b',
  hunger: '#f2a33c',
  warmth: '#6ec6e8',
};

export const FONT = '"Trebuchet MS", system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'emberfall-wilds.best-days';
