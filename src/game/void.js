// Second prestige layer: return to the Void for Spores of the Void.
import { newRun, hasPerk, VOID_PERK_AT, STAR_PERK_AT, RUNS_MAX } from './prestige.js';
import { AUTO_UNLOCK, AUTO_STARS, AUTO_NAMES, autoUnlocked } from './auto.js';
import { resetSymbionts } from './symbionts.js';
import { challengeScope } from './challenge-list.js';
import { localize } from './i18n.js';

export const VOID_SEEDS = 1000; // Seeds earned (this Void cycle) for the first Spore of the Void

// Every permanent perk by the Spores of the Void it needs, for the Void panel and its unlock toasts.
export const VOID_MILESTONES = [
  ...Object.keys(AUTO_UNLOCK).map(k => ({ at: AUTO_UNLOCK[k], stars: AUTO_STARS[k], get name() { return AUTO_NAMES[k]; } })),
  { at: VOID_PERK_AT.keep, name: 'Keep Spore Bank and Dormancy through a return to the Void' },
  { at: VOID_PERK_AT.headstart, name: "Start each run with 1 Seed's worth of producers" },
  { at: VOID_PERK_AT.slot, name: 'A third symbiont' },
  { at: VOID_PERK_AT.roots, name: 'Keep 10% of Deep Roots levels through a return to the Void' },
  { at: VOID_PERK_AT.keepMore, name: 'Keep Muscle Memory and Efficient Growth through a return to the Void' },
  { at: VOID_PERK_AT.moist, name: 'Start each run with every Moist upgrade' },
  { at: VOID_PERK_AT.rift, name: 'Void Rift appears twice as often' },
  { at: VOID_PERK_AT.rootsMore, name: 'Keep 25% of Deep Roots levels through a return to the Void' },
].map(m => { m.stars ??= STAR_PERK_AT.perks; return m; }).sort((a, b) => a.at - b.at); // stars: kept from earlier worlds with that many Star Spores earned
localize(VOID_MILESTONES, 'name');
export const milestoneReached = (s, m) => s.voidSpores >= m.at || s.starTotal >= m.stars;

export const voidUnlocked = s => s.voids > 0 || s.seedsTotal >= VOID_SEEDS;
// Seeds earned in a cycle for the nth Spore of the Void: ×10 each up to the 4th (1 K, 10 K, 100 K, 1 M), then ×3 each
// (3 M, 9 M…). A gentler start made each Void cycle much shorter than the last; ×10 forever made the 6th cycle on stall.
// Gentle Ebb divides them by 3.
const seedsForVoid = (s, n) => (s.stars.ebb ? 1 / 3 : 1) * VOID_SEEDS * Math.pow(10, Math.min(n, 4) - 1) * Math.pow(3, Math.max(0, n - 4));
function voidTarget(s) { let n = 0; while (s.seedsTotal >= seedsForVoid(s, n + 1)) n++; return n; }
export const voidPending = s => Math.max(0, voidTarget(s) - s.voidSpores);
// What a return gives: those pending, plus one per Star Spore ever earned (spent ones too, or lighting a star would double
// the length of a world).
export const voidGain = s => { const n = voidPending(s); return n && n + s.starTotal; };
// Seeds earned this cycle needed for the next Spore of the Void.
export const nextVoidAt = s => seedsForVoid(s, Math.max(voidTarget(s), s.voidSpores) + 1);

// Seeds needed this cycle for the next return to bring the total to `spores`.
export const seedsForSpores = (s, spores) => seedsForVoid(s, Math.max(s.voidSpores + 1, spores - s.starTotal));

// Trades Seeds, mutations and the run for Spores of the Void (kept forever, never spent). With the id of a Void challenge
// (from startChallenge), starts the new cycle in it, even if no Spore of the Void is pending.
export function goVoid(s, now, challenge = '') {
  const gain = voidGain(s);
  if (gain < 1 && !challenge) return 0;
  if (gain) {
    const sec = Math.max(0, (now - s.voidStart) / 1000);
    s.voidRuns = [...s.voidRuns, { sec, runs: s.cycleRuns, seeds: s.seedsTotal, gain }].slice(-RUNS_MAX);
    s.voidSpores += gain; s.voids++; s.worldCycles++;
    s.bestVoid = s.bestVoid ? Math.min(s.bestVoid, sec) : sec;
    if (s.seeds >= s.seedsTotal) s.bareVoid = true; // no Seed spent: nothing bought (kept perks are free)
  }
  if (challenge || challengeScope(s) !== 'world') s.challenge = challenge; // a Panspermia challenge goes on
  s.voidStart = now; s.cycleRuns = 0;
  const has = perk => hasPerk(s, perk), pure = challenge === 'pure'; // Unaltered keeps none
  const keep = pure ? [] : [...(has('keep') ? ['headstart', 'dormancy'] : []), ...(has('keepMore') ? ['memory', 'thrift'] : [])];
  s.mutations = Object.fromEntries(keep.filter(id => s.mutations[id]).map(id => [id, true]));
  s.roots = pure ? 0 : Math.floor(s.roots * (has('rootsMore') ? 0.25 : has('roots') ? 0.1 : 0));
  s.seeds = 0; s.seedsTotal = 0; s.seedEarned = 0;
  resetSymbionts(s);
  newRun(s, now);
  return gain;
}

// Whether to return to the Void automatically now: enough Spores of the Void pending, or the cycle has lasted long
// enough (with at least one pending). Never during a run or Void challenge, which it would end unfinished.
export function autoVoidDue(s, now) {
  const a = s.auto, pending = voidGain(s);
  if (!autoUnlocked(s, 'void') || (s.challenge && challengeScope(s) !== 'world') || pending < 1) return false;
  if (a.void === 'spores') return pending >= a.voidN;
  if (a.void === 'time') return now - s.voidStart >= a.hours * 3600000;
  return false;
}
