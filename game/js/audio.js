// Synthesised sounds for Sunpetal Acres: every note is made with WebAudio, no audio
// files are loaded. The context starts on the first user gesture, so the game is
// silent (and error-free) in a screenshot.
let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

function audio() {
  if (muted) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, at, dur, type, vol) {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, ac.currentTime + at);
  gain.gain.linearRampToValueAtTime(vol, ac.currentTime + at + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + at + dur);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(ac.currentTime + at);
  osc.stop(ac.currentTime + at + dur + 0.05);
}

/** A soft two-note pop when a seed goes in. */
export function sfxPlant() {
  tone(420, 0, 0.12, 'sine', 0.12);
  tone(630, 0.07, 0.14, 'sine', 0.1);
}

/** Falling water: a short descending whistle. */
export function sfxWater() {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(900, ac.currentTime);
  osc.frequency.exponentialRampToValueAtTime(320, ac.currentTime + 0.28);
  gain.gain.setValueAtTime(0.08, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.3);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(ac.currentTime);
  osc.stop(ac.currentTime + 0.32);
}

/** A happy little arpeggio when a crop is picked. */
export function sfxHarvest() {
  tone(523, 0, 0.12, 'triangle', 0.12);
  tone(659, 0.08, 0.12, 'triangle', 0.12);
  tone(784, 0.16, 0.2, 'triangle', 0.12);
}

/** A bright coin ding. */
export function sfxCoin() {
  tone(1320, 0, 0.18, 'sine', 0.09);
  tone(1760, 0.06, 0.22, 'sine', 0.07);
}

/** A gentle day-end chime. */
export function sfxEndDay() {
  tone(392, 0, 0.25, 'sine', 0.1);
  tone(523, 0.18, 0.3, 'sine', 0.1);
}

/** A low dull thud for an action that cannot happen. */
export function sfxError() {
  tone(160, 0, 0.15, 'square', 0.05);
}
