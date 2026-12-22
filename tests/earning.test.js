import { test } from 'node:test';
import assert from 'node:assert';
import * as G from '../src/game/index.js';

test('offline gains, and the 30-second minimum', () => {
  const s = G.newState(0); s.owned.hypha = 10; s.playTime = G.SEASON_SEC; // summer: Hypha not boosted
  assert(Math.abs(G.applyOffline(s, 100).gain - 10 * G.TIERS[0].rate * 100 * 0.5) < 1e-9);
  assert.strictEqual(G.applyOffline(s, 10).gain, 0);
});

test('tick integrates exactly across a buff ending mid-span', () => {
  const s = G.newState(0); s.owned.hypha = 10; s.playTime = G.SEASON_SEC; s.buffs = [{ kind: 'prod', mult: 7, until: 10000, name: 'B' }];
  G.tick(s, 20, 20000);
  assert(Math.abs(s.spores - 3 * (10 * 7 + 10)) < 1e-9 && s.buffs.length === 0);
});
