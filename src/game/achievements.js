// Feats: +1% production each (+2% with Mycorrhiza), kept forever. Ids are stored in saves.
// The first letter of an id is its group in the Feats tab (see src/ui/feats.js).
import { TIERS } from './tiers.js';
import { MUTATIONS, mutationOwned } from './mutations.js';
import { baseSps } from './production.js';
import { costOf } from './producers.js';
import { fmt } from './format.js';
import { SEASON_SEC } from './seasons.js';
import { t, tn } from './i18n.js';
import { WORLDS, MASTERY_AT } from './worlds.js';
import { CHALLENGES, PAIRS, challengeTier } from './challenge-list.js';
import { SYMBIONTS, symbiontLevel, symbiontActive } from './symbionts.js';

export const ACHIEVEMENTS = [];
// name and desc are English text (translated on read) or functions, for composed text and numbers that follow
// the notation setting.
const tr = v => (typeof v === 'function' ? v() : t(v));
// progress(s), for feats paid in spores: { left: spores still to earn, have, need }, or null if it can't be done yet.
const ach = (id, name, desc, test, hidden = false, progress = null) => ACHIEVEMENTS.push({ id, test, hidden, progress, get name() { return tr(name); }, get desc() { return tr(desc); } });

[[100, 'First Spores'], [1e4, 'Damp Patch'], [1e6, 'Mold Problem'], [1e9, 'Infestation'], [1e12, 'Fungal Empire'],
 [1e15, 'Spore Planet'], [1e18, 'Galactic Rot'], [1e21, 'Universal Mildew'],
 [1e24, 'Multiverse Musk'], [1e27, 'Beyond Counting'], [1e30, 'All There Is']]
  .forEach(([n, name]) => ach(`e${n}`, name, () => t('Earn {n} spores in total.', { n: fmt(n) }), s => s.lifetimeEarned >= n, false, s => ({ left: n - s.lifetimeEarned, have: s.lifetimeEarned, need: n })));
[[1, 'Poke'], [100, 'Tapper'], [1000, 'Drummer'], [1e4, 'Woodpecker']]
  .forEach(([n, name]) => ach(`k${n}`, name, () => (n > 1 ? t('Tap the mushroom {n} times.', { n: fmt(n) }) : t('Tap the mushroom once.')), s => s.clicks >= n));
[[10, 'Trickle'], [1e3, 'Stream'], [1e6, 'River'], [1e9, 'Flood'], [1e12, 'Deluge']]
  .forEach(([n, name]) => ach(`r${n}`, name, () => t('Reach {n} spores/sec (before boosts).', { n: fmt(n) }), s => baseSps(s) >= n));
TIERS.forEach((p, i) => [[1, 'First {tier}'], [50, 'Field of {tier}'], [100, 'Kingdom of {tier}'], [150, 'Empire of {tier}'], [200, 'Eternity of {tier}']].forEach(([n, name]) =>
  ach(`o${p.id}${n}`, () => t(name, { tier: p.name }), () => t('Own {n} {tier}.', { n, tier: p.name }), s => s.owned[p.id] >= n, false,
    s => (s.owned[p.id] ? { left: costOf(s, i, n - s.owned[p.id]) - s.spores, have: s.owned[p.id], need: n } : null))));
[[1, 'Sporulation'], [5, 'Life Cycle'], [25, 'Eternal Return']]
  .forEach(([n, name]) => ach(`p${n}`, name, () => tn(n, 'Sporulate {n} time.', 'Sporulate {n} times.', { n }), s => s.prestiges >= n));
[[1, 'Shiny!'], [10, 'Glow Hunter'], [50, 'Lamplighter']]
  .forEach(([n, name]) => ach(`l${n}`, name, () => tn(n, 'Catch {n} glowcap.', 'Catch {n} glowcaps.', { n }), s => s.glowcaps >= n));
const mutationsOwned = s => MUTATIONS.filter(m => mutationOwned(s, m)).length;
[[1, 'mOne', 'Mutant', 'Own a mutation.'], [Math.ceil(MUTATIONS.length / 2), 'mHalf', 'Halfway Strange', null], [MUTATIONS.length, 'mAll', 'Fully Mutated', 'Own every mutation.']]
  .forEach(([n, id, name, desc]) => ach(id, name, desc || (() => t('Own {n} mutations.', { n })), s => mutationsOwned(s) >= n));
