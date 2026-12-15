var e=`---
title: "Prepare Your HeartGold and SoulSilver Save for RNG"
navDrawerTitle: "Save Preparation"
description: "Get your HeartGold and SoulSilver save ready for RNG manipulation: Pokégear calls, Chatot, leads, roamers, your TID and SID, and key items."
slug: "hgss-save-preparation"
category: "HeartGold and SoulSilver"
section: "rng_technique"
variant:
  - "retail"
  - "cfw-emu"
addedOn: "2026-12-15"
---

Most HeartGold and SoulSilver RNG guides assume your save is already set up. Do the steps on this page once, and every later RNG will go smoother.

<Stepper titles={["TID and SID", "RNG Advancements", "Sweet Scent", "Roamers", "Master Ball and Rare Candies", "Lead Pokémon", "Other Useful Pokémon"]}>

<Step step={0}>

## Know Your TID and SID

You need your TID and SID to RNG shiny Pokémon. Ideally, you got them by RNG manipulating your trainer ID. See [TID/SID RNG](/hgss-tid-sid) for how to do this.

If you don't know your SID, you can work it out from a shiny Pokémon.

### Red Gyarados

The Red Gyarados at the Lake of Rage is always shiny, so it's the easiest way to find your SID. You can only use it if you haven't caught it yet. Use Pokéfinder's "Chained Shiny to SID" tool. This guide does not describe how to use that tool (yet).

### Other shiny Pokémon

If you've already caught the Red Gyarados, you need to find and catch a shiny Pokémon by chance. Work out its IVs by leveling it up, then use them to find your SID.

</Step>

<Step step={1}>

## Unlock a (Convenient) Way to Advance the RNG

You need a reliable way to advance the RNG after you hit your seed. HeartGold and SoulSilver have two good options that advance the RNG once per usage. See [Advancing the RNG](/hgss-rng-advance) for these and other methods.

| Method           | Requirement                                   |
| ---------------- | --------------------------------------------- |
| Pokégear calls   | Professor Elm or Juggler Irwin can be called. |
| Chatot summaries | A Chatot with Chatter and a recorded cry.     |

### Pokégear calls

Professor Elm and Juggler Irwin respond to calls in a way that tells our tools which advance you are on. To use them, do one of these:

- Register Juggler Irwin by defeating him on Route 35.
- Register Professor Elm by doing **all three** of these:
  1. Hatch the Togepi egg and show Togepi to Professor Elm.
  2. Bring a Pokémon with Pokérus to a Pokémon Center.
  3. Step into the Kanto region.

Both callers have three possible responses, and each call advances the RNG by 1.

> [!TIP]
> Irwin is the easier choice. You can battle him and register his number as soon as you reach Route 35, while Elm needs all three requirements above.

> [!WARNING]
> Irwin's calls don't work for RNG while Team Rocket has taken over the Goldenrod Radio Tower. Progress the story until Team Rocket leaves.

### Chatot

Chatot is only available (without trading) after you get the National Pokédex.

1. Catch a Chatot. On a Thursday (according to your console's settings), play the Sinnoh Sound on the Pokégear radio's Pokémon Music channel in Sprout Tower, Burned Tower, or Bell Tower to make it appear 20% of the time.
2. If it doesn't know Chatter yet, level it up to 21. Chatot learns Chatter at level 21.
3. Open the party menu, select Chatot, and select "Chatter". This prompts you to record a sound.
4. Open the [Chatot Pitch Finder](/chatot-pitch-elm-call-finder) and play the "Low" reference sound while you record. Using this sound keeps your Chatter pitches consistent with the tool.
5. Put two Chatot in your party if you can. Switching between their summaries with \`Up\` and \`Down\` is the fastest way to advance.

</Step>

<Step step={2}>

## Get a Pokémon with Sweet Scent

Sweet Scent is necessary for RNG manipulating wild (grass and surfing) encounters. These Pokémon learn it via level up in HeartGold and SoulSilver and are easy to obtain in the games.

| Pokémon    | Location(s)                                                            | Level Learned |
| ---------- | ---------------------------------------------------------------------- | ------------- |
| Oddish     | Ilex Forest (Night), or Routes 5, 6, 24, and 25 in Kanto (post-game)   | 5             |
| Bellsprout | Routes 31, 32, and 44, or Routes 5, 6, 24, and 25 in Kanto (post-game) | 29            |
| Chikorita  | Gift (Starter) from Professor Elm in New Bark Town                     | 28            |
| Teddiursa  | Route 45 or Mt. Silver (SoulSilver only)                               | 22            |

</Step>

<Step step={3}>

## Release the Roaming Pokémon

Each active roamer advances the RNG by one or two when you load your save. Our tools account for this using the routes your roamers are on.

| Roamer                                    | Roams | Starts roaming                                                                            |
| ----------------------------------------- | ----- | ----------------------------------------------------------------------------------------- |
| Raikou and Entei                          | Johto | After you meet them in the Burned Tower basement in Ecruteak City.                        |
| Latias (HeartGold) or Latios (SoulSilver) | Kanto | In the post-game, after you talk to Steven and leave the Vermilion City Pokémon Fan Club. |

> [!IMPORTANT]
> Don't catch your roamers. Their routes help you determine your initial seed, and a caught roamer no longer shows up on the map. If you have caught one or more of the roaming Pokémon, RNG methods are still possible, they are just more tedious.

</Step>

<Step step={4}>

## Obtain a Master Ball and Rare Candies

### Master Ball

A Master Ball is useful for catching Pokémon when you calibrate. Catch the Pokémon, check it, then restart your game without saving so you keep the Master Ball.

- Professor Elm gives you one Master Ball after you get all 8 Johto Badges. Don't use it on a regular catch.
- The Lottery Corner in the Goldenrod Radio Tower gives a Master Ball when all 5 digits of the daily number match the TID of one of your Pokémon. This includes Pokémon in your PC Boxes.

To win another Master Ball, RNG a TID that matches the winning number on a separate save, then trade a Pokémon from that save to your HeartGold or SoulSilver save.

### Rare Candies

Rare Candies help you confirm a Pokémon's IVs by leveling it up. There are 23 Rare Candies to find in the game, so save them for RNG.

If you need more:

| Source                | Cost                                                             |
| --------------------- | ---------------------------------------------------------------- |
| Battle Frontier       | 48 BP each.                                                      |
| Pokéathlon Dome       | 2,000 Pokéathlon Points each.                                    |
| Goldenrod Radio Tower | 25 Blue Card points each.                                        |
| Pickup                | Free. Pokémon at level 21 or higher can find them after battles. |

> [!TIP]
> Pickup is likely the most efficient way to farm Rare Candies. Use multiple Pickup Pokémon at level 41+ and check them for items after every battle or two to maximize your odds. For more information, see Bulbapedia's page on the Pickup ability.

</Step>

<Step step={5}>

## Gather "Lead" Pokémon

The lead in your party can modify which Pokémon you can get. These can be helpful, but often are not required.

| Lead                             | Affects              | Use                                                                    |
| -------------------------------- | -------------------- | ---------------------------------------------------------------------- |
| No Lead Ability                  |                      | Default for most RNGs.                                                 |
| Synchronize                      | Natures              | Changes the nature of many encounters to match the lead's nature.      |
| Cute Charm                       | Genders              | Raises the odds of the opposite gender, enables the Cute Charm glitch. |
| Magnet Pull                      | Encounter Slots      | Raises the odds of finding steel type Pokémon.                         |
| Static                           | Encounter Slots      | Raises the odds of finding electric type Pokémon.                      |
| Hustle, Pressure, Vital Spirit   | Encounter Level      | Makes high level encounters likelier.                                  |
| Illuminate, Arena Trap, No Guard | Encounter Likelihood | Doubles the odds of a Rock Smash encounter. No other effect.           |
| Sticky Hold, Suction Cups        | Fishing              | Bites occur more often.                                                |
| Compound Eyes                    | Wild Held Items      | Changes Held Item Rates from 50%/5% to 60%/20%.                        |

> [!NOTE]
> Due to a coding error in Diamond, Pearl, and Platinum, Sticky Hold and Suction Cups have no outside of battle effect in those games.

### Where to find lead Pokémon

Check the Pokémon's ability before you use it as a lead, since most can have another ability.

| Ability                | Pokémon           | Other possible ability | Where to get it                                                                                                                                  |
| ---------------------- | ----------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Synchronize            | Abra              | Inner Focus            | Routes 34 and 35, or the Goldenrod Game Corner.                                                                                                  |
| Synchronize            | Natu              | Early Bird             | Ruins of Alph.                                                                                                                                   |
| Synchronize            | Espeon or Umbreon | None                   | Evolve the Eevee you receive from Bill in Goldenrod City.                                                                                        |
| Synchronize            | Ralts             | Trace                  | Route 34 swarms. Post-game: swarms start after you get the National Pokédex.                                                                     |
| Cute Charm             | Clefairy          | Magic Guard            | Mt. Moon in Kanto. Post-game.                                                                                                                    |
| Cute Charm             | Jigglypuff        | None                   | Routes 3 and 4 in Kanto. Post-game.                                                                                                              |
| Cute Charm             | Lopunny           | Klutz                  | Evolve a Buneary from a Route 25 swarm. Post-game: swarms start after the National Pokédex.                                                      |
| Cute Charm             | Skitty            | Normalize              | Hoenn Field Pokéwalker route, which unlocks after the National Pokédex at 5,000 Watts. Post-game.                                                |
| Magnet Pull            | Magnemite         | Sturdy                 | Routes 38 and 39, or Routes 6 and 11 in Kanto.                                                                                                   |
| Static                 | Mareep            | None                   | Routes 32, 42, and 43.                                                                                                                           |
| Hustle                 | Togepi            | Serene Grace           | Hatch the egg from Professor Elm's aide in Violet City.                                                                                          |
| Vital Spirit           | Mankey            | Anger Point            | Route 42, or Route 9 in Kanto, HeartGold only.                                                                                                   |
| Vital Spirit or Hustle | Delibird          | None                   | Ice Path, SoulSilver only. Both of its abilities raise encounter levels.                                                                         |
| Illuminate             | Chinchou          | Volt Absorb            | Routes 26, 27, 41, and 47, New Bark Town, and several Kanto locations.                                                                           |
| Illuminate             | Staryu            | Natural Cure           | Route 47.                                                                                                                                        |
| Arena Trap             | Diglett           | Sand Veil              | Route 48, or Diglett's Cave and Vermilion City in Kanto.                                                                                         |
| No Guard               | Machop            | Guts                   | Goldenrod City, Mt. Mortar, Cliff Cave, or Rock Tunnel in Kanto.                                                                                 |
| Sticky Hold            | Grimer            | Stench                 | Routes 16, 17, and 18, or Celadon City in Kanto. Post-game.                                                                                      |
| Suction Cups           | Octillery         | Sniper                 | Evolve a Remoraid from Route 44 at level 25.                                                                                                     |
| Compound Eyes          | Butterfree        | None                   | Evolve a Caterpie from Routes 2, 30, and 31, Ilex Forest, or Viridian Forest in HeartGold. In SoulSilver, Caterpie is only in the National Park. |
| Compound Eyes          | Venonat           | Tinted Lens            | Route 43, Lake of Rage, National Park, or Routes 24 and 25 in Kanto.                                                                             |

> [!NOTE]
> The Pokéwalker is a hardware accessory that came bundled with HeartGold and SoulSilver. Used ones can be expensive, so Skitty often isn't a practical option.

> [!TIP]
> See [Cute Charm Glitch Mechanics](/hgss-cute-charm) for how to pick a Cute Charm lead for your trainer ID.

</Step>

<Step step={6}>

## Gather Other Useful Pokémon

These aren't required, but they make RNG hunts easier.

### A catcher

A Pokémon that can weaken and disable targets makes catching easier when you don't want to use your Master Ball.

- False Swipe always leaves the target with at least 1 HP. Get TM54 False Swipe in Dark Cave, or buy it at the Goldenrod Department Store for $2,000.
- Mean Look prevents the opposing Pokémon from fleeing.
- A move that puts the target to sleep or paralyzes it raises your catch rate.
- Common choices are Gallade, Smeargle, and Absol.

### Flame Body or Magma Armor

A Pokémon with Flame Body or Magma Armor in your party halves the time it takes your eggs to hatch.

| Pokémon | Ability                   | Where to get it                                                                |
| ------- | ------------------------- | ------------------------------------------------------------------------------ |
| Slugma  | Flame Body or Magma Armor | Hatch the egg from Primo in Violet City, or catch one on Routes 16, 17, or 18. |
| Magmar  | Flame Body                | Burned Tower, or the Safari Zone.                                              |

### An HM Buddy

Keep a Pokémon that knows the HMs that might block your path to an RNG target, so you don't have to swap moves on your main Pokémon. HeartGold and SoulSilver have eight HMs:

| HM   | Move       |
| ---- | ---------- |
| HM01 | Cut        |
| HM02 | Fly        |
| HM03 | Surf       |
| HM04 | Strength   |
| HM05 | Whirlpool  |
| HM06 | Rock Smash |
| HM07 | Waterfall  |
| HM08 | Rock Climb |

All of the following Pokémon can learn Surf, Strength, Whirlpool, Rock Smash, Waterfall, and Rock Climb:

| Pokémon   | Notes                                              |
| --------- | -------------------------------------------------- |
| Golduck   |                                                    |
| Poliwrath | Water Stone can be purchased from Pokéathlon Dome. |
| Smeargle  | Learns these moves via Sketch.                     |

</Step>

</Stepper>
`;export{e as default};