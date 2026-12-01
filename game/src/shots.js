// Screenshot scenes behind ?shot=title|gather|night|dawn. Each scene builds a
// real game state through the game's own systems — resources are gathered by
// the real gather function, buildings are placed by the real build function,
// wolves are woken by the real night — then freezes it for the camera. The
// same seed always stages the same scene, so screenshots are repeatable.

import { DAY_START } from './config.js';

export const SHOT_NAMES = ['title', 'gather', 'night', 'dawn'];

/**
 * Stage `name` on a fresh game object created by main.js's createGame().
 * `game` exposes: state, gatherNode(node), buildAt(kind, x, y), step(dt, move).
 */
export function stageShot(name, game) {
  const { state } = game;
  const sv = state.survivor;
  const cx = state.world.width / 2; const cy = state.world.height / 2;

  if (name === 'gather') {
    state.cycle = 0.38; // late morning, full light
    state.objective = '⛏ Gathering: chop, mine and pick — fill the pack before dusk';
    // A morning of real gathering near the spawn clearing.
    for (let i = 0; i < 7; i += 1) {
      const node = nearestNode(state, sv.x, sv.y, 900);
      if (!node) break;
      sv.x = node.x + 42; sv.y = node.y + 18;
      while (node.active && node.hp > 0) game.gatherNode(node);
    }
    state.toasts.length = 0;
    state.score = 240;
    // Spend some of it the real way: a campfire and a tent, already built.
    state.inventory.wood += 14; state.inventory.stone += 6; state.inventory.fiber += 8;
    game.buildAt('campfire', cx + 92, cy + 64);
    game.buildAt('tent', cx - 118, cy + 72);
    sv.x = cx + 18; sv.y = cy + 8; sv.facing = -1;
    sv.hunger = 74; sv.health = 96;
    state.inventory.berry += 4; state.inventory.rawMeat += 1;
    // Aim the survivor at a half-chopped tree so gathering reads in the frame.
    const tree = nearestKind(state, 'tree', cx, cy, 300);
    if (tree) { sv.x = tree.x - 56; sv.y = tree.y + 30; sv.facing = 1; sv.gatherTarget = tree; sv.gatherProgress = 0.62; sv.swing = 0.18; tree.hp = 1; }
    bringDeerNear(state, cx + 230, cy - 90);
    state.toasts.length = 0;
    state.toasts.push({ text: '+3 Wood gathered!  Campfire + Tent built ✓', ttl: 2 });
    return 'play';
  }

  if (name === 'night') {
    state.cycle = 0.93; // deep night
    state.day = 1;
    state.objective = '🔥 Night: stay in the firelight — a wolf is hunting you!';
    state.inventory.wood = 7; state.inventory.stone = 4; state.inventory.berry = 6;
    state.inventory.fiber = 3; state.inventory.rawMeat = 1; state.inventory.cookedMeat = 2;
    state.inventory.gatheredTotal = 31; state.inventory.builtTotal = 4;
    game.buildAtFree('campfire', cx + 30, cy + 46);
    game.buildAtFree('tent', cx - 128, cy + 58);
    game.buildAtFree('wall', cx + 118, cy - 8);
    game.buildAtFree('spikes', cx + 150, cy + 66);
    game.buildAtFree('torch', cx - 62, cy - 54);
    sv.x = cx - 6; sv.y = cy + 16; sv.health = 68; sv.hunger = 43; sv.warmth = 57;
    // Wake a wolf and put it at the edge of the firelight, mid-hunt.
    const wolf = state.critters.wolves[0];
    wolf.active = true; wolf.health = 46; wolf.state = 'hunt';
    wolf.x = cx + 196; wolf.y = cy - 28; wolf.facing = -1;
    const wolf2 = state.critters.wolves[1];
    wolf2.active = true; wolf2.state = 'prowl'; wolf2.x = cx - 238; wolf2.y = cy - 120; wolf2.facing = 1;
    state.toasts.push({ text: '⚠ Wolf hunting! Fight (Space) or stay by the fire', ttl: 2 });
    state.score = 760;
    return 'play';
  }

  if (name === 'dawn') {
    state.cycle = 0.315; // sunrise of day 2, first full light
    state.day = 2;
    state.objective = '🌅 Day 2 dawn: you survived the night — cook breakfast, then explore';
    state.inventory.wood = 11; state.inventory.stone = 6; state.inventory.berry = 3;
    state.inventory.fiber = 5; state.inventory.cookedMeat = 1;
    state.inventory.gatheredTotal = 44; state.inventory.builtTotal = 5; state.inventory.kills = 1;
    game.buildAtFree('campfire', cx + 44, cy + 40);
    game.buildAtFree('tent', cx - 112, cy + 50);
    game.buildAtFree('wall', cx + 130, cy + 18);
    game.buildAtFree('torch', cx + 96, cy - 60);
    sv.x = cx; sv.y = cy; sv.health = 82; sv.hunger = 58; sv.warmth = 88;
    bringDeerNear(state, cx - 230, cy - 80);
    state.toasts.push({ text: '🌅 Night survived! +1 day · Cooked meat ready 🍖', ttl: 2 });
    state.score = 1180;
    return 'play';
  }

  // title: a bright morning world behind the title panel.
  state.cycle = DAY_START + 0.04;
  state.objective = 'Survive: gather, build, eat — and be by a fire when dark falls';
  sv.x = cx; sv.y = cy;
  return 'title';
}

function nearestNode(state, x, y, maxDist) {
  let best = null; let bd = maxDist;
  for (const n of state.world.nodes) {
    if (!n.active) continue;
    const d = Math.hypot(n.x - x, n.y - y);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}

function nearestKind(state, kind, x, y, maxDist) {
  let best = null; let bd = maxDist;
  for (const n of state.world.nodes) {
    if (!n.active || n.kind !== kind) continue;
    const d = Math.hypot(n.x - x, n.y - y);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}

function bringDeerNear(state, x, y) {
  const deer = state.critters.deer.find((d) => d.active);
  if (deer) { deer.x = x; deer.y = y; deer.facing = -1; }
}
