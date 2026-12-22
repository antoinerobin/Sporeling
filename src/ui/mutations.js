// The Mutations tab: buying with Seeds, and resetting them all.
import * as G from '../game/index.js';
import { $, p, setText, setClass } from './dom.js';
import { S } from './state.js';
import { card } from './card.js';
import { modal } from './modal.js';
import { toast } from './toast.js';
import { checkAch } from './feats.js';
import { save } from './save.js';
import { refreshAll } from './render.js';

const fmt = G.fmt;
const seeds = n => `${fmt(n, 0)} Seed${n > 1 ? 's' : ''}`;
let cards = [];

export function initMutations() {
  cards = G.MUTATIONS.map(m => $('mutations').appendChild(card(m, '')));

  $('mutations').addEventListener('click', e => {
    const b = e.target.closest('.card');
    if (!b) return;
    const m = G.MUTATION_BY_ID[b.dataset.id];
    if (G.buyMutation(S, m.id)) { toast(`Mutation acquired: ${m.name}`); save(); refreshAll(); }
  });

  $('mut-reset').addEventListener('click', async () => {
    const refund = G.mutationRefund(S), pending = G.seedsPending(S);
    if (!refund) return;
    const ans = await modal('Reset mutations?', [
      p(`Every mutation is un-bought and you get back ${seeds(refund)}${pending >= 1 ? `, plus ${seeds(pending)} from sporulating` : ''}.`),
      p(`This also sporulates: your current run resets (spores, producers and upgrades)${pending >= 1 ? '' : ', for no new Seeds'}.`),
    ], [{ label: 'Cancel', value: 'no' }, { label: 'Reset and sporulate', value: 'yes', cls: 'danger' }]);
    if (ans !== 'yes') return;
    const r = G.resetMutations(S, Date.now());
    toast(`Mutations reset: +${seeds(r.refund + r.gain)}, ${seeds(S.seeds)} to spend.`);
    checkAch(); save(); refreshAll();
  });
}

export function renderMutations() {
  G.MUTATIONS.forEach((m, i) => {
    const c = cards[i], owned = !m.repeatable && !!S.mutations[m.id], cost = G.mutationCost(S, m);
    let price = owned ? 'Owned' : seeds(cost);
    if (!owned && S.seeds >= cost) {
      // Production change if bought, counting the bonus lost from the Seeds spent.
      const after = { ...S, seeds: S.seeds - cost, roots: S.roots + (m.repeatable ? 1 : 0), mutations: { ...S.mutations, [m.id]: !m.repeatable } };
      const r = G.globalMult(after) / G.globalMult(S);
      if (Math.abs(r - 1) > 1e-9) price += ` · production ×${fmt(r)}`;
    }
    if (m.repeatable) setText(c.querySelector('.title'), `${m.name} · level ${S.roots}`);
    setText(c.querySelector('.price'), price);
    setClass(c, 'owned', owned);
    setClass(c, 'poor', !owned && S.seeds < cost);
  });
  $('mut-reset').disabled = !G.mutationRefund(S);
}
