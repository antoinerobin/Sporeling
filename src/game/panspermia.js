// Third prestige layer: Panspermia sends the colony to a new world for Star Spores, which grow a permanent constellation.
import { newRun, RUNS_MAX, STAR_PERK_AT } from './prestige.js';
import { autoWorld, worldChoices } from './worlds.js';
import { resetSymbionts } from './symbionts.js';
import { CHALLENGES } from './challenge-list.js';
import { localize } from './i18n.js';

export const STAR_AT = 10;  // Spores of the Void in one world for the first Star Spore
export const STAR_STEP = 3; // more for each one after it

const CRADLE = 3; // Spores of the Void at the start of a world with Void Cradle

export const STAR_MILESTONES = [
  { at: STAR_PERK_AT.auto, name: 'Autobuyers, auto-feed and auto-sporulate from the first run of every world' },
  { at: STAR_PERK_AT.perks, name: 'Every Void milestone perk from the first run of every world' },
  { at: STAR_PERK_AT.void, name: 'Auto-return to the Void from the first run of every world' },
  { at: STAR_PERK_AT.star, name: 'Auto-Panspermia' },
];
localize(STAR_MILESTONES, 'name');

// The constellation: permanent stars paid in Star Spores. `needs` is the star that must be lit first.
export const STARS = [
  { id: 'cradle',  name: 'Void Cradle',   cost: 1, desc: 'Every world starts with 3 Spores of the Void (this one too).' },
  { id: 'lantern', name: 'Lantern Star',  cost: 1, desc: 'Glowcaps appear twice as often.' },
  { id: 'kinship', name: 'Kinship',       cost: 2, needs: 'lantern', desc: 'One more symbiont can be active.' },
  { id: 'memory',  name: 'Long Memory',   cost: 1, needs: 'cradle', desc: 'Challenge rewards are kept through Panspermia.' },
  { id: 'ebb',     name: 'Gentle Ebb',    cost: 2, needs: 'cradle', desc: 'Spores of the Void need a third of the Seeds.' },
  // Repeatable: its level is s.sky, not a flag in s.stars.
  { id: 'sky',     name: 'Deep Sky',      cost: 2, needs: 'ebb', repeatable: true, desc: 'Every sporulation gives ×3 Seeds per level. Each level costs 1 more Star Spore.' },
];
localize(STARS, 'name', 'desc');
export const STAR_BY_ID = Object.fromEntries(STARS.map(c => [c.id, c]));

export const starCost = (s, c) => (c.repeatable ? c.cost + s.sky : c.cost);
export const starLocked = (s, c) => !!c.needs && !s.stars[c.needs];

export function buyStar(s, id) {
  const c = STAR_BY_ID[id];
  if (!c || starLocked(s, c) || (!c.repeatable && s.stars[id])) return false;
  const cost = starCost(s, c);
  if (s.starSpores < cost) return false;
  s.starSpores -= cost;
  if (c.repeatable) s.sky++; else s.stars[id] = true;
  if (id === 'cradle') s.voidSpores = Math.max(s.voidSpores, CRADLE);
  return true;
}

// Star Spores spent on the constellation: sky levels cost 2, 3, 4…
export const starRefund = s => STARS.reduce((sum, c) => sum + (c.repeatable ? s.sky * c.cost + s.sky * (s.sky - 1) / 2 : s.stars[c.id] ? c.cost : 0), 0);

// Star Spores are worth a total, like Seeds: 10 Spores of the Void in one world for the first ever, 13 for the second, 16…
// Counting from 1 again in every world made each world hand out more Star Spores than the last, faster and faster.
const starTarget = s => (s.voidSpores < STAR_AT ? 0 : 1 + Math.floor((s.voidSpores - STAR_AT) / STAR_STEP));
export const starsUnlocked = s => s.worlds > 0 || s.voidSpores >= STAR_AT;
export const starsPending = s => Math.max(0, starTarget(s) - s.starTotal);
// Spores of the Void needed in this world for the next Star Spore beyond those pending.
export const nextStarAt = s => STAR_AT + STAR_STEP * Math.max(starTarget(s), s.starTotal);

// Trades everything the Void resets, the Spores of the Void and the challenge rewards for Star Spores. `world` is one of
// worldChoices(s); by default, where auto-Panspermia would go. `challenge`: the id
// of a Panspermia challenge to start there (from startChallenge).
export function panspermia(s, now, world = autoWorld(s), challenge = '') {
  const gain = starsPending(s);
  if (gain < 1) return 0;
  const sec = Math.max(0, (now - s.worldStart) / 1000);
  s.worldRuns = [...s.worldRuns, { sec, cycles: s.worldCycles, spores: s.voidSpores, gain }].slice(-RUNS_MAX);
  s.bestWorld = s.bestWorld ? Math.min(s.bestWorld, sec) : sec;
  s.starSpores += gain; s.starTotal += gain; s.worlds++;
  s.world = world; s.choices = []; worldChoices(s);
  newWorld(s, now, challenge);
  return gain;
}

export function newWorld(s, now, challenge = '') {
  s.worldStart = s.voidStart = now; s.worldCycles = s.cycleRuns = 0;
  s.voidSpores = s.stars.cradle ? CRADLE : 0;
  if (!s.stars.memory) s.challengesDone = Object.fromEntries(CHALLENGES.filter(c => c.scope === 'world' && s.challengesDone[c.id]).map(c => [c.id, 1])); // the stars they light are permanent
  s.challenge = challenge; s.mutations = {}; s.roots = 0;
  s.seeds = 0; s.seedsTotal = 0; s.seedEarned = 0;
  resetSymbionts(s);
  newRun(s, now);
}

// Un-buys the constellation and gives its Star Spores back, at the cost of the current world: a Panspermia for whatever
// is pending, possibly nothing, into the same kind of world. Returns { refund, gain }.
export function resetStars(s, now) {
  const refund = starRefund(s);
  s.starSpores += refund; s.stars = {}; s.sky = 0;
  const gain = panspermia(s, now, s.world);
  if (!gain) newWorld(s, now);
  return { refund, gain };
}

// Whether to Panspermia automatically now. Never during a challenge, which it would end unfinished.
export function autoStarDue(s, now) {
  const a = s.auto, pending = starsPending(s);
  if (s.starTotal < STAR_PERK_AT.star || s.challenge || pending < 1) return false;
  if (a.star === 'stars') return pending >= a.starN;
  if (a.star === 'time') return now - s.worldStart >= a.worldHours * 3600000;
  return false;
}
