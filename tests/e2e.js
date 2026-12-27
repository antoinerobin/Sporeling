// End-to-end checks in a real browser (npm run e2e, local only: npm test and CI skip it). Needs Chrome; see browser.js.
import { test, before, after } from 'node:test';
import assert from 'node:assert';
import * as G from '../src/game/index.js';
import { launch } from './browser.js';

let browser;
before(async () => { browser = await launch(); });
after(() => browser.close());

// A late game with everything unlocked and every reset ready.
function lateSave() {
  const now = Date.now(), s = G.newState(now);
  Object.assign(s, { voidSpores: 13, voids: 9, starSpores: 1, starTotal: 1, worlds: 1, seedsTotal: 3e12, seeds: 1e6, spores: 1e22, seedEarned: 1e60, runEarned: 1e30, lifetimeEarned: 1e30, prestiges: 90, forageDay: new Date().toDateString() });
  for (const t of G.TIERS) s.owned[t.id] = 60;
  G.checkMastery(s); G.checkAchievements(s);
  s.settings.effects = false;
  return s;
}

test('a new colony: hints, tapping, buying, and a next goal that opens its tab', async () => {
  const p = await browser.open();
  assert(!(await p.visible('[data-hint="producer"]')));
  for (let i = 0; i < 12; i++) await p.evaluate(`document.querySelector('#shroom').click()`);
  await p.until(`document.querySelector('[data-hint="producer"]').checkVisibility()`);
  await p.click('.prod[data-i="0"]');
  assert(!(await p.visible('[data-hint="producer"]')) && await p.visible('[data-hint="upgrade"]') && !(await p.visible('#upg-filters')));
  await p.click('[data-hint="upgrade"]');
  assert(!(await p.visible('[data-hint="upgrade"]')));
  assert.strictEqual((await p.state()).owned.hypha, 1);
  assert.match(await p.text('#goal-text'), /Puffball/);
  await p.click('#goal');
  assert.deepStrictEqual(p.errors, []);
  await p.close();
});

test('the three resets, with and without their dialogs', async () => {
  const p = await browser.open({ save: lateSave() });
  // Auto-sporulate is unlocked: Sporulate doesn't ask. The Void does, until told not to.
  await p.click('#prestige-btn'); assert.strictEqual((await p.state()).prestiges, 91);
  await p.click('#void-btn'); assert(await p.visible('#modal')); await p.click('#modal-actions button'); assert.strictEqual((await p.state()).voids, 9);
  await p.click('[data-tab="options"]'); await p.click('#skip-void');
  await p.click('#void-btn'); assert(!(await p.visible('#modal')) && (await p.state()).voids === 10);
  await p.click('#star-btn'); assert.strictEqual(await p.evaluate(`return document.querySelectorAll('.world').length`), 3);
  const picked = await p.evaluate(`const r = document.querySelectorAll('.world input')[2]; r.click(); return r.value`);
  await p.click('#modal-actions button:last-child');
  const s = await p.state(); assert(s.worlds === 2 && s.world === picked && s.voidSpores === 0);
  assert.deepStrictEqual(p.errors, []);
  await p.close();
});

