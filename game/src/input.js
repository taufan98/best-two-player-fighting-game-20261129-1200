// Ember Clash — input: keyboard state with edge detection, plus clickable
// on-screen buttons for the title and match-end screens (mouse play).
import { P1_KEYS, P2_KEYS } from './config.js';

function emptyInput() {
  return {
    left: false, right: false, jump: false, block: false, down: false,
    jab: false, heavy: false, special: false,
  };
}

export function createInput() {
  return {
    keys: new Set(),
    pressed: new Set(), // codes pressed since the last frame was consumed
    p1: emptyInput(),
    p2: emptyInput(),
    // Buttons the renderer draws; main.js fills these each frame with hit boxes.
    buttons: [],
    clickedButton: null,
    onKeyDown: null,
    onKeyUp: null,
  };
}

export function attachInput(input, target) {
  input.onKeyDown = (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.add(event.code);
    input.keys.add(event.code);
  };
  input.onKeyUp = (event) => {
    input.keys.delete(event.code);
  };
  // Keys are read from the window (the canvas never has focus); clicks from the
  // canvas itself, so button hit-boxes map against the canvas rectangle.
  window.addEventListener('keydown', input.onKeyDown);
  window.addEventListener('keyup', input.onKeyUp);
  target.addEventListener('mousedown', (event) => {
    const rect = target.getBoundingClientRect?.() ?? { left: 0, top: 0, width: 1280, height: 720 };
    const x = ((event.clientX - rect.left) / rect.width) * 1280;
    const y = ((event.clientY - rect.top) / rect.height) * 720;
    for (const b of input.buttons) {
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        input.clickedButton = b.id;
        break;
      }
    }
  });
}

function readSide(input, map) {
  const k = input.keys;
  const p = input.pressed;
  const out = emptyInput();
  out.left = k.has(map.left);
  out.right = k.has(map.right);
  out.down = k.has(map.block);
  out.block = k.has(map.block);
  out.jump = p.has(map.jump);
  out.jab = p.has(map.jab);
  out.heavy = p.has(map.heavy);
  out.special = p.has(map.special);
  return out;
}

/** Read both players' inputs for this frame and clear the edge set. */
export function pollInput(input) {
  input.p1 = readSide(input, P1_KEYS);
  input.p2 = readSide(input, P2_KEYS);
  input.pressed.clear();
  const clicked = input.clickedButton;
  input.clickedButton = null;
  return clicked;
}

/** True when either player pressed their start key this frame. */
export function startPressed(input) {
  return input.pressed.has('Enter') || input.pressed.has('Space');
}
