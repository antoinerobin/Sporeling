// The version button, the release notes dialog, and the "Updated to vX" toast.
import * as G from '../game/index.js';
import { $, el } from './dom.js';
import { modal } from './modal.js';
import { toast } from './toast.js';

const SEEN_KEY = 'sporeling-seen-version';

export function initReleaseNotes() {
  $('version-btn').textContent = 'v' + G.VERSION;
  $('version-btn').addEventListener('click', showReleaseNotes);
  // Remember the last version this player saw; first-time players get no toast.
  try {
    const seen = localStorage.getItem(SEEN_KEY);
    if (seen && seen !== G.VERSION) toast(`Updated to v${G.VERSION}. Tap the version number to see what's new.`);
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
  modal('Release notes', box, [{ label: 'Close', value: 'close' }]);
}
