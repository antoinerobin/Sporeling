// Balance simulation (npm run balance, local only: npm test and CI skip it): one player from a fresh game through ten sporulations, eight Void cycles and four worlds.
// Prints each milestone, so you can watch the curve after changing numbers. TAPS=0 tests pure idle play.
import { test } from 'node:test';
import assert from 'node:assert';
import * as G from '../src/game/index.js';
import { run, doublingRun, buyMutations } from './bot.js';

const fmtT = G.fmtTime;
const TAPS = +(process.env.TAPS ?? 3);
// Seconds for Void cycles 2 to 8 with the rules of v0.10.0, before symbionts, and this same bot.
const BEFORE_SYMBIONTS = { 2: 16920, 3: 5160, 4: 3140, 5: 2320, 6: 1620, 7: 1360, 8: 1570 };

test('balance: first runs, later runs, the Void and Panspermia', () => {
  const s = G.newState(0);
  const first = run(s, 6 * 3600, st => G.seedsPending(st) >= 1, TAPS);
  console.log(`run 1: 1M at ${fmtT(first.marks[1e6])}, first Seed at ${fmtT(first.t)}`);
  assert(first.t > 15 * 60 && first.t < 75 * 60, 'first Seed should take 15–75 minutes');

  // Keep going a bit for a meatier first prestige, then check run 2 is faster.
  const more = run(s, 6 * 3600, st => G.seedsPending(st) >= 10, TAPS);
  console.log(`run 1: 10 Seeds at ${fmtT(first.t + more.t)}, ${Object.keys(s.achievements).length} achievements`);
  const target = s.lifetimeEarned;
  G.prestige(s, 0);
  G.buyMutation(s, 'headstart'); G.buyMutation(s, 'autotap');
  const second = run(s, 6 * 3600, st => st.runEarned >= target, TAPS);
  console.log(`run 2 (${s.seeds} seeds unspent): reached run-1 total in ${fmtT(second.t)}`);
  assert(second.t < first.t + more.t, 'prestige should speed things up');

  // Eight more runs, sporulating once Seeds would double. Catches late-game stalls (a run that never
  // doubles) and runaways (a run that doubles in under a minute).
  G.prestige(s, 0);
  let challenged = false;
  let climb = first.t + more.t + second.t; // time from a fresh game to the end of run 10
  for (let k = 3; k <= 10; k++) {
    if (G.challengesUnlocked(s) && !challenged) { challenged = true; challenges(s); }
    const goal = Math.max(1, s.seedsTotal);
    const t = doublingRun(s, TAPS);
    console.log(`run ${k}: ${goal} → ${s.seedsTotal + G.seedsPending(s)} Seeds in ${fmtT(t)}, ${Object.keys(s.mutations).length} mutations, Deep Roots ${s.roots}`);
    assert(t < 12 * 3600, `run ${k} stalled: Seeds did not double in 12h`);
    assert(t > 60, `run ${k} ran away: Seeds doubled in under a minute`);
    climb += t;
    G.prestige(s, 0);
  }

  // Return to the Void after run 10: with the climb, eight Void cycles. Those after the climb run with every autobuyer and auto-sporulate on
  // (doubling Seeds) as they unlock. Each needs more Seeds than the last: it should beat the cycle before
  // (the first one: the climb from a fresh game) without becoming trivial, automation included.
  assert(G.goVoid(s, 0) === 1, 'run 10 should reach the first Spore of the Void');
  s.auto = { tiers: Object.fromEntries(G.TIERS.map(x => [x.id, true])), upgrades: true, sporulate: 'seeds', seedsX: 1, minutes: 30 };
  let prev = climb, total = 0;
  for (let cycle = 2; cycle <= 8; cycle++) {
    let t = 0, runs = 0;
    while (G.voidPending(s) < 1 && runs < 60) {
      t += doublingRun(s, TAPS);
      G.prestige(s, 0); runs++;
    }
    console.log(`void cycle ${cycle}: ${runs} runs, ${fmtT(t)} to ${s.seedsTotal} Seeds (previous: ${fmtT(prev)}, before symbionts: ${fmtT(BEFORE_SYMBIONTS[cycle])}), symbionts ${JSON.stringify(s.symbionts)}`);
    assert(G.voidPending(s) >= 1, `void cycle ${cycle} stalled`);
    // 10% slack: seasons (×2 to every 4th producer, 15 minutes each) shift where a cycle's runs land.
    assert(t <= prev * 1.1, `void cycle ${cycle} should not take much longer than the one before`);
    const floor = cycle < 4 ? 3600 : 1200; // late cycles may get short, not trivial
    assert(t > floor, `void cycle ${cycle} should take more than ${fmtT(floor)}`);
    if (TAPS === 3) assert(t >= BEFORE_SYMBIONTS[cycle] / 2, `symbionts should not halve void cycle ${cycle}`);
    prev = t; total += t;
    G.goVoid(s, 0);
    climb += t;
    if (cycle === 2) voidChallenges(s);
  }

  if (TAPS === 3) assert(total < Object.values(BEFORE_SYMBIONTS).reduce((a, b) => a + b), 'symbionts should make the Void cycles faster');

  // On to Panspermia, then three more worlds, lighting stars as they become affordable (the bot catches no glowcap and
  // does no challenge, so not those two). The first should take 3 to 4 days at 6 to 8 hours of play a day.
  let last = Infinity;
  for (let world = 1; world <= 4; world++) {
    let t = world === 1 ? climb : 0;
    while (G.starsPending(s) < 1 && t < 60 * 3600) {
      while (G.voidPending(s) < 1 && t < 60 * 3600) { t += doublingRun(s, TAPS); G.prestige(s, 0); }
      G.goVoid(s, 0);
    }
    console.log(`world ${world}: ${s.voidSpores} Spores of the Void in ${fmtT(t)}, constellation ${Object.keys(s.stars).join(' ') || 'empty'}`);
    if (world === 1) assert(t > 18 * 3600 && t < 32 * 3600, 'the first Panspermia should take 18 to 32 hours of play');
    assert(t > 3600, `world ${world} should take more than an hour`);
    assert(t <= last, `world ${world} should not take longer than the one before`);
    last = t;
    if (world === 1) worlds(s);
    G.panspermia(s, 0, 'earth');
    for (const id of ['cradle', 'ebb', 'sky']) G.buyStar(s, id);
  }
});

