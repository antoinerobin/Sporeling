// The Next goal line, under the spore count: the closest goal by time (src/game/goals.js). A click jumps to it.
import * as G from '../game/index.js';
import { $, setText, setClass, setBar } from './dom.js';
import { S } from './state.js';
import { etaText } from './eta.js';
import { openTab } from './tabs.js';
import { voidName } from './void.js';

const { t, fmt } = G;
const KEEP_MS = 3000; // a goal stays at least this long, so two close ones don't flicker
let kind = null, pickedAt = 0, shown = null;

const TEXT = {
  producer: g => { const { name, icon } = G.TIERS[g.tier];
    return g.tier === 0 && !S.runEarned ? t('Tap the mushroom to gather spores') : G.tierVisible(S, g.tier) ? `${icon} ${t('Grow your first {name}', { name })}` : `❓ ${t('Discover the next producer')}`; },
  feat: g => `🏅 ${g.feat.desc}`,
  mutation: g => `🧬 ${t('Seeds for {name}', { name: g.mutation.name })}`,
  void: g => `🕳️ ${voidName(g.at)}: ${g.milestone.name}`,
  star: g => `🌟 ${t('Next Star Spore, at {n}', { n: voidName(g.at) })}`,
};
// Where each kind of goal lives: its tab, and what to bring into view.
const PLACE = { producer: ['growth', '#producers'], feat: g => (g.feat.id[0] === 'o' ? ['growth', '#producers'] : ['achievements']), // owning producers is done in Growth
  mutation: ['mutations'], void: ['growth', '#void-box'], star: ['growth', '#star-box'] };

export function initGoal() {
  $('goal').addEventListener('click', () => {
    const place = PLACE[shown.kind], [tab, target] = typeof place === 'function' ? place(shown) : place;
    openTab(tab);
    if (target) document.querySelector(target).scrollIntoView({ block: 'nearest' });
  });
}

export function renderGoal(now) {
  let g = now - pickedAt < KEEP_MS ? G.goals(S, now).find(x => x.kind === kind) : null;
  if (!g) { g = G.nextGoal(S, now); kind = g?.kind; pickedAt = now; }
  shown = g;
  $('goal').hidden = !g;
  if (!g) return;
  const digits = g.kind === 'producer' || (g.kind === 'feat' && g.need >= 1e3) ? 2 : 0;
  setText($('goal-text'), TEXT[g.kind](g));
  setText($('goal-count'), `${fmt(g.have, digits)} / ${fmt(g.need, digits)}${etaText(g.sec)}`);
  setBar($('goal-bar'), g.need ? g.have / g.need : 1);
  setClass($('goal'), 'ready', g.sec === 0);
}
