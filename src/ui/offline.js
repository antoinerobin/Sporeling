// Time away: credits offline growth and sums it up in a Welcome back dialog.
import * as G from '../game/index.js';
import { p } from './dom.js';
import { S } from './state.js';
import { modal, modalOpen } from './modal.js';

const fmt = G.fmt;

// Credits `away` seconds of offline growth and sums it up, with the feats and Seeds it brought.
export function timeAway(away) {
  const seedsBefore = G.seedsPending(S);
  const off = G.applyOffline(S, away);
  if (!(off.gain > 0) || modalOpen()) return; // feats still toast via checkAch
  const rate = G.offlineEfficiency(S) < 1 ? ` (offline growth runs at ${G.offlineEfficiency(S) * 100}% speed)` : '';
  const capped = off.seconds < away ? ` Only the first ${G.fmtTime(off.seconds)} counted.` : '';
  const body = [p(`You were away for ${G.fmtTime(away)}. Your colony grew ${fmt(off.gain)} spores${rate}.${capped}`)];
  const feats = G.checkAchievements(S);
  if (feats.length) body.push(p(`Feats unlocked: ${feats.map(a => a.name).join(', ')} (+${fmt(feats.length * G.featBonus(S) * 100, 0)}% production).`));
  const seeds = G.seedsPending(S);
  if (seeds > seedsBefore) body.push(p(`You can now sporulate for ${fmt(seeds, 0)} Seed${seeds > 1 ? 's' : ''} (+${fmt(seeds - seedsBefore, 0)} while you were away).`));
  modal('Welcome back', body, [{ label: 'Lovely', value: 'ok' }]);
}
