// Second prestige layer: return to the Void for Spores of the Void.
import { newRun, VOID_PERK_AT, RUNS_MAX } from './prestige.js';
import { AUTO_UNLOCK, AUTO_NAMES } from './auto.js';
import { localize } from './i18n.js';

export const VOID_SEEDS = 1000; // Seeds earned (this Void cycle) for the first Spore of the Void

// Every permanent perk by the Spores of the Void it needs, for the Void panel and its unlock toasts.
export const VOID_MILESTONES = [
  ...Object.keys(AUTO_UNLOCK).map(k => ({ at: AUTO_UNLOCK[k], get name() { return AUTO_NAMES[k]; } })),
  { at: VOID_PERK_AT.keep, name: 'Keep Spore Bank and Dormancy through a return to the Void' },
  { at: VOID_PERK_AT.headstart, name: "Start each run with 1 Seed's worth of producers" },
  { at: VOID_PERK_AT.roots, name: 'Keep 10% of Deep Roots levels through a return to the Void' },
].sort((a, b) => a.at - b.at);
localize(VOID_MILESTONES, 'name');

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
  const sec = Math.max(0, (now - s.voidStart) / 1000);
  s.voidRuns = [...s.voidRuns, { sec, runs: s.cycleRuns, seeds: s.seedsTotal, gain }].slice(-RUNS_MAX);
  s.voidSpores += gain; s.voids++;
  s.bestVoid = s.bestVoid ? Math.min(s.bestVoid, sec) : sec;
  if (s.seeds >= s.seedsTotal) s.bareVoid = true; // no Seed spent: nothing bought (kept perks are free)
  s.voidStart = now; s.cycleRuns = 0;
  const keep = s.voidSpores >= VOID_PERK_AT.keep;
  s.mutations = Object.fromEntries(['headstart', 'dormancy'].filter(id => keep && s.mutations[id]).map(id => [id, true]));
  s.roots = s.voidSpores >= VOID_PERK_AT.roots ? Math.floor(s.roots * 0.1) : 0;
  s.seeds = 0; s.seedsTotal = 0; s.seedEarned = 0;
  newRun(s, now);
  return gain;
}
