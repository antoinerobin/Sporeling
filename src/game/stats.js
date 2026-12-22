// Statistics that need upkeep: the production chart and the day streak.
import { baseSps } from './production.js';
import { expireForage } from './forage.js';

export const HISTORY_MAX = 240; // ponytail: last 4h of a run only; downsample older points if longer charts matter

// Records base spores/sec once a minute for the Stats chart.
export function sampleHistory(s, now) {
  if (now - s.historyAt < 60000) return;
  s.historyAt = now;
  s.history.push(baseSps(s));
  if (s.history.length > HISTORY_MAX) s.history.shift();
}

// Tracks consecutive calendar days played, in local time. `d` is the current Date.
export function markDay(s, d) {
  const day = d.toDateString();
  if (day === s.lastDay) return;
  const y = new Date(d); y.setDate(y.getDate() - 1);
  s.dayStreak = s.lastDay === y.toDateString() ? s.dayStreak + 1 : 1;
  s.lastDay = day;
  expireForage(s, d);
}
