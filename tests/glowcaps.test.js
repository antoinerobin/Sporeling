import { test } from 'node:test';
import assert from 'node:assert';
import * as G from '../src/game/index.js';

test('glowcap buffs extend, never stack', () => {
  const s = G.newState(0);
  G.collectGlowcap(s, 0, () => 0); G.collectGlowcap(s, 20000, () => 0);
  assert.strictEqual(G.buffMult(s, 'prod', 25000), 7);
  assert.strictEqual(s.buffs[0].until, 50000);
});

test('rare glowcap effects', () => {
  const s = G.newState(0); s.owned.puffball = 3;
  assert.match(G.collectGlowcap(s, 0, () => 0.92).msg, /\+10 Puffball/); assert.strictEqual(s.owned.puffball, 13);
  s.spores = s.runEarned = 100; assert.strictEqual(G.upgradeCost(s, G.UPGRADE_BY_ID.c0), 100);
  G.collectGlowcap(s, 0, () => 0.95); assert.strictEqual(G.upgradeCost(s, G.UPGRADE_BY_ID.c0), 50);
  assert(G.buyUpgrade(s, 'c0') && s.spores === 50);
  G.tick(s, 31, 31000); assert.strictEqual(G.upgradeCost(s, G.UPGRADE_BY_ID.c1), 2000); // discount expired
  assert.strictEqual(G.collectGlowcap(s, 0, () => 0.99).chain, true);
});
