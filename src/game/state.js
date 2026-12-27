// The game state: a fresh one, and rebuilding one from a save.
import { TIERS } from './tiers.js';
import { UPGRADE_BY_ID } from './upgrades.js';
import { HINTS, settleHints } from './hints.js';
import { WORLD_BY_ID } from './worlds.js';
import { STAR_BY_ID } from './panspermia.js';
import { MUTATION_BY_ID } from './mutations.js';
import { ACHIEVEMENT_IDS } from './achievements.js';
import { BUFFS, addBuff, buffDurMult } from './buffs.js';
import { RUNS_MAX } from './prestige.js';
import { HISTORY_MAX } from './stats.js';
import { CHALLENGE_BY_ID, tierMax } from './challenge-list.js';
import { RECORD_KEYS } from './challenges.js';
import { SEEDS_X, MINUTES, VOID_N, HOURS, FEED_SHARES, clamp } from './auto.js';
import { SYMBIONT_BY_ID, SYMBIONT_MAX, symbiontSlots } from './symbionts.js';

// Bump SAVE_VERSION when a saved field changes meaning, and add MIGRATIONS[old] to upgrade old saves one step.
export const SAVE_VERSION = 8;
const MIGRATIONS = {
  1: d => ({ ...d, runClicks: d.clicks }), // v1 had no per-run tap count: assume this run was tapped
  2: d => ({ ...d, seedEarned: d.lifetimeEarned }), // v2 had no Void: Seeds counted every spore ever earned
  3: d => ({ ...d, cycleRuns: d.voids ? 0 : d.prestiges }), // v3 didn't count sporulations per Void cycle
  4: d => ({ ...d, worldStart: d.startTime, worldCycles: d.voids }), // v4 had no Panspermia: everything so far is the first world
  5: d => ({ ...d, mastered: d.worlds > 0 ? { earth: true } : {} }), // v5 had one kind of world, left with 10 Spores of the Void or more
  6: d => ({ ...d, symbionts: {}, larder: 0 }), // v6 had no symbionts
  7: d => ({ ...d, challengesDone: Object.fromEntries(Object.keys(d.challengesDone || {}).filter(k => d.challengesDone[k]).map(k => [k, 1])) }), // v7 only had whether each was completed
};

export function newState(now) {
  return {
    version: SAVE_VERSION,
    spores: 0, runEarned: 0, lifetimeEarned: 0,
    seedEarned: 0, // spores earned since the last return to the Void; Seeds come from this
    clicks: 0, runClicks: 0, clickEarned: 0, glowcaps: 0, glowMissed: 0,
    owned: Object.fromEntries(TIERS.map(t => [t.id, 0])),
    upgrades: {}, mutations: {}, achievements: {},
    seeds: 0, seedsTotal: 0, prestiges: 0, lastGain: 0, roots: 0,
    voidSpores: 0, voids: 0, // second prestige layer
    voidStart: now, bestVoid: 0, bareVoid: false, // this Void cycle's start, fastest cycle (sec), a Void with no mutations
    cycleRuns: 0, voidRuns: [], // sporulations this Void cycle; last RUNS_MAX cycles, oldest first: { sec, runs, seeds, gain }
    starSpores: 0, starTotal: 0, worlds: 0, // third prestige layer: unspent / earned Star Spores, Panspermias
    stars: {}, sky: 0, // the constellation, and its repeatable star's level
    worldStart: now, bestWorld: 0, worldCycles: 0, // this world's start, fastest world (sec), returns to the Void in this world
    world: 'earth', choices: [], mastered: {}, bareMastery: false, // worlds.js: this world, the next ones on offer, mastered ones, one mastered with no Void challenge reward
    freeUnits: 0, // producers still free from an Eruption
    worldRuns: [], // last RUNS_MAX worlds, oldest first: { sec, cycles, spores, gain }
    symbionts: {}, larder: 0, // symbionts.js: active ones and their level, spores auto-feed has set aside
    auto: { tiers: {}, upgrades: false, feed: 0, sporulate: 'off', seedsX: 1, minutes: 30, void: 'off', voidN: 1, hours: 2, star: 'off', starN: 1, worldHours: 24 }, // automation toggles (src/game/auto.js)
    autoUpgradeAt: 0, // last upgrade autobuy; not restored from saves
    challenge: '', challengesDone: {}, records: {}, // active challenge id ('' if none), tier completed of each, fastest times (challenges.js)
    burstStart: 0, burstTaps: 0, // taps since burstStart, for Drum Roll; not restored from saves
    lastDay: '', dayStreak: 0,
    forageDay: '', forageStreak: 0, // daily forage (forage.js)
    glowSeasons: 0, sporSeasons: 0, // bitmasks of seasons with a glowcap caught / a sporulation, for the season feats
    runPlay: 0, // playTime when this run started
    history: [], historyAt: 0, // base spores/sec sampled every minute this run, for the Stats chart
    runs: [], // last RUNS_MAX sporulations, oldest first: { sec, seeds }
    buffs: [],
    playTime: 0, startTime: now, runStart: now, lastSave: now,
    hints: {}, // first-time hints dismissed or no longer needed
    settings: { notation: 'suffix', effects: true, sound: false, hints: true, skip: {}, upgrades: { bought: false, affordable: false, sort: 'price' } },
  };
}

