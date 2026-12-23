import { t } from './i18n.js';

// Number and duration formatting. Truncates (never rounds up) so 999.999 never shows as "1000.00".

const SUFFIXES = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'UDc', 'DDc', 'TDc', 'QaDc', 'QiDc', 'SxDc', 'SpDc', 'OcDc', 'NoDc', 'Vg'];
let notation = 'suffix';
export function setNotation(n) { notation = n === 'sci' || n === 'eng' ? n : 'suffix'; }

// Truncate with a tiny relative epsilon so float noise (0.8999999…) doesn't drop a digit.
const trunc = (x, p) => Math.floor(x * p * (1 + 1e-12)) / p;
const fmtSci = (m, e) => { let t = trunc(m, 100); if (t >= 10) { t = trunc(t / 10, 100); e++; } return t.toFixed(2) + 'e' + e; };
// Engineering: exponent a multiple of 3 (12.34e15), stepping down or up when log10 rounded the wrong way.
function fmtEng(n, e) {
  if (n / Math.pow(10, e) < 1) e -= 3;
  let t = trunc(n / Math.pow(10, e), 100);
  if (t >= 1000) { e += 3; t = trunc(t / 1000, 100); }
  return t.toFixed(2) + 'e' + e;
}

export function fmt(n, small = 2) {
  if (!isFinite(n)) return n > 0 ? '∞' : '—';
  if (n < 0) return '-' + fmt(-n, small);
  if (n < 1000) {
    if (n >= 100 || small === 0 || Number.isInteger(n)) return String(Math.floor(n));
    const p = Math.pow(10, small);
    return String(trunc(n, p));
  }
  n *= 1 + 1e-12; // absorb float noise before picking the exponent
  const e = Math.floor(Math.log10(n));
  if (notation === 'eng') return fmtEng(n, e - e % 3);
  if (notation === 'sci' || e >= SUFFIXES.length * 3) {
    const m = n / Math.pow(10, e);
    if (m >= 10) return fmtSci(m / 10, e + 1);
    if (m < 1) return fmtSci(m * 10, e - 1);
    return fmtSci(m, e);
  }
  let idx = Math.floor(e / 3), m = n / Math.pow(1000, idx);
  if (m >= 1000) { idx++; m /= 1000; }
  if (m < 1) { idx--; m *= 1000; } // log10 rounded up, e.g. 999999.9999999999
  let t = trunc(m, 100);
  if (t >= 1000) { idx++; t = trunc(t / 1000, 100); }
  return t.toFixed(2) + ' ' + SUFFIXES[idx];
}

export function fmtTime(sec) {
  sec = Math.floor(sec);
  const d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60), x = sec % 60;
  if (d) return t('{d}d {h}h', { d, h });
  if (h) return t('{h}h {m}m', { h, m });
  if (m) return t('{m}m {s}s', { m, s: x });
  return t('{s}s', { s: x });
}
