import { test } from 'node:test';
import assert from 'node:assert';
import * as G from '../src/game/index.js';

test('buy all: cheapest first, stops when broke', () => {
  const s = G.newState(0); s.owned.hypha = 5; s.spores = s.runEarned = 150;
  assert.strictEqual(G.buyAllUpgrades(s), 1); // Firm Tap (100); Moist Hypha (120) is then too dear
  assert(s.upgrades.c0 && !s.upgrades.t0u0 && s.spores === 50);
  assert.strictEqual(G.buyAllUpgrades(s), 0);
});

test('synergy: +1% per source unit, unlocked at 25 boosted + 10 source', () => {
  const s = G.newState(0); s.owned.hypha = 25; s.owned.ring = 9;
  assert(!G.upgradeUnlocked(s, G.UPGRADE_BY_ID.y0));
  s.owned.ring = 10; s.spores = G.UPGRADE_BY_ID.y0.cost;
  const hyphaBefore = G.tierUnitRate(s, 0);
  assert(G.buyUpgrade(s, 'y0') && Math.abs(G.tierUnitRate(s, 0) / hyphaBefore - 1.1) < 1e-12);
});
