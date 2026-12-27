// First prestige layer: sporulate for Seeds.
import { TIERS } from './tiers.js';
import { UPGRADES, UPGRADE_BY_ID, KEEP_ON_MEMORY } from './upgrades.js';
import { mutationRefund, applyHeadstart } from './mutations.js';
import { bestValueTier, buyTier } from './producers.js';
import { seasonIndex } from './seasons.js';
import { inChallenge, challengeScope, rewardValue } from './challenge-list.js';

export const SEED_BASE = 2e7; // spores earned (this Void cycle) for the first Seed
export const SEED_EXP = 0.3;  // seeds = (earned/base)^0.3 — 0.5 ran away after ~7 prestiges
export const RUNS_MAX = 10;   // sporulations kept in s.runs
// Spores of the Void needed for each permanent perk (the automation ones are AUTO_UNLOCK in auto.js).
export const VOID_PERK_AT = { keep: 2, headstart: 3, slot: 3, roots: 4, keepMore: 5, moist: 6, rift: 8, rootsMore: 10 };
// Star Spores earned for each Panspermia milestone: automation kept, Void perks kept, auto-return kept, auto-Panspermia.
export const STAR_PERK_AT = { auto: 1, perks: 2, void: 3, star: 5 };
// Forgotten Void: none.
export const hasPerk = (s, perk) => !inChallenge(s, 'forgotten') && (s.voidSpores >= VOID_PERK_AT[perk] || s.starTotal >= STAR_PERK_AT.perks);

// Seeds count spores earned since the last Void reset; each Spore of the Void adds +50%, Fertile Void multiplies them, and
// each level of Deep Sky triples them. Lush gives fewer, and mastering it more everywhere.
export const seedMult = s => (1 + 0.5 * s.voidSpores) * (rewardValue(s, 'pure') || 1) * Math.pow(3, s.sky) * (s.world === 'lush' ? 0.75 : 1) * (s.mastered.lush ? 1.1 : 1);
export const seedsPending = s => Math.max(0, Math.floor(Math.pow(s.seedEarned / SEED_BASE, SEED_EXP) * seedMult(s) + 1e-9) - s.seedsTotal);

// seedEarned needed for the next Seed beyond those already pending.
export function nextSeedAt(s) {
  return earnedForSeeds(s, s.seedsTotal + seedsPending(s) + 1);
}
// seedEarned needed for `total` Seeds this Void cycle.
export const earnedForSeeds = (s, total) => Math.pow(total / seedMult(s), 1 / SEED_EXP) * SEED_BASE;

// Resets spores, producers, upgrades and any run challenge, keeping what the owned mutations keep.
export function newRun(s, now) {
  s.spores = 0; s.runEarned = 0; s.runClicks = 0; s.buffs = []; s.freeUnits = 0; s.runStart = now; s.runPlay = s.playTime; s.history = []; s.historyAt = 0;
  if (challengeScope(s) === 'run') s.challenge = ''; // any new run ends a run challenge; startChallenge sets it again
  for (const t of TIERS) s.owned[t.id] = s.mutations.rootstock ? Math.floor(s.owned[t.id] * 0.1) : 0;
  const keep = {};
  if (s.mutations.memory) for (const id in s.upgrades) if (KEEP_ON_MEMORY.has(UPGRADE_BY_ID[id].kind)) keep[id] = true;
  if (hasPerk(s, 'moist')) for (const u of UPGRADES) if (u.kind === 'tier' && u.need === 1) keep[u.id] = true;
  s.upgrades = keep;
  if (s.mutations.headstart) applyHeadstart(s);
  if (hasPerk(s, 'headstart')) voidHeadstart(s);
}

// Spends 1 Seed's worth of spores (SEED_BASE) on producers, best value first; what can't buy one more stays banked.
function voidHeadstart(s) {
  s.spores += SEED_BASE;
  for (let i; (i = bestValueTier(s)) >= 0 && buyTier(s, i, 1);) ;
}

export function prestige(s, now) {
  const gain = seedsPending(s);
  if (gain < 1) return 0;
  s.sporSeasons |= 1 << seasonIndex(s);
  s.seeds += gain; s.seedsTotal += gain; s.prestiges++; s.cycleRuns++; s.lastGain = gain;
  s.runs = [...s.runs, { sec: Math.max(0, (now - s.runStart) / 1000), seeds: gain }].slice(-RUNS_MAX);
  newRun(s, now);
  return gain;
}

// Un-buys every mutation, refunds its Seeds, then sporulates (or just restarts the run with no Seeds pending),
// so swapping builds always costs the current run. Returns { refund, gain }.
export function resetMutations(s, now) {
  const refund = mutationRefund(s);
  s.seeds += refund; s.mutations = {}; s.roots = 0;
  const gain = prestige(s, now);
  if (!gain) newRun(s, now);
  return { refund, gain };
}
