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

test('challenges unlock after enough sporulations, and only once each', () => {
  const s = ready(); s.prestiges--;
  assert.strictEqual(G.startChallenge(s, 'thin', 0), -1);
  s.prestiges++;
  assert.strictEqual(G.startChallenge(s, 'nope', 0), -1);
  assert.strictEqual(G.startChallenge(s, 'thin', 0), 1, 'starting sporulates for the pending Seed');
  assert.strictEqual(s.challenge, 'thin');
  assert.strictEqual(s.owned.hypha, 0);
  s.challengesDone.still = true;
  assert.strictEqual(G.startChallenge(s, 'still', 0), -1, 'a completed challenge cannot be redone');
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

test('Hands Tied: taps buy the first producer, then do nothing; no Twitching Cap; No-Hands doubles it', () => {
  const s = ready(); G.startChallenge(s, 'still', 0);
  assert.strictEqual(G.click(s, 0), 1, 'with no producers a tap still counts');
  s.owned.hypha = 1;
  assert.strictEqual(G.click(s, 0), 0);
  assert.strictEqual(G.autotapPerSec(s), 0);
  G.abandonChallenge(s);
  assert.strictEqual(G.autotapPerSec(s), 2);
  s.challengesDone.still = true;
  assert.strictEqual(G.autotapPerSec(s), 4);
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
  s.challengesDone.bare = true;
  assert.strictEqual(G.upgradeCost(s, u), full / 2);
});

test('Thin Soil halves production; Rich Soil doubles it', () => {
  const s = ready(), base = G.globalMult(s);
  s.challenge = 'thin';
  assert.strictEqual(G.globalMult(s), base / 2);
  s.challenge = ''; s.challengesDone.thin = true;
  assert.strictEqual(G.globalMult(s), base * 2);
});

test('reaching the goal completes the challenge, lifts the handicap and survives the Void', () => {
  const s = ready(); G.startChallenge(s, 'thin', 0);
  s.runEarned = G.CHALLENGE_BY_ID.thin.goal * 0.99;
  assert.strictEqual(G.checkChallenge(s), null);
  s.runEarned = G.CHALLENGE_BY_ID.thin.goal;
  assert.strictEqual(G.checkChallenge(s).id, 'thin');
  assert.strictEqual(s.challenge, '');
  assert.deepStrictEqual(s.challengesDone, { thin: true });
  s.seedsTotal = G.VOID_SEEDS;
  G.goVoid(s, 0);
  assert.deepStrictEqual(s.challengesDone, { thin: true });
});

test('restore keeps known challenges only', () => {
  const s = G.restore({ ...G.newState(0), challenge: 'bare', challengesDone: { thin: true, toString: true, x: true } }, 0);
  assert.strictEqual(s.challenge, 'bare');
  assert.deepStrictEqual(s.challengesDone, { thin: true });
  assert.strictEqual(G.restore({ ...G.newState(0), challenge: 'constructor' }, 0).challenge, '');
  assert.strictEqual(G.restore({ ...G.newState(0), challenge: 'thin', challengesDone: { thin: true } }, 0).challenge, '', 'a done challenge is not active');
  const old = G.restore({ owned: {}, lifetimeEarned: 0 }, 0);
  assert.strictEqual(old.challenge, '');
  assert.deepStrictEqual(old.challengesDone, {});
});
