// Multipliers and spores/sec: everything derived from the state, nothing mutated.
import { TIERS } from './tiers.js';
import { UPGRADE_BY_ID, countKind } from './upgrades.js';
import { buffMult, prodBuff } from './buffs.js';
import { seasonBoosted } from './seasons.js';

// Twitching Cap's taps per second: 2, 4 with No-Hands, none during Hands Tied.
export const autotapPerSec = s => (!s.mutations.autotap || s.challenge === 'still' ? 0 : s.challengesDone.still ? 4 : 2);

export const seedBonus = s => (s.mutations.vigor ? 0.15 : 0.10); // per unspent Seed
export const featBonus = s => (s.mutations.mycorrhiza ? 0.02 : 0.01); // per feat
export const forageBonus = s => 0.01 * Math.min(s.forageStreak, 30); // daily forage streak (forage.js)

export function globalMult(s) {
  let m = (1 + seedBonus(s) * s.seeds) * (1 + featBonus(s) * Object.keys(s.achievements).length);
  m *= 1 + forageBonus(s);
  m *= Math.pow(1.5, countKind(s, u => u.kind === 'global'));
  if (s.mutations.hyperbloom) m *= 3;
  m *= Math.pow(1.25, s.roots);
  m *= Math.pow(2, s.voidSpores);
  if (s.challengesDone.thin) m *= 2; // Rich Soil
  if (s.challenge === 'thin') m *= 0.5;
  return m;
}

// Production of one unit of tier i, before buffs (the season's ×2 included).
export function tierUnitRate(s, i) {
  let m = Math.pow(2, countKind(s, u => u.kind === 'tier' && u.tier === i));
  if (seasonBoosted(s, i)) m *= 2;
  for (const id in s.upgrades) { const u = UPGRADE_BY_ID[id]; if (u.kind === 'synergy' && u.tier === i) m *= 1 + 0.01 * s.owned[TIERS[u.src].id]; }
  return TIERS[i].rate * m * globalMult(s);
}

// Spores/sec from producers, before buffs.
export function baseSps(s) {
  let total = 0;
  TIERS.forEach((t, i) => { if (s.owned[t.id]) total += s.owned[t.id] * tierUnitRate(s, i); });
  return total;
}

export const sps = (s, now) => baseSps(s) * prodBuff(s, now);

// Tap value without glowcap buffs.
export const baseClickValue = s => Math.pow(2, countKind(s, u => u.kind === 'click')) + 0.01 * countKind(s, u => u.kind === 'clickSps') * baseSps(s);

export function clickValue(s, now) {
  const flat = Math.pow(2, countKind(s, u => u.kind === 'click'));
  const frac = 0.01 * countKind(s, u => u.kind === 'clickSps');
  return (flat + frac * sps(s, now)) * buffMult(s, 'click', now);
}

// Everything earned per second without tapping: producers plus Twitching Cap's taps.
export const totalRate = (s, now) => sps(s, now) + clickValue(s, now) * autotapPerSec(s);
