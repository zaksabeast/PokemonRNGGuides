import { describe, expect, it } from "vitest";
import {
  openPokeRadarGuide,
  type PatchGridInputs,
  type ShinyPatchSearch,
} from "./guides/pokeRadar";

const RECORDED_GAME_INPUTS: PatchGridInputs = {
  initialSeed: "10D029F",
  advance: "350",
  chainCount: "1",
  battleResult: "Catch",
  shakeType: "Slow",
};

// PokeFinder's shiny PokeRadar spreads in this range come from several seeds,
// but only the two below have a shiny patch before their spread
const ROUTE_203_SEARCH: Omit<ShinyPatchSearch, "species"> = {
  route: "Route 203",
  tid: "39259",
  sid: "25081",
  minDelay: "850",
  maxDelay: "859",
  minSpreadAdvance: "0",
  maxSpreadAdvance: "30",
  minPatchAdvance: "0",
  maxPatchAdvance: "30",
  chain: "40",
  ivFilter: {
    minIvs: {
      HP: "28",
      Atk: "28",
      Def: "28",
      SpA: "28",
      SpD: "28",
      Spe: "28",
    },
    maxIvs: {},
  },
};

const NIGHT_SEED = "43140352";
const DAY_SEED = "9D0E035B";

const NIGHT_SHINY_PATCHES = [
  { seed: NIGHT_SEED, patchAdvance: 13 },
  { seed: NIGHT_SEED, patchAdvance: 15 },
  { seed: NIGHT_SEED, patchAdvance: 17 },
  { seed: NIGHT_SEED, patchAdvance: 19 },
];

const DAY_SHINY_PATCHES = [
  { seed: DAY_SEED, patchAdvance: 2 },
  { seed: DAY_SEED, patchAdvance: 4 },
  { seed: DAY_SEED, patchAdvance: 6 },
  { seed: DAY_SEED, patchAdvance: 8 },
];

describe("DPPt PokeRadar guide target searcher", () => {
  it("finds seeds at any time for a species in slots all day", async () => {
    const guide = await openPokeRadarGuide();

    const shinyPatches = await guide.searchShinyPatches({
      ...ROUTE_203_SEARCH,
      species: "Shinx",
    });

    expect(shinyPatches).toEqual([
      ...NIGHT_SHINY_PATCHES,
      ...DAY_SHINY_PATCHES,
    ]);
  });

  it("finds only night seeds for a night species", async () => {
    const guide = await openPokeRadarGuide();

    const shinyPatches = await guide.searchShinyPatches({
      ...ROUTE_203_SEARCH,
      species: "Zubat",
    });

    expect(shinyPatches).toEqual(NIGHT_SHINY_PATCHES);
  });
});

describe("DPPt PokeRadar guide chain starter", () => {
  it.each([
    {
      time: "night",
      shinyPatch: { seed: NIGHT_SEED, patchAdvance: 13 },
      advances: [0, 2, 9, 11, 12, 15],
    },
    {
      time: "day",
      shinyPatch: { seed: DAY_SEED, patchAdvance: 8 },
      advances: [4, 6, 9, 12, 13, 14, 15],
    },
  ])("starts a Starly chain from its $time slots", async (testCase) => {
    const { shinyPatch, advances } = testCase;
    const guide = await openPokeRadarGuide();

    await guide.searchShinyPatches({
      ...ROUTE_203_SEARCH,
      species: "Starly",
    });
    await guide.selectShinyPatch(shinyPatch);

    expect(await guide.chainStarterAdvances("15")).toEqual(advances);
  });
});

describe("DPPt PokeRadar guide patch grid", () => {
  it("shows an empty grid before calculating", async () => {
    const guide = await openPokeRadarGuide();

    expect(guide.readGrid()).toEqual([
      ".........",
      ".........",
      ".........",
      ".........",
      "....@....",
      ".........",
      ".........",
      ".........",
      ".........",
    ]);
  });

  it("predicts the patches for the seed and advance", async () => {
    const guide = await openPokeRadarGuide();

    expect(await guide.calculate(RECORDED_GAME_INPUTS)).toEqual([
      ".......+.",
      ".........",
      ".........",
      "..x......",
      "....@....",
      ".+...x...",
      ".........",
      ".........",
      ".........",
    ]);
  });

  it("breaks every patch without a chain", async () => {
    const guide = await openPokeRadarGuide();

    const grid = await guide.calculate({
      ...RECORDED_GAME_INPUTS,
      chainCount: "0",
    });

    expect(grid).toEqual([
      ".......x.",
      ".........",
      ".........",
      "..x......",
      "....@....",
      ".x...x...",
      ".........",
      ".........",
      ".........",
    ]);
  });

  it("continues fewer patches after winning than after catching", async () => {
    const catchGuide = await openPokeRadarGuide();
    const catchGrid = await catchGuide.calculate({
      ...RECORDED_GAME_INPUTS,
      advance: "0",
    });

    const winGuide = await openPokeRadarGuide();
    const winGrid = await winGuide.calculate({
      ...RECORDED_GAME_INPUTS,
      advance: "0",
      battleResult: "Win",
    });

    expect({ catchGrid, winGrid }).toEqual({
      catchGrid: [
        ".........",
        ".........",
        ".........",
        ".........",
        "....@...+",
        "....+....",
        "...x.....",
        ".+.......",
        ".........",
      ],
      winGrid: [
        ".........",
        ".........",
        ".........",
        ".........",
        "....@...+",
        "....x....",
        "...x.....",
        ".x.......",
        ".........",
      ],
    });
  });

  it("shows the shiny patch for a long chain", async () => {
    const guide = await openPokeRadarGuide();

    const grid = await guide.calculate({
      ...RECORDED_GAME_INPUTS,
      advance: "2",
      chainCount: "40",
    });

    expect(grid).toEqual([
      ".........",
      ".........",
      ".S.+.....",
      ".........",
      "....@....",
      ".....+...",
      ".........",
      ".........",
      "...+.....",
    ]);
  });

  it("keeps the picked shake type, which doesn't move patches", async () => {
    const guide = await openPokeRadarGuide();

    const grid = await guide.calculate({
      ...RECORDED_GAME_INPUTS,
      shakeType: "Fast",
    });

    expect({ grid, shakeType: guide.selectedShakeType() }).toEqual({
      grid: [
        ".......+.",
        ".........",
        ".........",
        "..x......",
        "....@....",
        ".+...x...",
        ".........",
        ".........",
        ".........",
      ],
      shakeType: "Fast",
    });
  });
});
