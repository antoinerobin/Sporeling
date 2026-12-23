// The challenges' data. Ids are stored in saves (s.challenge, s.challengesDone). The rules are in challenges.js; each
// handicap and reward is a check on those two fields where it applies.
import { localize } from './i18n.js';

export const SHALLOW_TIERS = 7; // producers that grow during Shallow Roots

// Run challenges last one run, and their goal is spores earned in it. Void challenges (void: true) last a whole Void
// cycle, sporulations included, and their goal is Seeds earned in it.
export const CHALLENGES = [
  { id: 'still', name: 'Hands Tied',  rule: 'No tapping once you own a producer, and no Twitching Cap.', goal: 1e14,
    reward: 'No-Hands',    rewardDesc: 'Twitching Cap taps 4 times per second (from 2).' },
  { id: 'bare',  name: 'Bare Hyphae', rule: 'No upgrades.', goal: 1e11,
    reward: 'Lean Growth', rewardDesc: 'Upgrades cost half.' },
  { id: 'thin',  name: 'Thin Soil',   rule: 'All production ×0.5.', goal: 1e13,
    reward: 'Rich Soil',   rewardDesc: 'All production ×2.' },
  { id: 'pure',    void: true, name: 'Unaltered',     rule: 'No mutations, not even those the Void lets you keep.', goal: 1e5,
    reward: 'Fertile Void',  rewardDesc: 'Every sporulation gives ×2 Seeds.' },
  { id: 'shallow', void: true, name: 'Shallow Roots', rule: 'Only the first 7 producers grow.', goal: 250,
    reward: 'Deep Memory',   rewardDesc: 'All production ×3.' },
  { id: 'dark',    void: true, name: 'Lightless',     rule: 'No glowcaps, and feats give no production.', goal: 1e5,
    reward: 'Afterglow',     rewardDesc: 'Each feat gives +1% more production.' },
];
localize(CHALLENGES, 'name', 'rule', 'reward', 'rewardDesc');
export const CHALLENGE_BY_ID = Object.fromEntries(CHALLENGES.map(c => [c.id, c]));

// Whether a Void challenge is active: sporulating doesn't end it.
export const inVoidChallenge = s => !!CHALLENGE_BY_ID[s.challenge]?.void;
