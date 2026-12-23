// Goals within reach, each with the time it takes at the current production, for the Next goal line.
import { TIERS } from './tiers.js';
import { costOf, tierLocked } from './producers.js';
import { totalRate } from './production.js';
import { MUTATIONS, mutationCost, mutationsBlocked } from './mutations.js';
import { ACHIEVEMENTS } from './achievements.js';
import { seedsPending, earnedForSeeds } from './prestige.js';
import { VOID_MILESTONES, milestoneReached, voidUnlocked, seedsForSpores } from './void.js';
import { nextStarAt, starsUnlocked } from './panspermia.js';

// Every goal: { kind, sec, have, need, ...what it is }, sec = Infinity with no production. One per kind, the closest.
export function goals(s, now) {
  const rate = totalRate(s, now), list = [];
  const add = (kind, left, have, need, what) => list.push({ kind, sec: left <= 0 ? 0 : rate > 0 ? left / rate : Infinity, have, need, ...what });

  const i = TIERS.findIndex((p, k) => !s.owned[p.id] && !tierLocked(s, k));
  if (i >= 0) { const cost = costOf(s, i, 1); add('producer', cost - s.spores, Math.min(s.spores, cost), cost, { tier: i }); }

  let feat = null;
  for (const a of ACHIEVEMENTS) {
    if (!a.progress || s.achievements[a.id]) continue;
    const p = a.progress(s);
    if (p && !(feat?.left <= p.left)) feat = { ...p, feat: a };
  }
  if (feat) add('feat', feat.left, feat.have, feat.need, { feat: feat.feat });

  const seeds = s.seeds + seedsPending(s), total = s.seedsTotal + seedsPending(s);
  if (total > 0 && !mutationsBlocked(s)) {
    // The cheapest one that sporulating now wouldn't pay for yet.
    const m = MUTATIONS.filter(x => !s.mutations[x.id] && mutationCost(s, x) > seeds).sort((a, b) => mutationCost(s, a) - mutationCost(s, b))[0];
    if (m) add('mutation', earnedForSeeds(s, total + mutationCost(s, m) - seeds) - s.seedEarned, seeds, mutationCost(s, m), { mutation: m });
  }

  // Spores of the Void come from Seeds: the spores to earn for the Seeds that the next return would need.
  const spores = (kind, at, what) => { const need = seedsForSpores(s, at); if (need > total) add(kind, earnedForSeeds(s, need) - s.seedEarned, total, need, { at, ...what }); };
  if (voidUnlocked(s)) {
    const m = VOID_MILESTONES.find(x => !milestoneReached(s, x));
    if (m) spores('void', m.at, { milestone: m });
  }
  if (starsUnlocked(s)) spores('star', nextStarAt(s));
  return list;
}

export const nextGoal = (s, now) => goals(s, now).reduce((best, g) => (!best || g.sec < best.sec ? g : best), null);
