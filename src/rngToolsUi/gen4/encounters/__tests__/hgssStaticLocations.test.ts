import { describe, it, expect } from "bun:test";
import { EncountersByGame } from "../static";
import {
  getHgssStaticPreviousRoute,
  hgssStaticLocations,
} from "../hgssStaticLocations";

describe("hgssStaticLocations", () => {
  it("has a location for every HGSS static encounter", () => {
    const ids = [
      ...Object.keys(EncountersByGame.HeartGold),
      ...Object.keys(EncountersByGame.SoulSilver),
    ];
    const missing = ids.filter((id) => hgssStaticLocations[id] == null);
    expect(missing).toEqual([]);
  });
});

describe("getHgssStaticPreviousRoute", () => {
  it("uses Route 43 for Lake of Rage Gyarados", () => {
    expect(getHgssStaticPreviousRoute("HeartGold", "gyarados-30")).toEqual({
      region: "Johto",
      route: "Route43",
    });
  });

  it("has no previous route for other targets or DPPt", () => {
    expect(
      getHgssStaticPreviousRoute("SoulSilver", "lugia-70"),
    ).toBeUndefined();
    expect(
      getHgssStaticPreviousRoute("Platinum", "gyarados-30"),
    ).toBeUndefined();
  });
});
