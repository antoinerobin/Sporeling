// Automation, unlocked by Spores of the Void: producer autobuyer, upgrade autobuyer, auto-feed, auto-sporulate,
// auto-return to the Void (its rule is in void.js), auto-Panspermia (panspermia.js).
import { TIERS } from './tiers.js';
import { localize } from './i18n.js';
import { buyTier } from './producers.js';
import { buyAllUpgrades } from './upgrades.js';
import { seedsPending, STAR_PERK_AT } from './prestige.js';
import { inChallenge, challengeScope } from './challenge-list.js';
import { feedFromLarder } from './symbionts.js';

export const AUTO_UNLOCK = { producers: 1, upgrades: 2, feed: 2, sporulate: 3, void: 4 }; // Spores of the Void needed
export const AUTO_STARS = { producers: STAR_PERK_AT.auto, upgrades: STAR_PERK_AT.auto, feed: STAR_PERK_AT.auto, sporulate: STAR_PERK_AT.auto, void: STAR_PERK_AT.void }; // or Star Spores earned
export const AUTO_NAMES = localize([{ producers: 'Producer autobuyer', upgrades: 'Upgrade autobuyer', feed: 'Auto-feed for symbionts', sporulate: 'Auto-sporulate', void: 'Auto-return to the Void' }], 'producers', 'upgrades', 'feed', 'sporulate', 'void')[0];
// Wild Growth: none.
export const autoUnlocked = (s, k) => !inChallenge(s, 'wild') && (s.voidSpores >= AUTO_UNLOCK[k] || s.starTotal >= AUTO_STARS[k]);
export const FEED_SHARES = [0, 10, 25, 50]; // % of income auto-feed can take
export const UPGRADE_AUTO_MS = 3000;
export const SEEDS_X = [0.1, 1000]; // allowed range of the auto-sporulate multiple
export const MINUTES = [1, 10000];  // allowed range of the auto-sporulate run length
export const VOID_N = [1, 100];       // allowed range of the pending Spores of the Void (auto-return) or Star Spores (auto-Panspermia)
export const HOURS = [0.1, 1000];     // allowed range of the auto-return's cycle length, and auto-Panspermia's world length

const autoFeeds = s => s.auto.feed > 0 && autoUnlocked(s, 'feed') && Object.keys(s.symbionts).length > 0;
// Auto-feed: sets its share of an income aside for the symbionts, or the autobuyers would spend it before a level is paid.
export function stockLarder(s, gain) {
  if (!autoFeeds(s)) return;
  const x = gain * s.auto.feed / 100;
  s.spores -= x; s.larder += x;
}

// Feeds the symbionts from the larder, buys each toggled producer once in `mode` (1 | 10 | 100 | 'max'), most expensive first, and every few seconds
// every affordable upgrade if that is on. Returns true if anything was bought.
export function autoBuy(s, mode, now) {
  let any = autoFeeds(s) && feedFromLarder(s);
  if (autoUnlocked(s, 'producers')) {
    for (let i = TIERS.length - 1; i >= 0; i--) if (s.auto.tiers[TIERS[i].id] && buyTier(s, i, mode)) any = true;
  }
  if (autoUnlocked(s, 'upgrades') && s.auto.upgrades && !(now - s.autoUpgradeAt < UPGRADE_AUTO_MS)) {
    s.autoUpgradeAt = now;
    if (buyAllUpgrades(s)) any = true;
  }
  return any;
}

// Whether auto-sporulate should fire now. Never during a run challenge, which sporulating would end unfinished.
export function autoSporulateDue(s, now) {
  const a = s.auto, pending = seedsPending(s);
  if (!autoUnlocked(s, 'sporulate') || challengeScope(s) === 'run' || pending < 1) return false;
  if (a.sporulate === 'seeds') return pending >= a.seedsX * Math.max(1, s.seedsTotal);
  if (a.sporulate === 'time') return now - s.runStart >= a.minutes * 60000;
  return false;
}

// Whether this reset (sporulate, void or star) goes ahead without its confirm dialog. Until the player picks, only
// Sporulate does, once auto-sporulate is unlocked.
export const skipsConfirm = (s, reset) => s.settings.skip[reset] ?? (reset === 'sporulate' && autoUnlocked(s, 'sporulate'));

export const clamp = (v, [lo, hi]) => Math.min(hi, Math.max(lo, v));
