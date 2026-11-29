// Ember Clash — screenshot scenes behind ?shot=cover|special|ko|title. Each one plays
// the real combat forward from a fresh world with the AI steering both fighters,
// so the frame is what a short game really looks like; the same seed gives the
// same frame (particles aside).
import { MV_SPECIAL, SCREEN_MATCH_END, SCREEN_PLAY, SCREEN_TITLE } from './config.js';
import { PHASE_FIGHT, PHASE_ROUND_END, createWorld, resetMatch, stepWorld } from './combat.js';
import { aiInput, createAI } from './ai.js';
import { resetFighters } from './fighters.js';

/** Small deterministic RNG (mulberry32) so staged scenes repeat. */
export function seededRng(seed) {
  let s = seed >>> 0;
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BLANK = { left: false, right: false, jump: false, block: false, down: false, jab: false, heavy: false, special: false };

function runSteps(world, aiA, aiB, rng, frames, stopWhen = null) {
  for (let i = 0; i < frames; i += 1) {
    const evs = stepWorld(world, aiInput(aiA, world.a, world.b, rng), aiInput(aiB, world.b, world.a, rng));
    if (stopWhen && stopWhen(world, evs)) return true;
  }
  return false;
}

/** Stage the named scene in `world`; returns { screen, opts } for the renderer. */
export function stageShot(name, world, seed = 1) {
  const rng = seededRng(seed);
  const aiA = createAI(0.8);
  const aiB = createAI(0.8);
  if (name === 'title') {
    resetMatch(world);
    world.phase = PHASE_FIGHT;
    world.timer = 60;
    return { screen: SCREEN_TITLE, opts: { titleFighters: true } };
  }
  if (name === 'special') {
    // Kira at range with a full meter; Grom standing his ground. The AI is kept
    // out of this scene (it would spend the meter itself): blank inputs hold both
    // fighters still while the ember bolt crosses the bridge, caught mid-flight.
    resetMatch(world);
    world.phase = PHASE_FIGHT;
    world.phaseT = 1;
    world.a.meter = 100;
    world.a.x = 330;
    world.b.x = 950;
    stepWorld(world, { ...BLANK, special: true }, BLANK);
    for (let i = 0; i < 40; i += 1) stepWorld(world, BLANK, BLANK);
    return { screen: SCREEN_PLAY, opts: { hint: false } };
  }
  if (name === 'ko') {
    // Grom one heavy hit from defeat; Kira finishes him. Catch the K.O. banner.
    resetMatch(world);
    world.phase = PHASE_FIGHT;
    world.phaseT = 1;
    world.b.hp = 11;
    world.a.x = 560;
    world.b.x = 660;
    runSteps(world, aiA, aiB, rng, 60 * 12, (w) => w.phase === PHASE_ROUND_END);
    runSteps(world, aiA, aiB, rng, 18);
    return { screen: SCREEN_MATCH_END, opts: { hint: false } };
  }
  // cover: a real exchange — run until the first clean hit lands, then a beat.
  resetMatch(world);
  world.phase = PHASE_FIGHT;
  world.phaseT = 1;
  runSteps(world, aiA, aiB, rng, 60 * 14, (w, evs) => evs.some((e) => e.type === 'hit'));
  runSteps(world, aiA, aiB, rng, 9);
  return { screen: SCREEN_PLAY, opts: { hint: true } };
}
