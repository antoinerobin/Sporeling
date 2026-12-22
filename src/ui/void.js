// Return to the Void: the button, its hint text and its confirmation. Hidden until unlocked.
import * as G from '../game/index.js';
import { $, p, el, setText } from './dom.js';
import { S } from './state.js';
import { modal } from './modal.js';
import { toast } from './toast.js';
import { track } from './analytics.js';
import { checkAch } from './feats.js';
import { save } from './save.js';
import { focusShroom } from './colony.js';
import { refreshAll } from './render.js';

const fmt = G.fmt;
const voidName = n => `${fmt(n, 0)} Spore${n > 1 ? 's' : ''} of the Void`;

export function initVoid() {
  $('void-btn').addEventListener('click', async () => {
    const pending = G.voidPending(S);
    if (pending < 1) return;
    const v = S.voidSpores + pending;
    const ans = await modal('Return to the Void?', [
      p(`You will gain ${voidName(pending)}. With ${voidName(v)}, production is ×${fmt(Math.pow(2, v))} and every sporulation gives ×${fmt(G.seedMult({ voidSpores: v }))} Seeds, forever.`),
      p('Your Seeds (spent and unspent), mutations and current run reset, and Seeds count from zero again. Feats, statistics and Spores of the Void are kept.'),
    ], [{ label: 'Not yet', value: 'no' }, { label: 'Return to the Void', value: 'yes', cls: 'danger' }]);
    if (ans !== 'yes') return;
    const before = S.voidSpores;
    const gain = G.goVoid(S, Date.now());
    if (!gain) return;
    track('void');
    toast(`Into the Void: +${voidName(gain)}. Production ×${fmt(Math.pow(2, S.voidSpores))}.`);
    for (const m of G.VOID_MILESTONES) if (before < m.at && S.voidSpores >= m.at) toast(`Unlocked: ${m.name}.`);
    checkAch(); save(); refreshAll();
    focusShroom();
  });
}

export function renderVoid() {
  $('void-box').hidden = !G.voidUnlocked(S);
  if ($('void-box').hidden) return;
  const pending = G.voidPending(S), btn = $('void-btn');
  btn.disabled = pending < 1;
  setText(btn, pending >= 1 ? `Return to the Void for ${voidName(pending)}` : 'Return to the Void');
  const have = S.voidSpores ? `You have ${voidName(S.voidSpores)}: production ×${fmt(Math.pow(2, S.voidSpores))}, Seeds ×${fmt(G.seedMult(S))}. ` : '';
  setText($('void-info'), `${have}Next at ${fmt(G.nextVoidAt(S), 0)} Seeds earned since the last Void (now ${fmt(S.seedsTotal, 0)}).`);
  renderPerks();
}

// Milestones: reached ones ticked, the next count's highlighted as the goal of this cycle.
function renderPerks() {
  const ul = $('void-perks'), next = G.VOID_MILESTONES.find(m => S.voidSpores < m.at)?.at;
  const key = `${S.voidSpores}`;
  if (ul.dataset.key === key) return;
  ul.dataset.key = key;
  ul.replaceChildren(...G.VOID_MILESTONES.map(m => {
    const got = S.voidSpores >= m.at;
    const li = el('li', got ? 'got' : m.at === next ? 'next' : 'muted', `${got ? '✓' : m.at} · ${m.name}`);
    li.setAttribute('aria-label', `${m.name}: ${got ? 'unlocked' : `at ${voidName(m.at)}`}`);
    return li;
  }));
}
