import { test } from 'node:test';
import assert from 'node:assert';
import * as G from '../src/game/index.js';

test('restore rejects garbage and sanitises fields', () => {
  assert.strictEqual(G.restore('garbage', 0), null);
  assert.strictEqual(G.restore([1, 2], 0), null);
  const r = G.restore({ lifetimeEarned: 0, spores: -5, owned: { hypha: 'x', bogus: 3 }, upgrades: { nope: true, t0u0: true } }, 0);
  assert(r.spores === 0 && r.owned.hypha === 0 && !('bogus' in r.owned) && r.upgrades.t0u0 && !r.upgrades.nope);
});

test('imported buffs are canonicalised', () => {
  let r2 = G.restore({ owned: {}, lifetimeEarned: 0, buffs: [{ kind: 'prod', mult: 1e-300, until: 9e15, name: 'x|y' }] }, 0);
  assert(r2.buffs.length === 1 && r2.buffs[0].mult === 7 && r2.buffs[0].until <= 45000 && G.BUFFS[r2.buffs[0].kind].name === 'Bioluminescence');
  r2 = G.restore({ owned: { hypha: 10 }, lifetimeEarned: 0, buffs: [{ kind: 'prod', until: 1e4 }, { kind: 'prod', until: 1e4 }] }, 0);
  assert.strictEqual(G.buffMult(r2, 'prod', 1), 7);
  assert.strictEqual(G.restore({ owned: {}, lifetimeEarned: 0, buffs: [{ kind: 'discount', until: 1e4 }] }, 0).buffs[0].mult, 0.5);
});

test('old saves are migrated', () => {
  assert.strictEqual(G.restore({ owned: {}, lifetimeEarned: 0, clicks: 7 }, 0).runClicks, 7); // v1
  assert.strictEqual(G.restore({ version: 2, owned: {}, lifetimeEarned: 0, clicks: 7 }, 0).runClicks, 0);
  assert.strictEqual(G.restore({ version: 2, owned: {}, lifetimeEarned: 5 }, 0).seedEarned, 5); // v2: no Void yet
  const v4 = G.restore({ version: 4, owned: {}, lifetimeEarned: 5, startTime: 7, voids: 3 }, 99); // v4: no Panspermia yet
  assert(v4.worldStart === 7 && v4.worldCycles === 3);
  assert.deepStrictEqual([0, 1].map(worlds => G.restore({ version: 5, owned: {}, lifetimeEarned: 5, worlds }, 0).mastered), [{}, { earth: true }]); // v5: no worlds yet
  assert.strictEqual(G.newState(0).version, G.SAVE_VERSION);
});

test('sound setting: off by default, kept in saves', () => {
  assert.strictEqual(G.newState(0).settings.sound, false);
  assert.strictEqual(G.restore({ owned: {}, lifetimeEarned: 0, settings: { sound: true } }, 0).settings.sound, true);
  assert.strictEqual(G.restore({ owned: {}, lifetimeEarned: 0, settings: { sound: 'yes' } }, 0).settings.sound, false);
});
