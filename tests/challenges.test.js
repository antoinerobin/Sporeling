import { test } from 'node:test';
import assert from 'node:assert';
import * as G from '../src/game/index.js';

// A state with challenges unlocked, some producers and upgrades, and Seeds pending.
function ready() {
  const s = G.newState(0);
  s.prestiges = G.CHALLENGES_AT; s.owned.hypha = 50; s.upgrades.c0 = true; s.mutations.autotap = true;
  s.seedEarned = 2 * G.SEED_BASE;
  return s;
}

test('challenges unlock after enough sporulations, and can be redone for the next tier', () => {
  const s = ready(); s.prestiges--;
  assert.strictEqual(G.startChallenge(s, 'thin', 0), -1);
  s.prestiges++;
  assert.strictEqual(G.startChallenge(s, 'nope', 0), -1);
  assert.strictEqual(G.startChallenge(s, 'thin', 0), 1, 'starting sporulates for the pending Seed');
  assert.strictEqual(s.challenge, 'thin');
  assert.strictEqual(s.owned.hypha, 0);
  assert.strictEqual(G.startChallenge(s, 'thin', 0), -1, 'already in it');
  s.challengesDone.still = 5;
  assert(G.canStartChallenge(s, 'still'), 'even at the last tier, for the record');
  assert.strictEqual(G.startChallenge(s, 'bare', 0), 0, 'with no Seeds pending it just restarts the run');
  assert.strictEqual(s.challenge, 'bare');
});

test('any new run ends the challenge; abandoning lifts it with no reward', () => {
  const s = ready(); G.startChallenge(s, 'thin', 0);
  G.abandonChallenge(s);
  assert.strictEqual(s.challenge, '');
  assert.deepStrictEqual(s.challengesDone, {});
  G.startChallenge(s, 'thin', 0); s.seedEarned = 1e3 * G.SEED_BASE;
  G.prestige(s, 0);
  assert.strictEqual(s.challenge, '');
});

test('Hands Tied: taps buy the first producer, then do nothing; no Twitching Cap; No-Hands speeds it up', () => {
  const s = ready(); G.startChallenge(s, 'still', 0);
  assert.strictEqual(G.click(s, 0), 1, 'with no producers a tap still counts');
  s.owned.hypha = 1;
  assert.strictEqual(G.click(s, 0), 0);
  assert.strictEqual(G.autotapPerSec(s), 0);
  G.abandonChallenge(s);
  assert.strictEqual(G.autotapPerSec(s), 2);
  s.challengesDone.still = 1;
  assert.strictEqual(G.autotapPerSec(s), 4);
  s.challengesDone.still = 5;
  assert.strictEqual(G.autotapPerSec(s), 8);
  s.mutations = {};
  assert.strictEqual(G.autotapPerSec(s), 0, 'No-Hands needs Twitching Cap');
});

test('Bare Hyphae: no upgrades, Muscle Memory included; Lean Growth halves prices', () => {
  const s = ready(); s.mutations.memory = true; s.runEarned = 1e12; s.spores = 1e12;
  G.startChallenge(s, 'bare', 0);
  assert.deepStrictEqual(s.upgrades, {});
  s.runEarned = 1e12; s.spores = 1e12; s.owned.hypha = 100;
  assert.deepStrictEqual(G.availableUpgrades(s), []);
  assert.strictEqual(G.buyUpgrade(s, 'c0'), false);
  G.abandonChallenge(s);
  const u = G.UPGRADE_BY_ID.c0, full = G.upgradeCost(s, u);
  s.challengesDone.bare = 1;
  assert.strictEqual(G.upgradeCost(s, u), full / 2);
});

test('Thin Soil halves production; Rich Soil doubles it', () => {
  const s = ready(), base = G.globalMult(s);
  s.challenge = 'thin';
  assert.strictEqual(G.globalMult(s), base / 2);
  s.challenge = ''; s.challengesDone.thin = 1;
  assert.strictEqual(G.globalMult(s), base * 2);
  s.challengesDone.thin = 5;
  assert.strictEqual(G.globalMult(s), base * 3);
});

