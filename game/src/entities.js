// Living things: the survivor, deer that flee and drop meat, and wolves that
// sleep by day and hunt by night. Wolves fear campfire light, which is the
// whole reason to spend wood on a fire before dark.

import { DEER, SURVIVOR, WOLF, WORLD } from './config.js';
import { isNight } from './world.js';
import { range } from './random.js';

export function createSurvivor(x, y) {
  return {
    x, y, vx: 0, vy: 0, radius: SURVIVOR.radius,
    facing: 1, walkPhase: 0, swing: 0, swingKind: 'gather',
    health: SURVIVOR.maxHealth, hunger: SURVIVOR.maxHunger, warmth: SURVIVOR.maxWarmth,
    hurtFlash: 0, gatherTarget: null, gatherProgress: 0, attackCooldown: 0,
    tool: 'Axe & hands',
  };
}

export function createCritters(random) {
  const deer = [];
  for (let i = 0; i < 9; i += 1) {
    deer.push({
      x: range(random, 120, WORLD.width - 120), y: range(random, 120, WORLD.height - 120),
      vx: 0, vy: 0, health: DEER.health, graze: range(random, 1, 4), walkPhase: range(random, 0, 6),
      facing: random() > 0.5 ? 1 : -1, active: true, hurtFlash: 0,
    });
  }
  const wolves = [];
  for (let i = 0; i < 7; i += 1) {
    // Dens sit near the map edges, far from the spawn clearing.
    const edge = i % 4;
    const x = edge === 0 ? range(random, 80, 420) : edge === 1 ? range(random, WORLD.width - 420, WORLD.width - 80) : range(random, 300, WORLD.width - 300);
    const y = edge === 2 ? range(random, 80, 380) : edge === 3 ? range(random, WORLD.height - 380, WORLD.height - 80) : range(random, 200, WORLD.height - 200);
    wolves.push({
      x, y, vx: 0, vy: 0, health: WOLF.health, state: 'sleep', walkPhase: range(random, 0, 6),
      facing: 1, active: true, hurtFlash: 0, biteCooldown: 0, wander: range(random, 1, 3), homeX: x, homeY: y,
    });
  }
  return { deer, wolves };
}

function steer(unit, tx, ty, speed, dt) {
  const dx = tx - unit.x; const dy = ty - unit.y;
  const d = Math.hypot(dx, dy) || 1;
  unit.vx = (dx / d) * speed; unit.vy = (dy / d) * speed;
  unit.x += unit.vx * dt; unit.y += unit.vy * dt;
  unit.facing = unit.vx < -4 ? -1 : unit.vx > 4 ? 1 : unit.facing;
  unit.walkPhase += dt * (Math.hypot(unit.vx, unit.vy) / 22);
}

function clampToWorld(unit) {
  unit.x = Math.max(24, Math.min(WORLD.width - 24, unit.x));
  unit.y = Math.max(24, Math.min(WORLD.height - 24, unit.y));
}

/** Advance deer and wolves. Returns events: { wolfBite, deerDown, wolfDown }. */
export function updateCritters(critters, survivor, cycle, fires, dt, random) {
  const events = { wolfBite: 0, deerDown: null, wolfDown: null };
  const night = isNight(cycle);

  for (const d of critters.deer) {
    if (!d.active) continue;
    if (d.hurtFlash > 0) d.hurtFlash -= dt;
    const dist = Math.hypot(d.x - survivor.x, d.y - survivor.y);
    if (dist < 150) {
      steer(d, d.x + (d.x - survivor.x), d.y + (d.y - survivor.y), DEER.fleeSpeed, dt);
    } else {
      d.graze -= dt;
      if (d.graze <= 0) { d.graze = range(random, 2, 5); d.wanderX = d.x + range(random, -140, 140); d.wanderY = d.y + range(random, -140, 140); }
      if (d.wanderX !== undefined) steer(d, d.wanderX, d.wanderY, DEER.speed * 0.4, dt);
    }
    clampToWorld(d);
  }

  for (const w of critters.wolves) {
    if (!w.active) continue;
    if (w.hurtFlash > 0) w.hurtFlash -= dt;
    if (w.biteCooldown > 0) w.biteCooldown -= dt;
    const dist = Math.hypot(w.x - survivor.x, w.y - survivor.y);
    const nearFire = fires.some((f) => f.kind === 'campfire' && Math.hypot(f.x - w.x, f.y - w.y) < WOLF.fireFear);
    if (!night && w.health >= WOLF.health) {
      w.state = 'sleep';
      if (dist > 30) steer(w, w.homeX, w.homeY, WOLF.speed * 0.5, dt);
    } else if (nearFire && dist > 90) {
      w.state = 'prowl';
      steer(w, w.x + (w.x - survivor.x) * 0.4, w.y + (w.y - survivor.y) * 0.4, WOLF.speed * 0.6, dt);
    } else if (dist < WOLF.sight || w.health < WOLF.health) {
      w.state = 'hunt';
      steer(w, survivor.x, survivor.y, WOLF.chaseSpeed, dt);
      if (dist < 36 && w.biteCooldown <= 0) {
        w.biteCooldown = 0.9;
        events.wolfBite = WOLF.damage;
      }
    } else {
      w.state = night ? 'prowl' : 'sleep';
      w.wander -= dt;
      if (w.wander <= 0) { w.wander = range(random, 2, 4); w.wanderX = w.homeX + range(random, -180, 180); w.wanderY = w.homeY + range(random, -180, 180); }
      if (w.wanderX !== undefined) steer(w, w.wanderX, w.wanderY, WOLF.speed * 0.45, dt);
    }
    clampToWorld(w);
  }
  return events;
}

export function hitCritters(critters, survivor, damage) {
  const result = { deerDown: null, wolfDown: null, hit: false };
  const all = [...critters.deer.map((u) => ['deer', u]), ...critters.wolves.map((u) => ['wolf', u])];
  for (const [kind, unit] of all) {
    if (!unit.active) continue;
    if (Math.hypot(unit.x - survivor.x, unit.y - survivor.y) < 62) {
      unit.health -= damage; unit.hurtFlash = 0.25; result.hit = true;
      unit.x += (unit.x - survivor.x) * 0.22; unit.y += (unit.y - survivor.y) * 0.22;
      if (unit.health <= 0) {
        unit.active = false;
        if (kind === 'deer') result.deerDown = unit; else result.wolfDown = unit;
      }
    }
  }
  return result;
}
