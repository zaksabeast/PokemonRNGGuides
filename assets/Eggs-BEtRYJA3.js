var e=`---
title: "Ultra Sun and Ultra Moon Egg RNG"
navDrawerTitle: "Egg RNG"
description: "Learn how to RNG eggs in Ultra Sun and Ultra Moon for perfect IVs, natures, and shinies."
slug: "usum-egg"
category: "Ultra Sun and Ultra Moon"
section: "pokemon_rng"
variant: "cfw-emu"
addedOn: "2026-12-03"
---

## Tools

- Optional: [A 3DS with PokeReader](/install-pokereader) or [Azahar with PokeReader](/install-pokereader-emu)

You can still use this guide without PokeReader, as long as you can find your egg seeds and TSV. See [Getting Your Egg Seeds Without CFW](/retail-usum-egg-seed-no-cfw).

## How Egg RNG Works

- **Egg seeds** are four numbers the game uses to decide what the next egg will be: its IVs, nature, ability, gender, and more. They change every time you accept or reject an egg.
- **TSV** (Trainer Shiny Value) is a number tied to your save file. An egg hatches shiny if its shiny value matches your TSV.

The tool uses your egg seeds to look ahead at upcoming eggs. You pick the one you want, then accept and reject eggs in the order the tool gives you until that egg is next.

## Masuda Method, Shiny Charm, or Neither?

Use this guide if you have at least one of these:

- **Masuda Method**: the two parents come from games in different languages.
- **Shiny Charm**

If you have neither, use the [Egg RNG without Masuda Method or Shiny Charm guide](/retail-usum-egg-no-mmsc) instead.

> [!NOTE]
> Why it matters: with either one, your egg seeds decide whether the egg is shiny. Without them, shininess is decided separately at the moment you accept the egg, which needs a different method.

<Stepper
  titles={["Find a Target", "Accept and Reject Eggs", "Get the Egg"]}
>

<Step step={0}>

## Getting Your Egg Seeds and TSV

### With PokeReader

1. Open PokeReader and find your TSV and TRV in the main RNG view.
2. Go to the Daycare view to find your egg seeds and whether you have the Shiny Charm.

### Without PokeReader

- To find your egg seeds without custom firmware, follow the [Find Egg Seeds guide](/retail-usum-egg-seed-no-cfw).
- With homebrew or custom firmware, back up your save with a save manager like Checkpoint and open it in PKHeX to see your egg seeds, TSV, and TRV.
- If you can't find your TSV or TRV, ask in the [Pokemon RNG Discord](https://www.discord.gg/d8JuAvg).

## Find a Target

1. Enter your four egg seeds in the same order PokeReader or your seed finder shows them, then enter your TSV and TRV.
2. Turn on "Masuda Method" if the parents are from games in different languages. Turn on "Shiny Charm" if you have it.
3. Choose the "Gender Ratio" of the Pokemon that will hatch. If you're breeding Nidoran or Volbeat/Illumise, pick "Nidoran or Volbeat/Illumise".
4. Turn on "Same Species" if both parents are the same species.
5. Fill in each parent's IVs, held item, and ability. If a parent is a Ditto, turn on "Ditto" for it. If you're breeding a genderless or male-only Pokemon with Ditto, enter Ditto as the female parent.
6. Set the filters for the egg you want, such as shiny or a specific nature, and click "Generate".
7. Click "Select" on the egg you want. A lower "Accepts + Rejects" number means fewer eggs to go through before you reach it.

> [!TIP]
> Shiny eggs can take a while to reach. If none of the results work for you, increase "Max Advances" to search further ahead.

<Gen7EggSearch />

</Step>

<Step step={1}>

## Deposit the Parents

1. Give each parent the held item you entered in the tool.
2. Leave both parents at the Nursery on Route 5.
3. Walk around until the Nursery lady has an egg for you.
4. Save your game in front of her before talking to her.

## Accept and Reject Eggs

1. Talk to the Nursery lady. Answer "Yes" to accept the egg or "No" to reject it, as shown below.
2. Click "Accepted, next egg" or "Rejected, next egg" to move on. Use "Previous" to look back at earlier eggs.
3. Walk around until she has another egg, and repeat until the tool says "All done". Then click "Continue".
4. If you have PokeReader, check that your egg seeds match the ones shown before each egg.
5. Save every so often so you don't lose your progress.

> [!WARNING]
> Follow the exact order shown. Accepting or rejecting eggs in a different order changes your egg seeds, and you won't get your target. Don't accept your target egg in this step.

<Gen7EggActions />

> [!TIP]
> If your egg seeds stop matching, enter your current egg seeds in the "Find a Target" step and pick a new target.

</Step>

<Step step={2}>

## Get the Egg

1. Walk around until the Nursery lady has the next egg. If you have PokeReader, check that your egg seeds match the ones below.
2. Accept the egg. This is your target.
3. Hatch the egg by walking around with it in your party.
4. To RNG another egg, click "Use as current egg seeds". The tool goes back to "Find a Target" with your new egg seeds already filled in.

<Gen7EggTargetSummary />

Congrats! You should now have the Pokemon you wanted.

## If You Didn't Get the Egg You Wanted

1. Check that your egg seeds were entered in the right order and that your TSV is correct.
2. Check the parents' IVs, held items, abilities, and Ditto settings in the tool, and that the parents in the Nursery are holding the right items.
3. Check the "Masuda Method" setting. The parents need to be from games in different languages.
4. Check that the "Shiny Charm" setting matches whether you have it.
5. Make sure you accepted and rejected the eggs in the exact order shown.

</Step>

</Stepper>

## Credits

- wwwwwwzx for [3DSRNGTool](https://github.com/wwwwwwzx/3DSRNGTool), which this tool's logic is based on.
- Chinese translation of the original egg guides: xuanyelin, Hakuhiro.
`;export{e as default};