test('symbionts: welcoming, feeding, replacing and auto-feed', async () => {
  const save = lateSave(); save.seedEarned = 0;
  const p = await browser.open({ save }), card = i => `#symbionts > :nth-child(${i})`, active = async () => (await p.state()).symbionts;
  const hidden = id => p.evaluate(`return document.querySelector('[data-symbiont="${id}"]').hasAttribute('hidden')`); // checkVisibility() says true for a hidden SVG group
  await p.click('[data-tab="symbionts"]');
  assert(await p.visible('[data-hint="symbionts"]') && await hidden('ants'));
  for (const i of [1, 2, 3]) await p.click(`${card(i)} > .btn:not([hidden])`);
  assert.deepStrictEqual(await active(), { springtail: 0, ants: 0, beetle: 0 });
  assert(!(await p.visible('[data-hint="symbionts"]')) && !(await hidden('ants')) && await hidden('oak'));
  await p.click(`${card(2)} > .btn`); assert.strictEqual((await active()).ants, 1);
  // Oak Roots for the ants: asks, as they lose a level. For the beetles, still at level 0, it doesn't.
  const swap = name => p.evaluate(`[...document.querySelectorAll('${card(4)} > .swap')].find(b => b.checkVisibility() && b.textContent.includes('${name}')).click(); await new Promise(r => setTimeout(r, 60));`);
  assert.match(await p.text(`${card(4)} > .swap:not([hidden])`), /production ×/);
  await swap('Leafcutter'); assert(await p.visible('#modal')); await p.click('#modal-actions button'); assert.strictEqual((await active()).ants, 1);
  await swap('Beetles'); assert(!(await p.visible('#modal'))); assert.deepStrictEqual(await active(), { springtail: 0, ants: 1, oak: 0 });
  await p.evaluate(`const e = document.querySelector('#auto-feed'); e.value = '50'; e.dispatchEvent(new Event('change', { bubbles: true }));`);
  await p.until(`document.querySelector('#sym-larder').checkVisibility()`);
  assert.strictEqual((await p.state()).auto.feed, 50);
  await p.until(`(await import('/src/ui/state.js')).S.symbionts.oak > 0`);
  assert.deepStrictEqual(p.errors, []);
  await p.close();
});

test('challenges: a tier, a pair and a Panspermia challenge, their records and stars', async () => {
  const save = lateSave(); Object.assign(save, { seedEarned: 0, runEarned: 0, starTotal: 5, voidSpores: 25, challengesDone: { still: 1, bare: 1, thin: 2 }, records: { 'thin:3': { sec: 90, at: Date.now() } } });
  const p = await browser.open({ save }), card = id => `#tab-challenges .card[data-id="${id}"]`;
  const start = async id => { await p.click('[data-tab="challenges"]'); await p.click(card(id)); await p.click('#modal-actions button:last-child'); };
  await p.click('[data-tab="challenges"]');
  const thin = await p.text(card('thin')); for (const x of [/Start tier 3/, /Tier 2 \/ 5\. Rich Soil: All production ×2\.25/, /Unlocks Rich Soil: All production ×2\.5/, /Tier 3 record: 1m 30s/]) assert.match(thin, x);
  await start('thin'); assert.strictEqual((await p.state()).challenge, 'thin');
  assert.match(await p.text('#challenge-info'), /Thin Soil, tier 3/);
  await p.evaluate(`(await import('/src/ui/state.js')).S.runEarned = 1e40`);
  await p.until(`(await import('/src/ui/state.js')).S.challengesDone.thin === 3`);
  await start('still+bare'); await p.evaluate(`(await import('/src/ui/state.js')).S.runEarned = 1e40`);
  await p.until(`(await import('/src/ui/state.js')).S.challengesDone['still+bare'] === 1`);
  await start('forgotten'); let s = await p.state(); assert(s.challenge === 'forgotten' && s.worlds === 2 && s.challengesDone.thin === undefined);
  await p.evaluate(`(await import('/src/ui/state.js')).S.voidSpores = 20`);
  await p.until(`(await import('/src/ui/state.js')).S.challengesDone.forgotten === 1`);
  await p.click('[data-tab="mutations"]'); assert.match(await p.text('#stars .card[data-id="forgotten"]'), /Lit/);
  await p.click('[data-tab="stats"]'); assert.match(await p.evaluate(`return document.querySelector('#tab-stats').textContent`), /Challenge records.*Forgotten Void/);
  assert.deepStrictEqual(p.errors, []);
  await p.close();
});

test('upgrade filters are applied and remembered', async () => {
  const save = lateSave(); save.upgrades = { c0: true }; save.seedEarned = 0;
  const p = await browser.open({ save });
  const titles = () => p.evaluate(`return [...document.querySelectorAll('#upgrades .title')].map(e => e.textContent)`);
  assert.strictEqual((await titles())[0], 'Moist Hypha');
  await p.click('#upg-hide'); assert.strictEqual((await titles()).at(-1), 'Firm Tap');
  await p.evaluate(`const e = document.querySelector('#upg-sort'); e.value = 'producer'; e.dispatchEvent(new Event('change', { bubbles: true }));`);
  assert.deepStrictEqual((await titles()).slice(0, 2), ['Moist Hypha', 'Branching Hypha']);
  await p.click('#buy-all'); await p.click('#upg-afford');
  assert.deepStrictEqual((await p.state()).settings.upgrades, { bought: true, affordable: true, sort: 'producer' });
  assert.deepStrictEqual(p.errors, []);
  await p.close();
});