test('reaching the goal completes the challenge, lifts the handicap and survives the Void', () => {
  const s = ready(); G.startChallenge(s, 'thin', 0);
  s.runEarned = G.CHALLENGE_BY_ID.thin.goal * 0.99;
  assert.strictEqual(G.checkChallenge(s, 0), null);
  s.runEarned = G.CHALLENGE_BY_ID.thin.goal;
  assert.strictEqual(G.checkChallenge(s, 0).c.id, 'thin');
  assert.strictEqual(s.challenge, '');
  assert.deepStrictEqual(s.challengesDone, { thin: 1 });
  s.seedsTotal = G.VOID_SEEDS;
  G.goVoid(s, 0);
  assert.deepStrictEqual(s.challengesDone, { thin: 1 });
});

test('restore keeps known challenges only', () => {
  const s = G.restore({ ...G.newState(0), challenge: 'bare', challengesDone: { thin: 2.5, bare: 9, still: 'x', wild: 3, toString: 1, x: 1 },
    records: { 'thin:2': { sec: 60, at: 5 }, 'thin:6': { sec: 1, at: 1 }, 'still+bare': { sec: 'x' }, 'wild:1': null, toString: {} } }, 0);
  assert.strictEqual(s.challenge, 'bare');
  assert.deepStrictEqual(s.challengesDone, { thin: 2, bare: 5, wild: 1 });
  assert.deepStrictEqual(s.records, { 'thin:2': { sec: 60, at: 5 }, 'still+bare': { sec: 0, at: 0 } });
  assert.strictEqual(G.restore({ ...G.newState(0), challenge: 'constructor' }, 0).challenge, '');
  const v7 = G.restore({ ...G.newState(0), version: 7, challenge: 'dark', challengesDone: { thin: true, pure: true, dark: false } }, 0);
  assert.deepStrictEqual(v7.challengesDone, { thin: 1, pure: 1 }, 'v7 saves had one flag each');
  assert.strictEqual(v7.challenge, 'dark');
  const old = G.restore({ owned: {}, lifetimeEarned: 0 }, 0);
  assert.strictEqual(old.challenge, '');
  assert.deepStrictEqual(old.challengesDone, {});
});

// A state with Void challenges unlocked, 10 K Seeds earned and nothing pending.
function voidReady() {
  const s = ready(); s.voidSpores = 2; s.voids = 2; s.seedsTotal = s.seeds = 1e4;
  s.mutations = { headstart: true, dormancy: true, hyperbloom: true };
  return s;
}

test('Void challenges: unlock at 2, start a new cycle, survive sporulating, end on a return to the Void', () => {
  const s = voidReady(); s.voidSpores = 1;
  assert.strictEqual(G.startChallenge(s, 'dark', 0), -1);
  s.voidSpores = 2;
  assert.strictEqual(G.startChallenge(s, 'dark', 5), 0, 'starts with no Spore of the Void pending');
  assert(s.challenge === 'dark' && s.seedsTotal === 0 && s.voidStart === 5 && s.voids === 2 && !s.voidRuns.length && s.mutations.headstart);
  assert.strictEqual(G.startChallenge(s, 'thin', 0), -1, 'no run challenge inside a Void challenge');
  s.seedEarned = 1e3 * G.SEED_BASE; assert(G.prestige(s, 0) > 0); assert.strictEqual(s.challenge, 'dark');
  G.resetMutations(s, 0); assert.strictEqual(s.challenge, 'dark');
  s.runEarned = 1e40; assert.strictEqual(G.checkChallenge(s, 0), null, 'the goal is Seeds, not spores');
  s.seedsTotal = G.CHALLENGE_BY_ID.dark.goal;
  assert.strictEqual(G.restore(JSON.parse(JSON.stringify(s)), 0).challenge, 'dark');
  assert.strictEqual(G.checkChallenge(s, 0).c.id, 'dark');
  assert(s.challengesDone.dark && s.challenge === '' && G.ACHIEVEMENTS.find(a => a.id === 'vdark').test(s));
  s.seedsTotal = 1e5; assert.strictEqual(G.startChallenge(s, 'pure', 0), 1, 'pending Spores of the Void are gained');
  s.seedsTotal = 1e6; G.goVoid(s, 0); assert(s.challenge === '' && !s.challengesDone.pure);
});

