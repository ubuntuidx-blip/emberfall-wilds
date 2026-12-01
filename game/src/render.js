// Drawing only: terrain, river, resource nodes, buildings, creatures and the
// survivor, lit by the time of day. Night is a real darkness with a warm pool
// of light around campfires and torches, stars, and wolves' eyes in the dark.
// Everything is drawn with canvas shapes — no images, no network, all original.

import { PALETTE, VIEW, FONT } from './config.js';
import { daylightAt } from './world.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
  }
  window.addEventListener('resize', resize);
  resize();

  function cameraFor(survivor, world) {
    const w = VIEW.width; const h = VIEW.height;
    return {
      x: Math.max(0, Math.min(world.width - w, survivor.x - w / 2)),
      y: Math.max(0, Math.min(world.height - h, survivor.y - h / 2)),
    };
  }

  function drawTerrain(world, cam) {
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const tones = [PALETTE.grassLight, PALETTE.grass, PALETTE.grassDark];
    for (const p of world.patches) {
      const x = p.x - cam.x; const y = p.y - cam.y;
      if (x + p.r < 0 || y + p.r < 0 || x - p.r > VIEW.width || y - p.r > VIEW.height) continue;
      ctx.fillStyle = tones[p.tone];
      ctx.globalAlpha = 0.35;
      ctx.beginPath(); ctx.arc(x, y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // River: a smooth band following the stored centre line, sandy banks first.
    for (const pass of [[26, PALETTE.sand], [0, PALETTE.water]]) {
      ctx.strokeStyle = pass[1]; ctx.lineWidth = 118 + pass[0] * 2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      world.river.forEach((seg, i) => { const x = seg.x - cam.x; const y = seg.y - cam.y; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.20)'; ctx.lineWidth = 5;
    ctx.beginPath();
    world.river.forEach((seg, i) => { const x = seg.x - 26 - cam.x; const y = seg.y - cam.y; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
    ctx.stroke();
    // Flowers and pebbles give the ground texture at a glance.
    for (const f of world.flowers) {
      const x = f.x - cam.x; const y = f.y - cam.y;
      if (x < -6 || y < -6 || x > VIEW.width + 6 || y > VIEW.height + 6) continue;
      ctx.fillStyle = ['#ffd76e', '#ff8fa3', '#ffffff', '#c39bff'][f.hue];
      ctx.beginPath(); ctx.arc(x, y, f.s, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawNode(node, cam, time) {
    if (!node.active) return;
    const x = node.x - cam.x; const y = node.y - cam.y;
    if (x < -70 || y < -90 || x > VIEW.width + 70 || y > VIEW.height + 70) return;
    const sway = Math.sin(time * 1.4 + node.sway) * 2.4;
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath(); ctx.ellipse(x, y + 8, node.size * 0.8, node.size * 0.28, 0, 0, Math.PI * 2); ctx.fill();
    if (node.kind === 'tree') {
      ctx.fillStyle = PALETTE.woodDark; ctx.fillRect(x - 6, y - 18, 12, 28);
      ctx.fillStyle = PALETTE.wood; ctx.fillRect(x - 4, y - 18, 5, 28);
      for (const [ox, oy, r, col] of [[-16, -34, 24, PALETTE.leaf], [14, -38, 26, PALETTE.leafLight], [0, -56, 28, PALETTE.leaf], [sway, -70, 18, PALETTE.leafLight]]) {
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x + ox + sway * 0.4, y + oy, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#e5534b';
      for (const [ox, oy] of [[-18, -44], [16, -52], [2, -30]]) { ctx.beginPath(); ctx.arc(x + ox + sway * 0.4, y + oy, 3.4, 0, Math.PI * 2); ctx.fill(); }
    } else if (node.kind === 'rock') {
      ctx.fillStyle = PALETTE.stoneDark;
      ctx.beginPath(); ctx.moveTo(x - node.size, y + 8); ctx.lineTo(x - node.size * 0.5, y - node.size * 0.7); ctx.lineTo(x + node.size * 0.3, y - node.size); ctx.lineTo(x + node.size, y + 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = PALETTE.stone;
      ctx.beginPath(); ctx.moveTo(x - node.size * 0.55, y + 4); ctx.lineTo(x - node.size * 0.25, y - node.size * 0.62); ctx.lineTo(x + node.size * 0.32, y - node.size * 0.8); ctx.lineTo(x + node.size * 0.6, y + 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x - 8, y - node.size * 0.55, 14, 4);
    } else if (node.kind === 'berry') {
      ctx.fillStyle = PALETTE.leaf; ctx.beginPath(); ctx.arc(x, y - 6, node.size, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.leafLight; ctx.beginPath(); ctx.arc(x - 6, y - 12, node.size * 0.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.berry;
      for (const [ox, oy] of [[-10, -10], [8, -14], [0, -2], [12, -2], [-13, 2]]) { ctx.beginPath(); ctx.arc(x + ox, y + oy, 4.4, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      for (const [ox, oy] of [[-11, -11], [7, -15]]) { ctx.beginPath(); ctx.arc(x + ox, y + oy, 1.5, 0, Math.PI * 2); ctx.fill(); }
    } else if (node.kind === 'grass') {
      ctx.strokeStyle = PALETTE.leafLight; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath(); ctx.moveTo(x + i * 6, y + 6);
        ctx.quadraticCurveTo(x + i * 6 + sway, y - 8, x + i * 7 + sway * 1.6, y - node.size - Math.abs(i) * -2);
        ctx.stroke();
      }
      ctx.fillStyle = '#e8d28a'; ctx.beginPath(); ctx.arc(x + sway, y - node.size - 4, 3.6, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = PALETTE.wood; ctx.save(); ctx.translate(x, y); ctx.rotate(0.5); ctx.fillRect(-node.size, -4, node.size * 2, 8); ctx.restore();
      ctx.fillStyle = PALETTE.woodDark; ctx.save(); ctx.translate(x, y + 7); ctx.rotate(-0.35); ctx.fillRect(-node.size * 0.8, -3, node.size * 1.6, 6); ctx.restore();
    }
    if (node.hp < node.maxHp) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(x - 20, y - node.size - 42, 40, 6);
      ctx.fillStyle = '#ffd23c'; ctx.fillRect(x - 19, y - node.size - 41, 38 * (node.hp / node.maxHp), 4);
    }
  }

  function drawStructure(s, cam, time) {
    const x = s.x - cam.x; const y = s.y - cam.y;
    if (x < -90 || y < -90 || x > VIEW.width + 90 || y > VIEW.height + 90) return;
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(x, y + 12, 34, 11, 0, 0, Math.PI * 2); ctx.fill();
    if (s.kind === 'campfire') {
      ctx.fillStyle = PALETTE.stoneDark;
      for (let i = 0; i < 7; i += 1) { const a = (i / 7) * Math.PI * 2; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 24, y + Math.sin(a) * 10 + 4, 6, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = PALETTE.woodDark; ctx.save(); ctx.translate(x, y + 2); ctx.rotate(0.6); ctx.fillRect(-18, -4, 36, 8); ctx.rotate(-1.1); ctx.fillRect(-18, -4, 36, 8); ctx.restore();
      const fl = 1 + Math.sin(time * 11 + s.flicker) * 0.18 + Math.sin(time * 23 + s.flicker) * 0.08;
      const grad = ctx.createRadialGradient(x, y - 8, 2, x, y - 8, 30 * fl);
      grad.addColorStop(0, '#fff3b0'); grad.addColorStop(0.35, PALETTE.fireCore); grad.addColorStop(0.7, PALETTE.fire); grad.addColorStop(1, 'rgba(255,90,30,0)');
      ctx.fillStyle = grad; ctx.beginPath(); ctx.moveTo(x - 15 * fl, y + 4); ctx.quadraticCurveTo(x - 12, y - 22 * fl, x, y - 34 * fl); ctx.quadraticCurveTo(x + 12, y - 20 * fl, x + 15 * fl, y + 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,210,120,0.9)'; ctx.font = `700 11px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('CAMPFIRE', x, y + 34);
    } else if (s.kind === 'tent') {
      ctx.fillStyle = '#b85c38'; ctx.beginPath(); ctx.moveTo(x - 38, y + 14); ctx.lineTo(x, y - 36); ctx.lineTo(x + 38, y + 14); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#d97a4a'; ctx.beginPath(); ctx.moveTo(x, y - 36); ctx.lineTo(x + 38, y + 14); ctx.lineTo(x + 8, y + 14); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#4a2c1c'; ctx.beginPath(); ctx.moveTo(x - 9, y + 14); ctx.lineTo(x, y - 14); ctx.lineTo(x + 9, y + 14); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = PALETTE.woodDark; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y - 40); ctx.lineTo(x, y - 28); ctx.stroke();
      ctx.fillStyle = '#ffd23c'; ctx.beginPath(); ctx.moveTo(x, y - 40); ctx.lineTo(x + 16, y - 34); ctx.lineTo(x, y - 28); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.font = `700 11px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('TENT SHELTER', x, y + 32);
    } else if (s.kind === 'wall') {
      ctx.fillStyle = PALETTE.woodDark; ctx.fillRect(x - 36, y - 20, 72, 38);
      ctx.fillStyle = PALETTE.wood;
      for (let i = 0; i < 4; i += 1) ctx.fillRect(x - 34 + i * 18, y - 18, 14, 34);
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x - 36, y + 2, 72, 5);
      if (s.hp < 60) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = `700 10px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(`WALL ${Math.ceil(s.hp)}`, x, y + 34); }
    } else if (s.kind === 'spikes') {
      ctx.fillStyle = PALETTE.woodDark; ctx.fillRect(x - 26, y - 8, 52, 18);
      ctx.fillStyle = PALETTE.stone;
      for (let i = -2; i <= 2; i += 1) { ctx.beginPath(); ctx.moveTo(x + i * 11 - 5, y - 6); ctx.lineTo(x + i * 11, y - 24); ctx.lineTo(x + i * 11 + 5, y - 6); ctx.closePath(); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = `700 10px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('SPIKES', x, y + 28);
    } else if (s.kind === 'torch') {
      ctx.fillStyle = PALETTE.woodDark; ctx.fillRect(x - 3, y - 6, 6, 22);
      const fl = 1 + Math.sin(time * 13 + s.flicker) * 0.2;
      ctx.fillStyle = PALETTE.fireCore; ctx.beginPath(); ctx.arc(x, y - 13 * fl, 7 * fl, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.fire; ctx.beginPath(); ctx.arc(x, y - 10, 4.5, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawSurvivor(sv, cam, time) {
    const x = sv.x - cam.x; const y = sv.y - cam.y;
    const bob = Math.sin(sv.walkPhase * 2) * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(x, y + 16, 17, 6, 0, 0, Math.PI * 2); ctx.fill();
    // Legs
    ctx.fillStyle = '#3d4a63'; ctx.fillRect(x - 10, y + 6 + bob * 0.4, 8, 12); ctx.fillRect(x + 3, y + 6 - bob * 0.4, 8, 12);
    // Coat — a rust-red jacket so the survivor reads instantly on green.
    ctx.fillStyle = sv.hurtFlash > 0 ? '#ffffff' : '#c1442e';
    ctx.beginPath(); ctx.roundRect(x - 13, y - 12 + bob * 0.3, 26, 22, 7); ctx.fill();
    ctx.fillStyle = '#8f2f20'; ctx.fillRect(x - 13, y + 2 + bob * 0.3, 26, 4);
    // Head, cap and backpack
    ctx.fillStyle = '#e8b98a'; ctx.beginPath(); ctx.arc(x, y - 20 + bob * 0.3, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2f6b2f'; ctx.beginPath(); ctx.arc(x, y - 23 + bob * 0.3, 10, Math.PI, Math.PI * 2); ctx.fill(); ctx.fillRect(x - 12, y - 24 + bob * 0.3, 24, 4);
    ctx.fillStyle = '#6b4a2a'; ctx.fillRect(x - 20, y - 10, 8, 16);
    // Arm + axe swing when gathering or attacking
    const swing = sv.swing > 0 ? Math.sin((0.35 - sv.swing) / 0.35 * Math.PI) : 0;
    ctx.save(); ctx.translate(x + 12 * sv.facing, y - 6); ctx.rotate(sv.facing * (-0.5 + swing * 1.5));
    ctx.fillStyle = '#e8b98a'; ctx.fillRect(0, -3, 13 * sv.facing, 6);
    ctx.fillStyle = PALETTE.woodDark; ctx.fillRect(11 * sv.facing, -3, 16 * sv.facing, 4);
    ctx.fillStyle = PALETTE.stone; ctx.beginPath(); ctx.moveTo(24 * sv.facing, -8); ctx.lineTo(30 * sv.facing, 0); ctx.lineTo(24 * sv.facing, 5); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.font = `700 11px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText('YOU', x, y - 40);
  }

  function drawDeer(d, cam) {
    if (!d.active) return;
    const x = d.x - cam.x; const y = d.y - cam.y;
    if (x < -60 || y < -60 || x > VIEW.width + 60 || y > VIEW.height + 60) return;
    const bob = Math.sin(d.walkPhase * 2) * 1.6;
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(x, y + 13, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = d.hurtFlash > 0 ? '#fff' : '#a97a4f';
    ctx.beginPath(); ctx.ellipse(x, y + bob * 0.3, 22, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(x - 14, y + 6, 5, 12); ctx.fillRect(x + 10, y + 6, 5, 12);
    ctx.beginPath(); ctx.arc(x + 22 * d.facing, y - 8 + bob * 0.3, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7a5636';
    ctx.beginPath(); ctx.moveTo(x + 20 * d.facing, y - 15); ctx.lineTo(x + 16 * d.facing, y - 24); ctx.lineTo(x + 23 * d.facing, y - 18); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 25 * d.facing, y - 15); ctx.lineTo(x + 27 * d.facing, y - 25); ctx.lineTo(x + 29 * d.facing, y - 17); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - 6, y - 2, 3, 0, Math.PI * 2); ctx.arc(x + 4, y + 3, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = `700 10px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('DEER', x, y - 30);
  }

  function drawWolf(w, cam, night) {
    if (!w.active) return;
    const x = w.x - cam.x; const y = w.y - cam.y;
    if (x < -70 || y < -70 || x > VIEW.width + 70 || y > VIEW.height + 70) return;
    const bob = Math.sin(w.walkPhase * 2.4) * 1.8;
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(x, y + 14, 24, 7, 0, 0, Math.PI * 2); ctx.fill();
    if (w.state === 'sleep') {
      ctx.fillStyle = '#454b57'; ctx.beginPath(); ctx.ellipse(x, y + 6, 24, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#cfd6df'; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('z z', x + 16, y - 10);
      ctx.fillStyle = 'rgba(255,120,120,0.95)'; ctx.font = `700 10px ${FONT}`; ctx.fillText('WOLF — ASLEEP', x, y + 30);
      return;
    }
    ctx.fillStyle = w.hurtFlash > 0 ? '#fff' : '#4a505c';
    ctx.beginPath(); ctx.ellipse(x, y + bob * 0.3, 26, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(x - 16, y + 7, 6, 12); ctx.fillRect(x + 12, y + 7, 6, 12);
    ctx.save(); ctx.translate(x + 24 * w.facing, y - 6 + bob * 0.3); ctx.scale(w.facing, 1);
    ctx.beginPath(); ctx.moveTo(-6, -6); ctx.lineTo(14, -3); ctx.lineTo(16, 4); ctx.lineTo(2, 8); ctx.lineTo(-8, 3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4a505c';
    ctx.beginPath(); ctx.moveTo(-2, -8); ctx.lineTo(1, -17); ctx.lineTo(6, -8); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(7, -8); ctx.lineTo(11, -16); ctx.lineTo(14, -7); ctx.closePath(); ctx.fill();
    // Teeth
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(10, 4); ctx.lineTo(12, 8); ctx.lineTo(14, 4); ctx.closePath(); ctx.fill();
    // Glowing eyes — the threat reads even in full dark.
    ctx.fillStyle = '#ff3b30'; ctx.beginPath(); ctx.arc(5, -2, 2.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd23c'; ctx.beginPath(); ctx.arc(5, -2, 1.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#333842'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x - 24 * w.facing, y - 2); ctx.quadraticCurveTo(x - 36 * w.facing, y - 12, x - 32 * w.facing, y + 4); ctx.stroke();
    ctx.fillStyle = '#ff5a4e'; ctx.font = `800 11px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText(w.state === 'hunt' ? '⚠ WOLF — HUNTING YOU' : 'WOLF', x, y - 32);
    if (w.health < 70) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(x - 22, y - 26, 44, 5); ctx.fillStyle = '#e5534b'; ctx.fillRect(x - 21, y - 25, 42 * (w.health / 70), 3); }
  }

  function drawLighting(state, cam, time) {
    const dl = daylightAt(state.cycle);
    const dark = 1 - dl;
    if (dark <= 0.03) return;
    // Night overlay with true holes around fires, torches and the survivor:
    // one even-odd path fills the view minus the light circles, so the lit
    // scene itself shows through — warm and readable — inside each pool.
    const lights = [];
    lights.push({ x: state.survivor.x - cam.x, y: state.survivor.y - cam.y, r: 118 });
    for (const s of state.structures) {
      if (s.kind === 'campfire') lights.push({ x: s.x - cam.x, y: s.y - cam.y, r: 225 + Math.sin(time * 9 + s.flicker) * 14 });
      if (s.kind === 'torch') lights.push({ x: s.x - cam.x, y: s.y - cam.y, r: 108 });
      if (s.kind === 'tent') lights.push({ x: s.x - cam.x, y: s.y - cam.y, r: 84 });
    }
    // Paint the darkness on its own layer, punch soft holes in it there, then
    // lay it over the scene: overlaps merge instead of cancelling, and each
    // pool fades at its edge like real firelight.
    if (!drawLighting.layer) {
      drawLighting.layer = document.createElement('canvas');
      drawLighting.layer.width = VIEW.width; drawLighting.layer.height = VIEW.height;
    }
    const lctx = drawLighting.layer.getContext('2d');
    lctx.setTransform(1, 0, 0, 1, 0, 0);
    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, VIEW.width, VIEW.height);
    lctx.fillStyle = `rgba(7,14,34,${0.20 + dark * 0.62})`;
    lctx.fillRect(0, 0, VIEW.width, VIEW.height);
    lctx.globalCompositeOperation = 'destination-out';
    for (const L of lights) {
      const g = lctx.createRadialGradient(L.x, L.y, L.r * 0.18, L.x, L.y, L.r);
      g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.72, 'rgba(0,0,0,0.94)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g; lctx.beginPath(); lctx.arc(L.x, L.y, L.r, 0, Math.PI * 2); lctx.fill();
    }
    ctx.drawImage(drawLighting.layer, 0, 0);
    // A warm tint inside each pool sells the firelight.
    for (const L of lights) {
      const warm = ctx.createRadialGradient(L.x, L.y, 4, L.x, L.y, L.r * 0.85);
      warm.addColorStop(0, `rgba(255,166,66,${0.15 * dark})`); warm.addColorStop(1, 'rgba(255,166,66,0)');
      ctx.fillStyle = warm; ctx.beginPath(); ctx.arc(L.x, L.y, L.r * 0.85, 0, Math.PI * 2); ctx.fill();
    }
    // Stars
    if (dark > 0.35) {
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      for (let i = 0; i < 46; i += 1) {
        const sx = ((i * 173) % VIEW.width); const sy = ((i * 97) % 300);
        ctx.globalAlpha = 0.25 + ((i * 37) % 60) / 100;
        ctx.fillRect(sx, sy, 2, 2);
      }
      ctx.globalAlpha = 1;
      // Moon
      ctx.fillStyle = '#eef2ff'; ctx.beginPath(); ctx.arc(VIEW.width - 92, 62, 24, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(7,14,34,0.18)'; ctx.beginPath(); ctx.arc(VIEW.width - 100, 56, 20, 0, Math.PI * 2); ctx.fill();
    }
  }

  function draw(state, time) {
    const ratio = window.devicePixelRatio || 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0d1a12'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    const offsetX = (canvas.width - VIEW.width * scale) / 2;
    const offsetY = (canvas.height - VIEW.height * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    const cam = cameraFor(state.survivor, state.world);
    drawTerrain(state.world, cam);
    // Sort ground things by y so nearer things overlap farther ones.
    const drawables = [];
    for (const n of state.world.nodes) drawables.push({ y: n.y, fn: () => drawNode(n, cam, time) });
    for (const s of state.structures) drawables.push({ y: s.y, fn: () => drawStructure(s, cam, time) });
    for (const d of state.critters.deer) drawables.push({ y: d.y, fn: () => drawDeer(d, cam) });
    for (const w of state.critters.wolves) drawables.push({ y: w.y, fn: () => drawWolf(w, cam, daylightAt(state.cycle) < 0.22) });
    drawables.push({ y: state.survivor.y, fn: () => drawSurvivor(state.survivor, cam, time) });
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.fn();
    // Gather progress ring
    if (state.survivor.gatherProgress > 0 && state.survivor.gatherTarget) {
      const x = state.survivor.x - cam.x; const y = state.survivor.y - cam.y - 52;
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, y, 13, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#ffd23c'; ctx.beginPath(); ctx.arc(x, y, 13, -Math.PI / 2, -Math.PI / 2 + state.survivor.gatherProgress * Math.PI * 2); ctx.stroke();
    }
    drawLighting(state, cam, time);
    // Rain streaks when the weather turns
    if (state.weather === 'rain') {
      ctx.strokeStyle = 'rgba(190,220,255,0.45)'; ctx.lineWidth = 2;
      for (let i = 0; i < 60; i += 1) {
        const rx = ((i * 211 + time * 620) % (VIEW.width + 80)) - 40;
        const ry = ((i * 149 + time * 900) % (VIEW.height + 40)) - 20;
        ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 7, ry + 18); ctx.stroke();
      }
    }
    return cam;
  }

  return { draw, cameraFor, getScale: () => scale / (window.devicePixelRatio || 1) };
}
