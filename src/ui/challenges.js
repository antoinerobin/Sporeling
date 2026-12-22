// Challenges: the list in the Mutations tab, the active one under the mushroom, and announcing completion.
import * as G from '../game/index.js';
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
const seeds = n => `${fmt(n, 0)} Seed${n > 1 ? 's' : ''}`;
const terms = c => `${c.rule} Earn ${fmt(c.goal)} spores in the run to unlock ${c.reward}: ${c.rewardDesc}`;
let cards = [];

export function initChallenges() {
  cards = G.CHALLENGES.map(c => $('challenges').appendChild(card(c, '')));

  $('challenges').addEventListener('click', async e => {
    const c = G.CHALLENGE_BY_ID[e.target.closest('.card')?.dataset.id];
    if (!c || S.challengesDone[c.id] || S.challenge === c.id) return;
    const pending = G.seedsPending(S);
    const ans = await modal(`Start ${c.name}?`, [
      p(terms(c)),
      p(`This sporulates${pending >= 1 ? ` for ${seeds(pending)}` : ', for no new Seeds'}: spores, producers and upgrades reset. You can abandon at any time; the run then goes on without the handicap.`),
    ], [{ label: 'Not yet', value: 'no' }, { label: 'Start challenge', value: 'yes', cls: 'prestige-btn' }]);
    if (ans !== 'yes') return;
    const gain = G.startChallenge(S, c.id, Date.now());
    if (gain < 0) return;
    if (gain) track('sporulate');
    toast(`Challenge started: ${c.name}.${gain ? ` +${seeds(gain)}.` : ''}`);
    checkAch(); save(); refreshAll();
    focusShroom();
  });

  $('challenge-quit').addEventListener('click', async () => {
    const ans = await modal('Abandon the challenge?', [p('The handicap lifts and the run goes on, with no reward. You can start the challenge again later.')],
      [{ label: 'Keep going', value: 'no' }, { label: 'Abandon', value: 'yes', cls: 'danger' }]);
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
  toast(`Challenge complete: ${c.name}! ${c.reward} unlocked: ${c.rewardDesc}`);
  save(); refreshAll();
}

// The active challenge, under the Sporulate button.
export function renderChallengeBar() {
  const c = G.CHALLENGE_BY_ID[S.challenge];
  $('challenge-box').hidden = !c;
  if (c) setText($('challenge-info'), `Challenge: ${c.name}. ${c.rule} ${fmt(S.runEarned)} / ${fmt(c.goal)} spores.`);
}

// The list in the Mutations tab (only rendered while that tab is open).
export function renderChallenges() {
  const open = G.challengesUnlocked(S);
  $('challenges').hidden = !open;
  setText($('challenges-intro'), open
    ? 'Sporulate into a run with a handicap. Reach the goal to unlock a mutation Seeds can\'t buy, kept forever, even through the Void.'
    : `Challenges unlock after ${G.CHALLENGES_AT} sporulations (${fmt(S.prestiges, 0)} / ${G.CHALLENGES_AT}).`);
  if (!open) return;
  G.CHALLENGES.forEach((c, i) => {
    const b = cards[i], done = !!S.challengesDone[c.id], active = S.challenge === c.id;
    setText(b.querySelector('.price'), done ? 'Completed' : active ? 'In progress' : 'Start');
    setText(b.querySelector('.desc'), terms(c));
    setClass(b, 'owned', done || active);
  });
}
