import { match } from "ts-pattern";
import type { ChatterPitch } from "~/rngTools";
import { findSubArrayIndex } from "~/utils/findIndexBy";

type SimpleChatterPitch = Exclude<ChatterPitch, "MediumLow" | "MediumHigh">;
export type MiniPitch = "L" | "M" | "H";

export const isMiniPitch = (char: string): char is MiniPitch => {
  return char === "L" || char === "M" || char === "H";
};

const MINI_PITCH_MAP = {
  // eslint-disable-next-line id-length
  L: "Low",
  // eslint-disable-next-line id-length
  M: "Medium",
  // eslint-disable-next-line id-length
  H: "High",
} as const satisfies Record<MiniPitch, SimpleChatterPitch>;

export const isMiniPitchEqualToChatter = (
  pitch: ChatterPitch,
  mini: MiniPitch,
): boolean => {
  const miniPitch = MINI_PITCH_MAP[mini];

  return match({ pitch, miniPitch })
    .with({ pitch: "Low", miniPitch: "Low" }, () => true)
    .with({ pitch: "Medium", miniPitch: "Medium" }, () => true)
    .with({ pitch: "High", miniPitch: "High" }, () => true)
    .with({ pitch: "MediumLow", miniPitch: "Medium" }, () => true)
    .with({ pitch: "MediumHigh", miniPitch: "Medium" }, () => true)
    .with({ pitch: "MediumLow", miniPitch: "Low" }, () => true)
    .with({ pitch: "MediumHigh", miniPitch: "High" }, () => true)
    .otherwise(() => false);
};

export const matchesHeardPitches = (
  pitches: ChatterPitch[],
  heardPitches: MiniPitch[],
): boolean => {
  if (heardPitches.length === 0) {
    return true;
  }

  return (
    findSubArrayIndex(pitches, heardPitches, isMiniPitchEqualToChatter) !== -1
  );
};

const pitchAbbreviations = {
  Low: "L",
  MediumLow: "ML",
  Medium: "M",
  MediumHigh: "MH",
  High: "H",
} as const satisfies Record<ChatterPitch, string>;

export const formatChatterPitches = (pitches: ChatterPitch[]): string => {
  return pitches.map((pitch) => pitchAbbreviations[pitch]).join(", ");
};
