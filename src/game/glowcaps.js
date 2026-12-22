// Glowcaps: when they appear and what catching one does.
import { TIERS } from './tiers.js';
import { BUFFS, addBuff, buffDurMult } from './buffs.js';
import { baseSps } from './production.js';
import { earn } from './earning.js';
import { fmt } from './format.js';

export function glowDelayMs(s, rng) {
  let sec = 60 + rng() * 120;
  if (s.upgrades.glow0) sec /= 1.3;
  if (s.mutations.glowlure) sec /= 2;
  return sec * 1000;
}

// Returns { msg, chain }: chain means another glowcap should appear right away.
export function collectGlowcap(s, now, rng) {
  s.glowcaps++;
  const timed = kind => { const ms = BUFFS[kind].ms * buffDurMult(s); addBuff(s, kind, now + ms); return Math.round(ms / 1000); };
  let roll = rng();
  // Void Rift: 2% once you own a Spore of the Void; the other effects share the remaining 98% as before.
  if (s.voidSpores) {
    if (roll < 0.02) return { msg: `Void Rift! Production ×${1 + s.voidSpores} for ${timed('rift')}s` };
    roll = (roll - 0.02) / 0.98;
  }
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
