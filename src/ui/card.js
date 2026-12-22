// A buyable card (upgrade or mutation): title, price, description.
import { el } from './dom.js';

export function card(u, price) {
  const b = el('button', 'card');
  b.type = 'button';
  b.dataset.id = u.id;
  b.append(el('span', 'title', u.name), el('span', 'price', price), el('span', 'desc', u.desc));
  return b;
}
