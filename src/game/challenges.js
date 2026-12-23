// Challenge runs: sporulate into a run with a handicap, earn `goal` spores in it, and unlock a mutation Seeds can't buy.
// Completed challenges (s.challengesDone) are kept forever, through the Void too. Ids are stored in saves.
import { prestige, newRun } from './prestige.js';
import { localize } from './i18n.js';

export const CHALLENGES_AT = 5; // sporulations before challenges unlock
export const CHALLENGES = [
  { id: 'still', name: 'Hands Tied',  rule: 'No tapping once you own a producer, and no Twitching Cap.', goal: 1e14,
    reward: 'No-Hands',    rewardDesc: 'Twitching Cap taps 4 times per second (from 2).' },
  { id: 'bare',  name: 'Bare Hyphae', rule: 'No upgrades.', goal: 1e11,
    reward: 'Lean Growth', rewardDesc: 'Upgrades cost half.' },
  { id: 'thin',  name: 'Thin Soil',   rule: 'All production ×0.5.', goal: 1e13,
    reward: 'Rich Soil',   rewardDesc: 'All production ×2.' },
];
localize(CHALLENGES, 'name', 'rule', 'reward', 'rewardDesc');
export const CHALLENGE_BY_ID = Object.fromEntries(CHALLENGES.map(c => [c.id, c]));

export const challengesUnlocked = s => s.prestiges >= CHALLENGES_AT;

// Sporulates (for whatever Seeds are pending, possibly none) into the challenge's run. Returns the Seeds gained,
// or -1 if the challenge can't be started.
export function startChallenge(s, id, now) {
  const c = CHALLENGE_BY_ID[id];
  if (!c || !challengesUnlocked(s) || s.challengesDone[id]) return -1;
  const gain = prestige(s, now);
  if (!gain) newRun(s, now);
  s.challenge = id;
  if (id === 'bare') s.upgrades = {}; // Muscle Memory doesn't apply
  return gain;
}

// Lifts the handicap for the rest of the run, with no reward.
export function abandonChallenge(s) { s.challenge = ''; }

// Completes the active challenge once its goal is reached; the handicap lifts and the run goes on.
// Returns the completed challenge, or null.
export function checkChallenge(s) {
  const c = CHALLENGE_BY_ID[s.challenge];
  if (!c || s.runEarned < c.goal) return null;
  s.challengesDone[c.id] = true; s.challenge = '';
  return c;
}
