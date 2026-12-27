// Upgrades (bought with spores, lost on sporulate): data, unlocking and buying.
// Ids are stored in saves: never rename or reuse them.
import { TIERS } from './tiers.js';
import { BUFFS } from './buffs.js';
import { t, localize } from './i18n.js';
import { inChallenge, rewardValue } from './challenge-list.js';

export const UPGRADES = [];
const TIER_STEPS = [ // [owned needed, cost × base cost, adjective]
  [1, 10, 'Moist'], [5, 25, 'Branching'], [25, 300, 'Dense'], [50, 1e4, 'Deep-rooted'],
  [100, 1e7, 'Ancient'], [150, 1e10, 'Mythic'], [200, 1e13, 'Eternal'], [250, 1e16, 'Boundless'], [300, 1e19, 'Timeless'],
];
TIERS.forEach((p, i) => TIER_STEPS.forEach(([need, mult, adj], k) => UPGRADES.push({
  id: `t${i}u${k}`, kind: 'tier', tier: i, need, cost: p.cost * mult,
  get name() { return t('{adj} {tier}', { adj: t(adj), tier: p.name }); },
  get desc() { return t('{tier} production ×2.', { tier: p.name }); },
})));
// Synergies: each producer gets +1% per unit owned of the producer four tiers up, so old producers keep mattering.
const SYNERGY_GAP = 4;
TIERS.slice(0, -SYNERGY_GAP).forEach((p, i) => {
  const src = TIERS[i + SYNERGY_GAP];
  UPGRADES.push({ id: `y${i}`, kind: 'synergy', tier: i, src: i + SYNERGY_GAP, cost: src.cost * 100,
    get name() { return `${p.name} × ${src.name}`; },
    get desc() { return t('{tier} production +1% per {src} owned.', { tier: p.name, src: src.name }); } });
});
[['Firm Tap', 100], ['Calloused Fingers', 2000], ['Spore Slap', 5e4], ['Thunder Palm', 5e6], ['Mycokinesis', 5e8]]
  .forEach(([name, cost], k) => UPGRADES.push(k < 2
    ? { id: `c${k}`, kind: 'click', cost, name, desc: 'Tap power ×2.' }
    : { id: `c${k}`, kind: 'clickSps', cost, name, desc: 'Each tap also yields +1% of your spores/sec.' }));
[['Symbiotic Touch', 1e5], ['Shared Hunger', 1e7], ['Root Handshake', 1e9], ['One With the Mat', 1e11], ['Total Communion', 1e13]]
  .forEach(([name, cost], k) => UPGRADES.push({ id: `s${k}`, kind: 'clickSps', cost, name, desc: 'Each tap also yields +1% of your spores/sec.' }));
[['Leaf Litter', 5e4], ['Rich Compost', 5e6], ['Rainy Season', 5e8], ['Nutrient Web', 5e10],
 ['Old Growth', 5e12], ['Primordial Ooze', 5e14], ['Starfall Soil', 5e16],
 ['Stellar Humus', 5e18], ['Dark Loam', 5e20]]
  .forEach(([name, cost], k) => UPGRADES.push({ id: `g${k}`, kind: 'global', cost, name, desc: 'All production ×1.5.' }));
UPGRADES.push({ id: 'glow0', kind: 'glowRate', cost: 1e6, name: 'Glow Bait', desc: 'Glowcaps appear 30% more often.' });
UPGRADES.push({ id: 'glow1', kind: 'glowTime', cost: 1e8, name: 'Lingering Light', desc: 'Glowcap effects last 50% longer.' });
localize(UPGRADES, 'name', 'desc');

export const UPGRADE_BY_ID = Object.fromEntries(UPGRADES.map(u => [u.id, u]));
export const KEEP_ON_MEMORY = new Set(['click', 'clickSps']); // kinds kept by Muscle Memory

// Number of owned upgrades matching pred.
export const countKind = (s, pred) => { let n = 0; for (const id in s.upgrades) if (pred(UPGRADE_BY_ID[id])) n++; return n; };

export function upgradeUnlocked(s, u) {
  if (s.upgrades[u.id] || inChallenge(s, 'bare')) return false;
  if (u.kind === 'tier') return s.owned[TIERS[u.tier].id] >= u.need;
  if (u.kind === 'synergy') return s.owned[TIERS[u.tier].id] >= 25 && s.owned[TIERS[u.src].id] >= 10;
  return s.runEarned >= u.cost * 0.25;
}

// Bargain Bloom halves upgrade prices, Lean Growth divides them. tick() drops expired buffs, so presence is enough.
export const upgradeCost = (s, u) => u.cost * (s.buffs.some(b => b.kind === 'discount') ? BUFFS.discount.mult : 1) / (rewardValue(s, 'bare') || 1);

export const availableUpgrades = s => UPGRADES.filter(u => upgradeUnlocked(s, u)).sort((a, b) => a.cost - b.cost);

// The Upgrades tab's list, with the player's filters: { bought, affordable, sort: 'price' | 'producer' }. Bought ones go last.
export function listUpgrades(s, { bought, affordable, sort }) {
  const by = list => (sort === 'producer' ? list.sort((a, b) => (a.tier ?? TIERS.length) - (b.tier ?? TIERS.length) || a.cost - b.cost) : list.sort((a, b) => a.cost - b.cost));
  const list = by(availableUpgrades(s).filter(u => !affordable || upgradeCost(s, u) <= s.spores));
  return bought ? [...list, ...by(UPGRADES.filter(u => s.upgrades[u.id]))] : list;
}

export function buyUpgrade(s, id) {
  const u = UPGRADE_BY_ID[id];
  const cost = u && upgradeCost(s, u);
  if (!u || !upgradeUnlocked(s, u) || s.spores < cost) return false;
  s.spores -= cost;
  s.upgrades[id] = true;
  return true;
}

// Buys available upgrades cheapest first until the next one is unaffordable. Returns how many were bought.
export function buyAllUpgrades(s) {
  let n = 0;
  for (const u of availableUpgrades(s)) { if (!buyUpgrade(s, u.id)) break; n++; }
  return n;
}
