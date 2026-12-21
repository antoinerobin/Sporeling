// Sporeling — pure game logic. No DOM access here; loadable in browser and Node.
(function (root) {
  'use strict';

  // Release notes live in releases.js (loaded before this file in the browser).
  const RELEASES = typeof module !== 'undefined' && module.exports ? require('./releases.js') : root.RELEASES;
  const VERSION = RELEASES[0].version;

  const TIERS = [
    { id: 'hypha',     name: 'Hypha',           icon: '🌱', cost: 12,     rate: 0.3,   flavor: 'A single thread of fungus, quietly digesting.' },
    { id: 'puffball',  name: 'Puffball',        icon: '⚪', cost: 130,    rate: 2.4,   flavor: 'Squeeze gently. Spores everywhere.' },
    { id: 'toadstool', name: 'Toadstool',       icon: '🍄', cost: 1500,   rate: 18,     flavor: 'Red cap, white dots, serious output.' },
    { id: 'mat',       name: 'Mycelial Mat',    icon: '🕸️', cost: 1.8e4,  rate: 120,    flavor: 'A carpet of threads beneath the forest floor.' },
    { id: 'ring',      name: 'Fairy Ring',      icon: '💫', cost: 2.2e5,  rate: 760,   flavor: 'A perfect circle of caps. Nobody knows why.' },
    { id: 'lichen',    name: 'Lichen Colony',   icon: '🌿', cost: 2.8e6,  rate: 4800,  flavor: 'Fungus and algae, splitting rent on a rock.' },
    { id: 'grove',     name: 'Fungal Grove',    icon: '🌳', cost: 3.6e7,  rate: 3e4,   flavor: 'Trees? No. Very tall mushrooms.' },
    { id: 'mind',      name: 'Hive Mind',       icon: '🧠', cost: 5e8,    rate: 2e5,   flavor: 'The network has started to think.' },
    { id: 'bloom',     name: 'Planetary Bloom', icon: '🌍', cost: 8e9,    rate: 1.4e6,   flavor: 'Continents turn soft and spongy.' },
    { id: 'cosmic',    name: 'Cosmic Spore',    icon: '🌌', cost: 1.4e11, rate: 1e7,   flavor: 'Drifting between stars, seeding new worlds.' },
    { id: 'nebula',    name: 'Nebula Mycelium', icon: '🌠', cost: 2.4e12, rate: 7e7,   flavor: 'Threads strung between stars, glowing faintly.' },
    { id: 'void',      name: 'Void Truffle',    icon: '🕳️', cost: 4.2e13, rate: 5e8,   flavor: 'Grows in the dark between galaxies. Tastes of nothing.' },
    { id: 'singular',  name: 'Spore Singularity', icon: '🌀', cost: 7.5e14, rate: 3.6e9, flavor: 'Every spore that ever was, folded into a point.' },
  ];

  const SUFFIXES = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'UDc', 'DDc', 'TDc', 'QaDc', 'QiDc', 'SxDc', 'SpDc', 'OcDc', 'NoDc', 'Vg'];
  let notation = 'suffix';
  function setNotation(n) { notation = n === 'sci' ? 'sci' : 'suffix'; }

  // Truncate with a tiny relative epsilon so float noise (0.8999999…) doesn't drop a digit.
  const trunc = (x, p) => Math.floor(x * p * (1 + 1e-12)) / p;
  const fmtSci = (m, e) => { let t = trunc(m, 100); if (t >= 10) { t = trunc(t / 10, 100); e++; } return t.toFixed(2) + 'e' + e; };

  const SEED_BASE = 2e7;          // lifetime spores for the first Seed
  const SEED_EXP = 0.3;           // seeds = (lifetime/base)^0.3 — 0.5 ran away after ~7 prestiges
  const VOID_SEEDS = 1000;        // Seeds earned (this Void cycle) for the first Spore of the Void
  const OFFLINE_MIN_SECONDS = 30;
  const AUTOTAP_PER_SEC = 2;
  const RUNS_MAX = 10;
  const HISTORY_MAX = 240; // ponytail: last 4h of a run only; downsample older points if longer charts matter

  // Bump SAVE_VERSION when a saved field changes meaning, and add MIGRATIONS[old] to upgrade old saves one step.
  const SAVE_VERSION = 3;
  const MIGRATIONS = {
    1: d => ({ ...d, runClicks: d.clicks }), // v1 had no per-run tap count: assume this run was tapped
    2: d => ({ ...d, seedEarned: d.lifetimeEarned }), // v2 had no Void: Seeds counted every spore ever earned
  };

  // ---------- Upgrades ----------
  const UPGRADES = [];
  const TIER_STEPS = [ // [owned needed, cost × base cost, adjective]
    [1, 10, 'Moist'], [5, 25, 'Branching'], [25, 300, 'Dense'], [50, 1e4, 'Deep-rooted'],
    [100, 1e7, 'Ancient'], [150, 1e10, 'Mythic'], [200, 1e13, 'Eternal'],
  ];
  TIERS.forEach((t, i) => TIER_STEPS.forEach(([need, mult, adj], k) => UPGRADES.push({
    id: `t${i}u${k}`, kind: 'tier', tier: i, need, cost: t.cost * mult,
    name: `${adj} ${t.name}`, desc: `${t.name} production ×2.`,
  })));
  // Synergies: each producer gets +1% per unit owned of the producer four tiers up, so old producers keep mattering.
  const SYNERGY_GAP = 4;
  TIERS.slice(0, -SYNERGY_GAP).forEach((t, i) => {
    const src = TIERS[i + SYNERGY_GAP];
    UPGRADES.push({ id: `y${i}`, kind: 'synergy', tier: i, src: i + SYNERGY_GAP, cost: src.cost * 100,
      name: `${t.name} × ${src.name}`, desc: `${t.name} production +1% per ${src.name} owned.` });
  });
  [['Firm Tap', 100], ['Calloused Fingers', 2000], ['Spore Slap', 5e4], ['Thunder Palm', 5e6], ['Mycokinesis', 5e8]]
    .forEach(([name, cost], k) => UPGRADES.push(k < 2
      ? { id: `c${k}`, kind: 'click', cost, name, desc: 'Tap power ×2.' }
      : { id: `c${k}`, kind: 'clickSps', cost, name, desc: 'Each tap also yields +1% of your spores/sec.' }));
  [['Symbiotic Touch', 1e5], ['Shared Hunger', 1e7], ['Root Handshake', 1e9], ['One With the Mat', 1e11], ['Total Communion', 1e13]]
    .forEach(([name, cost], k) => UPGRADES.push({ id: `s${k}`, kind: 'clickSps', cost, name, desc: 'Each tap also yields +1% of your spores/sec.' }));
  [['Leaf Litter', 5e4], ['Rich Compost', 5e6], ['Rainy Season', 5e8], ['Nutrient Web', 5e10],
   ['Old Growth', 5e12], ['Primordial Ooze', 5e14], ['Starfall Soil', 5e16]]
    .forEach(([name, cost], k) => UPGRADES.push({ id: `g${k}`, kind: 'global', cost, name, desc: 'All production ×1.5.' }));
  UPGRADES.push({ id: 'glow0', kind: 'glowRate', cost: 1e6, name: 'Glow Bait', desc: 'Glowcaps appear 30% more often.' });
  UPGRADES.push({ id: 'glow1', kind: 'glowTime', cost: 1e8, name: 'Lingering Light', desc: 'Glowcap effects last 50% longer.' });
  const UPGRADE_BY_ID = Object.fromEntries(UPGRADES.map(u => [u.id, u]));
  const KEEP_ON_MEMORY = new Set(['click', 'clickSps']);

  // ---------- Mutations (prestige shop, paid in Seeds) ----------
  const MUTATIONS = [
    { id: 'headstart',  name: 'Spore Bank',       cost: 1,  desc: 'Start every run with 10 Hyphae and 5 Puffballs.' },
    { id: 'dormancy',   name: 'Dormancy',         cost: 2,  desc: 'Offline gains at 100% (from 50%), up to 72h (from 24h).' },
    { id: 'autotap',    name: 'Twitching Cap',    cost: 3,  desc: 'The mushroom taps itself twice per second.' },
    { id: 'glowlure',   name: 'Glowlure',         cost: 5,  desc: 'Glowcaps appear twice as often.' },
    { id: 'memory',     name: 'Muscle Memory',    cost: 8,  desc: 'Keep tap upgrades when you sporulate.' },
    { id: 'thrift',     name: 'Efficient Growth', cost: 20, desc: 'Producer price growth 1.15 → 1.14.' },
    { id: 'vigor',      name: 'Spore Vigor',      cost: 40, desc: 'Each unspent Seed gives +15% production (from +10%).' },
    { id: 'hyperbloom', name: 'Hyperbloom',       cost: 100, desc: 'All production ×3.' },
    { id: 'glowbloom',  name: 'Glowbloom',        cost: 150, desc: 'Glowcap effects last twice as long.' },
    { id: 'rootstock',  name: 'Rootstock',        cost: 300, desc: 'Keep 10% of each producer when you sporulate.' },
    { id: 'hibernate',  name: 'Deep Hibernation', cost: 500, desc: 'Offline gains build up for twice as long.' },
    { id: 'mycorrhiza', name: 'Mycorrhiza',       cost: 1000, desc: 'Each feat gives +2% production (from +1%).' },
    // Repeatable: its level is s.roots, not a flag in s.mutations.
    { id: 'roots',      name: 'Deep Roots',       cost: 100, repeatable: true, desc: '+25% production per level. The price doubles each level.' },
  ];
  const MUTATION_BY_ID = Object.fromEntries(MUTATIONS.map(m => [m.id, m]));

  // ---------- Achievements (+1% production each, kept forever) ----------
  const ACHIEVEMENTS = [];
  const ach = (id, name, desc, test, hidden = false) => ACHIEVEMENTS.push({ id, name, test, hidden, get desc() { return typeof desc === 'function' ? desc() : desc; } });
  [[100, 'First Spores'], [1e4, 'Damp Patch'], [1e6, 'Mold Problem'], [1e9, 'Infestation'], [1e12, 'Fungal Empire'],
   [1e15, 'Spore Planet'], [1e18, 'Galactic Rot'], [1e21, 'Universal Mildew']]
    .forEach(([n, name]) => ach(`e${n}`, name, () => `Earn ${fmt(n)} spores in total.`, s => s.lifetimeEarned >= n));
  [[1, 'Poke'], [100, 'Tapper'], [1000, 'Drummer'], [1e4, 'Woodpecker']]
    .forEach(([n, name]) => ach(`k${n}`, name, () => `Tap the mushroom ${n > 1 ? fmt(n) + ' times' : 'once'}.`, s => s.clicks >= n));
  [[10, 'Trickle'], [1e3, 'Stream'], [1e6, 'River'], [1e9, 'Flood'], [1e12, 'Deluge']]
    .forEach(([n, name]) => ach(`r${n}`, name, () => `Reach ${fmt(n)} spores/sec (before boosts).`, s => baseSps(s) >= n));
  TIERS.forEach(t => [[1, 'First'], [50, 'Field of'], [100, 'Kingdom of']].forEach(([n, pre]) =>
    ach(`o${t.id}${n}`, `${pre} ${t.name}`, `Own ${n} ${t.name}.`, s => s.owned[t.id] >= n)));
  [[1, 'Sporulation'], [5, 'Life Cycle'], [25, 'Eternal Return']]
    .forEach(([n, name]) => ach(`p${n}`, name, `Sporulate ${n} time${n > 1 ? 's' : ''}.`, s => s.prestiges >= n));
  [[1, 'Shiny!'], [10, 'Glow Hunter'], [50, 'Lamplighter']]
    .forEach(([n, name]) => ach(`l${n}`, name, `Catch ${n} glowcap${n > 1 ? 's' : ''}.`, s => s.glowcaps >= n));
  const mutationsOwned = s => MUTATIONS.filter(m => mutationOwned(s, m)).length;
  [[1, 'mOne', 'Mutant', 'Own a mutation.'], [Math.ceil(MUTATIONS.length / 2), 'mHalf', 'Halfway Strange', null], [MUTATIONS.length, 'mAll', 'Fully Mutated', 'Own every mutation.']]
    .forEach(([n, id, name, desc]) => ach(id, name, desc || `Own ${n} mutations.`, s => mutationsOwned(s) >= n));
  // Hidden feats: name and condition stay secret until unlocked.
  ach('hAnswer', 'The Answer', 'Own exactly 42 Hyphae.', s => s.owned.hypha === 42, true);
  ach('hNight', 'Night Shift', 'Tend the colony between 3 and 4 a.m.', () => new Date().getHours() === 3, true);
  ach('hHands', 'Hands Off', () => `Earn ${fmt(1e6)} spores in one run without tapping.`, s => s.runEarned >= 1e6 && s.runClicks === 0, true);
  ach('hBroke', 'Spent Spores', () => `Drop below 10 spores after earning ${fmt(1e6)} this run.`, s => s.spores < 10 && s.runEarned >= 1e6, true);
  ach('hMiss', 'Let It Glow', 'Let a glowcap fade away.', s => s.glowMissed >= 1, true);
  ach('hSampler', 'Sampler', 'Own exactly 1 of every producer.', s => TIERS.every(t => s.owned[t.id] === 1), true);
  ach('hMin', 'Bare Minimum', 'Sporulate for exactly 1 Seed.', s => s.lastGain === 1, true);
  ach('hDrum', 'Drum Roll', 'Tap 10 times within one second.', s => s.burstTaps >= 10, true);
  ach('hRegular', 'Regular', 'Play on 7 days in a row.', s => s.dayStreak >= 7, true);

  // ---------- State ----------
  function newState(now) {
    return {
      version: SAVE_VERSION,
      spores: 0, runEarned: 0, lifetimeEarned: 0,
      seedEarned: 0, // spores earned since the last return to the Void; Seeds come from this
      clicks: 0, runClicks: 0, clickEarned: 0, glowcaps: 0, glowMissed: 0,
      owned: Object.fromEntries(TIERS.map(t => [t.id, 0])),
      upgrades: {}, mutations: {}, achievements: {},
      seeds: 0, seedsTotal: 0, prestiges: 0, lastGain: 0, roots: 0,
      voidSpores: 0, voids: 0, // second prestige layer
      burstStart: 0, burstTaps: 0, // taps since burstStart, for Drum Roll; not restored from saves
      lastDay: '', dayStreak: 0,
      history: [], historyAt: 0, // base spores/sec sampled every minute this run, for the Stats chart
      runs: [], // last RUNS_MAX sporulations, oldest first: { sec, seeds }
      buffs: [],
      playTime: 0, startTime: now, runStart: now, lastSave: now,
      settings: { notation: 'suffix', effects: true, sound: false },
    };
  }

  // Merge a parsed save onto a fresh state; drop anything malformed.
  function restore(data, now) {
    const s = newState(now);
    if (!data || typeof data !== 'object' || Array.isArray(data) || typeof data.owned !== 'object' || typeof data.lifetimeEarned !== 'number') return null;
    const num = v => (typeof v === 'number' && isFinite(v) && v >= 0 ? v : 0);
    for (let v = Math.floor(num(data.version)) || 1; v < SAVE_VERSION; v++) data = MIGRATIONS[v](data);
    for (const k of ['spores', 'runEarned', 'lifetimeEarned', 'seedEarned', 'clicks', 'clickEarned', 'glowcaps', 'glowMissed',
      'seeds', 'seedsTotal', 'prestiges', 'lastGain', 'dayStreak', 'playTime', 'voidSpores', 'voids']) s[k] = num(data[k]);
    if (Array.isArray(data.history)) s.history = data.history.slice(-HISTORY_MAX).map(num);
    if (Array.isArray(data.runs)) s.runs = data.runs.slice(-RUNS_MAX).filter(r => r && typeof r === 'object').map(r => ({ sec: num(r.sec), seeds: num(r.seeds) }));
    if (typeof data.lastDay === 'string' && data.lastDay.length < 40) s.lastDay = data.lastDay;
    s.runClicks = num(data.runClicks);
    s.roots = Math.floor(num(data.roots));
    for (const k of ['startTime', 'runStart', 'lastSave']) if (num(data[k])) s[k] = data[k];
    if (data.owned) for (const t of TIERS) s.owned[t.id] = Math.floor(num(data.owned[t.id]));
    const flags = (src, valid) => Object.fromEntries(Object.keys(src || {}).filter(k => valid(k) && src[k]).map(k => [k, true]));
    s.upgrades = flags(data.upgrades, k => k in UPGRADE_BY_ID);
    s.mutations = flags(data.mutations, k => k in MUTATION_BY_ID && !MUTATION_BY_ID[k].repeatable);
    s.achievements = flags(data.achievements, k => ACHIEVEMENTS.some(a => a.id === k));
    // Buffs are rebuilt from their kind only, so an edited save can't inject odd multipliers or durations.
    if (Array.isArray(data.buffs)) for (const b of data.buffs) {
      if (b && b.kind in BUFFS && num(b.until) > now) addBuff(s, b.kind, Math.min(b.until, now + BUFFS[b.kind].ms * buffDurMult(s)));
    }
    if (data.settings) {
      if (data.settings.notation === 'sci') s.settings.notation = 'sci';
      s.settings.effects = data.settings.effects !== false;
      s.settings.sound = data.settings.sound === true;
    }
    return s;
  }

  // ---------- Derived values ----------
  const growth = s => (s.mutations.thrift ? 1.14 : 1.15);
  const seedBonus = s => (s.mutations.vigor ? 0.15 : 0.10);
  const featBonus = s => (s.mutations.mycorrhiza ? 0.02 : 0.01);
  const buffDurMult = s => (s.upgrades.glow1 ? 1.5 : 1) * (s.mutations.glowbloom ? 2 : 1);
  const countKind = (s, pred) => { let n = 0; for (const id in s.upgrades) if (pred(UPGRADE_BY_ID[id])) n++; return n; };

  function buffMult(s, kind, now) {
    let m = 1;
    for (const b of s.buffs) if (b.kind === kind && b.until > now) m *= b.mult;
    return m;
  }

  function globalMult(s) {
    let m = (1 + seedBonus(s) * s.seeds) * (1 + featBonus(s) * Object.keys(s.achievements).length);
    m *= Math.pow(1.5, countKind(s, u => u.kind === 'global'));
    if (s.mutations.hyperbloom) m *= 3;
    m *= Math.pow(1.25, s.roots);
    m *= Math.pow(2, s.voidSpores);
    return m;
  }

  // Production of one unit of tier i, before buffs.
  function tierUnitRate(s, i) {
    let m = Math.pow(2, countKind(s, u => u.kind === 'tier' && u.tier === i));
    for (const id in s.upgrades) { const u = UPGRADE_BY_ID[id]; if (u.kind === 'synergy' && u.tier === i) m *= 1 + 0.01 * s.owned[TIERS[u.src].id]; }
    return TIERS[i].rate * m * globalMult(s);
  }

  function baseSps(s) {
    let total = 0;
    TIERS.forEach((t, i) => { if (s.owned[t.id]) total += s.owned[t.id] * tierUnitRate(s, i); });
    return total;
  }

  const sps = (s, now) => baseSps(s) * buffMult(s, 'prod', now);

  function clickValue(s, now) {
    const flat = Math.pow(2, countKind(s, u => u.kind === 'click'));
    const frac = 0.01 * countKind(s, u => u.kind === 'clickSps');
    return (flat + frac * sps(s, now)) * buffMult(s, 'click', now);
  }

  // ---------- Buying ----------
  function costOf(s, i, n) {
    const r = growth(s), base = TIERS[i].cost * Math.pow(r, s.owned[TIERS[i].id]);
    return base * (Math.pow(r, n) - 1) / (r - 1);
  }

  function maxAffordable(s, i) {
    const r = growth(s), base = TIERS[i].cost * Math.pow(r, s.owned[TIERS[i].id]);
    if (s.spores < base) return 0;
    let n = Math.floor(Math.log(s.spores * (r - 1) / base + 1) / Math.log(r));
    while (n > 0 && costOf(s, i, n) > s.spores) n--; // float guard
    return n;
  }

  // mode: 1 | 10 | 100 | 'max'. Returns units bought.
  function buyTier(s, i, mode) {
    const n = mode === 'max' ? maxAffordable(s, i) : mode;
    if (n < 1) return 0;
    const cost = costOf(s, i, n);
    if (cost > s.spores) return 0;
    s.spores -= cost;
    s.owned[TIERS[i].id] += n;
    return n;
  }

  // Base spores/sec gained by buying n more of tier i (synergies included, feats it might unlock not).
  function purchaseGain(s, i, n) {
    const before = baseSps(s);
    s.owned[TIERS[i].id] += n;
    const after = baseSps(s);
    s.owned[TIERS[i].id] -= n;
    return after - before;
  }

  // Visible tier with the most production gained per spore for one more unit, or -1.
  function bestValueTier(s) {
    let best = -1, bestRatio = 0;
    TIERS.forEach((t, i) => {
      if (!tierVisible(s, i)) return;
      const r = purchaseGain(s, i, 1) / costOf(s, i, 1);
      if (r > bestRatio) { best = i; bestRatio = r; }
    });
    return best;
  }

  function tierVisible(s, i) {
    return i === 0 || s.owned[TIERS[i].id] > 0 || s.owned[TIERS[i - 1].id] > 0 || s.runEarned >= TIERS[i].cost * 0.5;
  }

  function upgradeUnlocked(s, u) {
    if (s.upgrades[u.id]) return false;
    if (u.kind === 'tier') return s.owned[TIERS[u.tier].id] >= u.need;
    if (u.kind === 'synergy') return s.owned[TIERS[u.tier].id] >= 25 && s.owned[TIERS[u.src].id] >= 10;
    return s.runEarned >= u.cost * 0.25;
  }

  // Bargain Bloom halves upgrade prices. tick() drops expired buffs, so presence is enough.
  const upgradeCost = (s, u) => u.cost * (s.buffs.some(b => b.kind === 'discount') ? BUFFS.discount.mult : 1);

  const availableUpgrades = s => UPGRADES.filter(u => upgradeUnlocked(s, u)).sort((a, b) => a.cost - b.cost);

  function buyUpgrade(s, id) {
    const u = UPGRADE_BY_ID[id];
    const cost = u && upgradeCost(s, u);
    if (!u || !upgradeUnlocked(s, u) || s.spores < cost) return false;
    s.spores -= cost;
    s.upgrades[id] = true;
    return true;
  }

  // Buys available upgrades cheapest first until the next one is unaffordable. Returns how many were bought.
  function buyAllUpgrades(s) {
    let n = 0;
    for (const u of availableUpgrades(s)) { if (!buyUpgrade(s, u.id)) break; n++; }
    return n;
  }

  const mutationCost = (s, m) => (m.repeatable ? m.cost * Math.pow(2, s.roots) : m.cost);
  const mutationOwned = (s, m) => (m.repeatable ? s.roots > 0 : !!s.mutations[m.id]);

  function buyMutation(s, id) {
    const m = MUTATION_BY_ID[id];
    if (!m || (!m.repeatable && s.mutations[id]) || s.seeds < mutationCost(s, m)) return false;
    s.seeds -= mutationCost(s, m);
    if (m.repeatable) s.roots++;
    else s.mutations[id] = true;
    if (id === 'headstart') { s.owned.hypha = Math.max(s.owned.hypha, 10); s.owned.puffball = Math.max(s.owned.puffball, 5); }
    return true;
  }

  // ---------- Earning ----------
  function earn(s, x) {
    if (!(x > 0) || !isFinite(x)) return;
    s.spores += x; s.runEarned += x; s.lifetimeEarned += x; s.seedEarned += x;
  }

  function click(s, now) {
    const v = clickValue(s, now);
    earn(s, v);
    s.clicks++; s.runClicks++; s.clickEarned += v;
    if (now - s.burstStart >= 1000) { s.burstStart = now; s.burstTaps = 0; }
    s.burstTaps++;
    return v;
  }

  // Advances dt seconds ending at `now` (epoch ms), splitting at buff expiries so a long
  // gap never applies a short buff to the whole span.
  function tick(s, dt, now) {
    if (!(dt > 0)) return;
    s.playTime += dt;
    let t = now - dt * 1000;
    while (dt > 1e-9) {
      s.buffs = s.buffs.filter(b => b.until > t);
      const nextEnd = s.buffs.reduce((m, b) => Math.min(m, b.until), Infinity);
      const span = Math.min(dt, (nextEnd - t) / 1000);
      let rate = sps(s, t);
      if (s.mutations.autotap) rate += clickValue(s, t) * AUTOTAP_PER_SEC;
      earn(s, rate * span);
      t += span * 1000; dt -= span;
    }
    s.buffs = s.buffs.filter(b => b.until > now);
  }

  // Grants gains for time away. Returns { gain, seconds } (seconds = credited, after cap).
  function applyOffline(s, seconds) {
    if (seconds < OFFLINE_MIN_SECONDS) return { gain: 0, seconds: 0 };
    const cap = (s.mutations.dormancy ? 72 * 3600 : 24 * 3600) * (s.mutations.hibernate ? 2 : 1);
    const eff = s.mutations.dormancy ? 1 : 0.5;
    const credited = Math.min(seconds, cap);
    let rate = baseSps(s);
    if (s.mutations.autotap) rate += (Math.pow(2, countKind(s, u => u.kind === 'click')) + 0.01 * countKind(s, u => u.kind === 'clickSps') * baseSps(s)) * AUTOTAP_PER_SEC;
    const gain = rate * credited * eff;
    earn(s, gain);
    s.playTime += credited;
    return { gain, seconds: credited };
  }

  // ---------- Glowcaps ----------
  function glowDelayMs(s, rng) {
    let sec = 60 + rng() * 120;
    if (s.upgrades.glow0) sec /= 1.3;
    if (s.mutations.glowlure) sec /= 2;
    return sec * 1000;
  }

  const BUFFS = {
    prod: { kind: 'prod', mult: 7, name: 'Bioluminescence', ms: 30000 },
    click: { kind: 'click', mult: 50, name: 'Spore Storm', ms: 12000 },
    discount: { kind: 'discount', mult: 0.5, name: 'Bargain Bloom', ms: 30000 },
  };

  // A second catch of the same effect extends it instead of stacking multiplicatively.
  function addBuff(s, kind, until) {
    const live = s.buffs.find(b => b.kind === kind);
    if (live) live.until = Math.max(live.until, until);
    else s.buffs.push({ kind, mult: BUFFS[kind].mult, name: BUFFS[kind].name, until });
  }

  // Returns { msg, chain }: chain means another glowcap should appear right away.
  function collectGlowcap(s, now, rng) {
    s.glowcaps++;
    const timed = kind => { const ms = BUFFS[kind].ms * buffDurMult(s); addBuff(s, kind, now + ms); return Math.round(ms / 1000); };
    const roll = rng();
    if (roll < 0.45) return { msg: `Bioluminescence! Production ×7 for ${timed('prod')}s` };
    if (roll < 0.8) {
      const gain = Math.max(13, Math.min(s.spores * 0.15, baseSps(s) * 900));
      earn(s, gain);
      return { msg: `Windfall! +${fmt(gain)} spores` };
    }
    if (roll < 0.9) return { msg: `Spore Storm! Taps ×50 for ${timed('click')}s` };
    if (roll < 0.94) {
      let i = TIERS.length - 1;
      while (i > 0 && !s.owned[TIERS[i].id]) i--;
      s.owned[TIERS[i].id] += 10;
      return { msg: `Spontaneous Growth! +10 ${TIERS[i].name}` };
    }
    if (roll < 0.97) return { msg: `Bargain Bloom! Upgrades half price for ${timed('discount')}s` };
    return { msg: 'Glow Chain! Another glowcap is coming…', chain: true };
  }

  // ---------- Prestige ----------
  // Seeds count spores earned since the last Void reset; each Spore of the Void adds +50%.
  const seedMult = s => 1 + 0.5 * s.voidSpores;
  const seedsPending = s => Math.max(0, Math.floor(Math.pow(s.seedEarned / SEED_BASE, SEED_EXP) * seedMult(s) + 1e-9) - s.seedsTotal);

  // seedEarned needed for the next Seed beyond those already pending.
  function nextSeedAt(s) {
    const have = s.seedsTotal + seedsPending(s);
    return Math.pow((have + 1) / seedMult(s), 1 / SEED_EXP) * SEED_BASE;
  }

  function prestige(s, now) {
    const gain = seedsPending(s);
    if (gain < 1) return 0;
    s.seeds += gain; s.seedsTotal += gain; s.prestiges++; s.lastGain = gain;
    s.runs = [...s.runs, { sec: Math.max(0, (now - s.runStart) / 1000), seeds: gain }].slice(-RUNS_MAX);
    newRun(s, now);
    return gain;
  }

  // Resets spores, producers and upgrades, keeping what the owned mutations keep.
  function newRun(s, now) {
    s.spores = 0; s.runEarned = 0; s.runClicks = 0; s.buffs = []; s.runStart = now; s.history = []; s.historyAt = 0;
    for (const t of TIERS) s.owned[t.id] = s.mutations.rootstock ? Math.floor(s.owned[t.id] * 0.1) : 0;
    const keep = {};
    if (s.mutations.memory) for (const id in s.upgrades) if (KEEP_ON_MEMORY.has(UPGRADE_BY_ID[id].kind)) keep[id] = true;
    s.upgrades = keep;
    if (s.mutations.headstart) { s.owned.hypha = Math.max(s.owned.hypha, 10); s.owned.puffball = Math.max(s.owned.puffball, 5); }
  }

  // Seeds spent on mutations: flags plus every Deep Roots level (100 + 200 + … = 100 × (2^level − 1)).
  function mutationRefund(s) {
    let n = 0;
    for (const m of MUTATIONS) n += m.repeatable ? m.cost * (Math.pow(2, s.roots) - 1) : s.mutations[m.id] ? m.cost : 0;
    return n;
  }

  // Un-buys every mutation, refunds its Seeds, then sporulates (or just restarts the run with no Seeds pending),
  // so swapping builds always costs the current run. Returns { refund, gain }.
  function resetMutations(s, now) {
    const refund = mutationRefund(s);
    s.seeds += refund; s.mutations = {}; s.roots = 0;
    const gain = prestige(s, now);
    if (!gain) newRun(s, now);
    return { refund, gain };
  }

  // ---------- Second prestige: the Void ----------
  const voidUnlocked = s => s.voids > 0 || s.seedsTotal >= VOID_SEEDS;
  // One Spore of the Void per ×10 Seeds earned this cycle (1 K, 10 K, 100 K…), minus those you have. Exponential,
  // because each one doubles production: a gentler curve made every Void cycle shorter than the last.
  const voidTarget = s => (s.seedsTotal < VOID_SEEDS ? 0 : Math.floor(Math.log10(s.seedsTotal / VOID_SEEDS) + 1e-9) + 1);
  const voidPending = s => Math.max(0, voidTarget(s) - s.voidSpores);
  // Seeds earned this cycle needed for the next Spore of the Void.
  const nextVoidAt = s => VOID_SEEDS * Math.pow(10, Math.max(voidTarget(s), s.voidSpores));

  // Trades Seeds, mutations and the run for Spores of the Void (kept forever, never spent).
  function goVoid(s, now) {
    const gain = voidPending(s);
    if (gain < 1) return 0;
    s.voidSpores += gain; s.voids++;
    s.seeds = 0; s.seedsTotal = 0; s.mutations = {}; s.roots = 0; s.seedEarned = 0;
    newRun(s, now);
    return gain;
  }

  // Tracks consecutive calendar days played, in local time. `d` is the current Date.
  function markDay(s, d) {
    const day = d.toDateString();
    if (day === s.lastDay) return;
    const y = new Date(d); y.setDate(y.getDate() - 1);
    s.dayStreak = s.lastDay === y.toDateString() ? s.dayStreak + 1 : 1;
    s.lastDay = day;
  }

  // Records base spores/sec once a minute for the Stats chart.
  function sampleHistory(s, now) {
    if (now - s.historyAt < 60000) return;
    s.historyAt = now;
    s.history.push(baseSps(s));
    if (s.history.length > HISTORY_MAX) s.history.shift();
  }

  function checkAchievements(s) {
    const fresh = [];
    for (const a of ACHIEVEMENTS) if (!s.achievements[a.id] && a.test(s)) { s.achievements[a.id] = true; fresh.push(a); }
    return fresh;
  }

  // ---------- Formatting ----------
  // Truncates (never rounds up) so 999.999 never shows as "1000.00".
  function fmt(n, small = 2) {
    if (!isFinite(n)) return n > 0 ? '∞' : '—';
    if (n < 0) return '-' + fmt(-n, small);
    if (n < 1000) {
      if (n >= 100 || small === 0 || Number.isInteger(n)) return String(Math.floor(n));
      const p = Math.pow(10, small);
      return String(trunc(n, p));
    }
    n *= 1 + 1e-12; // absorb float noise before picking the exponent
    const e = Math.floor(Math.log10(n));
    if (notation === 'sci' || e >= SUFFIXES.length * 3) {
      let m = n / Math.pow(10, e);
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

  function fmtTime(sec) {
    sec = Math.floor(sec);
    const d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60), x = sec % 60;
    if (d) return `${d}d ${h}h`;
    if (h) return `${h}h ${m}m`;
    if (m) return `${m}m ${x}s`;
    return `${x}s`;
  }

  const Game = {
    VERSION, RELEASES,
    TIERS, UPGRADES, UPGRADE_BY_ID, MUTATIONS, ACHIEVEMENTS, SAVE_VERSION, SEED_BASE, SEED_EXP, VOID_SEEDS, AUTOTAP_PER_SEC,
    newState, restore, growth, featBonus, globalMult, tierUnitRate, baseSps, sps, clickValue, buffMult,
    costOf, maxAffordable, buyTier, purchaseGain, bestValueTier, tierVisible, upgradeUnlocked, availableUpgrades, upgradeCost, buyUpgrade, buyAllUpgrades, mutationCost, mutationOwned, buyMutation,
    earn, click, tick, applyOffline, glowDelayMs, collectGlowcap,
    seedMult, seedsPending, nextSeedAt, prestige, voidUnlocked, voidPending, nextVoidAt, goVoid, newRun, mutationRefund, resetMutations, markDay, sampleHistory, checkAchievements,
    fmt, fmtTime, setNotation,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Game;
  else root.Game = Game;
})(typeof window !== 'undefined' ? window : globalThis);
