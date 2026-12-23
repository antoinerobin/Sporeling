// Keyboard shortcuts and the list that shows them.
import { t } from '../game/index.js';
import { $, el } from './dom.js';
import { modal, modalOpen } from './modal.js';
import { catchGlowcap } from './glowcaps.js';

export const KEYS = [['Enter / Space', 'Tap the mushroom (when it has focus)'], ['G', 'Catch a glowcap'],
  ['1 2 3 4', 'Buy ×1 / ×10 / ×100 / Max'], ['?', 'Show this list'], ['Esc', 'Close a dialog'], ['Tab / Enter', 'Move between and press buttons']];

export function initKeys() {
  document.addEventListener('keydown', e => {
    if (modalOpen() || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,textarea,select')) return;
    if (e.key === 'g' || e.key === 'G') catchGlowcap();
    if (e.key >= '1' && e.key <= '4') document.querySelectorAll('.seg button')[e.key - 1].click(); // buy ×1 / ×10 / ×100 / Max
    if (e.key === '?') showKeys();
  });
  $('keys-btn').addEventListener('click', showKeys);
}

function showKeys() {
  const dl = el('dl', 'stats');
  for (const [k, v] of KEYS) {
    const dt = el('dt'); dt.append(...t(k).split(' ').map(x => x === '/' ? ' / ' : el('kbd', null, x)));
    dl.append(dt, el('dd', null, t(v)));
  }
  modal(t('Keyboard shortcuts'), dl, [{ label: t('Close'), value: 'close' }]);
}
