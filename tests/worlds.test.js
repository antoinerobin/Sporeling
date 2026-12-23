import { test } from 'node:test';
import assert from 'node:assert';
import * as G from '../src/game/index.js';

const near = (a, b) => assert(Math.abs(a / b - 1) < 1e-9, `${a} ≠ ${b}`);
const at = (world, set = {}) => Object.assign(G.newState(0), { world }, set);

test('choices: three different worlds, never Earth, drawn once per world and saved', () => {
  const s = G.newState(0), c = G.worldChoices(s, () => 0);
  assert.deepStrictEqual(c, ['humid', 'volcanic', 'frozen']);
  assert.strictEqual(G.worldChoices(s, () => 0.99), c);
  const save = JSON.parse(JSON.stringify(s));
  assert.deepStrictEqual(G.restore(save, 0).choices, c);
  for (const choices of [['earth', 'humid', 'lush'], ['humid', 'humid', 'lush'], ['humid'], 'abc', [1, 2, 3]]) assert.deepStrictEqual(G.restore({ ...save, choices }, 0).choices, []);
  assert.strictEqual(G.restore({ ...save, world: 'toString' }, 0).world, 'earth');
  s.mastered.humid = true; assert.strictEqual(G.autoWorld(s), 'volcanic');
  s.voidSpores = 10; assert(G.panspermia(s, 0, 'frozen') && s.world === 'frozen' && s.choices.length === 3);
  s.stars.lantern = true; s.voidSpores = 13; G.resetStars(s, 0); assert.strictEqual(s.world, 'frozen'); // the same kind of world
});

test('world traits', () => {
  const owned = { ...G.newState(0).owned, hypha: 10, mind: 10 }, earth = at('earth', { owned }), i = G.TIERS.findIndex(x => x.id === 'mind');
  const v = at('volcanic', { owned }); near(G.tierUnitRate(v, i), 3 * G.tierUnitRate(earth, i)); near(G.tierUnitRate(v, i - 1), 0.5 * G.tierUnitRate(earth, i - 1));
  const h = at('humid', { owned }); assert.strictEqual(G.glowDelayMs(h, () => 0), G.glowDelayMs(earth, () => 0) / 2); near(G.clickValue(h, 0), G.clickValue(earth, 0) / 2); near(G.baseClickValue(h), G.baseClickValue(earth) / 2);
  const f = at('frozen', { owned }); near(G.baseSps(f), 0.75 * G.baseSps(earth)); near(G.applyOffline(f, 600).gain, 2 * G.applyOffline(earth, 600).gain);
  const l = at('lush', { owned }); near(G.growth(l), 1.14); near(G.seedMult(l), 0.75); l.mutations.thrift = true; near(G.growth(l), 1.13);
});

test('mastery: at 8 Spores of the Void, a bonus in every world, kept through Panspermia', () => {
  const s = at('volcanic', { voidSpores: 7 }); assert.strictEqual(G.checkMastery(s), null);
  s.voidSpores = 8; s.challengesDone = { dark: true };
  assert(G.checkMastery(s).id === 'volcanic' && !s.bareMastery && G.checkMastery(s) === null);
  s.voidSpores = 10; G.panspermia(s, 0, 'lush'); s.voidSpores = 8; G.checkMastery(s); assert(s.bareMastery); // Panspermia took the reward
  assert.deepStrictEqual(G.restore(JSON.parse(JSON.stringify(s)), 0).mastered, { volcanic: true, lush: true });
  const got = id => G.ACHIEVEMENTS.find(a => a.id === id).test(s);
  assert(got('wmlush') && got('wBare') && !got('wmearth') && !got('wAll'));
  for (const w of G.WORLDS) s.mastered[w.id] = true; assert(got('wAll'));
  const a = at('earth'), b = at('earth', { mastered: s.mastered }); a.owned.mind = b.owned.mind = 1;
  near(G.baseSps(b), 1.25 * 1.5 * G.baseSps(a)); near(G.seedMult(b), 1.1); near(G.offlineEfficiency(b), 1.25 * G.offlineEfficiency(a)); near(G.glowDelayMs(b, () => 0), G.glowDelayMs(a, () => 0) / 1.2);
});

test('world glowcaps: 4% of the catches in their world only', () => {
  const catchIn = (world, roll = 0.03) => { const s = at(world); s.owned.hypha = 5; return [s, G.collectGlowcap(s, 0, () => roll)]; };
  assert.strictEqual(catchIn('humid')[1].more, 3);
  assert.strictEqual(catchIn('lush')[0].owned.hypha, 8); assert.strictEqual(catchIn('lush')[0].owned.puffball, 0);
  const f = catchIn('frozen')[0]; near(f.spores, G.offlineRate(f) * 3600);
  assert(!catchIn('earth')[1].more && catchIn('volcanic', 0.041)[0].freeUnits === 0);
});

test('Eruption: the next 10 producers are free, of kinds already owned', () => {
  const s = at('volcanic', { freeUnits: 10 }); s.owned.hypha = 5;
  assert(G.costOf(s, 0, 1) === 0 && G.costOf(s, 1, 1) > 0 && G.maxAffordable(s, 0) === 10 && G.maxAffordable(s, 1) === 0 && G.bestValueTier(s) === 0);
  assert(G.buyTier(s, 0, 1) === 1 && s.freeUnits === 9 && s.spores === 0);
  const paid = at('volcanic'); paid.owned.hypha = 15; near(G.costOf(s, 0, 10), G.costOf(paid, 0, 1)); // 9 free, 1 paid
  assert.strictEqual(G.buyTier(s, 0, 10), 0);
  s.spores = G.costOf(s, 0, 10); assert(G.maxAffordable(s, 0) === 10 && G.buyTier(s, 0, 'max') === 10 && s.freeUnits === 0 && s.owned.hypha === 16);
  assert.strictEqual(G.restore(JSON.parse(JSON.stringify({ ...s, freeUnits: 1e9 })), 0).freeUnits, 10);
  s.freeUnits = 5; G.newRun(s, 0); assert.strictEqual(s.freeUnits, 0);
});
