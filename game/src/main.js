// Ember Clash — boot and the one loop. Input is read every frame, the world advances
// in fixed 1/60 s steps, and the renderer paints what is there. Screens: title,
// intro, play, round end, match end, paused.
//
// ?seed=N fixes the AI. ?shot=cover|special|ko|title stages that scene instead of
// running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { SCREEN_INTRO, SCREEN_MATCH_END, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, STEP } from './config.js';
import { PHASE_MATCH_END, createWorld, resetMatch, stepWorld } from './combat.js';
import { attachInput, createInput, pollInput } from './input.js';
import { aiInput, createAI } from './ai.js';
import { createRenderer, draw } from './render.js';
import { createAudio, playSound, unlockAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 1;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld();
const renderer = createRenderer(canvas);
const input = createInput();
const audio = createAudio();
const cpu = createAI(0.72);

let screen = SCREEN_TITLE;
let showHowto = false;
let vsCpu = false;
let accumulator = 0;
let last = performance.now();

function announce(message) {
  status.textContent = message;
}

function startMatch(cpuMode) {
  vsCpu = cpuMode;
  resetMatch(world);
  screen = SCREEN_INTRO;
  announce(`Round 1. ${vsCpu ? 'You are Kira. Grom is the CPU.' : 'Two players. Kira versus Grom.'}`);
  playSound(audio, 'round');
}

function handleEvents(events) {
  for (const e of events) {
    if (e.type === 'hit') playSound(audio, e.heavy ? 'heavy' : 'hit');
    else if (e.type === 'block') playSound(audio, 'block');
    else if (e.type === 'swing') playSound(audio, 'swing');
    else if (e.type === 'special') playSound(audio, 'special');
    else if (e.type === 'jump') playSound(audio, 'jump');
    else if (e.type === 'land') playSound(audio, 'land');
    else if (e.type === 'ko') { playSound(audio, 'ko'); announce('K.O.!'); }
    else if (e.type === 'fight') { playSound(audio, 'fight'); announce('Fight!'); }
    else if (e.type === 'round') playSound(audio, 'round');
    else if (e.type === 'match') playSound(audio, 'ko');
    else if (e.type === 'deny') playSound(audio, 'deny');
    else if (e.type === 'clash') playSound(audio, 'clash');
  }
}

function runShot(name) {
  const scene = stageShot(name, world, seed);
  let painted = 0;
  function paint() {
    draw(renderer, world, scene.screen, scene.opts);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  attachInput(input, canvas);
  window.addEventListener('keydown', (event) => {
    if (event.code === 'KeyM') audio.muted = !audio.muted;
    if (event.code === 'Escape' && (screen === SCREEN_PLAY || screen === SCREEN_PAUSED)) {
      screen = screen === SCREEN_PAUSED ? SCREEN_PLAY : SCREEN_PAUSED;
      announce(screen === SCREEN_PAUSED ? 'Paused.' : 'Resumed.');
    }
    unlockAudio(audio);
  });

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    // Start key is an edge: read it before pollInput clears the edge set.
    const startKey = input.pressed.has('Enter') || input.pressed.has('Space');
    const clicked = pollInput(input);

    if (screen === SCREEN_TITLE) {
      if (clicked === 'start-2p' || (startKey && !showHowto)) { startMatch(false); playSound(audio, 'select'); }
      else if (clicked === 'start-cpu') { startMatch(true); playSound(audio, 'select'); }
      else if (clicked === 'howto') { showHowto = !showHowto; playSound(audio, 'select'); }
      world.time += dt;
      draw(renderer, world, SCREEN_TITLE, { titleFighters: true, showHowto });
      return;
    }

    if (screen === SCREEN_MATCH_END) {
      if (clicked === 'rematch' || startKey) { startMatch(vsCpu); playSound(audio, 'select'); }
      world.time += dt;
      draw(renderer, world, SCREEN_MATCH_END, {});
      return;
    }

    if (screen === SCREEN_PAUSED) {
      draw(renderer, world, SCREEN_PAUSED, {});
      return;
    }

    accumulator += dt;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      const p2 = vsCpu ? aiInput(cpu, world.b, world.a) : input.p2;
      const events = stepWorld(world, input.p1, p2);
      handleEvents(events);
      if (world.phase === PHASE_MATCH_END) screen = SCREEN_MATCH_END;
    }
    const ui = screen === SCREEN_INTRO ? SCREEN_INTRO : SCREEN_PLAY;
    draw(renderer, world, ui, { hint: screen === SCREEN_PLAY && world.phase === 'fight' && world.phaseT < 6 });
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
