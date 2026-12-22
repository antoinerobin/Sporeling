import { test } from 'node:test';
import assert from 'node:assert';
import * as G from '../src/game/index.js';

test('version and release notes are well formed', () => {
  assert.match(G.VERSION, /^\d+\.\d+\.\d+$/);
  assert.ok(G.RELEASES.every(r => /^\d+\.\d+\.\d+$/.test(r.version) && /^\d{4}-\d{2}-\d{2}$/.test(r.date) && r.notes.length));
});
