// Tiny WebAudio synth, no sound files. Each note: [Hz, start s, length s].
import { S } from './state.js';

const SOUNDS = {
  pop: [[660, 0, 0.05]],
  chime: [[1047, 0, 0.35], [1568, 0.09, 0.5]],
  jingle: [[523, 0, 0.12], [659, 0.1, 0.12], [784, 0.2, 0.3]],
};
let audio = null;

export function play(name) {
  if (!S.settings.sound) return;
  try {
    audio = audio || new AudioContext();
    if (audio.state === 'suspended') audio.resume();
    const t0 = audio.currentTime;
    for (const [hz, at, len] of SOUNDS[name]) {
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = 'triangle'; o.frequency.value = hz;
      g.gain.setValueAtTime(0.0001, t0 + at);
      g.gain.exponentialRampToValueAtTime(0.12, t0 + at + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + len);
      o.connect(g).connect(audio.destination);
      o.start(t0 + at); o.stop(t0 + at + len + 0.02);
    }
  } catch (e) { /* no WebAudio: stay silent */ }
}
