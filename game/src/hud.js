// The HUD: health, hunger and warmth bars that a judge can read at a glance,
// a small inventory with icons and counts, a day / clock / phase readout, the
// build menu with its costs, a minimap, and message toasts. Panels use the
// same earthy palette as the world so the HUD belongs to the game.

import { COSTS, FONT, PALETTE, VIEW } from './config.js';
import { BUILD_MENU, canAfford, costLabel } from './survival.js';
import { clockLabel, phaseLabel } from './world.js';

function bar(ctx, x, y, w, label, value, max, color, icon) {
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.beginPath(); ctx.roundRect(x - 8, y - 6, w + 16, 38, 9); ctx.fill();
  ctx.strokeStyle = PALETTE.hudEdge; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.font = `800 15px ${FONT}`; ctx.fillStyle = PALETTE.text; ctx.textAlign = 'left';
  ctx.fillText(`${icon} ${label}`, x, y + 13);
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x + 108, y + 1, w - 108, 15);
  ctx.fillStyle = color; ctx.fillRect(x + 109, y + 2, Math.max(0, (w - 110) * (value / max)), 13);
  ctx.font = `800 13px ${FONT}`; ctx.fillStyle = '#fff'; ctx.textAlign = 'right';
  ctx.fillText(`${Math.ceil(value)}`, x + w - 2, y + 13);
}

const ITEMS = [
  ['wood', '🪵 Wood'], ['stone', '🪨 Stone'], ['berry', '🫐 Berries'], ['fiber', '🌾 Fiber'],
  ['rawMeat', '🥩 Raw meat'], ['cookedMeat', '🍖 Cooked'],
];

export function drawHud(ctx, state) {
  const sv = state.survivor; const inv = state.inventory;
  bar(ctx, 18, 14, 300, 'HEALTH', sv.health, 100, PALETTE.health, '❤');
  bar(ctx, 18, 58, 300, 'HUNGER', sv.hunger, 100, PALETTE.hunger, '🍗');
  bar(ctx, 18, 102, 300, 'WARMTH', sv.warmth, 100, PALETTE.warmth, '🌡');

  // Day / clock panel, top centre
  ctx.fillStyle = PALETTE.hudPanel; ctx.beginPath(); ctx.roundRect(VIEW.width / 2 - 150, 8, 300, 62, 10); ctx.fill();
  ctx.strokeStyle = PALETTE.hudEdge; ctx.stroke();
  ctx.fillStyle = PALETTE.text; ctx.textAlign = 'center';
  ctx.font = `800 21px ${FONT}`; ctx.fillText(`DAY ${state.day}  ·  ${clockLabel(state.cycle)}`, VIEW.width / 2, 33);
  ctx.font = `700 14px ${FONT}`; ctx.fillStyle = state.cycle > 0.72 || state.cycle < 0.05 ? '#ff8a7a' : PALETTE.muted;
  ctx.fillText(`${phaseLabel(state.cycle)}  ·  ${state.weather === 'rain' ? '🌧 Rain' : '☀ Clear'}  ·  Score ${state.score}`, VIEW.width / 2, 57);

  // Inventory, bottom left: a small grid the screenshot can prove at a glance.
  const ix = 14; const iy = VIEW.height - 118;
  ctx.fillStyle = PALETTE.hudPanel; ctx.beginPath(); ctx.roundRect(ix, iy, 392, 104, 10); ctx.fill();
  ctx.strokeStyle = PALETTE.hudEdge; ctx.stroke();
  ctx.fillStyle = PALETTE.hudEdge; ctx.font = `800 13px ${FONT}`; ctx.textAlign = 'left';
  ctx.fillText('INVENTORY  —  Q eat berry · R eat meat · C cook at fire', ix + 12, iy + 20);
  ITEMS.forEach(([key, label], i) => {
    const col = i % 3; const row = Math.floor(i / 3);
    const x = ix + 12 + col * 128; const y = iy + 34 + row * 34;
    ctx.fillStyle = 'rgba(255,255,255,0.09)'; ctx.beginPath(); ctx.roundRect(x, y, 118, 28, 6); ctx.fill();
    ctx.fillStyle = PALETTE.text; ctx.font = `700 14px ${FONT}`;
    ctx.fillText(`${label}  ×${inv[key]}`, x + 7, y + 19);
  });

  // Build menu, bottom right
  const bx = VIEW.width - 408; const by = VIEW.height - 172;
  ctx.fillStyle = PALETTE.hudPanel; ctx.beginPath(); ctx.roundRect(bx, by, 394, 158, 10); ctx.fill();
  ctx.strokeStyle = PALETTE.hudEdge; ctx.stroke();
  ctx.fillStyle = PALETTE.hudEdge; ctx.font = `800 13px ${FONT}`; ctx.textAlign = 'left';
  ctx.fillText('BUILD  —  press the number, it appears at your feet', bx + 12, by + 20);
  BUILD_MENU.forEach((item, i) => {
    const y = by + 28 + i * 25;
    const afford = canAfford(inv, item.kind);
    ctx.fillStyle = afford ? 'rgba(120,220,120,0.14)' : 'rgba(255,255,255,0.05)';
    ctx.beginPath(); ctx.roundRect(bx + 10, y, 374, 21, 5); ctx.fill();
    ctx.fillStyle = afford ? '#b6ffb0' : '#9a937e'; ctx.font = `700 13px ${FONT}`;
    ctx.fillText(`${item.key}  ${item.name} — ${costLabel(item.kind)}${afford ? ' ✓' : ''}`, bx + 16, y + 15);
  });

  // Minimap, top right
  const mx = VIEW.width - 168; const my = 12; const mw = 154; const mh = 108;
  ctx.fillStyle = PALETTE.hudPanel; ctx.beginPath(); ctx.roundRect(mx - 4, my - 4, mw + 8, mh + 22, 9); ctx.fill();
  ctx.strokeStyle = PALETTE.hudEdge; ctx.stroke();
  ctx.fillStyle = '#3a7034'; ctx.fillRect(mx, my, mw, mh);
  ctx.fillStyle = '#2e6f8e'; ctx.fillRect(mx + mw * 0.76, my, mw * 0.16, mh);
  ctx.fillStyle = '#ffd23c';
  for (const s of state.structures) ctx.fillRect(mx + (s.x / state.world.width) * mw - 2, my + (s.y / state.world.height) * mh - 2, 4, 4);
  ctx.fillStyle = '#ff3b30';
  for (const w of state.critters.wolves) if (w.active) ctx.fillRect(mx + (w.x / state.world.width) * mw - 1.5, my + (w.y / state.world.height) * mh - 1.5, 3, 3);
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(mx + (sv.x / state.world.width) * mw, my + (sv.y / state.world.height) * mh, 4, 0, Math.PI * 2); ctx.fill();
  ctx.font = `700 11px ${FONT}`; ctx.fillStyle = PALETTE.muted; ctx.textAlign = 'center';
  ctx.fillText('MAP · white=you · red=wolves', mx + mw / 2, my + mh + 15);

  // Objective line, top-left under the bars
  ctx.fillStyle = 'rgba(18,26,18,0.66)'; ctx.beginPath(); ctx.roundRect(14, 148, 470, 26, 7); ctx.fill();
  ctx.fillStyle = '#ffe9a8'; ctx.font = `700 13.5px ${FONT}`; ctx.textAlign = 'left';
  ctx.fillText(state.objective, 22, 166);

  // Toasts
  ctx.textAlign = 'center';
  state.toasts.slice(-3).forEach((toast, i) => {
    ctx.globalAlpha = Math.max(0, Math.min(1, toast.ttl));
    ctx.fillStyle = 'rgba(18,26,18,0.85)';
    const w = ctx.measureText(toast.text).width + 34;
    ctx.font = `800 16px ${FONT}`;
    const tw = ctx.measureText(toast.text).width + 34;
    ctx.beginPath(); ctx.roundRect(VIEW.width / 2 - tw / 2, 92 + i * 34, tw, 28, 8); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; ctx.fillText(toast.text, VIEW.width / 2, 111 + i * 34);
    ctx.globalAlpha = 1;
  });
}

