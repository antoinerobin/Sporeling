// Sporeling — DOM layer. All game rules live in game.js.
(function () {
  'use strict';
  const G = window.Game;
  const SAVE_KEY = 'sporeling-save-v1';
  const BACKUP_KEY = 'sporeling-save-backup';
  const AUTOSAVE_MS = 10000;
  const GLOW_LIFETIME_MS = 13000;
  const $ = id => document.getElementById(id);
  const fmt = (n, d) => G.fmt(n, d);
  const totalRate = now => G.sps(S, now) + (S.mutations.autotap ? G.clickValue(S, now) * G.AUTOTAP_PER_SEC : 0);

  let S = loadSave() || G.newState(Date.now());
  let buyMode = 1;
  let lastTime = Date.now();
  let lastSaveAt = Date.now();
  let nextGlow = Date.now() + G.glowDelayMs(S, Math.random);
  let glowEl = null, glowTimer = null;
  let upgradeKey = null, achCount = -1, statsAt = 0, titleAt = 0;

  // ---------- persistence ----------
  function readSave(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? G.restore(JSON.parse(raw), Date.now()) : null;
    } catch (e) { return null; }
  }
  // A corrupted main save falls back to the backup.
  function loadSave() { return readSave(SAVE_KEY) || readSave(BACKUP_KEY); }

  // Copies the stored save to the backup slot, unless it's unreadable (never overwrite a good backup with junk).
  function backup() {
    if (stopped || !readSave(SAVE_KEY)) return;
    try { localStorage.setItem(BACKUP_KEY, localStorage.getItem(SAVE_KEY)); } catch (e) { /* storage blocked */ }
  }

  let stopped = false; // set when another tab starts writing the same save
  function save(manual) {
    if (stopped) return;
    S.lastSave = Date.now();
    lastSaveAt = S.lastSave;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(S));
      if (manual) flashStatus('Saved.');
    } catch (e) {
      flashStatus('Could not save — browser storage is unavailable.');
    }
  }

  let statusTimer = null;
  function flashStatus(msg) {
    $('save-status').textContent = msg;
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => { $('save-status').textContent = ''; }, 2000);
  }

  // ---------- small DOM helpers ----------
  function setText(el, str) { if (el.textContent !== str) el.textContent = str; }
  function setClass(el, cls, on) { if (el.classList.contains(cls) !== on) el.classList.toggle(cls, on); }
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function toast(msg, cls) {
    const t = el('div', 'toast' + (cls ? ' ' + cls : ''), msg);
    $('toasts').appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, 3500);
    while ($('toasts').children.length > 4) $('toasts').firstChild.remove();
  }

  function floater(x, y, text) {
    if (!S.settings.effects) return;
    const f = el('div', 'floater', text);
    f.style.left = x + 'px';
    f.style.top = y + 'px';
    document.body.appendChild(f);
    setTimeout(() => f.remove(), 900);
  }

  // Tiny WebAudio synth, no sound files. Each note: [Hz, start s, length s].
  const SOUNDS = {
    pop: [[660, 0, 0.05]],
    chime: [[1047, 0, 0.35], [1568, 0.09, 0.5]],
    jingle: [[523, 0, 0.12], [659, 0.1, 0.12], [784, 0.2, 0.3]],
  };
  let audio = null;
  function play(name) {
    if (!S.settings.sound) return;
    try {
      audio = audio || new AudioContext();
      if (audio.state === 'suspended') audio.resume();
      const t0 = audio.currentTime;
      for (const [hz, at, len] of SOUNDS[name]) {
        const o = audio.createOscillator(), g = audio.createGain();
        o.type = 'triangle'; o.frequency.value = hz;
        g.gain.setValueAtTime(0.0001, t0 + at);
        g.gain.exponentialRampToValueAtTime(0.12, t0 + at + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + len);
        o.connect(g).connect(audio.destination);
        o.start(t0 + at); o.stop(t0 + at + len + 0.02);
      }
    } catch (e) { /* no WebAudio: stay silent */ }
  }

  // Modal: resolves with the value of the button used to close it ('' on Escape).
  function modal(title, body, actions) {
    const dlg = $('modal');
    $('modal-title').textContent = title;
    const bodyEl = $('modal-body');
    bodyEl.replaceChildren(...(Array.isArray(body) ? body : [body]));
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
    });
  }
  const p = text => el('p', null, text);

  // " · 3m 12s" until `cost` is affordable at `rate` spores/s; '' when affordable or not growing.
  function eta(cost, rate) {
    if (cost <= S.spores || !(rate > 0)) return '';
    const sec = Math.ceil((cost - S.spores) / rate);
    return ' · ' + (sec > 100 * 86400 ? '100d+' : G.fmtTime(sec));
  }

  // ---------- producers ----------
  const prodRows = G.TIERS.map((t, i) => {
    const b = el('button', 'prod');
    b.type = 'button';
    b.dataset.i = i;
    const icon = el('span', 'icon', t.icon); icon.setAttribute('aria-hidden', 'true');
    const name = el('span', 'name', t.name);
    const owned = el('span', 'owned', '0');
    const meta = el('span', 'meta');
    const cost = el('span', 'cost');
    meta.append(cost, el('span', null, ' · '), el('span', 'rate'));
    b.append(icon, name, owned, meta);
    $('producers').appendChild(b);
    return { b, name, owned, cost, rate: meta.lastChild, icon };
  });

  $('producers').addEventListener('click', e => {
    const b = e.target.closest('.prod');
    if (!b || b.classList.contains('mystery')) return;
    const n = G.buyTier(S, +b.dataset.i, buyMode);
    if (n) { checkAch(); render(); }
  });

  document.querySelector('.seg').addEventListener('click', e => {
    const b = e.target.closest('button[data-mode]');
    if (!b) return;
    buyMode = b.dataset.mode === 'max' ? 'max' : +b.dataset.mode;
    document.querySelectorAll('.seg button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    render();
  });

  function renderProducers(now) {
    const total = G.sps(S, now) || 1, rate = totalRate(now), base = G.baseSps(S);
    const best = G.TIERS.filter((t, i) => G.tierVisible(S, i)).length > 1 ? G.bestValueTier(S) : -1;
    let shownMystery = false;
    G.TIERS.forEach((t, i) => {
      const r = prodRows[i];
      const visible = G.tierVisible(S, i);
      const mystery = !visible && !shownMystery;
      if (mystery) shownMystery = true;
      r.b.hidden = !visible && !mystery;
      setClass(r.b, 'mystery', mystery);
      r.b.disabled = mystery;
      if (mystery) {
        r.b.removeAttribute('aria-label'); r.b.title = '';
        setText(r.name, '???'); setText(r.icon, '❔'); setText(r.owned, '');
        setText(r.cost, fmt(t.cost)); setText(r.rate, 'Keep growing to discover');
        setClass(r.b, 'poor', true);
        return;
      }
      if (!visible) return;
      setText(r.name, t.name); setText(r.icon, t.icon);
      const owned = S.owned[t.id];
      let n = buyMode === 'max' ? Math.max(1, G.maxAffordable(S, i)) : buyMode;
      const cost = G.costOf(S, i, n);
      const unit = G.tierUnitRate(S, i) * G.buffMult(S, 'prod', now);
      setText(r.owned, String(owned));
      setText(r.cost, (n > 1 ? `×${n} ` : '') + fmt(cost) + eta(cost, rate));
      const gain = G.purchaseGain(S, i, n);
      const gainText = `+${fmt(gain * G.buffMult(S, 'prod', now))}/s` + (base > 0 ? ` (+${gain / base < 1e-3 ? '<0.1' : fmt(gain / base * 100, 1)}%)` : '');
      setText(r.rate, owned ? `${gainText} · ${fmt(unit * owned)}/s now (${Math.floor(unit * owned / total * 100)}%)` : gainText);
      setClass(r.b, 'poor', cost > S.spores);
      setClass(r.b, 'best', i === best);
      r.b.setAttribute('aria-label', `${t.name}, owned ${owned}. Buy ${n} for ${fmt(cost)} spores, ${gainText}.${i === best ? ' Best value.' : ''}`);
      r.b.title = t.flavor;
    });
  }

  // ---------- upgrades ----------
  function card(u, price, extraCls) {
    const b = el('button', 'card' + (extraCls ? ' ' + extraCls : ''));
    b.type = 'button';
    b.dataset.id = u.id;
    b.append(el('span', 'title', u.name), el('span', 'price', price), el('span', 'desc', u.desc));
    return b;
  }

  function renderUpgrades(now) {
    const rate = totalRate(now);
    const list = G.availableUpgrades(S);
    const key = list.map(u => u.id).join();
    const box = $('upgrades');
    if (key !== upgradeKey) {
      upgradeKey = key;
      const fi = [...box.children].indexOf(document.activeElement), fid = document.activeElement?.dataset?.id;
      box.replaceChildren(...(list.length ? list.map(u => card(u, fmt(u.cost))) : [el('div', 'empty', 'Nothing to research yet. Keep growing.')]));
      if (fi >= 0) {
        const next = (fid && box.querySelector(`[data-id="${fid}"]`)) || box.children[Math.min(fi, box.children.length - 1)];
        if (next.tagName === 'BUTTON') next.focus(); else document.querySelector('[data-tab="upgrades"]').focus();
      }
    }
    let affordable = 0;
    for (const b of box.children) {
      if (!b.dataset.id) continue;
      const cost = G.upgradeCost(S, G.UPGRADE_BY_ID[b.dataset.id]), poor = cost > S.spores;
      if (!poor) affordable++;
      setText(b.querySelector('.price'), fmt(cost) + eta(cost, rate));
      setClass(b, 'poor', poor);
    }
    setText($('upg-badge'), affordable ? String(affordable) : '');
    $('buy-all').hidden = !list.length;
    $('buy-all').disabled = !affordable;
  }

  $('buy-all').addEventListener('click', () => {
    if (G.buyAllUpgrades(S)) { checkAch(); render(); }
  });

  $('upgrades').addEventListener('click', e => {
    const b = e.target.closest('.card');
    if (b && G.buyUpgrade(S, b.dataset.id)) { checkAch(); render(); }
  });

  // ---------- mutations ----------
  const mutCards = G.MUTATIONS.map(m => {
    const c = card(m, '');
    $('mutations').appendChild(c);
    return c;
  });

  function renderMutations() {
    G.MUTATIONS.forEach((m, i) => {
      const c = mutCards[i], owned = !m.repeatable && !!S.mutations[m.id], cost = G.mutationCost(S, m);
      let price = owned ? 'Owned' : `${fmt(cost, 0)} Seed${cost > 1 ? 's' : ''}`;
      if (!owned && S.seeds >= cost) {
        const after = { ...S, seeds: S.seeds - cost, roots: S.roots + (m.repeatable ? 1 : 0), mutations: { ...S.mutations, [m.id]: !m.repeatable } };
        const r = G.globalMult(after) / G.globalMult(S);
        if (Math.abs(r - 1) > 1e-9) price += ` · production ×${fmt(r)}`;
      }
      if (m.repeatable) setText(c.querySelector('.title'), `${m.name} · level ${S.roots}`);
      setText(c.querySelector('.price'), price);
      setClass(c, 'owned', owned);
      setClass(c, 'poor', !owned && S.seeds < cost);
    });
    $('mut-reset').disabled = !G.mutationRefund(S);
  }

  $('mut-reset').addEventListener('click', async () => {
    const refund = G.mutationRefund(S), pending = G.seedsPending(S);
    if (!refund) return;
    const seeds = n => `${fmt(n, 0)} Seed${n > 1 ? 's' : ''}`;
    const ans = await modal('Reset mutations?', [
      p(`Every mutation is un-bought and you get back ${seeds(refund)}${pending >= 1 ? `, plus ${seeds(pending)} from sporulating` : ''}.`),
      p(`This also sporulates: your current run resets (spores, producers and upgrades)${pending >= 1 ? '' : ', for no new Seeds'}.`),
    ], [{ label: 'Cancel', value: 'no' }, { label: 'Reset and sporulate', value: 'yes', cls: 'danger' }]);
    if (ans !== 'yes') return;
    const r = G.resetMutations(S, Date.now());
    upgradeKey = null;
    toast(`Mutations reset: +${seeds(r.refund + r.gain)}, ${seeds(S.seeds)} to spend.`);
    checkAch(); save(); render();
  });

  $('mutations').addEventListener('click', e => {
    const b = e.target.closest('.card');
    if (!b) return;
    const m = G.MUTATIONS.find(x => x.id === b.dataset.id);
    if (G.buyMutation(S, m.id)) { toast(`Mutation acquired: ${m.name}`); achCount = -1; save(); render(); }
  });

  // ---------- achievements ----------
  // Feat groups, keyed by the first letter of the feat id (see ACHIEVEMENTS in game.js).
  const FEAT_GROUPS = { e: 'Lifetime spores', k: 'Taps', r: 'Spores per second', o: 'Producers', p: 'Sporulations', l: 'Glowcaps', m: 'Mutations', h: 'Hidden' };
  function renderAchievements() {
    const got = Object.keys(S.achievements).length;
    if (got === achCount) return;
    achCount = got;
    setText($('ach-summary'), `${got} / ${G.ACHIEVEMENTS.length} unlocked · +${fmt(got * G.featBonus(S) * 100, 0)}% production`);
    $('achievements').replaceChildren(...Object.entries(FEAT_GROUPS).flatMap(([prefix, title]) => {
      const feats = G.ACHIEVEMENTS.filter(a => a.id[0] === prefix);
      const n = feats.filter(a => S.achievements[a.id]).length;
      const grid = el('div', 'feats');
      grid.append(...feats.map(a => {
        const has = !!S.achievements[a.id];
        const d = el('div', 'feat ' + (has ? 'got' : 'locked'));
        d.append(el('b', null, has ? a.name : '???'), document.createTextNode(has || !a.hidden ? a.desc : 'A hidden feat.'));
        return d;
      }));
      return [el('h3', 'feat-group', `${title} · ${n} / ${feats.length}`), grid];
    }));
  }

  // ---------- stats ----------
  function renderStats(now) {
    const rows = [
      ['Spores this run', fmt(S.runEarned)],
      ['Spores all time', fmt(S.lifetimeEarned)],
      ['Production', fmt(totalRate(now)) + '/s'],
      ['Production multiplier', '×' + fmt(G.globalMult(S))],
      ['Taps', fmt(S.clicks, 0)],
      ['Spores from taps', fmt(S.clickEarned)],
      ['Glowcaps caught', fmt(S.glowcaps, 0)],
      ['Producers owned', fmt(G.TIERS.reduce((a, t) => a + S.owned[t.id], 0), 0)],
      ['Upgrades this run', String(Object.keys(S.upgrades).length)],
      ['Sporulations', String(S.prestiges)],
      ['Seeds (unspent / earned)', `${S.seeds} / ${S.seedsTotal}`],
      ...(G.voidUnlocked(S) ? [['Spores of the Void', fmt(S.voidSpores, 0)], ['Returns to the Void', fmt(S.voids, 0)]] : []),
      ['This run', G.fmtTime((now - S.runStart) / 1000)],
      ['Time played', G.fmtTime(S.playTime)],
    ];
    renderChart();
    $('stats').replaceChildren(...rows.flatMap(([k, v]) => [el('dt', null, k), el('dd', null, v)]));
    renderRuns();
  }

  // Last sporulations, newest first. A falling Seeds/hour means Seeds have stopped scaling.
  function renderRuns() {
    const box = $('runs');
    if (!S.runs.length) { box.replaceChildren(); return; }
    const t = el('table', 'runs');
    t.append(el('caption', null, `Last ${S.runs.length} sporulation${S.runs.length > 1 ? 's' : ''}`));
    const tr = cells => { const r = el('tr'); r.append(...cells); return r; };
    t.append(tr(['Run length', 'Seeds', 'Seeds / hour'].map(h => { const c = el('th', null, h); c.scope = 'col'; return c; })));
    for (const r of [...S.runs].reverse()) t.append(tr([G.fmtTime(r.sec), fmt(r.seeds, 0), r.sec ? fmt(r.seeds / r.sec * 3600) : '—'].map(v => el('td', null, v))));
    box.replaceChildren(t);
  }

  // Production this run as an inline SVG line, log scale (production grows by orders of magnitude).
  function renderChart() {
    const h = S.history, box = $('chart');
    if (h.length < 2) { box.replaceChildren(el('p', 'muted small', 'A production chart appears here after a couple of minutes.')); return; }
    const ys = h.map(v => Math.log10(v + 1)), lo = Math.min(...ys), hi = Math.max(...ys), span = hi - lo || 1;
    const pts = ys.map((y, i) => `${(i / (ys.length - 1) * 300).toFixed(1)},${(76 - (y - lo) / span * 72).toFixed(1)}`).join(' ');
    box.innerHTML = `<svg viewBox="0 0 300 80" preserveAspectRatio="none" role="img" aria-label="Production over the last ${h.length} minutes, from ${fmt(h[0])} to ${fmt(h[h.length - 1])} per second"><polyline points="${pts}" fill="none" vector-effect="non-scaling-stroke"/></svg>`;
    box.append(el('div', 'chart-legend muted small', `Production before boosts, last ${G.fmtTime(h.length * 60)} · ${fmt(Math.pow(10, lo) - 1)} → ${fmt(Math.pow(10, hi) - 1)}/s`));
  }

  // ---------- tabs ----------
  document.querySelector('.tabs').addEventListener('click', e => {
    const b = e.target.closest('button[data-tab]');
    if (!b) return;
    document.querySelectorAll('.tabs button').forEach(t => {
      const on = t === b;
      t.setAttribute('aria-pressed', String(on));
      $('tab-' + t.dataset.tab).hidden = !on;
    });
    statsAt = 0;
    render();
  });

  // ---------- colony: tapping, buffs, prestige ----------
  const shroom = $('shroom');
  shroom.addEventListener('click', e => {
    const now = Date.now();
    const v = G.click(S, now);
    play('pop');
    let x = e.clientX, y = e.clientY;
    if (!e.detail) { const r = shroom.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 3; }
    floater(x, y, '+' + fmt(v));
    shroom.classList.add('pop');
    setTimeout(() => shroom.classList.remove('pop'), 60);
    render();
  });
  // Holding Enter/Space must not become a free autoclicker.
  shroom.addEventListener('keydown', e => { if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault(); });

  const scenes = [...shroom.querySelectorAll('.scene')];
  function renderColony(now) {
    setClass(shroom, 'glowing', G.buffMult(S, 'prod', now) > 1);
    setClass(shroom, 'storm', G.buffMult(S, 'click', now) > 1);
    for (const g of scenes) { const on = S.owned[g.dataset.tier] > 0; if (g.hasAttribute('hidden') === on) g.toggleAttribute('hidden', !on); }
  }

  function renderBuffs(now) {
    const str = S.buffs.map(b => `${b.name} ${b.kind === 'discount' ? 'upgrades ' : ''}×${b.mult} · ${Math.ceil((b.until - now) / 1000)}s`).join('|');
    const ul = $('buffs');
    if (ul.dataset.key === str) return;
    ul.dataset.key = str;
    ul.replaceChildren(...(str ? str.split('|').map(s => el('li', null, s)) : []));
  }

  function renderPrestige(now) {
    const pending = G.seedsPending(S);
    const btn = $('prestige-btn');
    btn.disabled = pending < 1;
    setText(btn, pending >= 1 ? `Sporulate for ${fmt(pending, 0)} Seed${pending > 1 ? 's' : ''}` : 'Sporulate');
    // Rule of thumb: sporulate once this run would at least double the Seeds you have earned.
    setClass(btn, 'nudge', pending >= Math.max(1, S.seedsTotal));
    const bonus = S.mutations.vigor ? 15 : 10;
    const have = S.seeds ? `You have ${fmt(S.seeds, 0)} Seed${S.seeds > 1 ? 's' : ''} (+${fmt(S.seeds * bonus, 0)}% production). ` : '';
    const left = G.nextSeedAt(S) - S.seedEarned, rate = totalRate(now);
    const when = rate > 0 ? ` in ~${left / rate > 100 * 86400 ? '100d+' : G.fmtTime(Math.ceil(left / rate))}` : '';
    setText($('prestige-info'), pending >= 1
      ? `${have}${fmt(pending + 1, 0)} Seeds${when}, at ${fmt(G.nextSeedAt(S))} spores ${S.voids ? 'since the last Void' : 'all time'}.`
      : `${have}Earn ${fmt(left)} more spores to grow your ${S.seedsTotal ? 'next' : 'first'} Seed${when}.`);
    renderVoid();
  }

  const voidName = n => `${fmt(n, 0)} Spore${n > 1 ? 's' : ''} of the Void`;
  function renderVoid() {
    $('void-box').hidden = !G.voidUnlocked(S);
    if ($('void-box').hidden) return;
    const pending = G.voidPending(S), btn = $('void-btn');
    btn.disabled = pending < 1;
    setText(btn, pending >= 1 ? `Return to the Void for ${voidName(pending)}` : 'Return to the Void');
    const have = S.voidSpores ? `You have ${voidName(S.voidSpores)}: production ×${fmt(Math.pow(2, S.voidSpores))}, Seeds ×${fmt(G.seedMult(S))}. ` : '';
    setText($('void-info'), `${have}Next at ${fmt(G.nextVoidAt(S), 0)} Seeds earned since the last Void (now ${fmt(S.seedsTotal, 0)}).`);
  }

  $('void-btn').addEventListener('click', async () => {
    const pending = G.voidPending(S);
    if (pending < 1) return;
    const v = S.voidSpores + pending;
    const ans = await modal('Return to the Void?', [
      p(`You will gain ${voidName(pending)}. With ${voidName(v)}, production is ×${fmt(Math.pow(2, v))} and every sporulation gives ×${fmt(1 + 0.5 * v)} Seeds, forever.`),
      p('Your Seeds (spent and unspent), mutations and current run reset, and Seeds count from zero again. Feats, statistics and Spores of the Void are kept.'),
    ], [{ label: 'Not yet', value: 'no' }, { label: 'Return to the Void', value: 'yes', cls: 'danger' }]);
    if (ans !== 'yes') return;
    const gain = G.goVoid(S, Date.now());
    if (!gain) return;
    upgradeKey = null; achCount = -1;
    track('void');
    toast(`Into the Void: +${voidName(gain)}. Production ×${fmt(Math.pow(2, S.voidSpores))}.`);
    checkAch(); save(); render();
    shroom.focus();
  });

  $('prestige-btn').addEventListener('click', async () => {
    const pending = G.seedsPending(S);
    if (pending < 1) return;
    const bonus = S.mutations.vigor ? 15 : 10;
    const ans = await modal('Sporulate?', [
      p(`Release your colony into the wind. You will gain ${fmt(pending, 0)} Seed${pending > 1 ? 's' : ''} (+${fmt(pending * bonus, 0)}% production while unspent).`),
      p(`Spores, producers and upgrades reset${S.mutations.rootstock ? ' (Rootstock keeps 10% of each producer)' : ''}${S.mutations.memory ? ' (Muscle Memory keeps tap upgrades)' : ''}. Seeds, mutations and feats are kept.`),
    ], [{ label: 'Not yet', value: 'no' }, { label: 'Sporulate', value: 'yes', cls: 'prestige-btn' }]);
    if (ans !== 'yes') return;
    const gain = G.prestige(S, Date.now());
    if (gain) {
      upgradeKey = null;
      track('sporulate');
      toast(`Sporulated! +${fmt(gain, 0)} Seeds. Visit Mutations to spend them.`);
      checkAch();
      save();
      render();
      shroom.focus();
    }
  });

  // ---------- glowcaps ----------
  const GLOW_SVG = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M40 55 Q39 80 35 92 Q50 98 65 92 Q61 80 60 55Z" fill="#e8fff9"/><path d="M8 58 Q10 14 50 12 Q90 14 92 58 Q50 66 8 58Z" fill="#7ff7e0" stroke="#1fb79a" stroke-width="3"/><circle cx="34" cy="36" r="6" fill="#fff"/><circle cx="62" cy="28" r="4" fill="#fff"/><circle cx="70" cy="44" r="5" fill="#fff"/></svg>';

  function spawnGlowcap() {
    const b = el('button', 'glowcap');
    b.type = 'button';
    b.setAttribute('aria-label', 'Catch the glowcap');
    b.innerHTML = GLOW_SVG;
    b.style.left = Math.round(40 + Math.random() * Math.max(0, innerWidth - 144)) + 'px';
    b.style.top = Math.round(80 + Math.random() * Math.max(0, innerHeight - 184)) + 'px';
    b.addEventListener('click', () => {
      const { msg, chain } = G.collectGlowcap(S, Date.now(), Math.random);
      toast(msg, 'glow');
      const r = b.getBoundingClientRect();
      floater(r.left + r.width / 2, r.top, '✨');
      const hadFocus = document.activeElement === b;
      removeGlowcap(false);
      if (chain) nextGlow = Date.now();
      if (hadFocus) shroom.focus();
      checkAch();
      render();
    });
    $('glow-layer').appendChild(b);
    glowEl = b;
    toast('A glowcap appeared! Click it or press G.', 'glow');
    play('chime');
    glowTimer = setTimeout(() => removeGlowcap(true), GLOW_LIFETIME_MS);
  }

  function removeGlowcap(fade) {
    clearTimeout(glowTimer);
    const b = glowEl;
    glowEl = null;
    nextGlow = Date.now() + G.glowDelayMs(S, Math.random);
    if (!b) return;
    if (fade) { S.glowMissed++; b.classList.add('leaving'); b.disabled = true; setTimeout(() => b.remove(), 1000); } else b.remove();
  }

  document.addEventListener('keydown', e => {
    if ($('modal').open || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,textarea')) return;
    if ((e.key === 'g' || e.key === 'G') && glowEl && !glowEl.disabled) glowEl.click();
    if (e.key >= '1' && e.key <= '4') document.querySelectorAll('.seg button')[e.key - 1].click(); // buy ×1 / ×10 / ×100 / Max
    if (e.key === '?') showKeys();
  });

  function showKeys() {
    const dl = el('dl', 'stats');
    for (const [k, v] of [['Enter / Space', 'Tap the mushroom (when it has focus)'], ['G', 'Catch a glowcap'],
      ['1 2 3 4', 'Buy ×1 / ×10 / ×100 / Max'], ['?', 'Show this list'], ['Esc', 'Close a dialog'], ['Tab / Enter', 'Move between and press buttons']]) {
      const dt = el('dt'); dt.append(...k.split(' ').map(x => x === '/' ? ' / ' : el('kbd', null, x)));
      dl.append(dt, el('dd', null, v));
    }
    modal('Keyboard shortcuts', dl, [{ label: 'Close', value: 'close' }]);
  }
  $('keys-btn').addEventListener('click', showKeys);

  // ---------- release notes ----------
  function showReleaseNotes() {
    const box = el('div', 'notes');
    for (const r of G.RELEASES) {
      const ul = el('ul');
      r.notes.forEach(n => ul.appendChild(el('li', null, n)));
      box.append(el('h3', null, `${r.version} · ${r.date}`), ul);
    }
    modal('Release notes', box, [{ label: 'Close', value: 'close' }]);
  }
  $('version-btn').textContent = 'v' + G.VERSION;
  $('version-btn').addEventListener('click', showReleaseNotes);
  try {
    const SEEN_KEY = 'sporeling-seen-version', seen = localStorage.getItem(SEEN_KEY);
    if (seen && seen !== G.VERSION) toast(`Updated to v${G.VERSION}. Tap the version number to see what's new.`);
    localStorage.setItem(SEEN_KEY, G.VERSION);
  } catch (e) { /* storage blocked: no update toast */ }

  // ---------- options ----------
  const sci = $('opt-sci'), fx = $('opt-effects'), snd = $('opt-sound');
  function applySettings() {
    G.setNotation(S.settings.notation);
    sci.checked = S.settings.notation === 'sci';
    fx.checked = S.settings.effects;
    snd.checked = S.settings.sound;
    document.body.classList.toggle('no-effects', !S.settings.effects);
  }
  sci.addEventListener('change', () => { S.settings.notation = sci.checked ? 'sci' : 'suffix'; applySettings(); refreshAll(); });
  fx.addEventListener('change', () => { S.settings.effects = fx.checked; applySettings(); });
  snd.addEventListener('change', () => { S.settings.sound = snd.checked; play('pop'); });
  $('opt-save').addEventListener('click', () => save(true));

  const encode = () => btoa(JSON.stringify(S));
  $('opt-export').addEventListener('click', () => {
    save();
    const ta = el('textarea'); ta.readOnly = true; ta.value = encode();
    ta.setAttribute('aria-label', 'Save data');
    modal('Export save', [p('Copy this text somewhere safe.'), ta], [
      { label: 'Copy', value: '', onClick: async e => {
        ta.select();
        try { await navigator.clipboard.writeText(ta.value); e.target.textContent = 'Copied!'; }
        catch (err) { document.execCommand && document.execCommand('copy'); e.target.textContent = 'Copied!'; }
      } },
      { label: 'Close', value: 'close' },
    ]);
    setTimeout(() => ta.select(), 0);
  });

  $('opt-import').addEventListener('click', async () => {
    const ta = el('textarea'); ta.setAttribute('aria-label', 'Paste save data'); ta.placeholder = 'Paste your save here';
    const ans = await modal('Import save', [p('This replaces your current progress.'), ta],
      [{ label: 'Cancel', value: 'no' }, { label: 'Import', value: 'yes', cls: 'danger' }]);
    if (ans !== 'yes') return;
    let next = null;
    try { next = G.restore(JSON.parse(atob(ta.value.trim())), Date.now()); } catch (e) { next = null; }
    if (!next) { toast('That save could not be read.'); return; }
    next.lastSave = Date.now(); // no offline gains from an imported timestamp
    save(); backup();
    replaceState(next);
    toast('Save imported.');
  });

  $('opt-reset').addEventListener('click', async () => {
    const ans = await modal('Hard reset?', [p('Everything — Seeds, mutations, feats — will be erased. This cannot be undone.')],
      [{ label: 'Cancel', value: 'no' }, { label: 'Erase everything', value: 'yes', cls: 'danger' }]);
    if (ans !== 'yes') return;
    save(); backup();
    replaceState(G.newState(Date.now()));
    toast('A fresh spore lands on new ground.');
  });

  $('opt-backup').addEventListener('click', async () => {
    const b = readSave(BACKUP_KEY);
    if (!b) { toast('There is no backup yet.'); return; }
    const ans = await modal('Restore backup?', [
      p(`The backup is from ${new Date(b.lastSave).toLocaleString()}: ${fmt(Math.floor(b.spores))} spores, ${fmt(b.seeds, 0)} Seeds, ${fmt(b.lifetimeEarned)} spores all time.`),
      p('Your current progress becomes the new backup, so you can switch back.'),
    ], [{ label: 'Cancel', value: 'no' }, { label: 'Restore', value: 'yes', cls: 'danger' }]);
    if (ans !== 'yes') return;
    b.lastSave = Date.now(); // no offline gains from the backup's age
    save(); backup();
    replaceState(b);
    toast('Backup restored.');
  });

  function replaceState(next) {
    S = next;
    removeGlowcap(false);
    lastTime = Date.now();
    applySettings();
    save();
    refreshAll();
  }

  function refreshAll() { upgradeKey = null; achCount = -1; statsAt = 0; render(); }

  // ---------- loop ----------
  // Anonymous milestone counts (GoatCounter, loaded async in index.html; a no-op if blocked or not loaded yet).
  const track = name => window.goatcounter?.count?.({ path: name, event: true });

  function checkAch() {
    const fresh = G.checkAchievements(S);
    for (const a of fresh) track(`feat-${a.id}`);
    if (fresh.length) play('jingle');
    for (const a of fresh) toast(`${a.hidden ? 'Hidden feat' : 'Feat'} unlocked: ${a.name} (+${fmt(G.featBonus(S) * 100, 0)}% production)`);
  }

  function render() {
    const now = Date.now();
    setText($('spores'), fmt(Math.floor(S.spores)));
    setText($('sps'), `${fmt(totalRate(now))} per second`);
    setText($('tap-value'), `+${fmt(G.clickValue(S, now))} per tap`);
    renderBuffs(now);
    renderColony(now);
    renderProducers(now);
    renderUpgrades(now);
    renderPrestige(now);
    if (!$('tab-mutations').hidden) renderMutations();
    if (!$('tab-achievements').hidden) renderAchievements();
    if (!$('tab-stats').hidden && now - statsAt > 1000) { statsAt = now; renderStats(now); }
  }

  function step() {
    const now = Date.now();
    const dt = (now - lastTime) / 1000;
    lastTime = now;
    // A gap this long is sleep or a frozen tab, not background throttling (≤ ~60s): treat it as time away.
    if (dt > 300) timeAway(dt);
    else G.tick(S, dt, now);
    G.markDay(S, new Date(now));
    G.sampleHistory(S, now);
    checkAch();
    if (!glowEl && now >= nextGlow && !document.hidden && !$('modal').open) spawnGlowcap();
    if (now - lastSaveAt >= AUTOSAVE_MS) save();
    if (now - titleAt > 1000) { titleAt = now; document.title = `${glowEl && !glowEl.disabled ? '✨ Glowcap! · ' : ''}${fmt(Math.floor(S.spores))} spores · Sporeling`; }
    if (!document.hidden) render();
  }

  // ---------- boot ----------
  applySettings();
  // Credits `away` seconds of offline growth and sums it up, with the feats and Seeds it brought.
  function timeAway(away) {
    const seedsBefore = G.seedsPending(S);
    const off = G.applyOffline(S, away);
    if (!(off.gain > 0) || $('modal').open) return; // feats still toast via checkAch
    const rate = S.mutations.dormancy ? '' : ' (offline growth runs at 50% speed)';
    const capped = off.seconds < away ? ` Only the first ${G.fmtTime(off.seconds)} counted.` : '';
    const body = [p(`You were away for ${G.fmtTime(away)}. Your colony grew ${fmt(off.gain)} spores${rate}.${capped}`)];
    const feats = G.checkAchievements(S);
    if (feats.length) body.push(p(`Feats unlocked: ${feats.map(a => a.name).join(', ')} (+${fmt(feats.length * G.featBonus(S) * 100, 0)}% production).`));
    const seeds = G.seedsPending(S);
    if (seeds > seedsBefore) body.push(p(`You can now sporulate for ${fmt(seeds, 0)} Seed${seeds > 1 ? 's' : ''} (+${fmt(seeds - seedsBefore, 0)} while you were away).`));
    modal('Welcome back', body, [{ label: 'Lovely', value: 'ok' }]);
  }

  backup(); // the save from the last session, before this one overwrites it
  const away = (Date.now() - S.lastSave) / 1000;
  lastTime = Date.now();
  G.markDay(S, new Date());
  checkAch(); // feats already earned before the time away
  timeAway(away);
  render();
  save();
  // If Sporeling is opened in another tab, that tab owns the save; this one stops writing.
  addEventListener('storage', e => {
    if (e.key !== SAVE_KEY || stopped) return;
    stopped = true;
    const show = () => modal('Open in another tab', [p('Sporeling is running in another tab. Reload here to continue with the latest progress.')],
      [{ label: 'Reload', value: 'r' }]).then(() => location.reload());
    // close() fires 'close' asynchronously; open the new modal only after it, or that event would resolve it.
    const dlg = $('modal');
    if (dlg.open) { dlg.addEventListener('close', show, { once: true }); dlg.close(); } else show();
  });
  setInterval(step, 100);
  addEventListener('pagehide', () => save());
  // Coming back: catch up and render now. A hidden tab's interval is throttled (Chrome: once a minute
  // after 5 min), and its next run can lag that long after the tab is visible again.
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); else step(); });
})();
