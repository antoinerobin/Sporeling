// Small DOM helpers. setText and setClass only touch the DOM when the value actually changes.
export const $ = id => document.getElementById(id);

export function setText(el, str) { if (el.textContent !== str) el.textContent = str; }
export function setClass(el, cls, on) { if (el.classList.contains(cls) !== on) el.classList.toggle(cls, on); }

export function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

export const p = text => el('p', null, text);

// A <progress max="1">, moved in steps of 0.1% so it isn't touched on every tick.
export function setBar(bar, ratio) { const v = Math.round(Math.min(1, Math.max(0, ratio || 0)) * 1000) / 1000; if (bar.value !== v || !bar.hasAttribute('value')) bar.value = v; }
