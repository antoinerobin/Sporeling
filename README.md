# 🍄 Sporeling

**An idle game about growing a fungal colony, playable in your browser.**

▶️ **Play now: https://antoinerobin.github.io/Sporeling/**

Tap the mushroom, spread hyphae across the forest floor, and grow from a single thread of fungus into a spore cloud drifting between stars. When growth slows, *sporulate*: release your colony into the wind, keep the Seeds it leaves behind, and start again stronger.

No install, no account, no ads, no tracking. Plain HTML, CSS and JavaScript with zero dependencies and no build step.

## Features

- **13 producers**, from a humble Hypha to the Spore Singularity, with buy ×1 / ×10 / ×100 / Max.
- **119 upgrades**: producer milestones, producer synergies, stronger taps, taps that scale with your production, colony-wide boosts.
- **Glowcaps**: glowing mushrooms that pop up at random. Catch one for a production frenzy, a windfall of spores, or a tap storm.
- **Prestige (Sporulate)**: reset for Seeds, each worth +10% production, or spend them on 13 permanent **Mutations**, one of which levels forever.
- **The Void**, a second prestige layer: once Seeds stop scaling, trade Seeds and mutations for Spores of the Void, which double production and boost Seed gains for good.
- **65 feats** (achievements) plus 9 hidden ones, each +1% production (+2% with a late mutation), kept forever.
- **Offline progress**: your colony keeps growing while you're away.
- **Autosave** in your browser, plus export/import of your save as text.
- Light and dark themes, phone layout, keyboard play, reduced-motion support.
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

Clone the repo and open `index.html` in a browser. That's it.

```sh
git clone https://github.com/antoinerobin/Sporeling.git
cd Sporeling
open index.html        # macOS; or double-click the file
```

If you prefer serving it over HTTP:

```sh
python3 -m http.server 8000   # then visit http://localhost:8000
```

Saves are stored per site, so progress on the live site and on a local copy are separate.

## Tests and balance check

The game rules live in `game.js`, which also loads in Node. `test.cjs` checks the core math and runs a simulated player through the early game:

```sh
node test.cjs
```

```
invariants ok
run 1: 1M at 12m 37s, first Seed at 21m 36s
run 1: 10 Seeds at 1h 18m, 22 achievements
run 2 (6 seeds unspent): reached run-1 total in 45m 59s
balance ok
```

It fails if the first Seed takes less than 15 or more than 75 minutes, or if a second run isn't faster than the first. See [docs/architecture.md](docs/architecture.md#tests) for details.

## Project layout

| File | What it does |
| --- | --- |
| `index.html` | Page structure |
| `style.css` | Styles, light/dark themes, responsive layout |
| `releases.js` | Release notes shown in the game; the newest entry sets the version |
| `game.js` | Game rules and data. No DOM access; also usable from Node |
| `ui.js` | Rendering, input, saving, glowcaps, dialogs |
| `test.cjs` | Invariant checks and balance simulation |
| `docs/` | [Gameplay reference](docs/gameplay.md) and [architecture notes](docs/architecture.md) |

## Branches, versions and deployment

- `develop` is where work happens. `main` holds released code.
- Versions follow [semver](https://semver.org/) (`major.minor.patch`). Release notes live in [`releases.js`](releases.js); its newest entry is the version the game shows.
- The site on GitHub Pages is only updated when a release tag is pushed. Pushing to `main` or `develop` deploys nothing.

To release:

1. On `develop`, add an entry at the top of `releases.js`.
2. Merge `develop` into `main`.
3. Tag and push: `git tag v0.0.2 && git push origin main v0.0.2`.

The tag triggers [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which runs the tests, checks that the tag matches the version in `releases.js`, and publishes. Players who already have a save get a toast pointing to the new release notes.

## License

[MIT](LICENSE)