// The first Void cycles of each kind of world, from a copy of the first Panspermia, with every glowcap caught (three
// samples, the same luck in each world): no trait should be much better or worse than Earth's none.
function worlds(s) {
  const time = id => {
    let t = 0;
    for (const seed of [1, 2, 3]) {
      const x = structuredClone(s), rng = random(seed); G.panspermia(x, 0, id);
      while (x.voidSpores < G.MASTERY_AT) { while (G.voidPending(x) < 1) { t += doublingRun(x, TAPS, rng); G.prestige(x, 0); } G.goVoid(x, 0); }
    }
    return t / 3;
  };
  const earth = time('earth');
  for (const w of G.WORLDS) {
    const t = w.id === 'earth' ? earth : time(w.id), off = Math.round((t / earth - 1) * 100);
    console.log(`world ${w.name}: ${G.MASTERY_AT} Spores of the Void in ${fmtT(t)} (${off >= 0 ? '+' : ''}${off}%)`);
    assert(Math.abs(off) <= 30, `${w.name} should stay within 30% of Earth`);
  }
}

// A seeded random source (mulberry32).
const random = seed => () => {
  seed = (seed + 0x6D2B79F5) | 0;
  let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
};

// Each challenge, tried from a copy of the state the moment challenges unlock, should be a real effort
// but not a wall: between 10 minutes and 6 hours.
function challenges(s) {
  for (const c of G.CHALLENGES.filter(c => c.scope === 'run')) {
    const x = structuredClone(s); buyMutations(x); G.startChallenge(x, c.id, 0);
    const { t } = run(x, 6 * 3600, (st, now) => G.checkChallenge(st, now * 1000), TAPS, 10);
    console.log(`challenge ${c.name} (after ${s.prestiges} sporulations): ${fmtT(t)}`);
    assert(t > 600 && t < 6 * 3600, `challenge ${c.name} should take 10 minutes to 6 hours`);
  }
}

// Each Void challenge, tried from a copy of the state with 2 Spores of the Void, when they unlock: a long cycle, not a wall.
function voidChallenges(s) {
  for (const c of G.CHALLENGES.filter(c => c.scope === 'void')) {
    const x = structuredClone(s); G.startChallenge(x, c.id, 0);
    let t = 0;
    while (!G.checkChallenge(x, 0) && t < 12 * 3600) { t += doublingRun(x, TAPS); G.prestige(x, 0); }
    console.log(`void challenge ${c.name} (${c.goal} Seeds): ${fmtT(t)}`);
    assert(t > 3600 && t < 12 * 3600, `void challenge ${c.name} should take 1 to 12 hours`);
  }
}
