import JohtoKanto from "~/assets/johtoKanto.webp";
import {
  PixelImage,
  InteractableMap,
  MapTooltip,
  MapGlow,
  MapKeepScale,
  MapMarker,
  type MapFeature,
  type MapCaptureConfig,
  type Point,
} from "~/components";
import styled from "@emotion/styled";

type FeatureTemplate = {
  name: string;
  label: string;
  points: Point[];
};

// L'ordine conta: i luoghi speciali vanno per ultimi, così restano sopra città e route.
const CITIES_AND_ROUTES: FeatureTemplate[] = [
  {
    name: "cianwoodCity",
    label: "Cianwood City",
    points: [
      { x: 8.3, y: 56.1 },
      { x: 11.0, y: 56.1 },
      { x: 11.0, y: 66.1 },
      { x: 8.3, y: 66.1 },
    ],
  },
  {
    name: "olivineCity",
    label: "Olivine City",
    points: [
      { x: 15.1, y: 42.5 },
      { x: 19.8, y: 42.5 },
      { x: 19.8, y: 52.6 },
      { x: 15.1, y: 52.6 },
    ],
  },
  {
    name: "goldenrodCity",
    label: "Goldenrod City",
    points: [
      { x: 17.3, y: 56.2 },
      { x: 24.4, y: 56.2 },
      { x: 24.4, y: 66.1 },
      { x: 17.3, y: 66.1 },
    ],
  },
  {
    name: "ecruteakCity",
    label: "Ecruteak City",
    points: [
      { x: 21.8, y: 29.1 },
      { x: 26.7, y: 29.1 },
      { x: 26.7, y: 39.0 },
      { x: 21.8, y: 39.0 },
    ],
  },
  {
    name: "azaleaTown",
    label: "Azalea Town",
    points: [
      { x: 23.9, y: 74.7 },
      { x: 28.7, y: 74.7 },
      { x: 28.7, y: 80.5 },
      { x: 23.9, y: 80.5 },
    ],
  },
  {
    name: "violetCity",
    label: "Violet City",
    points: [
      { x: 28.3, y: 42.8 },
      { x: 33.2, y: 42.8 },
      { x: 33.2, y: 52.6 },
      { x: 28.3, y: 52.6 },
    ],
  },
  {
    name: "mahoganyTown",
    label: "Mahogany Town",
    points: [
      { x: 32.9, y: 33.8 },
      { x: 35.4, y: 33.8 },
      { x: 35.4, y: 39.0 },
      { x: 32.9, y: 39.0 },
    ],
  },
  {
    name: "cherrygroveCity",
    label: "Cherrygrove City",
    points: [
      { x: 32.8, y: 65.6 },
      { x: 37.5, y: 65.6 },
      { x: 37.5, y: 71.0 },
      { x: 32.8, y: 71.0 },
    ],
  },
  {
    name: "blackthornCity",
    label: "Blackthorn City",
    points: [
      { x: 41.3, y: 29.5 },
      { x: 45.7, y: 29.5 },
      { x: 45.7, y: 39.1 },
      { x: 41.3, y: 39.1 },
    ],
  },
  {
    name: "newBarkTown",
    label: "New Bark Town",
    points: [
      { x: 43.5, y: 65.6 },
      { x: 46.1, y: 65.6 },
      { x: 46.1, y: 71.0 },
      { x: 43.5, y: 71.0 },
    ],
  },
  {
    name: "viridianCity",
    label: "Viridian City",
    points: [
      { x: 64.4, y: 43.3 },
      { x: 69.4, y: 43.3 },
      { x: 69.4, y: 54.0 },
      { x: 64.4, y: 54.0 },
    ],
  },
  {
    name: "cinnabarIsland",
    label: "Cinnabar Island",
    points: [
      { x: 66.7, y: 81.8 },
      { x: 69.4, y: 81.8 },
      { x: 69.4, y: 87.5 },
      { x: 66.7, y: 87.5 },
    ],
  },
  {
    name: "palletTown",
    label: "Pallet Town",
    points: [
      { x: 66.7, y: 62.4 },
      { x: 69.4, y: 62.4 },
      { x: 69.4, y: 68.0 },
      { x: 66.7, y: 68.0 },
    ],
  },
  {
    name: "pewterCity",
    label: "Pewter City",
    points: [
      { x: 66.7, y: 19.2 },
      { x: 71.8, y: 19.2 },
      { x: 71.8, y: 29.5 },
      { x: 66.7, y: 29.5 },
    ],
  },
  {
    name: "celadonCity",
    label: "Celadon City",
    points: [
      { x: 78.6, y: 43.3 },
      { x: 83.6, y: 43.3 },
      { x: 83.6, y: 54.0 },
      { x: 78.6, y: 54.0 },
    ],
  },
  {
    name: "fuchsiaCity",
    label: "Fuchsia City",
    points: [
      { x: 78.6, y: 68.0 },
      { x: 83.6, y: 68.0 },
      { x: 83.6, y: 78.2 },
      { x: 78.6, y: 78.2 },
    ],
  },
  {
    name: "saffronCity",
    label: "Saffron City",
    points: [
      { x: 85.5, y: 38.5 },
      { x: 90.7, y: 38.5 },
      { x: 90.7, y: 49.1 },
      { x: 85.5, y: 49.1 },
    ],
  },
  {
    name: "vermilionCity",
    label: "Vermilion City",
    points: [
      { x: 85.5, y: 53.1 },
      { x: 90.7, y: 53.1 },
      { x: 90.7, y: 63.9 },
      { x: 85.5, y: 63.9 },
    ],
  },
  {
    name: "ceruleanCity",
    label: "Cerulean City",
    points: [
      { x: 85.5, y: 23.9 },
      { x: 90.7, y: 23.9 },
      { x: 90.7, y: 34.6 },
      { x: 85.5, y: 34.6 },
    ],
  },
  {
    name: "lavenderTown",
    label: "Lavender Town",
    points: [
      { x: 95.1, y: 43.4 },
      { x: 97.8, y: 43.4 },
      { x: 97.8, y: 49.1 },
      { x: 95.1, y: 49.1 },
    ],
  },
  {
    name: "route1",
    label: "Route 1",
    points: [
      { x: 67.6, y: 54.95 },
      { x: 68.75, y: 54.95 },
      { x: 68.75, y: 61.7 },
      { x: 67.6, y: 61.7 },
    ],
  },
  {
    name: "route2",
    label: "Route 2",
    points: [
      { x: 67.6, y: 39 },
      { x: 68.7, y: 39 },
      { x: 68.7, y: 42.65 },
      { x: 67.6, y: 42.65 },
    ],
  },
  {
    name: "route3",
    label: "Route 3",
    points: [
      { x: 72.2, y: 25.6 },
      { x: 76.4, y: 25.6 },
      { x: 76.4, y: 27.95 },
      { x: 72.2, y: 27.95 },
    ],
  },
  {
    name: "route4",
    label: "Route 4",
    points: [
      { x: 78.8, y: 25.7 },
      { x: 85.15, y: 25.7 },
      { x: 85.15, y: 28.05 },
      { x: 78.8, y: 28.05 },
    ],
  },
  {
    name: "route5",
    label: "Route 5",
    points: [
      { x: 86.4, y: 35.6 },
      { x: 87.6, y: 35.6 },
      { x: 87.6, y: 37.85 },
      { x: 86.4, y: 37.85 },
    ],
  },
  {
    name: "route6",
    label: "Route 6",
    points: [
      { x: 86.4, y: 50.05 },
      { x: 87.55, y: 50.05 },
      { x: 87.55, y: 52.4 },
      { x: 86.4, y: 52.4 },
    ],
  },
  {
    name: "route7",
    label: "Route 7",
    points: [
      { x: 84.05, y: 45.1 },
      { x: 85.1, y: 45.1 },
      { x: 85.1, y: 47.5 },
      { x: 84.05, y: 47.5 },
    ],
  },
  {
    name: "route8",
    label: "Route 8",
    points: [
      { x: 91.2, y: 45.2 },
      { x: 94.6, y: 45.2 },
      { x: 94.6, y: 47.4 },
      { x: 91.2, y: 47.4 },
    ],
  },
  {
    name: "route9",
    label: "Route 9",
    points: [
      { x: 91.2, y: 30.7 },
      { x: 95.2, y: 30.7 },
      { x: 95.2, y: 32.8 },
      { x: 91.2, y: 32.8 },
    ],
  },
  {
    name: "route10",
    label: "Route 10",
    points: [
      { x: 95.9, y: 39.1 },
      { x: 97.05, y: 39.1 },
      { x: 97.05, y: 42.65 },
      { x: 95.9, y: 42.65 },
    ],
  },
  {
    name: "route11",
    label: "Route 11",
    points: [
      { x: 92.89, y: 54.89 },
      { x: 95.81, y: 54.89 },
      { x: 95.81, y: 57.39 },
      { x: 92.89, y: 57.39 },
    ],
  },
  {
    name: "route12",
    label: "Route 12",
    points: [
      { x: 95.84, y: 50.01 },
      { x: 97.01, y: 50.01 },
      { x: 97.01, y: 64.7 },
      { x: 95.84, y: 64.7 },
    ],
  },
  {
    name: "route13",
    label: "Route 13",
    points: [
      { x: 91.21, y: 64.82 },
      { x: 97.09, y: 64.82 },
      { x: 97.09, y: 67.27 },
      { x: 91.21, y: 67.27 },
    ],
  },
  {
    name: "route14",
    label: "Route 14",
    points: [
      { x: 91.2, y: 67.4 },
      { x: 92.3, y: 67.4 },
      { x: 92.3, y: 76.6 },
      { x: 91.2, y: 76.6 },
    ],
  },
  {
    name: "route15",
    label: "Route 15",
    points: [
      { x: 84.1, y: 74.2 },
      { x: 91.1, y: 74.2 },
      { x: 91.1, y: 76.6 },
      { x: 84.1, y: 76.6 },
    ],
  },
  {
    name: "route16",
    label: "Route 16",
    points: [
      { x: 74.7, y: 50.05 },
      { x: 78.15, y: 50.05 },
      { x: 78.15, y: 52.4 },
      { x: 74.7, y: 52.4 },
    ],
  },
  {
    name: "route17",
    label: "Route 17",
    points: [
      { x: 74.67, y: 52.5 },
      { x: 75.84, y: 52.5 },
      { x: 75.84, y: 73.96 },
      { x: 74.67, y: 73.96 },
    ],
  },
  {
    name: "route18",
    label: "Route 18",
    points: [
      { x: 74.7, y: 74.05 },
      { x: 78.15, y: 74.05 },
      { x: 78.15, y: 76.55 },
      { x: 74.7, y: 76.55 },
    ],
  },
  {
    name: "route19",
    label: "Route 19",
    points: [
      { x: 79.4, y: 79.0 },
      { x: 80.5, y: 79.0 },
      { x: 80.5, y: 85.9 },
      { x: 79.4, y: 85.9 },
    ],
  },
  {
    name: "route20",
    label: "Route 20",
    points: [
      { x: 70.0, y: 83.6 },
      { x: 79.3, y: 83.6 },
      { x: 79.3, y: 85.9 },
      { x: 70.0, y: 85.9 },
    ],
  },
  {
    name: "route21",
    label: "Route 21",
    points: [
      { x: 67.6, y: 68.6 },
      { x: 68.6, y: 68.6 },
      { x: 68.6, y: 80.8 },
      { x: 67.6, y: 80.8 },
    ],
  },
  {
    name: "route22",
    label: "Route 22",
    points: [
      { x: 60.1, y: 50.1 },
      { x: 64.1, y: 50.1 },
      { x: 64.1, y: 52.2 },
      { x: 60.1, y: 52.2 },
    ],
  },
  {
    name: "route24",
    label: "Route 24",
    points: [
      { x: 88.8, y: 18.31 },
      { x: 90.01, y: 18.31 },
      { x: 90.01, y: 23.23 },
      { x: 88.8, y: 23.23 },
    ],
  },
  {
    name: "route25",
    label: "Route 25",
    points: [
      { x: 88.8, y: 15.7 },
      { x: 97.15, y: 15.7 },
      { x: 97.15, y: 18.3 },
      { x: 88.8, y: 18.3 },
    ],
  },
  {
    name: "route26",
    label: "Route 26",
    points: [
      { x: 58.08, y: 53.25 },
      { x: 59.58, y: 53.25 },
      { x: 59.58, y: 69.4 },
      { x: 58.08, y: 69.4 },
    ],
  },
  {
    name: "route27",
    label: "Route 27",
    points: [
      { x: 46.5, y: 67.4 },
      { x: 58.0, y: 67.4 },
      { x: 58.0, y: 69.4 },
      { x: 46.5, y: 69.4 },
    ],
  },
  {
    name: "route28",
    label: "Route 28",
    points: [
      { x: 53.2, y: 50.1 },
      { x: 57.5, y: 50.1 },
      { x: 57.5, y: 52.2 },
      { x: 53.2, y: 52.2 },
    ],
  },
  {
    name: "route29",
    label: "Route 29",
    points: [
      { x: 37.9, y: 66.9 },
      { x: 43.1, y: 66.9 },
      { x: 43.1, y: 69.8 },
      { x: 37.9, y: 69.8 },
    ],
  },
  {
    name: "route30",
    label: "Route 30",
    points: [
      { x: 35.8, y: 52.5 },
      { x: 36.7, y: 52.5 },
      { x: 36.7, y: 64.8 },
      { x: 35.8, y: 64.8 },
    ],
  },
  {
    name: "route31",
    label: "Route 31",
    points: [
      { x: 33.6, y: 49.1 },
      { x: 35.1, y: 49.1 },
      { x: 35.1, y: 51.0 },
      { x: 33.6, y: 51.0 },
    ],
  },
  {
    name: "route32",
    label: "Route 32",
    points: [
      { x: 29.2, y: 53.7 },
      { x: 30.2, y: 53.7 },
      { x: 30.2, y: 70.5 },
      { x: 29.2, y: 70.5 },
    ],
  },
  {
    name: "route33",
    label: "Route 33",
    points: [
      { x: 29.2, y: 75.3 },
      { x: 30.2, y: 75.3 },
      { x: 30.2, y: 78.5 },
      { x: 29.2, y: 78.5 },
    ],
  },
  {
    name: "route34",
    label: "Route 34",
    points: [
      { x: 22.6, y: 67.0 },
      { x: 23.6, y: 67.0 },
      { x: 23.6, y: 75.1 },
      { x: 22.6, y: 75.1 },
    ],
  },
  {
    name: "route35",
    label: "Route 35",
    points: [
      { x: 22.5, y: 46.9 },
      { x: 23.7, y: 46.9 },
      { x: 23.7, y: 55.65 },
      { x: 22.5, y: 55.65 },
    ],
  },
  {
    name: "route36",
    label: "Route 36",
    points: [
      { x: 22.48, y: 44.29 },
      { x: 27.92, y: 44.29 },
      { x: 27.92, y: 46.69 },
      { x: 22.48, y: 46.69 },
    ],
  },
  {
    name: "route37",
    label: "Route 37",
    points: [
      { x: 24.87, y: 39.85 },
      { x: 25.91, y: 39.85 },
      { x: 25.91, y: 44.13 },
      { x: 24.87, y: 44.13 },
    ],
  },
  {
    name: "route38",
    label: "Route 38",
    points: [
      { x: 17.22, y: 35.02 },
      { x: 21.4, y: 35.02 },
      { x: 21.4, y: 37.59 },
      { x: 17.22, y: 37.59 },
    ],
  },
  {
    name: "route39",
    label: "Route 39",
    points: [
      { x: 15.79, y: 34.89 },
      { x: 17.21, y: 34.89 },
      { x: 17.21, y: 41.93 },
      { x: 15.79, y: 41.93 },
    ],
  },
  {
    name: "route40",
    label: "Route 40",
    points: [
      { x: 13.5, y: 48.5 },
      { x: 14.7, y: 48.5 },
      { x: 14.7, y: 57.0 },
      { x: 13.5, y: 57.0 },
    ],
  },
  {
    name: "route41",
    label: "Route 41",
    points: [
      { x: 11.5, y: 57.2 },
      { x: 14.7, y: 57.2 },
      { x: 14.7, y: 64.6 },
      { x: 11.5, y: 64.6 },
    ],
  },
  {
    name: "route42",
    label: "Route 42",
    points: [
      { x: 27.2, y: 35.4 },
      { x: 32.4, y: 35.5 },
      { x: 32.4, y: 37.5 },
      { x: 27.2, y: 37.5 },
    ],
  },
  {
    name: "route43",
    label: "Route 43",
    points: [
      { x: 33.7, y: 26.8 },
      { x: 34.6, y: 26.8 },
      { x: 34.6, y: 32.9 },
      { x: 33.7, y: 32.9 },
    ],
  },
  {
    name: "route44",
    label: "Route 44",
    points: [
      { x: 35.8, y: 35.5 },
      { x: 40.9, y: 35.5 },
      { x: 40.9, y: 37.5 },
      { x: 35.8, y: 37.5 },
    ],
  },
  {
    name: "route45",
    label: "Route 45",
    points: [
      { x: 42.1, y: 43.0 },
      { x: 43.23, y: 43.0 },
      { x: 43.23, y: 60.17 },
      { x: 41.4, y: 60.17 },
      { x: 41.4, y: 58.1 },
      { x: 42.1, y: 58.1 },
    ],
  },
  {
    name: "route46",
    label: "Route 46",
    points: [
      { x: 40.01, y: 61.03 },
      { x: 41.19, y: 61.03 },
      { x: 41.19, y: 66.79 },
      { x: 40.01, y: 66.79 },
    ],
  },
  {
    name: "route47",
    label: "Route 47",
    points: [
      { x: 2.4, y: 61.8 },
      { x: 8.1, y: 61.8 },
      { x: 8.1, y: 69.3 },
      { x: 2.4, y: 69.3 },
    ],
  },
  {
    name: "route48",
    label: "Route 48",
    points: [
      { x: 2.4, y: 56.8 },
      { x: 5.9, y: 56.8 },
      { x: 5.9, y: 61.7 },
      { x: 2.4, y: 61.7 },
    ],
  },
  {
    name: "safariZone",
    label: "Safari Zone Gate",
    points: [
      { x: 2.2, y: 48.3 },
      { x: 5.9, y: 48.3 },
      { x: 5.9, y: 55.9 },
      { x: 2.2, y: 55.9 },
    ],
  },
  {
    name: "battleFrontier",
    label: "Battle Frontier",
    points: [
      { x: 12.1, y: 40.9 },
      { x: 14.2, y: 40.9 },
      { x: 14.2, y: 45.1 },
      { x: 12.1, y: 45.1 },
    ],
  },
  {
    name: "whirlIslands",
    label: "Whirl Islands",
    points: [
      { x: 13.7, y: 62.3 },
      { x: 14.7, y: 62.3 },
      { x: 14.7, y: 64.5 },
      { x: 13.7, y: 64.5 },
    ],
  },
  {
    name: "lighthouse",
    label: "Lighthouse",
    points: [
      { x: 18.1, y: 48.9 },
      { x: 19.1, y: 48.9 },
      { x: 19.1, y: 51.0 },
      { x: 18.1, y: 51.0 },
    ],
  },
  {
    name: "nationalPark",
    label: "National Park",
    points: [
      { x: 21.0, y: 40.9 },
      { x: 23.1, y: 40.9 },
      { x: 23.1, y: 45.2 },
      { x: 21.0, y: 45.2 },
    ],
  },
  {
    name: "ilexForest",
    label: "Ilex Forest",
    points: [
      { x: 22.6, y: 76.3 },
      { x: 23.6, y: 76.3 },
      { x: 23.6, y: 78.6 },
      { x: 22.6, y: 78.6 },
    ],
  },
  {
    name: "burnedTower",
    label: "Burned Tower",
    points: [
      { x: 22.6, y: 30.7 },
      { x: 23.6, y: 30.7 },
      { x: 23.6, y: 32.9 },
      { x: 22.6, y: 32.9 },
    ],
  },
  {
    name: "bellTower",
    label: "Bell Tower",
    points: [
      { x: 24.9, y: 30.8 },
      { x: 25.9, y: 30.8 },
      { x: 25.9, y: 32.9 },
      { x: 24.9, y: 32.9 },
    ],
  },
  {
    name: "slowpokeWell",
    label: "Slowpoke Well",
    points: [
      { x: 27.1, y: 76.3 },
      { x: 28.1, y: 76.3 },
      { x: 28.1, y: 78.6 },
      { x: 27.1, y: 78.6 },
    ],
  },
  {
    name: "ruinsOfAlph",
    label: "Ruins of Alph",
    points: [
      { x: 26.3, y: 47.4 },
      { x: 28.7, y: 47.4 },
      { x: 28.7, y: 57.0 },
      { x: 26.3, y: 57.0 },
    ],
  },
  {
    name: "unionCave",
    label: "Union Cave",
    points: [
      { x: 29.2, y: 71.8 },
      { x: 30.2, y: 71.8 },
      { x: 30.2, y: 73.9 },
      { x: 29.2, y: 73.9 },
    ],
  },
  {
    name: "mtMortar",
    label: "Mt. Mortar",
    points: [
      { x: 29.2, y: 35.4 },
      { x: 30.3, y: 35.4 },
      { x: 30.3, y: 37.5 },
      { x: 29.2, y: 37.5 },
    ],
  },
  {
    name: "sproutTower",
    label: "Sprout Tower",
    points: [
      { x: 31.5, y: 44.4 },
      { x: 32.5, y: 44.4 },
      { x: 32.5, y: 46.4 },
      { x: 31.5, y: 46.4 },
    ],
  },
  {
    name: "lakeOfRage",
    label: "Lake of Rage",
    points: [
      { x: 30.8, y: 16.0 },
      { x: 37.8, y: 16.0 },
      { x: 37.8, y: 26.0 },
      { x: 30.8, y: 26.0 },
    ],
  },
  {
    name: "darkCave",
    label: "Dark Cave",
    points: [
      { x: 35.7, y: 49.0 },
      { x: 36.7, y: 49.0 },
      { x: 36.7, y: 51.1 },
      { x: 35.7, y: 51.1 },
    ],
  },
  {
    name: "darkCave",
    label: "Dark Cave",
    points: [
      { x: 40.1, y: 58.0 },
      { x: 41.0, y: 58.0 },
      { x: 41.0, y: 60.2 },
      { x: 40.1, y: 60.2 },
    ],
  },
  {
    name: "darkCave",
    label: "Dark Cave",
    points: [
      { x: 42.1, y: 40.0 },
      { x: 43.1, y: 40.0 },
      { x: 43.1, y: 42.4 },
      { x: 42.1, y: 42.4 },
    ],
  },
  {
    name: "icePath",
    label: "Ice Path",
    points: [
      { x: 44.1, y: 31.0 },
      { x: 45.1, y: 31.0 },
      { x: 45.1, y: 33.0 },
      { x: 44.1, y: 33.0 },
    ],
  },
  {
    name: "tohjoFalls",
    label: "Tohjo Falls",
    points: [
      { x: 48.4, y: 67.4 },
      { x: 49.5, y: 67.4 },
      { x: 49.5, y: 69.4 },
      { x: 48.4, y: 69.4 },
    ],
  },
  {
    name: "mtSilver",
    label: "Mt. Silver",
    points: [
      { x: 51.4, y: 49.9 },
      { x: 52.5, y: 49.9 },
      { x: 52.5, y: 52.2 },
      { x: 51.4, y: 52.2 },
    ],
  },
  {
    name: "victoryRoad",
    label: "Victory Road",
    points: [
      { x: 58.2, y: 44.7 },
      { x: 59.3, y: 44.7 },
      { x: 59.3, y: 52.2 },
      { x: 58.2, y: 52.2 },
    ],
  },
  {
    name: "indigoPlateau",
    label: "Indigo Plateau",
    points: [
      { x: 58.2, y: 40.2 },
      { x: 59.3, y: 40.2 },
      { x: 59.3, y: 42.5 },
      { x: 58.2, y: 42.5 },
    ],
  },
  {
    name: "diglettsCave",
    label: "Diglett's Cave",
    points: [
      { x: 67.6, y: 30.2 },
      { x: 68.6, y: 30.2 },
      { x: 68.6, y: 32.8 },
      { x: 67.6, y: 32.8 },
    ],
  },
  {
    name: "viridianForest",
    label: "Viridian Forest",
    points: [
      { x: 67.6, y: 35.2 },
      { x: 68.6, y: 35.2 },
      { x: 68.6, y: 37.6 },
      { x: 67.6, y: 37.6 },
    ],
  },
  {
    name: "seafoamIslands",
    label: "Seafoam Islands",
    points: [
      { x: 74.7, y: 83.6 },
      { x: 75.7, y: 83.6 },
      { x: 75.7, y: 85.9 },
      { x: 74.7, y: 85.9 },
    ],
  },
  {
    name: "mtMoon",
    label: "Mt. Moon",
    points: [
      { x: 77.0, y: 25.5 },
      { x: 78.1, y: 25.5 },
      { x: 78.1, y: 27.9 },
      { x: 77.0, y: 27.9 },
    ],
  },
  {
    name: "palPark",
    label: "Pal Park",
    points: [
      { x: 79.4, y: 69.5 },
      { x: 80.4, y: 69.5 },
      { x: 80.4, y: 71.8 },
      { x: 79.4, y: 71.8 },
    ],
  },
  {
    name: "ceruleanCave",
    label: "Cerulean Cave",
    points: [
      { x: 86.3, y: 25.6 },
      { x: 87.4, y: 25.6 },
      { x: 87.4, y: 27.9 },
      { x: 86.3, y: 27.9 },
    ],
  },
  {
    name: "diglettsCave",
    label: "Diglett's Cave",
    points: [
      { x: 91.2, y: 54.9 },
      { x: 92.2, y: 54.9 },
      { x: 92.2, y: 57.2 },
      { x: 91.2, y: 57.2 },
    ],
  },
  {
    name: "rockTunnel",
    label: "Rock Tunnel",
    points: [
      { x: 95.9, y: 30.6 },
      { x: 96.9, y: 30.6 },
      { x: 96.9, y: 32.9 },
      { x: 95.9, y: 32.9 },
    ],
  },
  {
    name: "powerPlant",
    label: "Power Plant",
    points: [
      { x: 95.9, y: 35.4 },
      { x: 96.9, y: 35.4 },
      { x: 96.9, y: 37.7 },
      { x: 95.9, y: 37.7 },
    ],
  },
] as const;

