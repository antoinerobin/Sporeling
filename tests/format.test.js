import { test } from 'node:test';
import assert from 'node:assert';
import * as G from '../src/game/index.js';

test('fmt truncates and absorbs float noise', () => {
  assert.strictEqual(G.fmt(999.999), '999');
  assert.strictEqual(G.fmt(999999.99), '999.99 K');
  assert.strictEqual(G.fmt(1e6), '1.00 M');
  assert.strictEqual(G.fmt(0.15), '0.15');
  assert.strictEqual(G.fmt(0.3 * 3), '0.9');
  assert.strictEqual(G.fmt(1.15e6), '1.15 M');
  assert.strictEqual(G.fmt(999999.9999999999), '1.00 M');
  assert.strictEqual(G.fmt(999999.999998), '1.00 M');
});

test('engineering notation: exponents in steps of 3', () => {
  G.setNotation('eng');
  try {
    assert.strictEqual(G.fmt(1234), '1.23e3');
    assert.strictEqual(G.fmt(123456), '123.45e3');
    assert.strictEqual(G.fmt(1.2345e16), '12.34e15');
    assert.strictEqual(G.fmt(999999.9999999999), '1.00e6');
    assert.strictEqual(G.fmt(999.999), '999');
    const s = G.newState(0); s.settings.notation = 'eng';
    assert.strictEqual(G.restore(JSON.parse(JSON.stringify(s)), 0).settings.notation, 'eng');
  } finally { G.setNotation('suffix'); }
});
