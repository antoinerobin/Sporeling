// Challenge runs: sporulate into a run with a handicap (or return to the Void into a cycle with one), reach the goal,
// and unlock a reward Seeds can't buy. Completed challenges (s.challengesDone) are kept through the Void, and
// through Panspermia with Long Memory.
import { prestige, newRun } from './prestige.js';
import { goVoid } from './void.js';
import { CHALLENGE_BY_ID, inVoidChallenge } from './challenge-list.js';

export const CHALLENGES_AT = 5;      // sporulations before run challenges unlock
export const VOID_CHALLENGES_AT = 2; // Spores of the Void before Void challenges unlock

export const challengesUnlocked = s => s.prestiges >= CHALLENGES_AT;
export const voidChallengesUnlocked = s => s.voidSpores >= VOID_CHALLENGES_AT;

// Whether the challenge can be started now. A run challenge can't be started inside a Void challenge.
export function canStartChallenge(s, id) {
  const c = CHALLENGE_BY_ID[id];
  if (!c || s.challengesDone[id] || s.challenge === id) return false;
  return c.void ? voidChallengesUnlocked(s) : challengesUnlocked(s) && !inVoidChallenge(s);
}

// Resets into the challenge: sporulates, or returns to the Void for a Void challenge, for whatever is pending (possibly
// nothing). Returns the Seeds (or Spores of the Void) gained, or -1 if the challenge can't be started.
export function startChallenge(s, id, now) {
  if (!canStartChallenge(s, id)) return -1;
  if (CHALLENGE_BY_ID[id].void) return goVoid(s, now, id);
  const gain = prestige(s, now);
  if (!gain) newRun(s, now);
  s.challenge = id;
  if (id === 'bare') s.upgrades = {}; // Muscle Memory and the Moist milestone don't apply
  return gain;
}

// Lifts the handicap for the rest of the run or Void cycle, with no reward.
export function abandonChallenge(s) { s.challenge = ''; }

// Progress toward the active challenge's goal: Seeds this Void cycle, or spores this run.
export const challengeProgress = s => (inVoidChallenge(s) ? s.seedsTotal : s.runEarned);

// Completes the active challenge once its goal is reached; the handicap lifts and the run goes on.
// Returns the completed challenge, or null.
export function checkChallenge(s) {
  const c = CHALLENGE_BY_ID[s.challenge];
  if (!c || challengeProgress(s) < c.goal) return null;
  s.challengesDone[c.id] = true; s.challenge = '';
  return c;
}