// Le route sulla mappa sono bianche: stesso MapGlow, ma tinto di rossastro.
const RouteTint = styled.div({
  width: "100%",
  height: "100%",
  filter: "brightness(0.5) sepia(1) saturate(10) hue-rotate(-45deg)",
});

// Punta del marker sul pallino della torre.
const CHATOT_LOCATIONS: Point[] = [
  { x: 32.0, y: 40.8 }, // Sprout Tower
  { x: 25.4, y: 27.2 }, // Bell Tower
  { x: 23.1, y: 27.2 }, // Burned Tower
];

const getChatotFeature = (point: Point): MapFeature => ({
  type: "point",
  point,
  node: (
    <MapKeepScale>
      <MapMarker trackerId={`chatot-${point.x}-${point.y}`} p={4}>
        <SpriteContainer>
          <Sprite name="Chatot" />
        </SpriteContainer>
      </MapMarker>
    </MapKeepScale>
  ),
});

const SpriteContainer = styled.div({
  width: 22,
  height: 22,
  overflow: "hidden",
});

const Sprite = styled(PixelImage)({
  position: "relative",
  top: -8,
  left: -10,
});

type HgssMapProps = {
  features?: MapFeature[];
  capture?: MapCaptureConfig;
  chatot?: boolean;
};

export const HgssMap = ({
  features = [],
  capture,
  chatot,
}: HgssMapProps) => {
  const citiesAndRoutes = CITIES_AND_ROUTES.map(
    ({ name, points, label }): MapFeature => ({
      type: "polygon",
      points,
      node: (
        <MapTooltip title={label}>
          {name.startsWith("route") ? (
            <RouteTint>
              <MapGlow />
            </RouteTint>
          ) : (
            <MapGlow />
          )}
        </MapTooltip>
      ),
    }),
  );

  const chatotFeatures = chatot ? CHATOT_LOCATIONS.map(getChatotFeature) : [];

  return (
    <InteractableMap
      src={JohtoKanto}
      alt="Johto and Kanto Map"
      capture={capture}
      features={[...citiesAndRoutes, ...chatotFeatures, ...features]}
    />
  );
};