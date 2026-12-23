// Challenges: the list in the Mutations tab, the active one under the mushroom, and announcing completion.
import * as G from '../game/index.js';
const { t, tn } = G;
import { $, p, setText, setClass } from './dom.js';
import { S } from './state.js';
import { card } from './card.js';
import { modal } from './modal.js';
import { toast } from './toast.js';
import { play } from './sound.js';
import { track } from './analytics.js';
import { checkAch } from './feats.js';
import { save } from './save.js';
import { focusShroom } from './colony.js';
import { refreshAll } from './render.js';

const fmt = G.fmt;
const seeds = n => tn(n, '{n} Seed', '{n} Seeds', { n: fmt(n, 0) });
const terms = c => `${c.rule} ${t('Earn {n} spores in the run to unlock {reward}: {desc}', { n: fmt(c.goal), reward: c.reward, desc: c.rewardDesc })}`;
let cards = [];

export function initChallenges() {
  cards = G.CHALLENGES.map(c => $('challenges').appendChild(card(c, '')));

  $('challenges').addEventListener('click', async e => {
    const c = G.CHALLENGE_BY_ID[e.target.closest('.card')?.dataset.id];
    if (!c || S.challengesDone[c.id] || S.challenge === c.id) return;
    const pending = G.seedsPending(S);
    const ans = await modal(t('Start {name}?', { name: c.name }), [
      p(terms(c)),
      p((pending >= 1 ? t('This sporulates for {seeds}: spores, producers and upgrades reset.', { seeds: seeds(pending) })
        : t('This sporulates, for no new Seeds: spores, producers and upgrades reset.')) + ' ' + t('You can abandon at any time; the run then goes on without the handicap.')),
    ], [{ label: t('Not yet'), value: 'no' }, { label: t('Start challenge'), value: 'yes', cls: 'prestige-btn' }]);
    if (ans !== 'yes') return;
    const gain = G.startChallenge(S, c.id, Date.now());
    if (gain < 0) return;
    if (gain) track('sporulate');
    toast(t('Challenge started: {name}.', { name: c.name }) + (gain ? ` +${seeds(gain)}.` : ''));
    checkAch(); save(); refreshAll();
    focusShroom();
  });

  $('challenge-quit').addEventListener('click', async () => {
    const ans = await modal(t('Abandon the challenge?'), [p(t('The handicap lifts and the run goes on, with no reward. You can start the challenge again later.'))],
      [{ label: t('Keep going'), value: 'no' }, { label: t('Abandon'), value: 'yes', cls: 'danger' }]);
    if (ans !== 'yes') return;
    G.abandonChallenge(S); save(); refreshAll();
  });
}

// Called from the game loop: announces a challenge whose goal was just reached.
export function checkChallenge() {
  const c = G.checkChallenge(S);
  if (!c) return;
  track(`challenge-${c.id}`);
  play('jingle');
  toast(t('Challenge complete: {name}! {reward} unlocked: {desc}', { name: c.name, reward: c.reward, desc: c.rewardDesc }));
  save(); refreshAll();
}

// The active challenge, under the Sporulate button.
export function renderChallengeBar() {
  const c = G.CHALLENGE_BY_ID[S.challenge];
  $('challenge-box').hidden = !c;
  if (c) setText($('challenge-info'), t('Challenge: {name}. {rule} {n} / {goal} spores.', { name: c.name, rule: c.rule, n: fmt(S.runEarned), goal: fmt(c.goal) }));
}

// The list in the Mutations tab (only rendered while that tab is open).
export function renderChallenges() {
  const open = G.challengesUnlocked(S);
  $('challenges').hidden = !open;
  setText($('challenges-intro'), open
    ? t('Sporulate into a run with a handicap. Reach the goal to unlock a mutation Seeds can\'t buy, kept forever, even through the Void.')
    : t('Challenges unlock after {at} sporulations ({n} / {at}).', { at: G.CHALLENGES_AT, n: fmt(S.prestiges, 0) }));
  if (!open) return;
  G.CHALLENGES.forEach((c, i) => {
    const b = cards[i], done = !!S.challengesDone[c.id], active = S.challenge === c.id;
    setText(b.querySelector('.price'), t(done ? 'Completed' : active ? 'In progress' : 'Start'));
    setText(b.querySelector('.desc'), terms(c));
    setClass(b, 'owned', done || active);
  });
}
