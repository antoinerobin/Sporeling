// Worlds: Panspermia leads to one of three drawn at random, each with a trait that lasts the whole world. Each trait and
// mastery bonus is a check on s.world or s.mastered where it applies. Ids are stored in saves.
import { localize } from './i18n.js';
import { CHALLENGES } from './challenge-list.js';

export const MASTERY_AT = 8; // Spores of the Void in a world to master it
export const HOT_TIER = 7;   // Volcanic: producers from this index on (the 8th) are boosted, those before slowed

// sky and ground tint the scenery around the mushroom.
export const WORLDS = [
  { id: 'earth',    icon: '🌍', name: 'Earth',    trait: 'No trait.', mastery: 'All production ×1.25.', sky: '#9fd36b', ground: '#6b8f4a' },
  { id: 'humid',    icon: '💧', name: 'Humid',    trait: 'Glowcaps appear twice as often. Taps ×0.5.', mastery: 'Glowcaps appear 20% more often.', sky: '#5aa9e6', ground: '#3f7f8c' },
  { id: 'volcanic', icon: '🌋', name: 'Volcanic', trait: 'Producers 8 and up ×3. Producers 1 to 7 ×0.5.', mastery: 'Producers 8 and up ×1.5.', sky: '#ff7a45', ground: '#8c3a2b' },
  { id: 'frozen',   icon: '🧊', name: 'Frozen',   trait: 'Offline gains ×2. Production ×0.75 while you play.', mastery: 'Offline gains ×1.25.', sky: '#bfe9ff', ground: '#dff3ff' },
  { id: 'lush',     icon: '🌿', name: 'Lush',     trait: 'Producer price growth −0.01. Seeds ×0.75.', mastery: 'Seeds ×1.1.', sky: '#d6e85a', ground: '#3f8f3a' },
];
localize(WORLDS, 'name', 'trait', 'mastery');
export const WORLD_BY_ID = Object.fromEntries(WORLDS.map(w => [w.id, w]));
const VOID_REWARDS = CHALLENGES.filter(c => c.scope === 'void').map(c => c.id);
const TRAITS = WORLDS.slice(1).map(w => w.id);

// The three worlds the next Panspermia can lead to. Drawn once per world and saved, so reopening the dialog can't reroll them.
export function worldChoices(s, rng = Math.random) {
  if (s.choices.length !== 3) {
    const pool = [...TRAITS];
    s.choices = [1, 2, 3].map(() => pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  }
  return s.choices;
}
// Where auto-Panspermia goes: the first choice not mastered yet, else the first.
export const autoWorld = s => worldChoices(s).find(id => !s.mastered[id]) ?? s.choices[0];

// Masters the current world once it has enough Spores of the Void. Returns the world, or null.
export function checkMastery(s) {
  if (s.mastered[s.world] || s.voidSpores < MASTERY_AT) return null;
  s.mastered[s.world] = true;
  if (!VOID_REWARDS.some(id => s.challengesDone[id])) s.bareMastery = true;
  return WORLD_BY_ID[s.world];
}
