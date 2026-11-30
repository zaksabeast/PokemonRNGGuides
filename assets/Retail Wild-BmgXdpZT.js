var e=`---
title: "Diamond, Pearl, and Platinum Wild Pokémon RNG Guide"
navDrawerTitle: "Wild RNG"
description: "Learn how to RNG wild Pokémon in Diamond, Pearl, and Platinum for perfect IVs, natures, and shinies."
slug: "retail-dppt-wild"
category: "Diamond, Pearl, and Platinum"
section: "pokemon_rng"
variant: "retail"
isRoughDraft: true
orderPriority: 4
---

<Gen4Reset games="dppt" />

> [!NOTE]
> This guide is interactive and updates instructions based on your settings!

<Gist>Get shiny wild Pokémon with perfect IVs and natures.</Gist>

<Stepper titles={["Set up", "Pick a Pokémon", "Hit your seed", "Get the Pokémon"]}>

<Step step={0}>

## Set up

Choose the game and console you're playing below then continue to the next step.

<Gen4ConfigSetup />

</Step>

<Step step={1}>

## Pick a Pokémon

1. Fill out the tool below to find a Pokémon that suits you.
2. If you can't find a Pokémon you like, you can increase the min and max delays. This will increase the time to get the Pokémon.

<Wild4Searcher />

</Step>

<Step step={2}>

## Prepare the save

> [!WARNING]
> Don't skip step 1, even though you'll change the date later. Saving on the max date prevents extra RNG advances and swarm changes when your save loads.

> [!NOTE]
> If your target is from a swarm, replace step 1 by setting your console to **<Gen4ShowIf isNdsDsi>12/30/2099</Gen4ShowIf><Gen4ShowIf is3dsNormalSettings is3dsAltSettings>12/30/2050</Gen4ShowIf>** at 11:50 PM. Follow the [swarm guide](/retail-dppt-swarm), which waits for midnight. Once the swarm is active, continue from step 2.

1. Set your console date to **<Gen4ShowIf isNdsDsi>12/31/2099</Gen4ShowIf><Gen4ShowIf is3dsNormalSettings is3dsAltSettings>12/31/2050</Gen4ShowIf>** on Diamond, Pearl, or Platinum.
2. Your party should have:
   - At least one Chatot with Chatter (two is optimal).
   - A Pokémon with Sweet Scent.
   - <Static4ShowIfLead lead="None">
       A lead Pokémon that doesn't affect encounters.
     </Static4ShowIfLead>
     <Static4ShowIfLead lead="Cutecharm">
       A lead Pokémon with the Cute Charm ability for your trainer's ID.
     </Static4ShowIfLead>
     <Static4ShowIfLead lead="Synchronize">
       A lead Pokémon with the Synchronize ability and <Static4SyncNature />{" "}
       nature.
     </Static4ShowIfLead>
3. Switch your Poketch to the Coin Flip app.
4. Go to the area where your target Pokémon appears.
5. Stand in the grass, or on a cave floor, where you can find wild Pokémon.

<Wild4ShowIfSweetScentBlocker blocker="fog">

> [!IMPORTANT]
> Sweet Scent doesn't work in fog. Use Defog in this area before you save.

</Wild4ShowIfSweetScentBlocker>

<Wild4ShowIfSweetScentBlocker blocker="darkness">

> [!IMPORTANT]
> Sweet Scent doesn't work in the dark. Use Flash in this area before you save.

</Wild4ShowIfSweetScentBlocker>

<Wild4ShowIfSweetScentBlocker blocker="dailyWeather">

> [!IMPORTANT]
> Sweet Scent doesn't work here in cloudy or rainy weather. If it isn't clear, set your console to another date, leave and re-enter the area, then save. Afterwards, set the max date again, load your save, and save again without leaving the area.

</Wild4ShowIfSweetScentBlocker>

## Quiet NPCs

Trainers who look around can advance the RNG while you flip coins. Defeating them stops this.

1. Defeat every trainer near the spot where you'll save.
2. If a trainer won't battle, use the VS Seeker.
3. Defeat **all** trainers the VS Seeker finds.

> [!IMPORTANT]
> Do not leave the area, or the trainers will reset.

## Save your game

Save in the area where your target Pokémon appears. The trainers stay quiet, so you don't need to defeat them again for later attempts.

## Prepare the console

1. Set your console date to **<Gen4ConsoleSetDateString format="date" />**.
2. Start setting your console time to **<Gen4ConsoleSetDateString format="time" />**, but don't confirm it just yet.

| Confirm time screen                                                    |
| ---------------------------------------------------------------------- |
| ![Confirm time screen](/images/HeartGold-SoulSilver/SetTimeScreen.jpg) |

## Hit your seed

<Gen4ShowIf is3dsNormalSettings>
  [Learn how to use the 3DS Helper here](/3ds-helper).
</Gen4ShowIf>

1. Simultaneously press \`A\` to set the console time and start the timer below.
2. <Gen4ShowIf is3dsNormalSettings>
     Exit the settings on your console, restart your console, and start the
     game.
   </Gen4ShowIf>
   <Gen4ShowIf is3dsAltSettings>
     Press \`Start\` to exit the Alt Settings on your console, then start the
     game.
   </Gen4ShowIf>
   <Gen4ShowIf isNdsDsi>
     Exit the settings on your console and restart your console.
   </Gen4ShowIf>
3. When the first timer ends, <Gen4ShowIf is3dsNormalSettings is3dsAltSettings>press \`L + R + Start + Select\` to soft reset the game.</Gen4ShowIf><Gen4ShowIf isNdsDsi>press \`A\` to start the game.</Gen4ShowIf>
4. Get to the screen where you load your save.
5. Immediately press \`A\` when the second timer goes off.

> [!TIP]
> If you don't have enough time to hit your seed, go back to the previous step and search for a Pokémon with a higher "Max Delay".

<Gen4EmbeddedTimer />

## Calibrate the seed

1. Click "Generate" below to generate a list of possible seeds you hit.
2. Flip the coin in the Poketch and click the heads or tails buttons below to filter results.
3. If you have one result left and it isn't your target seed, click "Calibrate".
4. Try to hit your target again.
5. If the "Flip Delay" column is checked for the Pokémon you hit, take one of these actions:
   - Insert a GBA cart.
   - Click "New Game", then press \`B\` to return to the continue screen.
   - If you've flipped the delay, you need to keep flipping it every time.

> [!TIP]
> If you don't see your seed, increase the delay and second offsets and try again.

<Gen4SeedCalibrator />

</Step>

<Step step={3}>

## Get your Pokémon

Follow these steps once you've hit your target seed.

1. **Immediately** open your party menu as fast as possible when the save loads.
2. Open Chatot's summary screen and enter the Chatter pitches below until you're 1 advance before your target.
3. Go back to the party menu and use Sweet Scent.
4. Catch your target Pokémon.

> [!TIP]
> If a roaming Pokémon appears instead of your target, pick a different target with a different seed. Your seed decides where roaming Pokémon are when your save loads.

<Gen4LcrngAdvanceFilter />

</Step>

</Stepper>

## Credits

- Fiask and Zaksabeast for writing this guide and tool.
- Thanks to all [PokeFinder](https://github.com/Admiral-Fish/PokeFinder) contributors, whose work this tool is built upon.
- Thanks to the [pokeplatinum](https://github.com/pret/pokeplatinum) contributors, whose research helped with this guide.
`;export{e as default};