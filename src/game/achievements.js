// Feats: +1% production each (+2% with Mycorrhiza), kept forever. Ids are stored in saves.
// The first letter of an id is its group in the Feats tab (see src/ui/feats.js).
import { TIERS } from './tiers.js';
import { MUTATIONS, mutationOwned } from './mutations.js';
import { baseSps } from './production.js';
import { fmt } from './format.js';
import { SEASON_SEC } from './seasons.js';

export const ACHIEVEMENTS = [];
// desc can be a function, so numbers follow the notation setting.
const ach = (id, name, desc, test, hidden = false) => ACHIEVEMENTS.push({ id, name, test, hidden, get desc() { return typeof desc === 'function' ? desc() : desc; } });

[[100, 'First Spores'], [1e4, 'Damp Patch'], [1e6, 'Mold Problem'], [1e9, 'Infestation'], [1e12, 'Fungal Empire'],
 [1e15, 'Spore Planet'], [1e18, 'Galactic Rot'], [1e21, 'Universal Mildew']]
  .forEach(([n, name]) => ach(`e${n}`, name, () => `Earn ${fmt(n)} spores in total.`, s => s.lifetimeEarned >= n));
[[1, 'Poke'], [100, 'Tapper'], [1000, 'Drummer'], [1e4, 'Woodpecker']]
  .forEach(([n, name]) => ach(`k${n}`, name, () => `Tap the mushroom ${n > 1 ? fmt(n) + ' times' : 'once'}.`, s => s.clicks >= n));
[[10, 'Trickle'], [1e3, 'Stream'], [1e6, 'River'], [1e9, 'Flood'], [1e12, 'Deluge']]
  .forEach(([n, name]) => ach(`r${n}`, name, () => `Reach ${fmt(n)} spores/sec (before boosts).`, s => baseSps(s) >= n));
TIERS.forEach(t => [[1, 'First'], [50, 'Field of'], [100, 'Kingdom of']].forEach(([n, pre]) =>
  ach(`o${t.id}${n}`, `${pre} ${t.name}`, `Own ${n} ${t.name}.`, s => s.owned[t.id] >= n)));
[[1, 'Sporulation'], [5, 'Life Cycle'], [25, 'Eternal Return']]
  .forEach(([n, name]) => ach(`p${n}`, name, `Sporulate ${n} time${n > 1 ? 's' : ''}.`, s => s.prestiges >= n));
[[1, 'Shiny!'], [10, 'Glow Hunter'], [50, 'Lamplighter']]
  .forEach(([n, name]) => ach(`l${n}`, name, `Catch ${n} glowcap${n > 1 ? 's' : ''}.`, s => s.glowcaps >= n));
const mutationsOwned = s => MUTATIONS.filter(m => mutationOwned(s, m)).length;
[[1, 'mOne', 'Mutant', 'Own a mutation.'], [Math.ceil(MUTATIONS.length / 2), 'mHalf', 'Halfway Strange', null], [MUTATIONS.length, 'mAll', 'Fully Mutated', 'Own every mutation.']]
  .forEach(([n, id, name, desc]) => ach(id, name, desc || `Own ${n} mutations.`, s => mutationsOwned(s) >= n));
[[1, 'Into the Dark'], [3, 'Hollow Echo'], [5, 'Abyssal']]
  .forEach(([n, name]) => ach(`v${n}`, name, `Earn ${n} Spore${n > 1 ? 's' : ''} of the Void.`, s => s.voidSpores >= n));
ach('vFast', 'Quick Return', 'Complete a Void cycle in under 2 hours.', s => s.bestVoid > 0 && s.bestVoid < 7200);
ach('vBare', 'Empty-Handed', 'Return to the Void with no mutations bought.', s => s.bareVoid, true);
ach('sGlow', 'Four Lights', 'Catch a glowcap in every season.', s => s.glowSeasons === 15);
ach('sSpor', 'Turn of the Year', 'Sporulate in every season.', s => s.sporSeasons === 15);
ach('sYear', 'Full Circle', 'Stay in one run for a whole year (four seasons).', s => s.playTime - s.runPlay >= 4 * SEASON_SEC, true);
// Hidden feats: name and condition stay secret until unlocked.
ach('hAnswer', 'The Answer', 'Own exactly 42 Hyphae.', s => s.owned.hypha === 42, true);
ach('hNight', 'Night Shift', 'Tend the colony between 3 and 4 a.m.', () => new Date().getHours() === 3, true);
ach('hHands', 'Hands Off', () => `Earn ${fmt(1e6)} spores in one run without tapping.`, s => s.runEarned >= 1e6 && s.runClicks === 0, true);
ach('hBroke', 'Spent Spores', () => `Drop below 10 spores after earning ${fmt(1e6)} this run.`, s => s.spores < 10 && s.runEarned >= 1e6, true);
ach('hMiss', 'Let It Glow', 'Let a glowcap fade away.', s => s.glowMissed >= 1, true);
ach('hSampler', 'Sampler', 'Own exactly 1 of every producer.', s => TIERS.every(t => s.owned[t.id] === 1 || (t.void && !s.voidSpores)), true);
ach('hMin', 'Bare Minimum', 'Sporulate for exactly 1 Seed.', s => s.lastGain === 1, true);
ach('hDrum', 'Drum Roll', 'Tap 10 times within one second.', s => s.burstTaps >= 10, true);
ach('hRegular', 'Regular', 'Play on 7 days in a row.', s => s.dayStreak >= 7, true);

export const ACHIEVEMENT_IDS = new Set(ACHIEVEMENTS.map(a => a.id));

// Unlocks every feat whose condition now holds; returns the new ones.
export function checkAchievements(s) {
  const fresh = [];
  for (const a of ACHIEVEMENTS) if (!s.achievements[a.id] && a.test(s)) { s.achievements[a.id] = true; fresh.push(a); }
  return fresh;
}
