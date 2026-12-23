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

test('Void Rift: 2% once you own a Spore of the Void', () => {
  const s = G.newState(0); s.owned.hypha = 10;
  assert.match(G.collectGlowcap(s, 0, () => 0.01).msg, /Bioluminescence/); // no Spore of the Void: same table
  s.buffs = []; s.voidSpores = 3;
  const base = G.sps(s, 0);
  assert.match(G.collectGlowcap(s, 0, () => 0.01).msg, /Void Rift! Production ×4 for 60s/);
  assert.strictEqual(G.sps(s, 1000) / base, 4);
  assert.match(G.collectGlowcap(s, 0, () => 0.02).msg, /Bioluminescence/);
  assert.strictEqual(G.sps(s, 1000) / base, 28); // stacks with Bioluminescence
  assert.strictEqual(G.collectGlowcap(s, 0, () => 0.999).chain, true);
  s.buffs = []; s.voidSpores = 8;
  assert.match(G.collectGlowcap(s, 0, () => 0.039).msg, /Void Rift/); // twice as often from the 8th
  assert.match(G.collectGlowcap(s, 0, () => 0.04).msg, /Bioluminescence/);
  s.buffs = []; s.voidSpores = 3; G.collectGlowcap(s, 0, () => 0.01);
  const back = G.restore(JSON.parse(JSON.stringify(s)), 1000);
  assert.strictEqual(G.buffMult(back, 'rift', 1000), 4);
});
