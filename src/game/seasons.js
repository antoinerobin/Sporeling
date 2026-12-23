import { localize } from './i18n.js';

// Seasons: the forest turns every 15 minutes of play (offline time included), from s.playTime.
export const SEASON_SEC = 900;
export const SEASONS = [
  { name: 'Spring', icon: '🌸', glow: 'growth' },  // more Spontaneous Growth
  { name: 'Summer', icon: '☀️', glow: 'prod' },    // more Bioluminescence
  { name: 'Autumn', icon: '🍂', glow: 'windfall' }, // more Windfall
  { name: 'Winter', icon: '❄️', glow: 'storm' },   // more Spore Storm
];
localize(SEASONS, 'name');

export const seasonIndex = s => Math.floor(s.playTime / SEASON_SEC) % 4;
export const season = s => SEASONS[seasonIndex(s)];
// Seconds of play until the next season; never below 1µs, so a step that lands a float ulp short of
// the boundary still crosses it instead of looping on ever-smaller spans.
export const seasonLeft = s => Math.max(1e-6, SEASON_SEC - (s.playTime % SEASON_SEC));
// Each season doubles every 4th producer (spring: Hypha, Fairy Ring, Planetary Bloom, Spore Singularity),
// so every stage of the game has a boosted producer near the top.
export const seasonBoosted = (s, i) => i % 4 === seasonIndex(s);
