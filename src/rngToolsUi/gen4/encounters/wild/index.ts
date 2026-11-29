import { Species, TimeOfDay } from "~/rngTools";
import { DpPt, Gen3GameVersion } from "~/types/games";
import { isFixedGender } from "~/types/gender";
import { Encounter } from "../encounter";
import { diamondEncounters } from "./diamond";
import { pearlEncounters } from "./pearl";
import { platinumEncounters } from "./platinum";
import { type Location } from "./locations";
import { type WildEncounter } from "./wildEncounter";

const gameEncounters = {
  Diamond: diamondEncounters,
  Pearl: pearlEncounters,
  Platinum: platinumEncounters,
};

type GrassSlot = WildEncounter["grass"]["slots"][number];

const TROPHY_GARDEN_LOCATION = "Trophy Garden";

const TROPHY_GARDEN_NEWEST_SLOT = 6;
const TROPHY_GARDEN_OLDER_SLOT = 7;

type TrophyGardenReplacements = {
  newest: Species;
  older: Species;
};

type WildEncounterOpts = {
  game: DpPt;
  location: Location;
  timeOfDay: TimeOfDay;
  swarmActive: boolean;
  radarActive: boolean;
  dualSlotCartridge: Gen3GameVersion | null;
  trophyGardenReplacements?: TrophyGardenReplacements | null;
};

const wildForms: Partial<Record<Species, number>> = {
  Shellos_West: 0,
  Shellos_East: 1,
  Gastrodon_West: 0,
  Gastrodon_East: 1,
};

const getGrassSlots = (game: DpPt, location: Location): GrassSlot[] => {
  const grassSlots = gameEncounters[game][location].grass.slots;

  return grassSlots.map((slot) => ({ ...slot }));
};

const toEncounter = ({ species, level }: GrassSlot): Encounter => ({
  maxLevel: level,
  minLevel: level,
  species,
  method: "DpptJ",
  form: wildForms[species],
  isFixedGender: isFixedGender(species),
});

export const getEncounters = ({
  game,
  location,
  swarmActive,
  timeOfDay,
  radarActive,
  dualSlotCartridge,
  trophyGardenReplacements,
}: WildEncounterOpts): Encounter[] => {
  const locationEncounters = gameEncounters[game][location];
  const slots = getGrassSlots(game, location);

  if (swarmActive) {
    slots[0].species = locationEncounters.swarm[0];
    slots[1].species = locationEncounters.swarm[1];
  }

  if (timeOfDay === "Day") {
    slots[2].species = locationEncounters.day[0];
    slots[3].species = locationEncounters.day[1];
  }

  if (timeOfDay === "Night") {
    slots[2].species = locationEncounters.night[0];
    slots[3].species = locationEncounters.night[1];
  }

  if (radarActive) {
    slots[4].species = locationEncounters.radar[0];
    slots[5].species = locationEncounters.radar[1];
    slots[10].species = locationEncounters.radar[2];
    slots[11].species = locationEncounters.radar[3];
  }

  if (dualSlotCartridge != null) {
    slots[8].species = locationEncounters.dualSlots[dualSlotCartridge][0];
    slots[9].species = locationEncounters.dualSlots[dualSlotCartridge][1];
  }

  if (location === TROPHY_GARDEN_LOCATION && trophyGardenReplacements != null) {
    slots[TROPHY_GARDEN_NEWEST_SLOT].species = trophyGardenReplacements.newest;
    slots[TROPHY_GARDEN_OLDER_SLOT].species = trophyGardenReplacements.older;
  }

  return slots.map(toEncounter);
};
