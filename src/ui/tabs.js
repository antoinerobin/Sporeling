// The side panel tabs (Upgrades, Mutations, Feats, Stats, Options).
import { $ } from './dom.js';
import { refreshAll } from './render.js';

export function initTabs() {
  document.querySelector('.tabs').addEventListener('click', e => {
    const b = e.target.closest('button[data-tab]');
    if (!b) return;
    document.querySelectorAll('.tabs button').forEach(t => {
      const on = t === b;
      t.setAttribute('aria-pressed', String(on));
      $('tab-' + t.dataset.tab).hidden = !on;
    });
    refreshAll();
  });
}

export const tabOpen = name => !$('tab-' + name).hidden;
