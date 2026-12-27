// Buying producers: prices, visibility and value for money.
import { TIERS } from './tiers.js';
import { baseSps } from './production.js';
import { SHALLOW_TIERS, inChallenge, rewardValue } from './challenge-list.js';
import { symbiontPrice } from './symbionts.js';

export const growth = s => (s.mutations.thrift ? 1.14 : 1.15) - (s.world === 'lush' ? 0.01 : 0) - rewardValue(s, 'wild'); // price ratio per unit owned
// Eruption: free units left, only for producers already owned (or each would unlock the next, all the way up).
export const freeUnits = (s, i) => (s.owned[TIERS[i].id] ? s.freeUnits : 0);

// Price of the next unit of tier i. Springtails make them all cheaper.
const unitCost = (s, i) => TIERS[i].cost * Math.pow(growth(s), s.owned[TIERS[i].id]) * symbiontPrice(s);

// Price of the next n units of tier i, the free ones first.
export function costOf(s, i, n) {
  const r = growth(s), base = unitCost(s, i);
  return base * (Math.pow(r, n) - Math.pow(r, Math.min(n, freeUnits(s, i)))) / (r - 1);
}

export function maxAffordable(s, i) {
  const r = growth(s), base = unitCost(s, i);
  const free = freeUnits(s, i);
  if (!free && s.spores < base) return 0;
  let n = Math.floor(Math.log(s.spores * (r - 1) / base + Math.pow(r, free)) / Math.log(r) + 1e-9);
  while (n > 0 && costOf(s, i, n) > s.spores) n--; // float guard
  return n;
}

// mode: 1 | 10 | 100 | 'max'. Returns units bought.
export function buyTier(s, i, mode) {
  const n = mode === 'max' ? maxAffordable(s, i) : mode;
  if (n < 1) return 0;
  const cost = costOf(s, i, n);
  if (tierLocked(s, i) || cost > s.spores) return 0;
  s.spores -= cost;
  s.freeUnits -= Math.min(n, freeUnits(s, i));
  s.owned[TIERS[i].id] += n;
  return n;
}

// Base spores/sec gained by buying n more of tier i (synergies included, feats it might unlock not).
export function purchaseGain(s, i, n) {
  const before = baseSps(s);
  s.owned[TIERS[i].id] += n;
  const after = baseSps(s);
  s.owned[TIERS[i].id] -= n;
  return after - before;
}

// A Void producer stays hidden, even as ???, until you own enough Spores of the Void; Shallow Roots hides the later ones.
export const tierLocked = (s, i) => s.voidSpores < (TIERS[i].void || 0) || (inChallenge(s, 'shallow') && i >= SHALLOW_TIERS);

export function tierVisible(s, i) {
  if (tierLocked(s, i)) return false;
  return i === 0 || s.owned[TIERS[i].id] > 0 || s.owned[TIERS[i - 1].id] > 0 || s.runEarned >= TIERS[i].cost * 0.5;
}

// Visible tier with the most production gained per spore for one more unit, or -1.
export function bestValueTier(s) {
  let best = -1, bestRatio = 0;
  TIERS.forEach((t, i) => {
    if (!tierVisible(s, i)) return;
    const r = purchaseGain(s, i, 1) / Math.max(1, costOf(s, i, 1)); // a free one costs 0
    if (r > bestRatio) { best = i; bestRatio = r; }
  });
  return best;
}
