import { expect, test } from "bun:test";
import {
  getInitialValuesWithPrefill,
  type TargetSetup,
} from "./wild3TargetSetupInput";
import { defaultWild3CycleOptions } from "./wild3CycleOptions";
import {
  createWild3LikelihoodCalibratorHref,
  parseWild3LikelihoodCalibratorPrefill,
} from "./wild3LikelihoodCalibratorLink";

const targetSetup: TargetSetup = {
  map: "MAP_ROUTE101",
  action: "SweetScentLand",
  feebasState: "NotInMap",
  feebasVblankCount: null,
  feebasCycle: null,
  roamerState: "Inactive",
  massOutbreakState: "Inactive",
  lead: { Synchronize: "Adamant" },
  targetPaintingAdvs: { before: 0, after: 1234 },
  targetMethod: "Wild2",
  requiresWhiteFlute: false,
  safariPokeblock: null,
  aceSid: 5678,
  cycleOptions: {
    ...defaultWild3CycleOptions,
    audioInfluences: { weather: "Rain", playing_song: "BikeSong" },
    leadCycleSpeed: 603,
  },
};

test("calibrator link preserves the selected setup", () => {
  const href = createWild3LikelihoodCalibratorHref(targetSetup);
  const search = new URL(href, "https://pokemonrng.com").search;

  expect(parseWild3LikelihoodCalibratorPrefill(search)).toEqual(targetSetup);
});

test("invalid or incomplete setup links use the blank form", () => {
  const incompleteSetup = { map: "MAP_ROUTE101" };

  expect(
    [
      "",
      "?setup=%7B",
      `?setup=${encodeURIComponent(JSON.stringify(incompleteSetup))}`,
    ].map(parseWild3LikelihoodCalibratorPrefill),
  ).toEqual([null, null, null]);
});

test("prefill defaults invalid form fields and keeps valid ones", () => {
  const href = createWild3LikelihoodCalibratorHref({
    ...targetSetup,
    map: "MAP_UNKNOWN",
    lead: "Vanilla",
    targetMethod: "Wild3",
  });
  const search = new URL(href, "https://pokemonrng.com").search;
  const prefill = parseWild3LikelihoodCalibratorPrefill(search);

  const values = getInitialValuesWithPrefill(prefill);

  expect(values).toEqual({
    map: "MAP_ROUTE101",
    action: "SweetScentLand",
    feebasState: "NotInMap",
    feebasVblankCount: null,
    roamerState: "Inactive",
    massOutbreakState: "Inactive",
    leadIdx: 0,
    usingPaintingReseeding: false,
    targetMethod: "Wild1",
    targetFrameBeforePainting: 1,
    targetAdvance: 1234,
    requiresWhiteFlute: false,
    safariPokeblock: null,
    feebasCycles: [],
    considerMostProbableFeebasVblankCount: true,
    useAdvancedCycleOptions: true,
    weather: "Rain",
    playingSong: "BikeSong",
    leadCycleSpeed: 603,
    cycleTiming: "Retail",
  });
});
