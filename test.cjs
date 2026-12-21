// node test.cjs — invariant checks + a greedy-bot balance simulation (no clicking, no glowcaps).
const assert = require('assert');
const G = require('./game.js');

// ---- invariants ----
let s = G.newState(0);
assert.strictEqual(G.costOf(s, 0, 1), 12);
s.spores = 1e6;
for (let i = 0; i < G.TIERS.length; i++) {
  const n = G.maxAffordable(s, i);
  assert(G.costOf(s, i, n) <= s.spores && (n === 0 || G.costOf(s, i, n + 1) > s.spores), 'maxAffordable exact');
}
const expectMax = G.maxAffordable(s, 0);
assert.strictEqual(G.buyTier(s, 0, 'max'), expectMax);
assert(s.spores >= 0 && G.maxAffordable(s, 0) === 0);
assert.strictEqual(G.fmt(999.999), '999');
assert.strictEqual(G.fmt(999999.99), '999.99 K');
assert.strictEqual(G.fmt(1e6), '1.00 M');
assert.strictEqual(G.fmt(0.15), '0.15');
assert.strictEqual(G.restore('garbage', 0), null);
let r2; const r = G.restore({ lifetimeEarned: 0, spores: -5, owned: { hypha: 'x', bogus: 3 }, upgrades: { nope: true, t0u0: true } }, 0);
assert(r.spores === 0 && r.owned.hypha === 0 && !('bogus' in r.owned) && r.upgrades.t0u0 && !r.upgrades.nope);
s = G.newState(0); s.lifetimeEarned = Math.pow(2, 1 / G.SEED_EXP) * G.SEED_BASE;
assert.strictEqual(G.seedsPending(s), 2);
assert.strictEqual(G.prestige(s, 0), 2);
assert.strictEqual(G.seedsPending(s), 0);
assert(Math.abs(G.nextSeedAt(s) / G.SEED_BASE - Math.pow(3, 1 / G.SEED_EXP)) < 1e-6);
s = G.newState(0); s.owned.hypha = 10;
assert(Math.abs(G.applyOffline(s, 100).gain - 10 * G.TIERS[0].rate * 100 * 0.5) < 1e-9);
assert.strictEqual(G.applyOffline(s, 10).gain, 0);
// fmt float noise
assert.strictEqual(G.fmt(0.3 * 3), '0.9');
assert.strictEqual(G.fmt(1.15e6), '1.15 M');
assert.strictEqual(G.fmt(999999.9999999999), '1.00 M');
// glowcap buffs extend, never stack
s = G.newState(0);
G.collectGlowcap(s, 0, () => 0); G.collectGlowcap(s, 20000, () => 0);
assert.strictEqual(G.buffMult(s, 'prod', 25000), 7);
assert.strictEqual(s.buffs[0].until, 50000);
// imported buffs are canonicalised
r2 = G.restore({ owned: {}, lifetimeEarned: 0, buffs: [{ kind: 'prod', mult: 1e-300, until: 9e15, name: 'x|y' }] }, 0);
assert(r2.buffs.length === 1 && r2.buffs[0].mult === 7 && r2.buffs[0].until <= 45000 && r2.buffs[0].name === 'Bioluminescence');
// tick integrates exactly across a buff ending mid-span
s = G.newState(0); s.owned.hypha = 10; s.buffs = [{ kind: 'prod', mult: 7, until: 10000, name: 'B' }];
G.tick(s, 20, 20000);
assert(Math.abs(s.spores - 3 * (10 * 7 + 10)) < 1e-9 && s.buffs.length === 0);
assert.strictEqual(G.fmt(999999.999998), '1.00 M');
assert.strictEqual(G.restore([1, 2], 0), null);
r2 = G.restore({ owned: { hypha: 10 }, lifetimeEarned: 0, buffs: [{ kind: 'prod', until: 1e4 }, { kind: 'prod', until: 1e4 }] }, 0);
assert.strictEqual(G.buffMult(r2, 'prod', 1), 7);
assert.match(G.VERSION, /^\d+\.\d+\.\d+$/);
assert.ok(G.RELEASES.every(r => /^\d+\.\d+\.\d+$/.test(r.version) && /^\d{4}-\d{2}-\d{2}$/.test(r.date) && r.notes.length));
// buy all: cheapest first, stops when broke
s = G.newState(0); s.owned.hypha = 5; s.spores = s.runEarned = 150;
assert.strictEqual(G.buyAllUpgrades(s), 1); // Firm Tap (100); Moist Hypha (120) is then too dear
assert(s.upgrades.c0 && !s.upgrades.t0u0 && s.spores === 50);
assert.strictEqual(G.buyAllUpgrades(s), 0);
// synergy: +1% per source unit, unlocked at 25 boosted + 10 source
s = G.newState(0); s.owned.hypha = 25; s.owned.ring = 9;
assert(!G.upgradeUnlocked(s, G.UPGRADE_BY_ID.y0));
s.owned.ring = 10; s.spores = G.UPGRADE_BY_ID.y0.cost;
const hyphaBefore = G.tierUnitRate(s, 0);
assert(G.buyUpgrade(s, 'y0') && Math.abs(G.tierUnitRate(s, 0) / hyphaBefore - 1.1) < 1e-12);
// rare glowcap effects
s = G.newState(0); s.owned.puffball = 3;
assert.match(G.collectGlowcap(s, 0, () => 0.92).msg, /\+10 Puffball/); assert.strictEqual(s.owned.puffball, 13);
s.spores = s.runEarned = 100; assert.strictEqual(G.upgradeCost(s, G.UPGRADE_BY_ID.c0), 100);
G.collectGlowcap(s, 0, () => 0.95); assert.strictEqual(G.upgradeCost(s, G.UPGRADE_BY_ID.c0), 50);
assert(G.buyUpgrade(s, 'c0') && s.spores === 50);
G.tick(s, 31, 31000); assert.strictEqual(G.upgradeCost(s, G.UPGRADE_BY_ID.c1), 2000); // discount expired
assert.strictEqual(G.collectGlowcap(s, 0, () => 0.99).chain, true);
assert.strictEqual(G.restore({ owned: {}, lifetimeEarned: 0, buffs: [{ kind: 'discount', until: 1e4 }] }, 0).buffs[0].mult, 0.5);
// production history: one sample a minute, capped, reset on sporulate, sanitised on restore
s = G.newState(0); s.owned.hypha = 10;
G.sampleHistory(s, 60000); G.sampleHistory(s, 90000); G.sampleHistory(s, 120000);
assert.strictEqual(s.history.length, 2);
for (let m = 3; m < 300; m++) G.sampleHistory(s, m * 60000);
assert.strictEqual(s.history.length, 240);
assert.deepStrictEqual(G.restore({ owned: {}, lifetimeEarned: 0, history: [1, 'x', -2, 3] }, 0).history, [1, 0, 0, 3]);
s.lifetimeEarned = G.SEED_BASE; G.prestige(s, 0); assert.strictEqual(s.history.length, 0);
console.log('invariants ok');

