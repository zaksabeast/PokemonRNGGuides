import { expect, test } from "bun:test";
import type { TargetSetup } from "./wild3TargetSetupInput";
import { defaultWild3CycleOptions } from "./wild3CycleOptions";
import {
  createWild3CalibratorHref,
  parseWild3CalibratorPrefill,
} from "./wild3CalibratorLink";

const targetSetup: TargetSetup = {
  map: "MAP_ROUTE101",
  action: "SweetScentLand",
  feebasState: "NotInMap",
  feebasVblankCount: null,
  roamerState: "Inactive",
  massOutbreakState: "Inactive",
  lead: { Synchronize: "Adamant" },
  targetPaintingAdvs: { before: 0, after: 1234 },
  targetMethod: "Wild2",
  requiresWhiteFlute: false,
  safariPokeblock: null,
  aceSid: 5678,
  cycleOptions: defaultWild3CycleOptions,
};

test("calibrator link preserves selected setup without ACE SID", () => {
  const href = createWild3CalibratorHref(targetSetup, null, {
    weather: "Rain",
    playing_song: "BikeSong",
  });
  const search = new URL(href, "https://pokemonrng.com").search;

  expect(parseWild3CalibratorPrefill(search)).toEqual({
    map: "MAP_ROUTE101",
    action: "SweetScentLand",
    feebasState: "NotInMap",
    feebasVblankCount: null,
    roamerState: "Inactive",
    massOutbreakState: "Inactive",
    lead: { Synchronize: "Adamant" },
    targetPaintingAdvs: { before: 0, after: 1234 },
    targetMethod: "Wild2",
    requiresWhiteFlute: false,
    safariPokeblock: null,
    feebasCycles: null,
    audioInfluences: { weather: "Rain", playing_song: "BikeSong" },
  });
});

test("invalid or incomplete setup links use the blank form", () => {
  const validHref = createWild3CalibratorHref(targetSetup, null, {
    weather: "Rain",
    playing_song: "BikeSong",
  });
  const validSearch = new URL(validHref, "https://pokemonrng.com").search;
  const incompleteSetup = { map: "MAP_ROUTE101" };

  expect(
    [
      "",
      "?setup=%7B",
      `?setup=${encodeURIComponent(JSON.stringify(incompleteSetup))}`,
      validSearch.replace("MAP_ROUTE101", "MAP_UNKNOWN"),
    ].map(parseWild3CalibratorPrefill),
  ).toEqual([null, null, null, null]);
});
