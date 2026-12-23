// Sporeling release notes, newest first. The game's version is the first entry's.
// To release: add an entry at the top (semver version, ISO date, one line per change),
// merge develop into main, then `git tag vX.Y.Z && git push origin main vX.Y.Z` (the tag deploys).
export const RELEASES = [
  { version: '0.7.1', date: '2026-12-23', notes: [
    'A new interface, with the same rules and the same saves.',
    'Phones: a bottom bar switches between panels, and your spores stay in view at the top. Tablets keep the mushroom next to the open panel. On a computer, each column scrolls on its own.',
    'Next goal: a box under the mushroom shows what to aim for, how far along you are and the time left.',
    'Progress bars for the next Seed, the next Spore of the Void, the active challenge, your feats and each producer\'s next upgrade.',
    'Clearer producer rows: price, gain, amount owned and waiting time each have their place, and a row fills up as you save for it.',
    'Upgrades have icons, and the list shows the first 12 until you ask for more. Challenges have their own tab, and Options is sorted into sections.',
    'Sporulate, Mutations and Challenges appear once they matter, so a new colony starts simple.',
    'Tab badges for new feats and for mutations you can afford. Welcome back also tells you when your daily forage is ready.',
    'Messages no longer cover the buy buttons, and several feats unlocked at once share one message.',
  ] },
  { version: '0.7.0', date: '2026-12-23', notes: [
    'Two producers past Abyssal Bloom: Eclipse Cap (3 Spores of the Void) and Mother Spore (5), each with its upgrades, synergy, feats and scenery.',
    'Void challenges, from 2 Spores of the Void: three handicaps that last a whole Void cycle, for ×2 Seeds, ×3 production and stronger feats, forever.',
    'More Void milestones at 5, 6, 8 and 10 Spores of the Void: two more mutations kept, Moist upgrades from the start of every run, Void Rift twice as often, and 25% of Deep Roots kept.',
    'Auto-return to the Void (4th Spore of the Void): once N are pending, or after N hours.',
    'Later Void cycles no longer stall: Spores of the Void past the 4th need ×3 Seeds each instead of ×10, and from the 6th on each gives ×4 production instead of ×2.',
    'Producer upgrades at 250 and 300 owned, and two more colony-wide upgrades.',
    '47 more feats: 150 and 200 of each producer, up to 1 No lifetime spores, 8 and 10 Spores of the Void, a Void cycle under 30 minutes, each Void challenge, and the new producers.',
  ] },
  { version: '0.6.0', date: '2026-12-23', notes: [
    'French: the whole game is translated, picked from your browser\'s language the first time. Options has a Language picker. Release notes stay in English.',
    'Save files: Options can download your save as a .sporeling file and load one back, next to the text export and import.',
    'Screen readers: each toast is announced once instead of rereading the whole list, a new season is announced, and the version button\'s name includes the version shown.',
    'Unaffordable prices are underlined as well as red, so colour is no longer the only cue.',
  ] },
  { version: '0.5.0', date: '2026-12-22', notes: [
    'Seasons: the forest turns every 15 minutes of play, offline time included. Each season doubles every fourth producer and the odds of one glowcap effect (spring Spontaneous Growth, summer Bioluminescence, autumn Windfall, winter Spore Storm).',
    'A line under the mushroom shows the season, what it boosts and the time left. Boosted producers carry the season\'s icon, and so does the tab title when the best buy is boosted.',
    'Seasonal scenery: blossoms in spring, a sun in summer, falling leaves in autumn, snow on the cap in winter.',
    'Daily forage: once a day, a Forage button gives 30 minutes of production. Each consecutive day adds +1% production, up to +30%. Miss a day and the streak resets.',
    'Three season feats, one of them hidden: a glowcap caught in every season, a sporulation in every season, and a secret one.',
  ] },
  { version: '0.4.0', date: '2026-12-22', notes: [
    'Void milestones: a list under the Void button shows every perk and the next goal. New perks: Spore Bank and Dormancy kept through the Void (2nd Spore of the Void), every run starts with 1 Seed\'s worth of producers (3rd), and 10% of Deep Roots levels kept through the Void (4th).',
    'Abyssal Bloom, a 14th producer that only grows once you own a Spore of the Void, with its own upgrades, synergy and feats.',
    'Void Rift: a rare glowcap (2%) once you own a Spore of the Void, production ×(1 + Spores of the Void) for 60 seconds.',
    'Stats lists your last 10 Void cycles: length, sporulations, Seeds earned and Spores of the Void gained.',
  ] },
  { version: '0.3.0', date: '2026-12-22', notes: [
    'Automation, unlocked by Spores of the Void: an Auto toggle on each producer (1st), an upgrade autobuyer every 3 seconds (2nd), and auto-sporulate when Seeds reach ×N of those earned or after N minutes (3rd). Auto-sporulate never ends a challenge.',
    'Five Void feats, one of them hidden: 1, 3 and 5 Spores of the Void, and a Void cycle under 2 hours.',
    'Engineering notation (12.34e15) in Options, next to suffixes and scientific.',
  ] },
  { version: '0.2.1', date: '2026-12-22', notes: [
    'A Feedback link at the top right opens a GitHub issue: bug reports and balance notes are welcome.',
    'Sharing the game link now shows a preview image and description.',
  ] },
  { version: '0.2.0', date: '2026-12-22', notes: [
    'Challenges: after 5 sporulations, the Mutations tab offers three runs with a handicap (Hands Tied, Bare Hyphae, Thin Soil). Reach the goal to unlock a mutation Seeds can\'t buy, kept forever, even through the Void.',
    'Challenge mutations: No-Hands (Twitching Cap taps twice as fast), Lean Growth (upgrades cost half) and Rich Soil (production ×2).',
  ] },
  { version: '0.1.2', date: '2026-12-22', notes: [
    'Under the hood: the code is split into small single-purpose files. The game plays exactly as before, and saves carry over.',
  ] },
  { version: '0.1.1', date: '2026-12-22', notes: [
    'Visits and milestones (sporulations, returns to the Void, feats) are now counted anonymously with GoatCounter, to see how far players get. No cookies, nothing personal.',
  ] },
  { version: '0.1.0', date: '2026-12-21', notes: [
    'The Void: a second prestige layer. From 1,000 Seeds, trade your Seeds and mutations for Spores of the Void, which double production and add +50% Seeds per sporulation, forever.',
    'Reset mutations: get every Seed back and try another build. It sporulates, so it costs the current run.',
    'Stats lists your last 10 sporulations with their Seeds per hour.',
    'Optional sound (Options → Sound, off by default): a pop on each tap, a chime for glowcaps and a jingle for feats.',
    'Fixed a short freeze when coming back to the tab after a while.',
  ] },
  { version: '0.0.4', date: '2026-12-21', notes: [
    'Producers show what the next purchase adds, and the best value for your spores is starred.',
    'Sporulate shows how long until the next Seed, and pulses once sporulating would double your Seeds.',
    'Four new mutations: Glowbloom, Rootstock, Deep Hibernation and Mycorrhiza.',
    'Deep Roots: a mutation you can level forever, +25% production per level.',
    'Three mutation feats.',
    'The colony grows scenery as you own producers, glows during Bioluminescence and sparks during Spore Storm.',
    'Press ? (or the ? at the top right) for the keyboard shortcuts.',
  ] },
  { version: '0.0.3', date: '2026-12-21', notes: [
    'Three new producers past Cosmic Spore: Nebula Mycelium, Void Truffle and Spore Singularity.',
    'Synergy upgrades: each producer gets +1% per unit of the producer four tiers above it.',
    'Rare glowcap effects: Spontaneous Growth (free producers), Bargain Bloom (half-price upgrades) and Glow Chain (another glowcap right away).',
    'The tab title shows ✨ Glowcap! while one is out.',
    'Welcome back now lists the feats you unlocked and the Seeds you can sporulate for.',
    'A production chart in Stats.',
  ] },
  { version: '0.0.2', date: '2026-12-21', notes: [
    '9 hidden feats to discover. Their names and conditions stay secret until you unlock them.',
    'Feats are grouped by category, with a count for each group.',
    'Buy all: one button buys every upgrade you can afford, cheapest first.',
    "Prices you can't afford yet show how long until you can.",
    'Keys 1–4 pick the buy amount (×1, ×10, ×100, Max).',
    'Save backup: Options → Restore backup brings back your save from before this session, an import or a hard reset.',
    'Saves now carry a version number, so future updates can upgrade old saves safely.',
  ] },
  { version: '0.0.1', date: '2026-12-21', notes: [
    'First public release.',
    '10 producers, from Hypha to Cosmic Spore, with buy ×1 / ×10 / ×100 / Max.',
    '89 upgrades: producer milestones, tap power, tap yield and colony-wide boosts.',
    'Glowcaps: catch them for a production frenzy, a windfall or a tap storm.',
    'Sporulate for Seeds and spend them on 8 permanent Mutations.',
    '53 feats, each +1% production.',
    'Offline progress, autosave, and save export/import.',
    'Light and dark themes, phone layout, keyboard play and reduced-motion support.',
  ] },
];

export const VERSION = RELEASES[0].version;
