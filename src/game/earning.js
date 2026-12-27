// Gaining spores: taps, time passing, and time away.
import { baseSps, baseTotalRate, clickValue, totalRate, FROZEN } from './production.js';
import { seasonLeft } from './seasons.js';
import { symbiontOffline } from './symbionts.js';
import { inChallenge } from './challenge-list.js';
import { stockLarder } from './auto.js';

const OFFLINE_MIN_SECONDS = 30;

// Hands Tied: taps do nothing once a producer grows (before that, they buy the first one).
export const tapsBlocked = s => inChallenge(s, 'still') && baseSps(s) > 0;

export function earn(s, x) {
  if (!(x > 0) || !isFinite(x)) return;
  s.spores += x; s.runEarned += x; s.lifetimeEarned += x; s.seedEarned += x;
}

export function click(s, now) {
  if (tapsBlocked(s)) return 0;
  const v = clickValue(s, now);
  earn(s, v);
  s.clicks++; s.runClicks++; s.clickEarned += v;
  if (now - s.burstStart >= 1000) { s.burstStart = now; s.burstTaps = 0; }
  s.burstTaps++;
  return v;
}

// Advances dt seconds ending at `now` (epoch ms), splitting at buff expiries and season changes,
// so a long gap never applies a short buff, or one season's boost, to the whole span.
export function tick(s, dt, now) {
  if (!(dt > 0)) return;
  let t = now - dt * 1000;
  while (dt > 1e-9) {
    s.buffs = s.buffs.filter(b => b.until > t);
    const nextEnd = s.buffs.reduce((m, b) => Math.min(m, b.until), Infinity);
    const span = Math.min(dt, (nextEnd - t) / 1000, seasonLeft(s));
    const gain = totalRate(s, t) * span;
    earn(s, gain); stockLarder(s, gain);
    s.playTime += span; t += span * 1000; dt -= span;
  }
  s.buffs = s.buffs.filter(b => b.until > now);
}

// Offline gains run at 50% (100% with Dormancy), for at most 24h (72h with Dormancy, ×2 with Deep Hibernation).
// Frozen doubles them (undoing its slower production first), and mastering it adds a quarter. Oak Roots add 10% per level.
export const offlineEfficiency = s => (s.mutations.dormancy ? 1 : 0.5) * (s.world === 'frozen' ? 2 / FROZEN : 1) * (s.mastered.frozen ? 1.25 : 1) * symbiontOffline(s);
// Spores/sec while away, Twitching Cap included.
export const offlineRate = s => baseTotalRate(s) * offlineEfficiency(s);

// Grants gains for time away. Returns { gain, seconds } (seconds = credited, after cap).
export function applyOffline(s, seconds) {
  if (seconds < OFFLINE_MIN_SECONDS) return { gain: 0, seconds: 0 };
  const cap = (s.mutations.dormancy ? 72 * 3600 : 24 * 3600) * (s.mutations.hibernate ? 2 : 1);
  const credited = Math.min(seconds, cap);
  let gain = 0;
  // One step per season: at most 576 for 144h away.
  for (let left = credited; left > 1e-9;) {
    const span = Math.min(left, seasonLeft(s));
    gain += offlineRate(s) * span;
    s.playTime += span; left -= span;
  }
  earn(s, gain);
  return { gain, seconds: credited };
}
