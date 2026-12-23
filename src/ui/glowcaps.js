// Glowcaps on screen: spawning, catching, fading away.
import * as G from '../game/index.js';
const { t, tn } = G;
import { $, el } from './dom.js';
import { S } from './state.js';
import { toast, floater } from './toast.js';
import { play } from './sound.js';
import { modalOpen } from './modal.js';
import { checkAch } from './feats.js';
import { focusShroom } from './colony.js';
import { render } from './render.js';

const LIFETIME_MS = 13000;
const SVG = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M40 55 Q39 80 35 92 Q50 98 65 92 Q61 80 60 55Z" fill="#e8fff9"/><path d="M8 58 Q10 14 50 12 Q90 14 92 58 Q50 66 8 58Z" fill="#7ff7e0" stroke="#1fb79a" stroke-width="3"/><circle cx="34" cy="36" r="6" fill="#fff"/><circle cx="62" cy="28" r="4" fill="#fff"/><circle cx="70" cy="44" r="5" fill="#fff"/></svg>';
let nextGlow = 0, out = []; // glowcaps on screen: { b, timer }

export function initGlowcaps() { nextGlow = Date.now() + G.glowDelayMs(S, Math.random); }

// True while a catchable glowcap is on screen.
export const glowcapOut = () => out.length > 0;
export function catchGlowcap() { out[0]?.b.click(); }

export function maybeSpawnGlowcap(now) {
  if (!out.length && now >= nextGlow && !document.hidden && !modalOpen() && !G.glowcapsBlocked(S)) spawn();
}

function spawn() {
  const b = el('button', 'glowcap');
  b.type = 'button';
  b.setAttribute('aria-label', t('Catch the glowcap'));
  b.innerHTML = SVG;
  b.style.left = Math.round(40 + Math.random() * Math.max(0, innerWidth - 144)) + 'px';
  b.style.top = Math.round(80 + Math.random() * Math.max(0, innerHeight - 184)) + 'px';
  b.addEventListener('click', () => {
    const { msg, more = 0 } = G.collectGlowcap(S, Date.now(), Math.random);
    toast(msg, 'glow');
    const r = b.getBoundingClientRect();
    floater(r.left + r.width / 2, r.top, '✨');
    const hadFocus = document.activeElement === b;
    remove(b, false);
    if (more === 1) nextGlow = Date.now(); // the next step brings it
    else for (let i = 0; i < more; i++) spawn();
    if (hadFocus) focusShroom();
    checkAch();
    render();
  });
  $('glow-layer').appendChild(b);
  if (!out.length) { toast(t('A glowcap appeared! Click it or press G.'), 'glow'); play('chime'); } // once for a Monsoon
  out.push({ b, timer: setTimeout(() => remove(b, true), LIFETIME_MS) });
}

// fade: it was missed (counts for Let It Glow) and fades out; otherwise it just goes.
function remove(b, fade) {
  clearTimeout(out.find(o => o.b === b)?.timer);
  out = out.filter(o => o.b !== b);
  nextGlow = Date.now() + G.glowDelayMs(S, Math.random);
  if (fade) { S.glowMissed++; b.classList.add('leaving'); b.disabled = true; setTimeout(() => b.remove(), 1000); } else b.remove();
}

// Clears the screen: another save, or a run without glowcaps.
export function clearGlowcaps() { for (const { b } of out) remove(b, false); nextGlow = Date.now() + G.glowDelayMs(S, Math.random); }
