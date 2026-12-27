// Panspermia: the button, its hint text, its confirmation, auto-Panspermia, and the constellation (Mutations tab).
import * as G from '../game/index.js';
const { t, tn } = G;
import { $, p, setText, setClass, setBar } from './dom.js';
import { S } from './state.js';
import { card } from './card.js';
import { modal } from './modal.js';
import { toast } from './toast.js';
import { track } from './analytics.js';
import { checkAch } from './feats.js';
import { save } from './save.js';
import { focusShroom } from './colony.js';
import { refreshAll } from './render.js';
import { voidName, renderMilestones } from './void.js';
import { worldPicker, renderWorlds } from './worlds.js';

const fmt = G.fmt;
const starName = n => tn(n, '{n} Star Spore', '{n} Star Spores', { n: fmt(n, 0) });
const resets = () => [t('Everything a return to the Void resets starts over, and so do your Spores of the Void and their milestones.'),
  S.stars.memory ? t('Long Memory keeps your challenge rewards.') : t('Challenge rewards are lost too: earn them again, or light Long Memory first.'),
  t('Feats, Star Spores, automation settings and statistics are kept.'),
  S.challenge && t('This ends the {name} challenge, unfinished.', { name: G.CHALLENGE_BY_ID[S.challenge].name })].filter(Boolean).join(' ');
let cards = [], earned = []; // earned: the stars of the Panspermia challenges

export function initPanspermia() {
  $('star-btn').addEventListener('click', async () => {
    const pending = G.starsPending(S);
    if (pending < 1) return;
    const pick = worldPicker();
    const ans = G.skipsConfirm(S, 'star') && !S.challenge ? 'yes' : await modal(t('Leave for a new world?'), [
      pick.box,
      p(t('You will gain {gain}. Each one gives production ×3 while unspent, and +1 Spore of the Void per return, forever.', { gain: starName(pending) })),
      p(resets()),
    ], [{ label: t('Not yet'), value: 'no' }, { label: t('Panspermia'), value: 'yes', cls: 'danger' }]);
    if (ans === 'yes' && leaveWorld(pick.picked())) focusShroom();
  });

  const mode = $('auto-star-mode'), n = $('auto-star-n');
  mode.addEventListener('change', () => { S.auto.star = mode.value; syncAutoStar(); });
  n.addEventListener('change', () => {
    const v = parseFloat(n.value), stars = S.auto.star === 'stars';
    if (v > 0) S.auto[stars ? 'starN' : 'worldHours'] = stars ? G.clamp(Math.floor(v), G.VOID_N) : G.clamp(v, G.HOURS);
    syncAutoStar();
  });

  cards = G.STARS.map(c => $('stars').appendChild(card(c, '')));
  earned = G.CHALLENGES.filter(c => c.scope === 'world').map(c => ({ c, b: $('stars').appendChild(card({ id: c.id, name: c.reward, desc: G.rewardText(c, c.base) }, '')) }));
  $('stars').addEventListener('click', e => {
    const c = G.STAR_BY_ID[e.target.closest('.card')?.dataset.id];
    if (c && G.buyStar(S, c.id)) { toast(t('A new star shines: {name}', { name: c.name })); checkAch(); save(); refreshAll(); }
  });
  $('star-reset').addEventListener('click', async () => {
    const refund = G.starRefund(S), pending = G.starsPending(S);
    if (!refund) return;
    const ans = await modal(t('Reset the constellation?'), [
      p(pending ? t('Every star goes out and you get back {stars}, plus {more} from Panspermia.', { stars: starName(refund), more: starName(pending) })
        : t('Every star goes out and you get back {stars}. Your current world starts over, for no new Star Spore.', { stars: starName(refund) })),
      p(t('Everything a return to the Void resets starts over, and so do your Spores of the Void, their milestones and your challenge rewards.')),
    ], [{ label: t('Cancel'), value: 'no' }, { label: t('Reset and start over'), value: 'yes', cls: 'danger' }]);
    if (ans !== 'yes') return;
    const before = S.starTotal, r = G.resetStars(S, Date.now());
    toast(t('Constellation reset: {left} to spend.', { left: starName(S.starSpores) }));
    if (r.gain) announceWorld(before); else { checkAch(); save(); refreshAll(); }
  });
}