// ---- greedy bot ----
// Buys whatever minimises (time to afford + payback). Returns timeline of milestones.
// `step` > 1 simulates coarser seconds (faster, a bit pessimistic: buys wait up to `step` s).
function run(state, maxSec, stopWhen, tapsPerSec = 0, step = 1) {
  const marks = {};
  for (let t = 0; t < maxSec; t += step) {
    const now = t * 1000;
    G.tick(state, step, now);
    for (let k = 0; k < tapsPerSec * step; k++) G.click(state, now);
    G.checkAchievements(state);
    for (const e of [1e6, 1e9, 1e12, 1e15]) if (!marks[e] && state.lifetimeEarned >= e) marks[e] = t;
    if (stopWhen(state, t)) return { t, marks };
    for (let guard = 0; guard < 50; guard++) {
      const rate = Math.max(G.sps(state, now), 0.5); // bot taps ~0.5/s at the very start only
      let best = null;
      const before = G.baseSps(state);
      const consider = (cost, apply, label) => {
        const c = JSON.parse(JSON.stringify(state)); apply(c);
        const delta = G.baseSps(c) - before;
        if (delta <= 0) return;
        const score = Math.max(0, cost - state.spores) / rate + cost / delta;
        if (!best || score < best.score) best = { score, cost, apply, label };
      };
      G.TIERS.forEach((tier, i) => { if (G.tierVisible(state, i)) consider(G.costOf(state, i, 1), x => { x.owned[tier.id]++; }, tier.id); });
      G.availableUpgrades(state).forEach(u => consider(u.cost, x => { x.upgrades[u.id] = true; }, u.id));
      if (!best || best.cost > state.spores) break;
      state.spores -= best.cost; best.apply(state);
    }
    if (G.sps(state, now) === 0) G.click(state, now);
  }
  return { t: maxSec, marks };
}

