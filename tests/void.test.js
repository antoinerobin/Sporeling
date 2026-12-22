import { test } from 'node:test';
import assert from 'node:assert';
import * as G from '../src/game/index.js';

test('the Void: second prestige layer', () => {
  const s = G.newState(0); s.seedsTotal = 999; s.seeds = 50;
  assert(!G.voidUnlocked(s) && G.voidPending(s) === 0 && G.nextVoidAt(s) === 1000 && G.goVoid(s, 0) === 0);
  s.seedsTotal = 12000; s.mutations.hyperbloom = true; s.roots = 3; s.owned.hypha = 9; s.seedEarned = s.lifetimeEarned = 5e20;
  assert(G.voidUnlocked(s) && G.voidPending(s) === 2 && G.nextVoidAt(s) === 1e5);
  const m0 = G.globalMult(G.newState(0));
  assert.strictEqual(G.goVoid(s, 7), 2);
  assert(s.voidSpores === 2 && s.voids === 1 && s.seeds === 0 && s.seedsTotal === 0 && !s.mutations.hyperbloom && s.roots === 0);
  assert(s.owned.hypha === 0 && s.runStart === 7 && s.seedEarned === 0 && s.lifetimeEarned === 5e20);
  assert(G.voidUnlocked(s) && G.voidPending(s) === 0 && G.nextVoidAt(s) === 1e5); // need 100 K Seeds for the 3rd
  assert.strictEqual(G.globalMult(s) / m0, 4);
  // Seeds count from the Void reset, ×2 with 2 Spores of the Void
  assert.strictEqual(G.seedsPending(s), 0);
  G.earn(s, G.SEED_BASE); assert.strictEqual(G.seedsPending(s), 2); // not lost in 5e20 lifetime spores
  assert(Math.abs(G.nextSeedAt(s) / (Math.pow(1.5, 1 / G.SEED_EXP) * G.SEED_BASE) - 1) < 1e-12);
  const back = G.restore(JSON.parse(JSON.stringify(s)), 0);
  assert(back.voidSpores === 2 && back.voids === 1 && back.seedEarned === G.SEED_BASE);
});
