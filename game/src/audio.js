// Ember Clash — sound: tiny WebAudio synth. No audio files, nothing fetched.
// Every effect is an oscillator burst with an envelope; created lazily on the
// first user gesture so browsers allow it, and silent in screenshot mode.
export function createAudio() {
  return { ctx: null, muted: false, master: null };
}

function ensure(audio) {
  if (audio.ctx) return audio.ctx;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audio.ctx = new Ctx();
    audio.master = audio.ctx.createGain();
    audio.master.gain.value = 0.25;
    audio.master.connect(audio.ctx.destination);
  } catch {
    return null;
  }
  return audio.ctx;
}

function tone(audio, freq, dur, type, vol, slideTo = null, delay = 0) {
  const ctx = ensure(audio);
  if (!ctx || audio.muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain);
  gain.connect(audio.master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(audio, dur, vol, freq = 1200) {
  const ctx = ensure(audio);
  if (!ctx || audio.muted) return;
  const t0 = ctx.currentTime;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(audio.master);
  src.start(t0);
}

/** Play one named effect. Unknown names are silent. */
export function playSound(audio, name) {
  if (audio.muted) return;
  switch (name) {
    case 'hit': tone(audio, 180, 0.12, 'square', 0.5, 70); noise(audio, 0.08, 0.35, 900); break;
    case 'heavy': tone(audio, 120, 0.2, 'square', 0.6, 45); noise(audio, 0.14, 0.45, 600); break;
    case 'block': tone(audio, 320, 0.08, 'triangle', 0.35, 240); break;
    case 'swing': noise(audio, 0.09, 0.18, 2400); break;
    case 'special': tone(audio, 500, 0.3, 'sawtooth', 0.3, 1400); break;
    case 'jump': tone(audio, 300, 0.12, 'sine', 0.25, 520); break;
    case 'land': noise(audio, 0.06, 0.2, 500); break;
    case 'ko': tone(audio, 90, 0.6, 'sawtooth', 0.7, 30); noise(audio, 0.5, 0.5, 400); break;
    case 'round': tone(audio, 440, 0.1, 'square', 0.3); tone(audio, 660, 0.14, 'square', 0.3, null, 0.1); break;
    case 'fight': tone(audio, 520, 0.1, 'square', 0.35); tone(audio, 780, 0.22, 'square', 0.35, null, 0.1); break;
    case 'deny': tone(audio, 200, 0.12, 'square', 0.25, 140); break;
    case 'select': tone(audio, 600, 0.08, 'sine', 0.3, 900); break;
    case 'clash': tone(audio, 700, 0.15, 'triangle', 0.4, 180); noise(audio, 0.12, 0.3, 1800); break;
    default: break;
  }
}

/** Resume the context from a user gesture (browsers start it suspended). */
export function unlockAudio(audio) {
  const ctx = ensure(audio);
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}
