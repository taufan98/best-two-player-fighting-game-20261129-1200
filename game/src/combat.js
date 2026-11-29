// Ember Clash — combat: the fixed-step fight. Movement, jumps, blocks, attacks with
// startup / active / recovery, projectiles, hitstop, rounds and the match flow.
import {
  FLOOR_Y, GRAVITY, MAX_HP, MAX_METER, MV_DIVE, MV_HEAVY, MV_JAB, MV_SPECIAL,
  MV_SWEEP, ROUND_TIME, SPECIAL_COST, STEP, ST_ATTACK, ST_BLOCK, ST_BLOCKSTUN,
  ST_CROUCH, ST_DOWN, ST_HIT, ST_IDLE, ST_JUMP, ST_KO, ST_WALK, ST_WIN,
} from './config.js';
import {
  canAct, createFighter, gapBetween, opponent, resetFighters, separateFighters,
} from './fighters.js';

export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_MATCH_END = 'matchEnd';

export function createWorld() {
  const a = createFighter('kira', -1);
  const b = createFighter('grom', 1);
  return {
    a, b,
    projectiles: [],
    particles: [],
    floats: [],
    round: 1,
    phase: PHASE_INTRO,
    phaseT: 0,
    timer: ROUND_TIME,
    hitstop: 0,
    shake: 0,
    roundWinner: null,
    matchWinner: null,
    drawRound: false,
    time: 0,
    events: [],
  };
}

function emit(world, type, data = {}) {
  world.events.push({ type, ...data });
}

function addFloat(world, x, y, text, color, size = 26) {
  world.floats.push({ x, y, text, color, size, life: 0.9, maxLife: 0.9 });
}

function burst(world, x, y, color, count, speed, size = 5) {
  for (let i = 0; i < count; i += 1) {
    const ang = (i / count) * Math.PI * 2 + Math.random() * 0.6;
    const v = speed * (0.4 + Math.random() * 0.8);
    world.particles.push({
      x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v - 60,
      life: 0.35 + Math.random() * 0.25, maxLife: 0.6, size: size * (0.6 + Math.random() * 0.8),
      color, gravity: 500,
    });
  }
}

function dust(world, x, y, count = 6) {
  for (let i = 0; i < count; i += 1) {
    world.particles.push({
      x: x + (Math.random() - 0.5) * 40, y: y - Math.random() * 6,
      vx: (Math.random() - 0.5) * 120, vy: -20 - Math.random() * 60,
      life: 0.4 + Math.random() * 0.3, maxLife: 0.7, size: 4 + Math.random() * 5,
      color: '#c9b18a', gravity: 120,
    });
  }
}

function gainMeter(f, amount) {
  f.meter = Math.max(0, Math.min(MAX_METER, f.meter + amount));
}

function startAttack(f, id) {
  f.state = ST_ATTACK;
  f.stateT = 0;
  f.attackId = id;
  f.attackT = 0;
  f.attackHit = false;
  f.vx = 0;
}

function endAttack(f) {
  f.state = ST_IDLE;
  f.stateT = 0;
  f.attackId = null;
  f.attackT = 0;
}

/** Apply a hit to `def`: damage, stun, knockback, meter, sparks, floats, KO. */
function applyHit(world, att, def, mv, blocked, isLow) {
  const dir = att.x <= def.x ? 1 : -1;
  if (blocked) {
    def.hp = Math.max(1, def.hp - mv.chip);
    def.state = ST_BLOCKSTUN;
    def.stateT = 0;
    def.vx = dir * mv.knock * 0.35;
    gainMeter(def, 4);
    gainMeter(att, 2);
    burst(world, def.x - dir * (def.def.width / 2), def.y - def.def.height * 0.55, '#9fd8ff', 6, 180, 4);
    addFloat(world, def.x, def.y - def.def.height - 18, 'BLOCK', '#9fd8ff', 20);
    emit(world, 'block', { x: def.x, y: def.y });
    return;
  }
  def.hp = Math.max(0, def.hp - mv.damage);
  def.state = ST_HIT;
  def.stateT = 0;
  def.vx = dir * mv.knock;
  def.flashT = 0.18;
  gainMeter(def, mv.damage * 0.8);
  gainMeter(att, mv.damage * 1.2);
  const hy = def.y - def.def.height * 0.6;
  burst(world, def.x - dir * (def.def.width / 2), hy, '#ffd23f', 12, 320, 6);
  burst(world, def.x - dir * (def.def.width / 2), hy, att.def.accent, 6, 220, 4);
  addFloat(world, def.x, def.y - def.def.height - 18, `-${mv.damage}`, '#ffffff', 28);
  if (isLow) addFloat(world, def.x, def.y - def.def.height - 48, 'LOW BLOW!', '#ff5d5d', 20);
  world.hitstop = mv.damage >= 11 ? 6 : 4;
  world.shake = Math.max(world.shake, mv.damage >= 11 ? 9 : 5);
  emit(world, 'hit', { x: def.x, y: def.y, heavy: mv.damage >= 11 });
  if (def.hp <= 0) {
    def.hp = 0;
    def.ko = true;
    def.state = ST_KO;
    def.stateT = 0;
    def.vy = -520;
    def.vx = dir * 260;
    def.airborne = true;
    world.hitstop = 14;
    world.shake = 14;
    burst(world, def.x, def.y - def.def.height / 2, '#ffffff', 22, 420, 7);
    emit(world, 'ko', { x: def.x, y: def.y });
  }
}

