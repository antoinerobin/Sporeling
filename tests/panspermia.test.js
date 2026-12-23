import { test } from 'node:test';
import assert from 'node:assert';
import * as G from '../src/game/index.js';

test('Panspermia: third prestige layer', () => {
  const s = G.newState(0);
  s.voidSpores = 9; assert(!G.starsUnlocked(s) && G.starsPending(s) === 0 && G.nextStarAt(s) === 10 && G.panspermia(s, 0) === 0);
  s.voidSpores = 13; assert(G.starsPending(s) === 2 && G.nextStarAt(s) === 16);
  Object.assign(s, { seeds: 5, seedsTotal: 9e9, seedEarned: 1e20, lifetimeEarned: 1e20, roots: 4, voids: 12, worldCycles: 12, challenge: 'dark' });
  s.mutations = { hyperbloom: true, rootstock: true, memory: true }; s.upgrades = { c0: true }; s.owned.hypha = 100;
  s.challengesDone = { thin: true }; s.achievements = { k1: true }; s.auto.tiers.hypha = true;
  assert.strictEqual(G.panspermia(s, 7200e3), 2);
  assert(s.voidSpores === 0 && s.seeds === 0 && s.seedsTotal === 0 && s.seedEarned === 0 && s.roots === 0 && s.challenge === '' && s.owned.hypha < 100);
  assert(!Object.keys(s.mutations).length && !Object.keys(s.challengesDone).length && !s.upgrades.c0);
  assert(s.achievements.k1 && s.auto.tiers.hypha && s.lifetimeEarned === 1e20 && s.voids === 12);
  assert.deepStrictEqual(s.worldRuns, [{ sec: 7200, cycles: 12, spores: 13, gain: 2 }]);
  assert(s.starSpores === 2 && s.starTotal === 2 && s.worlds === 1 && s.worldCycles === 0 && s.worldStart === 7200e3 && s.bestWorld === 7200);
  // A total, like Seeds: the next world needs more. Each Star Spore: ×3 production unspent, +1 Spore of the Void per return.
  s.voidSpores = 13; assert(G.starsPending(s) === 0 && G.nextStarAt(s) === 16); s.voidSpores = 0;
  assert(Math.abs(G.globalMult(s) / G.globalMult({ ...s, starSpores: 0 }) - 9) < 1e-9);
  assert.strictEqual(G.voidGain(s), 0);
  s.seedsTotal = 1000; assert(G.voidPending(s) === 1 && G.goVoid(s, 0) === 3 && s.voidSpores === 3 && s.worldCycles === 1);
  const back = G.restore(JSON.parse(JSON.stringify(s)), 0);
  for (const k of ['starSpores', 'starTotal', 'worlds', 'worldCycles', 'worldStart', 'bestWorld']) assert.strictEqual(back[k], s[k], k);
  assert.deepStrictEqual(back.worldRuns, s.worldRuns);
});

test('the constellation', () => {
  const s = G.newState(0); s.starSpores = s.starTotal = 9;
  assert(!G.buyStar(s, 'ebb') && !G.buyStar(s, 'nope')); // needs Void Cradle
  assert(G.buyStar(s, 'cradle') && s.voidSpores === 3 && s.starSpores === 8 && !G.buyStar(s, 'cradle'));
  const at = G.nextVoidAt(s); assert(G.buyStar(s, 'ebb') && Math.abs(G.nextVoidAt(s) / at - 1 / 3) < 1e-12);
  const seeds = G.seedMult(s); assert(G.buyStar(s, 'sky') && G.buyStar(s, 'sky') && s.sky === 2 && s.starSpores === 1);
  assert(G.seedMult(s) === 9 * seeds && !G.buyStar(s, 'sky') && G.starRefund(s) === 8);
  assert(G.buyStar(s, 'memory')); s.challengesDone = { thin: true }; s.voidSpores = 40;
  assert(G.panspermia(s, 0) === 2 && s.challengesDone.thin && s.voidSpores === 3); // rewards kept, 3 to start with
  const back = G.restore(JSON.parse(JSON.stringify(s)), 0);
  assert.deepStrictEqual([back.stars, back.sky], [s.stars, 2]);
  const r = G.resetStars(s, 5);
  assert.deepStrictEqual(r, { refund: 9, gain: 0 });
  assert(s.starSpores === 11 && s.starTotal === 11 && !Object.keys(s.stars).length && s.sky === 0 && s.voidSpores === 0 && !s.challengesDone.thin && s.worldStart === 5 && s.worlds === 1);
  const g = G.newState(0), slow = G.glowDelayMs(g, () => 0); g.stars.lantern = true; assert.strictEqual(G.glowDelayMs(g, () => 0), slow / 2);
});

test('Panspermia milestones and auto-Panspermia', () => {
  const s = G.newState(0);
  assert(!G.autoUnlocked(s, 'producers')); s.starTotal = 1;
  assert(G.autoUnlocked(s, 'producers') && G.autoUnlocked(s, 'upgrades') && G.autoUnlocked(s, 'sporulate') && !G.autoUnlocked(s, 'void') && !G.hasPerk(s, 'moist'));
  s.starTotal = 2; assert(G.hasPerk(s, 'moist') && G.VOID_MILESTONES.filter(m => G.milestoneReached(s, m)).length === G.VOID_MILESTONES.length - 1);
  s.starTotal = 3; assert(G.autoUnlocked(s, 'void'));
  s.auto.star = 'stars'; s.voidSpores = 19; s.starTotal = 4; assert(G.starsPending(s) === 0);
  s.voidSpores = 40; assert(!G.autoStarDue(s, 0)); // locked until the 5th
  s.starTotal = 5; assert(G.starsPending(s) === 6 && G.autoStarDue(s, 0));
  s.auto.starN = 7; assert(!G.autoStarDue(s, 0));
  s.auto.star = 'time'; assert(!G.autoStarDue(s, 23 * 3600e3) && G.autoStarDue(s, 24 * 3600e3));
  s.challenge = 'dark'; assert(!G.autoStarDue(s, 9e9));
});
