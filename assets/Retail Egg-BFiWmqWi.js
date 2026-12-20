var e=`---
title: "Retail Emerald Egg RNG"
navDrawerTitle: "Egg RNG"
description: "Learn how to Retail RNG eggs in Pokémon Emerald using the Daycare. Get perfect IVs, natures, and shinies."
slug: "retail-emerald-egg"
category: "Emerald"
section: "pokemon_rng"
variant: "retail"
addedOn: "2025-05-18"
---

<YouTubeTable
  videos={[
    {
      title: "Getting Shiny Eggs",
      id: "yNWmpMTBOlc",
    },
    {
      title: "Getting Pefect IVs",
      id: "Kdqbl08xmVQ",
    },
    {
      title: "Match Call Trainers by El Terapagos Mexicano",
      id: "oQl6Knrydnc",
    },
  ]}
/>

<Stepper titles={["PokeNav", "Setup", "Pick Target", "Get PID", "Pick IVs", "Get Stats"]}>

<Step step={0}>

## PokeNav

1. Register as many trainers to the PokeNav as possible.
2. Open the PokeNav Match Call feature and select all the trainers you registered in the tool below.
3. Set "Battery" in the tool below:
   - **Dry** if loading your save shows "The internal battery has run dry. The game can be played. However, clock-based events will no longer occur."
   - **Live** if your save loads without that message.
4. If your battery is live, set "Max load time (seconds)" to the longest time it takes you to load your save after resetting.
5. Proceed to the next step.

  <PokeNavInput />
</Step>

<Step step={1}>

## Step 1: Prepare

1. Optional, but highly recommended: Put a Pokemon with Lightning Rod and Flame Body in your party.
   - Electrike with Lightning Rod is on Route 110, just South of Mauville.
   - Slugma with Flame Body is in Fiery Path, just North of Mauville.
2. Buy at least 3 normal repels from Verdanturf.
3. Go to the Daycare and withdraw any Pokemon currently there.
4. Stand in front of the top right edge of the white path on Route 118.
5. Use the first repel.

![White Path](/images/Emerald/Retail-Egg/start-point.webp)

## Step 2: Deposit Pokemon

1. Walk left until you're in front of the Daycare, then walk up until you're in front of the Daycare lady.
2. Deposit your parent Pokemon into the Daycare.
3. Exit the Daycare.
4. Talk to the Daycare Man to get the egg compatibility and write it down for later.

## Step 3: Get into position

1. Walk to Verdanturf and run around.
2. Use the second repel.
3. Run around Verdanturf and use the third repel.
4. Stand next to the tree closest to the PokeCenter (screenshot below).
5. Walk back and forth on the two tiles in front of the PokeCenter until the repel wears off.
6. Save the game and proceed to the next step.

![PokeCenter](/images/Emerald/Retail-Egg/end-point.webp)

</Step>

<Step step={2}>

## Pick a Target

1. Enter your egg details in the tool below and press "Generate".
2. If you don't know the parent IVs, leave them blank.
3. Press "Select" on the target Pokemon you want to hatch.

  <RetailEmeraldHeldEgg />
</Step>

<Step step={3}>

## Step 1: RNGing the PID

1. Make sure the Lightning Rod Pokemon is in the front of your party and save.
2. Start the timer below.
3. When first timer goes off, soft reset your game and load your save as fast as possible.
4. Walk back and forth on the two tiles in front of the PokeCenter for 9 steps. **DO NOT** move anywhere else.
   - <Flex gap={16}>
       <Image
         pixelated
         alt="Tile 1"
         src="/images/Emerald/Retail-Egg/tile1.webp"
       />
       <Image
         pixelated
         alt="Tile 2"
         src="/images/Emerald/Retail-Egg/tile2.webp"
       />
     </Flex>
5. Open and close the Pokedex this many times: **<RetailEmeraldEggStateText item="pokedex" />**
6. Take 1 step on the **same two tiles** when the timer goes off.
7. Check if the Daycare man has an egg and you got your expected PokeNav call:
   - **No call (timer):** No call will come, so only check for the egg.
   - **Call uncertain:** You'll get either the listed call or no call. Either one counts.
8. If both match, save the game. If not, go to the "Calibrate" section below.

> [!TIP]
> With a live battery, the game can't make PokeNav calls from about 10 to 19 minutes after you load your save. The egg still works, but targets in that range show "No call (timer)" and "Call uncertain" near its edges. If you want the call to confirm your egg, pick a target that doesn't show either tag.

<CalibrateHeldEggTimer />

## Step 2: Calibrate

1. Pick up your egg from the daycare man and hatch it. If it's shiny, proceed to the next step.
2. If the egg wasn't shiny, fill in the tool below with the match call and egg nature.
3. Press "Find matching eggs" to view a list of possible eggs.
4. Press "Calibrate" on the egg with the offset closest to 0 to adjust the timer.
5. Restart the PID RNG process.

> [!TIP]
> No results? You may be outside the search window or miscounted Pokedex opens.
>
> - **Advance range:** expands how far from your target the tool searches.
> - **Pokedex range:** checks nearby counts if you miscounted openings.
> - **Still failing?** Every 128 steps, the game checks your party's friendship, which can throw off the RNG. To offset it, pick up or reject your current egg, save, and restart the RNG from the beginning.

<CalibrateHeldEgg />

</Step>

<Step step={4}>

## Picking IVs

1. Fill in the tool below. Leave any parent IV empty if you do not know it.
2. Press "Generate" to get a list of possible IVs.
3. Press "Select" on the target Pokemon you want to hatch.

  <RetailEmeraldPickupEgg />
</Step>

<Step step={5}>

## Step 1: RNGing the IVs

1. Stand next to the Daycare man and save.
2. Start the timer below.
3. When the first timer goes off, soft reset your game, load your save, and talk to the Daycare man as fast as possible.
4. Continue the dialogue until you see the text "Take good care of it".
5. When the second timer goes off, press \`A\` to receive the egg.
6. Hatch the egg.

<CalibratePickupEggTimer />

## Step 2: Calibrate

1. Enter the stats in the tool below and press "Find hatched egg".
2. If the result with offset 0 matches your target stats and method, congratulations! You got your egg!
3. If the result with offset 0 doesn't match your target method, try again without calibrating.
4. If there is not a result with offset 0, click "Calibrate" on the result with the offset closest to 0 to adjust the timer.
5. Restart the IV RNG process.

  <CalibratePickupEgg />
</Step>

</Stepper>

---

## Need Help?

Stuck on the RNG? Press the button below to copy your current tool state, then paste it in Discord when asking for help.

<RetailEmeraldEggDebugButton />

## Credits

- Zaksabeast for writing this web tool.
- Lincoln for the [PokeNav tool](https://github.com/Lincoln-LM/PokeNav-Egg-RNG-Tool), which this tool is based on.
- Thanks to all [PokeFinder](https://github.com/Admiral-Fish/PokeFinder) contributors, which this tool is based on.
- El Terapagos Mexicano, jafet0022, and everyone who contributed to [this Discord thread](https://discord.com/channels/285269328469950464/1257368429107875992), which is filled with lots of retail Emerald egg research and info.
- Chinese translation: xuanyelin, Hakuhiro.
- German translation: Parasite on Discord.
`;export{e as default};