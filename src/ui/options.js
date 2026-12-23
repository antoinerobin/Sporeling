// The Options tab: settings and language, save export/import (text or file), backup restore and hard reset.
import * as G from '../game/index.js';
import { setLang } from './lang.js';
import { $, el, p } from './dom.js';
import { S, setState } from './state.js';
import { modal } from './modal.js';
import { toast } from './toast.js';
import { play } from './sound.js';
import { save, backup, readBackup } from './save.js';
import { clearGlowcaps } from './glowcaps.js';
import { resetClock } from './loop.js';
import { refreshAll } from './render.js';
import { syncAutoSporulate } from './prestige.js';
import { syncAutoVoid } from './void.js';
import { syncAutoStar } from './panspermia.js';
import { syncFilters } from './upgrades.js';

const fmt = G.fmt, t = G.t;

export function applySettings() {
  G.setNotation(S.settings.notation);
  $('opt-notation').value = S.settings.notation;
  $('opt-effects').checked = S.settings.effects;
  $('opt-sound').checked = S.settings.sound;
  $('opt-hints').checked = S.settings.hints;
  document.body.classList.toggle('no-effects', !S.settings.effects);
  syncAutoSporulate();
  syncAutoVoid();
  syncAutoStar();
  syncFilters();
}

// The skip switches, each shown once its reset exists (only rendered while the tab is open).
const SKIPS = { sporulate: () => S.prestiges > 0, void: () => G.voidUnlocked(S), star: () => G.starsUnlocked(S) };
export function renderOptions() {
  for (const k in SKIPS) {
    $(`skip-${k}`).checked = G.skipsConfirm(S, k);
    $(`skip-${k}`).parentElement.hidden = !SKIPS[k]();
  }
  $('skips').hidden = !SKIPS.sporulate() && !SKIPS.void() && !SKIPS.star();
}

// Swaps in another state (import, backup, hard reset). The caller has already backed up the current one.
function replaceState(next) {
  setState(next);
  clearGlowcaps();
  resetClock();
  applySettings();
  save();
  refreshAll();
}

export function initOptions() {
  const notation = $('opt-notation'), fx = $('opt-effects'), snd = $('opt-sound'), lang = $('opt-lang');
  notation.addEventListener('change', () => { S.settings.notation = notation.value; applySettings(); refreshAll(); });
  fx.addEventListener('change', () => { S.settings.effects = fx.checked; applySettings(); });
  snd.addEventListener('change', () => { S.settings.sound = snd.checked; play('pop'); });
  $('opt-hints').addEventListener('change', e => { S.settings.hints = e.target.checked; refreshAll(); });
  for (const k in SKIPS) $(`skip-${k}`).addEventListener('change', e => { S.settings.skip[k] = e.target.checked; });
  lang.replaceChildren(...Object.entries(G.LANGS).map(([k, name]) => { const o = el('option', null, name); o.value = k; o.lang = k; return o; }));
  lang.value = G.lang;
  lang.addEventListener('change', () => { setLang(lang.value); save(); location.reload(); }); // every string is rebuilt on load
  $('opt-save').addEventListener('click', () => save(true));
  $('opt-export').addEventListener('click', exportSave);
  $('opt-import').addEventListener('click', importSave);
  $('opt-download').addEventListener('click', downloadSave);
  $('opt-upload').addEventListener('click', () => $('opt-file').click());
  $('opt-file').addEventListener('change', uploadSave);
  $('opt-reset').addEventListener('click', hardReset);
  $('opt-backup').addEventListener('click', restoreBackup);
}

// A save is btoa(JSON.stringify(state)), as text or in a .sporeling file.
const saveText = () => { save(); return btoa(JSON.stringify(S)); };

function exportSave() {
  const ta = el('textarea'); ta.readOnly = true; ta.value = saveText();
  ta.setAttribute('aria-label', t('Save data'));
  modal(t('Export save'), [p(t('Copy this text somewhere safe.')), ta], [
    { label: t('Copy'), value: '', onClick: async e => {
      ta.select();
      try { await navigator.clipboard.writeText(ta.value); } catch (err) { document.execCommand && document.execCommand('copy'); }
      e.target.textContent = t('Copied!');
    } },
    { label: t('Close'), value: 'close' },
  ]);
  setTimeout(() => ta.select(), 0);
}

function downloadSave() {
  const a = el('a');
  a.href = URL.createObjectURL(new Blob([saveText()], { type: 'text/plain' }));
  a.download = `sporeling-${new Date().toISOString().slice(0, 10)}.sporeling`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 0);
}

// Replaces the game with a save's text, after the current one is backed up. Returns false if it can't be read.
function loadText(text) {
  let next = null;
  try { next = G.restore(JSON.parse(atob(text.trim())), Date.now()); } catch (e) { next = null; }
  if (!next) { toast(t('That save could not be read.')); return false; }
  next.lastSave = Date.now(); // no offline gains from an imported timestamp
  save(); backup();
  replaceState(next);
  toast(t('Save imported.'));
  return true;
}

async function importSave() {
  const ta = el('textarea'); ta.setAttribute('aria-label', t('Paste save data')); ta.placeholder = t('Paste your save here');
  const ans = await modal(t('Import save'), [p(t('This replaces your current progress.')), ta],
    [{ label: t('Cancel'), value: 'no' }, { label: t('Import'), value: 'yes', cls: 'danger' }]);
  if (ans === 'yes') loadText(ta.value);
}

async function uploadSave(e) {
  const file = e.target.files[0];
  e.target.value = ''; // picking the same file again still fires change
  if (!file) return;
  const ans = await modal(t('Load {file}?', { file: file.name }), [p(t('This replaces your current progress.'))],
    [{ label: t('Cancel'), value: 'no' }, { label: t('Load'), value: 'yes', cls: 'danger' }]);
  if (ans === 'yes') loadText(await file.text());
}

async function hardReset() {
  const ans = await modal(t('Hard reset?'), [p(t('Everything — Seeds, mutations, feats — will be erased. This cannot be undone.'))],
    [{ label: t('Cancel'), value: 'no' }, { label: t('Erase everything'), value: 'yes', cls: 'danger' }]);
  if (ans !== 'yes') return;
  save(); backup();
  replaceState(G.newState(Date.now()));
  toast(t('A fresh spore lands on new ground.'));
}

async function restoreBackup() {
  const b = readBackup();
  if (!b) { toast(t('There is no backup yet.')); return; }
  const ans = await modal(t('Restore backup?'), [
    p(t('The backup is from {date}: {spores} spores, {seeds} Seeds, {all} spores all time.', { date: new Date(b.lastSave).toLocaleString(G.lang), spores: fmt(Math.floor(b.spores)), seeds: fmt(b.seeds, 0), all: fmt(b.lifetimeEarned) })),
    p(t('Your current progress becomes the new backup, so you can switch back.')),
  ], [{ label: t('Cancel'), value: 'no' }, { label: t('Restore'), value: 'yes', cls: 'danger' }]);
  if (ans !== 'yes') return;
  b.lastSave = Date.now(); // no offline gains from the backup's age
  save(); backup();
  replaceState(b);
  toast(t('Backup restored.'));
}
