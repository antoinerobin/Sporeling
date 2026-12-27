// First-time hints: one sentence next to each thing when it first appears (the texts are in index.html, data-hint).
// s.hints holds the ones dismissed or no longer needed; ids are stored in saves.
import { TIERS } from './tiers.js';
import { availableUpgrades } from './upgrades.js';
import { MUTATIONS, mutationOwned } from './mutations.js';
import { seedsPending } from './prestige.js';
import { voidUnlocked } from './void.js';
import { starsUnlocked } from './panspermia.js';
import { challengesUnlocked } from './challenges.js';
import { symbiontsUnlocked } from './symbionts.js';

// show: the thing is there. used: the player has found out by themselves.
export const HINTS = [
  { id: 'producer',   show: s => s.spores >= TIERS[0].cost, used: s => TIERS.some(t => s.owned[t.id] > 0) || s.prestiges > 0 },
  { id: 'upgrade',    show: s => availableUpgrades(s).length > 0, used: s => Object.keys(s.upgrades).length > 0 || s.prestiges > 0 },
  { id: 'sporulate',  show: s => seedsPending(s) > 0, used: s => s.prestiges > 0 },
  { id: 'mutations',  show: s => s.seeds > 0, used: s => MUTATIONS.some(m => mutationOwned(s, m)) || s.voids > 0 },
  { id: 'challenges', show: s => challengesUnlocked(s), used: s => !!s.challenge || Object.keys(s.challengesDone).length > 0 },
  { id: 'symbionts',  show: s => symbiontsUnlocked(s), used: s => Object.keys(s.symbionts).length > 0 },
  { id: 'void',       show: s => voidUnlocked(s), used: s => s.voids > 0 },
  { id: 'star',       show: s => starsUnlocked(s), used: s => s.worlds > 0 },
];

export const hintShown = (s, h) => s.settings.hints && !s.hints[h.id] && h.show(s);

// Marks the hints the player no longer needs; with `shown`, also those already on screen (a save from before hints).
export function settleHints(s, shown = false) {
  for (const h of HINTS) if (!s.hints[h.id] && (h.used(s) || (shown && h.show(s)))) s.hints[h.id] = true;
}
