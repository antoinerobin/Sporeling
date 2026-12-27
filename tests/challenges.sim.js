// Balance simulation of the challenges (npm run balance, local only): a player who takes every tier and pair the moment it is
// within reach, meaning no more than 3 times the run, Void cycle or world it replaces. The time spent on challenges isn't counted.
import { test } from 'node:test';
import assert from 'node:assert';
import * as G from '../src/game/index.js';
import { run, doublingRun } from './bot.js';

const TAPS = 3, WITHIN = 3, WORLDS = 9;
const fmtT = G.fmtTime;
// Seconds for Void cycles 2 to 8 with the rules of v0.10.0 and this same player, when each challenge had one tier.
const BEFORE_TIERS = { 2: 5580, 3: 3330, 4: 740, 5: 730, 6: 430, 7: 490, 8: 600 };
const byScope = scope => G.CHALLENGES.filter(c => c.scope === scope);

test('balance: challenge tiers, pairs and Panspermia challenges', () => {
  const s = G.newState(0), start = { run: null, sec: 0 }, took = {};
  const oneRun = () => { start.run = structuredClone(s); start.sec = doublingRun(s, TAPS); G.prestige(s, 0); return start.sec; };
  // Plays `id` from a copy of the state `from`; if it is done in time, `s` gets the reward. `play(x, sec)`: the seconds one try takes.
  const attempt = (from, c, sec, what, play) => {
    const x = structuredClone(from); x.challengesDone = { ...s.challengesDone };
    if (G.startChallenge(x, c.id, 0) < 0) return false;
    const r = play(x, WITHIN * sec);
    if (!r.done || r.t > WITHIN * sec) return false;
    s.challengesDone = x.challengesDone;
    const key = G.recordKey(c, r.done.tier);
    if (!took[key]) { took[key] = r.t; console.log(`  ${c.name}${c.pair || c.scope === 'world' ? '' : ` tier ${r.done.tier}`}: ${fmtT(r.t)} (the ${what}: ${fmtT(sec)})`); }
    return true;
  };
  const playRun = (x, max) => { let done; const { t } = run(x, max + 10, (st, now) => (done = G.checkChallenge(st, now * 1000)), TAPS, 10); return { t, done }; };
  const playCycle = (x, max) => { let t = 0, done; while (!(done = G.checkChallenge(x, 0)) && t <= max) { t += doublingRun(x, TAPS); G.prestige(x, 0); } return { t, done }; };
  const runChallenges = () => {
    for (let again = true; again;) {
      again = false;
      for (const c of [...byScope('run'), ...G.PAIRS]) if (G.challengeTier(s, c.id) < G.tierMax(c) && attempt(start.run, c, start.sec, 'run', playRun)) again = true;
    }
  };
  const voidChallenges = (from, sec) => { for (const c of byScope('void')) while (G.challengeTier(s, c.id) < G.tierMax(c) && attempt(from, c, sec, 'cycle', playCycle)); };

  run(s, 6 * 3600, st => G.seedsPending(st) >= 10, TAPS); G.prestige(s, 0);
  for (let k = 2; k <= 10; k++) { oneRun(); if (k > 5) runChallenges(); }
  G.goVoid(s, 0);
  s.auto = { tiers: Object.fromEntries(G.TIERS.map(x => [x.id, true])), upgrades: true, feed: 0, sporulate: 'seeds', seedsX: 1, minutes: 30 };
  for (let world = 1, cycle = 2; world <= WORLDS; world++) {
    if (G.worldChallengesUnlocked(s) && !s.challengesDone.wild) worldChallenges(s, attempt);
    let total = 0;
    for (; G.starsPending(s) < 1; cycle++) {
      const from = structuredClone(s); let t = 0;
      while (G.voidPending(s) < 1) t += oneRun();
      total += t;
      if (cycle in BEFORE_TIERS) {
        console.log(`void cycle ${cycle}: ${fmtT(t)} (with one tier, v0.10.0: ${fmtT(BEFORE_TIERS[cycle])})`);
        assert(t >= BEFORE_TIERS[cycle] / 2, `challenge tiers should not halve void cycle ${cycle}`);
      }
      runChallenges(); voidChallenges(from, t);
      G.goVoid(s, 0);
    }
    console.log(`world ${world}: ${s.voidSpores} Spores of the Void in ${fmtT(total)}`);
    G.panspermia(s, 0, 'earth');
    for (const id of ['cradle', 'memory', 'ebb', 'sky']) G.buyStar(s, id);
  }
  for (const c of Object.values(G.CHALLENGE_BY_ID)) assert.strictEqual(G.challengeTier(s, c.id), G.tierMax(c), `every tier of ${c.name} should come within reach in ${WORLDS} worlds`);
});

// Both, against the same world without a challenge, up to the same number of Spores of the Void.
function worldChallenges(s, attempt) {
  const world = (x, max, done) => { let t = 0; while (!done(x) && t <= max) { while (G.voidPending(x) < 1 && t <= max) { t += doublingRun(x, TAPS, null, 400); G.prestige(x, 0); } G.goVoid(x, 0); } return t; };
  const [wild] = byScope('world'), sec = world(structuredClone(s), Infinity, x => x.voidSpores >= wild.goal);
  for (const c of byScope('world')) {
    assert(attempt(s, c, sec, 'world', (x, max) => { let done; const t = world(x, max, y => (done = G.checkChallenge(y, 0))); return { t, done }; }), `${c.name} should take at most ${WITHIN} times the world it replaces`);
  }
}
