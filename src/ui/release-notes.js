// The version button, the release notes dialog, and the "Updated to vX" toast.
import * as G from '../game/index.js';
import { $, el } from './dom.js';
import { modal } from './modal.js';
import { toast } from './toast.js';

const SEEN_KEY = 'sporeling-seen-version';

export function initReleaseNotes() {
  $('version-btn').textContent = 'v' + G.VERSION;
  $('version-btn').setAttribute('aria-label', G.t('Release notes, v{v}', { v: G.VERSION })); // contains the visible text
  $('version-btn').addEventListener('click', showReleaseNotes);
  $('opt-notes').addEventListener('click', showReleaseNotes);
  // Remember the last version this player saw; first-time players get no toast.
  try {
    const seen = localStorage.getItem(SEEN_KEY);
    if (seen && seen !== G.VERSION) toast(G.t("Updated to v{v}. Tap the version number to see what's new.", { v: G.VERSION }));
    localStorage.setItem(SEEN_KEY, G.VERSION);
  } catch (e) { /* storage blocked: no update toast */ }
}

function showReleaseNotes() {
  const box = el('div', 'notes');
  for (const r of G.RELEASES) {
    const ul = el('ul');
    r.notes.forEach(n => ul.appendChild(el('li', null, n)));
    box.append(el('h3', null, `${r.version} · ${r.date}`), ul);
  }
  modal(G.t('Release notes'), box, [{ label: G.t('Close'), value: 'close' }]); // the notes themselves stay in English
}
