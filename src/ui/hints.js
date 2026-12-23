// First-time hints: the .tip buttons in index.html, each next to what it explains. A click dismisses one.
import * as G from '../game/index.js';
import { S } from './state.js';
import { setClass } from './dom.js';
import { render } from './render.js';

let tips = [];

export function initHints() {
  tips = G.HINTS.map(h => ({ h, tip: document.querySelector(`[data-hint="${h.id}"]`) }));
  for (const { h, tip } of tips) {
    tip.title = G.t('Dismiss this hint');
    tip.addEventListener('click', () => { S.hints[h.id] = true; render(); });
  }
}

export function renderHints() {
  G.settleHints(S);
  for (const { h, tip } of tips) {
    const on = G.hintShown(S, h), tab = tip.closest('.tabpanel')?.id.slice(4);
    if (tip.hidden === on) tip.hidden = !on;
    if (tab) setClass(document.querySelector(`[data-tab="${tab}"]`), 'new', on); // a dot on its tab
  }
}
