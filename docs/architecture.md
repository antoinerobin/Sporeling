# Architecture

Sporeling is a static site: five files loaded directly by the browser, with no framework, bundler or dependency. This page explains how they fit together, for anyone who wants to change the game.

- [Overview](#overview)
- [game.js: rules and data](#gamejs-rules-and-data)
- [ui.js: the browser layer](#uijs-the-browser-layer)
- [Save format](#save-format)
- [Tests](#tests)
- [Common changes](#common-changes)

## Overview

```
index.html ──loads──▶ releases.js (window.RELEASES: release notes, read by game.js)
           ──loads──▶ game.js  (window.Game: data + pure-ish rule functions, no DOM)
           ──loads──▶ ui.js    (reads/writes one state object through Game, renders the DOM)
           ──links──▶ style.css
test.cjs   ──require──▶ game.js  (same file, run in Node)
```

Game rules live in `game.js`, and `ui.js` gets prices and production by calling `Game` functions. That split is what makes the rules testable in Node.

One exception: a few displayed values are copied into `ui.js`. These are the Seed bonus (10%, or 15% with *Spore Vigor*) in the prestige text and dialog, the 50% offline rate in the *Welcome back* dialog, and the *Twitching Cap* taps added to the "per second" figure. Update them too if you change those rules.

## game.js: rules and data

The file is a single IIFE. In a browser it sets `window.Game`; in Node it sets `module.exports`.

### Data tables

| Export | Contents |
| --- | --- |
| `TIERS` | The 13 producers: `id`, `name`, `icon`, base `cost`, base `rate`, `flavor` text |
| `UPGRADES` / `UPGRADE_BY_ID` | All 119 upgrades: `id`, `kind`, `cost`, `name`, `desc`; producer upgrades also have `tier` and `need`, synergies `tier` and `src` |
| `MUTATIONS` | The 13 mutations: `id`, `name`, `cost` (in Seeds), `desc`; *Deep Roots* has `repeatable: true` |
| `ACHIEVEMENTS` | The 74 feats (9 of them hidden): `id`, `name`, `desc`, `test(state)`, `hidden` |
| `SEED_BASE`, `SEED_EXP` | Seed formula constants (20 M and 0.3) |
| `AUTOTAP_PER_SEC` | Taps per second from *Twitching Cap* (2) |
| `RELEASES`, `VERSION` | Release notes from `releases.js`, newest first (`version`, `date`, `notes`); `VERSION` is the first entry's version |

Upgrade `kind` is one of `tier`, `synergy` (+1% to `tier` per `src` producer owned), `click` (tap ×2), `clickSps` (+1% of spores/sec per tap), `global` (all production ×1.5), `glowRate`, `glowTime`. Effects are computed from the kinds you own, so a new upgrade of an existing kind needs no extra code.

Upgrade ids (`t{tier}u{step}`, `c0`–`c4`, `s0`–`s4`, `g0`–`g6`, `glow0`, `glow1`) are stored in saves. Don't rename or reuse them.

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
| `history`, `historyAt` | Base spores/sec sampled once a minute this run (last 240), for the Stats chart; `historyAt` is not restored |
| `runs` | Last 10 sporulations, oldest first: `{ sec, seeds }` (run length in seconds, Seeds gained) |
| `owned` | `{ [tierId]: count }` |
| `upgrades`, `mutations`, `achievements` | `{ [id]: true }` sets |
| `seeds` / `seedsTotal` / `prestiges` | Unspent Seeds / Seeds ever received / number of sporulations |
| `roots` | *Deep Roots* level (the repeatable mutation is not in `mutations`) |
| `voidSpores` / `voids` | Spores of the Void / returns to the Void |
| `buffs` | Active glowcap effects: `{ kind: 'prod' \| 'click' \| 'discount', mult, until, name }`, `until` in epoch ms |
| `playTime` | Seconds of credited play, including offline time |
| `startTime`, `runStart`, `lastSave` | Epoch ms timestamps |
| `settings` | `{ notation: 'suffix' \| 'sci', effects: boolean, sound: boolean }` |
| `version` | Save format version (`SAVE_VERSION`) |

### Functions

Functions take the state as their first argument and mutate it in place. Anything time-dependent takes `now` (epoch ms) so tests can control time; anything random takes an `rng` function.

| Group | Functions |
| --- | --- |
| Lifecycle | `newState(now)`, `restore(data, now)` (sanitises a parsed save; returns `null` if it isn't one) |
| Derived values | `growth`, `featBonus` (1% or 2% per feat), `globalMult`, `tierUnitRate`, `baseSps` (no buffs), `sps` (with buffs), `clickValue`, `buffMult` |
| Producers | `costOf(s, i, n)`, `maxAffordable(s, i)`, `buyTier(s, i, mode)` with mode `1 \| 10 \| 100 \| 'max'`, `tierVisible`, `purchaseGain(s, i, n)` (base spores/sec added by buying n), `bestValueTier(s)` |
| Upgrades & mutations | `upgradeUnlocked`, `availableUpgrades`, `upgradeCost(s, u)` (halved during Bargain Bloom), `buyUpgrade(s, id)`, `mutationCost(s, m)`, `mutationOwned(s, m)`, `buyMutation(s, id)` |
| Time | `tick(s, dt, now)`, `applyOffline(s, seconds)`, `earn(s, x)`, `click(s, now)` |
| Glowcaps | `glowDelayMs(s, rng)`, `collectGlowcap(s, now, rng)` (returns `{ msg, chain }`: the message to show, and whether another glowcap should spawn right away) |
| Prestige | `seedsPending`, `nextSeedAt`, `prestige(s, now)`, `newRun(s, now)` (the run reset `prestige` does), `mutationRefund(s)`, `resetMutations(s, now)` (refunds every mutation, then sporulates; returns `{ refund, gain }`), `seedMult` |
| The Void | `voidUnlocked`, `voidPending`, `nextVoidAt` (Seeds needed this cycle for the next Spore of the Void), `goVoid(s, now)` |
| Feats | `checkAchievements(s)` (returns newly unlocked feats) |
| Stats | `sampleHistory(s, now)` (appends a `history` sample if a minute has passed) |
| Formatting | `fmt(n, decimals)`, `fmtTime(seconds)`, `setNotation('suffix' \| 'sci')` |

A few behaviours worth knowing:

- **`tick` is exact across buff expiry.** It splits the interval wherever a buff ends, so a long gap never applies a 30-second ×7 boost to the whole span.
- **`restore` trusts nothing.** Unknown ids are dropped, numbers must be finite and non-negative, and glowcap effects are rebuilt from their kind (fixed multiplier, duration capped, one per kind), so an edited save can't inject odd values.
- **`fmt` truncates, never rounds up**, with a tiny epsilon to absorb floating-point noise. So 0.8999999… shows as `0.9`, and 999,999.99 shows as `999.99 K` instead of `1000.00 K`.

## ui.js: the browser layer

Also a single IIFE, holding the live state in a private variable `S`.

**Loop.** `setInterval(step, 100)`. Each step:

1. Measures the real time since the last step (`dt`). If `dt` is over 300 seconds, the computer slept or the tab was frozen, so it's credited through `applyOffline` and a *Welcome back* dialog. Otherwise `tick` runs normally. Background tabs, which browsers throttle to about one step per minute, stay under that threshold and keep full speed.
2. Checks feats and shows a toast for each new one.
3. Spawns a glowcap if one is due (not while the tab is hidden or a dialog is open).
4. Autosaves every 10 seconds and updates the page title once a second.
5. Re-renders the page if it's visible.

When the tab becomes visible again, `step` also runs right away instead of waiting for the throttled interval, so the counter and any time-away gain show up at once.

**Rendering.** Producer rows and mutation cards are created once and updated in place. `setText` and `setClass` only touch the DOM when a value actually changes. The upgrade list is rebuilt only when the set of available upgrades changes, and keyboard focus is put back on the same upgrade afterwards. Feats and stats render only while their tab is open.

**Saving.** The state is stored as JSON in `localStorage` under `sporeling-save-v1`: every 10 s, on `pagehide`, and when the tab is hidden. `sporeling-save-backup` holds a copy taken on boot and before an import, hard reset or backup restore; a main save that fails to load falls back to it. On boot the save goes through `Game.restore`, then `applyOffline` for the time since `lastSave`.

**Multiple tabs.** Each tab listens for the `storage` event. When another tab writes the save, this tab stops saving and shows *Open in another tab* with a Reload button. The newest tab always wins.

**Analytics.** `index.html` loads GoatCounter (sporeling.goatcounter.com), which counts page views without cookies. `track(name)` sends an event for each sporulation (`sporulate`), each return to the Void (`void`) and each feat unlocked (`feat-<id>`), so the dashboard shows how far players get. It does nothing if the script is blocked or hasn't loaded. GoatCounter ignores `localhost`, so local play isn't counted.

**Dialogs.** One `<dialog>` element is reused through `modal(title, body, actions)`, which returns a promise resolving to the value of the button that closed it (`''` on Escape).

**Accessibility.**
- Everything is a real `<button>`.
- The buy-amount switch and the panel tabs use `aria-pressed`.
- Toasts are a polite live region (`role="status"`), and glowcaps announce themselves through it.
- <kbd>G</kbd> catches a glowcap.
- Focus is restored after list rebuilds, sporulating and catching a glowcap.
- Colours are tokens on `:root` with a light-theme override; `prefers-reduced-motion` disables animations.

## Save format

*Export save* produces `btoa(JSON.stringify(state))`: base64 of the state object described above. *Import save* reverses that and passes the result through `Game.restore`, rejecting anything that isn't an object with `owned` and a numeric `lifetimeEarned`. An imported save gets `lastSave = now`, so it doesn't grant offline progress.

If you change the state shape, keep `restore` able to read older saves: it starts from `newState` and copies over only the fields it recognises, so new fields get defaults automatically. When an existing field changes meaning, or a new field needs a value derived from old ones, bump `SAVE_VERSION` and add `MIGRATIONS[oldVersion]`: a function that takes the parsed save and returns it upgraded one version. `restore` runs the migrations in order before reading the fields. Saves without a `version` count as version 1.

## Tests

```sh
node test.cjs
```

`test.cjs` uses only Node's built-in `assert` and takes about 25 seconds. It has four main parts, followed by unit checks for individual features:

1. **Invariants**:
   - `costOf` / `maxAffordable` exactness and buying with Max.
   - `fmt` edge cases.
   - `restore` rejecting garbage and sanitising bad fields and buffs.
   - The Seed formula and `nextSeedAt`.
   - Offline gains and the 30-second minimum.
   - Glowcap effects extending rather than stacking.
   - `tick` integrating exactly across a buff ending.
2. **Balance simulation**: a greedy bot that taps 3 times per second (set `TAPS=0` to test pure idle play) and always buys whatever minimises *time to afford + payback time*. It asserts that:
   - The first Seed arrives between 15 and 75 minutes.
   - A second run, after sporulating and buying *Spore Bank* and *Twitching Cap*, reaches the first run's total faster than the first run did.
3. **Later runs**: eight more runs (runs 3–10, 10-second steps) where the bot buys every mutation it can afford and sporulates once its Seeds would double. Each run must double its Seeds in more than a minute (no runaway) and less than 12 hours (no stall). Each run's time and Seeds are printed, so you can watch the late-game curve after changing numbers.
4. **The Void**: after run 10 the bot returns to the Void, then plays the same way until the next Spore of the Void is pending. That cycle must be faster than the climb from a fresh game to the end of run 10, but take more than a tenth of it.

Re-run it after any change to numbers in `game.js`.

## Common changes

- **Rebalance a producer or upgrade.** Edit its numbers in `TIERS`, `TIER_STEPS` or the upgrade lists at the top of `game.js`, then run `node test.cjs`.
- **Add a producer.** Append to `TIERS` with a new `id`. It automatically gets seven producer upgrades, three feats and a row in the UI.
- **Add an upgrade.** Push to `UPGRADES` with a new, unique `id` and an existing `kind`. A new kind also needs its effect added to the relevant derived-value function.
- **Add a mutation.** Append to `MUTATIONS`, then check `s.mutations.<id>` wherever its effect applies.
- **Add a feat.** Call `ach(id, name, desc, test, hidden?)` in `game.js`.
- **Release a version.** Add an entry at the top of `releases.js` (semver, ISO date, one line per change), merge `develop` into `main`, then `git tag vX.Y.Z && git push origin main vX.Y.Z`. Only that tag push deploys: `.github/workflows/deploy.yml` runs the tests, refuses a tag that doesn't match the newest `releases.js` version, and publishes to GitHub Pages. The top bar shows `VERSION`; clicking it opens the release notes. `ui.js` remembers the last version a player saw (`sporeling-seen-version` in `localStorage`) and shows a toast when it changes; first-time players get no toast.

Saves only store ids, so additions are backward compatible. Removing or renaming an id silently drops it from existing saves.
