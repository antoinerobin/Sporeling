import { test } from 'node:test';
import assert from 'node:assert';
import * as G from '../src/game/index.js';

test('producer and upgrade autobuyers', () => {
  const s = G.newState(0);
  s.spores = 1e6; s.auto.tiers.hypha = true; s.auto.upgrades = true;
  assert(!G.autoBuy(s, 1, 0) && s.owned.hypha === 0); // locked without Spores of the Void
  s.voidSpores = 1;
  assert(G.autoBuy(s, 10, 0) && s.owned.hypha === 10 && s.owned.puffball === 0 && !Object.keys(s.upgrades).length);
  s.voidSpores = 2; s.runEarned = 1e6;
  G.autoBuy(s, 1, 10000);
  assert(s.upgrades.t0u0 && s.owned.hypha === 11);
  const n = Object.keys(s.upgrades).length; s.spores = 1e9;
  G.autoBuy(s, 1, 11000); assert.strictEqual(Object.keys(s.upgrades).length, n); // upgrades only every few seconds
  G.autoBuy(s, 1, 10000 + G.UPGRADE_AUTO_MS); assert(Object.keys(s.upgrades).length > n);
});

test('auto-sporulate', () => {
  const s = G.newState(0);
  s.seedsTotal = 10; s.seedEarned = G.nextSeedAt(s) * 50; // plenty pending
  s.auto.sporulate = 'seeds'; s.auto.seedsX = 1;
  assert(G.seedsPending(s) >= 10 && !G.autoSporulateDue(s, 0)); // locked
  s.voidSpores = 3;
  const pending = G.seedsPending(s);
  assert(G.autoSporulateDue(s, 0));
  s.auto.seedsX = pending / 10 + 1; assert(!G.autoSporulateDue(s, 0));
  s.auto.sporulate = 'time'; s.auto.minutes = 30;
  assert(!G.autoSporulateDue(s, 29 * 60000) && G.autoSporulateDue(s, 30 * 60000));
  s.challenge = 'still'; assert(!G.autoSporulateDue(s, 30 * 60000)); // never ends a challenge
  s.challenge = ''; s.auto.sporulate = 'off'; assert(!G.autoSporulateDue(s, 30 * 60000));
});

test('automation settings survive a save and are sanitised', () => {
  const s = G.newState(0);
  s.auto = { tiers: { hypha: true, bogus: true }, upgrades: true, sporulate: 'time', seedsX: 1e9, minutes: 45 };
  const back = G.restore(JSON.parse(JSON.stringify(s)), 0);
  assert.deepStrictEqual(back.auto, { tiers: { hypha: true }, upgrades: true, sporulate: 'time', seedsX: G.SEEDS_X[1], minutes: 45 });
  const bad = G.restore({ ...JSON.parse(JSON.stringify(s)), auto: { sporulate: 'always', seedsX: -1, upgrades: 'yes' } }, 0);
  assert.deepStrictEqual(bad.auto, G.newState(0).auto);
});
