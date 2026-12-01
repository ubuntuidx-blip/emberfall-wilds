// Keyboard and mouse input. Held keys move; one-shot keys (gather, eat, build,
// attack, pause) are queued as flags so a press between frames is never lost.
// The mouse aims gathering and attacks, and its world position places buildings.

export const ACT_GATHER = 1;
export const ACT_ATTACK = 2;
export const ACT_EAT_BERRY = 4;
export const ACT_EAT_MEAT = 8;
export const ACT_COOK = 16;
export const ACT_PAUSE = 32;
export const ACT_CONFIRM = 64;
export const ACT_BUILD_1 = 128;
export const ACT_BUILD_2 = 256;
export const ACT_BUILD_3 = 512;
export const ACT_BUILD_4 = 1024;
export const ACT_BUILD_5 = 2048;

const KEY_ACTIONS = {
  KeyE: ACT_GATHER, Space: ACT_ATTACK, KeyQ: ACT_EAT_BERRY, KeyR: ACT_EAT_MEAT,
  KeyC: ACT_COOK, KeyP: ACT_PAUSE, Escape: ACT_PAUSE, Enter: ACT_CONFIRM,
  Digit1: ACT_BUILD_1, Digit2: ACT_BUILD_2, Digit3: ACT_BUILD_3, Digit4: ACT_BUILD_4, Digit5: ACT_BUILD_5,
};

export function createInput(canvas, toWorld) {
  const held = new Set();
  let actions = 0;
  let mouseScreen = { x: 0, y: 0 };
  let mouseDown = false;

  window.addEventListener('keydown', (event) => {
    held.add(event.code);
    const act = KEY_ACTIONS[event.code];
    if (act !== undefined) {
      if (!event.repeat) actions |= act;
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => { held.clear(); mouseDown = false; });

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouseScreen = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  });
  canvas.addEventListener('pointerdown', (event) => {
    mouseDown = true;
    if (event.button === 0) actions |= ACT_GATHER;
    if (event.button === 2) actions |= ACT_ATTACK;
  });
  window.addEventListener('pointerup', () => { mouseDown = false; });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    moveVector() {
      const x = (held.has('KeyD') || held.has('ArrowRight') ? 1 : 0) - (held.has('KeyA') || held.has('ArrowLeft') ? 1 : 0);
      const y = (held.has('KeyS') || held.has('ArrowDown') ? 1 : 0) - (held.has('KeyW') || held.has('ArrowUp') ? 1 : 0);
      const len = Math.hypot(x, y) || 1;
      return { x: x / len * (x || y ? 1 : 0), y: y / len * (x || y ? 1 : 0), sprint: held.has('ShiftLeft') || held.has('ShiftRight') };
    },
    takeActions() { const taken = actions; actions = 0; return taken; },
    mouseWorld(camera, scale) { return toWorld(mouseScreen, camera, scale); },
    mouseScreen() { return mouseScreen; },
    isMouseDown() { return mouseDown; },
  };
}

/** Convert a screen point to world coordinates under the camera transform. */
export function screenToWorld(point, camera, scale) {
  return { x: camera.x + point.x / scale, y: camera.y + point.y / scale };
}
