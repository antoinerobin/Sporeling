// Challenges: the lists in their tab, the active one under the mushroom, and announcing completion.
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
import { announceWorld } from './panspermia.js';
import { worldPicker } from './worlds.js';
import { clearGlowcaps } from './glowcaps.js';

const fmt = G.fmt;
const seeds = n => tn(n, '{n} Seed', '{n} Seeds', { n: fmt(n, 0) });
const BOX = { run: 'challenges', void: 'void-challenges', world: 'world-challenges' };
let cards = [];

const goalText = c => {
  const n = fmt(G.challengeGoal(S, c), c.scope === 'run' ? 2 : 0);
  return c.scope === 'run' ? t('Goal: {n} spores in the run.', { n }) : c.scope === 'void' ? t('Goal: {n} Seeds in the cycle.', { n }) : t('Goal: {n} Spores of the Void in the world.', { n });
};
const reward = (c, tier) => `${c.reward}: ${G.rewardText(c, G.rewardValue(S, c.id, tier))}`;
// What completing it now brings: the next tier's reward, or the pair's bonus.
function gainText(c) {
  if (c.pair) return S.challengesDone[c.id] ? t('Pair completed: both rewards +10%.') : t('Completes both, and gives +10% to both rewards.');
  if (G.challengeTier(S, c.id) >= G.tierMax(c)) return t('Nothing more to unlock, but its record can be beaten.');
  return t('Unlocks {reward}', { reward: reward(c, G.attemptTier(S, c)) });
}
const recordText = r => `${G.fmtTime(r.sec)}, ${new Date(r.at).toLocaleDateString(G.lang)}`;

export function initChallenges() {
  cards = [...G.CHALLENGES, ...G.PAIRS].map(c => ({ c, b: $(c.pair ? 'pairs' : BOX[c.scope]).appendChild(card({ id: c.id, name: c.name, desc: c.rule }, '')) }));

  $('tab-challenges').addEventListener('click', e => {
    const c = G.CHALLENGE_BY_ID[e.target.closest('.card')?.dataset.id];
    if (c && G.canStartChallenge(S, c.id)) start(c);
  });

  $('challenge-quit').addEventListener('click', async () => {
    const ans = await modal(t('Abandon the challenge?'), [p({
      run: t('The handicap lifts and the run goes on, with no reward. You can start the challenge again later.'),
      void: t('The handicap lifts and the Void cycle goes on, with no reward. You can start the challenge again later.'),
      world: t('The handicap lifts and life in this world goes on, with no reward. You can start the challenge again later.'),
    }[G.challengeScope(S)])], [{ label: t('Keep going'), value: 'no' }, { label: t('Abandon'), value: 'yes', cls: 'danger' }]);
    if (ans !== 'yes') return;
    G.abandonChallenge(S); save(); refreshAll();
  });
}

// What starting it resets, by its scope.
const TERMS = {
  run() {
    const n = G.seedsPending(S);
    return (n ? t('This sporulates for {seeds}: spores, producers and upgrades reset.', { seeds: seeds(n) }) : t('This sporulates, for no new Seeds: spores, producers and upgrades reset.'))
      + ' ' + t('You can abandon at any time; the run then goes on without the handicap.');
  },
  void() {
    const n = G.voidGain(S);
    return (n ? t('This returns to the Void for {n}: Seeds, mutations and the current run reset.', { n: tn(n, '{n} Spore of the Void', '{n} Spores of the Void', { n: fmt(n, 0) }) })
      : t('This returns to the Void, for no new Spore of the Void: Seeds, mutations and the current run reset.')) + ' ' + t('You can sporulate as usual. Returning to the Void again ends the challenge unfinished.');
  },
  world() {
    const n = G.starsPending(S);
    return (n ? t('This is a Panspermia for {n}: everything it resets starts over.', { n: tn(n, '{n} Star Spore', '{n} Star Spores', { n: fmt(n, 0) }) })
      : t('This starts your world over, for no new Star Spore: everything a Panspermia resets.')) + ' ' + t('You can sporulate and return to the Void as usual. Another Panspermia ends the challenge unfinished.');
  },
};

