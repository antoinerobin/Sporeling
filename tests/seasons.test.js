import { test } from 'node:test';
import assert from 'node:assert';
import * as G from '../src/game/index.js';

test('seasons turn every 15 minutes of play and double every 4th producer', () => {
  const s = G.newState(0); s.owned.hypha = 10; s.owned.puffball = 1;
  assert.strictEqual(G.season(s).name, 'Spring');
  const spring = G.tierUnitRate(s, 0);
  s.playTime = G.SEASON_SEC; assert.strictEqual(G.season(s).name, 'Summer');
  assert.strictEqual(spring / G.tierUnitRate(s, 0), 2);
  assert(G.seasonBoosted(s, 1) && G.seasonBoosted(s, 13) && !G.seasonBoosted(s, 0));
  s.playTime = 4 * G.SEASON_SEC - 1; assert.strictEqual(G.season(s).name, 'Winter'); assert.strictEqual(G.seasonLeft(s), 1);
});

test('tick and offline time split exactly at season changes', () => {
  const s = G.newState(0); s.owned.hypha = 10; s.playTime = G.SEASON_SEC - 10; // 10s of spring left
  const r = 10 * G.TIERS[0].rate;
  G.tick(s, 20, 20000);
  assert(Math.abs(s.spores - (10 * 2 * r + 10 * r)) < 1e-9 && s.playTime === G.SEASON_SEC + 10);
  const o = G.newState(0); o.owned.hypha = 10;
  const { gain } = G.applyOffline(o, 4 * G.SEASON_SEC * 20); // 20 hours, under the 24h cap: each season 20 times: each season once per year
  assert(Math.abs(gain - 20 * G.SEASON_SEC * r * 5 * 0.5) < 1e-6 && o.playTime === 80 * G.SEASON_SEC);
});

test('the season doubles its glowcap effect', () => {
  const s = G.newState(0); s.owned.hypha = 1;
  s.playTime = 2 * G.SEASON_SEC; // autumn: Windfall 70 of 135
  assert.match(G.collectGlowcap(s, 0, () => 0.85).msg, /Windfall/); // < (45 + 70) / 135
  s.playTime = 3 * G.SEASON_SEC; // winter: Spore Storm 20 of 110
  assert.match(G.collectGlowcap(s, 0, () => 0.85).msg, /Spore Storm/); // 0.727 to 0.909
});

test('season feats', () => {
  const s = G.newState(0);
  const feat = id => G.ACHIEVEMENTS.find(a => a.id === id).test(s);
  for (let k = 0; k < 4; k++) {
    assert(!feat('sGlow') && !feat('sSpor') && !feat('sYear'));
    s.playTime = k * G.SEASON_SEC; G.collectGlowcap(s, 0, () => 0.5);
    s.seedEarned = 1e12 * 1e3 ** k; G.prestige(s, 0);
  }
  assert(feat('sGlow') && feat('sSpor') && !feat('sYear')); // the last sporulation started a run
  s.playTime += 4 * G.SEASON_SEC; assert(feat('sYear'));
  const back = G.restore(JSON.parse(JSON.stringify({ ...s, glowSeasons: 255 })), 0);
  assert(back.glowSeasons === 15 && back.sporSeasons === 15 && back.runPlay === s.runPlay);
  assert.strictEqual(G.restore({ owned: {}, lifetimeEarned: 0, playTime: 9999 }, 0).runPlay, 9999); // old saves: the run starts now
});

test('daily forage: once a day, streak +1% production per day up to +30%, broken by a missed day', () => {
  const s = G.newState(0); s.owned.hypha = 1e4;
  const day = n => new Date(2026, 0, n, 12);
  const base = G.globalMult(s);
  assert.strictEqual(G.forage(s, day(1)), G.baseSps(s) * 1800);
  assert.strictEqual(G.forage(s, day(1)), 0);
  assert(Math.abs(G.globalMult(s) / base - 1.01) < 1e-12);
  for (let n = 2; n <= 40; n++) G.forage(s, day(n));
  assert.strictEqual(s.forageStreak, 40); assert(Math.abs(G.globalMult(s) / base - 1.3) < 1e-12);
  G.markDay(s, day(41)); assert.strictEqual(s.forageStreak, 40); // yesterday's forage still counts
  G.markDay(s, day(42)); assert.strictEqual(s.forageStreak, 0);
  G.forage(s, day(42)); assert.strictEqual(s.forageStreak, 1);
  const back = G.restore(JSON.parse(JSON.stringify(s)), 0);
  assert(back.forageStreak === 1 && back.forageDay === day(42).toDateString() && !G.forageReady(back, day(42)));
  assert.strictEqual(G.forage(G.newState(0), day(1)), 100); // nothing growing yet: a small minimum
});
