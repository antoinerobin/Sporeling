// Multipliers and spores/sec: everything derived from the state, nothing mutated.
import { TIERS } from './tiers.js';
import { UPGRADE_BY_ID, countKind } from './upgrades.js';
import { buffMult, prodBuff } from './buffs.js';
import { seasonBoosted } from './seasons.js';
import { HOT_TIER } from './worlds.js';
import { symbiontTaps } from './symbionts.js';
import { inChallenge, rewardValue } from './challenge-list.js';

// Twitching Cap's taps per second: 2, 4 and up with No-Hands, none during Hands Tied.
export const autotapPerSec = s => (!s.mutations.autotap || inChallenge(s, 'still') ? 0 : rewardValue(s, 'still') || 2);

export const seedBonus = s => (s.mutations.vigor ? 0.15 : 0.10); // per unspent Seed
// Per feat: 1%, 2% with Mycorrhiza, 1% more and up with Afterglow, none during Lightless.
export const featBonus = s => (inChallenge(s, 'dark') ? 0 : (s.mutations.mycorrhiza ? 0.02 : 0.01) + rewardValue(s, 'dark') / 100);
export const forageBonus = s => 0.01 * Math.min(s.forageStreak, 30); // daily forage streak (forage.js)

// Production from n Spores of the Void: ×2 each, ×4 from the 6th on, or the later Void cycles stall.
export const voidMult = n => Math.pow(2, n + Math.max(0, n - 5));
// The same for this colony: Hollow Star makes each count ×1.1.
export const voidProduction = (s, n = s.voidSpores) => voidMult(n * (rewardValue(s, 'forgotten') || 1));

export const FROZEN = 0.75; // Frozen's production, which offline gains make up for (earning.js)

export function globalMult(s) {
  let m = (1 + seedBonus(s) * s.seeds) * (1 + featBonus(s) * Object.keys(s.achievements).length);
  m *= 1 + forageBonus(s);
  m *= Math.pow(1.5, countKind(s, u => u.kind === 'global'));
  if (s.mutations.hyperbloom) m *= 3;
  m *= Math.pow(1.25, s.roots);
  m *= voidProduction(s);
  m *= Math.pow(3, s.starSpores);
  m *= rewardValue(s, 'thin') || 1; // Rich Soil
  m *= rewardValue(s, 'shallow') || 1; // Deep Memory
  if (inChallenge(s, 'thin')) m *= 0.5;
  if (s.world === 'frozen') m *= FROZEN;
  if (s.mastered.earth) m *= 1.25;
  return m;
}

// Volcanic and its mastery: hot producers up, the first ones down.
const heat = (s, i) => (s.world !== 'volcanic' ? 1 : i >= HOT_TIER ? 3 : 0.5) * (s.mastered.volcanic && i >= HOT_TIER ? 1.5 : 1);
const tapMult = s => (s.world === 'humid' ? 0.5 : 1) * symbiontTaps(s);

// Each tier's output per unit from its upgrades, synergies and the season, before the global multiplier. One pass over
// the upgrades for all tiers: this runs many times a second.
function tierRates(s) {
  const r = TIERS.map((t, i) => t.rate * (seasonBoosted(s, i) ? 2 : 1) * heat(s, i));
  for (const id in s.upgrades) {
    const u = UPGRADE_BY_ID[id];
    if (u.kind === 'tier') r[u.tier] *= 2;
    else if (u.kind === 'synergy') r[u.tier] *= 1 + 0.01 * s.owned[TIERS[u.src].id];
  }
  return r;
}

// Production of one unit of tier i, before buffs (the season's ×2 included).
export const tierUnitRate = (s, i) => tierRates(s)[i] * globalMult(s);

// Spores/sec from producers, before buffs.
export function baseSps(s) {
  const r = tierRates(s);
  return TIERS.reduce((sum, t, i) => sum + s.owned[t.id] * r[i], 0) * globalMult(s);
}

export const sps = (s, now) => baseSps(s) * prodBuff(s, now);

// Tap value without glowcap buffs.
export const baseClickValue = s => (Math.pow(2, countKind(s, u => u.kind === 'click')) + 0.01 * countKind(s, u => u.kind === 'clickSps') * baseSps(s)) * tapMult(s);

export function clickValue(s, now) {
  const flat = Math.pow(2, countKind(s, u => u.kind === 'click'));
  const frac = 0.01 * countKind(s, u => u.kind === 'clickSps');
  return (flat + frac * sps(s, now)) * buffMult(s, 'click', now) * tapMult(s);
}

// Everything earned per second without tapping: producers plus Twitching Cap's taps.
export const baseTotalRate = s => baseSps(s) + baseClickValue(s) * autotapPerSec(s); // without glowcap buffs
export const totalRate = (s, now) => sps(s, now) + clickValue(s, now) * autotapPerSec(s);
