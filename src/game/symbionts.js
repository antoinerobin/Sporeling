// Symbionts: partner organisms fed with spores. The active ones are the keys of s.symbionts, with their level; levels last
// a whole Void cycle, sporulations included. Each effect is a check on symbiontLevel where it applies. Ids are stored in saves.
import { localize } from './i18n.js';
import { hasPerk } from './prestige.js';

export const SYMBIONTS_AT = 10;  // sporulations before they unlock
export const FEED_BASE = 1e10;   // spores for the first level, ×10 for each one after it
export const SYMBIONT_MAX = 250; // highest level a save can hold: beyond, prices leave what a float can hold

export const SYMBIONTS = [
  { id: 'springtail', icon: '🦗', name: 'Springtails',     desc: 'Producer prices −1% per level.' },
  { id: 'ants',       icon: '🐜', name: 'Leafcutter Ants', desc: 'Tap power ×1.25 per level.' },
  { id: 'beetle',     icon: '🪲', name: 'Fungus Beetles',  desc: 'Glowcaps appear 5% more often per level.' },
  { id: 'oak',        icon: '🌳', name: 'Oak Roots',       desc: 'Offline gains +10% per level.' },
];
localize(SYMBIONTS, 'name', 'desc');
export const SYMBIONT_BY_ID = Object.fromEntries(SYMBIONTS.map(c => [c.id, c]));

export const symbiontsUnlocked = s => s.prestiges >= SYMBIONTS_AT;
export const symbiontActive = (s, id) => Object.hasOwn(s.symbionts, id);
export const symbiontLevel = (s, id) => s.symbionts[id] || 0;
const activeCount = s => Object.keys(s.symbionts).length;

// The effects.
export const symbiontPrice = s => Math.pow(0.99, symbiontLevel(s, 'springtail'));      // producer prices
export const symbiontTaps = s => Math.pow(1.25, symbiontLevel(s, 'ants'));              // tap power
export const symbiontGlow = s => 1 + 0.05 * symbiontLevel(s, 'beetle');                // glowcap rate
export const symbiontOffline = s => 1 + 0.1 * symbiontLevel(s, 'oak');                 // offline gains

// Two at first, a third with a Void milestone, a fourth with a star.
export const symbiontSlots = s => 2 + (hasPerk(s, 'slot') ? 1 : 0) + (s.stars.kinship ? 1 : 0);

// Whether `id` can move in: into a free slot, or in the place of the active symbiont `out`.
export const canHost = (s, id, out = '') => symbiontsUnlocked(s) && Object.hasOwn(SYMBIONT_BY_ID, id) && !symbiontActive(s, id)
  && (out ? symbiontActive(s, out) : activeCount(s) < symbiontSlots(s));

// Moves `id` in at level 0. The one it replaces loses its levels.
export function hostSymbiont(s, id, out = '') {
  if (!canHost(s, id, out)) return false;
  if (out) delete s.symbionts[out];
  s.symbionts[id] = 0;
  return true;
}

export const feedCost = (s, id) => FEED_BASE * Math.pow(10, symbiontLevel(s, id));

// One more level, paid from the larder (what auto-feed set aside) first, then from the bank.
export function feedSymbiont(s, id) {
  if (!symbiontActive(s, id) || symbiontLevel(s, id) >= SYMBIONT_MAX) return false;
  const cost = feedCost(s, id), stored = Math.min(s.larder, cost);
  if (cost - stored > s.spores) return false;
  s.larder -= stored; s.spores -= cost - stored;
  s.symbionts[id]++;
  return true;
}

// Auto-feed's turn: the active symbionts, lowest level first, from the larder alone. Returns whether any grew.
export function feedFromLarder(s) {
  let any = false;
  for (;;) {
    const id = Object.keys(s.symbionts).sort((a, b) => s.symbionts[a] - s.symbionts[b])[0];
    if (!id || feedCost(s, id) > s.larder || !feedSymbiont(s, id)) return any;
    any = true;
  }
}

// A new Void cycle: the same symbionts at level 0, as many as there are slots left, and an empty larder.
export function resetSymbionts(s) {
  s.symbionts = Object.fromEntries(Object.keys(s.symbionts).slice(0, symbiontSlots(s)).map(id => [id, 0]));
  s.larder = 0;
}
