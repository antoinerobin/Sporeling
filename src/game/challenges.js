// Challenge runs: sporulate into a run with a handicap (or return to the Void into a cycle with one, or leave for a world
// with one), reach the goal, and unlock a reward Seeds can't buy. Each can be done again for a higher tier, with a higher goal
// and a stronger reward. Tiers (s.challengesDone) are kept through the Void, and through Panspermia with Long Memory; the
// rewards of Panspermia challenges always are. Two run challenges can be paired: CHALLENGE_BY_ID has the pairs too.
import { prestige, newRun } from './prestige.js';
import { goVoid } from './void.js';
import { panspermia, newWorld } from './panspermia.js';
import { CHALLENGES, CHALLENGE_BY_ID, attemptTier, challengeGoal, challengeScope, challengeTier } from './challenge-list.js';

export const CHALLENGES_AT = 5;       // sporulations before run challenges unlock
export const VOID_CHALLENGES_AT = 2;  // Spores of the Void before Void challenges unlock
export const WORLD_CHALLENGES_AT = 3; // Star Spores earned before Panspermia challenges unlock

export const challengesUnlocked = s => s.prestiges >= CHALLENGES_AT;
export const voidChallengesUnlocked = s => s.voidSpores >= VOID_CHALLENGES_AT;
export const worldChallengesUnlocked = s => s.starTotal >= WORLD_CHALLENGES_AT;
export const pairsUnlocked = s => CHALLENGES.every(c => c.scope !== 'run' || challengeTier(s, c.id) > 0);

// Whether the challenge can be started now: never inside one that lasts longer.
export function canStartChallenge(s, id) {
  const c = Object.hasOwn(CHALLENGE_BY_ID, id) && CHALLENGE_BY_ID[id], now = challengeScope(s);
  if (!c || s.challenge === id) return false;
  if (c.scope === 'world') return worldChallengesUnlocked(s);
  if (c.scope === 'void') return voidChallengesUnlocked(s) && now !== 'world';
  return challengesUnlocked(s) && (!c.pair || pairsUnlocked(s)) && (now === '' || now === 'run');
}

// Resets into the challenge: sporulates, returns to the Void or leaves for another world (`world`, if a Star Spore is
// pending; else this one starts over), for whatever is pending, possibly nothing. Returns the Seeds, Spores of the Void
// or Star Spores gained, or -1 if the challenge can't be started.
export function startChallenge(s, id, now, world) {
  if (!canStartChallenge(s, id)) return -1;
  const { scope } = CHALLENGE_BY_ID[id];
  if (scope === 'void') return goVoid(s, now, id);
  if (scope === 'world') {
    const gain = panspermia(s, now, world, id);
    if (!gain) newWorld(s, now, id);
    return gain;
  }
  const gain = prestige(s, now);
  if (!gain) newRun(s, now);
  s.challenge = id;
  if (id.includes('bare')) s.upgrades = {}; // Muscle Memory and the Moist milestone don't apply
  return gain;
}

// Lifts the handicap for the rest of the run, Void cycle or world, with no reward.
export function abandonChallenge(s) { s.challenge = ''; }

// Progress toward the active challenge's goal: spores this run, Seeds this Void cycle, or Spores of the Void in this world.
export const challengeProgress = s => ({ void: s.seedsTotal, world: s.voidSpores })[challengeScope(s)] ?? s.runEarned;

// s.records: { [key]: { sec, at } }, the fastest completion of each tier of each challenge, and of each pair.
export const recordKey = (c, tier) => (c.pair ? c.id : `${c.id}:${tier}`);
export const RECORD_KEYS = new Set(Object.values(CHALLENGE_BY_ID).flatMap(c => [1, 2, 3, 4, 5].filter(k => k === 1 || c.goalStep).map(k => recordKey(c, k))));

// Completes the active challenge once its goal is reached: one more tier, for both in a pair. The handicap lifts and the
// run goes on. Returns { c, tier, sec, first, record }, or null. first: that tier is new; record: it
// was timed before, and this is faster.
export function checkChallenge(s, now) {
  const c = CHALLENGE_BY_ID[s.challenge];
  if (!c || challengeProgress(s) < challengeGoal(s, c)) return null;
  const tier = attemptTier(s, c), key = recordKey(c, tier), old = s.records[key];
  const sec = Math.max(0, (now - { run: s.runStart, void: s.voidStart, world: s.worldStart }[c.scope]) / 1000);
  const first = challengeTier(s, c.id) < tier;
  if (!old || sec < old.sec) s.records[key] = { sec, at: now };
  for (const x of [c, ...(c.pair || [])]) s.challengesDone[x.id] = attemptTier(s, x);
  s.challenge = '';
  return { c, tier, sec, first, record: !!old && sec < old.sec };
}
