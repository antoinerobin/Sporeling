// Translations. The English text is the key: t('Sporulate') looks it up in the current language's table and falls
// back to the English. {name} placeholders are filled from vars. Release notes stay in English.
import fr from './lang/fr.js';

export const LANGS = { en: 'English', fr: 'Français' };
const TABLES = { en: {}, fr };
let table = TABLES.en;
export let lang = 'en';
export const missing = new Set(); // keys looked up with no translation (checked by tests/i18n.test.js)

export function setLang(l) { lang = l in TABLES ? l : 'en'; table = TABLES[lang]; }

export function t(key, vars) {
  let s = table[key];
  if (s == null) { s = key; if (lang !== 'en') missing.add(key); }
  return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m)) : s;
}

// Singular for n ≤ 1, plural above: the same rule in English and French.
export const tn = (n, one, many, vars) => t(n > 1 ? many : one, vars);

// Turns plain English fields into getters that translate on read. Fields that already are getters are left alone.
export function localize(list, ...fields) {
  for (const o of list) for (const f of fields) {
    const d = Object.getOwnPropertyDescriptor(o, f);
    if (!d || d.get || typeof d.value !== 'string') continue;
    Object.defineProperty(o, f, { get: () => t(d.value), enumerable: true, configurable: true });
  }
  return list;
}
