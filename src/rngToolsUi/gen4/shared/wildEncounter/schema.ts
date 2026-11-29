import { z } from "zod";
import { Gen3GameVersions } from "~/types/games";
import { species } from "~/types/species";
import { locations } from "~/rngToolsUi/gen4/encounters/wild/locations";

export const wildEncounterSchema = z.object({
  location: z.enum(locations),
  species: z.enum(species),
  swarmActive: z.boolean(),
  dualSlotGame: z.enum(Gen3GameVersions).nullable(),
  shouldReplaceTrophyGarden: z.boolean(),
  newestTrophyGardenSpecies: z.enum(species),
  olderTrophyGardenSpecies: z.enum(species),
});

export type WildEncounterFormState = z.infer<typeof wildEncounterSchema>;

export const initialEncounterModifiers = {
  swarmActive: false,
  dualSlotGame: null,
  shouldReplaceTrophyGarden: false,
  newestTrophyGardenSpecies: "Jigglypuff",
  olderTrophyGardenSpecies: "Clefairy",
} as const satisfies Partial<WildEncounterFormState>;
