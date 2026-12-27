// The Feats tab, and announcing newly unlocked feats.
import * as G from '../game/index.js';
const { t, tn } = G;
import { $, el, setText, setBar } from './dom.js';
import { S } from './state.js';
import { toast } from './toast.js';
import { play } from './sound.js';
import { track } from './analytics.js';

// Feat groups, keyed by the first letter of the feat id (see src/game/achievements.js).
export const FEAT_GROUPS = { e: 'Lifetime spores', k: 'Taps', r: 'Spores per second', o: 'Producers', p: 'Sporulations', l: 'Glowcaps', m: 'Mutations', c: 'Challenges', v: 'The Void', w: 'Worlds', y: 'Symbionts', s: 'Seasons', h: 'Hidden' };
let shownCount = -1, fresh = 0; // fresh: feats unlocked since the tab was last open
const closed = new Set(); // groups the player folded
export const resetFeats = () => { shownCount = -1; };

export function checkAch() {
  const got = G.checkAchievements(S);
  if (!got.length) return;
  countFeats(got.length);
  for (const a of got) track(`feat-${a.id}`);
  play('jingle');
  if (got.length > 2) toast(`🏅 ${t('{n} feats unlocked (+{p}% production)', { n: got.length, p: G.fmt(got.length * G.featBonus(S) * 100, 0) })}`);
  else for (const a of got) toast('🏅 ' + t(a.hidden ? 'Hidden feat unlocked: {name} (+{p}% production)' : 'Feat unlocked: {name} (+{p}% production)', { name: a.name, p: G.fmt(G.featBonus(S) * 100, 0) }));
}

export const countFeats = n => { fresh += n; };
export const renderFeatBadge = () => setText($('feat-badge'), fresh ? String(fresh) : '');

export function renderFeats() {
  fresh = 0;
  const got = Object.keys(S.achievements).length;
  if (got === shownCount) return;
  shownCount = got;
  setText($('ach-summary'), t('{got} / {all} unlocked · +{p}% production', { got, all: G.ACHIEVEMENTS.length, p: G.fmt(got * G.featBonus(S) * 100, 0) }));
  setBar($('ach-bar'), got / G.ACHIEVEMENTS.length);
  $('achievements').replaceChildren(...Object.entries(FEAT_GROUPS).map(([prefix, title]) => {
    const feats = G.ACHIEVEMENTS.filter(a => a.id[0] === prefix);
    const n = feats.filter(a => S.achievements[a.id]).length;
    const grid = el('div', 'feats');
    grid.append(...feats.map(a => {
      const has = !!S.achievements[a.id];
      const d = el('div', 'feat ' + (has ? 'got' : 'locked'));
      d.append(el('b', null, has ? `✓ ${a.name}` : '???'), document.createTextNode(has || !a.hidden ? a.desc : t('A hidden feat.')));
      return d;
    }));
    const box = el('details', 'feat-group'), sum = el('summary'), bar = el('progress', 'bar');
    bar.max = 1; bar.setAttribute('aria-hidden', 'true'); setBar(bar, n / feats.length);
    sum.append(el('b', null, t(title)), el('span', 'muted', `${n} / ${feats.length}`), bar);
    box.append(sum, grid);
    box.open = !closed.has(prefix);
    box.addEventListener('toggle', () => { if (box.open) closed.delete(prefix); else closed.add(prefix); });
    return box;
  }));
}
