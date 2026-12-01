// Survival systems: the inventory, eating, gathering yields, crafting costs,
// building placement and the slow pressure of hunger, cold and wounds.
// Gathering leads to building, building answers the night: that loop is the game.

import { COSTS, NEEDS, SURVIVOR } from './config.js';
import { YIELDS } from './world.js';
import { isNight } from './world.js';

export function createInventory() {
  return { wood: 0, stone: 0, berry: 5, fiber: 0, rawMeat: 0, cookedMeat: 0, gatheredTotal: 0, builtTotal: 0, kills: 0 };
}

export const BUILD_MENU = [
  { kind: 'campfire', name: 'Campfire', key: '1', hint: 'Warmth, light, cooks meat, scares wolves' },
  { kind: 'tent', name: 'Tent shelter', key: '2', hint: 'Sleep through night, restore health' },
  { kind: 'wall', name: 'Wooden wall', key: '3', hint: 'Blocks wolves for a while' },
  { kind: 'spikes', name: 'Spike trap', key: '4', hint: 'Wounds anything that steps in' },
  { kind: 'torch', name: 'Torch', key: '5', hint: 'A small carried light, placed' },
];

export function canAfford(inventory, kind) {
  const cost = COSTS[kind];
  return Object.entries(cost).every(([item, n]) => (inventory[item] ?? 0) >= n);
}

export function costLabel(kind) {
  return Object.entries(COSTS[kind]).map(([item, n]) => `${n} ${item}`).join(' + ');
}

export function payCost(inventory, kind) {
  for (const [item, n] of Object.entries(COSTS[kind])) inventory[item] -= n;
}

export function applyGather(inventory, node) {
  const y = YIELDS[node.kind];
  for (const [item, n] of Object.entries(y)) {
    if (item === 'label' || item === 'verb') continue;
    inventory[item] = (inventory[item] ?? 0) + n;
    inventory.gatheredTotal += n;
  }
  return y.label;
}

export function eatBerry(survivor, inventory) {
  if (inventory.berry <= 0 || survivor.hunger >= SURVIVOR.maxHunger - 1) return false;
  inventory.berry -= 1;
  survivor.hunger = Math.min(SURVIVOR.maxHunger, survivor.hunger + NEEDS.berryHunger);
  survivor.health = Math.min(SURVIVOR.maxHealth, survivor.health + NEEDS.berryHealth);
  return true;
}

export function eatCooked(survivor, inventory) {
  if (inventory.cookedMeat <= 0 || survivor.hunger >= SURVIVOR.maxHunger - 1) return false;
  inventory.cookedMeat -= 1;
  survivor.hunger = Math.min(SURVIVOR.maxHunger, survivor.hunger + NEEDS.cookedMeatHunger);
  survivor.health = Math.min(SURVIVOR.maxHealth, survivor.health + NEEDS.cookedMeatHealth);
  return true;
}

export function eatRaw(survivor, inventory) {
  if (inventory.rawMeat <= 0 || survivor.hunger >= SURVIVOR.maxHunger - 1) return false;
  inventory.rawMeat -= 1;
  survivor.hunger = Math.min(SURVIVOR.maxHunger, survivor.hunger + NEEDS.rawMeatHunger);
  return true;
}

/** Cook one raw meat if the survivor stands by a lit campfire. */
export function cookAtFire(survivor, inventory, structures) {
  if (inventory.rawMeat <= 0) return false;
  const near = structures.some((s) => s.kind === 'campfire' && Math.hypot(s.x - survivor.x, s.y - survivor.y) < 110);
  if (!near) return false;
  inventory.rawMeat -= 1; inventory.cookedMeat += 1;
  return true;
}

export function makeStructure(kind, x, y) {
  return { kind, x, y, hp: kind === 'wall' ? 60 : kind === 'tent' ? 90 : 999, builtAt: 0, flicker: Math.random() * 6 };
}

/** The per-second pressure of the wilds on health, hunger and warmth. */
export function updateNeeds(survivor, cycle, structures, dt) {
  survivor.hunger = Math.max(0, survivor.hunger - NEEDS.hungerPerSecond * dt);
  const nearFire = structures.some((s) => s.kind === 'campfire' && Math.hypot(s.x - survivor.x, s.y - survivor.y) < 130);
  const inTent = structures.some((s) => s.kind === 'tent' && Math.hypot(s.x - survivor.x, s.y - survivor.y) < 54);
  if (isNight(cycle) && !nearFire && !inTent) survivor.warmth = Math.max(0, survivor.warmth - NEEDS.nightWarmthPerSecond * dt);
  else if (nearFire) survivor.warmth = Math.min(SURVIVOR.maxWarmth, survivor.warmth + NEEDS.fireWarmthPerSecond * dt);
  else survivor.warmth = Math.min(SURVIVOR.maxWarmth, survivor.warmth + 6 * dt);

  if (survivor.hunger <= 0) survivor.health -= NEEDS.starveHealthPerSecond * dt;
  if (survivor.warmth <= 0 && isNight(cycle)) survivor.health -= NEEDS.coldHealthPerSecond * dt;
  if (survivor.hunger > 35 && survivor.warmth > 20 && survivor.health > 0) {
    survivor.health = Math.min(SURVIVOR.maxHealth, survivor.health + NEEDS.regenHealthPerSecond * dt * (inTent ? 2.4 : 1));
  }
  survivor.health = Math.max(0, survivor.health);
  return { nearFire, inTent };
}

export function survivalScore(state) {
  return state.day * 1000 + state.inventory.gatheredTotal * 6 + state.inventory.builtTotal * 45 + state.inventory.kills * 80 + Math.floor(state.elapsed);
}
