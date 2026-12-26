var e=`---
- title: "HeartGold and SoulSilver Starter RNG"
  navDrawerTitle: "Starter RNG"
  description: "Learn how to RNG starters in HeartGold and SoulSilver for shiny, high-IV Pokémon."
  slug: "retail-hgss-starter"
  category: "HeartGold and SoulSilver"
  section: "pokemon_rng"
  variant: "retail"
  addedOn: "2025-06-15"
  orderPriority: 1
- title: "Diamond, Pearl, and Platinum Starter RNG"
  navDrawerTitle: "Starter RNG"
  description: "Learn how to RNG starters in Diamond, Pearl, and Platinum for shiny, high-IV Pokémon."
  slug: "retail-dppt-starter"
  category: "Diamond, Pearl, and Platinum"
  section: "pokemon_rng"
  variant: "retail"
  addedOn: "2025-06-15"
  orderPriority: 1
---

<Gen4Reset />

<YouTubeTable
  videos={[
    {
      title: "Starter RNG",
      description: "Easy shiny starters, new method",
      id: "PMEuRlT83Qs",
    },
    {
      title: "3DS RNG",
      description: "Settings for playing on a 3DS",
      id: "-ayvPKWNkNw",
    },
  ]}
/>

<Stepper titles={["Set up", "Pick a starter", "Get the starter", "Calibrate"]}>

<Step step={0}>

## Set up

Choose the game and console you're playing below then continue to the next step.

<Gen4ShowIf game="Platinum">

> [!IMPORTANT]
> Platinum is the hardest and might have stability issues!

</Gen4ShowIf>

<Gen4ConfigSetup />

</Step>

<Step step={1}>

## Pick a starter

1. Fill out the tool below to find a starter that suits you.
2. If you can't find a starter you like, you can increase the min and max delays. This will increase the time to get the starter.

Shiny starters with high IV are unlikely to get in a reasonable amount of time. You'll have better chances aiming for a max of 3 perfect IVs.

<PickStarter4 />

</Step>

<Step step={2}>

## Prepare the save

<Gen4ShowIf game="Platinum">

> [!WARNING]
> Don't skip this, even though you'll change the date later. Saving on the max date prevents extra RNG advances when your save loads.

1. Set your console date to **<Gen4ShowIf isNdsDsi>12/31/2099</Gen4ShowIf><Gen4ShowIf is3dsNormalSettings is3dsAltSettings>12/31/2050</Gen4ShowIf>**.
2. Save at the location in the screenshots below.

</Gen4ShowIf>

<Gen4ShowIf game="Diamond">
  Save at the location in the screenshots below.
</Gen4ShowIf>
<Gen4ShowIf game="Pearl">
  Save at the location in the screenshots below.
</Gen4ShowIf>
<Gen4ShowIf game="HeartGold">
  Save at the location in the screenshots below.
</Gen4ShowIf>
<Gen4ShowIf game="SoulSilver">
  Save at the location in the screenshots below.
</Gen4ShowIf>

<EqualColumnTable>

| Diamond and Pearl                                                                                      | Platinum                                                                                                | HeartGold and SoulSilver                                                                          |
| ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| ![Diamond, Pearl, and Platinum save location](/images/Diamond-Pearl-Platinum/Starter/dpp-starter.webp) | ![Diamond, Pearl, and Platinum save location](/images/Diamond-Pearl-Platinum/Starter/plat-starter.webp) | ![HeartGold and SoulSilver save location](/images/HeartGold-SoulSilver/Starter/hgss-starter.webp) |

</EqualColumnTable>

## Prepare the console

1. Set your console date to **<Gen4ConsoleSetDateString format="date" />**.
2. Start setting your console time to **<Gen4ConsoleSetDateString format="time" />**, but don't confirm it just yet.

| Confirm time screen                                                    |
| ---------------------------------------------------------------------- |
| ![Confirm time screen](/images/HeartGold-SoulSilver/SetTimeScreen.jpg) |

## Hit your target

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
5. Immediately press \`A\` when the second timer to goes off.
6. If you're on Platinum, button mash to get your starter as fast as possible.

> [!TIP]
> If you don't have enough time to hit your seed, go back to the previous step and search for a Pokemon with a higher "Max Delay".

<Gen4EmbeddedTimer />

</Step>

<Step step={3}>

## Calibrate

1. Check your Pokemon stats.
2. If it matches your target, congratulations! You RNG'd your starter!
3. If not, type your Pokemon info into the form below and click "Generate".
4. Click "Calibrate" on the starter with the smallest delay offset.
5. If the delay offset is 0 but the advance offset isn't, load your save, stand still for a minute, then save again.
6. Try to hit your target again.
7. If the "Flip Delay" column is checked for the Pokemon you hit, take one of these actions:
   - For **Any game**, insert a GBA cart
   - For **HeartGold and SoulSilver**, use the touch screen to press the down and up arrows on the continue screen.
   - For **Diamond, Pearl, and Platinum**, click "New Game", then press \`B\` to return to the continue screen.
   - If you've flipped the delay, you need to keep flipping it every time.

> [!TIP]
> If you hit a delay offset of +1 or -1, you're on the wrong delay parity. Flip the delay using one of the methods above.

In Diamond, Pearl, and Platinum it is possible for the delay to randomly switch from even to odd, or vice versa. When this happens, keep trying until you get the target.

<CalibrateStarter4 />

</Step>

</Stepper>

## Credits

- Zaksabeast, Sorendog, EzPz, and RainingChain for various contributions to this tool
- Thanks to all [PokeFinder](https://github.com/Admiral-Fish/PokeFinder) contributors, whose work this tool is built upon.
- Chinese translation: xuanyelin, Hakuhiro.
- Italian translation: Fiask.
`;export{e as default};