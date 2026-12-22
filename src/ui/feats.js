// The Feats tab, and announcing newly unlocked feats.
import * as G from '../game/index.js';
import { $, el, setText } from './dom.js';
import { S } from './state.js';
import { toast } from './toast.js';
import { play } from './sound.js';
import { track } from './analytics.js';

// Feat groups, keyed by the first letter of the feat id (see src/game/achievements.js).
const FEAT_GROUPS = { e: 'Lifetime spores', k: 'Taps', r: 'Spores per second', o: 'Producers', p: 'Sporulations', l: 'Glowcaps', m: 'Mutations', v: 'The Void', s: 'Seasons', h: 'Hidden' };
let shownCount = -1;
export const resetFeats = () => { shownCount = -1; };

export function checkAch() {
  const fresh = G.checkAchievements(S);
  for (const a of fresh) track(`feat-${a.id}`);
  if (fresh.length) play('jingle');
  for (const a of fresh) toast(`${a.hidden ? 'Hidden feat' : 'Feat'} unlocked: ${a.name} (+${G.fmt(G.featBonus(S) * 100, 0)}% production)`);
}

export function renderFeats() {
  const got = Object.keys(S.achievements).length;
  if (got === shownCount) return;
  shownCount = got;
  setText($('ach-summary'), `${got} / ${G.ACHIEVEMENTS.length} unlocked · +${G.fmt(got * G.featBonus(S) * 100, 0)}% production`);
  $('achievements').replaceChildren(...Object.entries(FEAT_GROUPS).flatMap(([prefix, title]) => {
    const feats = G.ACHIEVEMENTS.filter(a => a.id[0] === prefix);
    const n = feats.filter(a => S.achievements[a.id]).length;
    const grid = el('div', 'feats');
    grid.append(...feats.map(a => {
      const has = !!S.achievements[a.id];
      const d = el('div', 'feat ' + (has ? 'got' : 'locked'));
      d.append(el('b', null, has ? a.name : '???'), document.createTextNode(has || !a.hidden ? a.desc : 'A hidden feat.'));
      return d;
    }));
    return [el('h3', 'feat-group', `${title} · ${n} / ${feats.length}`), grid];
  }));
}
