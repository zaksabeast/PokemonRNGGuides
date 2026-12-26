import { describe, expect, it } from "bun:test";
import type { ChatterPitch } from "~/rngTools";
import { matchesHeardPitches } from "../chatterPitch";

const pitches: ChatterPitch[] = ["Low", "MediumLow", "Medium", "High"];

describe("matchesHeardPitches", () => {
  it("matches every seed before any pitch is heard", () => {
    expect(matchesHeardPitches(pitches, [])).toBe(true);
  });

  it("matches a borderline pitch heard as either neighbor", () => {
    expect(matchesHeardPitches(pitches, ["L", "L", "M"])).toBe(true);
    expect(matchesHeardPitches(pitches, ["L", "M", "M"])).toBe(true);
  });

  it("matches pitches heard after skipped advances", () => {
    expect(matchesHeardPitches(pitches, ["M", "H"])).toBe(true);
  });

  it("rejects pitches that aren't consecutive", () => {
    expect(matchesHeardPitches(pitches, ["L", "H"])).toBe(false);
  });
});
