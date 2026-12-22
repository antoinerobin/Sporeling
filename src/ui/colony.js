// The colony panel: spore count, the mushroom to tap, its scenery, the season, the daily forage
// and the active glowcap effects.
import * as G from '../game/index.js';
import { $, el, setText, setClass } from './dom.js';
import { S } from './state.js';
import { floater, toast } from './toast.js';
import { checkAch } from './feats.js';
import { play } from './sound.js';
import { render } from './render.js';

let shroom, scenes, seasonScenes;

export function initColony() {
  shroom = $('shroom');
  scenes = [...shroom.querySelectorAll('.scene')];
  seasonScenes = [...shroom.querySelectorAll('.season')];
  $('forage-btn').addEventListener('click', () => {
    const gain = G.forage(S, new Date());
    if (!gain) return;
    play('chime');
    toast(`You foraged ${G.fmt(gain)} spores. Streak: ${S.forageStreak} day${S.forageStreak > 1 ? 's' : ''} (+${Math.min(S.forageStreak, G.FORAGE_STREAK_MAX)}% production).`, 'glow');
    checkAch();
    render();
  });
  shroom.addEventListener('click', e => {
    if (G.tapsBlocked(S)) return;
    const v = G.click(S, Date.now());
    play('pop');
    let x = e.clientX, y = e.clientY;
    if (!e.detail) { const r = shroom.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 3; } // keyboard tap
    floater(x, y, '+' + G.fmt(v));
    shroom.classList.add('pop');
    setTimeout(() => shroom.classList.remove('pop'), 60);
    render();
  });
  // Holding Enter/Space must not become a free autoclicker.
  shroom.addEventListener('keydown', e => { if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault(); });
}

export const focusShroom = () => shroom.focus();

export function renderColony(now) {
  setText($('spores'), G.fmt(Math.floor(S.spores)));
  setText($('sps'), `${G.fmt(G.totalRate(S, now))} per second`);
  setText($('tap-value'), G.tapsBlocked(S) ? 'Taps do nothing during Hands Tied' : `+${G.fmt(G.clickValue(S, now))} per tap`);
  setClass(shroom, 'glowing', G.prodBuff(S, now) > 1);
  setClass(shroom, 'storm', G.buffMult(S, 'click', now) > 1);
  // Each scenery layer shows while its producer is owned.
  for (const g of scenes) { const on = S.owned[g.dataset.tier] > 0; if (g.hasAttribute('hidden') === on) g.toggleAttribute('hidden', !on); }
  const k = G.seasonIndex(S);
  for (const g of seasonScenes) { const on = +g.dataset.season === k; if (g.hasAttribute('hidden') === on) g.toggleAttribute('hidden', !on); }
  renderSeason();
  renderForage();
  renderBuffs(now);
}

function renderSeason() {
  const se = G.season(S);
  const boosted = G.TIERS.filter((t, i) => G.seasonBoosted(S, i) && G.tierVisible(S, i)).map(t => t.name);
  setText($('season'), `${se.icon} ${se.name}${boosted.length ? ': ' + boosted.join(', ') + ' ×2' : ''} · ${G.fmtTime(Math.ceil(G.seasonLeft(S)))} left`);
}

function renderForage() {
  const ready = G.forageReady(S, new Date()), streak = S.forageStreak;
  const b = $('forage-btn');
  b.disabled = !ready;
  setText(b, ready ? `Forage +${G.fmt(G.forageGain(S))}` : 'Foraged today');
  setText($('forage-info'), (streak ? `Streak: ${streak} day${streak > 1 ? 's' : ''}, +${Math.min(streak, G.FORAGE_STREAK_MAX)}% production. ` : '')
    + (ready ? 'Forage once a day to build a streak.' : 'Come back tomorrow.'));
}

function renderBuffs(now) {
  const str = S.buffs.map(b => `${b.name} ${b.kind === 'discount' ? 'upgrades ' : ''}×${b.mult} · ${Math.ceil((b.until - now) / 1000)}s`).join('|');
  const ul = $('buffs');
  if (ul.dataset.key === str) return;
  ul.dataset.key = str;
  ul.replaceChildren(...(str ? str.split('|').map(s => el('li', null, s)) : []));
}
