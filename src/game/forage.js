// Daily forage: once per local calendar day, a bonus of 30 minutes of production. Foraging on
// consecutive days builds a streak worth +1% production per day (production.js), up to +30%.
import { baseSps } from './production.js';
import { earn } from './earning.js';

export const FORAGE_STREAK_MAX = 30;
const yesterday = d => { const y = new Date(d); y.setDate(y.getDate() - 1); return y.toDateString(); };

export const forageReady = (s, d) => s.forageDay !== d.toDateString();
export const forageGain = s => Math.max(100, baseSps(s) * 1800);

// `d` is the current Date. Returns the spores gained, 0 if already foraged today.
export function forage(s, d) {
  if (!forageReady(s, d)) return 0;
  s.forageStreak = s.forageDay === yesterday(d) ? s.forageStreak + 1 : 1;
  s.forageDay = d.toDateString();
  const gain = forageGain(s);
  earn(s, gain);
  return gain;
}

// A day without foraging breaks the streak (checked when the day changes, see markDay).
export function expireForage(s, d) {
  if (s.forageDay !== d.toDateString() && s.forageDay !== yesterday(d)) s.forageStreak = 0;
}