// Merge a parsed save onto a fresh state; drop anything malformed. Returns null if it isn't a save.
export function restore(data, now) {
  const s = newState(now);
  if (!data || typeof data !== 'object' || Array.isArray(data) || typeof data.owned !== 'object' || typeof data.lifetimeEarned !== 'number') return null;
  const num = v => (typeof v === 'number' && isFinite(v) && v >= 0 ? v : 0);
  for (let v = Math.floor(num(data.version)) || 1; v < SAVE_VERSION; v++) data = MIGRATIONS[v](data);
  for (const k of ['spores', 'runEarned', 'lifetimeEarned', 'seedEarned', 'clicks', 'clickEarned', 'glowcaps', 'glowMissed',
    'seeds', 'seedsTotal', 'prestiges', 'lastGain', 'dayStreak', 'playTime', 'voidSpores', 'voids', 'cycleRuns', 'bestWorld', 'larder']) s[k] = num(data[k]);
  s.runPlay = typeof data.runPlay === 'number' ? Math.min(num(data.runPlay), s.playTime) : s.playTime; // older saves: the run starts now
  for (const k of ['glowSeasons', 'sporSeasons']) s[k] = Math.floor(num(data[k])) & 15;
  s.forageStreak = Math.min(Math.floor(num(data.forageStreak)), 1e4);
  if (typeof data.forageDay === 'string' && data.forageDay.length < 40) s.forageDay = data.forageDay;
  for (const k of ['starSpores', 'starTotal', 'worlds', 'sky', 'worldCycles']) s[k] = Math.floor(num(data[k]));
  if (Array.isArray(data.history)) s.history = data.history.slice(-HISTORY_MAX).map(num);
  if (Array.isArray(data.runs)) s.runs = data.runs.slice(-RUNS_MAX).filter(r => r && typeof r === 'object').map(r => ({ sec: num(r.sec), seeds: num(r.seeds) }));
  if (Array.isArray(data.voidRuns)) s.voidRuns = data.voidRuns.slice(-RUNS_MAX).filter(r => r && typeof r === 'object').map(r => ({ sec: num(r.sec), runs: num(r.runs), seeds: num(r.seeds), gain: num(r.gain) }));
  if (Array.isArray(data.worldRuns)) s.worldRuns = data.worldRuns.slice(-RUNS_MAX).filter(r => r && typeof r === 'object').map(r => ({ sec: num(r.sec), cycles: num(r.cycles), spores: num(r.spores), gain: num(r.gain) }));
  if (typeof data.lastDay === 'string' && data.lastDay.length < 40) s.lastDay = data.lastDay;
  s.runClicks = num(data.runClicks);
  s.bestVoid = num(data.bestVoid);
  s.bareVoid = data.bareVoid === true;
  s.roots = Math.floor(num(data.roots));
  for (const k of ['startTime', 'runStart', 'lastSave', 'voidStart', 'worldStart']) if (num(data[k])) s[k] = data[k];
  if (data.owned) for (const t of TIERS) s.owned[t.id] = Math.floor(num(data.owned[t.id]));
  const flags = (src, valid) => Object.fromEntries(Object.keys(src || {}).filter(k => valid(k) && src[k]).map(k => [k, true]));
  s.upgrades = flags(data.upgrades, k => k in UPGRADE_BY_ID);
  s.mutations = flags(data.mutations, k => k in MUTATION_BY_ID && !MUTATION_BY_ID[k].repeatable);
  if (Object.hasOwn(WORLD_BY_ID, data.world)) s.world = data.world;
  s.mastered = flags(data.mastered, k => Object.hasOwn(WORLD_BY_ID, k));
  s.bareMastery = data.bareMastery === true;
  s.freeUnits = Math.min(10, Math.floor(num(data.freeUnits)));
  if (Array.isArray(data.choices) && data.choices.length === 3 && new Set(data.choices).size === 3 && data.choices.every(k => k !== 'earth' && Object.hasOwn(WORLD_BY_ID, k))) s.choices = [...data.choices];
  s.stars = flags(data.stars, k => Object.hasOwn(STAR_BY_ID, k) && !STAR_BY_ID[k].repeatable);
  if (data.symbionts && typeof data.symbionts === 'object') s.symbionts = Object.fromEntries(Object.keys(data.symbionts).filter(k => Object.hasOwn(SYMBIONT_BY_ID, k))
    .slice(0, symbiontSlots(s)).map(k => [k, Math.min(SYMBIONT_MAX, Math.floor(num(data.symbionts[k])))]));
  s.achievements = flags(data.achievements, k => ACHIEVEMENT_IDS.has(k));
  for (const [k, v] of Object.entries(data.challengesDone || {})) {
    const tier = Object.hasOwn(CHALLENGE_BY_ID, k) ? Math.min(tierMax(CHALLENGE_BY_ID[k]), Math.floor(num(v))) : 0;
    if (tier) s.challengesDone[k] = tier;
  }
  for (const [k, r] of Object.entries(data.records || {})) if (RECORD_KEYS.has(k) && r && typeof r === 'object') s.records[k] = { sec: num(r.sec), at: num(r.at) };
  if (Object.hasOwn(CHALLENGE_BY_ID, data.challenge)) s.challenge = data.challenge;
  // Buffs are rebuilt from their kind only, so an edited save can't inject odd multipliers or durations.
  if (Array.isArray(data.buffs)) for (const b of data.buffs) {
    if (b && b.kind in BUFFS && num(b.until) > now) addBuff(s, b.kind, Math.min(b.until, now + BUFFS[b.kind].ms * buffDurMult(s)));
  }
  const a = data.auto;
  if (a && typeof a === 'object') {
    s.auto.tiers = flags(a.tiers, k => k in s.owned);
    s.auto.upgrades = a.upgrades === true;
    if (FEED_SHARES.includes(a.feed)) s.auto.feed = a.feed;
    if (a.sporulate === 'seeds' || a.sporulate === 'time') s.auto.sporulate = a.sporulate;
    if (num(a.seedsX)) s.auto.seedsX = clamp(a.seedsX, SEEDS_X);
    if (num(a.minutes)) s.auto.minutes = clamp(a.minutes, MINUTES);
    if (a.void === 'spores' || a.void === 'time') s.auto.void = a.void;
    if (num(a.voidN)) s.auto.voidN = clamp(Math.floor(a.voidN), VOID_N);
    if (num(a.hours)) s.auto.hours = clamp(a.hours, HOURS);
    if (a.star === 'stars' || a.star === 'time') s.auto.star = a.star;
    if (num(a.starN)) s.auto.starN = clamp(Math.floor(a.starN), VOID_N);
    if (num(a.worldHours)) s.auto.worldHours = clamp(a.worldHours, HOURS);
  }
  if (data.settings) {
    if (data.settings.notation === 'sci' || data.settings.notation === 'eng') s.settings.notation = data.settings.notation;
    s.settings.effects = data.settings.effects !== false;
    s.settings.sound = data.settings.sound === true;
    s.settings.hints = data.settings.hints !== false;
    const { skip, upgrades } = data.settings;
    for (const k of ['sporulate', 'void', 'star']) if (typeof skip?.[k] === 'boolean') s.settings.skip[k] = skip[k];
    s.settings.upgrades = { bought: upgrades?.bought === true, affordable: upgrades?.affordable === true, sort: upgrades?.sort === 'producer' ? 'producer' : 'price' };
  }
  s.hints = flags(data.hints, k => HINTS.some(h => h.id === k));
  settleHints(s, !data.hints); // a save from before hints: skip those for what it already has
  return s;
}
