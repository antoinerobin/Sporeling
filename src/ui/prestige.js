// Sporulate: the button, its hint text, its confirmation, and auto-sporulate.
import * as G from '../game/index.js';
const { t, tn } = G;
import { $, p, setText, setClass, setBar } from './dom.js';
import { S } from './state.js';
import { modal } from './modal.js';
import { toast } from './toast.js';
import { track } from './analytics.js';
import { checkAch } from './feats.js';
import { save } from './save.js';
import { focusShroom } from './colony.js';
import { refreshAll } from './render.js';

const fmt = G.fmt;
const seeds = n => tn(n, '{n} Seed', '{n} Seeds', { n: fmt(n, 0) });
const bonusPct = () => Math.round(G.seedBonus(S) * 100); // production per unspent Seed, in %

export function initPrestige() {
  $('prestige-btn').addEventListener('click', async () => {
    const pending = G.seedsPending(S);
    if (pending < 1) return;
    const ends = S.challenge && !G.inVoidChallenge(S); // ending a challenge always asks
    const ans = G.skipsConfirm(S, 'sporulate') && !ends ? 'yes' : await modal(t('Sporulate?'), [
      p(t('Release your colony into the wind. You will gain {seeds} (+{p}% production while unspent).', { seeds: seeds(pending), p: fmt(pending * bonusPct(), 0) })),
      p([t('Spores, producers and upgrades reset.'), S.mutations.rootstock && t('Rootstock keeps 10% of each producer.'),
        S.mutations.memory && t('Muscle Memory keeps tap upgrades.'), t('Seeds, mutations and feats are kept.'),
        ends && t('This ends the {name} challenge, unfinished.', { name: G.CHALLENGE_BY_ID[S.challenge].name })].filter(Boolean).join(' ')),
    ], [{ label: t('Not yet'), value: 'no' }, { label: t('Sporulate'), value: 'yes', cls: 'prestige-btn' }]);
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
  toast(t(auto ? 'Auto-sporulated: +{seeds}.' : 'Sporulated! +{seeds}. Visit Mutations to spend them.', { seeds: seeds(gain) }));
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
  n.setAttribute('aria-label', t(seeds ? 'Multiple of Seeds earned' : 'Run length in minutes'));
}

export function renderPrestige(now) {
  const pending = G.seedsPending(S);
  const btn = $('prestige-btn');
  $('prestige-box').hidden = !(S.prestiges || S.seedsTotal || S.seedEarned >= G.SEED_BASE / 100); // too far off to mention before
  // Progress to the next Seed, counted in Seeds: spores would sit near 0 until the very end.
  setBar($('prestige-bar'), Math.pow(S.seedEarned / G.SEED_BASE, G.SEED_EXP) * G.seedMult(S) - S.seedsTotal - pending);
  $('auto-spor').hidden = !G.autoUnlocked(S, 'sporulate');
  btn.disabled = pending < 1;
  setText(btn, pending >= 1 ? t('Sporulate for {seeds}', { seeds: seeds(pending) }) : t('Sporulate'));
  // Rule of thumb: sporulate once this run would at least double the Seeds you have earned.
  setClass(btn, 'nudge', pending >= Math.max(1, S.seedsTotal));
  const have = S.seeds ? t('You have {seeds} (+{p}% production).', { seeds: seeds(S.seeds), p: fmt(S.seeds * bonusPct(), 0) }) + '\n' : '';
  const left = G.nextSeedAt(S) - S.seedEarned, rate = G.totalRate(S, now);
  const when = rate > 0 ? t(' in ~{time}', { time: left / rate > 100 * 86400 ? t('100d+') : G.fmtTime(Math.ceil(left / rate)) }) : '';
  setText($('prestige-info'), have + (pending >= 1
    ? t(S.voids ? '{n} Seeds{when}, at {at} spores since the last Void.' : '{n} Seeds{when}, at {at} spores all time.', { n: fmt(pending + 1, 0), when, at: fmt(G.nextSeedAt(S)) })
    : t(S.seedsTotal ? 'Earn {n} more spores to grow your next Seed{when}.' : 'Earn {n} more spores to grow your first Seed{when}.', { n: fmt(left), when })));
}
