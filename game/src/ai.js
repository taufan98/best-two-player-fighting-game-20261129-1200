// Ember Clash — autopilot: a simple fighting-game brain. It walks into range, picks a
// move by distance, blocks when the opponent winds up, and spends meter at range.
// Used for the CPU opponent and for staging the screenshot scenes.
import { MV_HEAVY, MV_JAB, MV_SPECIAL, MV_SWEEP } from './config.js';
import { gapBetween } from './fighters.js';

export function createAI(skill = 0.7) {
  return {
    skill, // 0..1: reaction speed and move-choice quality
    decideT: 0,
    plan: null, // { left, right, jump, block, down, jab, heavy, special }
    planT: 0,
    reaction: 0,
  };
}

function blankPlan() {
  return { left: false, right: false, jump: false, block: false, down: false, jab: false, heavy: false, special: false };
}

/**
 * One frame of AI input for `me` against `foe`. `rng` is any () => [0,1) source so
 * the screenshot scenes can stage deterministically.
 */
export function aiInput(ai, me, foe, rng = Math.random) {
  ai.decideT -= 1 / 60;
  ai.planT -= 1 / 60;
  if (ai.planT <= 0) ai.plan = null;
  // Hold the current plan briefly, then think again (reaction delay).
  if (ai.decideT > 0 && ai.plan) {
    const held = { ...ai.plan, jab: false, heavy: false, special: false, jump: false };
    return held;
  }
  ai.decideT = 0.12 + (1 - ai.skill) * 0.22;
  const plan = blankPlan();
  const gap = gapBetween(me, foe);
  const toward = foe.x > me.x;
  const foeAttacking = foe.state === 'attack';
  const foeWindingUp = foeAttacking && foe.attackT <= (foe.def.moves[foe.attackId]?.startup ?? 99);

  // Block a telegraphed attack sometimes; a crouch-block stops sweeps too.
  if (foeWindingUp && rng() < 0.45 * ai.skill + 0.15) {
    plan.block = true;
    plan.down = rng() < 0.5;
    ai.plan = plan;
    ai.planT = 0.16;
    return { ...plan };
  }
  // Spend meter on a special from mid-range.
  if (me.meter >= 50 && gap > 260 && gap < 620 && rng() < 0.5) {
    plan.special = true;
    ai.plan = plan;
    ai.planT = 0.1;
    return { ...plan };
  }
  if (gap > 130) {
    // Close the distance; hop in sometimes.
    if (toward) plan.right = true; else plan.left = true;
    if (gap > 420 && rng() < 0.08) plan.jump = true;
  } else if (gap > 95) {
    // Poke range: heavy reaches, sweep punishes a standing guard.
    const roll = rng();
    if (roll < 0.4) plan.heavy = true;
    else if (roll < 0.55) { plan.heavy = true; plan.down = true; }
    else if (roll < 0.7) plan.jab = true;
    else if (toward) plan.right = true; else plan.left = true;
  } else {
    // In their face: fast jabs, a sweep to break a crouch-block, or back off.
    const roll = rng();
    if (roll < 0.45) plan.jab = true;
    else if (roll < 0.6) { plan.heavy = true; plan.down = true; }
    else if (roll < 0.72) plan.heavy = true;
    else if (roll < 0.85) { if (toward) plan.left = true; else plan.right = true; }
    else plan.block = true;
  }
  // Occasionally jump over a sweep or a projectile.
  if (foe.state === 'attack' && foe.attackId === MV_SWEEP && rng() < 0.3) plan.jump = true;
  ai.plan = plan;
  ai.planT = 0.12;
  return { ...plan };
}
