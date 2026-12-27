import { test } from 'node:test';
import assert from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';
import * as G from '../src/game/index.js';
import fr from '../src/game/lang/fr.js';
import { KEYS } from '../src/ui/keys.js';
import { FEAT_GROUPS } from '../src/ui/feats.js';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const unquote = s => s.slice(1, -1).replace(/\\(.)/g, '$1');

// Every key the code asks for: string literals passed to t()/tn(), and English text in index.html.
export function sourceKeys() {
  const keys = new Set();
  const lit = String.raw`('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")`;
  for (const dir of ['src/game', 'src/ui']) for (const f of readdirSync(new URL('../' + dir, import.meta.url))) {
    if (!f.endsWith('.js') || f === 'releases.js') continue;
    const src = read(`${dir}/${f}`);
    for (const m of src.matchAll(new RegExp(String.raw`\bt\(\s*(?:[^'\x22\x60()]+?\?\s*)?${lit}(?:\s*:\s*(?:[^'\x22\x60()]+?\?\s*)?${lit})?(?:\s*:\s*${lit})?`, 'g')))
      for (const k of m.slice(1)) if (k) keys.add(unquote(k));
    for (const m of src.matchAll(new RegExp(String.raw`\btn\([^,]+,\s*${lit},\s*${lit}`, 'g'))) { keys.add(unquote(m[1])); keys.add(unquote(m[2])); }
  }
  const body = read('index.html').split('<body>')[1].replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<script[\s\S]*?<\/script>/g, '');
  for (const m of body.matchAll(/>([^<>]+)</g)) keys.add(m[1].trim());
  for (const m of body.matchAll(/(?:aria-label|title|placeholder)="([^"]+)"/g)) keys.add(m[1]);
  for (const [k, v] of KEYS) keys.add(k).add(v);
  for (const v of Object.values(FEAT_GROUPS)) keys.add(v);
  return [...keys].filter(k => /[a-z]{2}/i.test(k) && !['Sporeling', 'Max'].includes(k));
}

// Reads every translated field of the game data in French, recording keys with no translation in G.missing.
function touchData() {
  const read = (list, ...fields) => list.forEach(o => fields.forEach(f => o[f]));
  read(G.TIERS, 'name', 'flavor');
  read(G.UPGRADES, 'name', 'desc');
  read(G.ACHIEVEMENTS, 'name', 'desc');
  read(G.MUTATIONS, 'name', 'desc');
  read(G.CHALLENGES, 'name', 'rule', 'reward', 'rewardDesc');
  read(G.SEASONS, 'name');
  read(Object.values(G.BUFFS), 'name');
  read(G.VOID_MILESTONES, 'name');
  read(G.STAR_MILESTONES, 'name');
  read(G.STARS, 'name', 'desc');
  read(G.SYMBIONTS, 'name', 'desc');
  read(G.WORLDS, 'name', 'trait', 'mastery');
  for (const sec of [5, 125, 7300, 200000]) G.fmtTime(sec);
}

test('French translates every key, with the same placeholders', () => {
  G.setLang('fr');
  G.missing.clear();
  touchData();
  for (const k of sourceKeys()) G.t(k);
  G.setLang('en');
  assert.deepStrictEqual([...G.missing], [], 'keys with no French translation');
  const vars = s => s.match(/\{\w+\}/g)?.sort().join() ?? '';
  for (const [k, v] of Object.entries(fr)) assert.strictEqual(vars(v), vars(k), `placeholders differ: ${k}`);
});

test('English is the default and the keys are the English text', () => {
  assert.strictEqual(G.lang, 'en');
  assert.strictEqual(G.TIERS[0].name, 'Hypha');
  assert.strictEqual(G.UPGRADE_BY_ID.t0u0.name, 'Moist Hypha');
  assert.strictEqual(G.t('{n} spores', { n: 3 }), '3 spores');
  G.setLang('fr');
  assert.strictEqual(G.TIERS[0].name, 'Hyphe');
  assert.strictEqual(G.UPGRADE_BY_ID.t0u0.name, 'Hyphe humide');
  G.setLang('xx'); // unknown: English
  assert.strictEqual(G.lang, 'en');
});
