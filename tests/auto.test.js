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

test('auto-return to the Void', () => {
  const s = G.newState(0);
  s.voidSpores = 3; s.seedsTotal = 3e6; s.auto.void = 'spores';
  assert(G.voidPending(s) === 2 && !G.autoVoidDue(s, 0)); // locked until the 4th
  s.voidSpores = 4; assert(G.voidPending(s) === 1 && G.autoVoidDue(s, 0));
  s.auto.voidN = 2; assert(!G.autoVoidDue(s, 0));
  s.auto.void = 'time'; s.auto.hours = 2;
  assert(!G.autoVoidDue(s, 1.9 * 3600e3) && G.autoVoidDue(s, 2 * 3600e3));
  for (const id of ['still', 'dark']) { s.challenge = id; assert(!G.autoVoidDue(s, 9e9)); } // never ends a challenge
  s.challenge = ''; s.seedsTotal = 2.9e6; assert(!G.autoVoidDue(s, 9e9)); // nothing pending
  // Auto-sporulate does fire during a Void challenge, which it doesn't end.
  s.seedsTotal = 0; s.seedEarned = 1e12; s.auto.sporulate = 'seeds'; s.challenge = 'dark';
  assert(G.autoSporulateDue(s, 0));
});

test('automation settings survive a save and are sanitised', () => {
  const s = G.newState(0);
  s.auto = { tiers: { hypha: true, bogus: true }, upgrades: true, feed: 25, sporulate: 'time', seedsX: 1e9, minutes: 45, void: 'time', voidN: 2.5, hours: 1e9, star: 'stars', starN: 3.5, worldHours: 0.01 };
  const back = G.restore(JSON.parse(JSON.stringify(s)), 0);
  assert.deepStrictEqual(back.auto, { tiers: { hypha: true }, upgrades: true, feed: 25, sporulate: 'time', seedsX: G.SEEDS_X[1], minutes: 45, void: 'time', voidN: 2, hours: G.HOURS[1], star: 'stars', starN: 3, worldHours: G.HOURS[0] });
  const bad = G.restore({ ...JSON.parse(JSON.stringify(s)), auto: { sporulate: 'always', seedsX: -1, upgrades: 'yes', feed: 90, void: 'always', voidN: -1, hours: 'x', star: 1, starN: 'x', worldHours: -1 } }, 0);
  assert.deepStrictEqual(bad.auto, G.newState(0).auto);
});
