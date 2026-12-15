var e=`---
title: "How Audio Affects Wild Methods in Emerald"
navDrawerTitle: "Methods & Audio"
description: "How the music, weather, map, and animation timing affect wild methods in Emerald."
slug: "gba-methods-audio"
category:
  - "Emerald"
section: "technical_info"
orderPriority: 4
addedOn: "2026-12-07"
---

<Gist>
  Gist: How the song, weather, map internal ID, and animations influence wild
  Pokémon generation in Emerald.
</Gist>

## Prerequisite

Read [Lead Impact on Wild Methods in Emerald](/gba-methods-lead-impact) and its prerequisites first.

## Overview

The game updates audio and visuals, prepares the wild encounter, and then generates the Pokémon. Where a VBlank occurs during Pokémon generation determines which method is triggered (for example, Wild-1, Wild-2, or Wild-4). A VBlank occurs every 280,896 cycles.

Players can influence the triggered method by changing:

- The CPU cycles spent **preparing the wild encounter**, primarily through their lead Pokémon. The fastest and slowest leads differ by ~71,000 cycles for a typical encounter.
- The CPU cycles spent **before Pokémon generation**, which this article covers.

Reminder: Fewer cycles increase the chance of triggering Wild-1, while more cycles increase the chance of triggering Wild-2.

## Map internal ID

When preparing an encounter, the game must fetch the wild encounter header for the current map. A map farther down the list requires more work (more cycles).

For example, Golbat can be caught in both Victory Road 1F and Steven's Cave in Meteor Falls. Catching a Wild-1 Golbat is more likely in Victory Road 1F because its smaller map internal ID requires fewer lookup cycles.

| Map             | Internal ID | Lookup cycles |
| --------------- | ----------- | ------------- |
| Victory Road 1F | 19          | 1,766         |
| Steven's Cave   | 123         | 10,930        |

## Music

The game updates the current music before the encounter. The work depends on the song and its playback position. On retail hardware, it's very difficult to line up a specific audio position with a specific target RNG advance.

Still, it's possible to significantly increase the odds of a particular method by selecting the optimal song.

For example, when fishing on Route 102, the song playing may be the route's normal music, the bike song, or the surf song. The route's normal music has a median of **35,000 cycles**, while the bike song's median is **48,500 cycles**.

For that particular map, the route's normal music is more likely than the bike song to trigger Wild-1 because it requires fewer cycles on average.

Sound effects also have a big impact on work. Rock Smash and fishing have no sound effect when the encounter starts, so their minimum is much lower (**9,000 cycles**) than Sweet Scent's (**24,500 cycles**). All actions have around the same maximum cycles caused by audio (**~68,000 cycles**).

## Weather effects

Weather also impacts the audio work. These measurements come from Route 119, using Sweet Scent on land while the map song plays:

| Weather      | Minimum cycles | Median cycles | Maximum cycles |
| ------------ | -------------- | ------------- | -------------- |
| Sunny        | 36,000         | 49,000        | 64,000         |
| Thunderstorm | 46,000         | 52,000        | 66,000         |
| Rain         | 47,000         | 53,000        | 66,000         |

Sunny weather is more likely than rain to trigger Wild-1 because it requires fewer cycles.

## Mono vs stereo audio

Surprisingly, switching between Mono and Stereo audio does not change the CPU cycles spent generating audio. The game still generates both the left and right audio channels in Mono mode. It sends both channels to the GBA sound hardware, which combines them for mono output. That final mixing happens in the sound card, so it does not change the CPU cycle count or the wild method.

## Animation updates

Tile animations are split into groups. On a given frame, only one of these general tile groups is updated. The sequence repeats every 16 frames.

Other animations, such as weather and player-sprite updates, can occur on the same frame.

| Frame position in the sequence | Tile update     | Added cycles |
| ------------------------------ | --------------- | ------------ |
| 0                              | Flowers         | ~250         |
| 1                              | Water           | ~1,500       |
| 2                              | Sand-water edge | ~530         |
| 3                              | Waterfall       | ~340         |
| 4                              | Land-water edge | ~530         |
| 5-15                           | No update       | 0            |

## Other work during VBlank

VBlank involves other work that this guide does not explore in detail. The approximate cycle ranges below depend on what needs updating in a given frame:

- Copying queued sprite images (ex: moving NPCs) takes **0 to ~21,500 cycles**.
- Processing queued memory copies and fills takes **0 to 11,700 cycles**.
- Transferring sprite attributes takes **~2,750 cycles**.
- Transferring palette data takes **~2,200 cycles**.
- Updating background scrolling takes **~1,000 cycles**.

Overall, the quickest non-audio work is underwater in Route 126 with **~9,000 cycles**. The slowest occurs while surfing on Route 119 during a thunderstorm, at **~80,000 cycles**.

## Conclusion

Depending on the map, song, weather, and animation timing, the game spends roughly **22,000 - 141,000 cycles** while preparing the encounter. Including the choice of lead Pokémon gives players control over a range of roughly **190,000 cycles**, which they can use to influence wild methods.

## Credits

- RainingChain for the cycle research and article.
- [pret team](https://github.com/pret/pokeemerald) for the Emerald decompilation.
`;export{e as default};