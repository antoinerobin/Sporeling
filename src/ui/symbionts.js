// The Symbionts tab: feeding the active ones, moving others in, and auto-feed.
import * as G from '../game/index.js';
const { t } = G;
import { $, el, p, setText, setClass } from './dom.js';
import { S } from './state.js';
import { eta } from './eta.js';
import { modal } from './modal.js';
import { toast } from './toast.js';
import { checkAch } from './feats.js';
import { save } from './save.js';
import { render } from './render.js';

const fmt = G.fmt;
let cards = [];

// Every button exists from the start and is only shown or hidden, so a redraw never drops the keyboard focus.
export function initSymbionts() {
  cards = G.SYMBIONTS.map(c => {
    const box = $('symbionts').appendChild(el('div', 'box symbiont')), head = el('div', 'box-head'), title = el('b'), icon = el('span', null, c.icon + ' ');
    icon.setAttribute('aria-hidden', 'true');
    const status = el('span', 'muted small'), note = el('div', 'small note');
    const name = el('span'); title.append(icon, name); head.append(title, status);
    const button = (cls, onClick) => { const b = el('button', cls); b.type = 'button'; b.addEventListener('click', onClick); return b; };
    const feed = button('btn', () => { if (G.feedSymbiont(S, c.id)) done(); });
    const host = button('btn', () => moveIn(c));
    const swaps = G.SYMBIONTS.filter(x => x !== c).map(out => ({ out, b: button('btn swap', () => moveIn(c, out)) }));
    box.append(head, el('div', 'muted small', c.desc), note, feed, host, ...swaps.map(x => x.b));
    return { c, box, name, status, note, feed, host, swaps };
  });
  $('auto-feed').addEventListener('change', e => { S.auto.feed = +e.target.value; render(); });
}

function done() { checkAch(); save(); render(); }

async function moveIn(c, out) {
  if (out && S.symbionts[out.id]) { // levels to lose
    const ans = await modal(t('Replace {name}?', { name: out.name }), [p(t('{name} will leave and lose its {n} levels. {next} starts at level 0.', { name: out.name, n: S.symbionts[out.id], next: c.name }))],
      [{ label: t('Cancel'), value: 'no' }, { label: t('Replace'), value: 'yes', cls: 'danger' }]);
    if (ans !== 'yes') return;
  }
  if (!G.hostSymbiont(S, c.id, out?.id)) return;
  toast(t('{name} joined your colony.', { name: c.name }));
  done();
}

// What would change with these symbionts instead: production (always, when `swap`), then whatever else differs.
function changes(symbionts, swap) {
  const after = { ...S, symbionts }, ratio = f => (f(S) ? f(after) / f(S) : 1), parts = [];
  const add = (f, text, always) => { const r = ratio(f); if (always || Math.abs(r - 1) > 1e-9) parts.push(text(fmt(r))); };
  add(G.baseTotalRate, r => t('production ×{r}', { r }), swap);
  add(G.baseClickValue, r => t('taps ×{r}', { r }));
  add(G.symbiontPrice, r => t('producer prices ×{r}', { r }));
  add(G.symbiontGlow, r => t('glowcaps ×{r}', { r }));
  add(G.symbiontOffline, r => t('offline gains ×{r}', { r }));
  return parts.join(', ');
}

// On the tab: how many levels could be fed now.
export function renderSymbiontBadge() {
  const n = Object.keys(S.symbionts).filter(id => G.feedCost(S, id) <= S.spores + S.larder).length;
  setText($('sym-badge'), n ? String(n) : '');
}

export function renderSymbionts(now) {
  const slots = G.symbiontSlots(S), active = Object.keys(S.symbionts), rate = G.totalRate(S, now);
  setText($('sym-slots'), t('{n} / {all} active', { n: active.length, all: slots }));
  $('auto-feed-box').hidden = !G.autoUnlocked(S, 'feed');
  $('auto-feed').value = String(S.auto.feed);
  $('sym-larder').hidden = !(S.larder || (S.auto.feed && G.autoUnlocked(S, 'feed')));
  setText($('sym-larder'), t('{n} spores set aside to feed them.', { n: fmt(S.larder) }));
  for (const { c, box, name, status, note, feed, host, swaps } of cards) {
    const on = G.symbiontActive(S, c.id), level = G.symbiontLevel(S, c.id), cost = G.feedCost(S, c.id);
    setClass(box, 'active', on);
    setText(name, on ? t('{name} · level {n}', { name: c.name, n: level }) : c.name);
    setText(status, on ? t('Active') : '');
    note.hidden = feed.hidden = !on;
    if (on) {
      setText(note, t('Next level: {changes}', { changes: changes({ ...S.symbionts, [c.id]: level + 1 }) }));
      setText(feed, t('Feed {n} spores', { n: fmt(cost) }) + eta(cost - S.larder, rate));
      feed.disabled = cost > S.spores + S.larder;
    }
    host.hidden = !G.canHost(S, c.id);
    setText(host, t('Welcome {name}', { name: c.name }));
    for (const { out, b } of swaps) {
      b.hidden = !host.hidden || !G.canHost(S, c.id, out.id);
      if (b.hidden) continue;
      const { [out.id]: gone, ...rest } = S.symbionts;
      setText(b, t('Replace {name} (level {n}): {changes}', { name: out.name, n: gone, changes: changes({ ...rest, [c.id]: 0 }, true) }));
    }
  }
}
