import { test } from 'node:test';
import assert from 'node:assert';
import * as G from '../src/game/index.js';

const back = s => G.restore(JSON.parse(JSON.stringify(s)), 0);
const near = (a, b) => assert(Math.abs(a / b - 1) < 1e-9, `${a} should be ${b}`);

test('symbionts: slots, feeding and swapping', () => {
  const s = G.newState(0); s.prestiges = 9;
  assert(!G.hostSymbiont(s, 'ants')); s.prestiges = 10;
  assert(G.hostSymbiont(s, 'ants') && G.hostSymbiont(s, 'oak') && !G.hostSymbiont(s, 'ants') && !G.hostSymbiont(s, 'nope') && !G.hostSymbiont(s, 'beetle')); // two slots
  s.spores = 1.1e10 + 5; assert(!G.feedSymbiont(s, 'beetle') && G.feedSymbiont(s, 'ants') && s.spores === 1e9 + 5 && s.symbionts.ants === 1);
  assert(G.feedCost(s, 'ants') === 1e11 && !G.feedSymbiont(s, 'ants'));
  s.larder = 9.9e10; s.spores = 2e9; assert(G.feedSymbiont(s, 'ants') && s.larder === 0 && s.spores === 1e9); // the larder first
  assert(!G.hostSymbiont(s, 'beetle', 'springtail') && G.hostSymbiont(s, 'beetle', 'ants'));
  assert.deepStrictEqual(s.symbionts, { oak: 0, beetle: 0 });
  s.voidSpores = 3; assert(G.symbiontSlots(s) === 3); s.stars.kinship = true; assert(G.symbiontSlots(s) === 4);
});

test('symbiont effects', () => {
  const s = G.newState(0), rng = () => 0; s.owned.hypha = 20;
  const was = [G.costOf(s, 0, 5), G.baseClickValue(s), G.glowDelayMs(s, rng), G.offlineRate(s)], sps = G.baseSps(s);
  s.symbionts = { springtail: 2, ants: 2, beetle: 10, oak: 5 };
  near(G.costOf(s, 0, 5), was[0] * 0.99 ** 2); near(G.baseClickValue(s), was[1] * 1.25 ** 2); near(G.clickValue(s, 0), was[1] * 1.25 ** 2);
  near(G.glowDelayMs(s, rng), was[2] / 1.5); near(G.offlineRate(s), was[3] * 1.5); assert.strictEqual(G.baseSps(s), sps);
  s.spores = G.costOf(s, 0, 7) * 1.0001; assert.strictEqual(G.maxAffordable(s, 0), 7);
});

test('symbiont levels last through sporulations, not through the Void or Panspermia', () => {
  const s = G.newState(0); s.prestiges = 10; s.voidSpores = 3; s.symbionts = { ants: 4, oak: 2, beetle: 1 }; s.larder = 7;
  s.seedEarned = 1e9; G.prestige(s, 0); assert(s.symbionts.ants === 4 && s.larder === 7);
  s.seedsTotal = 1e6; G.goVoid(s, 0); assert.deepStrictEqual([s.symbionts, s.larder], [{ ants: 0, oak: 0, beetle: 0 }, 0]);
  s.symbionts.ants = 9; s.voidSpores = 10; G.panspermia(s, 0, 'lush'); assert.deepStrictEqual(s.symbionts, { ants: 0, oak: 0 }); // the third slot is gone
});

test('auto-feed sets aside its share of income, and pays from that alone', () => {
  const s = G.newState(0); s.owned.mind = 1e5; s.symbionts = { ants: 1, oak: 0 }; s.auto.feed = 25;
  G.tick(s, 1, 1000); assert(s.larder === 0); // locked
  s.voidSpores = 2; s.spores = s.runEarned = 0; G.tick(s, 1, 2000);
  near(s.larder, s.runEarned / 4); near(s.spores, s.runEarned * 3 / 4);
  s.spores = 1e30; s.larder = 6e10; assert(G.autoBuy(s, 1, 0));
  assert.deepStrictEqual([s.symbionts, s.larder, s.spores], [{ ants: 1, oak: 1 }, 5e10, 1e30]); // the lowest level first
  assert(!G.autoBuy(s, 1, 0));
  s.auto.feed = 0; s.larder = 5; G.tick(s, 1, 3000); assert.strictEqual(s.larder, 5);
});

test('symbionts in saves', () => {
  const s = G.newState(0); s.prestiges = 12; s.symbionts = { ants: 3, oak: 1 }; s.larder = 42;
  assert.deepStrictEqual([back(s).symbionts, back(s).larder], [{ ants: 3, oak: 1 }, 42]);
  assert.deepStrictEqual(back({ ...s, symbionts: { nope: 2, ants: -1, oak: 1e9, beetle: 5 } }).symbionts, { ants: 0, oak: G.SYMBIONT_MAX }); // two slots
  for (const bad of ['x', null, 3]) assert.deepStrictEqual(back({ ...s, symbionts: bad }).symbionts, {});
  const { symbionts, larder, ...v6 } = s; const old = back({ ...v6, version: 6 });
  assert(old.larder === 0 && old.version === G.SAVE_VERSION && !Object.keys(old.symbionts).length);
});

test('symbiont feats', () => {
  const s = G.newState(0), got = id => G.ACHIEVEMENTS.find(a => a.id === id).test(s);
  s.symbionts = { ants: 10, oak: 25 }; assert(got('yants10') && !got('yants25') && got('yoak25') && !got('ybeetle10') && !got('yAll'));
  s.symbionts = { ants: 0, oak: 0, beetle: 0, springtail: 0 }; assert(got('yAll'));
});
