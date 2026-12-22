// Return to the Void: the button, its hint text and its confirmation. Hidden until unlocked.
import * as G from '../game/index.js';
import { $, p, setText } from './dom.js';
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
    for (const [k, need] of Object.entries(G.AUTO_UNLOCK)) if (before < need && S.voidSpores >= need) toast(`Unlocked: ${G.AUTO_NAMES[k]}.`);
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
}
