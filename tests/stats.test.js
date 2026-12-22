import { test } from 'node:test';
import assert from 'node:assert';
import * as G from '../src/game/index.js';

test('production history: one sample a minute, capped, reset on sporulate, sanitised on restore', () => {
  const s = G.newState(0); s.owned.hypha = 10;
  G.sampleHistory(s, 60000); G.sampleHistory(s, 90000); G.sampleHistory(s, 120000);
  assert.strictEqual(s.history.length, 2);
  for (let m = 3; m < 300; m++) G.sampleHistory(s, m * 60000);
  assert.strictEqual(s.history.length, 240);
  assert.deepStrictEqual(G.restore({ owned: {}, lifetimeEarned: 0, history: [1, 'x', -2, 3] }, 0).history, [1, 0, 0, 3]);
  s.seedEarned = G.SEED_BASE; G.prestige(s, 0); assert.strictEqual(s.history.length, 0);
});

test('run history: last 10 sporulations, survives a save round-trip', () => {
  const s = G.newState(0);
  for (let k = 1; k <= 12; k++) { s.seedEarned = Math.pow(k, 1 / G.SEED_EXP) * G.SEED_BASE * 1.001; G.prestige(s, k * 3600e3); }
  assert(s.runs.length === 10 && s.runs[9].seeds === 1 && s.runs.every(r => r.sec === 3600) && s.prestiges === 12);
  const back = G.restore(JSON.parse(JSON.stringify({ ...s, runs: [...s.runs, null, { sec: -1, seeds: 'x' }] })), 0);
  assert(back.runs.length === 9 && back.runs[8].sec === 0 && back.runs[8].seeds === 0); // null dropped, junk zeroed
});
