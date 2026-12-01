// The wilds themselves: terrain patches, a river, trees, rocks, berry bushes,
// grass tufts and the resource nodes a survivor gathers from. The world is
// generated once from a seed and nodes regrow slowly, so a stripped clearing
// is a real cost and moving camp is a real choice.

import { WORLD } from './config.js';
import { range } from './random.js';

export const NODE_TREE = 'tree';
export const NODE_ROCK = 'rock';
export const NODE_BERRY = 'berry';
export const NODE_GRASS = 'grass';
export const NODE_DEADWOOD = 'deadwood';

export const YIELDS = {
  tree: { wood: 3, label: 'Wood', verb: 'Chop tree' },
  rock: { stone: 3, label: 'Stone', verb: 'Mine rock' },
  berry: { berry: 3, label: 'Berries', verb: 'Pick berries' },
  grass: { fiber: 2, label: 'Fiber', verb: 'Pull grass' },
  deadwood: { wood: 2, label: 'Wood', verb: 'Gather deadwood' },
};

function makeNode(random, kind, x, y) {
  return {
    kind, x, y,
    hp: kind === NODE_TREE ? 3 : kind === NODE_ROCK ? 3 : 2,
    maxHp: kind === NODE_TREE ? 3 : kind === NODE_ROCK ? 3 : 2,
    size: kind === NODE_TREE ? range(random, 30, 44) : kind === NODE_ROCK ? range(random, 22, 34) : range(random, 16, 24),
    sway: range(random, 0, Math.PI * 2),
    regrow: 0,
    active: true,
  };
}

export function createWorld(random) {
  const patches = [];
  for (let i = 0; i < 90; i += 1) {
    patches.push({
      x: range(random, 0, WORLD.width), y: range(random, 0, WORLD.height),
      r: range(random, 90, 280), tone: Math.floor(range(random, 0, 3)),
    });
  }
  // A river bends down the eastern side; its bank is sand and good stone.
  const river = [];
  for (let y = -40; y <= WORLD.height + 40; y += 80) {
    river.push({ y, x: 2050 + Math.sin(y * 0.004) * 170 + range(random, -18, 18), w: range(random, 110, 150) });
  }
  const nodes = [];
  const nearRiver = (x) => river.some((seg) => Math.abs(seg.x - x) < seg.w + 70);
  function scatter(kind, count, margin) {
    for (let i = 0; i < count; i += 1) {
      const x = range(random, margin, WORLD.width - margin);
      const y = range(random, margin, WORLD.height - margin);
      if (nearRiver(x) && kind === NODE_TREE) continue;
      if (Math.hypot(x - WORLD.width / 2, y - WORLD.height / 2) < 120) continue;
      nodes.push(makeNode(random, kind, x, y));
    }
  }
  scatter(NODE_TREE, 95, 60);
  scatter(NODE_ROCK, 52, 50);
  scatter(NODE_BERRY, 42, 50);
  scatter(NODE_GRASS, 70, 40);
  scatter(NODE_DEADWOOD, 30, 50);

  const flowers = [];
  for (let i = 0; i < 160; i += 1) {
    flowers.push({ x: range(random, 10, WORLD.width - 10), y: range(random, 10, WORLD.height - 10), hue: Math.floor(range(random, 0, 4)), s: range(random, 2, 4) });
  }

  function nodeAt(x, y, reach) {
    let best = null; let bestDist = reach;
    for (const node of nodes) {
      if (!node.active) continue;
      const d = Math.hypot(node.x - x, node.y - y);
      if (d < bestDist) { best = node; bestDist = d; }
    }
    return best;
  }

  function update(dt) {
    for (const node of nodes) {
      node.sway += dt * 0.7;
      if (!node.active) {
        node.regrow -= dt;
        if (node.regrow <= 0) { node.active = true; node.hp = node.maxHp; }
      }
    }
  }

  function harvest(node) {
    node.hp -= 1;
    if (node.hp <= 0) { node.active = false; node.regrow = 45; return true; }
    return false;
  }

  return { patches, river, nodes, flowers, nodeAt, update, harvest, width: WORLD.width, height: WORLD.height };
}

/** Daylight 0..1 for a cycle fraction: bright midday, true dark at night. */
export function daylightAt(cycle) {
  const sun = Math.sin((cycle - 0.25) * Math.PI * 2);
  return Math.max(0, Math.min(1, sun * 1.6 + 0.25));
}

export function isNight(cycle) {
  return daylightAt(cycle) < 0.22;
}

export function clockLabel(cycle) {
  const hour = Math.floor(cycle * 24);
  const minute = Math.floor((cycle * 24 - hour) * 60 / 10) * 10;
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function phaseLabel(cycle) {
  if (cycle < 0.24) return 'Night — stay by fire';
  if (cycle < 0.34) return 'Dawn';
  if (cycle < 0.46) return 'Morning';
  if (cycle < 0.58) return 'Midday';
  if (cycle < 0.68) return 'Afternoon';
  if (cycle < 0.78) return 'Dusk — wolves soon';
  return 'Night — stay by fire';
}
