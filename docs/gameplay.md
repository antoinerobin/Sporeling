# Gameplay reference

Everything here is taken from the rules in `src/game/`. Numbers use the in-game notation: K = thousand, M = million, B = billion, T = trillion, Qa = quadrillion, Qi = quintillion, Sx = sextillion.

- [Getting started](#getting-started)
- [Spores and tapping](#spores-and-tapping)
- [Producers](#producers)
- [Upgrades](#upgrades)
- [Glowcaps](#glowcaps)
- [Seasons](#seasons)
- [Daily forage](#daily-forage)
- [Sporulating and Seeds](#sporulating-and-seeds)
- [Mutations](#mutations)
- [Symbionts](#symbionts)
- [The Void](#the-void)
- [Panspermia](#panspermia)
- [Automation](#automation)
- [Challenges](#challenges)
- [Feats](#feats)
- [Production formula](#production-formula)
- [Offline progress](#offline-progress)
- [Saving](#saving)
- [Controls](#controls)

## Getting started

**Hints.** The first time something appears (producers, upgrades, Sporulate, mutations, challenges, symbionts, the Void, Panspermia), a one-sentence hint sits next to it. It goes away when you click it or use the thing, and never comes back. A tab with a hint inside has a yellow dot. *Options → Show hints* turns them all off, or back on. A save from before hints existed starts with those for what it already has marked as seen.

**Next goal.** The box under the spore count shows the goal you would reach soonest at your current production, with your progress and the time left. Click it to jump to where it happens. It picks between:

- the next producer you don't own;
- the next feat paid in spores: owning N of a producer you have, or lifetime spores;
- the Seeds for the cheapest mutation that sporulating now wouldn't pay for;
- the next Void milestone, once the Void is unlocked;
- the next Star Spore, once Panspermia is unlocked.

For the last three, the time is how long the current run would need to earn enough by itself. Sporulating on the way usually makes it shorter.

## Spores and tapping

Spores are the only currency. You get them by tapping the mushroom and from producers.

A tap is worth `2^(tap power upgrades)` spores, plus 1% of your current spores per second for each "+1% of your spores/sec" upgrade. Holding <kbd>Enter</kbd> or <kbd>Space</kbd> on the mushroom only counts once; key repeat is ignored.

The scenery around the mushroom grows as you own producers: puffballs, a small toadstool, threads of mycelium, a fairy ring, a grove of tall mushrooms, stars for *Cosmic Spore* and a halo for *Spore Singularity*, an eclipse for *Eclipse Cap* and rays of light for *Mother Spore*. It resets with your producers when you sporulate.

## Producers

| # | Producer | Base cost | Base output per second |
| --- | --- | --- | --- |
| 1 | 🌱 Hypha | 12 | 0.3 |
| 2 | ⚪ Puffball | 130 | 2.4 |
| 3 | 🍄 Toadstool | 1.50 K | 18 |
| 4 | 🕸️ Mycelial Mat | 18.00 K | 120 |
| 5 | 💫 Fairy Ring | 220.00 K | 760 |
| 6 | 🌿 Lichen Colony | 2.80 M | 4.80 K |
| 7 | 🌳 Fungal Grove | 36.00 M | 30.00 K |
| 8 | 🧠 Hive Mind | 500.00 M | 200.00 K |
| 9 | 🌍 Planetary Bloom | 8.00 B | 1.40 M |
| 10 | 🌌 Cosmic Spore | 140.00 B | 10.00 M |
| 11 | 🌠 Nebula Mycelium | 2.40 T | 70.00 M |
| 12 | 🕳️ Void Truffle | 42.00 T | 500.00 M |
| 13 | 🌀 Spore Singularity | 750.00 T | 3.60 B |
| 14 | 🌑 Abyssal Bloom | 13.00 Qa | 26.00 B |
| 15 | 🌘 Eclipse Cap | 230.00 Qa | 190.00 B |
| 16 | 🥚 Mother Spore | 4.20 Qi | 1.40 T |

Each one you own makes the next more expensive by ×1.15 (×1.14 with the *Efficient Growth* mutation). Buying `n` at once when you already own `k` costs:

```
base cost × r^k × (r^n − 1) / (r − 1)        r = 1.15
```

*Springtails*, a [symbiont](#symbionts), take 1% off per level.

The buy buttons at the top of the column switch between ×1, ×10, ×100 and Max (as many as you can afford).

Each producer shows what the next purchase adds, for example "+3.60/s (+12.5%)", counting synergies. The producer with the most production gained per spore for one more unit is marked **★ best value**.

A producer appears once you own the previous one or have earned half its base cost this run. The next undiscovered producer shows as **???** with its price. The last three stay hidden, even as ???, until you own enough Spores of the Void: 1 for *Abyssal Bloom*, 3 for *Eclipse Cap*, 5 for *Mother Spore*.

## Upgrades

Upgrades are one-time purchases. They show up in the *Upgrades* tab, sorted by price (the first 12, the rest under *Show more*), and reset when you sporulate. *Buy all* buys every upgrade you can afford, cheapest first, whatever the filters show. Once there are at least six, filters appear above the list: *Hide bought* (on by default; bought ones otherwise go last), *Affordable only*, and sorting by price or by producer. They are saved with your game. Producer and upgrade prices you can't afford yet show how long until you can, at your current production.

**Producer upgrades** (144): each producer has nine, each doubling that producer's output. They unlock at owned counts:

| Unlocks at | Prefix | Price (× the producer's base cost) |
| --- | --- | --- |
| 1 owned | Moist | ×10 |
| 5 owned | Branching | ×25 |
| 25 owned | Dense | ×300 |
| 50 owned | Deep-rooted | ×10,000 |
| 100 owned | Ancient | ×10,000,000 |
| 150 owned | Mythic | ×10,000,000,000 |
| 200 owned | Eternal | ×10,000,000,000,000 |
| 250 owned | Boundless | ×10,000,000,000,000,000 |
| 300 owned | Timeless | ×10,000,000,000,000,000,000 |

For example, *Moist Hypha* costs 120 and unlocks with your first Hypha.

**Synergies** (12): each producer gets +1% output per unit you own of the producer four tiers above it. A synergy unlocks once you own 25 of the boosted producer and 10 of the other one, and costs 100× the other producer's base cost. For example, *Hypha × Fairy Ring* (22.00 M) gives Hypha +1% per Fairy Ring owned. The pairs are Hypha × Fairy Ring, Puffball × Lichen Colony, Toadstool × Fungal Grove, Mycelial Mat × Hive Mind, Fairy Ring × Planetary Bloom, Lichen Colony × Cosmic Spore, Fungal Grove × Nebula Mycelium, Hive Mind × Void Truffle, Planetary Bloom × Spore Singularity, Cosmic Spore × Abyssal Bloom, Nebula Mycelium × Eclipse Cap and Void Truffle × Mother Spore.

Every other upgrade appears once you've earned a quarter of its price this run.

**Tap power** (×2 tap value each): Firm Tap (100), Calloused Fingers (2.00 K).

**Tap yield** (+1% of your spores/sec per tap, each): Spore Slap (50.00 K), Symbiotic Touch (100.00 K), Thunder Palm (5.00 M), Shared Hunger (10.00 M), Mycokinesis (500.00 M), Root Handshake (1.00 B), One With the Mat (100.00 B), Total Communion (10.00 T).

**Colony-wide** (all production ×1.5 each): Leaf Litter (50.00 K), Rich Compost (5.00 M), Rainy Season (500.00 M), Nutrient Web (50.00 B), Old Growth (5.00 T), Primordial Ooze (500.00 T), Starfall Soil (50.00 Qa), Stellar Humus (5.00 Qi), Dark Loam (500.00 Qi).

**Glowcap upgrades**: Glow Bait (1.00 M) makes glowcaps appear 30% more often. Lingering Light (100.00 M) makes their effects last 50% longer.

## Glowcaps

A glowing mushroom appears somewhere on screen every 60 to 180 seconds and stays for 13 seconds. The wait is divided by 1.3 with *Glow Bait* and by 2 with each of the *Glowlure* mutation, *Lantern Star* and the Humid [world](#worlds), and by 1 + 0.05 per level of *Fungus Beetles* ([symbionts](#symbionts)). Glowcaps don't appear while the tab is hidden or a dialog is open. While one is out, the tab title starts with ✨ Glowcap!, so you notice it if you switch to another tab.

Catch one by clicking it or pressing <kbd>G</kbd>. You get one of:

| Chance | Effect |
| --- | --- |
| 45% | **Bioluminescence**: production ×7 for 30 seconds |
| 35% | **Windfall**: instantly gain 15% of your current spores, capped at 15 minutes of production (at least 13 spores) |
| 10% | **Spore Storm**: taps ×50 for 12 seconds |
| 4% | **Spontaneous Growth**: 10 free units of your highest producer (Hypha if you own none) |
| 3% | **Bargain Bloom**: upgrades cost half for 30 seconds |
| 3% | **Glow Chain**: another glowcap appears right away |

Once you own a Spore of the Void, 2% of glowcaps (4% from the 8th Spore of the Void) are a **Void Rift**: production ×(1 + Spores of the Void) for 60 seconds, on top of *Bioluminescence*. The other effects share the rest in the same proportions.

Outside Earth, 4% of glowcaps are the effect of the current [world](#worlds): *Monsoon* on Humid, *Eruption* on Volcanic, *Thaw* on Frozen, *Overgrowth* on Lush. They also take their share from the others.

*Lingering Light* makes the timed effects last 50% longer (45 s, 18 s and 45 s), and the *Glowbloom* mutation doubles them again. While *Bioluminescence* runs the mushroom glows, and during *Spore Storm* it throws sparks (they hold still with reduced motion or visual effects off). Catching the same effect while it's still running restarts its timer at the full duration; the time left isn't added and the multiplier doesn't stack.

## Seasons

The forest turns through spring, summer, autumn and winter, one season every 15 minutes of play. Offline time counts, so the season keeps turning while you're away. A full year is one hour. Under the mushroom, a line shows the current season, the producers it boosts and the time left.

Each season doubles every fourth producer and doubles the odds of one glowcap effect:

| Season | Producers ×2 | Glowcap effect ×2 |
| --- | --- | --- |
| 🌸 Spring | Hypha, Fairy Ring, Planetary Bloom, Spore Singularity | Spontaneous Growth |
| ☀️ Summer | Puffball, Lichen Colony, Cosmic Spore, Abyssal Bloom | Bioluminescence |
| 🍂 Autumn | Toadstool, Fungal Grove, Nebula Mycelium, Eclipse Cap | Windfall |
| ❄️ Winter | Mycelial Mat, Hive Mind, Void Truffle, Mother Spore | Spore Storm |

A boosted producer shows the season's icon next to its name. When the best-value producer is boosted, the tab title starts with the season's icon. A doubled glowcap effect takes its share from the others: in autumn, Windfall is 70 of 135, about 52%.

The scenery follows the season: blossoms in spring, a sun in summer, falling leaves in autumn, snow on the cap in winter. The petals, leaves and snowflakes hold still with reduced motion or visual effects off.

## Daily forage

Once per calendar day (local time), the **Forage** button under the mushroom gives 30 minutes of your base production (at least 100 spores). Foraging on consecutive days builds a streak: each day of it adds +1% production, up to +30%. Miss a day and the streak drops to 0. The next forage starts it again at 1.

## Sporulating and Seeds

Seeds come from your **lifetime** spores (everything ever earned, across all runs, since your last return to [the Void](#the-void)):

```
total Seeds = floor( (lifetime spores / 20 M) ^ 0.3 × (1 + 0.5 × Spores of the Void) × Fertile Void (×2 to ×4) × 3 ^ (Deep Sky level)
                     × 0.75 on Lush × 1.1 with Lush mastered )
```

Sporulating gives you the difference between that total and the Seeds you've already received. The button lights up once that's at least 1. Under the button, the game shows how long until the next Seed at your current production, for example "5 Seeds in ~3m 12s", so you can judge whether waiting pays off. The button pulses softly once sporulating would at least double the Seeds you've earned so far, a common rule of thumb.

| Lifetime spores | Total Seeds |
| --- | --- |
| 20.00 M | 1 |
| 201.58 M | 2 |
| 4.27 B | 5 |
| 43.08 B | 10 |
| 913.75 B | 25 |
| 9.21 T | 50 |
| 92.83 T | 100 |

Each **unspent** Seed adds +10% production (+15% with *Spore Vigor*).

**Sporulating resets** your spores, producers (except 10% of each with *Rootstock*), upgrades (except tap upgrades with *Muscle Memory*) and active glowcap effects. **It keeps** Seeds, mutations, feats, lifetime spores, settings and statistics.

## Mutations

Mutations are permanent and cost Seeds. Spent Seeds stop giving their production bonus, so a mutation can lower your production at first. Each mutation you can afford shows the change before you buy it, for example "production ×0.91".

| Mutation | Seeds | Effect |
| --- | --- | --- |
| Spore Bank | 1 | Start every run with 10 Hyphae and 5 Puffballs (also applied right away) |
| Dormancy | 2 | Offline gains at 100% (from 50%), up to 72 h (from 24 h) |
| Twitching Cap | 3 | The mushroom taps itself twice per second |
| Glowlure | 5 | Glowcaps appear twice as often |
| Muscle Memory | 8 | Keep tap upgrades when you sporulate |
| Efficient Growth | 20 | Producer price growth 1.15 → 1.14 |
| Spore Vigor | 40 | Each unspent Seed gives +15% production (from +10%) |
| Hyperbloom | 100 | All production ×3 |
| Glowbloom | 150 | Glowcap effects last twice as long |
| Rootstock | 300 | Keep 10% of each producer (rounded down) when you sporulate |
| Deep Hibernation | 500 | Offline gains build up for twice as long (48 h, or 144 h with *Dormancy*) |
| Mycorrhiza | 1000 | Each feat gives +2% production (from +1%) |
| Deep Roots | 100, then ×2 per level | +25% production per level. You can level it forever |

**Reset mutations**, under the mutation cards, un-buys every mutation (all *Deep Roots* levels included) and gives back the Seeds they cost, so you can try another build. It also sporulates: you get your pending Seeds and a new run starts. If no Seeds are pending, the run still restarts and you gain nothing. Swapping builds therefore always costs the current run. A dialog shows the Seeds you'll get back before you confirm.

*Deep Roots* is a Seed sink for late runs. It only beats keeping Seeds once you have a lot of them: with 300 unspent Seeds, the first level (100 Seeds) loses 1,000% of Seed bonus to gain ×1.25, so the card shows a production drop. The card shows the change before you buy, like every mutation.

## Symbionts

After 10 sporulations, the *Symbionts* tab lists four partner organisms. Welcome one into a free slot, then feed it spores to level it up:

| Symbiont | Effect per level |
| --- | --- |
| 🦗 Springtails | Producer prices −1% (they multiply: ×0.99 per level) |
| 🐜 Leafcutter Ants | Tap power ×1.25, *Twitching Cap*'s taps included |
| 🪲 Fungus Beetles | Glowcaps appear 5% more often (they add up: ×1.5 at level 10) |
| 🌳 Oak Roots | Offline gains +10% (they add up: ×2 at level 10) |

```
cost of the next level = 10 B × 10 ^ level
```

- Only active symbionts have an effect. **Levels are kept when you sporulate**, and start over at 0 when you return to the Void or leave for another world. The same symbionts stay active, as far as there are slots for them.
- You start with **two slots**. A third opens with 3 Spores of the Void (or 2 Star Spores earned, like the other [Void milestones](#void-milestones)), a fourth with *Kinship*, a star of the [constellation](#constellation).
- Once every slot is taken, the other symbionts can replace an active one. It's free, but the one that leaves loses its levels. Each *Replace* button shows how your production (and prices, taps, glowcaps or offline gains) would change, and a dialog asks first if there are levels to lose.
- **Auto-feed** is unlocked by a Void milestone: see [Automation](#automation).
- Each active symbiont shows around the mushroom: springtails hopping, a trail of ants, a beetle on the cap, roots in the ground. They hold still with reduced motion or visual effects off.

In the balance simulation, symbionts make the 2nd to 8th Void cycles about 7% shorter in all, and none of them less than half as long as before.

## The Void

Once you've earned 1,000 Seeds, a second button appears under Sporulate: **Return to the Void**. It's a bigger reset, for when Seeds stop scaling (the run history in *Stats* shows when Seeds per hour stops rising).

Returning to the Void gives you **Spores of the Void**. They are never spent, and each one gives, until you leave for [another world](#panspermia):

- production ×2 (they multiply: 3 Spores of the Void make ×8), and ×4 from the 6th on;
- +50% Seeds from every sporulation.

```
Seeds needed for the nth Spore of the Void = 1,000 × 10^(n − 1)       up to the 4th
                                           = 1 M × 3^(n − 4)          after that
```

Seeds are those earned since the last Void. You get the difference between the total they are worth and the Spores of the Void you have, so the first comes at 1 K Seeds, then 10 K, 100 K, 1 M, 3 M, 9 M, 27 M, 81 M and so on. The first ones need ten times the Seeds each because each doubles production; past the 4th, that pace made cycles longer and longer, so the steps drop to ×3.

**Returning to the Void resets** everything a sporulation resets, plus your Seeds (spent and unspent, and the count toward the next Seed starts again from zero), your [symbionts](#symbionts)' levels and every mutation (see the milestones below for what you keep). **It keeps** feats, Spores of the Void, statistics, the run history and settings.

In the balance simulation, the climb from a fresh game to the first Spore of the Void takes about 9 hours of play. With the autobuyers and auto-sporulate on as they unlock, the next cycles take about 4h 20m (to 10 K Seeds), 1.5 hours (100 K) and 45 minutes (1 M), then 35 minutes for the 5th and a little over 20 minutes for the 6th to 8th.

The *Stats* tab lists your last 10 Void cycles: length, sporulations in the cycle, Seeds earned and Spores of the Void gained.

### Void milestones

Spores of the Void unlock perks, listed under the Void button with the next one highlighted:

| Spores of the Void | Perk |
| --- | --- |
| 1 | Producer autobuyer (see [Automation](#automation)), and the 14th producer, *Abyssal Bloom* |
| 2 | Upgrade autobuyer; auto-feed for [symbionts](#symbionts); *Spore Bank* and *Dormancy* are kept through a return to the Void |
| 3 | *Eclipse Cap*, the 15th producer; a third [symbiont](#symbionts) slot; auto-sporulate; every run starts with 1 Seed's worth of producers: 20 M spores spent on the best value producer, one at a time, with the change left in your bank |
| 4 | Auto-return to the Void; 10% of your *Deep Roots* levels (rounded down) are kept through a return to the Void |
| 5 | *Mother Spore*, the 16th producer; *Muscle Memory* and *Efficient Growth* are kept through a return to the Void |
| 6 | Every run starts with the *Moist* upgrade of every producer (not in *Bare Hyphae*) |
| 8 | Void Rift is twice as likely (4% of glowcaps) |
| 10 | 25% of your *Deep Roots* levels are kept through a return to the Void (from 10%) |

### Void challenges

With 2 Spores of the Void, the *Challenges* tab lists three harder [challenges](#challenges). Each lasts a whole Void cycle: starting one returns you to the Void (for your pending Spores of the Void, if any), and sporulating doesn't end it. Earn the goal in Seeds during that cycle to complete it. The handicap then lifts and the cycle goes on.

| Challenge | Handicap | Goal at tier 1 (Seeds this cycle) | Reward at tier 1 | Per tier after it |
| --- | --- | --- | --- | --- |
| Unaltered | No mutations, not even those the Void lets you keep (they and your *Deep Roots* levels are lost) | 100 K | **Fertile Void**: Seeds ×2 | +0.5 |
| Shallow Roots | Only the first 7 producers grow | 250 | **Deep Memory**: all production ×3 | +0.5 |
| Lightless | No glowcaps, and feats give no production | 100 K | **Afterglow**: each feat gives +1% more production | +0.25% |

- They have five [tiers](#tiers-and-records), like run challenges. Rewards are kept through the Void. [Panspermia](#panspermia) resets them, unless you own *Long Memory*.
- Returning to the Void again ends the challenge unfinished. **Abandon challenge** lifts the handicap for the rest of the cycle, with no reward.
- [Run challenges](#challenges) can't be started during a Void challenge. Auto-sporulate works; auto-return waits.
- In the balance simulation, with 2 Spores of the Void, their first tier takes about 1.5 hours (*Unaltered*), 4 hours (*Shallow Roots*) and 6 hours (*Lightless*). The second comes within reach late in the first world, the fifth in the 7th or 8th.

## Panspermia

With 10 Spores of the Void, a third button appears under Return to the Void: **Panspermia**. It sends the colony's spores to a new world, for **Star Spores**.

```
total Star Spores = 1 + floor( (Spores of the Void in this world − 10) / 3 )      0 below 10
```

As with Seeds, you get the difference between that total and the Star Spores you have already earned. So the first ever comes at 10 Spores of the Void, the second at 13, then 16, 19 and so on, whether you stay in one world or start new ones.

Each Star Spore gives:

- production ×3 while **unspent** (they multiply: 2 make ×9);
- +1 Spore of the Void every time you return to the Void with at least one pending, for good, even once spent.

**Panspermia resets** everything a return to the Void resets, plus your Spores of the Void, the Void milestones and your run and Void [challenge](#challenges) tiers and rewards. **It keeps** feats, challenge records, [Panspermia challenge](#panspermia-challenges) rewards, Star Spores, the constellation, automation settings, statistics, the run history and settings. Offline progress is unchanged.

In the balance simulation, the first Panspermia takes about 18 hours of play from a fresh game, or about 3 days at 6 to 8 hours a day. The next three worlds take about 2h 10m, 1h 45m and 1h 20m.

The *Stats* tab lists your last 10 worlds: length, Void cycles, Spores of the Void reached and Star Spores gained.

### Worlds

You start on Earth, which has no trait. Each Panspermia offers three worlds drawn at random from the four others, and you pick one in the dialog. The draw is made once per world, so closing the dialog doesn't change it. The trait lasts until you leave:

| World | Trait | Glowcap found only there | Mastery bonus, in every world |
| --- | --- | --- | --- |
| 🌍 Earth | None | None | All production ×1.25 |
| 💧 Humid | Glowcaps appear twice as often; taps ×0.5 | **Monsoon**: three glowcaps at once | Glowcaps appear 20% more often |
| 🌋 Volcanic | Producers 8 and up ×3; producers 1 to 7 ×0.5 | **Eruption**: the next 10 producers you buy are free | Producers 8 and up ×1.5 |
| 🧊 Frozen | Offline gains ×2; production ×0.75 while you play | **Thaw**: one hour of offline growth at once | Offline gains ×1.25 |
| 🌿 Lush | Producer price growth −0.01 (1.15 → 1.14, or 1.14 → 1.13 with *Efficient Growth*); Seeds ×0.75 | **Overgrowth**: +3 of every producer you own | Seeds ×1.1 |

- A world is **mastered** once you have 8 Spores of the Void in it. Its bonus then applies everywhere, for good. The planets under the Panspermia button light up as you master them.
- *Eruption*'s free units only work on producers you already own, and are lost when the run ends.
- *Reset constellation* starts over in the same kind of world. Auto-Panspermia goes to the first world on offer you haven't mastered, or the first one if you have mastered all three.
- Each world tints the sky and the ground around the mushroom.
- In the balance simulation, with every glowcap caught, 8 Spores of the Void take 1h 44m on Earth after a first Panspermia, 11% less on Humid, 10% more on Volcanic, 8% more on Frozen and 18% more on Lush. Frozen makes up for it while you're away.

### Panspermia milestones

These count Star Spores earned, spent or not:

| Star Spores earned | Perk |
| --- | --- |
| 1 | Producer autobuyer, upgrade autobuyer, auto-feed and auto-sporulate from the first run of every world |
| 2 | Every [Void milestone](#void-milestones) perk from the first run of every world. The producers that need Spores of the Void still do |
| 3 | Auto-return to the Void from the first run of every world |
| 5 | Auto-Panspermia: when N Star Spores are pending, or once the world has lasted N hours with at least one pending. Never during a challenge of any kind |

### Constellation

Under the mutations, Star Spores light permanent stars. Each one you can afford shows how your production would change.

| Star | Star Spores | Needs | Effect |
| --- | --- | --- | --- |
| Void Cradle | 1 | | Every world starts with 3 Spores of the Void (applied right away too). They count on the curve: the next one is the 4th |
| Lantern Star | 1 | | Glowcaps appear twice as often (stacks with *Glowlure*) |
| Kinship | 2 | Lantern Star | One more [symbiont](#symbionts) can be active |
| Long Memory | 1 | Void Cradle | Challenge tiers and rewards are kept through Panspermia |
| Gentle Ebb | 2 | Void Cradle | Spores of the Void need a third of the Seeds |
| Deep Sky | 2, then +1 per level | Gentle Ebb | Every sporulation gives ×3 Seeds per level. You can level it forever |
| Untamed Star | Can't be bought | *Wild Growth* | Producer price growth −0.01 |
| Hollow Star | Can't be bought | *Forgotten Void* | Each Spore of the Void counts as 1.1 for production |

**Reset constellation** gives every Star Spore back at the cost of your current world: it does a Panspermia for whatever is pending, or starts the world over if nothing is. *Untamed Star* and *Hollow Star* stay lit.

### Panspermia challenges

With 3 Star Spores earned, the *Challenges* tab lists two challenges that last a whole world. Starting one is a Panspermia for your pending Star Spores (you pick the world as usual), or starts your world over if none is pending. Reach 20 Spores of the Void in that world to complete it. The handicap then lifts and the world goes on.

| Challenge | Handicap | Reward |
| --- | --- | --- |
| Wild Growth | No [automation](#automation) at all | **Untamed Star** |
| Forgotten Void | No perks from [Void milestones](#void-milestones). Automation still works | **Hollow Star** |

- Each reward lights a star of the constellation for good: neither Panspermia nor *Reset constellation* puts it out, even without *Long Memory*.
- They have one tier. You can do them again for the record.
- Sporulating and returning to the Void don't end them, automatic or not; another Panspermia does. Run and Void challenges can't be started during one.
- In the balance simulation, with 3 Star Spores, they take 9m 50s (*Wild Growth*, for a player who never stops buying) and 15m 50s (*Forgotten Void*), against 8m 10s without a handicap.

## Automation

Spores of the Void unlock automation. [Panspermia](#panspermia) takes it away with them, until its milestones keep it:

| Spores of the Void | Unlocks | How it works |
| --- | --- | --- |
| 1 | **Producer autobuyer** | An *Auto* toggle next to each producer. Ten times a second, each toggled producer is bought in the amount picked above the list (×1, ×10, ×100 or Max), most expensive first, whenever you can afford it. |
| 2 | **Upgrade autobuyer** | *Autobuy every 3 seconds*, next to *Buy all* in the Upgrades tab: runs *Buy all* every 3 seconds. Off by default, so you can still wait for *Bargain Bloom*. |
| 2 | **Auto-feed** | In the *Symbionts* tab. Sets aside 10%, 25% or 50% of everything your producers and *Twitching Cap* earn, and feeds the active symbiont with the lowest level as soon as that pays for it. Off by default. What is set aside is kept through sporulations, also counts when you feed by hand, and is lost when you return to the Void. It still counts as earned, so Seeds are unaffected. |
| 3 | **Auto-sporulate** | Under Sporulate. Either when the Seeds you would get reach N × the Seeds earned so far (N = 1 is the "double your Seeds" rule the Sporulate pulse uses), or once the run has lasted N minutes. It never fires during a run challenge, which sporulating would end unfinished. |
| 4 | **Auto-return to the Void** | Under Return to the Void. Either when N Spores of the Void are pending, or once the cycle has lasted N hours and at least one is pending. It never fires during a run or Void challenge. |

Automation runs only while the game is open; offline progress is unchanged. The run history in *Stats* shows whether your auto-sporulate rule pays off.

## Challenges

After 5 sporulations, the *Challenges* tab lists three **challenges**. Starting one sporulates (for your pending Seeds, if any) into a run with a handicap. Earn the goal in spores during that run and the challenge is complete: the handicap lifts, the run goes on, and you unlock a mutation Seeds can't buy.

| Challenge | Handicap | Goal at tier 1 (spores this run) | Reward mutation at tier 1 | Per tier after it |
| --- | --- | --- | --- | --- |
| Hands Tied | No tapping once you own a producer (taps still buy the first one), and no *Twitching Cap* | 100 T | **No-Hands**: *Twitching Cap* taps 4 times per second (from 2) | +1 tap |
| Bare Hyphae | No upgrades, *Muscle Memory* included | 100 B | **Lean Growth**: upgrades cost 2 times less (stacks with *Bargain Bloom*) | +0.25 |
| Thin Soil | All production ×0.5 | 10 T | **Rich Soil**: all production ×2 | +0.25 |

- *Reset mutations* and the Void don't remove rewards; [Panspermia](#panspermia) does, unless you own *Long Memory*.
- Mutations you own still apply during a challenge.
- **Abandon challenge**, under the mushroom, lifts the handicap for the rest of the run, with no reward. Sporulating, resetting mutations or returning to the Void also ends a challenge unfinished. You can start it again later.
- In the balance simulation, each challenge takes about 1 to 1.5 hours right after it unlocks, about as long as a normal run at that point. Later runs make them much faster.

### Tiers and records

Every run and Void challenge can be completed again, up to tier 5. Each tier multiplies the goal by 1,000 and strengthens the reward by the last column of its table, so *Rich Soil* goes ×2, ×2.25, ×2.5, ×2.75, ×3. The card shows your tier, the next goal and the next reward.

The fastest completion of each tier is kept, with its date, through every reset. It's on the challenge's card and in *Stats → Challenge records*. A challenge at tier 5 can be started again, at the tier 5 goal, to beat its record. Time counts from the start of the run, Void cycle or world, time away included.

In the balance simulation, a player who takes each tier as soon as it takes at most three times the run or Void cycle it replaces reaches tier 5 of the run challenges, and all three pairs, by the 8th Void cycle.

### Paired challenges

Once every run challenge is at tier 1, you can start two at once: *Hands Tied + Bare Hyphae*, *Hands Tied + Thin Soil* or *Bare Hyphae + Thin Soil*. Both handicaps apply, and the goal is ten times the higher of their two next goals. Reaching it completes the next tier of both.

The first time you complete a pair, both of its rewards get 10% stronger, so with its two pairs done, *Rich Soil* at tier 5 gives ×3.6 instead of ×3. Doing a pair again gives no more, except the tiers and a better record.

## Feats

There are 154 feats, plus 13 hidden ones. Each one adds +1% production (+2% with *Mycorrhiza*) and is kept forever.

| Group | Feats |
| --- | --- |
| Lifetime spores | 100, 10 K, 1 M, 1 B, 1 T, 1 Qa, 1 Qi, 1 Sx, 1 Sp, 1 Oc, 1 No (First Spores … All There Is) |
| Taps | 1, 100, 1 K, 10 K (Poke, Tapper, Drummer, Woodpecker) |
| Spores per second, before temporary boosts | 10, 1 K, 1 M, 1 B, 1 T (Trickle … Deluge) |
| Producers owned | 1, 50, 100, 150 and 200 of each producer (80 feats) |
| Sporulations | 1, 5, 25 (Sporulation, Life Cycle, Eternal Return) |
| Glowcaps caught | 1, 10, 50 (Shiny!, Glow Hunter, Lamplighter) |
| Mutations owned | 1, 7 (half) and all 13 (Mutant, Halfway Strange, Fully Mutated); *Deep Roots* counts once you have level 1 |
| The Void | 1, 3, 5, 8 and 10 Spores of the Void (Into the Dark, Hollow Echo, Abyssal, Event Horizon, Heart of the Void), a Void cycle under 2 hours (Quick Return) and under 30 minutes (Blink of the Void), and each of the three Void challenges. A cycle runs from one return to the Void to the next; the first one starts with the game |
| Challenges | Tier 3 and tier 5 of each run and Void challenge (*Rich Soil III*, *Rich Soil V*…), each of the two Panspermia challenges, and a hidden one |
| Worlds | 1, 3 and 10 Star Spores earned (Panspermia, Star Gardener, Galactic Mycelium), and a world under 24 hours (One-Day World), offline time included; master each of the five worlds, and all of them (Planetarium); and a hidden one |
| Symbionts | Level 10 and level 25 of each symbiont (Well-fed, Thriving), and all four active at once (Full House) |
| Seasons | Catch a glowcap in every season (Four Lights), sporulate in every season (Turn of the Year), and a hidden one |

The *Feats* tab shows them in these groups, plus a *Hidden* group, each with its own count. Locked feats show their condition but hide their name. Hidden feats hide both until you unlock them.

## Production formula

```
global multiplier = (1 + seed bonus × unspent Seeds)
                  × (1 + feat bonus × feats)        feat bonus = 1%, or 2% with Mycorrhiza; +1% to +2% with Afterglow; 0 during Lightless
                  × 1.5 ^ (colony-wide upgrades)
                  × 3 if Hyperbloom
                  × 1.25 ^ (Deep Roots level)
                  × 2 ^ (Spores of the Void), × 2 more for each from the 6th on; each counts as 1.1 with Hollow Star
                  × 3 ^ (unspent Star Spores)
                  × Rich Soil (×2 to ×3.6), × Deep Memory (×3 to ×5), × 0.5 during Thin Soil
                  × 0.75 on Frozen, × 1.25 with Earth mastered
                  × (1 + 1% × forage streak, at most 30 days)

one producer      = base output × 2 ^ (its producer upgrades)
                  × 2 if the season boosts it
                  × 3 or × 0.5 on Volcanic, × 1.5 from the 8th producer on with Volcanic mastered
                  × Π (1 + 0.01 × owned of the synergy partner), per synergy bought
                  × global multiplier
spores per second = Σ owned × one producer × active Bioluminescence (×7)

tap               = (2 ^ tap power upgrades + 0.01 × tap yield upgrades × spores per second)
                  × active Spore Storm (×50), × 0.5 on Humid, × 1.25 ^ (Leafcutter Ants level)
```

The "per second" figure under your spore count also includes *Twitching Cap*'s two taps per second (four and up with *No-Hands*).

## Offline progress

When you come back after at least 30 seconds away, you get your production for the time you were gone:

- **50%** of your base production (no glowcap effects), for up to **24 hours**.
- With *Dormancy*: **100%**, for up to **72 hours**.
- On Frozen, offline gains are ×2 (its slower production doesn't apply), and ×1.25 everywhere once Frozen is mastered.
- *Oak Roots* add 10% per level.
- *Deep Hibernation* doubles the time limit.
- *Twitching Cap* taps count too.
- Seasons keep turning, and each one boosts its producers for the time it lasts.

A *Welcome back* message tells you how long you were away and what you earned, plus any feats it unlocked and the Seeds you can now sporulate for. The same rules apply if the tab stays open but the computer sleeps or the tab is frozen for more than 5 minutes. Normal background tabs keep growing at full speed.

## Saving

- The game saves to your browser every 10 seconds, and when you hide or close the tab. *Options → Save now* saves immediately.
- *Options → Export save* gives you a text string to keep somewhere safe; *Import save* restores one. *Download save file* saves the same thing as a `.sporeling` file, and *Load save file* restores one, which is easier when moving between devices. An imported save doesn't grant offline progress.
- The *Stats* tab charts your production (before temporary boosts) for the last 4 hours of the current run, one point a minute, on a log scale. Sporulating clears it.
- Below the numbers, *Stats* lists your last 10 sporulations: run length, Seeds gained and Seeds per hour. When Seeds per hour stops rising from run to run, Seeds have stopped scaling.
- *Options → Hard reset* erases everything, including Seeds, mutations and feats.
- A backup is kept of your save as it was when you opened the game, and before every import, hard reset or restore. *Options → Restore backup* brings it back; your current progress becomes the backup, so you can switch back. If the main save can't be read, the game loads the backup.
- If you open Sporeling in a second tab, the older tab stops saving and asks you to reload, so the two never overwrite each other.
- Saves are per site: the live site and a local copy keep separate progress. Clearing your browser's site data deletes the save.

## Controls

| Action | Mouse / touch | Keyboard |
| --- | --- | --- |
| Tap | Click the mushroom | Focus it, then <kbd>Enter</kbd> or <kbd>Space</kbd> |
| Catch a glowcap | Click it | <kbd>G</kbd> |
| Buy amount ×1 / ×10 / ×100 / Max | Click the switch above the producers | <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> <kbd>4</kbd> |
| Everything else | Click | <kbd>Tab</kbd> to move, <kbd>Enter</kbd> to press |
| Show the keyboard shortcuts | Click **?** at the top right | <kbd>?</kbd> |

*Options* also picks how big numbers show: suffixes (1.23 M), scientific (1.23e6) or engineering (12.34e15, exponents in steps of 3). It has a switch to turn off visual effects (floating numbers, the glowcap bobbing, the Sporulate pulse, the mushroom's glow and sparks, and the falling petals, leaves and snow). *Sound* is off by default; turn it on for a pop on each tap, a chime when a glowcap appears and a jingle for each new feat. The game respects your system's light/dark and reduced-motion settings.

*Options → Skip the confirm dialog* makes Sporulate, Return to the Void and Panspermia go ahead at once, each on its own switch, shown once you have that reset. Sporulate starts skipped once auto-sporulate is unlocked; the other two always start asking. A reset that would end a challenge always asks. A skipped Panspermia goes where auto-Panspermia would: the first world on offer you haven't mastered.

*Options → Language* switches between English and French (the page reloads). The first time, the game picks your browser's language. Release notes stay in English.
