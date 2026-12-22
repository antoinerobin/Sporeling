// Timed glowcap effects: { kind, mult, name, until } in s.buffs, until in epoch ms.

export const BUFFS = {
  prod: { kind: 'prod', mult: 7, name: 'Bioluminescence', ms: 30000 },
  click: { kind: 'click', mult: 50, name: 'Spore Storm', ms: 12000 },
  discount: { kind: 'discount', mult: 0.5, name: 'Bargain Bloom', ms: 30000 },
};

export const buffDurMult = s => (s.upgrades.glow1 ? 1.5 : 1) * (s.mutations.glowbloom ? 2 : 1);

export function buffMult(s, kind, now) {
  let m = 1;
  for (const b of s.buffs) if (b.kind === kind && b.until > now) m *= b.mult;
  return m;
}

// A second catch of the same effect extends it instead of stacking multiplicatively.
export function addBuff(s, kind, until) {
  const live = s.buffs.find(b => b.kind === kind);
  if (live) live.until = Math.max(live.until, until);
  else s.buffs.push({ kind, mult: BUFFS[kind].mult, name: BUFFS[kind].name, until });
}
