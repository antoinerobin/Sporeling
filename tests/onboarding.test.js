import { test } from 'node:test';
import assert from 'node:assert';
import * as G from '../src/game/index.js';

const back = s => G.restore(JSON.parse(JSON.stringify(s)), 0);
const shown = s => { G.settleHints(s); return G.HINTS.filter(h => G.hintShown(s, h)).map(h => h.id); };

test('hints: shown when a thing first appears, gone once used or dismissed', () => {
  const s = G.newState(0); assert.deepStrictEqual(shown(s), []);
  s.spores = s.runEarned = 12; assert.deepStrictEqual(shown(s), ['producer']);
  G.buyTier(s, 0, 1); assert.deepStrictEqual(shown(s), ['upgrade']);
  s.hints.upgrade = true; assert.deepStrictEqual(shown(s), []);
  s.owned.hypha = 0; s.spores = 12; assert.deepStrictEqual(shown(back(s)), []); // used hints stay away
  s.seedEarned = G.SEED_BASE; assert.deepStrictEqual(shown(s), ['sporulate']);
  s.settings.hints = false; assert.deepStrictEqual(shown(s), []); assert.strictEqual(back(s).settings.hints, false);
});

test('hints: a save from before them has those for what it already shows marked as seen', () => {
  const s = G.newState(0); s.prestiges = 6; s.seeds = 3; s.seedsTotal = 3; delete s.hints; delete s.settings.hints;
  const old = back(s); assert.deepStrictEqual(old.hints, { producer: true, upgrade: true, sporulate: true, mutations: true, challenges: true });
  old.seedsTotal = 1000; assert.deepStrictEqual(shown(old), ['void']); // still shown for what comes later
});

test('next goal: the closest by time', () => {
  const s = G.newState(0);
  assert(G.nextGoal(s, 0).kind === 'producer' && G.nextGoal(s, 0).sec === Infinity);
  s.owned.hypha = 49; s.spores = 0; s.runEarned = s.lifetimeEarned = 5e4; G.checkAchievements(s);
  let g = G.nextGoal(s, 0); assert(g.kind === 'producer' && g.tier === 1 && Math.abs(g.sec - 130 / G.totalRate(s, 0)) < 1e-9);
  s.owned.puffball = s.owned.toadstool = 1; G.checkAchievements(s);
  g = G.nextGoal(s, 0); assert(g.kind === 'feat' && g.have < g.need);
  const kinds = x => G.goals(x, 0).map(y => y.kind);
  assert.deepStrictEqual(kinds(s), ['producer', 'feat']);
  // One Seed pending, spending it on Spore Bank is possible: aim for Dormancy (2 Seeds).
  s.seedEarned = G.SEED_BASE; g = G.goals(s, 0).find(x => x.kind === 'mutation');
  assert(g.mutation.id === 'dormancy' && g.have === 1 && g.need === 2 && Math.abs(g.sec * G.totalRate(s, 0) / (G.nextSeedAt(s) - s.seedEarned) - 1) < 1e-9);
  s.seedsTotal = 500; s.voids = 1; s.voidSpores = 1; g = G.goals(s, 0).find(x => x.kind === 'void'); assert(g.at === 2 && g.need === 1e4);
  s.worlds = 1; s.starTotal = 1; s.voidSpores = 4; g = G.goals(s, 0).find(x => x.kind === 'star');
  assert(g.at === 13 && g.need === 1e6 * 3 ** 8); // the 12th, plus one for the Star Spore
  for (const x of G.TIERS) s.owned[x.id] = 1; assert(!kinds(s).includes('producer'));
});

test('skipping reset confirmations: only Sporulate by default, once auto-sporulate is unlocked', () => {
  const s = G.newState(0), all = x => ['sporulate', 'void', 'star'].map(k => G.skipsConfirm(x, k));
  assert.deepStrictEqual(all(s), [false, false, false]);
  s.voidSpores = 10; s.starTotal = 9; assert.deepStrictEqual(all(s), [true, false, false]);
  s.settings.skip = { sporulate: false, void: true, star: 'yes' }; assert.deepStrictEqual(all(back(s)), [false, true, false]);
});

test('upgrade list filters', () => {
  const s = G.newState(0), ids = f => G.listUpgrades(s, f).map(u => u.id), off = { bought: false, affordable: false, sort: 'price' };
  s.owned.hypha = 5; s.owned.puffball = 1; s.runEarned = 1e3; s.spores = 1300; s.upgrades.c0 = true;
  assert.deepStrictEqual(ids(off), ['t0u0', 't0u1', 't1u0', 'c1']);
  assert.deepStrictEqual(ids({ ...off, affordable: true }), ['t0u0', 't0u1', 't1u0']);
  assert.deepStrictEqual(ids({ ...off, bought: true, sort: 'producer' }), ['t0u0', 't0u1', 't1u0', 'c1', 'c0']);
  s.settings.upgrades = { bought: true, affordable: 'x', sort: 'producer' };
  assert.deepStrictEqual(back(s).settings.upgrades, { bought: true, affordable: false, sort: 'producer' });
});
