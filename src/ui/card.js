// A buyable card (upgrade or mutation): an optional icon, title, price, description, and a note.
import { el } from './dom.js';

export function card(u, price, icon) {
  const b = el('button', 'card');
  b.type = 'button';
  b.dataset.id = u.id;
  if (icon) { const i = el('span', 'icon', icon); i.setAttribute('aria-hidden', 'true'); b.append(i); b.classList.add('has-icon'); }
  b.append(el('span', 'title', u.name), el('span', 'price', price), el('span', 'desc', u.desc), el('span', 'note'));
  return b;
}
