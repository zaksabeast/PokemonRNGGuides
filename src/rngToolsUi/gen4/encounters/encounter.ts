import { range } from "lodash-es";
import type { EncounterSlotLevel, Species, Static4Method } from "~/rngTools";
import type { Location } from "./wild/locations";

export type Encounter = {
  species: Species;
  minLevel: number;
  maxLevel: number;
  isFixedGender: boolean;
  method: Static4Method;
  offset?: number;
  form?: number;
  label?: string;
  location?: Location;
};

type LevelRange = Pick<Encounter, "minLevel" | "maxLevel">;

export const getSlotPerLevel = ({
  minLevel,
  maxLevel,
}: LevelRange): EncounterSlotLevel[] => {
  const levels = range(minLevel, maxLevel + 1);

  return levels.map((level, encounter_slot) => ({
    encounter_slot,
    level,
    time_of_day: undefined,
  }));
};