/** One attack's active frames try to connect with the opponent. */
function tryHit(world, att, def) {
  const mv = att.def.moves[att.attackId];
  const dist = Math.abs(att.x - def.x);
  const vertical = Math.abs(att.y - def.y);
  const inRange = dist <= mv.range + def.def.width / 2;
  const inHeight = att.attackId === MV_DIVE ? vertical < 170 : vertical < 110;
  if (!inRange || !inHeight || def.ko) return;
  att.attackHit = true;
  const facingDef = (def.x - att.x) * att.facing > 0;
  const isLow = att.attackId === MV_SWEEP;
  // A standing block is beaten low: only a crouch-block stops a sweep.
  const blocking = def.state === ST_BLOCK && facingDef
    && (!isLow || def.crouching);
  applyHit(world, att, def, mv, blocking, isLow && !blocking && def.state === ST_BLOCK);
}

function spawnSpecial(world, f) {
  const spec = f.def.special;
  const y = spec.kind === 'fireball' ? f.y - f.def.height * 0.62 : FLOOR_Y - 26;
  world.projectiles.push({
    x: f.x + f.facing * (f.def.width / 2 + 14),
    y,
    vx: f.facing * spec.speed,
    owner: f,
    damage: spec.damage,
    radius: spec.size,
    kind: spec.kind,
    color: spec.color,
    life: 2.6,
  });
  emit(world, 'special', { x: f.x, y });
}

