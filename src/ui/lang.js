// The language: picked once per device (not part of the save), from the browser's language the first time.
// Changing it reloads the page, so every string is built in the new language.
import * as G from '../game/index.js';

const KEY = 'sporeling-lang';

export function setLang(l) { try { localStorage.setItem(KEY, l); } catch (e) { /* storage blocked: this visit only */ } G.setLang(l); }

// Sets the language and translates the page's static text (index.html is written in English).
export function initLang() {
  let l = null;
  try { l = localStorage.getItem(KEY); } catch (e) { /* storage blocked */ }
  G.setLang(l || ((navigator.languages || [navigator.language]).find(x => x?.split('-')[0] in G.LANGS)?.split('-')[0] ?? 'en'));
  document.documentElement.lang = G.lang;
  if (G.lang === 'en') return;
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) { const k = n.nodeValue.trim(); if (k) n.nodeValue = n.nodeValue.replace(k, () => G.t(k)); }
  for (const a of ['aria-label', 'title', 'placeholder']) for (const e of document.querySelectorAll(`[${a}]`)) e.setAttribute(a, G.t(e.getAttribute(a)));
}