const fmtT = G.fmtTime;
s = G.newState(0);
const TAPS = +(process.env.TAPS ?? 3);
const first = run(s, 6 * 3600, st => G.seedsPending(st) >= 1, TAPS);
console.log(`run 1: 1M at ${fmtT(first.marks[1e6])}, first Seed at ${fmtT(first.t)}`);
assert(first.t > 15 * 60 && first.t < 75 * 60, 'first Seed should take 15–75 minutes');

// keep going a bit for a meatier first prestige, then check run 2 is faster
const more = run(s, 6 * 3600, st => G.seedsPending(st) >= 10, TAPS);
console.log(`run 1: 10 Seeds at ${fmtT(first.t + more.t)}, ${Object.keys(s.achievements).length} achievements`);
const target = s.lifetimeEarned;
G.prestige(s, 0);
G.buyMutation(s, 'headstart'); G.buyMutation(s, 'autotap');
const second = run(s, 6 * 3600, st => st.runEarned >= target, TAPS);
console.log(`run 2 (${s.seeds} seeds unspent): reached run-1 total in ${fmtT(second.t)}`);
assert(second.t < first.t + more.t, 'prestige should speed things up');
console.log('balance ok');

// ---- later runs ----
// Eight more runs: buy every mutation you can afford (Deep Roots last), sporulate once Seeds would double.
// Catches late-game stalls (a run that never doubles) and runaways (a run that doubles in under a minute).
G.prestige(s, 0);
for (let k = 3; k <= 10; k++) {
  for (const m of G.MUTATIONS) while (G.buyMutation(s, m.id) && m.repeatable && G.mutationCost(s, m) < s.seeds / 10);
  const goal = Math.max(1, s.seedsTotal);
  const r = run(s, 12 * 3600, st => G.seedsPending(st) >= goal, TAPS, 10);
  console.log(`run ${k}: ${goal} → ${s.seedsTotal + G.seedsPending(s)} Seeds in ${fmtT(r.t)}, ${Object.keys(s.mutations).length} mutations, Deep Roots ${s.roots}`);
  assert(r.t < 12 * 3600, `run ${k} stalled: Seeds did not double in 12h`);
  assert(r.t > 60, `run ${k} ran away: Seeds doubled in under a minute`);
  G.prestige(s, 0);
}
console.log('later runs ok');

