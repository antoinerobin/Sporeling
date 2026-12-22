import { test } from 'node:test';
import assert from 'node:assert';
import * as G from '../src/game/index.js';

test('hidden feats', () => {
  const s = G.newState(0);
  const hid = id => G.ACHIEVEMENTS.find(a => a.id === id);
  assert.strictEqual(G.ACHIEVEMENTS.filter(a => a.hidden).length, 10);
  s.owned.hypha = 42; assert(hid('hAnswer').test(s)); s.owned.hypha = 43; assert(!hid('hAnswer').test(s));
  s.runEarned = 1e6; s.spores = 5; assert(hid('hHands').test(s)); assert(hid('hBroke').test(s));
  G.click(s, 0); assert(!hid('hHands').test(s));
  s.seedEarned = 1e9; G.prestige(s, 0); assert.strictEqual(s.runClicks, 0);
  s.glowMissed = 1; assert(hid('hMiss').test(s));
  const t = G.newState(0);
  for (const x of G.TIERS) t.owned[x.id] = 1;
  assert(hid('hSampler').test(t));
  for (let i = 0; i < 10; i++) G.click(t, 1000 + i * 90);
  assert(hid('hDrum').test(t));
  const u = G.newState(0); for (let i = 0; i < 10; i++) G.click(u, i * 200); assert(!hid('hDrum').test(u));
  t.seedEarned = G.SEED_BASE; G.prestige(t, 0); assert(hid('hMin').test(t));
  for (let d = 1; d <= 7; d++) { G.markDay(t, new Date(2026, 0, d, 10)); G.markDay(t, new Date(2026, 0, d, 22)); }
  assert.strictEqual(t.dayStreak, 7); assert(hid('hRegular').test(t));
  G.markDay(t, new Date(2026, 0, 9)); assert.strictEqual(t.dayStreak, 1);
  G.markDay(t, new Date(2026, 0, 31)); G.markDay(t, new Date(2026, 1, 1)); assert.strictEqual(t.dayStreak, 2); // across a month end
  const back = G.restore(JSON.parse(JSON.stringify(t)), 0);
  assert(back.lastDay === t.lastDay && back.dayStreak === 2 && back.lastGain === 1 && back.burstTaps === 0);
});

test('mutation feats', () => {
  const s = G.newState(0), got = id => G.ACHIEVEMENTS.find(a => a.id === id).test(s);
  assert(!got('mOne')); s.roots = 1; assert(got('mOne') && !got('mHalf'));
  G.MUTATIONS.slice(0, 6).forEach(m => { s.mutations[m.id] = true; }); assert(got('mHalf') && !got('mAll'));
  G.MUTATIONS.forEach(m => { if (!m.repeatable) s.mutations[m.id] = true; }); assert(got('mAll'));
});

test('Void feats', () => {
  const s = G.newState(0), got = id => G.ACHIEVEMENTS.find(a => a.id === id).test(s);
  s.seedsTotal = 1000; s.mutations.hyperbloom = true;
  G.goVoid(s, 3 * 3600e3); // first cycle: 3 hours, with a mutation
  assert(got('v1') && !got('v3') && !got('vFast') && !got('vBare') && s.bestVoid === 3 * 3600 && s.voidStart === 3 * 3600e3);
  s.seedsTotal = s.seeds = 1e5; // 2 more Spores of the Void, no Seed spent, 1 hour later
  G.goVoid(s, 4 * 3600e3);
  assert(got('v3') && !got('v5') && got('vFast') && got('vBare') && s.bestVoid === 3600);
  const back = G.restore(JSON.parse(JSON.stringify(s)), 0);
  assert(back.bestVoid === 3600 && back.bareVoid && back.voidStart === s.voidStart);
});
