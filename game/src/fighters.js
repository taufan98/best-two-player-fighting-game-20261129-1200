// Ember Clash — fighter state: creation, facing, and per-frame intent helpers.
import {
  FIGHTERS, FLOOR_Y, STAGE_LEFT, STAGE_RIGHT, ST_BLOCK, ST_CROUCH, ST_IDLE,
  ST_JUMP, ST_WALK,
} from './config.js';

/** Create a fighter on `side` (-1: left, faces right; 1: right, faces left). */
export function createFighter(defId, side) {
  const def = FIGHTERS[defId];
  return {
    defId,
    def,
    name: def.name,
    title: def.title,
    x: side < 0 ? 380 : 900,
    y: FLOOR_Y,
    vx: 0,
    vy: 0,
    facing: side < 0 ? 1 : -1,
    state: ST_IDLE,
    stateT: 0, // seconds in the current state
    attackId: null,
    attackT: 0, // frames elapsed inside the current attack
    attackHit: false, // this swing already connected
    hp: def.hp,
    meter: 0,
    roundsWon: 0,
    blocking: false,
    crouching: false,
    airborne: false,
    ko: false,
    wins: 0,
    // Cosmetic timers, driven by combat events.
    flashT: 0,
    shakeT: 0,
  };
}

/** Place both fighters at their round-start marks, facing each other. */
export function resetFighters(a, b) {
  for (const [f, x, facing] of [[a, 380, 1], [b, 900, -1]]) {
    f.x = x;
    f.y = FLOOR_Y;
    f.vx = 0;
    f.vy = 0;
    f.facing = facing;
    f.state = ST_IDLE;
    f.stateT = 0;
    f.attackId = null;
    f.attackT = 0;
    f.attackHit = false;
    f.hp = f.def.hp;
    f.blocking = false;
    f.crouching = false;
    f.airborne = false;
    f.ko = false;
    f.flashT = 0;
  }
}

/** Clamp a fighter inside the bridge and keep the pair from overlapping. */
export function separateFighters(a, b) {
  const half = (a.def.width + b.def.width) / 2 - 6;
  a.x = Math.max(STAGE_LEFT + a.def.width / 2, Math.min(STAGE_RIGHT - a.def.width / 2, a.x));
  b.x = Math.max(STAGE_LEFT + b.def.width / 2, Math.min(STAGE_RIGHT - b.def.width / 2, b.x));
  const gap = b.x - a.x;
  if (Math.abs(gap) < half) {
    const push = (half - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    a.x -= dir * push;
    b.x += dir * push;
    a.x = Math.max(STAGE_LEFT + a.def.width / 2, Math.min(STAGE_RIGHT - a.def.width / 2, a.x));
    b.x = Math.max(STAGE_LEFT + b.def.width / 2, Math.min(STAGE_RIGHT - b.def.width / 2, b.x));
  }
}

/** The fighter standing opposite `f`. */
export function opponent(f, a, b) {
  return f === a ? b : a;
}

/** Distance between the fighters' centres, in px. */
export function gapBetween(a, b) {
  return Math.abs(a.x - b.x);
}

/** True while the fighter can take a new command (not stunned, not attacking). */
export function canAct(f) {
  return f.state === ST_IDLE || f.state === ST_WALK || f.state === ST_CROUCH
    || f.state === ST_BLOCK || f.state === ST_JUMP;
}

/** True while the fighter is busy and cannot be steered. */
export function isBusy(f) {
  return !canAct(f);
}
