import { test } from 'node:test';
import assert from 'node:assert';
import * as G from '../src/game/index.js';

test('costOf / maxAffordable are exact, buying with Max', () => {
  const s = G.newState(0);
  assert.strictEqual(G.costOf(s, 0, 1), 12);
  s.spores = 1e6;
  for (let i = 0; i < G.TIERS.length; i++) {
    const n = G.maxAffordable(s, i);
    assert(G.costOf(s, i, n) <= s.spores && (n === 0 || G.costOf(s, i, n + 1) > s.spores), 'maxAffordable exact');
  }
  const expectMax = G.maxAffordable(s, 0);
  assert.strictEqual(G.buyTier(s, 0, 'max'), expectMax);
  assert(s.spores >= 0 && G.maxAffordable(s, 0) === 0);
});

test('production gain and best value', () => {
  const s = G.newState(0); s.owned.hypha = 1;
  assert(Math.abs(G.purchaseGain(s, 0, 2) - 2 * G.tierUnitRate(s, 0)) < 1e-12 && s.owned.hypha === 1);
  s.owned.hypha = 25; s.owned.ring = 10; s.upgrades.y0 = true; // Fairy Rings also boost Hyphae
  assert(G.purchaseGain(s, 4, 1) > G.tierUnitRate(s, 4));
  const t = G.newState(0); t.owned.hypha = 20; t.owned.puffball = 1;
  assert.strictEqual(G.bestValueTier(t), 1); // Hyphae are pricey at 20 owned
});
