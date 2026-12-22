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
