// Emberfall Wilds — boot and the one game loop.
// The world advances in fixed 1/60 s steps. By day the survivor gathers and
// builds; by night hunger, cold and wolves press in. Survive as many days
// as you can. ?seed=N fixes the wilds; ?shot=title|gather|night|dawn stages
// a screenshot scene instead of running the loop.

import { DAY_LENGTH, DAY_START, STEP, SURVIVOR, WORLD, BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { createWorld, isNight } from './world.js';
import { createCritters, createSurvivor, hitCritters, updateCritters } from './entities.js';
import { applyGather, canAfford, cookAtFire, createInventory, eatBerry, eatCooked, eatRaw, makeStructure, payCost, survivalScore, updateNeeds, BUILD_MENU } from './survival.js';
import { ACT_ATTACK, ACT_BUILD_1, ACT_BUILD_2, ACT_BUILD_3, ACT_BUILD_4, ACT_BUILD_5, ACT_CONFIRM, ACT_COOK, ACT_EAT_BERRY, ACT_EAT_MEAT, ACT_GATHER, ACT_PAUSE, createInput, screenToWorld } from './input.js';
import { createRenderer } from './render.js';
import { drawGameOver, drawHud, drawPaused, drawTitle } from './hud.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const BUILD_ACTIONS = [ACT_BUILD_1, ACT_BUILD_2, ACT_BUILD_3, ACT_BUILD_4, ACT_BUILD_5];
const MAX_FRAME = 0.25;

export function createGame(seed) {
  const random = createRandom(seed);
  const world = createWorld(random);
  const survivor = createSurvivor(WORLD.width / 2, WORLD.height / 2);
  const critters = createCritters(random);
  const state = {
    world, survivor, critters,
    inventory: createInventory(),
    structures: [], cycle: DAY_START, day: 1, elapsed: 0,
    weather: 'clear', weatherTimer: 40, score: 0,
    toasts: [], objective: 'Survive: gather wood & stone, build a campfire before dark',
    deathCause: '', over: false, wasNight: false, growled: false,
  };

  function toast(text) {
    state.toasts.push({ text, ttl: 2.6 });
    if (state.toasts.length > 4) state.toasts.shift();
  }

  function gatherNode(node) {
    const depleted = world.harvest(node);
    const label = applyGather(state.inventory, node);
    survivor.swing = SURVIVOR.attackTime;
    if (depleted) toast(`+ ${label} — ${node.kind} gathered!`);
    return depleted;
  }

  function buildAt(kind, x, y) {
    if (!canAfford(state.inventory, kind)) { toast(`Not enough for ${kind} — gather more`); return false; }
    payCost(state.inventory, kind);
    state.structures.push(makeStructure(kind, x, y));
    state.inventory.builtTotal += 1;
    toast(`${kind === 'campfire' ? '🔥 Campfire' : kind === 'tent' ? '⛺ Tent shelter' : kind} built!`);
    return true;
  }

  function buildAtFree(kind, x, y) {
    state.structures.push(makeStructure(kind, x, y));
    return true;
  }

  function tryGather() {
    const node = world.nodeAt(survivor.x, survivor.y, SURVIVOR.reach + 26);
    if (!node) { toast('Nothing to gather here — walk to a tree, rock, bush or grass'); return; }
    survivor.gatherTarget = node;
    survivor.facing = node.x >= survivor.x ? 1 : -1;
    gatherNode(node);
  }

  function tryAttack(audio) {
    if (survivor.attackCooldown > 0) return;
    survivor.attackCooldown = SURVIVOR.attackTime;
    survivor.swing = SURVIVOR.attackTime; survivor.swingKind = 'attack';
    const hit = hitCritters(critters, survivor, SURVIVOR.attackDamage);
    if (hit.deerDown) { state.inventory.rawMeat += 2; state.inventory.kills += 1; toast('🦌 Deer down! +2 Raw meat — cook it at a campfire (C)'); }
    if (hit.wolfDown) { state.inventory.rawMeat += 1; state.inventory.kills += 1; toast('🐺 Wolf down! The wilds are quieter tonight'); }
    if (hit.hit && audio) audio.chop();
  }

  function step(dt, move, actions, audio) {
    if (state.over) return;
    state.elapsed += dt;
    const prevCycle = state.cycle;
    state.cycle = (state.cycle + dt / DAY_LENGTH) % 1;
    if (state.cycle < prevCycle) {
      state.day += 1; state.score = survivalScore({ ...state, day: state.day });
      toast(`🌅 Day ${state.day} — you survived the night!`);
      if (audio) audio.dawn();
    }
    const night = isNight(state.cycle);
    if (night && !state.wasNight) { toast('🌙 Night falls — wolves wake. Get to firelight!'); state.growled = false; }
    state.wasNight = night;

    // Weather: clear spells and rain that chills and slows gathering a touch.
    state.weatherTimer -= dt;
    if (state.weatherTimer <= 0) {
      state.weather = state.weather === 'clear' ? (random() > 0.55 ? 'rain' : 'clear') : 'clear';
      state.weatherTimer = state.weather === 'rain' ? 26 : 48;
      if (state.weather === 'rain') toast('🌧 Rain — warmth falls faster away from fire');
    }

    // Movement
    const speed = (move.sprint && survivor.hunger > 12 ? SURVIVOR.sprintSpeed : SURVIVOR.speed);
    survivor.x = Math.max(20, Math.min(WORLD.width - 20, survivor.x + move.x * speed * dt));
    survivor.y = Math.max(20, Math.min(WORLD.height - 20, survivor.y + move.y * speed * dt));
    if (move.x) survivor.facing = move.x > 0 ? 1 : -1;
    if (move.x || move.y) survivor.walkPhase += dt * 9; else survivor.walkPhase = 0;
    if (survivor.swing > 0) survivor.swing -= dt;
    if (survivor.attackCooldown > 0) survivor.attackCooldown -= dt;
    if (survivor.hurtFlash > 0) survivor.hurtFlash -= dt;
    if (survivor.gatherProgress > 0) survivor.gatherProgress = Math.max(0, survivor.gatherProgress - dt * 1.4);

    // Actions
    if (actions & ACT_GATHER) { tryGather(); if (audio) audio.pickup(); }
    if (actions & ACT_ATTACK) tryAttack(audio);
    if (actions & ACT_EAT_BERRY) { if (eatBerry(survivor, state.inventory)) { toast('🫐 Ate berries — hunger restored'); if (audio) audio.eat(); } else toast('No berries, or already full'); }
    if (actions & ACT_EAT_MEAT) {
      if (eatCooked(survivor, state.inventory)) { toast('🍖 Ate cooked meat — hearty!'); if (audio) audio.eat(); }
      else if (eatRaw(survivor, state.inventory)) { toast('🥩 Ate raw meat — better cooked at a fire (C)'); if (audio) audio.eat(); }
      else toast('No meat to eat — hunt a deer with Space');
    }
    if (actions & ACT_COOK) { if (cookAtFire(survivor, state.inventory, state.structures)) { toast('🍖 Cooked meat! Tastier and far more filling (R to eat)'); if (audio) audio.build(); } else toast('Cooking needs raw meat + standing by a campfire'); }
    BUILD_ACTIONS.forEach((flag, i) => {
      if (actions & flag) {
        const item = BUILD_MENU[i];
        const gx = survivor.x + survivor.facing * 44; const gy = survivor.y + 26;
        if (buildAt(item.kind, gx, gy) && audio) audio.build();
      }
    });

    // World + critters
    world.update(dt);
    const events = updateCritters(critters, survivor, state.cycle, state.structures, dt, random);
    if (events.wolfBite) {
      // Walls block a bite; spikes wound the biter.
      const wall = state.structures.find((s) => s.kind === 'wall' && Math.hypot(s.x - survivor.x, s.y - survivor.y) < 70);
      if (wall) { wall.hp -= events.wolfBite; toast('🧱 Your wall took the bite!'); if (wall.hp <= 0) state.structures = state.structures.filter((s) => s !== wall); }
      else {
        survivor.health -= events.wolfBite; survivor.hurtFlash = 0.3;
        toast('🐺 Wolf bite! Fight back with Space or run to firelight');
        if (audio) audio.hurt();
      }
    }
    if (night && !state.growled && critters.wolves.some((w) => w.active && Math.hypot(w.x - survivor.x, w.y - survivor.y) < 360)) {
      state.growled = true; if (audio) audio.growl();
    }
    // Spike traps wound anything standing in them.
    for (const s of state.structures) {
      if (s.kind !== 'spikes') continue;
      for (const w of critters.wolves) if (w.active && Math.hypot(w.x - s.x, w.y - s.y) < 30) { w.health -= 18 * dt; w.hurtFlash = 0.2; if (w.health <= 0) { w.active = false; state.inventory.kills += 1; toast('🐺 A wolf died on your spikes!'); } }
    }

    const needs = updateNeeds(survivor, state.cycle, state.structures, dt * (state.weather === 'rain' && !needs0(state) ? 1.25 : 1));
    void needs;
    state.score = survivalScore(state);

    // Objective guidance follows the loop: gather -> build -> night -> dawn.
    if (night) state.objective = '🔥 Night: stay near your campfire, eat, and keep wolves off with Space';
    else if (state.inventory.builtTotal === 0) state.objective = '⛏ Gather wood + stone, then press 1 to build a Campfire before dark';
    else if (state.inventory.cookedMeat === 0 && state.inventory.rawMeat > 0) state.objective = '🍖 Stand by your campfire and press C to cook that raw meat';
    else state.objective = '🌲 Explore, gather and expand your camp — a tent (2) heals you faster';

    for (const t of state.toasts) t.ttl -= dt;
    state.toasts = state.toasts.filter((t) => t.ttl > 0);

    if (survivor.health <= 0) {
      state.over = true;
      state.deathCause = survivor.hunger <= 0 ? 'Starvation took you — keep an eye on the hunger bar and eat berries often.'
        : night ? 'The night took you — firelight, walls and a full belly are armour.'
        : 'Wounds took you — rest by a tent with a full belly to heal.';
    }
  }

  function needs0(s) { return s.structures.some((st) => st.kind === 'campfire' && Math.hypot(st.x - s.survivor.x, st.y - s.survivor.y) < 130); }

  return { state, step, gatherNode, buildAt, buildAtFree, toast };
}

// ---------- boot ----------
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 20261201;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const game = createGame(seed);
const renderer = createRenderer(canvas);
const audio = createAudio();
const ctx = canvas.getContext('2d');

function readBest() { try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; } }
function saveBest(v) { try { window.localStorage.setItem(BEST_KEY, String(v)); } catch { /* private window */ } }

