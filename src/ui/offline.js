// Time away: credits offline growth and sums it up in a Welcome back dialog.
import * as G from '../game/index.js';
const { t, tn } = G;
import { p, el } from './dom.js';
import { streakText } from './colony.js';
import { countFeats } from './feats.js';
import { S } from './state.js';
import { modal, modalOpen } from './modal.js';

const fmt = G.fmt;

// Credits `away` seconds of offline growth and sums it up, with the feats and Seeds it brought.
export function timeAway(away) {
  const seedsBefore = G.seedsPending(S);
  const off = G.applyOffline(S, away);
  if (!(off.gain > 0) || modalOpen()) return; // feats still toast via checkAch
  const rate = G.offlineEfficiency(S) < 1 ? ' ' + t('Offline growth runs at {p}% speed.', { p: fmt(G.offlineEfficiency(S) * 100, 0) }) : '';
  const capped = off.seconds < away ? ' ' + t('Only the first {time} counted.', { time: G.fmtTime(off.seconds) }) : '';
  const body = [el('p', 'hero', t('+{n} spores', { n: fmt(off.gain) })), p(t('Your colony kept growing while you were away for {time}.', { time: G.fmtTime(away) }) + rate + capped)];
  const feats = G.checkAchievements(S);
  countFeats(feats.length);
  if (feats.length > 5) body.push(p(`🏅 ${t('{n} feats unlocked (+{p}% production)', { n: feats.length, p: fmt(feats.length * G.featBonus(S) * 100, 0) })}`));
  else if (feats.length) body.push(p('🏅 ' + t('Feats unlocked: {names} (+{p}% production).', { names: feats.map(a => a.name).join(', '), p: fmt(feats.length * G.featBonus(S) * 100, 0) })));
  const seeds = G.seedsPending(S);
  if (seeds > seedsBefore) body.push(p(tn(seeds, 'You can now sporulate for {n} Seed (+{more} while you were away).', 'You can now sporulate for {n} Seeds (+{more} while you were away).', { n: fmt(seeds, 0), more: fmt(seeds - seedsBefore, 0) })));
  if (G.forageReady(S, new Date())) body.push(p(`🧺 ${t('Your daily forage is ready.')} ${S.forageStreak ? streakText(S.forageStreak) : ''}`));
  modal(t('Welcome back'), body, [{ label: t('Lovely'), value: 'ok', cls: 'primary' }]);
}