// Hidden feats
{
  const s = G.newState(0);
  const hid = id => G.ACHIEVEMENTS.find(a => a.id === id);
  assert.strictEqual(G.ACHIEVEMENTS.filter(a => a.hidden).length, 9);
  s.owned.hypha = 42; assert(hid('hAnswer').test(s)); s.owned.hypha = 43; assert(!hid('hAnswer').test(s));
  s.runEarned = 1e6; s.spores = 5; assert(hid('hHands').test(s)); assert(hid('hBroke').test(s));
  G.click(s, 0); assert(!hid('hHands').test(s));
  s.lifetimeEarned = 1e9; G.prestige(s, 0); assert.strictEqual(s.runClicks, 0);
  assert.strictEqual(G.restore({ owned: {}, lifetimeEarned: 0, clicks: 7 }, 0).runClicks, 7); // v1 save migrated
  assert.strictEqual(G.restore({ version: 2, owned: {}, lifetimeEarned: 0, clicks: 7 }, 0).runClicks, 0);
  assert.strictEqual(G.newState(0).version, G.SAVE_VERSION);
  s.glowMissed = 1; assert(hid('hMiss').test(s));
  const t = G.newState(0);
  for (const x of G.TIERS) t.owned[x.id] = 1;
  assert(hid('hSampler').test(t));
  for (let i = 0; i < 10; i++) G.click(t, 1000 + i * 90);
  assert(hid('hDrum').test(t));
  const u = G.newState(0); for (let i = 0; i < 10; i++) G.click(u, i * 200); assert(!hid('hDrum').test(u));
  t.lifetimeEarned = G.SEED_BASE; G.prestige(t, 0); assert(hid('hMin').test(t));
  for (let d = 1; d <= 7; d++) { G.markDay(t, new Date(2026, 0, d, 10)); G.markDay(t, new Date(2026, 0, d, 22)); }
  assert.strictEqual(t.dayStreak, 7); assert(hid('hRegular').test(t));
  G.markDay(t, new Date(2026, 0, 9)); assert.strictEqual(t.dayStreak, 1);
  G.markDay(t, new Date(2026, 0, 31)); G.markDay(t, new Date(2026, 1, 1)); assert.strictEqual(t.dayStreak, 2); // across a month end
  const back = G.restore(JSON.parse(JSON.stringify(t)), 0);
  assert(back.lastDay === t.lastDay && back.dayStreak === 2 && back.lastGain === 1 && back.burstTaps === 0);
  console.log('hidden feats ok');
}

// production gain + best value
{
  const s = G.newState(0); s.owned.hypha = 1;
  assert(Math.abs(G.purchaseGain(s, 0, 2) - 2 * G.tierUnitRate(s, 0)) < 1e-12 && s.owned.hypha === 1);
  s.owned.hypha = 25; s.owned.ring = 10; s.upgrades.y0 = true; // Fairy Rings also boost Hyphae
  assert(G.purchaseGain(s, 4, 1) > G.tierUnitRate(s, 4));
  const t = G.newState(0); t.owned.hypha = 20; t.owned.puffball = 1;
  assert.strictEqual(G.bestValueTier(t), 1); // Hyphae are pricey at 20 owned
  console.log('production gain ok');
}

// late mutations
{
  const s = G.newState(0); s.owned.hypha = 57; s.owned.toadstool = 9; s.mutations.rootstock = s.mutations.headstart = true;
  s.lifetimeEarned = G.SEED_BASE; G.prestige(s, 0);
  assert(s.owned.hypha === 10 && s.owned.puffball === 5 && s.owned.toadstool === 0); // 5 kept, raised to Spore Bank's 10
  s.owned.hypha = 200; s.lifetimeEarned = 1e9; G.prestige(s, 0); assert.strictEqual(s.owned.hypha, 20);
  s.achievements = { e100: true }; const m1 = G.globalMult(s); s.mutations.mycorrhiza = true;
  assert(Math.abs(G.globalMult(s) / m1 - 1.02 / 1.01) < 1e-12);
  const o = G.newState(0); o.owned.hypha = 1; o.mutations.hibernate = true;
  assert.strictEqual(G.applyOffline(o, 1e6).seconds, 48 * 3600);
  o.mutations.glowbloom = true; G.collectGlowcap(o, 0, () => 0); assert.strictEqual(o.buffs[0].until, 60000);
  console.log('late mutations ok');
}

