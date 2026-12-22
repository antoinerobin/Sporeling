// Second prestige layer: return to the Void for Spores of the Void.
import { newRun } from './prestige.js';

export const VOID_SEEDS = 1000; // Seeds earned (this Void cycle) for the first Spore of the Void

export const voidUnlocked = s => s.voids > 0 || s.seedsTotal >= VOID_SEEDS;
// One Spore of the Void per ×10 Seeds earned this cycle (1 K, 10 K, 100 K…), minus those you have. Exponential,
// because each one doubles production: a gentler curve made every Void cycle shorter than the last.
const voidTarget = s => (s.seedsTotal < VOID_SEEDS ? 0 : Math.floor(Math.log10(s.seedsTotal / VOID_SEEDS) + 1e-9) + 1);
export const voidPending = s => Math.max(0, voidTarget(s) - s.voidSpores);
// Seeds earned this cycle needed for the next Spore of the Void.
export const nextVoidAt = s => VOID_SEEDS * Math.pow(10, Math.max(voidTarget(s), s.voidSpores));

// Trades Seeds, mutations and the run for Spores of the Void (kept forever, never spent).
export function goVoid(s, now) {
  const gain = voidPending(s);
  if (gain < 1) return 0;
  s.voidSpores += gain; s.voids++;
  const sec = Math.max(0, (now - s.voidStart) / 1000);
  s.bestVoid = s.bestVoid ? Math.min(s.bestVoid, sec) : sec;
  if (!s.roots && !Object.keys(s.mutations).length) s.bareVoid = true;
  s.voidStart = now;
  s.seeds = 0; s.seedsTotal = 0; s.mutations = {}; s.roots = 0; s.seedEarned = 0;
  newRun(s, now);
  return gain;
}
