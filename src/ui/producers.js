// The Growth column: one row per producer, and the ×1 / ×10 / ×100 / Max switch.
import * as G from '../game/index.js';
import { $, el, setText, setClass } from './dom.js';
import { S } from './state.js';
import { eta } from './eta.js';
import { checkAch } from './feats.js';
import { render } from './render.js';

const fmt = G.fmt;
let buyMode = 1;
let rows = [];

export function initProducers() {
  rows = G.TIERS.map((t, i) => {
    const b = el('button', 'prod');
    b.type = 'button';
    b.dataset.i = i;
    const icon = el('span', 'icon', t.icon); icon.setAttribute('aria-hidden', 'true');
    const name = el('span', 'name', t.name);
    const owned = el('span', 'owned', '0');
    const meta = el('span', 'meta');
    const cost = el('span', 'cost');
    meta.append(cost, el('span', null, ' · '), el('span', 'rate'));
    b.append(icon, name, owned, meta);
    $('producers').appendChild(b);
    return { b, name, owned, cost, rate: meta.lastChild, icon };
  });

  $('producers').addEventListener('click', e => {
    const b = e.target.closest('.prod');
    if (!b || b.classList.contains('mystery')) return;
    if (G.buyTier(S, +b.dataset.i, buyMode)) { checkAch(); render(); }
  });

  document.querySelector('.seg').addEventListener('click', e => {
    const b = e.target.closest('button[data-mode]');
    if (!b) return;
    buyMode = b.dataset.mode === 'max' ? 'max' : +b.dataset.mode;
    document.querySelectorAll('.seg button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    render();
  });
}

export function renderProducers(now) {
  const total = G.sps(S, now) || 1, rate = G.totalRate(S, now), base = G.baseSps(S);
  const best = G.TIERS.filter((t, i) => G.tierVisible(S, i)).length > 1 ? G.bestValueTier(S) : -1;
  let shownMystery = false;
  G.TIERS.forEach((t, i) => {
    const r = rows[i];
    const visible = G.tierVisible(S, i);
    const mystery = !visible && !shownMystery; // the next undiscovered producer shows as ???
    if (mystery) shownMystery = true;
    r.b.hidden = !visible && !mystery;
    setClass(r.b, 'mystery', mystery);
    r.b.disabled = mystery;
    if (mystery) {
      r.b.removeAttribute('aria-label'); r.b.title = '';
      setText(r.name, '???'); setText(r.icon, '❔'); setText(r.owned, '');
      setText(r.cost, fmt(t.cost)); setText(r.rate, 'Keep growing to discover');
      setClass(r.b, 'poor', true);
      return;
    }
    if (!visible) return;
    setText(r.name, t.name); setText(r.icon, t.icon);
    const owned = S.owned[t.id];
    const n = buyMode === 'max' ? Math.max(1, G.maxAffordable(S, i)) : buyMode;
    const cost = G.costOf(S, i, n);
    const unit = G.tierUnitRate(S, i) * G.buffMult(S, 'prod', now);
    setText(r.owned, String(owned));
    setText(r.cost, (n > 1 ? `×${n} ` : '') + fmt(cost) + eta(cost, rate));
    const gain = G.purchaseGain(S, i, n);
    const gainText = `+${fmt(gain * G.buffMult(S, 'prod', now))}/s` + (base > 0 ? ` (+${gain / base < 1e-3 ? '<0.1' : fmt(gain / base * 100, 1)}%)` : '');
    setText(r.rate, owned ? `${gainText} · ${fmt(unit * owned)}/s now (${Math.floor(unit * owned / total * 100)}%)` : gainText);
    setClass(r.b, 'poor', cost > S.spores);
    setClass(r.b, 'best', i === best);
    r.b.setAttribute('aria-label', `${t.name}, owned ${owned}. Buy ${n} for ${fmt(cost)} spores, ${gainText}.${i === best ? ' Best value.' : ''}`);
    r.b.title = t.flavor;
  });
}
