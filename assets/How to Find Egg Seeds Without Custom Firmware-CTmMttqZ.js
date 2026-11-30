var e=`---
- title: "How to Find Egg Seeds in Ultra Sun and Ultra Moon Without Custom Firmware"
  navDrawerTitle: "Find Egg Seeds"
  description: "Find egg seeds for Egg RNG in Ultra Sun and Ultra Moon using the Magikarp Method — no CFW needed."
  slug: "retail-usum-egg-seed-no-cfw"
  category: "Ultra Sun and Ultra Moon"
  section: "rng_technique"
  variant: "retail"
- title: "How to Find Egg Seeds in Sun and Moon Without Custom Firmware"
  navDrawerTitle: "Find Egg Seeds"
  description: "Find egg seeds for Egg RNG in Sun and Moon using the Magikarp Method — no CFW needed."
  slug: "retail-sm-egg-seed-no-cfw"
  category: "Sun and Moon"
  section: "rng_technique"
  variant: "retail"
  canonical: "retail-usum-egg-seed-no-cfw"
---

\`\`\`
This guide is for those who do not have access to CFW or homebrew. If you have CFW or homebrew, you can start RNGing right away! Refer to the appropriate guide for the method you want to use.
\`\`\`

## Tools

- [3DSRNGTool](https://github.com/wwwwwwzx/3DSRNGTool/releases)

There are two ways to find egg seeds. If you have never collected or rejected an egg at the nursery, use the 8 Magikarp method. The Eevee gift egg does not count. Otherwise, use the 127 Magikarp method.

## Step 1: Setup for 127 Magikarp Method

\`\`\`
If you have never accepted or rejected an egg at the nursery, skip to the 8 Magikarp method instead.

The gift Eevee egg from the nursery does not count!
\`\`\`

1. Get two Magikarp, one female and one male, of different natures. Note which gender has which nature.
   - For faster egg generation, use Magikarps of different languages and different OT/TIDs. The Oval Charm helps eggs generate faster.
2. Get 2 everstones for both Magikarp to hold.

## Step 2: Finding Egg Seeds (127 Magikarp Method)

1. Deposit the Magikarp, both holding everstones, into the nursery.
2. Run around until there’s an egg ready to pick up.
3. Save the game _before_ picking up the egg. This step is very important!
4. Accept the egg and hatch it. Check its nature and compare it to the parents' natures.
   - If it matches the male Magikarp, note \`0\`.
   - If it matches the female Magikarp, note \`1\`.
5. Soft reset with \`L + R + Start\` to when the egg was ready to pick up.
6. Reject the egg this time. Repeat from #2 until you have 127 \`0\`s or \`1\`s noted down in order. Soft reset to be back to your last egg again.
7. Open 3DSRNGTool, click on "Tools" then "Gen7 Egg Seed Finder". Copy/paste or type in your list of \`0\`s and \`1\`s.
8. Click "Go!" and wait for the search to finish. It shouldn't take long and you will get one result.

## Step 3: Verifying Egg Seeds (127 Magikarp Method)

1. The egg seeds given are from _before_ you started collecting/rejecting the 127 eggs. Now find what egg seed you are currently on.
2. In 3DSRNGTool, input your egg seeds into the "Current Status" area in order. Fill out "Parents Information" according to the Magikarp you used.
3. Click on "Frame Range" and input 123 as the starting number. Then click "Calculate".
4. To double-check the correct frame, reject the egg and remove the Magikarp from the nursery. Save your game!
5. Replace both Magikarp back into the nursery, but ensure neither is holding anything.
6. Run around until an egg is ready and accept it.
7. Hatch the egg and check if the nature matches frame 123 or 124. If it does, congrats! You now know your egg seeds and can continue with egg RNG.
   - If the nature does not match, your egg seeds were incorrect. You will need to redo the 127 eggs to get the correct seeds.
   - Right-click on the frame that matched and choose "Set as Current Status" to update the "Current Status" with your egg seeds.
8. Soft reset, and you can then egg RNG following the [Masuda Method/Shiny Charm Egg RNG Guide](/retail-usum-egg-mmsc).

## Step 1: Setup for 8 Egg Method

\`\`\`
For this method, you must not have rejected or accepted an egg from the nursery.

The gift Eevee egg does not count!
\`\`\`

1. Get a Magikarp and a Ditto of the same language.
2. Save your game, then deposit both Pokémon into the nursery. Ensure neither is holding an item.

## Step 2: Finding Egg Seeds (8 Egg Method)

1. Collect 8 eggs in a row and hatch them. Do NOT save your game or reject any eggs during this process.
2. Open 3DSRNGTool, click on "Tools" then "Gen7 Egg Seed Finder".
3. Choose the 8 natures you got in order from the dropdown list. There should be 8 numbers in the "Nature List".
4. Click "Search", and when it's done, you will have your egg seeds.

## Step 3: Verifying Egg Seeds (8 Egg Method)

1. The egg seeds given are from _before_ you started collecting the 8 eggs. Now verify that the egg seed you got is correct.
2. In 3DSRNGTool, input your egg seeds into the "Current Status" area in order. Fill out "Parents Information" according to the Magikarp and Ditto you used.
3. Click on "Egg Number Range", set the initial number to 1, then click "Calculate".
4. Check the 8 eggs you hatched against the 8 eggs info in the output. If the natures and genders match for all 8 eggs, you have the correct egg seeds.
   - If they do not match, redo the 8 eggs. Double-check that the correct natures are entered in the order you accepted the eggs.
5. Soft reset, and you can then egg RNG following the [Masuda Method/Shiny Charm Egg RNG Guide](/retail-usum-egg-mmsc).

## Credits

- Chinese translation: xuanyelin, Hakuhiro.
`;export{e as default};