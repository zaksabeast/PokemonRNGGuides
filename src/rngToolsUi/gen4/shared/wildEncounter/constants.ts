import type { Species, TimeOfDay } from "~/rngTools";
import type { Location } from "~/rngToolsUi/gen4/encounters/wild/locations";

export const TIMES = ["Morning", "Day", "Night"] as const satisfies TimeOfDay[];

export const TROPHY_GARDEN = "Trophy Garden" satisfies Location;

export const TROPHY_GARDEN_DP = [
  "Clefairy",
  "Jigglypuff",
  "Meowth",
  "Chansey",
  "Eevee",
  "Porygon",
  "Cleffa",
  "Igglybuff",
  "Marill",
  "Azurill",
  "Plusle",
  "Minun",
  "Castform_Normal",
  "Bonsly",
  "MimeJr",
  "Happiny",
] as const satisfies Species[];

export const TROPHY_GARDEN_PT = [
  "Clefairy",
  "Jigglypuff",
  "Meowth",
  "Chansey",
  "Ditto",
  "Eevee",
  "Cleffa",
  "Igglybuff",
  "Marill",
  "Azurill",
  "Plusle",
  "Minun",
  "Castform_Normal",
  "Bonsly",
  "MimeJr",
  "Happiny",
] as const satisfies Species[];
