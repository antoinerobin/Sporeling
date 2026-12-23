// The Mutations tab: buying with Seeds, and resetting them all.
import * as G from '../game/index.js';
const { t, tn } = G;
import { $, p, setText, setClass } from './dom.js';
import { S } from './state.js';
import { card } from './card.js';
import { modal } from './modal.js';
import { toast } from './toast.js';
import { checkAch } from './feats.js';
import { save } from './save.js';
import { refreshAll } from './render.js';

const fmt = G.fmt;
const seeds = n => tn(n, '{n} Seed', '{n} Seeds', { n: fmt(n, 0) });
let cards = [];

export function initMutations() {
  cards = G.MUTATIONS.map(m => $('mutations').appendChild(card(m, '')));

  $('mutations').addEventListener('click', e => {
    const b = e.target.closest('.card');
    if (!b) return;
    const m = G.MUTATION_BY_ID[b.dataset.id];
    if (G.buyMutation(S, m.id)) { toast(t('Mutation acquired: {name}', { name: m.name })); save(); refreshAll(); }
  });

  $('mut-reset').addEventListener('click', async () => {
    const refund = G.mutationRefund(S), pending = G.seedsPending(S);
    if (!refund) return;
    const ans = await modal(t('Reset mutations?'), [
      p(pending >= 1 ? t('Every mutation is un-bought and you get back {seeds}, plus {more} from sporulating.', { seeds: seeds(refund), more: seeds(pending) })
        : t('Every mutation is un-bought and you get back {seeds}.', { seeds: seeds(refund) })),
      p(t(pending >= 1 ? 'This also sporulates: your current run resets (spores, producers and upgrades).'
        : 'This also sporulates: your current run resets (spores, producers and upgrades), for no new Seeds.')),
    ], [{ label: t('Cancel'), value: 'no' }, { label: t('Reset and sporulate'), value: 'yes', cls: 'danger' }]);
    if (ans !== 'yes') return;
    const r = G.resetMutations(S, Date.now());
    toast(t('Mutations reset: +{gain}, {left} to spend.', { gain: seeds(r.refund + r.gain), left: seeds(S.seeds) }));
    checkAch(); save(); refreshAll();
  });
}

// On the tab: how many one-off mutations the unspent Seeds could buy.
export function renderMutationBadge() {
  const n = G.mutationsBlocked(S) ? 0 : G.MUTATIONS.filter(m => !m.repeatable && !S.mutations[m.id] && S.seeds >= G.mutationCost(S, m)).length;
  setText($('mut-badge'), n ? String(n) : '');
}

export function renderMutations() {
  setText($('mut-have'), t('You have {seeds} (+{p}% production).', { seeds: seeds(S.seeds), p: fmt(Math.round(G.seedBonus(S) * 100) * S.seeds, 0) }));
  const blocked = G.mutationsBlocked(S);
  G.MUTATIONS.forEach((m, i) => {
    const c = cards[i], owned = !m.repeatable && !!S.mutations[m.id], cost = G.mutationCost(S, m);
    let note = '', price = owned ? t('Owned') : seeds(cost);
    if (blocked) price = t('None during {name}', { name: G.CHALLENGE_BY_ID[S.challenge].name });
    else if (!owned && S.seeds >= cost) {
      // Production change if bought, counting the bonus lost from the Seeds spent.
      const after = { ...S, seeds: S.seeds - cost, roots: S.roots + (m.repeatable ? 1 : 0), mutations: { ...S.mutations, [m.id]: !m.repeatable } };
      const r = G.globalMult(after) / G.globalMult(S);
      if (Math.abs(r - 1) > 1e-9) note = t('If bought now: production ×{r}', { r: fmt(r) });
      setClass(c, 'loss', r < 1);
    }
    if (m.repeatable) setText(c.querySelector('.title'), t('{name} · level {n}', { name: m.name, n: S.roots }));
    setText(c.querySelector('.price'), price);
    setText(c.querySelector('.note'), note);
    setClass(c, 'owned', owned);
    setClass(c, 'poor', !owned && (blocked || S.seeds < cost));
  });
  $('mut-reset').disabled = !G.mutationRefund(S);
}