if (shot) {
  const screen = stageShot(shot, game);
  let painted = 0;
  function paint() {
    const cam = renderer.draw(game.state, performance.now() / 1000);
    void cam;
    // HUD is drawn in screen space after the world transform is reset.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const dpr = window.devicePixelRatio || 1;
    ctx.scale(canvas.width / 1280, canvas.height / 720);
    void dpr;
    if (screen === 'play') drawHud(ctx, game.state);
    else drawTitle(ctx, game.state, readBest());
    painted += 1;
    if (painted < 3) requestAnimationFrame(paint); else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
} else {
  const input = createInput(canvas, screenToWorld);
  let screen = 'title';
  let best = readBest();
  let accumulator = 0; let last = performance.now();
  canvas.addEventListener('pointerdown', () => { audio.unlock(); if (screen !== 'play') startRun(); });
  function startRun() {
    const fresh = createGame(Math.floor(Math.random() * 1e9));
    game.state.world = fresh.state.world; game.state.survivor = fresh.state.survivor;
    game.state.critters = fresh.state.critters; game.state.inventory = fresh.state.inventory;
    game.state.structures = []; game.state.cycle = DAY_START; game.state.day = 1;
    game.state.elapsed = 0; game.state.score = 0; game.state.toasts = []; game.state.over = false;
    screen = 'play'; status.textContent = 'Surviving. Gather, build, eat, survive the night.';
  }
  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME); last = now;
    const actions = input.takeActions();
    if ((actions & ACT_CONFIRM) && screen !== 'play') { audio.unlock(); startRun(); }
    if ((actions & ACT_PAUSE) && screen === 'play') screen = 'paused';
    else if ((actions & ACT_PAUSE) && screen === 'paused') screen = 'play';
    if (screen === 'play') {
      while (accumulator >= STEP) {
        game.step(STEP, input.moveVector(), accumulator < STEP * 2 ? actions : 0, audio);
        accumulator -= STEP;
        if (game.state.over) { screen = 'over'; if (game.state.day > best) { best = game.state.day; saveBest(best); } break; }
      }
    } else accumulator = 0;
    renderer.draw(game.state, now / 1000);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(canvas.width / 1280, canvas.height / 720);
    if (screen === 'title') drawTitle(ctx, game.state, best);
    else if (screen === 'over') { drawHud(ctx, game.state); drawGameOver(ctx, game.state, best); }
    else { drawHud(ctx, game.state); if (screen === 'paused') drawPaused(ctx); }
  }
  status.textContent = 'Emberfall Wilds. Press Enter to begin.';
  requestAnimationFrame(frame);
}
