// The Stats tab: figures, the production chart and the last sporulations. Redrawn at most once a second.
import * as G from '../game/index.js';
const { t, tn } = G;
import { $, el } from './dom.js';
import { S } from './state.js';

const fmt = G.fmt;
let drawnAt = 0;
export const resetStats = () => { drawnAt = 0; };

export function renderStats(now) {
  if (now - drawnAt <= 1000) return;
  drawnAt = now;
  const rows = [
    [t('Spores this run'), fmt(S.runEarned)],
    [t('Spores all time'), fmt(S.lifetimeEarned)],
    [t('Production'), fmt(G.totalRate(S, now)) + '/s'],
    [t('Production multiplier'), '×' + fmt(G.globalMult(S))],
    [t('Taps'), fmt(S.clicks, 0)],
    [t('Spores from taps'), fmt(S.clickEarned)],
    [t('Glowcaps caught'), fmt(S.glowcaps, 0)],
    [t('Producers owned'), fmt(G.TIERS.reduce((a, t) => a + S.owned[t.id], 0), 0)],
    [t('Upgrades this run'), String(Object.keys(S.upgrades).length)],
    [t('Sporulations'), String(S.prestiges)],
    [t('Seeds (unspent / earned)'), `${S.seeds} / ${S.seedsTotal}`],
    ...(G.voidUnlocked(S) ? [[t('Spores of the Void'), fmt(S.voidSpores, 0)], [t('Returns to the Void'), fmt(S.voids, 0)]] : []),
    ...(G.starsUnlocked(S) ? [[t('Star Spores (unspent / earned)'), `${S.starSpores} / ${S.starTotal}`], [t('Worlds left behind'), fmt(S.worlds, 0)]] : []),
    [t('This run'), G.fmtTime((now - S.runStart) / 1000)],
    [t('Time played'), G.fmtTime(S.playTime)],
  ];
  renderChart();
  $('stats').replaceChildren(...rows.flatMap(([k, v]) => [el('dt', null, k), el('dd', null, v)]));
  renderRuns();
}

// Last sporulations, returns to the Void and worlds, newest first. A falling Seeds/hour means Seeds have stopped scaling.
function renderRuns() {
  $('runs').replaceChildren(...[
    table(tn(S.runs.length, 'Last {n} sporulation', 'Last {n} sporulations', { n: S.runs.length }), [t('Run length'), t('Seeds'), t('Seeds / hour')],
      S.runs.map(r => [G.fmtTime(r.sec), fmt(r.seeds, 0), r.sec ? fmt(r.seeds / r.sec * 3600) : '—'])),
    table(tn(S.voidRuns.length, 'Last {n} Void cycle', 'Last {n} Void cycles', { n: S.voidRuns.length }), [t('Cycle length'), t('Sporulations'), t('Seeds'), t('Spores of the Void')],
      S.voidRuns.map(r => [G.fmtTime(r.sec), fmt(r.runs, 0), fmt(r.seeds, 0), '+' + fmt(r.gain, 0)])),
    table(tn(S.worldRuns.length, 'Last {n} world', 'Last {n} worlds', { n: S.worldRuns.length }), [t('World length'), t('Void cycles'), t('Spores of the Void'), t('Star Spores')],
      S.worldRuns.map(r => [G.fmtTime(r.sec), fmt(r.cycles, 0), fmt(r.spores, 0), '+' + fmt(r.gain, 0)])),
    table(t('Challenge records'), [t('Challenge'), t('Tier'), t('Fastest'), t('Date')], recordRows()),
  ].filter(Boolean));
}

// One row per tier timed, in the order of the Challenges tab once table() has reversed them.
const recordRows = () => [...G.CHALLENGES, ...G.PAIRS].flatMap(c => [1, 2, 3, 4, 5].slice(0, G.tierMax(c)).map(k => ({ c, k, r: S.records[G.recordKey(c, k)] })))
  .filter(x => x.r).map(({ c, k, r }) => [c.name, G.tierMax(c) > 1 ? String(k) : '—', G.fmtTime(r.sec), new Date(r.at).toLocaleDateString(G.lang)]).reverse();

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
  if (h.length < 2) { box.replaceChildren(el('p', 'muted small', t('A production chart appears here after a couple of minutes.'))); return; }
  const ys = h.map(v => Math.log10(v + 1)), lo = Math.min(...ys), hi = Math.max(...ys), span = hi - lo || 1;
  const pts = ys.map((y, i) => `${(i / (ys.length - 1) * 300).toFixed(1)},${(76 - (y - lo) / span * 72).toFixed(1)}`).join(' ');
  box.innerHTML = `<svg viewBox="0 0 300 80" preserveAspectRatio="none" role="img" aria-label="${t('Production over the last {n} minutes, from {a} to {b} per second', { n: h.length, a: fmt(h[0]), b: fmt(h[h.length - 1]) })}"><polyline points="${pts}" fill="none" vector-effect="non-scaling-stroke"/></svg>`;
  box.append(el('div', 'chart-legend muted small', t('Production before boosts, last {time} · {a} → {b}/s', { time: G.fmtTime(h.length * 60), a: fmt(Math.pow(10, lo) - 1), b: fmt(Math.pow(10, hi) - 1) })));
}