/** Steer one fighter for one step from its input edges and levels. */
function stepFighter(world, f, input) {
  const foe = opponent(f, world.a, world.b);
  f.stateT += STEP;
  if (f.flashT > 0) f.flashT -= STEP;

  // Stun states count down, then recover.
  if (f.state === ST_HIT || f.state === ST_BLOCKSTUN) {
    const mv = foe.attackId ? foe.def.moves[foe.attackId] : null;
    const stunFrames = f.state === ST_HIT
      ? (mv ? mv.hitstun : 12) : (mv ? mv.blockstun : 8);
    if (f.stateT >= stunFrames / 60) {
      f.state = ST_IDLE;
      f.stateT = 0;
      f.vx = 0;
    }
    f.x += f.vx * STEP;
    f.vx *= 0.86;
    return;
  }
  if (f.state === ST_KO || f.state === ST_DOWN || f.state === ST_WIN) {
    if (f.airborne) {
      f.vy += GRAVITY * STEP;
      f.y += f.vy * STEP;
      f.x += f.vx * STEP;
      if (f.y >= FLOOR_Y) {
        f.y = FLOOR_Y;
        f.vy = 0;
        f.airborne = false;
        if (f.state === ST_KO) { f.state = ST_DOWN; f.stateT = 0; dust(world, f.x, FLOOR_Y, 10); }
      }
    }
    return;
  }

  // Face the opponent while grounded and free.
  if (!f.airborne && canAct(f)) f.facing = foe.x > f.x ? 1 : -1;

  // Attacks run their timeline; the active frames try to connect.
  if (f.state === ST_ATTACK) {
    f.attackT += 1;
    const mv = f.def.moves[f.attackId];
    const total = mv.startup + mv.active + mv.recovery;
    if (f.attackT === mv.startup + 1 && f.attackId === MV_SPECIAL) spawnSpecial(world, f);
    if (!f.attackHit && f.attackId !== MV_SPECIAL && f.attackT > mv.startup && f.attackT <= mv.startup + mv.active) {
      tryHit(world, f, foe);
    }
    // A dive kick falls fast and ends on landing.
    if (f.attackId === MV_DIVE) {
      f.vy = Math.min(f.vy + GRAVITY * STEP * 0.5, 620);
      f.y += f.vy * STEP;
      f.x += f.vx * STEP;
      if (f.y >= FLOOR_Y) {
        f.y = FLOOR_Y; f.vy = 0; f.airborne = false;
        dust(world, f.x, FLOOR_Y, 5);
        endAttack(f);
      }
    }
    if (f.attackT >= total) endAttack(f);
    return;
  }

  // Grounded movement and blocking.
  f.blocking = false;
  f.crouching = false;
  if (f.airborne) {
    const steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    f.vx = steer * f.def.walkSpeed * 0.7;
    f.x += f.vx * STEP;
    f.vy += GRAVITY * STEP;
    f.y += f.vy * STEP;
    if (input.heavy && f.state === ST_JUMP) { startAttack(f, MV_DIVE); f.vx = f.facing * 260; }
    if (f.y >= FLOOR_Y) {
      f.y = FLOOR_Y; f.vy = 0; f.airborne = false;
      f.state = ST_IDLE; f.stateT = 0;
      dust(world, f.x, FLOOR_Y, 4);
      emit(world, 'land', { x: f.x, y: f.y });
    }
    return;
  }

  if (input.block) {
    f.state = ST_BLOCK;
    f.blocking = true;
    f.crouching = !!input.down;
    f.vx = 0;
  } else if (input.down) {
    f.state = ST_CROUCH;
    f.crouching = true;
    f.vx = 0;
  } else if (input.left || input.right) {
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    // Walking into the opponent is blocked by separation; walking back is a retreat.
    f.state = ST_WALK;
    f.vx = dir * f.def.walkSpeed;
    f.x += f.vx * STEP;
  } else {
    f.state = ST_IDLE;
    f.vx = 0;
  }

  if (input.jump) {
    f.vy = -f.def.jumpSpeed;
    f.airborne = true;
    f.state = ST_JUMP;
    f.stateT = 0;
    dust(world, f.x, FLOOR_Y, 4);
    emit(world, 'jump', { x: f.x, y: f.y });
    return;
  }
  if (input.jab) { startAttack(f, MV_JAB); emit(world, 'swing', { x: f.x, y: f.y }); return; }
  if (input.heavy) {
    startAttack(f, f.crouching ? MV_SWEEP : MV_HEAVY);
    emit(world, 'swing', { x: f.x, y: f.y });
    return;
  }
  if (input.special) {
    if (f.meter >= SPECIAL_COST) {
      f.meter -= SPECIAL_COST;
      startAttack(f, MV_SPECIAL);
    } else {
      addFloat(world, f.x, f.y - f.def.height - 16, 'NEED METER', '#9fb4d8', 18);
      emit(world, 'deny', { x: f.x, y: f.y });
    }
  }
}

function stepProjectiles(world) {
  const { a, b } = world;
  for (const p of world.projectiles) {
    p.x += p.vx * STEP;
    p.life -= STEP;
    // Fireballs cancel each other out mid-air.
    for (const q of world.projectiles) {
      if (q !== p && q.owner !== p.owner && Math.abs(q.x - p.x) < p.radius + q.radius
        && Math.abs(q.y - p.y) < 60) {
        q.life = 0;
        p.life = 0;
        burst(world, (p.x + q.x) / 2, (p.y + q.y) / 2, '#ffffff', 14, 300, 5);
        emit(world, 'clash', { x: p.x, y: p.y });
      }
    }
    const foe = p.owner === a ? b : a;
    if (!foe.ko && Math.abs(p.x - foe.x) < p.radius + foe.def.width / 2
      && Math.abs(p.y - (foe.y - foe.def.height / 2)) < foe.def.height / 2 + p.radius) {
      const mv = { damage: p.damage, chip: 2, hitstun: 16, blockstun: 12, knock: 200 };
      const blocking = foe.state === ST_BLOCK && (foe.x - p.x) * foe.facing < 0;
      applyHit(world, p.owner, foe, mv, blocking, false);
      p.life = 0;
      burst(world, p.x, p.y, p.color, 10, 280, 5);
    }
  }
  world.projectiles = world.projectiles.filter((p) => p.life > 0 && p.x > -80 && p.x < 1360);
}

