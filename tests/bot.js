// A greedy simulated player for the balance tests: no glowcaps, taps `tapsPerSec` times a second.
import * as G from '../src/game/index.js';

// Buys whatever minimises (time to afford + payback). Returns { t, marks }: when it stopped, and when it
// reached 1M / 1B / 1T / 1Qa lifetime spores.
// `rng` (optional): the bot also catches every glowcap, with this random source.
// `step` > 1 simulates coarser seconds (faster, a bit pessimistic: buys wait up to `step` s).
export function run(state, maxSec, stopWhen, tapsPerSec = 0, step = 1, rng = null) {
  const marks = {};
  let glowAt = rng ? G.glowDelayMs(state, rng) : Infinity;
  for (let t = 0; t < maxSec; t += step) {
    const now = t * 1000;
    G.tick(state, step, now);
    if (now >= glowAt && !G.glowcapsBlocked(state)) {
      for (let left = 1; left > 0; left--) left += G.collectGlowcap(state, now, rng).more || 0;
      glowAt = now + G.glowDelayMs(state, rng);
    }
    for (let k = 0; k < tapsPerSec * step; k++) G.click(state, now);
    G.checkAchievements(state);
    for (const e of [1e6, 1e9, 1e12, 1e15]) if (!marks[e] && state.lifetimeEarned >= e) marks[e] = t;
    if (stopWhen(state, t)) return { t, marks };
    for (let guard = 0; guard < 50; guard++) {
      const rate = Math.max(G.sps(state, now), 0.5); // bot taps ~0.5/s at the very start only
      let best = null;
      const before = G.baseSps(state);
      const consider = (cost, apply, undo, tier = -1) => {
        apply(); const delta = G.baseSps(state) - before; undo();
        if (delta <= 0) return;
        const score = Math.max(0, cost - state.spores) / rate + cost / delta;
        if (!best || score < best.score) best = { score, cost, apply, tier };
      };
      G.TIERS.forEach((tier, i) => { if (G.tierVisible(state, i)) consider(G.costOf(state, i, 1), () => { state.owned[tier.id]++; }, () => { state.owned[tier.id]--; }, i); });
      G.availableUpgrades(state).forEach(u => consider(u.cost, () => { state.upgrades[u.id] = true; }, () => { delete state.upgrades[u.id]; }));
      if (!best || best.cost > state.spores) break;
      if (best.tier >= 0) G.buyTier(state, best.tier, 1); // spends Eruption's free units
      else { state.spores -= best.cost; best.apply(); }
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
export function doublingRun(s, taps, rng = null) {
  buyMutations(s);
  const goal = Math.max(1, s.seedsTotal);
  const done = (st, t) => (G.autoUnlocked(st, 'sporulate') && st.auto.sporulate !== 'off' ? G.autoSporulateDue(st, t * 1000) : G.seedsPending(st) >= goal);
  return run(s, 12 * 3600, done, taps, 10, rng).t;
}
