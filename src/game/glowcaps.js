// Glowcaps: when they appear and what catching one does.
import { TIERS } from './tiers.js';
import { BUFFS, addBuff, buffDurMult } from './buffs.js';
import { baseSps } from './production.js';
import { earn, offlineRate } from './earning.js';
import { inChallenge } from './challenge-list.js';
import { fmt } from './format.js';
import { t } from './i18n.js';
import { season, seasonIndex } from './seasons.js';
import { hasPerk } from './prestige.js';
import { symbiontGlow } from './symbionts.js';

export const riftOdds = s => (!s.voidSpores ? 0 : hasPerk(s, 'rift') ? 0.04 : 0.02);

// Lightless: no glowcaps appear.
export const glowcapsBlocked = s => inChallenge(s, 'dark');

export function glowDelayMs(s, rng) {
  let sec = 60 + rng() * 120;
  if (s.upgrades.glow0) sec /= 1.3;
  if (s.mutations.glowlure) sec /= 2;
  if (s.stars.lantern) sec /= 2;
  if (s.world === 'humid') sec /= 2;
  if (s.mastered.humid) sec /= 1.2;
  sec /= symbiontGlow(s);
  return sec * 1000;
}

// Effects found in one world only, 4% of its glowcaps. `more`: glowcaps to spawn at once.
export const WORLD_GLOW = 0.04;
const WORLD_EFFECTS = {
  humid: () => ({ msg: t('Monsoon! Three glowcaps at once'), more: 3 }),
  volcanic: s => { s.freeUnits = 10; return { msg: t('Eruption! The next 10 producers you buy are free') }; },
  frozen: s => { const gain = offlineRate(s) * 3600; earn(s, gain); return { msg: t('Thaw! +{n} spores, an hour of offline growth', { n: fmt(gain) }) }; },
  lush: s => { for (const x of TIERS) if (s.owned[x.id]) s.owned[x.id] += 3; return { msg: t('Overgrowth! +3 of every producer you own') }; },
};

// Returns { msg, more }: `more` glowcaps should appear right away.
export function collectGlowcap(s, now, rng) {
  s.glowcaps++;
  s.glowSeasons |= 1 << seasonIndex(s);
  const timed = kind => { const ms = BUFFS[kind].ms * buffDurMult(s); addBuff(s, kind, now + ms); return Math.round(ms / 1000); };
  let roll = rng();
  // Void Rift: 2% once you own a Spore of the Void (4% with 8); the other effects share the rest as before.
  const rift = riftOdds(s);
  if (rift) {
    if (roll < rift) return { msg: t('Void Rift! Production ×{m} for {s}s', { m: 1 + s.voidSpores, s: timed('rift') }) };
    roll = (roll - rift) / (1 - rift);
  }
  const local = WORLD_EFFECTS[s.world];
  if (local) {
    if (roll < WORLD_GLOW) return local(s);
    roll = (roll - WORLD_GLOW) / (1 - WORLD_GLOW);
  }
  // Odds out of 100; the season doubles its effect's weight.
  const table = [['prod', 45], ['windfall', 35], ['storm', 10], ['growth', 4], ['discount', 3], ['chain', 3]]
    .map(([k, w]) => [k, k === season(s).glow ? 2 * w : w]);
  roll *= table.reduce((sum, [, w]) => sum + w, 0);
  let pick = 'chain';
  for (const [k, w] of table) { if (roll < w) { pick = k; break; } roll -= w; }
  if (pick === 'prod') return { msg: t('Bioluminescence! Production ×7 for {s}s', { s: timed('prod') }) };
  if (pick === 'windfall') {
    const gain = Math.max(13, Math.min(s.spores * 0.15, baseSps(s) * 900));
    earn(s, gain);
    return { msg: t('Windfall! +{n} spores', { n: fmt(gain) }) };
  }
  if (pick === 'storm') return { msg: t('Spore Storm! Taps ×50 for {s}s', { s: timed('click') }) };
  if (pick === 'growth') {
    let i = TIERS.length - 1;
    while (i > 0 && !s.owned[TIERS[i].id]) i--;
    s.owned[TIERS[i].id] += 10;
    return { msg: t('Spontaneous Growth! +10 {tier}', { tier: TIERS[i].name }) };
  }
  if (pick === 'discount') return { msg: t('Bargain Bloom! Upgrades half price for {s}s', { s: timed('discount') }) };
  return { msg: t('Glow Chain! Another glowcap is coming…'), more: 1 };
}
