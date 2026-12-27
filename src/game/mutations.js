// Mutations: the prestige shop, paid in Seeds, kept across sporulations.
import { localize } from './i18n.js';
import { inChallenge } from './challenge-list.js';

export const MUTATIONS = [
  { id: 'headstart',  name: 'Spore Bank',       cost: 1,  desc: 'Start every run with 10 Hyphae and 5 Puffballs.' },
  { id: 'dormancy',   name: 'Dormancy',         cost: 2,  desc: 'Offline gains at 100% (from 50%), up to 72h (from 24h).' },
  { id: 'autotap',    name: 'Twitching Cap',    cost: 3,  desc: 'The mushroom taps itself twice per second.' },
  { id: 'glowlure',   name: 'Glowlure',         cost: 5,  desc: 'Glowcaps appear twice as often.' },
  { id: 'memory',     name: 'Muscle Memory',    cost: 8,  desc: 'Keep tap upgrades when you sporulate.' },
  { id: 'thrift',     name: 'Efficient Growth', cost: 20, desc: 'Producer price growth 1.15 → 1.14.' },
  { id: 'vigor',      name: 'Spore Vigor',      cost: 40, desc: 'Each unspent Seed gives +15% production (from +10%).' },
  { id: 'hyperbloom', name: 'Hyperbloom',       cost: 100, desc: 'All production ×3.' },
  { id: 'glowbloom',  name: 'Glowbloom',        cost: 150, desc: 'Glowcap effects last twice as long.' },
  { id: 'rootstock',  name: 'Rootstock',        cost: 300, desc: 'Keep 10% of each producer when you sporulate.' },
  { id: 'hibernate',  name: 'Deep Hibernation', cost: 500, desc: 'Offline gains build up for twice as long.' },
  { id: 'mycorrhiza', name: 'Mycorrhiza',       cost: 1000, desc: 'Each feat gives +2% production (from +1%).' },
  // Repeatable: its level is s.roots, not a flag in s.mutations.
  { id: 'roots',      name: 'Deep Roots',       cost: 100, repeatable: true, desc: '+25% production per level. The price doubles each level.' },
];
localize(MUTATIONS, 'name', 'desc');
export const MUTATION_BY_ID = Object.fromEntries(MUTATIONS.map(m => [m.id, m]));

export const mutationCost = (s, m) => (m.repeatable ? m.cost * Math.pow(2, s.roots) : m.cost);
export const mutationOwned = (s, m) => (m.repeatable ? s.roots > 0 : !!s.mutations[m.id]);

// Spore Bank: the run starts with at least 10 Hyphae and 5 Puffballs.
export function applyHeadstart(s) {
  s.owned.hypha = Math.max(s.owned.hypha, 10);
  s.owned.puffball = Math.max(s.owned.puffball, 5);
}

// Unaltered: nothing can be bought.
export const mutationsBlocked = s => inChallenge(s, 'pure');

export function buyMutation(s, id) {
  const m = MUTATION_BY_ID[id];
  if (!m || mutationsBlocked(s) || (!m.repeatable && s.mutations[id]) || s.seeds < mutationCost(s, m)) return false;
  s.seeds -= mutationCost(s, m);
  if (m.repeatable) s.roots++;
  else s.mutations[id] = true;
  if (id === 'headstart') applyHeadstart(s);
  return true;
}

// Seeds spent on mutations: flags plus every Deep Roots level (100 + 200 + … = 100 × (2^level − 1)).
export function mutationRefund(s) {
  let n = 0;
  for (const m of MUTATIONS) n += m.repeatable ? m.cost * (Math.pow(2, s.roots) - 1) : s.mutations[m.id] ? m.cost : 0;
  return n;
}
