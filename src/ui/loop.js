// The game loop: 10 steps a second, plus a catch-up step whenever the tab becomes visible.
import * as G from '../game/index.js';
import { S } from './state.js';
import { save, saveIfDue } from './save.js';
import { checkAch } from './feats.js';
import { checkChallenge } from './challenges.js';
import { maybeSpawnGlowcap, glowcapOut } from './glowcaps.js';
import { timeAway } from './offline.js';
import { render } from './render.js';
import { getBuyMode } from './producers.js';
import { sporulate } from './prestige.js';
import { returnToVoid } from './void.js';
import { leaveWorld } from './panspermia.js';
import { checkMastery } from './worlds.js';

let lastTime = Date.now(), titleAt = 0;
export const resetClock = () => { lastTime = Date.now(); };

function step() {
  const now = Date.now();
  const dt = (now - lastTime) / 1000;
  lastTime = now;
  // A gap this long is sleep or a frozen tab, not background throttling (≤ ~60s): treat it as time away.
  if (dt > 300) timeAway(dt);
  else G.tick(S, dt, now);
  if (G.autoBuy(S, getBuyMode(), now)) checkAch();
  if (G.autoSporulateDue(S, now)) sporulate(true);
  if (G.autoVoidDue(S, now)) returnToVoid();
  checkMastery();
  if (G.autoStarDue(S, now)) leaveWorld();
  G.markDay(S, new Date(now));
  G.sampleHistory(S, now);
  checkChallenge();
  checkAch();
  maybeSpawnGlowcap(now);
  saveIfDue(now);
  if (now - titleAt > 1000) { titleAt = now; const best = G.bestValueTier(S);
    // The season's icon when the best-value producer is one it boosts: a hint to buy now.
    document.title = `${glowcapOut() ? `✨ ${G.t('Glowcap!')} · ` : ''}${best >= 0 && G.seasonBoosted(S, best) ? G.season(S).icon + ' ' : ''}${G.t('{n} spores', { n: G.fmt(Math.floor(S.spores)) })} · Sporeling`; }
  if (!document.hidden) render();
}

export function startLoop() {
  setInterval(step, 100);
  addEventListener('pagehide', () => save());
  // Coming back: catch up and render now. A hidden tab's interval is throttled (Chrome: once a minute
  // after 5 min), and its next run can lag that long after the tab is visible again.
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); else step(); });
}