async function start(c) {
  const pick = c.scope === 'world' && G.starsPending(S) ? worldPicker() : null;
  const ans = await modal(t('Start {name}?', { name: c.name }), [...(pick ? [pick.box] : []), p(`${c.rule} ${goalText(c)}`), p(gainText(c)), p(TERMS[c.scope]())],
    [{ label: t('Not yet'), value: 'no' }, { label: t('Start challenge'), value: 'yes', cls: c.scope === 'run' ? 'prestige-btn' : 'danger' }]);
  if (ans !== 'yes') return;
  const spores = S.voidSpores, stars = S.starTotal, gain = G.startChallenge(S, c.id, Date.now(), pick?.picked());
  if (gain < 0) return;
  if (G.glowcapsBlocked(S)) clearGlowcaps();
  toast(t('Challenge started: {name}.', { name: c.name }) + (gain && c.scope === 'run' ? ` +${seeds(gain)}.` : ''));
  if (gain && c.scope === 'void') announceVoid(spores);
  else if (gain && c.scope === 'world') announceWorld(stars);
  else { if (gain) track('sporulate'); checkAch(); save(); refreshAll(); }
  focusShroom();
}

// Called from the game loop: announces a challenge whose goal was just reached.
export function checkChallenge() {
  const done = G.checkChallenge(S, Date.now());
  if (!done) return;
  const { c, tier, sec, first, record } = done;
  track(`challenge-${c.id}`);
  play('jingle');
  const time = G.fmtTime(sec);
  toast((!first ? t('Challenge complete again: {name}, in {time}.', { name: c.name, time })
    : c.pair ? t('Pair complete: {name}, in {time}! Both rewards +10%.', { name: c.name, time })
      : G.tierMax(c) > 1 ? t('{name}, tier {n} complete in {time}! {reward}', { name: c.name, n: tier, time, reward: reward(c, tier) })
        : t('{name} complete in {time}! {reward}', { name: c.name, time, reward: reward(c, tier) })) + (record ? ' ' + t('A new record!') : ''));
  save(); refreshAll();
}

// The active challenge, under the Sporulate button.
export function renderChallengeBar() {
  const c = G.CHALLENGE_BY_ID[S.challenge];
  $('challenge-box').hidden = !c;
  if (!c) return;
  const goal = G.challengeGoal(S, c), have = G.challengeProgress(S);
  const vars = { name: G.tierMax(c) > 1 ? t('{name}, tier {n}', { name: c.name, n: G.attemptTier(S, c) }) : c.name, rule: c.rule, n: fmt(have, c.scope === 'run' ? 2 : 0), goal: fmt(goal) };
  setBar($('challenge-bar'), have / goal);
  setText($('challenge-info'), c.scope === 'void' ? t('Challenge: {name}. {rule} {n} / {goal} Seeds this Void cycle.', vars)
    : c.scope === 'world' ? t('Challenge: {name}. {rule} {n} / {goal} Spores of the Void in this world.', vars) : t('Challenge: {name}. {rule} {n} / {goal} spores.', vars));
}

// The lists in the Challenges tab (only rendered while that tab is open).
export function renderChallenges() {
  const open = G.challengesUnlocked(S);
  $('challenges').hidden = !open;
  setText($('challenges-intro'), open
    ? t('Sporulate into a run with a handicap. Reach the goal to unlock a mutation Seeds can\'t buy, kept even through the Void. Each can be done again, up to tier 5, for a stronger one.')
    : t('Challenges unlock after {at} sporulations ({n} / {at}).', { at: G.CHALLENGES_AT, n: fmt(S.prestiges, 0) }));
  $('pairs-box').hidden = !(open && G.pairsUnlocked(S));
  $('void-challenges-box').hidden = !G.voidChallengesUnlocked(S);
  $('world-challenges-box').hidden = !G.worldChallengesUnlocked(S);
  for (const { c, b } of cards) {
    const active = S.challenge === c.id, tier = G.challengeTier(S, c.id), max = G.tierMax(c), next = G.attemptTier(S, c);
    setText(b.querySelector('.price'), active ? t('In progress') : !G.canStartChallenge(S, c.id) ? t('Not during a longer challenge') : max === 1 || tier === max ? t(tier ? 'Start again' : 'Start') : t('Start tier {n}', { n: next }));
    // The record of the tier on offer, or of the last one completed.
    const at = S.records[G.recordKey(c, next)] ? next : tier, r = S.records[G.recordKey(c, at)];
    setText(b.querySelector('.note'), [
      tier && !c.pair && (max === 1 ? t('Completed. {reward}', { reward: reward(c, tier) }) : t('Tier {n} / {max}. {reward}', { n: tier, max, reward: reward(c, tier) })),
      goalText(c), gainText(c),
      r && (max === 1 ? t('Record: {record}', { record: recordText(r) }) : t('Tier {n} record: {record}', { n: at, record: recordText(r) })),
    ].filter(Boolean).join('\n'));
    setClass(b, 'owned', active);
  }
}
