// Return to the Void: the button, its hint text, its confirmation, and auto-return. Hidden until unlocked.
import * as G from '../game/index.js';
const { t, tn } = G;
import { $, p, el, setText, setBar } from './dom.js';
import { S } from './state.js';
import { modal } from './modal.js';
import { toast } from './toast.js';
import { track } from './analytics.js';
import { checkAch } from './feats.js';
import { save } from './save.js';
import { focusShroom } from './colony.js';
import { refreshAll } from './render.js';

const fmt = G.fmt;
export const voidName = n => tn(n, '{n} Spore of the Void', '{n} Spores of the Void', { n: fmt(n, 0) });

export function initVoid() {
  $('void-btn').addEventListener('click', async () => {
    const pending = G.voidGain(S);
    if (pending < 1) return;
    const v = S.voidSpores + pending, ends = S.challenge && G.challengeScope(S) !== 'world'; // a Panspermia challenge goes on
    const ans = G.skipsConfirm(S, 'void') && !ends ? 'yes' : await modal(t('Return to the Void?'), [
      p(t('You will gain {gain}. With {total}, production is ×{p} and every sporulation gives ×{s} Seeds, forever.', { gain: voidName(pending), total: voidName(v), p: fmt(G.voidProduction(S, v)), s: fmt(G.seedMult({ ...S, voidSpores: v })) })),
      p(t('Your Seeds (spent and unspent), mutations, symbiont levels and current run reset, and Seeds count from zero again. Feats, statistics and Spores of the Void are kept.')
        + (ends ? ' ' + t('This ends the {name} challenge, unfinished.', { name: G.CHALLENGE_BY_ID[S.challenge].name }) : '')),
    ], [{ label: t('Not yet'), value: 'no' }, { label: t('Return to the Void'), value: 'yes', cls: 'danger' }]);
    if (ans === 'yes' && returnToVoid()) focusShroom();
  });

  const mode = $('auto-void-mode'), n = $('auto-void-n');
  mode.addEventListener('change', () => { S.auto.void = mode.value; syncAutoVoid(); });
  n.addEventListener('change', () => {
    const v = parseFloat(n.value), spores = S.auto.void === 'spores';
    if (v > 0) S.auto[spores ? 'voidN' : 'hours'] = spores ? G.clamp(Math.floor(v), G.VOID_N) : G.clamp(v, G.HOURS);
    syncAutoVoid();
  });
}

// Returns to the Void now, by hand or by auto-return. Returns the Spores of the Void gained.
export function returnToVoid() {
  const before = S.voidSpores, gain = G.goVoid(S, Date.now());
  if (gain) announceVoid(before);
  return gain;
}

// After Spores of the Void were gained (`before`: how many there were): toasts, feats, save, redraw.
export function announceVoid(before) {
  track('void');
  toast(t('Into the Void: +{gain}. Production ×{p}.', { gain: voidName(S.voidSpores - before), p: fmt(G.voidProduction(S)) }));
  for (const m of G.VOID_MILESTONES) if (before < m.at && S.voidSpores >= m.at && S.starTotal < m.stars) toast(t('Unlocked: {name}.', { name: m.name }));
  checkAch(); save(); refreshAll();
}

// Puts the saved auto-return rule into its controls (on load, import, or after an edit).
export function syncAutoVoid() {
  const a = S.auto, n = $('auto-void-n'), spores = a.void === 'spores';
  $('auto-void-mode').value = a.void;
  $('auto-void-n-box').hidden = a.void === 'off';
  n.value = String(spores ? a.voidN : a.hours);
  [n.min, n.max] = (spores ? G.VOID_N : G.HOURS).map(String);
  n.step = spores ? '1' : '0.1';
  n.setAttribute('aria-label', t(spores ? 'Pending Spores of the Void' : 'Cycle length in hours'));
}

export function renderVoid() {
  $('void-box').hidden = !G.voidUnlocked(S);
  if ($('void-box').hidden) return;
  const pending = G.voidGain(S), btn = $('void-btn');
  $('auto-void').hidden = !G.autoUnlocked(S, 'void');
  btn.disabled = pending < 1;
  setText(btn, pending >= 1 ? t('Return to the Void for {gain}', { gain: voidName(pending) }) : t('Return to the Void'));
  const have = S.voidSpores ? t('You have {have}: production ×{p}, Seeds ×{s}.', { have: voidName(S.voidSpores), p: fmt(G.voidProduction(S)), s: fmt(G.seedMult(S)) }) + '\n' : '';
  setBar($('void-bar'), S.seedsTotal / G.nextVoidAt(S));
  setText($('void-info'), have + t('Next at {n} Seeds earned since the last Void (now {now}).', { n: fmt(G.nextVoidAt(S), 0), now: fmt(S.seedsTotal, 0) }));
  renderMilestones('void-perks', G.VOID_MILESTONES, m => G.milestoneReached(S, m), 'Void milestones: {n} / {all}', voidName);
}

// A milestone list (`id`, and its summary `id-sum`): reached ones ticked, the next count's highlighted as the goal.
export function renderMilestones(id, list, reached, summary, name) {
  const ul = $(id), next = list.find(m => !reached(m))?.at, n = list.filter(reached).length;
  if (ul.dataset.key === String(n)) return;
  ul.dataset.key = n;
  setText($(id + '-sum'), t(summary, { n, all: list.length }));
  ul.replaceChildren(...list.map(m => {
    const got = reached(m);
    const li = el('li', got ? 'got' : m.at === next ? 'next' : 'muted', `${got ? '✓' : m.at} · ${m.name}`);
    li.setAttribute('aria-label', got ? t('{name}: unlocked', { name: m.name }) : t('{name}: at {at}', { name: m.name, at: name(m.at) }));
    return li;
  }));
}
