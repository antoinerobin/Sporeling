// Toasts (bottom right, a polite live region) and floating "+N" text.
import { $, el } from './dom.js';
import { S } from './state.js';

export function toast(msg, cls) {
  const t = el('div', 'toast' + (cls ? ' ' + cls : ''), msg);
  $('toasts').appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, 3500);
  while ($('toasts').children.length > 4) $('toasts').firstChild.remove();
}

export function floater(x, y, text) {
  if (!S.settings.effects) return;
  const f = el('div', 'floater', text);
  f.style.left = x + 'px';
  f.style.top = y + 'px';
  document.body.appendChild(f);
  setTimeout(() => f.remove(), 900);
}
