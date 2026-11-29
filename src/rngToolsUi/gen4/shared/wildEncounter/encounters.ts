import type { EncounterSlotLevel, TimeOfDay } from "~/rngTools";
import type { DpPt } from "~/types/games";
import type { Encounter } from "~/rngToolsUi/gen4/encounters/encounter";
import { getEncounters } from "~/rngToolsUi/gen4/encounters/wild";
import { TIMES } from "./constants";
import type { WildEncounterFormState } from "./schema";

type WildEncounterOpts = WildEncounterFormState & { game: DpPt };

type AllSpeciesOpts = Omit<WildEncounterOpts, "species">;

const getEncountersAtTime = (
  opts: AllSpeciesOpts,
  timeOfDay: TimeOfDay,
): Encounter[] =>
  getEncounters({
    game: opts.game,
    location: opts.location,
    timeOfDay,
    swarmActive: opts.swarmActive,
    dualSlotCartridge: opts.dualSlotGame,
    radarActive: false,
    trophyGardenReplacements: opts.shouldReplaceTrophyGarden
      ? {
          newest: opts.newestTrophyGardenSpecies,
          older: opts.olderTrophyGardenSpecies,
        }
      : null,
  });

export const getWildEncounters = (opts: AllSpeciesOpts): Encounter[] =>
  TIMES.flatMap((timeOfDay) => getEncountersAtTime(opts, timeOfDay));

const getSpeciesSlotsAtTime = (
  opts: WildEncounterOpts,
  timeOfDay: TimeOfDay,
): EncounterSlotLevel[] => {
  const encounters = getEncountersAtTime(opts, timeOfDay);

  const slots = encounters.map((encounter, encounter_slot) => ({
    species: encounter.species,
    slotLevel: {
      encounter_slot,
      level: encounter.minLevel,
      time_of_day: timeOfDay,
    },
  }));

  return slots
    .filter((slot) => slot.species === opts.species)
    .map((slot) => slot.slotLevel);
};

export const getSpeciesSlots = (
  opts: WildEncounterOpts,
): EncounterSlotLevel[] =>
  TIMES.flatMap((timeOfDay) => getSpeciesSlotsAtTime(opts, timeOfDay));
