import type { Gen4GameVersion } from "~/types/games";
import type { Location } from "../encounters/wild/locations";

type SweetScentBlocker = "fog" | "darkness" | "dailyWeather";

const sweetScentBlockers: Partial<Record<Location, SweetScentBlocker>> = {
  "Mt. Coronet Upper B1F": "fog",
  "Route 210 (North)": "fog",
  "Turnback Cave Entrance": "fog",
  "Turnback 1st Pillar": "fog",
  "Turnback 2nd Pillar": "fog",
  "Victory Road 1F Back 2": "fog",

  "Wayward Cave 1F": "darkness",

  "Route 213": "dailyWeather",
};

const platinumFogLocations: readonly Location[] = [
  "Lost Tower 3F",
  "Lost Tower 4F",
  "Lost Tower 5F",
];

export const getSweetScentBlocker = (
  game: Gen4GameVersion,
  location: Location,
): SweetScentBlocker | null => {
  if (game === "Platinum" && platinumFogLocations.includes(location)) {
    return "fog";
  }

  return sweetScentBlockers[location] ?? null;
};

export const locationsWithoutSweetScent: readonly Location[] = [
  "Acuity Lakefront",
  "Mt. Coronet Summit",
  "Oreburgh Gate B1F",
  "Route 212 (South)",
  "Route 215",
  "Route 216",
  "Route 217",
  "Route 227",
  "Route 228",
  "Stark Mountain",
];
