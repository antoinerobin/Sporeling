// The one shared <dialog>. Resolves with the value of the button used to close it ('' on Escape).
import { $, el } from './dom.js';

export function modal(title, body, actions) {
  const dlg = $('modal');
  $('modal-title').textContent = title;
  $('modal-body').replaceChildren(...(Array.isArray(body) ? body : [body]));
  $('modal-actions').replaceChildren(...actions.map(a => {
    const b = el('button', 'btn' + (a.cls ? ' ' + a.cls : ''), a.label);
    b.value = a.value;
    if (a.onClick) { b.type = 'button'; b.addEventListener('click', a.onClick); }
    return b;
  }));
  dlg.returnValue = '';
  return new Promise(resolve => {
    dlg.addEventListener('close', () => resolve(dlg.returnValue), { once: true });
    dlg.showModal();
    dlg.querySelector('#modal-body input:checked, #modal-body textarea, #modal-actions button').focus(); // not the scrolling body
  });
}

export const modalOpen = () => $('modal').open;
