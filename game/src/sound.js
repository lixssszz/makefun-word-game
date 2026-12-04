// Short synthesized sounds (no audio files): a tick per letter, a rising note per joint,
// a low buzz for a refused word. Sound starts after the first key press and can be switched off.

let context = null;
let enabled = true;

function play(frequency, duration, { type = 'triangle', volume = 0.08, delay = 0 } = {}) {
  if (!enabled) return;
  try {
    context ??= new AudioContext();
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration);
  } catch {
    enabled = false;
  }
}

export function setSoundEnabled(on) {
  enabled = on;
}

export function playLetterTick() {
  play(520, 0.04, { volume: 0.03 });
}

/** One note per shared letter, climbing: a deeper joint sounds bigger. */
export function playJoint(shared) {
  for (let step = 0; step < Math.min(shared, 5); step += 1) play(392 * 2 ** ((step * 4) / 12), 0.16, { delay: step * 0.07 });
}

export function playRefusal() {
  play(140, 0.18, { type: 'sawtooth', volume: 0.05 });
}

export function playRunEnd(clean) {
  const notes = clean ? [523, 659, 784, 1047] : [392, 330, 262];
  notes.forEach((frequency, step) => play(frequency, 0.22, { delay: step * 0.11 }));
}