// Deep Roots: repeatable, +25%/level, price doubles
{
  const s = G.newState(0); s.seeds = 300; const m0 = G.globalMult(s);
  assert(G.buyMutation(s, 'roots') && G.buyMutation(s, 'roots') && !G.buyMutation(s, 'roots')); // 100 + 200, then 400 is too dear
  assert(s.roots === 2 && s.seeds === 0 && !s.mutations.roots && G.mutationCost(s, G.MUTATIONS.find(m => m.id === 'roots')) === 400);
  assert(Math.abs(G.globalMult(s) / m0 - 1.5625 / 31) < 1e-12); // 300 unspent Seeds (+3000%) traded for 1.25²
  const back = G.restore(JSON.parse(JSON.stringify({ ...s, mutations: { roots: true } })), 0);
  assert(back.roots === 2 && !back.mutations.roots);
  console.log('deep roots ok');
}

// mutation feats
{
  const s = G.newState(0), got = id => G.ACHIEVEMENTS.find(a => a.id === id).test(s);
  assert(!got('mOne')); s.roots = 1; assert(got('mOne') && !got('mHalf'));
  G.MUTATIONS.slice(0, 6).forEach(m => { s.mutations[m.id] = true; }); assert(got('mHalf') && !got('mAll'));
  G.MUTATIONS.forEach(m => { if (!m.repeatable) s.mutations[m.id] = true; }); assert(got('mAll'));
  console.log('mutation feats ok');
}

// reset mutations: full refund, then sporulate (or a plain restart with nothing pending)
{
  const s = G.newState(0); s.seeds = 1000;
  for (const id of ['headstart', 'thrift', 'roots', 'roots']) assert(G.buyMutation(s, id));
  assert.strictEqual(G.mutationRefund(s), 1 + 20 + 100 + 200);
  s.owned.toadstool = 3; s.lifetimeEarned = G.SEED_BASE;
  assert.deepStrictEqual(G.resetMutations(s, 5), { refund: 321, gain: 1 });
  assert(s.seeds === 1001 && s.roots === 0 && !Object.keys(s.mutations).length && s.prestiges === 1);
  assert(s.owned.hypha === 0 && s.owned.toadstool === 0 && s.runStart === 5); // Spore Bank no longer applies
  s.owned.hypha = 4; G.buyMutation(s, 'dormancy');
  assert.deepStrictEqual(G.resetMutations(s, 9), { refund: 2, gain: 0 });
  assert(s.seeds === 1001 && s.owned.hypha === 0 && s.prestiges === 1 && s.runStart === 9);
  console.log('reset mutations ok');
}

// run history: last 10 sporulations, survives a save round-trip
{
  const s = G.newState(0);
  for (let k = 1; k <= 12; k++) { s.lifetimeEarned = Math.pow(k, 1 / G.SEED_EXP) * G.SEED_BASE * 1.001; G.prestige(s, k * 3600e3); }
  assert(s.runs.length === 10 && s.runs[9].seeds === 1 && s.runs.every(r => r.sec === 3600) && s.prestiges === 12);
  const back = G.restore(JSON.parse(JSON.stringify({ ...s, runs: [...s.runs, null, { sec: -1, seeds: 'x' }] })), 0);
  assert(back.runs.length === 9 && back.runs[8].sec === 0 && back.runs[8].seeds === 0); // null dropped, junk zeroed
  console.log('run history ok');
}

// sound setting: off by default, kept in saves
assert.strictEqual(G.newState(0).settings.sound, false);
assert.strictEqual(G.restore({ owned: {}, lifetimeEarned: 0, settings: { sound: true } }, 0).settings.sound, true);
assert.strictEqual(G.restore({ owned: {}, lifetimeEarned: 0, settings: { sound: 'yes' } }, 0).settings.sound, false);
console.log('sound setting ok');
