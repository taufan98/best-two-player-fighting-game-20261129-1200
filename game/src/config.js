// Ember Clash — shared constants and fighter definitions.
// A two-player fighting game on the Cinderbridge Arena: Kira the fox-kin duelist
// against Grom the stone golem. Best of 3 rounds, 60 second timer.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const FLOOR_Y = 612; // feet rest on the bridge deck
export const STAGE_LEFT = 70;
export const STAGE_RIGHT = 1210;
export const STEP = 1 / 60;
export const ROUND_TIME = 60;
export const MAX_HP = 100;
export const MAX_METER = 100;
export const SPECIAL_COST = 50;
export const GRAVITY = 2400;
export const WALK_SPEED = 250;

// Screens the main loop moves between.
export const SCREEN_TITLE = 'title';
export const SCREEN_INTRO = 'intro';
export const SCREEN_PLAY = 'play';
export const SCREEN_ROUND_END = 'roundEnd';
export const SCREEN_MATCH_END = 'matchEnd';
export const SCREEN_PAUSED = 'paused';

// Fighter states.
export const ST_IDLE = 'idle';
export const ST_WALK = 'walk';
export const ST_JUMP = 'jump';
export const ST_CROUCH = 'crouch';
export const ST_BLOCK = 'block';
export const ST_ATTACK = 'attack';
export const ST_HIT = 'hit';
export const ST_BLOCKSTUN = 'blockstun';
export const ST_DOWN = 'down';
export const ST_KO = 'ko';
export const ST_WIN = 'win';

// Move ids.
export const MV_JAB = 'jab';
export const MV_HEAVY = 'heavy';
export const MV_SWEEP = 'sweep';
export const MV_DIVE = 'dive';
export const MV_SPECIAL = 'special';

/**
 * One move: startup / active / recovery frames, reach in px from the fighter's
 * centre, damage, hitstun / blockstun frames, knockback px/s, chip damage on block.
 */
function move(startup, active, recovery, range, damage, hitstun, blockstun, knock, chip) {
  return { startup, active, recovery, range, damage, hitstun, blockstun, knock, chip };
}

export const FIGHTERS = {
  kira: {
    id: 'kira',
    name: 'KIRA',
    title: 'the Ember Fox',
    color: '#ff7a2f',
    dark: '#b83a12',
    accent: '#ffd23f',
    skin: '#ff9e57',
    height: 150,
    width: 46,
    walkSpeed: 300,
    jumpSpeed: 900,
    hp: MAX_HP,
    // Fast hands, short reach, quick recovery. Her special is a fireball.
    moves: {
      [MV_JAB]: move(5, 4, 8, 62, 5, 12, 8, 90, 1),
      [MV_HEAVY]: move(11, 5, 16, 84, 11, 18, 12, 220, 2),
      [MV_SWEEP]: move(10, 5, 19, 96, 8, 24, 14, 160, 1),
      [MV_DIVE]: move(4, 8, 12, 70, 9, 16, 12, 200, 1),
      [MV_SPECIAL]: move(15, 3, 20, 60, 12, 18, 12, 120, 2),
    },
    special: { kind: 'fireball', speed: 620, size: 26, damage: 12, color: '#ff9e2f' },
    blurb: 'Quick paws, quicker temper. Her ember bolt crosses the bridge in a blink.',
  },
  grom: {
    id: 'grom',
    name: 'GROM',
    title: 'the Stone Golem',
    color: '#7d8aa0',
    dark: '#4a5568',
    accent: '#8ef0d2',
    skin: '#9aa7ba',
    height: 176,
    width: 64,
    walkSpeed: 240,
    jumpSpeed: 780,
    hp: 120, // the golem is a tank: 20 more health than Kira, and slower for it
    // Slow fists, long reach, heavy damage. His special is a ground shockwave.
    moves: {
      [MV_JAB]: move(8, 5, 12, 84, 6, 13, 9, 120, 1),
      [MV_HEAVY]: move(13, 6, 22, 104, 15, 22, 15, 320, 3),
      [MV_SWEEP]: move(13, 6, 24, 112, 10, 26, 15, 220, 2),
      [MV_DIVE]: move(6, 9, 16, 84, 12, 18, 13, 260, 2),
      [MV_SPECIAL]: move(19, 3, 26, 76, 14, 20, 13, 180, 2),
    },
    special: { kind: 'shockwave', speed: 430, size: 30, damage: 14, color: '#8ef0d2' },
    blurb: 'A mountain that learned to punch. His quake slam rolls along the bridge.',
  },
};

export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  jab: 'KeyF', heavy: 'KeyG', special: 'KeyH', start: 'Enter',
};
export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  jab: 'Comma', heavy: 'Period', special: 'Slash', start: 'Enter',
};
