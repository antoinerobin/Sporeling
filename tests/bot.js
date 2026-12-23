// A greedy simulated player for the balance tests: no glowcaps, taps `tapsPerSec` times a second.
import * as G from '../src/game/index.js';

// Buys whatever minimises (time to afford + payback). Returns { t, marks }: when it stopped, and when it
// reached 1M / 1B / 1T / 1Qa lifetime spores.
// `step` > 1 simulates coarser seconds (faster, a bit pessimistic: buys wait up to `step` s).
export function run(state, maxSec, stopWhen, tapsPerSec = 0, step = 1) {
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
      const consider = (cost, apply, undo) => {
        apply(); const delta = G.baseSps(state) - before; undo();
        if (delta <= 0) return;
        const score = Math.max(0, cost - state.spores) / rate + cost / delta;
        if (!best || score < best.score) best = { score, cost, apply };
      };
      G.TIERS.forEach((tier, i) => { if (G.tierVisible(state, i)) consider(G.costOf(state, i, 1), () => { state.owned[tier.id]++; }, () => { state.owned[tier.id]--; }); });
      G.availableUpgrades(state).forEach(u => consider(u.cost, () => { state.upgrades[u.id] = true; }, () => { delete state.upgrades[u.id]; }));
      if (!best || best.cost > state.spores) break;
      state.spores -= best.cost; best.apply();
    }
    if (G.sps(state, now) === 0) G.click(state, now);
    G.autoBuy(state, 1, now); // after the bot's own pick, in the default ×1; a no-op until unlocked and toggled on
  }
  return { t: maxSec, marks };
}

// Buys every mutation it can afford, Deep Roots last and only while it costs under a tenth of the Seeds left.
export function buyMutations(s) {
  for (const m of G.MUTATIONS) while (G.buyMutation(s, m.id) && m.repeatable && G.mutationCost(s, m) < s.seeds / 10);
}

// One run that sporulates once Seeds would double (by auto-sporulate once unlocked and on). Returns its length in seconds.
export function doublingRun(s, taps) {
  buyMutations(s);
  const goal = Math.max(1, s.seedsTotal);
  const done = (st, t) => (G.autoUnlocked(st, 'sporulate') && st.auto.sporulate !== 'off' ? G.autoSporulateDue(st, t * 1000) : G.seedsPending(st) >= goal);
  return run(s, 12 * 3600, done, taps, 10).t;
}