// Panspermia now, by hand (to `world`) or automatically. Returns the Star Spores gained.
export function leaveWorld(world) {
  const before = S.starTotal, gain = G.panspermia(S, Date.now(), world);
  if (gain) announceWorld(before);
  return gain;
}

export function announceWorld(before) {
  track('panspermia');
  const w = G.WORLD_BY_ID[S.world];
  toast(t('{icon} A new world, {world}: +{gain}.', { icon: w.icon, world: w.name, gain: starName(S.starTotal - before) }));
  for (const m of G.STAR_MILESTONES) if (before < m.at && S.starTotal >= m.at) toast(t('Unlocked: {name}.', { name: m.name }));
  checkAch(); save(); refreshAll();
}

// Puts the saved auto-Panspermia rule into its controls (on load, import, or after an edit).
export function syncAutoStar() {
  const a = S.auto, n = $('auto-star-n'), stars = a.star === 'stars';
  $('auto-star-mode').value = a.star;
  $('auto-star-n-box').hidden = a.star === 'off';
  n.value = String(stars ? a.starN : a.worldHours);
  [n.min, n.max] = (stars ? G.VOID_N : G.HOURS).map(String);
  n.step = stars ? '1' : '0.1';
  n.setAttribute('aria-label', t(stars ? 'Pending Star Spores' : 'World length in hours'));
}

export function renderPanspermia() {
  $('star-box').hidden = !G.starsUnlocked(S);
  if ($('star-box').hidden) return;
  const pending = G.starsPending(S), btn = $('star-btn'), next = G.nextStarAt(S);
  btn.disabled = pending < 1;
  setText(btn, pending ? t('Panspermia for {gain}', { gain: starName(pending) }) : t('Panspermia'));
  setBar($('star-bar'), S.voidSpores / next);
  const have = S.starTotal ? t('You have {have}: production ×{p}, +{n} per return to the Void.', { have: starName(S.starSpores), p: fmt(Math.pow(3, S.starSpores)), n: voidName(S.starTotal) }) + '\n' : '';
  setText($('star-info'), have + t('Next at {n} in this world (now {now}).', { n: voidName(next), now: fmt(S.voidSpores, 0) }));
  renderWorlds();
  $('auto-star').hidden = S.starTotal < G.STAR_PERK_AT.star;
  renderMilestones('star-perks', G.STAR_MILESTONES, m => S.starTotal >= m.at, 'Panspermia milestones: {n} / {all}', starName);
}

// The constellation, under the mutations (only rendered while that tab is open).
export function renderStars() {
  $('stars-box').hidden = !S.starTotal;
  if (!S.starTotal) return;
  setText($('stars-have'), t('You have {stars} (production ×{p}).', { stars: starName(S.starSpores), p: fmt(Math.pow(3, S.starSpores)) }));
  G.STARS.forEach((c, i) => {
    const b = cards[i], owned = !!S.stars[c.id], locked = G.starLocked(S, c), cost = G.starCost(S, c), can = !owned && !locked && S.starSpores >= cost;
    if (c.repeatable) setText(b.querySelector('.title'), t('{name} · level {n}', { name: c.name, n: S.sky }));
    setText(b.querySelector('.price'), owned ? t('Lit') : locked ? t('Needs {name}', { name: G.STAR_BY_ID[c.needs].name }) : starName(cost));
    let note = '';
    if (can) {
      // Production change if bought, counting the bonus lost from the Star Spores spent.
      const after = structuredClone(S); G.buyStar(after, c.id);
      note = t('If bought now: production ×{r}', { r: fmt(G.globalMult(after) / G.globalMult(S)) });
      setClass(b, 'loss', G.globalMult(after) < G.globalMult(S));
    }
    setText(b.querySelector('.note'), note);
    setClass(b, 'owned', owned);
    setClass(b, 'poor', !owned && !can);
  });
  for (const { c, b } of earned) {
    const lit = !!S.challengesDone[c.id];
    b.hidden = !lit && !G.worldChallengesUnlocked(S);
    setText(b.querySelector('.price'), lit ? t('Lit') : '');
    setText(b.querySelector('.note'), lit ? '' : t('Complete the {name} challenge.', { name: c.name }));
    setClass(b, 'owned', lit); setClass(b, 'poor', !lit);
  }
  $('star-reset').disabled = !G.starRefund(S);
}
