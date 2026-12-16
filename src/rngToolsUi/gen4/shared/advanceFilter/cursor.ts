import { clamp } from "lodash-es";
import { type IndexRange } from "~/utils/findIndexBy";

export type AdvanceMethod = "irwin" | "chatot";
export type AdvanceSource = "roamer" | AdvanceMethod;

export type AdvanceCursorConfig = {
  /** Advances used by roamers when the save loads */
  roamerAdvances: number;
  /** Advances from the Pokégear calls the player entered */
  irwinAdvances: number;
  /** The advance method this table is for */
  method: AdvanceMethod;
};

/** Where the player is expected to be before using this table's method again */
export const getPredictedAdvance = ({
  roamerAdvances,
  irwinAdvances,
}: AdvanceCursorConfig): number => roamerAdvances + irwinAdvances;

/** The first advance this table's method could have used */
export const getMethodStartAdvance = (config: AdvanceCursorConfig): number =>
  config.method === "irwin"
    ? config.roamerAdvances
    : getPredictedAdvance(config);

/**
 * What used an advance. Roamers come first, then the entered Pokégear calls.
 * Rows between those and the cursor were used by this table's method.
 */
export const getAdvanceSource = (
  advance: number,
  config: AdvanceCursorConfig,
  cursorAdvance: number | null,
): AdvanceSource | null => {
  if (advance < config.roamerAdvances) {
    return "roamer";
  }

  if (advance < getPredictedAdvance(config)) {
    return "irwin";
  }

  if (cursorAdvance != null && advance < cursorAdvance) {
    return config.method;
  }

  return null;
};

/** How many advances before the target are shaded to tell the player to slow down */
export const SLOW_DOWN_ADVANCES = 3;

/** Whether an advance is one of the few right before the target */
export const isSlowDownAdvance = (
  advance: number,
  targetAdvance: number | null,
): boolean =>
  targetAdvance != null &&
  advance < targetAdvance &&
  advance >= targetAdvance - SLOW_DOWN_ADVANCES;

/** The sources to show in the legend, in the order they use advances */
export const getLegendSources = (
  config: AdvanceCursorConfig,
): AdvanceSource[] => {
  const sources: AdvanceSource[] = [];
  if (config.roamerAdvances > 0) {
    sources.push("roamer");
  }
  if (config.irwinAdvances > 0 && config.method !== "irwin") {
    sources.push("irwin");
  }
  sources.push(config.method);
  return sources;
};

/**
 * The cursor sits on the next advance the player will use.
 * After a filter match that is the advance after the match,
 * otherwise it is the predicted advance.
 */
export const getInitialCursorIndex = ({
  firstAdvance,
  resultCount,
  predictedAdvance,
  firstMatchEnd,
}: {
  firstAdvance: number;
  resultCount: number;
  predictedAdvance: number;
  /** Index of the last row of the first filter match */
  firstMatchEnd: number | null;
}): number | null => {
  if (resultCount === 0) {
    return null;
  }

  const index =
    firstMatchEnd == null ? predictedAdvance - firstAdvance : firstMatchEnd + 1;

  return clamp(index, 0, resultCount - 1);
};

/** Returns null when the key does not move the cursor */
export const moveCursorIndex = ({
  index,
  key,
  pageSize,
  resultCount,
}: {
  index: number | null;
  key: string;
  pageSize: number;
  resultCount: number;
}): number | null => {
  if (resultCount === 0) {
    return null;
  }

  const delta = (() => {
    switch (key) {
      case "ArrowUp":
        return -1;
      case "ArrowDown":
        return 1;
      case "ArrowLeft":
      case "PageUp":
        return -pageSize;
      case "ArrowRight":
      case "PageDown":
        return pageSize;
      default:
        return null;
    }
  })();

  if (delta == null) {
    return null;
  }

  if (index == null) {
    return 0;
  }

  return clamp(index + delta, 0, resultCount - 1);
};

export const getPageForIndex = (index: number, pageSize: number): number =>
  Math.floor(index / pageSize) + 1;

/** Searches for matches from startIndex, returning indices into the full array */
export const findMatchesFrom = <T>(
  results: T[],
  startIndex: number,
  findMatches: (results: T[]) => IndexRange[],
): IndexRange[] => {
  const start = clamp(startIndex, 0, results.length);
  return findMatches(results.slice(start)).map((range) => ({
    start: range.start + start,
    end: range.end + start,
  }));
};
