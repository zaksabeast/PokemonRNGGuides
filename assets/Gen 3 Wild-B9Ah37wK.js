var e=`---
- title: "Pokémon Emerald Wild RNG"
  navDrawerTitle: "Wild RNG"
  description: "How to RNG wild Pokémon in Pokémon Emerald on a retail console for perfect IVs, natures, and shinies. Supports Feebas, Ditto, Safari Zone with Pokéblock, mass outbreaks, fishing, Rock Smash, painting reseeding and more."
  slug: "emerald-wild"
  category: "Emerald"
  section: "pokemon_rng"
  variant: "retail"
  addedOn: "2026-05-05"
  manual_bump: 1
- title: "Emerald Retail Wild RNG"
  description: "How to RNG wild Pokémon in Pokémon Emerald on a retail console for perfect IVs, natures, and shinies. Supports Feebas, Ditto, Safari Zone with Pokéblock, mass outbreaks, fishing, Rock Smash, painting reseeding and more."
  slug: "retail-emerald-wild"
  category: "Emerald"
  section: "pokemon_rng"
  variant: "retail"
  hideFromNavDrawer: true
- title: "实机野生乱数"
  description: "在真实主机上对野生宝可梦进行乱数操作"
  slug: "zh-retail-emerald-wild"
  category: "Emerald"
  section: "pokemon_rng"
  variant: "retail"
  hideFromNavDrawer: true
- title: "RNG Retail di Selvatici su Smeraldo"
  navDrawerTitle: "RNG Retail di Selvatici su Smeraldo"
  description: "Impara come Manipolare l'RNG di Pokémon selvatici su Pokémon Smeraldo su una console originale per IV perfette, nature, cromatici."
  slug: "it-retail-emerald-wild"
  category: "Emerald"
  section: "pokemon_rng"
  variant: "retail"
  hideFromNavDrawer: true
- title: "Smaragd Retail Wild RNG"
  navDrawerTitle: "Wild RNG"
  description: "Lerne, wie du wilde Pokémon in Pokémon Smaragd auf einer Retail-Konsole für perfekte IVs, Wesen und Shinies RNGst."
  slug: "de-retail-emerald-wild"
  category: "Emerald"
  section: "pokemon_rng"
  variant: "retail"
  hideFromNavDrawer: true
---

<ShowIf slug="de-retail-emerald-wild">

> [!CAUTION]
> Diese Übersetzung ist veraltet!

</ShowIf>

<ShowIf slug="it-retail-emerald-wild">

> [!CAUTION]
> Questa traduzione è obsoleta!

</ShowIf>

<ShowIf slug="zh-retail-emerald-wild">

> [!CAUTION]
> 这个翻译已经过时了！

</ShowIf>

## General Overview

Wild Pokémon are encountered by using the Sweet Scent move, fishing or using Rock Smash. Manipulating wild encounter only requires 1 frame-perfect input. Calibrating is fast and reliable.
Wild Pokémon can be captured with the Pokéball of your choice.

There are some canveats however:

- Not all Pokémon stats and natures combinations are possible. Most notably, a Pokémon with 6 perfects IVs generated from a wild encounter can have only 9 possible natures (Calm, Careful, Docile, Hardy, Lax, Modest, Naive, Rash, Timid) and it can only be shiny for 16 specific PSV (TID/SID combo).
  - The shininess restriction can be bypassed with ACE by temporarily changing your TID/SID.
  - [RNG-manipulated Egg Pokémon](/retail-emerald-egg) don't have nature and shininess restrictions.
- The Pokémon generated from a specific setup and input sequence is not always the same. There are typically 3 possible outcomes (known as [methods](/gba-methods)): Wild-1, Wild-2, Wild-4. Carefully choosing your [lead Pokémon](/gba-methods-lead-impact) can increase the likelikhood of hitting a specific method.

If you only want a shiny Pokémon without specific IVs or a particular nature, use the [simplified Wild RNG shiny guide](/emerald-wild-shiny).

<Wild3ShowInstructionsControl />

<Wild3Instructions>

## Steps Overview

- **Step 1:** Determine the best setup (map, advance, lead) to obtain the target Pokémon.
- **Step 2:** Optional: Create a Battle Video (possibly combined with Painting Reseeding) to speedup RNG manipulation attempts.
- **Step 3:** Catch Pokémon and calibrate until obtaining the target Pokémon.

If you already know your target advance and setup, you can skip to Step 2 directly. If you have already created a Battle Video, skip to Step 3.

</Wild3Instructions>

<Stepper titles={["Find Best Setup", "Create Battle Video & More", "Catch and Calibrate"]}>

<Step step={0}>

### Find Best Setup

<Wild3Instructions>

Determine the best setup (map, advance, lead) to obtain the target Pokémon.

1. Fill the criterias of the Target Pokémon (ex: shiny, IVs, nature).
1. Specify the considered setups (ex: considered maps, leads, mass outbreaks).
   - TID/SID are only relevant if aiming for a shiny Pokémon. How to [find your SID](/gen3-sid/).
1. Press "Generate" to create a list of Pokémon respecting the criterias.
1. Select a Target Pokémon, ideally one with high Likelihood and low advances.
1. Select one of the setups for the selected Target Pokémon, ideally one with high Likelihood.
   - The same Target Pokémon often has multiple ways to be obtained, some easier and more reliable than others.

</Wild3Instructions>

<Wild3TargetSetupSearcher_WithSetTargetSetup />

</Step>

<Step step={1}>

<EmeraldWildAceChangeSid_WithTargetSetup />

### Create Battle Video

<Wild3Instructions>

Battle Video is a RNG technique to save and restore the RNG state. Using that technique, players only need to wait the full delay of their RNG manipulation once. Afterwards, each retry is very quick.

After winning or losing a battle at the Battle Frontier, players can record their battle. The RNG state at the start of the battle is saved into the battle record. Players can watch their battle anywhere by opening their trainer card and selecting "Battle Record". By doing so, the current RNG state is reseeded with the RNG state at the start of the recorded battle.

Creating a Battle Video is optional if Painting Reseeding is not used.

Use **Skip Battle Video** at the start of this step when the selected setup does not require Painting Reseeding.

</Wild3Instructions>

<EmeraldWildPaintingReseeding_WithTargetSetup />

</Step>

<Step step={2}>

### Catch and Calibrate

<Wild3Calib_WithTargetSetupAndBattleVideo />

</Step>

</ Stepper>

## Credits

- RainingChain: Research about cycle range to estimate method likelihood. Creation of the multi-lead searcher, multi-method generator, and the web UI tool.
- E-Sh4rk, Mettrich, Merrp, Sleipnir17, Shao, and other people who worked on [Emerald ACE research](https://e-sh4rk.github.io/).
- Sorendog: Original Wild generation tool.
- Shao: Function to calculate cycles taken by modulo operations.
`;export{e as default};