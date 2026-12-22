// The Stats tab: figures, the production chart and the last sporulations. Redrawn at most once a second.
import * as G from '../game/index.js';
import { $, el } from './dom.js';
import { S } from './state.js';

const fmt = G.fmt;
let drawnAt = 0;
export const resetStats = () => { drawnAt = 0; };

export function renderStats(now) {
  if (now - drawnAt <= 1000) return;
  drawnAt = now;
  const rows = [
    ['Spores this run', fmt(S.runEarned)],
    ['Spores all time', fmt(S.lifetimeEarned)],
    ['Production', fmt(G.totalRate(S, now)) + '/s'],
    ['Production multiplier', '×' + fmt(G.globalMult(S))],
    ['Taps', fmt(S.clicks, 0)],
    ['Spores from taps', fmt(S.clickEarned)],
    ['Glowcaps caught', fmt(S.glowcaps, 0)],
    ['Producers owned', fmt(G.TIERS.reduce((a, t) => a + S.owned[t.id], 0), 0)],
    ['Upgrades this run', String(Object.keys(S.upgrades).length)],
    ['Sporulations', String(S.prestiges)],
    ['Seeds (unspent / earned)', `${S.seeds} / ${S.seedsTotal}`],
    ...(G.voidUnlocked(S) ? [['Spores of the Void', fmt(S.voidSpores, 0)], ['Returns to the Void', fmt(S.voids, 0)]] : []),
    ['This run', G.fmtTime((now - S.runStart) / 1000)],
    ['Time played', G.fmtTime(S.playTime)],
  ];
  renderChart();
  $('stats').replaceChildren(...rows.flatMap(([k, v]) => [el('dt', null, k), el('dd', null, v)]));
  renderRuns();
}

// Last sporulations and returns to the Void, newest first. A falling Seeds/hour means Seeds have stopped scaling.
function renderRuns() {
  const n = (k, one) => `Last ${k} ${one}${k > 1 ? 's' : ''}`;
  $('runs').replaceChildren(...[
    table(n(S.runs.length, 'sporulation'), ['Run length', 'Seeds', 'Seeds / hour'],
      S.runs.map(r => [G.fmtTime(r.sec), fmt(r.seeds, 0), r.sec ? fmt(r.seeds / r.sec * 3600) : '—'])),
    table(n(S.voidRuns.length, 'Void cycle'), ['Cycle length', 'Sporulations', 'Seeds', 'Spores of the Void'],
      S.voidRuns.map(r => [G.fmtTime(r.sec), fmt(r.runs, 0), fmt(r.seeds, 0), '+' + fmt(r.gain, 0)])),
  ].filter(Boolean));
}

// rows oldest first; shown newest first. null when there are none.
function table(caption, heads, rows) {
  if (!rows.length) return null;
  const t = el('table', 'runs');
  const tr = cells => { const r = el('tr'); r.append(...cells); return r; };
  t.append(el('caption', null, caption));
  t.append(tr(heads.map(h => { const c = el('th', null, h); c.scope = 'col'; return c; })));
  for (const r of [...rows].reverse()) t.append(tr(r.map(v => el('td', null, v))));
  return t;
}

// Production this run as an inline SVG line, log scale (production grows by orders of magnitude).
function renderChart() {
  const h = S.history, box = $('chart');
  if (h.length < 2) { box.replaceChildren(el('p', 'muted small', 'A production chart appears here after a couple of minutes.')); return; }
  const ys = h.map(v => Math.log10(v + 1)), lo = Math.min(...ys), hi = Math.max(...ys), span = hi - lo || 1;
  const pts = ys.map((y, i) => `${(i / (ys.length - 1) * 300).toFixed(1)},${(76 - (y - lo) / span * 72).toFixed(1)}`).join(' ');
  box.innerHTML = `<svg viewBox="0 0 300 80" preserveAspectRatio="none" role="img" aria-label="Production over the last ${h.length} minutes, from ${fmt(h[0])} to ${fmt(h[h.length - 1])} per second"><polyline points="${pts}" fill="none" vector-effect="non-scaling-stroke"/></svg>`;
  box.append(el('div', 'chart-legend muted small', `Production before boosts, last ${G.fmtTime(h.length * 60)} · ${fmt(Math.pow(10, lo) - 1)} → ${fmt(Math.pow(10, hi) - 1)}/s`));
}
