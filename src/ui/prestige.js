// Sporulate: the button, its hint text, its confirmation, and auto-sporulate.
import * as G from '../game/index.js';
import { $, p, setText, setClass } from './dom.js';
import { S } from './state.js';
import { modal } from './modal.js';
import { toast } from './toast.js';
import { track } from './analytics.js';
import { checkAch } from './feats.js';
import { save } from './save.js';
import { focusShroom } from './colony.js';
import { refreshAll } from './render.js';

const fmt = G.fmt;
const seeds = n => `${fmt(n, 0)} Seed${n > 1 ? 's' : ''}`;
const bonusPct = () => Math.round(G.seedBonus(S) * 100); // production per unspent Seed, in %

export function initPrestige() {
  $('prestige-btn').addEventListener('click', async () => {
    const pending = G.seedsPending(S);
    if (pending < 1) return;
    const ans = await modal('Sporulate?', [
      p(`Release your colony into the wind. You will gain ${seeds(pending)} (+${fmt(pending * bonusPct(), 0)}% production while unspent).`),
      p(`Spores, producers and upgrades reset${S.mutations.rootstock ? ' (Rootstock keeps 10% of each producer)' : ''}${S.mutations.memory ? ' (Muscle Memory keeps tap upgrades)' : ''}. Seeds, mutations and feats are kept.${S.challenge ? ` This ends the ${G.CHALLENGE_BY_ID[S.challenge].name} challenge, unfinished.` : ''}`),
    ], [{ label: 'Not yet', value: 'no' }, { label: 'Sporulate', value: 'yes', cls: 'prestige-btn' }]);
    if (ans === 'yes' && sporulate(false)) focusShroom();
  });

  const mode = $('auto-spor-mode'), n = $('auto-spor-n');
  mode.addEventListener('change', () => { S.auto.sporulate = mode.value; syncAutoSporulate(); });
  n.addEventListener('change', () => {
    const v = parseFloat(n.value), seeds = S.auto.sporulate === 'seeds';
    if (v > 0) S.auto[seeds ? 'seedsX' : 'minutes'] = G.clamp(v, seeds ? G.SEEDS_X : G.MINUTES);
    syncAutoSporulate();
  });
}

// Sporulates now, by hand or by auto-sporulate. Returns the Seeds gained.
export function sporulate(auto) {
  const gain = G.prestige(S, Date.now());
  if (!gain) return 0;
  track('sporulate');
  toast(auto ? `Auto-sporulated: +${seeds(gain)}.` : `Sporulated! +${fmt(gain, 0)} Seeds. Visit Mutations to spend them.`);
  checkAch(); save(); refreshAll();
  return gain;
}

// Puts the saved auto-sporulate rule into its controls (on load, import, or after an edit).
export function syncAutoSporulate() {
  const a = S.auto, n = $('auto-spor-n');
  $('auto-spor-mode').value = a.sporulate;
  $('auto-spor-n-box').hidden = a.sporulate === 'off';
  const seeds = a.sporulate === 'seeds';
  n.value = String(seeds ? a.seedsX : a.minutes);
  [n.min, n.max] = (seeds ? G.SEEDS_X : G.MINUTES).map(String);
  n.step = seeds ? '0.1' : '1';
  n.setAttribute('aria-label', seeds ? 'Multiple of Seeds earned' : 'Run length in minutes');
}

export function renderPrestige(now) {
  const pending = G.seedsPending(S);
  const btn = $('prestige-btn');
  $('auto-spor').hidden = !G.autoUnlocked(S, 'sporulate');
  btn.disabled = pending < 1;
  setText(btn, pending >= 1 ? `Sporulate for ${seeds(pending)}` : 'Sporulate');
  // Rule of thumb: sporulate once this run would at least double the Seeds you have earned.
  setClass(btn, 'nudge', pending >= Math.max(1, S.seedsTotal));
  const have = S.seeds ? `You have ${seeds(S.seeds)} (+${fmt(S.seeds * bonusPct(), 0)}% production). ` : '';
  const left = G.nextSeedAt(S) - S.seedEarned, rate = G.totalRate(S, now);
  const when = rate > 0 ? ` in ~${left / rate > 100 * 86400 ? '100d+' : G.fmtTime(Math.ceil(left / rate))}` : '';
  setText($('prestige-info'), pending >= 1
    ? `${have}${fmt(pending + 1, 0)} Seeds${when}, at ${fmt(G.nextSeedAt(S))} spores ${S.voids ? 'since the last Void' : 'all time'}.`
    : `${have}Earn ${fmt(left)} more spores to grow your ${S.seedsTotal ? 'next' : 'first'} Seed${when}.`);
}
