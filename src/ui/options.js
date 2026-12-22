// The Options tab: settings, save export/import, backup restore and hard reset.
import * as G from '../game/index.js';
import { $, el, p } from './dom.js';
import { S, setState } from './state.js';
import { modal } from './modal.js';
import { toast } from './toast.js';
import { play } from './sound.js';
import { save, backup, readBackup } from './save.js';
import { removeGlowcap } from './glowcaps.js';
import { resetClock } from './loop.js';
import { refreshAll } from './render.js';
import { syncAutoSporulate } from './prestige.js';

const fmt = G.fmt;

export function applySettings() {
  G.setNotation(S.settings.notation);
  $('opt-notation').value = S.settings.notation;
  $('opt-effects').checked = S.settings.effects;
  $('opt-sound').checked = S.settings.sound;
  document.body.classList.toggle('no-effects', !S.settings.effects);
  syncAutoSporulate();
}

// Swaps in another state (import, backup, hard reset). The caller has already backed up the current one.
function replaceState(next) {
  setState(next);
  removeGlowcap(false);
  resetClock();
  applySettings();
  save();
  refreshAll();
}

export function initOptions() {
  const notation = $('opt-notation'), fx = $('opt-effects'), snd = $('opt-sound');
  notation.addEventListener('change', () => { S.settings.notation = notation.value; applySettings(); refreshAll(); });
  fx.addEventListener('change', () => { S.settings.effects = fx.checked; applySettings(); });
  snd.addEventListener('change', () => { S.settings.sound = snd.checked; play('pop'); });
  $('opt-save').addEventListener('click', () => save(true));
  $('opt-export').addEventListener('click', exportSave);
  $('opt-import').addEventListener('click', importSave);
  $('opt-reset').addEventListener('click', hardReset);
  $('opt-backup').addEventListener('click', restoreBackup);
}

// A save is btoa(JSON.stringify(state)).
function exportSave() {
  save();
  const ta = el('textarea'); ta.readOnly = true; ta.value = btoa(JSON.stringify(S));
  ta.setAttribute('aria-label', 'Save data');
  modal('Export save', [p('Copy this text somewhere safe.'), ta], [
    { label: 'Copy', value: '', onClick: async e => {
      ta.select();
      try { await navigator.clipboard.writeText(ta.value); e.target.textContent = 'Copied!'; }
      catch (err) { document.execCommand && document.execCommand('copy'); e.target.textContent = 'Copied!'; }
    } },
    { label: 'Close', value: 'close' },
  ]);
  setTimeout(() => ta.select(), 0);
}

async function importSave() {
  const ta = el('textarea'); ta.setAttribute('aria-label', 'Paste save data'); ta.placeholder = 'Paste your save here';
  const ans = await modal('Import save', [p('This replaces your current progress.'), ta],
    [{ label: 'Cancel', value: 'no' }, { label: 'Import', value: 'yes', cls: 'danger' }]);
  if (ans !== 'yes') return;
  let next = null;
  try { next = G.restore(JSON.parse(atob(ta.value.trim())), Date.now()); } catch (e) { next = null; }
  if (!next) { toast('That save could not be read.'); return; }
  next.lastSave = Date.now(); // no offline gains from an imported timestamp
  save(); backup();
  replaceState(next);
  toast('Save imported.');
}

async function hardReset() {
  const ans = await modal('Hard reset?', [p('Everything — Seeds, mutations, feats — will be erased. This cannot be undone.')],
    [{ label: 'Cancel', value: 'no' }, { label: 'Erase everything', value: 'yes', cls: 'danger' }]);
  if (ans !== 'yes') return;
  save(); backup();
  replaceState(G.newState(Date.now()));
  toast('A fresh spore lands on new ground.');
}

async function restoreBackup() {
  const b = readBackup();
  if (!b) { toast('There is no backup yet.'); return; }
  const ans = await modal('Restore backup?', [
    p(`The backup is from ${new Date(b.lastSave).toLocaleString()}: ${fmt(Math.floor(b.spores))} spores, ${fmt(b.seeds, 0)} Seeds, ${fmt(b.lifetimeEarned)} spores all time.`),
    p('Your current progress becomes the new backup, so you can switch back.'),
  ], [{ label: 'Cancel', value: 'no' }, { label: 'Restore', value: 'yes', cls: 'danger' }]);
  if (ans !== 'yes') return;
  b.lastSave = Date.now(); // no offline gains from the backup's age
  save(); backup();
  replaceState(b);
  toast('Backup restored.');
}
