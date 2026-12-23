import { test } from 'node:test';
import assert from 'node:assert';
import * as G from '../src/game/index.js';

test('the Void: second prestige layer', () => {
  const s = G.newState(0); s.seedsTotal = 999; s.seeds = 50;
  assert(!G.voidUnlocked(s) && G.voidPending(s) === 0 && G.nextVoidAt(s) === 1000 && G.goVoid(s, 0) === 0);
  s.seedsTotal = 12000; s.mutations.hyperbloom = true; s.roots = 3; s.owned.hypha = 9; s.seedEarned = s.lifetimeEarned = 5e20;
  assert(G.voidUnlocked(s) && G.voidPending(s) === 2 && G.nextVoidAt(s) === 1e5);
  const m0 = G.globalMult(G.newState(0));
  assert.strictEqual(G.goVoid(s, 7), 2);
  assert(s.voidSpores === 2 && s.voids === 1 && s.seeds === 0 && s.seedsTotal === 0 && !s.mutations.hyperbloom && s.roots === 0);
  assert(s.owned.hypha === 0 && s.runStart === 7 && s.seedEarned === 0 && s.lifetimeEarned === 5e20);
  assert(G.voidUnlocked(s) && G.voidPending(s) === 0 && G.nextVoidAt(s) === 1e5); // need 100 K Seeds for the 3rd
  assert.strictEqual(G.globalMult(s) / m0, 4);
  // Seeds count from the Void reset, ×2 with 2 Spores of the Void
  assert.strictEqual(G.seedsPending(s), 0);
  G.earn(s, G.SEED_BASE); assert.strictEqual(G.seedsPending(s), 2); // not lost in 5e20 lifetime spores
  assert(Math.abs(G.nextSeedAt(s) / (Math.pow(1.5, 1 / G.SEED_EXP) * G.SEED_BASE) - 1) < 1e-12);
  const back = G.restore(JSON.parse(JSON.stringify(s)), 0);
  assert(back.voidSpores === 2 && back.voids === 1 && back.seedEarned === G.SEED_BASE);
});

test('Void milestones: kept mutations, Deep Roots and a head start', () => {
  const s = G.newState(0); s.seedsTotal = 1000; s.mutations = { headstart: true, dormancy: true, hyperbloom: true }; s.roots = 30;
  G.goVoid(s, 0); // 1 Spore of the Void: nothing kept yet
  assert(!Object.keys(s.mutations).length && s.roots === 0);
  s.seedsTotal = 1e4; s.mutations = { headstart: true, dormancy: true, hyperbloom: true }; s.roots = 30;
  G.goVoid(s, 0); // 2: Spore Bank and Dormancy kept
  assert.deepStrictEqual(s.mutations, { headstart: true, dormancy: true });
  assert(s.roots === 0 && s.owned.hypha === 10 && s.spores === 0);
  s.voidSpores = 3; s.seedsTotal = 1e6; s.roots = 30;
  G.goVoid(s, 0); // 4: 10% of Deep Roots, and every run starts with 1 Seed's worth of producers
  assert(s.roots === 3 && s.spores < G.SEED_BASE / 10 && s.owned.hypha > 10 && G.TIERS.filter(t => s.owned[t.id]).length >= 4);
  assert(G.VOID_MILESTONES.length === 11 && G.VOID_MILESTONES.every((m, i, a) => !i || a[i - 1].at <= m.at));
});

test('Void cycles in run history', () => {
  const s = G.newState(0);
  s.seedEarned = G.SEED_BASE; G.prestige(s, 0); G.prestige(s, 0); s.seedEarned *= 1e10; G.prestige(s, 0);
  s.seedsTotal = 2000; G.goVoid(s, 3600e3);
  assert.deepStrictEqual(s.voidRuns, [{ sec: 3600, runs: 2, seeds: 2000, gain: 1 }]);
  assert.strictEqual(s.cycleRuns, 0);
  const back = G.restore(JSON.parse(JSON.stringify({ ...s, voidRuns: [...s.voidRuns, null, { sec: 'x' }] })), 0);
  assert.deepStrictEqual(back.voidRuns, [...s.voidRuns, { sec: 0, runs: 0, seeds: 0, gain: 0 }]);
  assert.strictEqual(G.restore({ owned: {}, lifetimeEarned: 0, version: 3, prestiges: 7 }, 0).cycleRuns, 7); // migrated
});

test('later Void milestones: more kept mutations, Moist upgrades, 25% of Deep Roots', () => {
  const s = G.newState(0), all = () => ({ headstart: true, dormancy: true, memory: true, thrift: true, vigor: true });
  s.voidSpores = 4; s.seedsTotal = 3e6; s.mutations = all(); G.goVoid(s, 0);
  assert.deepStrictEqual(s.mutations, { headstart: true, dormancy: true, memory: true, thrift: true });
  assert(!s.upgrades.t0u0);
  s.seedsTotal = 9e6; G.goVoid(s, 0); assert.strictEqual(s.voidSpores, 6);
  assert(G.TIERS.every((x, i) => s.upgrades[`t${i}u0`]) && Object.keys(s.upgrades).length === G.TIERS.length);
  s.voidSpores = 9; s.seedsTotal = 1e6 * 3 ** 6; s.roots = 30; G.goVoid(s, 0);
  assert(s.voidSpores === 10 && s.roots === 7);
});

test('the Spore of the Void curve: ×10 Seeds up to the 4th, then ×3; production ×2 each, ×4 from the 6th', () => {
  const s = G.newState(0), at = [1e3, 1e4, 1e5, 1e6, 3e6, 9e6, 2.7e7, 8.1e7];
  at.forEach((n, i) => {
    s.voidSpores = i; s.seedsTotal = n - 1; assert(G.voidPending(s) === 0 && G.nextVoidAt(s) === n);
    s.seedsTotal = n; assert.strictEqual(G.voidPending(s), 1);
  });
  assert.deepStrictEqual([0, 1, 5, 6, 8].map(G.voidMult), [1, 2, 32, 128, 2048]);
});

test('Void producers appear with their Spore of the Void', () => {
  for (const [id, need] of [['abyss', 1], ['eclipse', 3], ['mother', 5]]) {
    const s = G.newState(0), i = G.TIERS.findIndex(x => x.id === id);
    s.owned[G.TIERS[i - 1].id] = 1; s.runEarned = s.spores = 1e30; s.voidSpores = need - 1;
    assert(G.tierLocked(s, i) && !G.tierVisible(s, i) && G.buyTier(s, i, 1) === 0);
    s.voidSpores = need; assert(G.tierVisible(s, i) && G.buyTier(s, i, 1) === 1);
    assert(G.UPGRADE_BY_ID[`y${i - 4}`].src === i); // its synergy
  }
});
