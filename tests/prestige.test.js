import { test } from 'node:test';
import assert from 'node:assert';
import * as G from '../src/game/index.js';

test('Seed formula and nextSeedAt', () => {
  const s = G.newState(0); s.seedEarned = Math.pow(2, 1 / G.SEED_EXP) * G.SEED_BASE;
  assert.strictEqual(G.seedsPending(s), 2);
  assert.strictEqual(G.prestige(s, 0), 2);
  assert.strictEqual(G.seedsPending(s), 0);
  assert(Math.abs(G.nextSeedAt(s) / G.SEED_BASE - Math.pow(3, 1 / G.SEED_EXP)) < 1e-6);
});
