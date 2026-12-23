// The Upgrades tab. The list is rebuilt only when the set of available upgrades changes.
import * as G from '../game/index.js';
import { $, el, setText, setClass } from './dom.js';
import { S } from './state.js';
import { card } from './card.js';
import { eta } from './eta.js';
import { checkAch } from './feats.js';
import { render } from './render.js';

let shownKey = null;
export const resetUpgrades = () => { shownKey = null; };

export function initUpgrades() {
  $('buy-all').addEventListener('click', () => {
    if (G.buyAllUpgrades(S)) { checkAch(); render(); }
  });
  $('auto-upg').addEventListener('change', e => { S.auto.upgrades = e.target.checked; });
  $('upgrades').addEventListener('click', e => {
    const b = e.target.closest('.card');
    if (b && G.buyUpgrade(S, b.dataset.id)) { checkAch(); render(); }
  });
}

export function renderUpgrades(now) {
  const rate = G.totalRate(S, now);
  const list = G.availableUpgrades(S);
  const key = list.map(u => u.id).join();
  const box = $('upgrades');
  if (key !== shownKey) {
    shownKey = key;
    // Put keyboard focus back on the same upgrade (or the one now in its place) after the rebuild.
    const fi = [...box.children].indexOf(document.activeElement), fid = document.activeElement?.dataset?.id;
    box.replaceChildren(...(list.length ? list.map(u => card(u, G.fmt(u.cost))) : [el('div', 'empty', G.t(S.challenge === 'bare' ? 'No upgrades during Bare Hyphae.' : 'Nothing to research yet. Keep growing.'))]));
    if (fi >= 0) {
      const next = (fid && box.querySelector(`[data-id="${fid}"]`)) || box.children[Math.min(fi, box.children.length - 1)];
      if (next.tagName === 'BUTTON') next.focus(); else document.querySelector('[data-tab="upgrades"]').focus();
    }
  }
  let affordable = 0;
  for (const b of box.children) {
    if (!b.dataset.id) continue;
    const cost = G.upgradeCost(S, G.UPGRADE_BY_ID[b.dataset.id]), poor = cost > S.spores;
    if (!poor) affordable++;
    setText(b.querySelector('.price'), G.fmt(cost) + eta(cost, rate));
    setClass(b, 'poor', poor);
  }
  setText($('upg-badge'), affordable ? String(affordable) : '');
  $('buy-all').hidden = !list.length;
  $('auto-upg-box').hidden = !G.autoUnlocked(S, 'upgrades');
  $('auto-upg').checked = S.auto.upgrades;
  $('buy-all').disabled = !affordable;
}
