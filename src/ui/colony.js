// The colony panel: spore count, the mushroom to tap, its scenery, the season, the daily forage
// and the active glowcap effects.
import * as G from '../game/index.js';
const { t, tn } = G;
import { $, el, setText, setClass } from './dom.js';
import { S } from './state.js';
import { floater, toast } from './toast.js';
import { checkAch } from './feats.js';
import { play } from './sound.js';
import { render } from './render.js';

let shroom, scenes, seasonScenes, symbiontScenes, shownSeason = -1;
export const streakText = k => tn(k, 'Streak: {k} day, +{p}% production.', 'Streak: {k} days, +{p}% production.', { k, p: Math.min(k, G.FORAGE_STREAK_MAX) });

export function initColony() {
  shroom = $('shroom');
  scenes = [...shroom.querySelectorAll('.scene')];
  seasonScenes = [...shroom.querySelectorAll('.season')];
  symbiontScenes = [...shroom.querySelectorAll('.symbiont-scene')];
  $('forage-btn').addEventListener('click', () => {
    const gain = G.forage(S, new Date());
    if (!gain) return;
    play('chime');
    toast(`${t('You foraged {n} spores.', { n: G.fmt(gain) })} ${streakText(S.forageStreak)}`, 'glow');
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
  const rate = G.fmt(G.totalRate(S, now));
  setText($('sps'), t('{n} per second', { n: rate }));
  setText($('mini-spores'), $('spores').textContent); setText($('mini-sps'), `+${rate}/s`); // phones: always in the top bar
  setClass(shroom, 'hint', !S.clicks);
  setText($('tap-value'), G.tapsBlocked(S) ? t('Taps do nothing during Hands Tied') : t('+{n} per tap', { n: G.fmt(G.clickValue(S, now)) }));
  setClass(shroom, 'glowing', G.prodBuff(S, now) > 1);
  setClass(shroom, 'storm', G.buffMult(S, 'click', now) > 1);
  // Each scenery layer shows while its producer is owned.
  for (const g of scenes) { const on = S.owned[g.dataset.tier] > 0; if (g.hasAttribute('hidden') === on) g.toggleAttribute('hidden', !on); }
  for (const g of symbiontScenes) { const on = G.symbiontActive(S, g.dataset.symbiont); if (g.hasAttribute('hidden') === on) g.toggleAttribute('hidden', !on); }
  const k = G.seasonIndex(S);
  for (const g of seasonScenes) { const on = +g.dataset.season === k; if (g.hasAttribute('hidden') === on) g.toggleAttribute('hidden', !on); }
  shroom.style.setProperty('--sky', S.world === 'earth' ? '' : `color-mix(in srgb, ${G.WORLD_BY_ID[S.world].sky} 38%, transparent)`); // each world has its own sky and ground
  shroom.style.setProperty('--ground', S.world === 'earth' ? 'none' : G.WORLD_BY_ID[S.world].ground);
  renderSeason();
  renderForage();
  renderBuffs(now);
}

function renderSeason() {
  const se = G.season(S), k = G.seasonIndex(S);
  const boosted = G.TIERS.filter((t, i) => G.seasonBoosted(S, i) && G.tierVisible(S, i)).map(t => t.name);
  const n = boosted.length;
  $('season').title = boosted.join(', ');
  setText($('season'), `${se.icon} ${n ? tn(n, '{season}: {n} producer ×2', '{season}: {n} producers ×2', { season: se.name, n }) : se.name} · ${t('{time} left', { time: G.fmtTime(Math.ceil(G.seasonLeft(S))) })}`);
  // Announce a new season (a toast is a polite live region), but not the one the page loads in.
  if (shownSeason >= 0 && k !== shownSeason) toast(t('{icon} {season} has come.', { icon: se.icon, season: se.name }));
  shownSeason = k;
}

function renderForage() {
  const ready = G.forageReady(S, new Date()), streak = S.forageStreak;
  const b = $('forage-btn');
  b.disabled = !ready;
  setText(b, ready ? t('Forage +{n}', { n: G.fmt(G.forageGain(S)) }) : t('Foraged today'));
  setText($('forage-info'), (streak ? streakText(streak) + ' ' : '') + t(ready ? 'Forage once a day to build a streak.' : 'Come back tomorrow.'));
}

function renderBuffs(now) {
  const free = S.freeUnits ? tn(S.freeUnits, '{n} free producer', '{n} free producers', { n: S.freeUnits }) : '';
  const str = [...S.buffs.map(b => `${G.BUFFS[b.kind].name} ${b.kind === 'discount' ? t('upgrades') + ' ' : ''}×${b.mult} · ${t('{s}s', { s: Math.ceil((b.until - now) / 1000) })}`), free].filter(Boolean).join('|');
  const ul = $('buffs');
  if (ul.dataset.key === str) return;
  ul.dataset.key = str;
  ul.replaceChildren(...(str ? str.split('|').map(s => el('li', null, s)) : []));
}