[[1, 'Into the Dark'], [3, 'Hollow Echo'], [5, 'Abyssal'], [8, 'Event Horizon'], [10, 'Heart of the Void']]
  .forEach(([n, name]) => ach(`v${n}`, name, () => tn(n, 'Earn {n} Spore of the Void.', 'Earn {n} Spores of the Void.', { n }), s => s.voidSpores >= n));
ach('vFast', 'Quick Return', 'Complete a Void cycle in under 2 hours.', s => s.bestVoid > 0 && s.bestVoid < 7200);
ach('vHalf', 'Blink of the Void', 'Complete a Void cycle in under 30 minutes.', s => s.bestVoid > 0 && s.bestVoid < 1800);
CHALLENGES.filter(c => c.scope === 'void').forEach(c => ach(`v${c.id}`, () => c.reward, () => t('Complete the {name} challenge.', { name: c.name }), s => s.challengesDone[c.id]));
CHALLENGES.forEach(c => {
  if (c.scope === 'world') ach(`c${c.id}`, () => c.reward, () => t('Complete the {name} challenge.', { name: c.name }), s => s.challengesDone[c.id]);
  else for (const [n, numeral] of [[3, 'III'], [5, 'V']]) ach(`c${c.id}${n}`, () => `${c.reward} ${numeral}`, () => t('Reach tier {n} of the {name} challenge.', { n, name: c.name }), s => challengeTier(s, c.id) >= n);
});
ach('cPair', 'Two at Once', 'Complete a pair of challenges in under 10 minutes.', s => PAIRS.some(p => s.records[p.id]?.sec < 600), true);
ach('vBare', 'Empty-Handed', 'Return to the Void with no mutations bought.', s => s.bareVoid, true);
[[1, 'Panspermia'], [3, 'Star Gardener'], [10, 'Galactic Mycelium']]
  .forEach(([n, name]) => ach(`w${n}`, name, () => tn(n, 'Earn {n} Star Spore.', 'Earn {n} Star Spores.', { n }), s => s.starTotal >= n));
ach('wFast', 'One-Day World', 'Panspermia within 24 hours of reaching a world.', s => s.bestWorld > 0 && s.bestWorld < 86400);
WORLDS.forEach(w => ach(`wm${w.id}`, () => t('{world} mastered', { world: w.name }), () => t('Reach {n} Spores of the Void in one world: {world}.', { n: MASTERY_AT, world: w.name }), s => s.mastered[w.id]));
ach('wAll', 'Planetarium', 'Master every world.', s => WORLDS.every(w => s.mastered[w.id]));
ach('wBare', 'Hermit World', 'Master a world without any Void challenge reward.', s => s.bareMastery, true);
ach('sGlow', 'Four Lights', 'Catch a glowcap in every season.', s => s.glowSeasons === 15);
ach('sSpor', 'Turn of the Year', 'Sporulate in every season.', s => s.sporSeasons === 15);
ach('sYear', 'Full Circle', 'Stay in one run for a whole year (four seasons).', s => s.playTime - s.runPlay >= 4 * SEASON_SEC, true);
SYMBIONTS.forEach(c => [[10, 'Well-fed {symbiont}'], [25, 'Thriving {symbiont}']].forEach(([n, name]) =>
  ach(`y${c.id}${n}`, () => t(name, { symbiont: c.name }), () => t('Feed {symbiont} to level {n}.', { n, symbiont: c.name }), s => symbiontLevel(s, c.id) >= n)));
ach('yAll', 'Full House', 'Have all four symbionts active at once.', s => SYMBIONTS.every(c => symbiontActive(s, c.id)));
// Hidden feats: name and condition stay secret until unlocked.
ach('hAnswer', 'The Answer', 'Own exactly 42 Hyphae.', s => s.owned.hypha === 42, true);
ach('hNight', 'Night Shift', 'Tend the colony between 3 and 4 a.m.', () => new Date().getHours() === 3, true);
ach('hHands', 'Hands Off', () => t('Earn {n} spores in one run without tapping.', { n: fmt(1e6) }), s => s.runEarned >= 1e6 && s.runClicks === 0, true);
ach('hBroke', 'Spent Spores', () => t('Drop below 10 spores after earning {n} this run.', { n: fmt(1e6) }), s => s.spores < 10 && s.runEarned >= 1e6, true);
ach('hMiss', 'Let It Glow', 'Let a glowcap fade away.', s => s.glowMissed >= 1, true);
ach('hSampler', 'Sampler', 'Own exactly 1 of every producer.', s => TIERS.every(t => s.owned[t.id] === 1 || s.voidSpores < (t.void || 0)), true);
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
