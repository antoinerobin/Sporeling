import { test } from 'node:test';
import assert from 'node:assert';
import * as G from '../src/game/index.js';

test('late mutations', () => {
  const s = G.newState(0); s.owned.hypha = 57; s.owned.toadstool = 9; s.mutations.rootstock = s.mutations.headstart = true;
  s.seedEarned = G.SEED_BASE; G.prestige(s, 0);
  assert(s.owned.hypha === 10 && s.owned.puffball === 5 && s.owned.toadstool === 0); // 5 kept, raised to Spore Bank's 10
  s.owned.hypha = 200; s.seedEarned = 1e9; G.prestige(s, 0); assert.strictEqual(s.owned.hypha, 20);
  s.achievements = { e100: true }; const m1 = G.globalMult(s); s.mutations.mycorrhiza = true;
  assert(Math.abs(G.globalMult(s) / m1 - 1.02 / 1.01) < 1e-12);
  const o = G.newState(0); o.owned.hypha = 1; o.mutations.hibernate = true;
  assert.strictEqual(G.applyOffline(o, 1e6).seconds, 48 * 3600);
  o.mutations.glowbloom = true; G.collectGlowcap(o, 0, () => 0); assert.strictEqual(o.buffs[0].until, 60000);
});

test('Deep Roots: repeatable, +25%/level, price doubles', () => {
  const s = G.newState(0); s.seeds = 300; const m0 = G.globalMult(s);
  assert(G.buyMutation(s, 'roots') && G.buyMutation(s, 'roots') && !G.buyMutation(s, 'roots')); // 100 + 200, then 400 is too dear
  assert(s.roots === 2 && s.seeds === 0 && !s.mutations.roots && G.mutationCost(s, G.MUTATIONS.find(m => m.id === 'roots')) === 400);
  assert(Math.abs(G.globalMult(s) / m0 - 1.5625 / 31) < 1e-12); // 300 unspent Seeds (+3000%) traded for 1.25²
  const back = G.restore(JSON.parse(JSON.stringify({ ...s, mutations: { roots: true } })), 0);
  assert(back.roots === 2 && !back.mutations.roots);
});

test('reset mutations: full refund, then sporulate (or a plain restart with nothing pending)', () => {
  const s = G.newState(0); s.seeds = 1000;
  for (const id of ['headstart', 'thrift', 'roots', 'roots']) assert(G.buyMutation(s, id));
  assert.strictEqual(G.mutationRefund(s), 1 + 20 + 100 + 200);
  s.owned.toadstool = 3; s.seedEarned = G.SEED_BASE;
  assert.deepStrictEqual(G.resetMutations(s, 5), { refund: 321, gain: 1 });
  assert(s.seeds === 1001 && s.roots === 0 && !Object.keys(s.mutations).length && s.prestiges === 1);
  assert(s.owned.hypha === 0 && s.owned.toadstool === 0 && s.runStart === 5); // Spore Bank no longer applies
  s.owned.hypha = 4; G.buyMutation(s, 'dormancy');
  assert.deepStrictEqual(G.resetMutations(s, 9), { refund: 2, gain: 0 });
  assert(s.seeds === 1001 && s.owned.hypha === 0 && s.prestiges === 1 && s.runStart === 9);
});
