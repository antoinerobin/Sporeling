// The panel tabs. On a wide screen Growth is always visible and the tabs switch the side panel; on narrower ones
// (layout.css) Growth is a tab like the others, and data-view on <main> says which of the two shows.
import * as G from '../game/index.js';
import { $ } from './dom.js';
import { S } from './state.js';
import { refreshAll } from './render.js';

let wide, main, buttons;
const scrolls = {}; // page scroll of each tab, put back on return
let side = 'upgrades';
const current = () => (wide.matches || main.dataset.view === 'side' ? side : 'growth');

function sync() {
  for (const b of buttons) {
    b.setAttribute('aria-pressed', String(b.dataset.tab === current()));
    if (b.dataset.tab !== 'growth') $('tab-' + b.dataset.tab).hidden = b.dataset.tab !== side;
  }
}

export function openTab(name) {
  scrolls[current()] = scrollY;
  main.dataset.view = name === 'growth' ? 'growth' : 'side';
  if (name !== 'growth') side = name;
  sync();
  refreshAll();
  document.querySelector('.side').scrollTop = 0;
  scrollTo(0, wide.matches ? 0 : scrolls[name] || 0);
}

export function initTabs() {
  wide = matchMedia('(min-width: 1180px)'); // the same breakpoint as layout.css
  main = document.querySelector('.layout');
  buttons = [...document.querySelectorAll('[data-tab]')];
  for (const b of buttons) b.addEventListener('click', () => openTab(b.dataset.tab));
  wide.addEventListener('change', sync);
  sync();
}

export const tabOpen = name => side === name && (wide.matches || main.dataset.view === 'side');

// Mutations, Challenges and Symbionts appear once they mean something: with the first Seed, after the first sporulation,
// and once unlocked.
export function renderTabs() {
  const seeds = S.prestiges > 0 || S.seedsTotal > 0 || G.seedsPending(S) > 0;
  const show = { mutations: seeds, challenges: S.prestiges > 0, symbionts: G.symbiontsUnlocked(S) };
  for (const b of buttons) if (b.dataset.tab in show) b.hidden = !show[b.dataset.tab];
  if (show[side] === false) openTab('upgrades'); // a hard reset or an imported save
}