test('Unaltered: no mutations at all; Fertile Void doubles Seeds', () => {
  const s = voidReady(); s.roots = 5; s.voidSpores = 4; G.startChallenge(s, 'pure', 0);
  s.seeds = 1e4;
  assert(!Object.keys(s.mutations).length && s.roots === 0 && !G.buyMutation(s, 'headstart') && s.seeds === 1e4);
  G.abandonChallenge(s); assert(G.buyMutation(s, 'headstart'));
  const m = G.seedMult(s); s.challengesDone.pure = 1; assert.strictEqual(G.seedMult(s), 2 * m);
});

test('Shallow Roots: only the first 7 producers, autobuyer included; Deep Memory ×3', () => {
  const s = voidReady(); G.startChallenge(s, 'shallow', 0);
  s.spores = s.runEarned = 1e20; G.TIERS.forEach(x => { s.auto.tiers[x.id] = true; });
  G.autoBuy(s, 1, 0);
  assert.deepStrictEqual(G.TIERS.map(x => s.owned[x.id] > 0), G.TIERS.map((x, i) => i < G.SHALLOW_TIERS));
  G.abandonChallenge(s); const m = G.globalMult(s); s.challengesDone.shallow = 1;
  assert(Math.abs(G.globalMult(s) / m - 3) < 1e-12);
});

test('Lightless: no glowcaps or feat bonus; Afterglow adds 1% per feat', () => {
  const s = voidReady(); assert(!G.glowcapsBlocked(s)); G.startChallenge(s, 'dark', 0);
  assert(G.glowcapsBlocked(s) && G.featBonus(s) === 0);
  G.abandonChallenge(s); s.challengesDone.dark = 1;
  assert.strictEqual(G.featBonus(s), 0.02); s.mutations.mycorrhiza = true; assert.strictEqual(G.featBonus(s), 0.03);
});

test('tiers: the goal grows ×1,000, the reward each time, up to the last', () => {
  const s = ready(), c = G.CHALLENGE_BY_ID.thin;
  for (let tier = 1; tier <= G.TIER_MAX; tier++) {
    G.startChallenge(s, 'thin', 0);
    assert(Math.abs(G.challengeGoal(s, c) / (c.goal * 1000 ** (tier - 1)) - 1) < 1e-9);
    s.runEarned = G.challengeGoal(s, c) * 1.001;
    const done = G.checkChallenge(s, 60e3);
    assert(done.tier === tier && done.first && !done.record);
    assert.strictEqual(G.rewardValue(s, 'thin'), 2 + 0.25 * (tier - 1));
  }
  G.startChallenge(s, 'thin', 0); s.runEarned = G.challengeGoal(s, c) * 1.001;
  const again = G.checkChallenge(s, 30e3);
  assert(again.tier === 5 && !again.first && again.record && s.challengesDone.thin === 5);
  const got = id => G.ACHIEVEMENTS.find(a => a.id === id).test(s);
  assert(got('cthin3') && got('cthin5') && !got('cstill3'));
});

test('records keep the fastest time of each tier, with its date', () => {
  const s = ready();
  const play = (from, to) => { s.challengesDone = {}; G.startChallenge(s, 'bare', from); s.runEarned = 1e11; return G.checkChallenge(s, to); };
  assert(!play(1e6, 1e6 + 90e3).record); assert.deepStrictEqual(s.records, { 'bare:1': { sec: 90, at: 1e6 + 90e3 } });
  assert(!play(2e6, 2e6 + 95e3).record); assert.strictEqual(s.records['bare:1'].sec, 90);
  assert(play(3e6, 3e6 + 80e3).record); assert.deepStrictEqual(s.records['bare:1'], { sec: 80, at: 3e6 + 80e3 });
  s.seedsTotal = G.VOID_SEEDS; G.goVoid(s, 0); s.voidSpores = 10; assert(G.panspermia(s, 0, 'earth') > 0);
  assert.strictEqual(G.restore(JSON.parse(JSON.stringify(s)), 0).records['bare:1'].sec, 80, 'kept through every reset');
});

