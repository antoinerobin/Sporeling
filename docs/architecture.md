# Architecture

Sporeling is a static site: native ES modules loaded directly by the browser, with no framework, bundler, build step or dependency. Each file has one job. This page explains how they fit together, for anyone who wants to change the game.

- [Overview](#overview)
- [src/game: rules and data](#srcgame-rules-and-data)
- [src/ui: the browser layer](#srcui-the-browser-layer)
- [Save format](#save-format)
- [Tests](#tests)
- [Common changes](#common-changes)

## Overview

```
index.html ──links───▶ src/styles/*.css   (one stylesheet per part of the page)
           ──module──▶ src/main.js        (boot: load the save, init the UI, start the loop)
                         ├─▶ src/ui/*.js  (DOM: one module per panel or concern)
                         └─▶ src/game/    (rules and data, no DOM; index.js re-exports it all)
tests/*.test.js ──import──▶ src/game/     (same files, run in Node)
```

Game rules live in `src/game/`, and the UI gets prices and production by calling them, usually as `import * as G from '../game/index.js'`. Nothing under `src/game/` touches the DOM, which is what makes the rules testable in Node.

ES modules don't load from `file://`, so serve the folder over HTTP to play locally (`npm start`, or any static server).

## src/game: rules and data

| File | Contents |
| --- | --- |
| `i18n.js` | `t(english, vars)`, `tn(n, one, many, vars)`, `setLang`, `lang`, `LANGS`, `localize(list, ...fields)`; `lang/fr.js` is the French table |
| `releases.js` | `RELEASES` (release notes, newest first: `version`, `date`, `notes`) and `VERSION` (the first entry's) |
| `format.js` | `fmt(n, decimals)`, `fmtTime(seconds)`, `setNotation('suffix' \| 'sci' \| 'eng')` |
| `tiers.js` | `TIERS`: the producers |
| `worlds.js` | `WORLDS`: their traits and mastery bonuses, the three choices for the next Panspermia, and mastering one |
| `buffs.js` | `BUFFS` (glowcap effects), `buffMult`, `addBuff`, `buffDurMult` |
| `upgrades.js` | `UPGRADES`, `UPGRADE_BY_ID`, and unlocking and buying them |
| `mutations.js` | `MUTATIONS`, `MUTATION_BY_ID`, and buying and refunding them |
| `production.js` | Multipliers and spores/sec, derived from the state |
| `producers.js` | Producer prices, buying, visibility, best value |
| `earning.js` | Taps, `tick` (time passing) and offline gains |
| `seasons.js` | `SEASONS` and the season from `playTime`: which producers it doubles, which glowcap it favours |
| `glowcaps.js` | When glowcaps appear and what catching one does |
| `prestige.js` | Seeds and sporulating |
| `symbionts.js` | `SYMBIONTS`: their effects, slots, feeding and swapping |
| `void.js` | The second prestige layer and `VOID_MILESTONES` |
| `panspermia.js` | The third prestige layer, `STAR_MILESTONES` and the constellation (`STARS`) |
| `challenge-list.js` | `CHALLENGES` and `PAIRS`: the data of every challenge, and what follows from it: `inChallenge`, `challengeScope`, `attemptTier`, `challengeGoal`, `rewardValue` |
| `challenges.js` | Starting, abandoning and completing challenges, and their records |
| `auto.js` | Automation unlocked by Spores of the Void: producer and upgrade autobuyers, auto-feed, auto-sporulate (the auto-return rule is in `void.js`, auto-Panspermia's in `panspermia.js`) |
| `stats.js` | The production history and the day streak |
| `forage.js` | The daily forage and its streak |
| `achievements.js` | `ACHIEVEMENTS` (feats) and `checkAchievements` |
| `hints.js` | `HINTS`: when each first-time hint shows and when it's no longer needed |
| `goals.js` | The goals within reach and the time each takes, for the *Next goal* box |
| `state.js` | `newState`, `restore` (loading a save) and save migrations |
| `index.js` | Re-exports everything above |

### Data tables

| Export | Contents |
| --- | --- |
| `TIERS` | The 16 producers: `id`, `name`, `icon`, base `cost`, base `rate`, `flavor` text; `void: n` hides one until you own n Spores of the Void |
| `UPGRADES` / `UPGRADE_BY_ID` | All 177 upgrades: `id`, `kind`, `cost`, `name`, `desc`; producer upgrades also have `tier` and `need`, synergies `tier` and `src` |
| `MUTATIONS` | The 13 mutations: `id`, `name`, `cost` (in Seeds), `desc`; *Deep Roots* has `repeatable: true` |
| `ACHIEVEMENTS` | The 167 feats (13 of them hidden): `id`, `name`, `desc`, `test(state)`, `hidden` |
| `CHALLENGES` / `PAIRS` / `CHALLENGE_BY_ID` | The 3 run, 3 Void and 2 Panspermia challenges: `id`, `name`, `scope` (`run`, `void` or `world`: how long it lasts), `rule` (the handicap), `goal` (spores this run, Seeds this Void cycle or Spores of the Void in this world) and `goalStep` (its multiplier per tier), `reward`, `rewardDesc` (with `{n}`), `base` and `step` (`{n}` at tier 1, and more per tier). `PAIRS` has every two run challenges: `id` (`still+bare`), `pair`. `CHALLENGE_BY_ID` has both. Ids are stored in saves, and none may contain another |
| `SEED_BASE`, `SEED_EXP` | Seed formula constants (20 M and 0.3) |
| `VOID_MILESTONES` | Every Void perk, `{ at, stars, name }` (`stars`: Star Spores earned that keep it in every world) sorted by `at` (Spores of the Void needed), for the panel and its toasts; thresholds come from `AUTO_UNLOCK` and `VOID_PERK_AT` (`prestige.js`) |
| `STAR_MILESTONES`, `STARS` / `STAR_BY_ID` | Panspermia perks `{ at, name }` (Star Spores earned; thresholds in `STAR_PERK_AT`, `prestige.js`), and the constellation: `id`, `name`, `cost`, `desc`, `needs` (the star required first), `repeatable` for *Deep Sky* |
| `SYMBIONTS` / `SYMBIONT_BY_ID` | The four symbionts: `id`, `icon`, `name`, `desc`. `FEED_BASE` is the price of a first level |
| `WORLDS` / `WORLD_BY_ID` | The five worlds: `id`, `icon`, `name`, `trait` and `mastery` (texts), `sky` and `ground` (scenery colours) |
| `SEASONS`, `SEASON_SEC` | The four seasons (`name`, `icon`, `glow`: the glowcap effect whose odds double) and their length, 900 seconds of play |
| `RELEASES`, `VERSION` | Release notes from `releases.js`, newest first (`version`, `date`, `notes`); `VERSION` is the first entry's version |

Upgrade `kind` is one of `tier`, `synergy` (+1% to `tier` per `src` producer owned), `click` (tap ×2), `clickSps` (+1% of spores/sec per tap), `global` (all production ×1.5), `glowRate`, `glowTime`. Effects are computed from the kinds you own, so a new upgrade of an existing kind needs no extra code.

Upgrade ids (`t{tier}u{step}`, `c0`–`c4`, `s0`–`s4`, `g0`–`g8`, `glow0`, `glow1`) are stored in saves. Don't rename or reuse them.

### State

One plain object holds the whole game. `newState(now)` creates it:

| Field | Meaning |
| --- | --- |
| `spores` | Current bank |
| `runEarned` / `lifetimeEarned` | Spores earned this run / ever |
| `seedEarned` | Spores earned since the last return to the Void; Seeds come from this. A separate counter, not `lifetimeEarned` minus an offset: at 1e25 lifetime spores, a float can't hold a few million more |
| `clicks`, `clickEarned`, `glowcaps`, `glowMissed` | Statistics |
| `runClicks` | Taps this run (reset on sporulate) |
| `lastGain` | Seeds received from the last sporulation |
| `burstStart`, `burstTaps` | Taps within the current one-second window (not restored from saves) |
| `lastDay`, `dayStreak` | Last day played (`Date.toDateString()`, local time) and consecutive days played |
| `forageDay`, `forageStreak` | Last day foraged (`Date.toDateString()`) and consecutive days foraged; `markDay` zeroes the streak once a day is missed |
| `glowSeasons`, `sporSeasons` | Bitmasks (bit = season index) of seasons with a glowcap caught / a sporulation, for the season feats |
| `runPlay` | `playTime` when this run started (older saves: when loaded), for *Full Circle* |
| `history`, `historyAt` | Base spores/sec sampled once a minute this run (last 240), for the Stats chart; `historyAt` is not restored |
| `runs` | Last 10 sporulations, oldest first: `{ sec, seeds }` (run length in seconds, Seeds gained) |
| `owned` | `{ [tierId]: count }` |
| `upgrades`, `mutations`, `achievements` | `{ [id]: true }` sets |
| `seeds` / `seedsTotal` / `prestiges` | Unspent Seeds / Seeds ever received / number of sporulations |
| `roots` | *Deep Roots* level (the repeatable mutation is not in `mutations`) |
| `voidSpores` / `voids` | Spores of the Void / returns to the Void |
| `voidStart`, `bestVoid`, `bareVoid` | Start of this Void cycle (epoch ms), fastest cycle in seconds (0 = none yet), whether a return to the Void happened with no Seed spent; for the Void feats |
| `cycleRuns`, `voidRuns` | Sporulations this Void cycle; last 10 Void cycles, oldest first: `{ sec, runs, seeds, gain }` (length, sporulations, Seeds earned, Spores of the Void gained) |
| `starSpores` / `starTotal` / `worlds` | Unspent Star Spores / earned ones / Panspermias |
| `stars`, `sky` | `{ [id]: true }` stars lit in the constellation; *Deep Sky* level |
| `worldStart`, `bestWorld`, `worldCycles`, `worldRuns` | Start of this world (epoch ms), fastest world in seconds (0 = none yet), returns to the Void in this world; last 10 worlds, oldest first: `{ sec, cycles, spores, gain }` |
| `world`, `choices` | Id of the current world (`earth` at first); the three ids on offer for the next one, drawn once per world by `worldChoices` |
| `mastered`, `bareMastery` | `{ [id]: true }` mastered worlds; whether one was mastered with no Void challenge reward, for *Hermit World*. Each trait and mastery bonus is a check on `world` or `mastered` where it applies (`tierRates`, `globalMult`, `clickValue`, `growth`, `seedMult`, `offlineEfficiency`, `glowDelayMs`) |
| `freeUnits` | Producers still free from an *Eruption* (`costOf` and `buyTier` count them); reset every run |
| `symbionts` | `{ [id]: level }`, the active ones only (level 0 once welcomed). Kept by `newRun`; `resetSymbionts` puts the levels back to 0 on a return to the Void or a Panspermia, and drops those there is no slot for any more. Each effect is a function of the level (`symbiontPrice`, `symbiontTaps`, `symbiontGlow`, `symbiontOffline`) used where it applies |
| `larder` | Spores auto-feed has set aside, already taken from `spores`. `feedSymbiont` spends them first. Kept by `newRun`, emptied by `resetSymbionts` |
| `auto` | `{ tiers: { [tierId]: true }, upgrades: boolean, feed: 0 \| 10 \| 25 \| 50 (% of income), sporulate: 'off' \| 'seeds' \| 'time', seedsX, minutes, void: 'off' \| 'spores' \| 'time', voidN, hours, star: 'off' \| 'stars' \| 'time', starN, worldHours }` automation settings. `autoUpgradeAt` (last upgrade autobuy) is not restored |
| `challenge` | Id of the active challenge or pair, `''` if none. A new run clears it if its scope is `run`, `goVoid` unless it's `world`, `newWorld` always; `startChallenge` sets it. Each handicap is an `inChallenge(s, id)` where it applies, true alone or in a pair (`click`, `autotapPerSec`, `globalMult`, `featBonus`, `tierLocked`, `mutationsBlocked`, `glowcapsBlocked`, `upgradeUnlocked`, `autoUnlocked`, `hasPerk`) |
| `challengesDone` | `{ [id]: tier }` highest tier completed (1 to 5) of each challenge, 1 for a pair or Panspermia challenge done; before v8, `true`. Kept through the Void, and through Panspermia with *Long Memory*; those of scope `world` always are. Each reward is a `rewardValue(s, id)` where it applies (`autotapPerSec`, `upgradeCost`, `globalMult`, `seedMult`, `featBonus`, `growth`, `voidProduction`), 0 if not unlocked |
| `records` | `{ [key]: { sec, at } }` fastest completion and when, by `recordKey(c, tier)`: `thin:3`, or `still+bare` for a pair. Never reset |
| `buffs` | Active glowcap effects: `{ kind: 'prod' \| 'click' \| 'discount' \| 'rift', mult, until, name }` (*Void Rift*'s `mult` is 1 + Spores of the Void when caught), `until` in epoch ms |
| `playTime` | Seconds of credited play, including offline time. The season comes from it |
| `startTime`, `runStart`, `lastSave` | Epoch ms timestamps |
| `hints` | `{ [id]: true }` first-time hints dismissed or no longer needed. `settleHints` marks them on every render; `restore` also marks the ones already showing when the save has no `hints` at all |
| `settings` | `{ notation: 'suffix' \| 'sci' \| 'eng', effects: boolean, sound: boolean, hints: boolean, skip: { sporulate, void, star }, upgrades: { bought: boolean, affordable: boolean, sort: 'price' \| 'producer' } }`. A `skip` entry is missing until the player picks; `skipsConfirm` has the default |
| `version` | Save format version (`SAVE_VERSION`) |

### Functions

Functions take the state as their first argument and mutate it in place. Anything time-dependent takes `now` (epoch ms) so tests can control time; anything random takes an `rng` function.

| Group | Functions |
| --- | --- |
| Lifecycle | `newState(now)`, `restore(data, now)` (sanitises a parsed save; returns `null` if it isn't one) |
| Derived values | `growth`, `seedBonus` (10% or 15% per unspent Seed), `featBonus` (1% or 2% per feat), `globalMult`, `tierUnitRate`, `baseSps` (no buffs), `sps` (with buffs), `clickValue`, `baseClickValue` (no buffs), `totalRate` (`sps` plus *Twitching Cap* taps), `autotapPerSec` (0, 2 or 4), `buffMult`, `prodBuff` (Bioluminescence × Void Rift) |
| Producers | `costOf(s, i, n)`, `maxAffordable(s, i)`, `buyTier(s, i, mode)` with mode `1 \| 10 \| 100 \| 'max'`, `tierVisible`, `tierLocked` (a `void` producer before the first Spore of the Void), `purchaseGain(s, i, n)` (base spores/sec added by buying n), `bestValueTier(s)` |
| Upgrades & mutations | `upgradeUnlocked`, `availableUpgrades`, `upgradeCost(s, u)` (halved during Bargain Bloom), `buyUpgrade(s, id)`, `mutationCost(s, m)`, `mutationOwned(s, m)`, `buyMutation(s, id)` |
| Time | `tapsBlocked` (*Hands Tied*), `tick(s, dt, now)`, `applyOffline(s, seconds)`, `offlineEfficiency(s)` (0.5 or 1, and more with Frozen), `offlineRate(s)`, `earn(s, x)`, `click(s, now)` |
| Seasons | `seasonIndex(s)`, `season(s)`, `seasonLeft(s)` (seconds of play until the next), `seasonBoosted(s, i)` (every 4th producer, from the season's index) |
| Daily forage | `forageReady(s, date)`, `forageGain(s)` (30 minutes of base production, at least 100), `forage(s, date)` (returns the gain, 0 if already done today), `expireForage(s, date)`, `forageBonus(s)` (production, 1% per streak day up to 30%) |
| Glowcaps | `glowDelayMs(s, rng)`, `collectGlowcap(s, now, rng)` (returns `{ msg, more }`: the message to show, and how many glowcaps should spawn right away) |
| Prestige | `seedsPending`, `nextSeedAt`, `prestige(s, now)`, `newRun(s, now)` (the run reset `prestige` does), `mutationRefund(s)`, `resetMutations(s, now)` (refunds every mutation, then sporulates; returns `{ refund, gain }`), `seedMult` |
| Symbionts | `symbiontsUnlocked`, `symbiontSlots`, `symbiontActive(s, id)`, `symbiontLevel(s, id)`, `canHost(s, id, out)`, `hostSymbiont(s, id, out)` (into a free slot, or in the place of `out`), `feedCost(s, id)`, `feedSymbiont(s, id)`, `feedFromLarder(s)`, `resetSymbionts(s)` |
| The Void | `voidUnlocked`, `voidPending`, `voidGain` (what a return gives: those pending plus one per Star Spore earned), `nextVoidAt` (Seeds needed this cycle for the next Spore of the Void), `voidMult(n)` (production from n Spores of the Void), `goVoid(s, now, challenge)` (records the cycle in `voidRuns`, keeps what the milestones keep; with a Void challenge id, starts the cycle in it even with nothing pending), `autoVoidDue(s, now)` (never during a challenge) |
| Panspermia | `starsUnlocked`, `starsPending`, `nextStarAt` (Spores of the Void needed), `panspermia(s, now, world)`, `worldChoices(s, rng)`, `autoWorld(s)`, `checkMastery(s)` (masters the current world at 8 Spores of the Void; returns it or `null`), `autoStarDue(s, now)`; `starCost`, `starLocked`, `buyStar(s, id)`, `starRefund`, `resetStars(s, now)`; `hasPerk(s, perk)` and `milestoneReached(s, m)` say whether a Void perk applies, from Spores of the Void or Star Spores |
| Challenges | `challengesUnlocked`, `pairsUnlocked`, `voidChallengesUnlocked`, `worldChallengesUnlocked`, `canStartChallenge(s, id)`, `startChallenge(s, id, now, world)` (sporulates, returns to the Void or leaves for a world into it; returns what was gained, or -1), `challengeTier`, `attemptTier(s, c)` (the tier a new try is for), `challengeGoal(s, c)`, `challengeProgress(s)`, `rewardValue(s, id, tier)` (pairs included), `abandonChallenge`, `checkChallenge(s, now)` (completes the active one if its goal is reached; returns `{ c, tier, sec, first, record }` or `null`) |
| Automation | `autoUnlocked(s, 'producers' \| 'upgrades' \| 'feed' \| 'sporulate' \| 'void')` (needs 1, 2, 2, 3 or 4 Spores of the Void, `AUTO_UNLOCK`), `stockLarder(s, gain)` (auto-feed's share of an income, from `tick`), `autoBuy(s, mode, now)` (symbionts from the larder, toggled producers in `mode`, then all upgrades every `UPGRADE_AUTO_MS`; returns whether it bought anything), `autoSporulateDue(s, now)` (never during a run challenge) |
| Feats | `checkAchievements(s)` (returns newly unlocked feats) |
| Guidance | `hintShown(s, hint)`, `settleHints(s, shown)`; `goals(s, now)` (each `{ kind, sec, have, need, … }`), `nextGoal(s, now)` (the soonest); `skipsConfirm(s, 'sporulate' \| 'void' \| 'star')`; `listUpgrades(s, filters)` |
| Stats | `sampleHistory(s, now)` (appends a `history` sample if a minute has passed) |
| Formatting | `fmt(n, decimals)`, `fmtTime(seconds)`, `setNotation('suffix' \| 'sci' \| 'eng')` |

A few behaviours worth knowing:

- **`tick` is exact across buff expiry and season changes.** It splits the interval wherever a buff ends or a season turns, so a long gap never applies a 30-second ×7 boost, or one season's ×2, to the whole span. `applyOffline` splits at season changes too.
- **`restore` trusts nothing.** Unknown ids are dropped, numbers must be finite and non-negative, and glowcap effects are rebuilt from their kind (fixed multiplier, duration capped, one per kind), so an edited save can't inject odd values.
- **`fmt` truncates, never rounds up**, with a tiny epsilon to absorb floating-point noise. So 0.8999999… shows as `0.9`, and 999,999.99 shows as `999.99 K` instead of `1000.00 K`.

## src/ui: the browser layer

The live state lives in `src/ui/state.js` as an exported `S` (an ES live binding: `setState` swaps it for every importer). Each panel module exports an `init…()` that builds its DOM and wires its events, called once from `src/main.js`, and a `render…()` called from `render.js`.

| File | Job |
| --- | --- |
| `state.js` | The live state `S` and `setState` |
| `dom.js`, `card.js`, `eta.js` | DOM helpers, the upgrade/mutation card, "time until affordable" |
| `modal.js`, `toast.js`, `sound.js`, `analytics.js` | The shared dialog, toasts and floaters, the WebAudio synth, GoatCounter events |
| `save.js` | localStorage save, backup slot, autosave, handing over to a newer tab |
| `colony.js`, `producers.js`, `upgrades.js`, `mutations.js`, `feats.js`, `stats.js`, `options.js` | One per panel or tab |
| `prestige.js`, `void.js` | Sporulate and Return to the Void: buttons, hints, confirmations; the auto-sporulate controls and `sporulate(auto)` |
| `panspermia.js` | Panspermia: button, confirmation, auto-Panspermia controls; the constellation in the Mutations tab |
| `worlds.js` | The world choice in the Panspermia dialog, the planets, mastery toasts |
| `challenges.js` | The challenge list (Challenges tab), the active challenge under the mushroom, completion toasts |
| `symbionts.js` | The Symbionts tab: feeding, welcoming, replacing, what each would change, auto-feed |
| `lang.js` | Picks the language (`sporeling-lang` in `localStorage`, else the browser's) and translates the static text of `index.html` on boot |
| `goal.js` | The *Next goal* box: the closest goal of `goals.js`, kept at least 3 seconds so two close ones don't flicker, and the jump to it |
| `hints.js` | First-time hints: the `.tip` buttons in `index.html` (`data-hint` is the id), and the dot on their tab |
| `glowcaps.js`, `keys.js`, `release-notes.js` | Glowcaps on screen, keyboard shortcuts, release notes |
| `tabs.js` | Tab switching, and when the Mutations, Challenges and Symbionts tabs appear |
| `offline.js` | Time away and the *Welcome back* dialog |
| `render.js` | `render()` (everything, skipping closed tabs) and `refreshAll()` (render with caches dropped) |
| `loop.js` | The game loop |

**Loop.** `setInterval(step, 100)` in `loop.js`. Each step:

1. Measures the real time since the last step (`dt`). If `dt` is over 300 seconds, the computer slept or the tab was frozen, so it's credited through `applyOffline` and a *Welcome back* dialog. Otherwise `tick` runs normally. Background tabs, which browsers throttle to about one step per minute, stay under that threshold and keep full speed.
2. Runs the autobuyers (`autoBuy`, in the producer buy amount picked in the UI) and auto-sporulates, auto-returns to the Void, then auto-Panspermias, if their rules are met.
3. Masters the current world (before auto-Panspermia), completes the active challenge if its goal is reached, then checks feats, with a toast for each (one for all of them when more than two unlock at once).
4. Spawns a glowcap if one is due (not while the tab is hidden or a dialog is open).
5. Autosaves every 10 seconds and updates the page title once a second.
6. Re-renders the page if it's visible.

When the tab becomes visible again, `step` also runs right away instead of waiting for the throttled interval, so the counter and any time-away gain show up at once.

**Layout.** `src/styles/layout.css` has three widths. From 1180px: colony, Growth and side panel, each scrolling on its own when the window is at least 600px tall. From 940px: the colony, and one panel picked by the tabs, Growth included. Below that: one panel, the tabs as a bottom bar, and the spore count in the sticky top bar. `data-view` on `<main>` (`growth` or `side`) says which panel the narrower layouts show. The 1180px breakpoint is also in `tabs.js`. Below 940px every control is at least 44px each way, and dialogs never outgrow the screen: their body scrolls, their buttons stay. `npm run e2e` checks both.

**Progressive disclosure.** The Sporulate box shows from 1% of the first Seed, the Mutations tab with the first Seed, the Challenges tab after the first sporulation, the Symbionts tab after ten, and the Void box once the Void unlocks. This is display only: no rule depends on it.

**Rendering.** Producer rows and mutation cards are created once and updated in place. `setText` and `setClass` only touch the DOM when a value actually changes. The upgrade list is rebuilt only when the set of available upgrades changes, and keyboard focus is put back on the same upgrade afterwards. Feats and stats render only while their tab is open.

**Saving.** The state is stored as JSON in `localStorage` under `sporeling-save-v1`: every 10 s, on `pagehide`, and when the tab is hidden. `sporeling-save-backup` holds a copy taken on boot and before an import, hard reset or backup restore; a main save that fails to load falls back to it. On boot the save goes through `Game.restore`, then `applyOffline` for the time since `lastSave`.

**Multiple tabs.** Each tab listens for the `storage` event. When another tab writes the save, this tab stops saving and shows *Open in another tab* with a Reload button. The newest tab always wins.

**Analytics.** `index.html` loads GoatCounter (sporeling.goatcounter.com), which counts page views without cookies. `track(name)` sends an event for each sporulation (`sporulate`), each return to the Void (`void`), each Panspermia (`panspermia`), each challenge completed (`challenge-<id>`) and each feat unlocked (`feat-<id>`), so the dashboard shows how far players get. It does nothing if the script is blocked or hasn't loaded. GoatCounter ignores `localhost`, so local play isn't counted.

**Dialogs.** One `<dialog>` element is reused through `modal(title, body, actions)`, which returns a promise resolving to the value of the button that closed it (`''` on Escape).

**Accessibility.**
- Everything is a real `<button>`.
- The buy-amount switch and the panel tabs use `aria-pressed`.
- Toasts are a polite live region (`role="status"`, `aria-atomic="false"` so only the new toast is read). Feats, glowcaps (appearing and caught), sporulation and Void results, and season changes all go through it.
- Every button has an accessible name that contains its visible text (the version button's is *Release notes, vX*).
- Colour is never the only cue: unaffordable prices are underlined as well as red, the best-value producer says so, owned cards and reached Void milestones carry text or a ✓. The production chart is a single line, described in its `aria-label`.
- <kbd>G</kbd> catches a glowcap.
- Focus is restored after list rebuilds, sporulating and catching a glowcap.
- Colours are tokens on `:root` with a light-theme override; `prefers-reduced-motion` disables animations.

## Save format

*Export save* produces `btoa(JSON.stringify(state))`: base64 of the state object described above. *Download save file* writes the same text to `sporeling-YYYY-MM-DD.sporeling`, and *Load save file* reads one back through the same path as *Import save*. *Import save* reverses that and passes the result through `restore`, rejecting anything that isn't an object with `owned` and a numeric `lifetimeEarned`. An imported save gets `lastSave = now`, so it doesn't grant offline progress.

If you change the state shape, keep `restore` able to read older saves: it starts from `newState` and copies over only the fields it recognises, so new fields get defaults automatically. When an existing field changes meaning, or a new field needs a value derived from old ones, bump `SAVE_VERSION` and add `MIGRATIONS[oldVersion]`: a function that takes the parsed save and returns it upgraded one version. `restore` runs the migrations in order before reading the fields. Saves without a `version` count as version 1.

## Tests

```sh
npm test        # or: node --test
```

The tests use only Node's built-in test runner and `assert`, and are instant. The balance simulation is not part of `npm test`, so CI and deploys skip it: run `npm run balance` (about four minutes) locally when you add or rebalance a game feature. Each file in `tests/` covers one file of `src/game/`, for example `format.test.js` the `fmt` edge cases and `state.test.js` how `restore` sanitises saves and migrates old ones.

`tests/balance.sim.js` (`npm run balance`) plays one simulated player from a fresh game through four worlds, using the greedy bot in `tests/bot.js`:

1. **Balance simulation**: a greedy bot that taps 3 times per second (set `TAPS=0` to test pure idle play) and always buys whatever minimises *time to afford + payback time*, counting its taps as income. It asserts that:
   - The first Seed arrives between 15 and 75 minutes.
   - A second run, after sporulating and buying *Spore Bank* and *Twitching Cap*, reaches the first run's total faster than the first run did.
2. **Later runs**: eight more runs (runs 3–10, 10-second steps) where the bot buys every mutation it can afford and sporulates once its Seeds would double. Each run must double its Seeds in more than a minute (no runaway) and less than 12 hours (no stall). Each run's time and Seeds are printed, so you can watch the late-game curve after changing numbers.
   Right when challenges unlock (after run 5), each challenge is played from a copy of that state and must complete in 10 minutes to 6 hours.
3. **The Void**: after run 10 the bot returns to the Void, turns on every autobuyer and auto-sporulate (Seeds ×1) as they unlock, and plays seven more Void cycles (to the 8th). The autobuyer buys ×1 after the bot's own pick each step. The bot fills its symbiont slots (Ants, Springtails, Beetles, then Roots) and weighs feeding them like any other purchase, by the income a level is worth. No cycle may take less than half its time with the rules of v0.10.0 (`BEFORE_SYMBIONTS`, measured with this same bot), and together they must be faster. Each cycle must take more than an hour (20 minutes from the 4th) and at most 10% longer than the one before (seasons shift where runs land) (the first: the climb from a fresh game to the end of run 10), so automation can't trivialise the Void.
   With 2 Spores of the Void, each Void challenge is played from a copy of that state and must complete in 1 to 12 hours.
4. **Panspermia**: the same player goes on to the first Star Spore, which must take 18 to 32 hours of play in all, then through three more worlds, lighting stars as they become affordable. Each world must take more than an hour and no longer than the one before.
5. **World traits**: from a copy of the first Panspermia, the bot plays each kind of world to 8 Spores of the Void, this time catching every glowcap (three seeded samples each). Each must stay within 30% of Earth's time.

`tests/challenges.sim.js` (also `npm run balance`) plays the same player through nine worlds, taking every challenge tier and pair as soon as it takes no more than 3 times the run, Void cycle or world it replaces (played from a copy; the time isn't counted). Everything must come within reach, both Panspermia challenges as soon as they unlock, and no Void cycle may take less than half its time with one tier per challenge (`BEFORE_TIERS`).

### End-to-end checks

`npm run e2e` (about 15 seconds, local only) drives a headless Chrome with `tests/browser.js`, which needs nothing but Node and Chrome (`CHROME=/path/to/chrome` if it isn't found). `tests/e2e.js` plays a new colony, does the three resets with and without their dialogs, welcomes, feeds and replaces symbionts, plays a challenge tier, a pair and a Panspermia challenge, uses the upgrade filters, then opens every tab and the longest dialogs at five sizes from 320×568 to 1280×800, in English and French: nothing may scroll sideways, leave the screen, be too small to press or log an error. Run it after changing the page.

Run the balance simulation after any change to numbers in `src/game/`.

## Common changes

- **Rebalance a producer or upgrade.** Edit its numbers in `TIERS`, `TIER_STEPS` or the upgrade lists in `src/game/tiers.js` and `src/game/upgrades.js`, then run `npm run balance`.
- **Add a producer.** Append to `TIERS` with a new `id`. It automatically gets nine producer upgrades, a synergy, five feats and a row in the UI. Add scenery as a `<g class="scene" data-tier="id">` in `index.html` if you like.
- **Add an upgrade.** Push to `UPGRADES` with a new, unique `id` and an existing `kind`. A new kind also needs its effect added to the relevant derived-value function.
- **Add a mutation.** Append to `MUTATIONS` in `src/game/mutations.js`, then check `s.mutations.<id>` wherever its effect applies.
- **Add a challenge.** Append to `CHALLENGES` in `src/game/challenge-list.js` with the `scope` it lasts, then check `inChallenge(s, '<id>')` where its handicap applies and use `rewardValue(s, '<id>')` where its reward does. It gets its card, tiers, records, feats and, for a run challenge, pairs. `npm run balance` times it.
- **Add a symbiont.** Append to `SYMBIONTS` in `src/game/symbionts.js` with a function of its level for the effect, use that where it applies, add it to `changes` in `src/ui/symbionts.js`, and add scenery as a `<g class="symbiont-scene" data-symbiont="id">` in `index.html`. It gets two feats.
- **Add a world.** Append to `WORLDS` in `src/game/worlds.js`, check `s.world === '<id>'` where its trait applies and `s.mastered.<id>` where its bonus does, and add its glowcap to `WORLD_EFFECTS` in `src/game/glowcaps.js`. `npm run balance` compares it to Earth.
- **Add a hint.** Add it to `HINTS` in `src/game/hints.js`, and a `<button class="tip" data-hint="id" hidden>` with its sentence in `index.html`.
- **Add a feat.** Call `ach(id, name, desc, test, hidden?, progress?)` in `src/game/achievements.js`. The first letter of its id picks its group in the Feats tab (`FEAT_GROUPS` in `src/ui/feats.js`).
- **Translate a new string.** Wrap the English in `t('…', { vars })` (`tn` for singular/plural), or for a data table call `localize(LIST, 'field', …)` so the field translates on read. Static text in `index.html` is translated on boot as is. Add the French to `src/game/lang/fr.js`: `npm test` (tests/i18n.test.js) lists every key it can't find there and checks the `{placeholders}` match. Keys must be literals for the test to see them.
- **Add a language.** Add a table under `src/game/lang/`, register it in `TABLES` and `LANGS` in `src/game/i18n.js`, and extend the test to check it.
- **Release a version.** Add an entry at the top of `src/game/releases.js` (semver, ISO date, one line per change), merge `develop` into `main`, then `git tag vX.Y.Z && git push origin main vX.Y.Z`. Only that tag push deploys: `.github/workflows/deploy.yml` runs the tests, refuses a tag that doesn't match the newest `releases.js` version, and publishes to GitHub Pages. The top bar shows `VERSION`; clicking it opens the release notes. `src/ui/release-notes.js` remembers the last version a player saw (`sporeling-seen-version` in `localStorage`) and shows a toast when it changes; first-time players get no toast.

Saves only store ids, so additions are backward compatible. Removing or renaming an id silently drops it from existing saves.