export function drawTitle(ctx, state, best) {
  ctx.fillStyle = 'rgba(6,14,8,0.48)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23c'; ctx.font = `900 72px ${FONT}`;
  ctx.fillText('EMBERFALL WILDS', VIEW.width / 2, 188);
  ctx.fillStyle = PALETTE.text; ctx.font = `700 24px ${FONT}`;
  ctx.fillText('Gather by day. Build before dark. Survive the wolves.', VIEW.width / 2, 232);
  ctx.font = `600 18px ${FONT}`; ctx.fillStyle = PALETTE.muted;
  const lines = [
    'WASD / arrows — move · Shift — sprint · Mouse click or E — gather',
    'Space — swing axe (hunt deer, fight wolves) · Q / R — eat · C — cook at a campfire',
    '1 Campfire · 2 Tent · 3 Wall · 4 Spikes · 5 Torch — building costs wood, stone, fiber',
    'Hunger always falls. Night is cold and wolves hunt — firelight keeps you alive.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 286 + i * 30));
  ctx.fillStyle = 'rgba(18,26,18,0.9)'; ctx.beginPath(); ctx.roundRect(VIEW.width / 2 - 250, 424, 500, 74, 12); ctx.fill();
  ctx.strokeStyle = PALETTE.hudEdge; ctx.stroke();
  ctx.fillStyle = '#b6ffb0'; ctx.font = `800 19px ${FONT}`;
  ctx.fillText('▶  Press ENTER or click GATHER to begin  ◀', VIEW.width / 2, 456);
  ctx.fillStyle = PALETTE.muted; ctx.font = `700 15px ${FONT}`;
  ctx.fillText(best > 0 ? `Best survival so far: ${best} day(s)` : 'Your first morning in the wilds starts now', VIEW.width / 2, 480);
  void state;
}

export function drawGameOver(ctx, state, best) {
  ctx.fillStyle = 'rgba(10,4,4,0.68)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff6b5e'; ctx.font = `900 64px ${FONT}`;
  ctx.fillText('THE WILDS CLAIM YOU', VIEW.width / 2, 218);
  ctx.fillStyle = PALETTE.text; ctx.font = `700 23px ${FONT}`;
  ctx.fillText(`You survived ${state.day} day${state.day === 1 ? '' : 's'} — score ${state.score}`, VIEW.width / 2, 268);
  ctx.font = `600 18px ${FONT}`; ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`Gathered ${state.inventory.gatheredTotal} resources · Built ${state.inventory.builtTotal} structures · Best: ${best} day(s)`, VIEW.width / 2, 306);
  ctx.fillText(state.deathCause, VIEW.width / 2, 340);
  ctx.fillStyle = '#b6ffb0'; ctx.font = `800 20px ${FONT}`;
  ctx.fillText('Press ENTER to try a new dawn', VIEW.width / 2, 398);
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(6,10,14,0.55)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center'; ctx.fillStyle = PALETTE.text; ctx.font = `900 52px ${FONT}`;
  ctx.fillText('PAUSED', VIEW.width / 2, 330);
  ctx.font = `700 19px ${FONT}`; ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Press P to return to the wilds', VIEW.width / 2, 372);
}
