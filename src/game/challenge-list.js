// The challenges' data. Ids are stored in saves (s.challenge, s.challengesDone, s.records): none may contain another. The
// rules are in challenges.js; each handicap is a check on inChallenge, each reward one on rewardValue, where it applies.
import { localize, t } from './i18n.js';
import { fmt } from './format.js';

export const SHALLOW_TIERS = 7; // producers that grow during Shallow Roots
export const TIER_MAX = 5;      // times a run or Void challenge can be completed for a stronger reward
export const PAIR_BONUS = 0.1;  // each pair completed, on both of its rewards

// scope: how long one lasts, and what its goal counts. 'run': one run, spores earned in it. 'void': a whole Void cycle,
// sporulations included, Seeds earned in it. 'world': a whole world, Spores of the Void in it; those have one tier.
// The goal grows ×goalStep per tier. The reward's {n} is `base` at tier 1, and `step` more at each tier after it.
export const CHALLENGES = [
  { id: 'still', scope: 'run', name: 'Hands Tied',  rule: 'No tapping once you own a producer, and no Twitching Cap.', goal: 1e14, goalStep: 1000,
    reward: 'No-Hands',    rewardDesc: 'Twitching Cap taps {n} times per second (from 2).', base: 4, step: 1 },
  { id: 'bare',  scope: 'run', name: 'Bare Hyphae', rule: 'No upgrades.', goal: 1e11, goalStep: 1000,
    reward: 'Lean Growth', rewardDesc: 'Upgrades cost {n} times less.', base: 2, step: 0.25 },
  { id: 'thin',  scope: 'run', name: 'Thin Soil',   rule: 'All production ×0.5.', goal: 1e13, goalStep: 1000,
    reward: 'Rich Soil',   rewardDesc: 'All production ×{n}.', base: 2, step: 0.25 },
  { id: 'pure',    scope: 'void', name: 'Unaltered',     rule: 'No mutations, not even those the Void lets you keep.', goal: 1e5, goalStep: 1000,
    reward: 'Fertile Void',  rewardDesc: 'Every sporulation gives ×{n} Seeds.', base: 2, step: 0.5 },
  { id: 'shallow', scope: 'void', name: 'Shallow Roots', rule: 'Only the first 7 producers grow.', goal: 250, goalStep: 1000,
    reward: 'Deep Memory',   rewardDesc: 'All production ×{n}.', base: 3, step: 0.5 },
  { id: 'dark',    scope: 'void', name: 'Lightless',     rule: 'No glowcaps, and feats give no production.', goal: 1e5, goalStep: 1000,
    reward: 'Afterglow',     rewardDesc: 'Each feat gives +{n}% more production.', base: 1, step: 0.25 },
  { id: 'wild',      scope: 'world', name: 'Wild Growth',    rule: 'No automation.', goal: 20,
    reward: 'Untamed Star',  rewardDesc: 'Producer price growth −0.01.', base: 0.01 },
  { id: 'forgotten', scope: 'world', name: 'Forgotten Void', rule: 'No Void milestone perks, automation aside.', goal: 20,
    reward: 'Hollow Star',   rewardDesc: 'Spores of the Void count ×1.1 for production.', base: 1.1 },
];
localize(CHALLENGES, 'name', 'rule', 'reward', 'rewardDesc');
const byId = Object.fromEntries(CHALLENGES.map(c => [c.id, c]));

// Every two run challenges, played at once.
const RUN = CHALLENGES.filter(c => c.scope === 'run');
export const PAIRS = RUN.flatMap((a, i) => RUN.slice(i + 1).map(b => ({
  id: `${a.id}+${b.id}`, scope: 'run', pair: [a, b],
  get name() { return `${a.name} + ${b.name}`; },
  get rule() { return `${a.rule} ${b.rule}`; },
})));
export const CHALLENGE_BY_ID = { ...byId, ...Object.fromEntries(PAIRS.map(c => [c.id, c])) };

export const tierMax = c => (c.pair || c.scope === 'world' ? 1 : TIER_MAX);
export const challengeTier = (s, id) => s.challengesDone[id] || 0;
// The tier a new attempt is for: the next one, or the last one again, for its record.
export const attemptTier = (s, c) => Math.min(challengeTier(s, c.id) + 1, tierMax(c));
export const challengeGoal = (s, c) => (c.pair ? 10 * Math.max(...c.pair.map(x => challengeGoal(s, x))) : c.goal * Math.pow(c.goalStep || 1, attemptTier(s, c) - 1));

// Whether this handicap applies, alone or in a pair.
export const inChallenge = (s, id) => s.challenge.includes(id);
export const challengeScope = s => CHALLENGE_BY_ID[s.challenge]?.scope || '';

// The {n} of a reward at a tier, the pairs completed with it included; 0 for one not unlocked.
export function rewardValue(s, id, tier = challengeTier(s, id)) {
  if (!tier) return 0;
  const c = byId[id], pairs = c.scope === 'run' ? PAIRS.filter(p => s.challengesDone[p.id] && p.pair.includes(c)).length : 0;
  return (c.base + (c.step || 0) * (tier - 1)) * (1 + PAIR_BONUS * pairs);
}
export const rewardText = (c, value) => c.rewardDesc.replace('{n}', fmt(value));
