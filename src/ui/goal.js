// The next goal, under the mushroom: the first producer not owned yet, else the closest producer upgrade.
import * as G from '../game/index.js';
import { $, setText, setClass, setBar } from './dom.js';
import { S } from './state.js';
import { eta } from './eta.js';

const { t, fmt } = G;
const NEEDS = G.UPGRADES.filter(u => u.kind === 'tier' && u.tier === 0).map(u => u.need); // the same for every producer
// Units owned at which a producer unlocks its next upgrade; undefined once it has them all.
export const nextNeed = owned => NEEDS.find(n => n > owned);

function goal(now) {
  const i = G.TIERS.findIndex((p, k) => !S.owned[p.id] && !G.tierLocked(S, k));
  if (i >= 0) {
    const { name, icon } = G.TIERS[i], cost = G.costOf(S, i, 1), rate = G.totalRate(S, now);
    return {
      text: i === 0 && !S.runEarned ? t('Tap the mushroom to gather spores') : G.tierVisible(S, i) ? `${icon} ${t('Grow your first {name}', { name })}` : `❓ ${t('Discover the next producer')}`,
      count: `${fmt(Math.min(S.spores, cost))} / ${fmt(cost)}${eta(cost, rate)}`, ratio: S.spores / cost,
    };
  }
  let best = null;
  G.TIERS.forEach((p, k) => {
    const have = S.owned[p.id], need = nextNeed(have);
    if (need && !G.tierLocked(S, k) && !(best?.ratio >= have / need)) best = { text: `${p.icon} ${t('Own {n} {name} to unlock an upgrade', { n: need, name: p.name })}`, count: `${have} / ${need}`, ratio: have / need };
  });
  return best;
}

export function renderGoal(now) {
  const g = goal(now);
  $('goal').hidden = !g;
  if (!g) return;
  setText($('goal-text'), g.text);
  setText($('goal-count'), g.count);
  setBar($('goal-bar'), g.ratio);
  setClass($('goal'), 'ready', g.ratio >= 1);
}
