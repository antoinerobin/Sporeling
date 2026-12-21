# Improvement ideas

A backlog of possible changes, not a plan. Each idea says why it's worth doing and roughly what it touches. Remove an idea once it ships or is rejected.

Effort: **S** = a few lines in `game.js`/`ui.js`, **M** = new state or a new UI section, **L** = a new system.

## Quality of life

| Idea | Why | Effort |
|---|---|---|
| **Buy all upgrades** button | Late in a run the Upgrades tab is a wall of cheap buttons to click one by one. Buy cheapest-first until nothing is affordable. | S |
| **Time-to-afford** on producers and upgrades | "Can't afford" says nothing about whether to wait 5s or 5h. Show `(cost - spores) / sps` next to locked buttons. | S |
| **Best-value hint** | Highlight the producer with the best production gained per spore spent. Helps new players without spelling out the meta. | S |
| **Seed preview over time** | Show "+N Seeds in ~X min" next to Sporulate, so players know whether waiting pays off. `nextSeedAt` already exists. | S |
| **Hotkeys for buy modes** | `1`/`2`/`3`/`4` for ×1/×10/×100/Max, numbers on producers. The game is already keyboard-playable. | S |
| **Offline summary details** | The welcome-back modal could also list feats unlocked and Seeds now pending. | S |

## Content

| Idea | Why | Effort |
|---|---|---|
| **More producers past Cosmic Spore** | The last producer costs 1.4e11, but feats go up to 1e21 and global upgrades to 5e16. Late runs have nothing new to buy. The tier list already generates upgrades and feats automatically. | S |
| **Producer synergies** | Upgrades like "Hyphae +1% per Fairy Ring". They make old producers matter late and add choices to the upgrade list. New upgrade `kind` in `tierUnitRate`. | M |
| **More mutations** | Only 8, and the last costs 100 Seeds. Players with hundreds of Seeds have nothing to spend them on. Ideas: more glowcap effects, keeping one producer tier on sporulate, offline cap ×2. | S–M |
| **New glowcap effects** | Three outcomes today. Add rare ones: "free producers", "upgrade discount", "chain": another glowcap right away. | S |
| **Challenge runs** | Sporulate into a run with a handicap (no tapping, no upgrades, ×0.5 production) for a permanent reward on completion. *Hands Off* already tests the "no tapping" idea. | L |
| **Second prestige layer** | Once Seeds stop scaling, reset Seeds and mutations for a rarer currency ("Spores of the Void"). Only worth it after the content above is exhausted. | L |
| **More hidden feats** | Cheap and fun: buy exactly 1 of every producer, play 7 days in a row, sporulate with exactly 1 Seed pending, tap 10× in one second. | S |

## Presentation

| Idea | Why | Effort |
|---|---|---|
| **Colony visual that grows** | The mushroom looks the same at 10 spores and 1e15. Add scenery layers as tiers are owned (threads, caps, rings, stars). | M |
| **Production chart in Stats** | Sample `sps` every minute for the current run. A small inline SVG line, no library. | M |
| **Sound** | Optional, off by default: tap pop, glowcap chime, feat jingle. WebAudio, no files. | M |
| **Feat categories** | 58 feats in one grid. Group them (Spores, Taps, Producers, …) with per-group counts. | S |

## Platform

| Idea | Why | Effort |
|---|---|---|
| **Installable PWA** | Manifest + a small service worker so it works offline and installs on phones. Fits the "no install, no build" spirit. | M |
| **Save backup slot** | Keep the previous save in a second `localStorage` key, restored from Options. Protects against a bad import or a corrupted write. | S |
| **Tab title notification** | Show "✨ Glowcap!" in the title while one is out, so background-tab players notice. | S |

## Balance and tech

| Idea | Why | Effort |
|---|---|---|
| **Simulate later runs in `test.cjs`** | The balance test covers runs 1–2. Add a 10-run simulation to catch late-game runaway or stall (e.g. after more producers or mutations). | S |
| **Save versioning** | `state.version` is always 1. Bump it and add a small migration step when fields change meaning, instead of ad-hoc fallbacks like the one for `runClicks`. | S |
