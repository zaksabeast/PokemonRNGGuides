import type { HgssRoamerRoute } from "~/rngTools";
import { isHgSs, type Gen4GameVersion } from "~/types/games";

// Where to save for each HGSS static encounter, keyed by encounter id.
// Sources: Serebii's HGSS gift and legendary pages, PLDH's HGSS gift, plot and trade guide,
// and Serebii's Rocket Hideout page.
const fossil = "Pewter City, in the Pewter Museum of Science";
const goldenrodGameCorner = "Goldenrod City, in the Goldenrod Game Corner";
const celadonGameCorner = "Celadon City, in the Celadon Game Corner";
const rocketHideoutB1F = "Mahogany Town, on B1F of the Team Rocket Hideout";
const embeddedTower = "Route 47, in the Embedded Tower";
const sinjohRuins = "the Sinjoh Ruins";
const whirlIslands = "the bottom floor of the Whirl Islands";
const bellTower = "Ecruteak City, at the top of the Bell Tower";
const primoEgg = "Violet City, where Primo gives the egg";

export const hgssStaticLocations: Record<string, string> = {
  "omanyte-20": fossil,
  "kabuto-20": fossil,
  "aerodactyl-20": fossil,
  "lileep-20": fossil,
  "anorith-20": fossil,
  "cranidos-20": fossil,
  "shieldon-20": fossil,
  "bulbasaur-5": "Pallet Town, in Professor Oak's Lab",
  "charmander-5": "Pallet Town, in Professor Oak's Lab",
  "squirtle-5": "Pallet Town, in Professor Oak's Lab",
  "treecko-5": "Saffron City, in the Silph Co. lobby",
  "torchic-5": "Saffron City, in the Silph Co. lobby",
  "mudkip-5": "Saffron City, in the Silph Co. lobby",
  "tentacool-15": "Cianwood City",
  "eevee-5": "Goldenrod City, in Bill's house",
  "dratini-dragons-den-15": "Dragon's Den, in the temple",
  "tyrogue-10": "Mt. Mortar, in the basement",
  "mareep-1": primoEgg,
  "wooper-1": primoEgg,
  "slugma-1": primoEgg,
  "mrmime-15": celadonGameCorner,
  "porygon-15": celadonGameCorner,
  "eevee-15": celadonGameCorner,
  "abra-15": goldenrodGameCorner,
  "ekans-15": goldenrodGameCorner,
  "sandshrew-15": goldenrodGameCorner,
  "dratini-game-corner-15": goldenrodGameCorner,
  "voltorb-23": rocketHideoutB1F,
  "geodude-21": rocketHideoutB1F,
  "koffing-21": rocketHideoutB1F,
  "electrode-23": "Mahogany Town, on B2F of the Team Rocket Hideout",
  "gyarados-30": "the Lake of Rage",
  "lapras-20": "Union Cave, in the deepest water (Fridays only)",
  "snorlax-50": "Route 11",
  "sudowoodo-20": "Route 36 (walk in from Violet City, not from Route 37)",
  "articuno-50": "the Seafoam Islands",
  "zapdos-50":
    "Route 10, outside the Power Plant (walk out of the Power Plant, not in from Route 9)",
  "moltres-50": "Mt. Silver",
  "mewtwo-70": "Cerulean Cave",
  "suicune-40": "Route 25, outside Bill's house",
  "rayquaza-50": embeddedTower,
  "kyogre-50": embeddedTower,
  "groudon-50": embeddedTower,
  "dialga-1": sinjohRuins,
  "palkia-1": sinjohRuins,
  "giratina-1": sinjohRuins,
  "lugia-70": whirlIslands,
  "lugia-45": whirlIslands,
  "hooh-45": bellTower,
  "hooh-70": bellTower,
  "latios-40": "Pewter City",
  "latias-40": "Pewter City",
};

export const getStatic4EncounterLocation = (
  game: Gen4GameVersion,
  encounterId: string | null | undefined,
): string | null => {
  if (!isHgSs(game) || encounterId == null) {
    return null;
  }
  return hgssStaticLocations[encounterId] ?? null;
};

// Roamers never move to the map the player was on before their current one.
// Sudowoodo and Zapdos have arrival directions above so that map isn't a roamer route.
// For most targets that map is a town, gate, or cave floor, so it doesn't matter.
// Lake of Rage only connects to Route 43.
const hgssStaticPreviousRoutes: Record<string, HgssRoamerRoute> = {
  "gyarados-30": { region: "Johto", route: "Route43" },
};

export const getHgssStaticPreviousRoute = (
  game: Gen4GameVersion,
  encounterId: string | null | undefined,
): HgssRoamerRoute | undefined => {
  if (!isHgSs(game) || encounterId == null) {
    return undefined;
  }
  return hgssStaticPreviousRoutes[encounterId];
};
