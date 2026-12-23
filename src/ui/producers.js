// The Growth column: one row per producer, and the ×1 / ×10 / ×100 / Max switch.
import * as G from '../game/index.js';
const { t, tn } = G;
import { $, el, setText, setClass, setBar } from './dom.js';
import { S } from './state.js';
import { eta } from './eta.js';
import { floater } from './toast.js';
import { checkAch } from './feats.js';
import { render } from './render.js';

const fmt = G.fmt;
const NEEDS = G.UPGRADES.filter(u => u.kind === 'tier' && u.tier === 0).map(u => u.need); // the same for every producer
// Units owned at which a producer unlocks its next upgrade; undefined once it has them all.
const nextNeed = owned => NEEDS.find(n => n > owned);
let buyMode = 1;
export const getBuyMode = () => buyMode; // the producer autobuyer buys in this amount
let rows = [];

export function initProducers() {
  rows = G.TIERS.map((t, i) => {
    const b = el('button', 'prod');
    b.type = 'button';
    b.dataset.i = i;
    const icon = el('span', 'icon', t.icon); icon.setAttribute('aria-hidden', 'true');
    const name = el('span', 'name', t.name);
    const owned = el('span', 'owned', '0'), bar = el('progress', 'bar'); // the bar fills up to the next upgrade
    bar.max = 1; bar.setAttribute('aria-hidden', 'true');
    const own = el('span', 'own'); own.append(owned, bar);
    const wait = el('span', 'wait'), rate = el('span', 'rate'), meta = el('span', 'meta'); meta.append(wait, rate);
    meta.dataset.best = G.t('best value'); // shown by CSS on the best-value row
    const cost = el('span', 'cost'), gain = el('span', 'gain');
    const buy = el('span', 'buy'); buy.append(cost, gain);
    b.append(icon, name, own, buy, meta);
    const auto = el('button', 'auto-tog', G.t('Auto'));
    auto.type = 'button'; auto.dataset.id = t.id;
    auto.setAttribute('aria-label', G.t('Autobuy {name}', { name: t.name })); auto.title = G.t('Buy whenever affordable, in the amount picked above');
    const row = el('div', 'prow');
    row.append(b, auto);
    $('producers').appendChild(row);
    return { row, b, name, owned, own, bar, cost, wait, rate, gain, icon, auto };
  });

  $('producers').addEventListener('click', e => {
    const b = e.target.closest('.prod');
    if (!b || b.classList.contains('mystery')) return;
    const n = G.buyTier(S, +b.dataset.i, buyMode);
    if (!n) return;
    if (e.detail) floater(e.clientX, e.clientY, '+' + n); // not for keyboard presses
    checkAch(); render();
  });
  $('producers').addEventListener('click', e => {
    const id = e.target.closest('.auto-tog')?.dataset.id;
    if (!id) return;
    if (S.auto.tiers[id]) delete S.auto.tiers[id]; else S.auto.tiers[id] = true;
    render();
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
  const autoOn = G.autoUnlocked(S, 'producers');
  G.TIERS.forEach((t, i) => {
    const r = rows[i];
    const visible = G.tierVisible(S, i);
    const mystery = !visible && !shownMystery && !G.tierLocked(S, i); // the next undiscovered producer shows as ???
    if (mystery) shownMystery = true;
    r.row.hidden = !visible && !mystery;
    r.auto.hidden = !autoOn || !visible;
    r.auto.setAttribute('aria-pressed', String(!!S.auto.tiers[t.id]));
    setClass(r.b, 'mystery', mystery);
    r.b.disabled = mystery;
    if (mystery) {
      r.b.removeAttribute('aria-label'); r.b.title = '';
      setText(r.name, '???'); setText(r.icon, '❓'); r.own.hidden = true;
      setText(r.cost, fmt(t.cost)); setText(r.wait, ''); setText(r.gain, ''); setText(r.rate, G.t('Keep growing to discover'));
      setClass(r.b, 'poor', true);
      return;
    }
    if (!visible) return;
    const boost = G.seasonBoosted(S, i) ? G.season(S) : null;
    setText(r.name, boost ? `${t.name} ${boost.icon}\u2060×2` : t.name); setText(r.icon, t.icon);
    const owned = S.owned[t.id];
    const n = buyMode === 'max' ? Math.max(1, G.maxAffordable(S, i)) : buyMode;
    const cost = G.costOf(S, i, n);
    const unit = G.tierUnitRate(S, i) * G.prodBuff(S, now);
    const need = nextNeed(owned), wait = eta(cost, rate).slice(3);
    r.own.hidden = false;
    setText(r.owned, String(owned));
    r.bar.hidden = !need; setBar(r.bar, owned / need);
    r.own.title = need ? G.t('Next upgrade at {n} owned', { n: need }) : '';
    setText(r.cost, (n > 1 ? `×${n} ` : '') + (cost ? fmt(cost) : G.t('Free')));
    setText(r.wait, wait && `⏳ ${wait}`);
    const gain = G.purchaseGain(S, i, n);
    const plus = `+${fmt(gain * G.prodBuff(S, now))}/s`, pct = base > 0 ? ` (+${gain / base < 1e-3 ? '<0.1' : fmt(gain / base * 100, 1)}%)` : '', gainText = plus + pct;
    setText(r.gain, plus);
    setText(r.rate, owned ? `${fmt(unit * owned)}/s (${Math.floor(unit * owned / total * 100)}%)` : '');
    const fill = `${Math.floor(Math.min(1, S.spores / (cost || 1)) * 100)}%`; // how far the bank is from the price, behind the row
    if (r.fill !== fill) r.b.style.setProperty('--fill', r.fill = fill);
    setClass(r.b, 'poor', cost > S.spores);
    setClass(r.b, 'best', i === best);
    r.b.setAttribute('aria-label', [G.t('{name}, owned {owned}. Buy {n} for {cost} spores, {gain}.', { name: t.name, owned, n, cost: fmt(cost), gain: gainText }),
      i === best && G.t('Best value.'), boost && G.t('Doubled in {season}.', { season: boost.name })].filter(Boolean).join(' '));
    const title = `${t.flavor}\n${gainText}`;
    if (r.b.title !== title) r.b.title = title;
  });
}
