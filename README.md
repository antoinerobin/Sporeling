# 🍄 Sporeling

**An idle game about growing a fungal colony, playable in your browser.**

▶️ **Play now: https://antoinerobin.github.io/Sporeling/**

Tap the mushroom, spread hyphae across the forest floor, and grow from a single thread of fungus into a spore cloud drifting between stars. When growth slows, *sporulate*: release your colony into the wind, keep the Seeds it leaves behind, and start again stronger.

No install, no account, no ads, no tracking. Plain HTML, CSS and JavaScript modules with zero dependencies and no build step.

## Features

- **16 producers**, from a humble Hypha to the Mother Spore that only grows deep into the Void, with buy ×1 / ×10 / ×100 / Max.
- **177 upgrades**: producer milestones, producer synergies, stronger taps, taps that scale with your production, colony-wide boosts.
- **Glowcaps**: glowing mushrooms that pop up at random. Catch one for a production frenzy, a windfall of spores, or a tap storm.
- **Seasons**: every 15 minutes the forest turns, doubling a different set of producers and favouring a different glowcap.
- **Daily forage**: once a day, a bonus of 30 minutes of production. Come back on consecutive days for up to +30% production.
- **Prestige (Sporulate)**: reset for Seeds, each worth +10% production, or spend them on 13 permanent **Mutations**, one of which levels forever.
- **The Void**, a second prestige layer: once Seeds stop scaling, trade Seeds and mutations for Spores of the Void, which double production and boost Seed gains for good, and unlock permanent milestones: autobuyers for producers and upgrades, auto-feed for symbionts, auto-sporulate, auto-return, a head start on every run, and mutations kept through the Void.
- **Panspermia**, a third prestige layer: leave for a new world, and trade the Void's gifts for Star Spores and a permanent constellation.
- **5 worlds**: each Panspermia offers three, with their own trait, glowcap and sky. Master one for a bonus everywhere.
- **4 symbionts**: partner organisms to feed with spores, for cheaper producers, stronger taps, more glowcaps or better offline gains. Pick two at first, up to four.
- **3 challenges**: runs with a handicap (no tapping, no upgrades, half production) that each unlock a mutation Seeds can't buy. Five tiers each, and three pairs to play at once.
- **3 Void challenges**: whole Void cycles with a handicap (no mutations, only 7 producers, no glowcaps) for stronger rewards, with five tiers each too.
- **2 Panspermia challenges**: whole worlds without automation, or without the Void's perks, for a star Star Spores can't buy.
- **154 feats** (achievements) plus 13 hidden ones, each +1% production (+2% with a late mutation), kept forever.
- **Offline progress**: your colony keeps growing while you're away.
- **Autosave** in your browser, plus export/import of your save as text or as a `.sporeling` file.
- **English and French**, picked from your browser's language; switch in *Options*.
- **Next goal and hints**: always see what is closest, and get one sentence about each new thing the first time it appears.
- Light and dark themes, phone layout, keyboard play, screen reader announcements, reduced-motion support.
- **Release notes** in the game: click the version number next to the title.

## How to play

1. **Tap the mushroom** to collect your first spores.
2. **Buy producers** in the *Growth* column. They generate spores every second, even while you're not tapping.
3. **Buy upgrades** as they appear in the *Upgrades* tab. A badge shows how many you can afford.
4. **Catch glowcaps** when they appear (click them, or press <kbd>G</kbd>).
5. When **Sporulate** lights up, you can reset for Seeds. More lifetime spores mean more Seeds, so waiting a bit longer often pays off.
6. Spend Seeds in the **Mutations** tab, or keep them for their production bonus. Each mutation you can afford shows how your production would change if you bought it, including the bonus lost from the Seeds you spend.

The full rules, formulas and numbers are in [docs/gameplay.md](docs/gameplay.md).

## Run it locally

Clone the repo and serve the folder over HTTP (browsers don't load JavaScript modules from a file opened directly):

```sh
git clone https://github.com/antoinerobin/Sporeling.git
cd Sporeling
npm start     # runs python3 -m http.server 8000; then visit http://localhost:8000
```

Any static file server works.

Saves are stored per site, so progress on the live site and on a local copy are separate.

## Tests and balance check

The game rules live in `src/game/`, which also loads in Node. The tests in `tests/` check the core math (CI runs these before each deploy):

```sh
npm test
```

The balance check plays a simulated player from a fresh game through four worlds. It is slow, so it runs only locally, when you add or rebalance a game feature:

```sh
npm run balance
```

```
run 1: 1M at 10m 23s, first Seed at 17m 48s
run 1: 10 Seeds at 53m 41s, 20 achievements
run 2 (6 seeds unspent): reached run-1 total in 30m 51s
run 3: 12 → 24 Seeds in 1h 23m, 4 mutations, Deep Roots 0
…
void cycle 2: 14 runs, 4h 21m to 10459 Seeds (previous: 9h 9m, before symbionts: 4h 42m), symbionts {"ants":9,"springtail":8}
…
world 1: 10 Spores of the Void in 18h 11m, constellation empty
…
world 4: 19 Spores of the Void in 1h 18m, constellation cradle ebb
✔ balance: first runs, later runs, the Void and Panspermia
```

It fails if the first Seed takes less than 15 or more than 75 minutes, if a second run isn't faster than the first, if a later run stalls or runs away, if a challenge is trivial or a wall, if one of the first eight Void cycles or four worlds is trivial or slower than the one before, if symbionts or challenge tiers more than halve a Void cycle, if a challenge tier or a pair stays out of reach, or if a kind of world is more than 30% faster or slower than Earth. See [docs/architecture.md](docs/architecture.md#tests) for details.

After changing the page, the end-to-end check plays it in a headless Chrome, at phone, tablet and desktop sizes:

```sh
npm run e2e
```

## Project layout

| Path | What it holds |
| --- | --- |
| `index.html` | Page structure |
| `src/main.js` | Boot: loads the save, sets up the page, starts the game loop |
| `src/game/` | Game rules and data, one file per topic. No DOM access; also usable from Node |
| `src/game/releases.js` | Release notes shown in the game; the newest entry sets the version |
| `src/ui/` | Rendering, input, saving, glowcaps, dialogs, one file per panel or concern |
| `src/styles/` | Styles, light/dark themes, responsive layout, one file per part of the page |
| `tests/` | Unit tests, the balance simulation and the end-to-end check |
| `docs/` | [Gameplay reference](docs/gameplay.md) and [architecture notes](docs/architecture.md) |

## Branches, versions and deployment

- `develop` is where work happens. `main` holds released code.
- Versions follow [semver](https://semver.org/) (`major.minor.patch`). Release notes live in [`src/game/releases.js`](src/game/releases.js); its newest entry is the version the game shows.
- The site on GitHub Pages is only updated when a release tag is pushed. Pushing to `main` or `develop` deploys nothing.

To release:

1. On `develop`, add an entry at the top of `src/game/releases.js`.
2. Merge `develop` into `main`.
3. Tag and push: `git tag v0.0.2 && git push origin main v0.0.2`.

The tag triggers [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which runs the tests, checks that the tag matches the version in `src/game/releases.js`, and publishes. Players who already have a save get a toast pointing to the new release notes.

## License

[MIT](LICENSE)
