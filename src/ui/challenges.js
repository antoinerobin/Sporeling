// Challenges: the list in their tab, the active one under the mushroom, and announcing completion.
import * as G from '../game/index.js';
const { t, tn } = G;
import { $, p, setText, setClass, setBar } from './dom.js';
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
import { announceVoid } from './void.js';
import { removeGlowcap } from './glowcaps.js';

const fmt = G.fmt;
const seeds = n => tn(n, '{n} Seed', '{n} Seeds', { n: fmt(n, 0) });
const goalText = c => (c.void ? t('Earn {n} Seeds in the cycle to unlock {reward}: {desc}', { n: fmt(c.goal, 0), reward: c.reward, desc: c.rewardDesc }) : t('Earn {n} spores in the run to unlock {reward}: {desc}', { n: fmt(c.goal), reward: c.reward, desc: c.rewardDesc }));
const terms = c => `${c.rule} ${goalText(c)}`;
let cards = [];

export function initChallenges() {
  cards = G.CHALLENGES.map(c => $(c.void ? 'void-challenges' : 'challenges').appendChild(card(c, '')));

  $('tab-challenges').addEventListener('click', async e => {
    const c = G.CHALLENGE_BY_ID[e.target.closest('.card')?.dataset.id];
    if (!c || !G.canStartChallenge(S, c.id)) return;
    if (c.void) { startVoidChallenge(c); return; }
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
    const ans = await modal(t('Abandon the challenge?'), [p(t(G.inVoidChallenge(S) ? 'The handicap lifts and the Void cycle goes on, with no reward. You can start the challenge again later.'
      : 'The handicap lifts and the run goes on, with no reward. You can start the challenge again later.'))],
      [{ label: t('Keep going'), value: 'no' }, { label: t('Abandon'), value: 'yes', cls: 'danger' }]);
    if (ans !== 'yes') return;
    G.abandonChallenge(S); save(); refreshAll();
  });
}

async function startVoidChallenge(c) {
  const pending = G.voidPending(S);
  const ans = await modal(t('Start {name}?', { name: c.name }), [
    p(terms(c)),
    p((pending >= 1 ? t('This returns to the Void for {n}: Seeds, mutations and the current run reset.', { n: tn(pending, '{n} Spore of the Void', '{n} Spores of the Void', { n: fmt(pending, 0) }) })
      : t('This returns to the Void, for no new Spore of the Void: Seeds, mutations and the current run reset.')) + ' '
      + t('You can sporulate as usual. Returning to the Void again ends the challenge unfinished.')),
  ], [{ label: t('Not yet'), value: 'no' }, { label: t('Start challenge'), value: 'yes', cls: 'danger' }]);
  if (ans !== 'yes') return;
  const before = S.voidSpores, gain = G.startChallenge(S, c.id, Date.now());
  if (gain < 0) return;
  if (G.glowcapsBlocked(S)) removeGlowcap(false);
  toast(t('Challenge started: {name}.', { name: c.name }));
  if (gain) announceVoid(before);
  else { checkAch(); save(); refreshAll(); }
  focusShroom();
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
  if (!c) return;
  const vars = { name: c.name, rule: c.rule, n: fmt(G.challengeProgress(S), c.void ? 0 : 2), goal: fmt(c.goal) };
  setBar($('challenge-bar'), G.challengeProgress(S) / c.goal);
  setText($('challenge-info'), c.void ? t('Challenge: {name}. {rule} {n} / {goal} Seeds this Void cycle.', vars) : t('Challenge: {name}. {rule} {n} / {goal} spores.', vars));
}

// The list in the Challenges tab (only rendered while that tab is open).
export function renderChallenges() {
  const open = G.challengesUnlocked(S);
  $('challenges').hidden = !open;
  setText($('challenges-intro'), open
    ? t('Sporulate into a run with a handicap. Reach the goal to unlock a mutation Seeds can\'t buy, kept forever, even through the Void.')
    : t('Challenges unlock after {at} sporulations ({n} / {at}).', { at: G.CHALLENGES_AT, n: fmt(S.prestiges, 0) }));
  $('void-challenges-box').hidden = !G.voidChallengesUnlocked(S);
  G.CHALLENGES.forEach((c, i) => {
    const b = cards[i], done = !!S.challengesDone[c.id], active = S.challenge === c.id;
    const can = G.canStartChallenge(S, c.id);
    setText(b.querySelector('.price'), t(done ? 'Completed' : active ? 'In progress' : can ? 'Start' : 'Not during a Void challenge'));
    setText(b.querySelector('.desc'), c.rule);
    setText(b.querySelector('.note'), goalText(c));
    setClass(b, 'owned', done || active);
  });
}