test('pairs: both handicaps, ten times the higher goal, both rewards one tier up and 10% stronger, once', () => {
  const s = ready(), id = 'still+thin', c = G.CHALLENGE_BY_ID[id];
  s.challengesDone = { still: 1, thin: 2 };
  assert.strictEqual(G.startChallenge(s, id, 0), -1, 'needs every run challenge at tier 1');
  s.challengesDone.bare = 1;
  assert(G.startChallenge(s, id, 0) >= 0);
  s.owned.hypha = 1;
  assert(G.tapsBlocked(s) && G.autotapPerSec(s) === 0 && G.globalMult(s) === G.globalMult({ ...s, challenge: 'still' }) / 2);
  assert(Math.abs(G.challengeGoal(s, c) / 1e20 - 1) < 1e-9, '10 × max(1e17, 1e19)');
  s.runEarned = 1.01e20;
  assert.strictEqual(G.checkChallenge(s, 599e3).c, c);
  assert.deepStrictEqual(s.challengesDone, { still: 2, thin: 3, bare: 1, [id]: 1 });
  assert(Math.abs(G.rewardValue(s, 'thin') - 2.5 * 1.1) < 1e-9 && Math.abs(G.rewardValue(s, 'still') - 5 * 1.1) < 1e-9 && G.rewardValue(s, 'bare') === 2);
  assert(G.ACHIEVEMENTS.find(a => a.id === 'cPair').test(s));
  assert(G.canStartChallenge(s, id)); G.startChallenge(s, id, 0); s.runEarned = 1e60; assert(!G.checkChallenge(s, 0).first);
  assert(Math.abs(G.rewardValue(s, 'thin') - 2.75 * 1.1) < 1e-9, 'the bonus is given once');
});

test('Panspermia challenges: a whole world, no automation or no Void perks, a permanent star each', () => {
  const s = voidReady(); s.starTotal = 2; s.voidSpores = 19; s.seedsTotal = 0;
  assert.strictEqual(G.startChallenge(s, 'wild', 0), -1);
  s.starTotal = 3;
  assert(G.autoUnlocked(s, 'producers') && G.startChallenge(s, 'wild', 0, 'lush') > 0, 'a Panspermia for the pending Star Spores');
  assert(s.challenge === 'wild' && s.world === 'lush' && !G.autoUnlocked(s, 'producers') && !G.autoUnlocked(s, 'void'));
  assert(!G.canStartChallenge(s, 'thin') && !G.canStartChallenge(s, 'dark') && G.canStartChallenge(s, 'forgotten'));
  s.seedEarned = 1e3 * G.SEED_BASE; assert(G.prestige(s, 0) > 0); s.seedsTotal = 1e5; assert(G.goVoid(s, 0) > 0);
  assert.strictEqual(s.challenge, 'wild', 'sporulating and the Void go on with it');
  const growth = G.growth(s); s.voidSpores = 20;
  assert.strictEqual(G.checkChallenge(s, 0).c.id, 'wild');
  assert(Math.abs(growth - G.growth(s) - 0.01) < 1e-12 && G.autoUnlocked(s, 'producers'));
  s.voidSpores = 0; const { worlds } = s;
  assert(G.startChallenge(s, 'forgotten', 7) === 0 && s.worlds === worlds && s.worldStart === 7, 'nothing pending: the world starts over');
  assert(s.challengesDone.wild === 1, 'kept without Long Memory');
  s.voidSpores = 10; assert(!G.hasPerk(s, 'headstart') && G.autoUnlocked(s, 'producers'));
  G.abandonChallenge(s); const before = G.voidProduction(s); s.challengesDone.forgotten = 1; assert(G.voidProduction(s) > before);
});