// Every tab and the longest dialogs: nothing wider than the screen, and on phones every control at least 44px each way.
for (const [width, height] of [[320, 568], [375, 667], [599, 900], [768, 1024], [1280, 800]]) for (const lang of ['en', 'fr']) {
  test(`layout at ${width}×${height}, ${lang}`, async () => {
    const save = lateSave(); save.seedEarned = 1e60; save.starTotal = 5; save.voidSpores = 30; save.auto.sporulate = 'time'; save.auto.void = 'time'; save.auto.star = 'time';
    save.auto.minutes = 1e4; save.auto.hours = save.auto.worldHours = 1e3; save.hints = { producer: true };
    save.symbionts = { springtail: 12, ants: 21, beetle: 7 }; save.auto.feed = 25; save.larder = 1e20;
    save.challengesDone = { still: 5, bare: 4, thin: 3, pure: 2, shallow: 1, 'still+bare': 1 }; save.records = { 'still:5': { sec: 5000, at: Date.now() }, 'still+bare': { sec: 90, at: Date.now() } };
    const p = await browser.open({ width, height, save, lang });
    const check = async where => {
      const bad = await p.evaluate(`
        const bad = [], w = document.documentElement.clientWidth, dlg = document.querySelector('#modal');
        if (document.documentElement.scrollWidth > w) bad.push('scrolls sideways: ' + document.documentElement.scrollWidth);
        for (const e of (dlg.open ? dlg : document).querySelectorAll('button, a, select, summary, input:not([type=file]), textarea')) {
          if (!e.checkVisibility() || e.closest('.glow-layer')) continue;
          let r = e.getBoundingClientRect(); const name = (e.id || e.className || e.tagName) + ' ' + e.textContent.trim().slice(0, 20);
          if (!e.closest('.tabs') && (r.left < -1 || r.right > w + 1)) bad.push('off screen: ' + name);
          if (e.closest('label')) r = e.closest('label').getBoundingClientRect(); // the whole label can be pressed
          if (w < 940 && (r.height < 43.5 || r.width < 43.5)) bad.push('too small: ' + name + ' ' + Math.round(r.width) + '×' + Math.round(r.height));
        }
        if (dlg.open) for (const e of [dlg, ...dlg.querySelectorAll('.modal-actions button')]) { const r = e.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) bad.push('dialog does not fit: ' + e.textContent.slice(0, 20)); }
        return bad;`);
      assert.deepStrictEqual(bad, [], where);
    };
    if (width < 940) {
      const nav = await p.evaluate(`const r = document.querySelector('nav.tabs').getBoundingClientRect(); return innerHeight - r.bottom`);
      assert(Math.abs(nav) < 1, 'the tabs sit at the bottom, within reach of a thumb');
    }
    for (const tab of ['growth', 'upgrades', 'mutations', 'challenges', 'symbionts', 'achievements', 'stats', 'options']) {
      if (tab === 'growth' && width >= 1180) continue;
      await p.click(`[data-tab="${tab}"]`);
      await p.evaluate(`document.querySelectorAll('details').forEach(d => { d.open = true; })`);
      await check(tab);
      if (tab === 'challenges') { await p.click('#tab-challenges .card[data-id="wild"]'); await check('starting a Panspermia challenge'); await p.click('#modal-actions button'); }
    }
    await p.click('#opt-notes'); await check('release notes'); await p.click('#modal-actions button');
    await p.click('#opt-export'); await check('export'); await p.click('#modal-actions button:last-child');
    if (width < 1180) await p.click('[data-tab="growth"]');
    await p.click('#star-btn'); await check('Panspermia'); await p.click('#modal-actions button');
    assert.deepStrictEqual(p.errors, []);
    await p.close();
  });
}