function stepParticles(world) {
  for (const p of world.particles) {
    p.life -= STEP;
    p.vy += (p.gravity || 0) * STEP;
    p.x += p.vx * STEP;
    p.y += p.vy * STEP;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const fl of world.floats) {
    fl.life -= STEP;
    fl.y -= 42 * STEP;
  }
  world.floats = world.floats.filter((fl) => fl.life > 0);
}

function endRound(world, winner) {
  world.roundWinner = winner;
  world.phase = PHASE_ROUND_END;
  world.phaseT = 0;
  world.projectiles = [];
  if (winner && winner !== 'draw') {
    winner.roundsWon += 1;
    winner.state = ST_WIN;
    winner.stateT = 0;
    if (winner.roundsWon >= 2) {
      world.matchWinner = winner;
      emit(world, 'match', { winner: winner.name });
    } else {
      emit(world, 'round', { winner: winner.name });
    }
  } else {
    world.drawRound = true;
    emit(world, 'round', { winner: 'draw' });
  }
  const loser = winner && winner !== 'draw' ? opponent(winner, world.a, world.b) : null;
  if (loser && loser.state !== ST_DOWN && loser.state !== ST_KO) {
    loser.state = ST_DOWN;
    loser.stateT = 0;
  }
}

function nextRound(world) {
  if (world.matchWinner) {
    world.phase = PHASE_MATCH_END;
    world.phaseT = 0;
    return;
  }
  world.round += 1;
  world.drawRound = false;
  world.roundWinner = null;
  resetFighters(world.a, world.b);
  world.timer = ROUND_TIME;
  world.phase = PHASE_INTRO;
  world.phaseT = 0;
  emit(world, 'intro', { round: world.round });
}

/** Advance the world one fixed step. Inputs are edge/level maps per fighter. */
export function stepWorld(world, inputA, inputB) {
  world.events = [];
  world.time += STEP;
  if (world.hitstop > 0) {
    world.hitstop -= 1;
    stepParticles(world);
    return world.events;
  }
  if (world.shake > 0) world.shake = Math.max(0, world.shake - 30 * STEP);

  if (world.phase === PHASE_INTRO) {
    world.phaseT += STEP;
    if (world.phaseT >= 1.7) {
      world.phase = PHASE_FIGHT;
      world.phaseT = 0;
      emit(world, 'fight', {});
    }
    stepParticles(world);
    return world.events;
  }
  if (world.phase === PHASE_ROUND_END) {
    world.phaseT += STEP;
    stepFighter(world, world.a, { left: false, right: false, jump: false, block: false, down: false, jab: false, heavy: false, special: false });
    stepFighter(world, world.b, { left: false, right: false, jump: false, block: false, down: false, jab: false, heavy: false, special: false });
    stepParticles(world);
    if (world.phaseT >= 2.4) nextRound(world);
    return world.events;
  }
  if (world.phase === PHASE_MATCH_END) {
    world.phaseT += STEP;
    stepParticles(world);
    return world.events;
  }

  // PHASE_FIGHT
  world.timer -= STEP;
  stepFighter(world, world.a, inputA);
  stepFighter(world, world.b, inputB);
  separateFighters(world.a, world.b);
  stepProjectiles(world);
  stepParticles(world);

  const aKo = world.a.hp <= 0;
  const bKo = world.b.hp <= 0;
  if (aKo && bKo) endRound(world, 'draw');
  else if (aKo) endRound(world, world.b);
  else if (bKo) endRound(world, world.a);
  else if (world.timer <= 0) {
    world.timer = 0;
    if (world.a.hp === world.b.hp) endRound(world, 'draw');
    else endRound(world, world.a.hp > world.b.hp ? world.a : world.b);
  }
  return world.events;
}

/** Start a fresh match (both fighters, round 1). */
export function resetMatch(world) {
  world.round = 1;
  world.drawRound = false;
  world.roundWinner = null;
  world.matchWinner = null;
  world.projectiles = [];
  world.particles = [];
  world.floats = [];
  world.timer = ROUND_TIME;
  world.hitstop = 0;
  world.shake = 0;
  world.a.roundsWon = 0;
  world.b.roundsWon = 0;
  resetFighters(world.a, world.b);
  world.phase = PHASE_INTRO;
  world.phaseT = 0;
  emit(world, 'intro', { round: 1 });
}

export { MAX_HP };
