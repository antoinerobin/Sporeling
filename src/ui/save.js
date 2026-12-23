// Saving to localStorage, the backup slot, and handing over to a newer tab.
import * as G from '../game/index.js';
import { $, p } from './dom.js';
import { S } from './state.js';
import { modal } from './modal.js';

const SAVE_KEY = 'sporeling-save-v1';
const BACKUP_KEY = 'sporeling-save-backup';
const AUTOSAVE_MS = 10000;
let lastSaveAt = Date.now();
let stopped = false; // set when another tab starts writing the same save

export function readSave(key = SAVE_KEY) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? G.restore(JSON.parse(raw), Date.now()) : null;
  } catch (e) { return null; }
}
// A corrupted main save falls back to the backup.
export const loadSave = () => readSave(SAVE_KEY) || readSave(BACKUP_KEY);
export const readBackup = () => readSave(BACKUP_KEY);

// Copies the stored save to the backup slot, unless it's unreadable (never overwrite a good backup with junk).
export function backup() {
  if (stopped || !readSave(SAVE_KEY)) return;
  try { localStorage.setItem(BACKUP_KEY, localStorage.getItem(SAVE_KEY)); } catch (e) { /* storage blocked */ }
}

export function save(manual) {
  if (stopped) return;
  S.lastSave = Date.now();
  lastSaveAt = S.lastSave;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(S));
    if (manual) flashStatus(G.t('Saved.'));
  } catch (e) {
    flashStatus(G.t('Could not save — browser storage is unavailable.'));
  }
}

export function saveIfDue(now) { if (now - lastSaveAt >= AUTOSAVE_MS) save(); }

let statusTimer = null;
function flashStatus(msg) {
  $('save-status').textContent = msg;
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => { $('save-status').textContent = ''; }, 2000);
}

// If Sporeling is opened in another tab, that tab owns the save; this one stops writing.
export function watchOtherTabs() {
  addEventListener('storage', e => {
    if (e.key !== SAVE_KEY || stopped) return;
    stopped = true;
    const show = () => modal(G.t('Open in another tab'), [p(G.t('Sporeling is running in another tab. Reload here to continue with the latest progress.'))],
      [{ label: G.t('Reload'), value: 'r' }]).then(() => location.reload());
    // close() fires 'close' asynchronously; open the new modal only after it, or that event would resolve it.
    const dlg = $('modal');
    if (dlg.open) { dlg.addEventListener('close', show, { once: true }); dlg.close(); } else show();
  });
}
