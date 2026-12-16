import { describe, it, expect } from "bun:test";
import {
  findMatchesFrom,
  getAdvanceSource,
  getInitialCursorIndex,
  getLegendSources,
  getPageForIndex,
  isSlowDownAdvance,
  moveCursorIndex,
  type AdvanceCursorConfig,
} from "../cursor";

const chatotConfig: AdvanceCursorConfig = {
  roamerAdvances: 3,
  irwinAdvances: 2,
  method: "chatot",
};

const irwinConfig: AdvanceCursorConfig = {
  roamerAdvances: 3,
  irwinAdvances: 2,
  method: "irwin",
};

describe("getAdvanceSource", () => {
  it("colors roamers, then entered calls, then chatters before the cursor", () => {
    const sources = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((advance) =>
      getAdvanceSource(advance, chatotConfig, 7),
    );
    expect(sources).toEqual([
      "roamer",
      "roamer",
      "roamer",
      "irwin",
      "irwin",
      "chatot",
      "chatot",
      null,
      null,
    ]);
  });

  it("colors calls up to the cursor in the call table", () => {
    const sources = [2, 3, 4, 5, 6].map((advance) =>
      getAdvanceSource(advance, irwinConfig, 6),
    );
    expect(sources).toEqual(["roamer", "irwin", "irwin", "irwin", null]);
  });

  it("keeps the entered calls colored when the cursor is before them", () => {
    expect(getAdvanceSource(4, chatotConfig, 0)).toBe("irwin");
    expect(getAdvanceSource(5, chatotConfig, 0)).toBe(null);
  });
});

describe("getInitialCursorIndex", () => {
  it("starts at the predicted advance", () => {
    expect(
      getInitialCursorIndex({
        firstAdvance: 0,
        resultCount: 20,
        predictedAdvance: 5,
        firstMatchEnd: null,
      }),
    ).toBe(5);
  });

  it("starts after a filter match", () => {
    expect(
      getInitialCursorIndex({
        firstAdvance: 0,
        resultCount: 20,
        predictedAdvance: 5,
        firstMatchEnd: 8,
      }),
    ).toBe(9);
  });

  it("stays inside the results", () => {
    expect(
      getInitialCursorIndex({
        firstAdvance: 10,
        resultCount: 20,
        predictedAdvance: 5,
        firstMatchEnd: null,
      }),
    ).toBe(0);
    expect(
      getInitialCursorIndex({
        firstAdvance: 0,
        resultCount: 5,
        predictedAdvance: 50,
        firstMatchEnd: null,
      }),
    ).toBe(4);
    expect(
      getInitialCursorIndex({
        firstAdvance: 0,
        resultCount: 0,
        predictedAdvance: 5,
        firstMatchEnd: null,
      }),
    ).toBe(null);
  });
});

describe("moveCursorIndex", () => {
  const move = (index: number | null, key: string) =>
    moveCursorIndex({ index, key, pageSize: 10, resultCount: 25 });

  it("moves by one row with up and down", () => {
    expect(move(5, "ArrowDown")).toBe(6);
    expect(move(5, "ArrowUp")).toBe(4);
  });

  it("moves by one page with left and right", () => {
    expect(move(5, "ArrowRight")).toBe(15);
    expect(move(15, "ArrowLeft")).toBe(5);
    expect(move(5, "PageDown")).toBe(15);
  });

  it("stops at the ends", () => {
    expect(move(0, "ArrowUp")).toBe(0);
    expect(move(24, "ArrowDown")).toBe(24);
    expect(move(20, "ArrowRight")).toBe(24);
  });

  it("ignores other keys", () => {
    expect(move(5, "Enter")).toBe(null);
  });
});

describe("getPageForIndex", () => {
  it("returns 1-based pages", () => {
    expect(getPageForIndex(0, 10)).toBe(1);
    expect(getPageForIndex(9, 10)).toBe(1);
    expect(getPageForIndex(10, 10)).toBe(2);
  });
});

describe("getLegendSources", () => {
  it("lists only the sources in use", () => {
    expect(getLegendSources(chatotConfig)).toEqual([
      "roamer",
      "irwin",
      "chatot",
    ]);
    expect(getLegendSources(irwinConfig)).toEqual(["roamer", "irwin"]);
    expect(
      getLegendSources({
        roamerAdvances: 0,
        irwinAdvances: 0,
        method: "chatot",
      }),
    ).toEqual(["chatot"]);
  });
});

describe("findMatchesFrom", () => {
  it("only searches from the start index and offsets the result", () => {
    const values = ["L", "H", "L", "H", "L"];
    const find = (items: string[]) =>
      items.flatMap((item, index) =>
        item === "L" ? [{ start: index, end: index }] : [],
      );
    expect(findMatchesFrom(values, 1, find)).toEqual([
      { start: 2, end: 2 },
      { start: 4, end: 4 },
    ]);
  });
});

describe("isSlowDownAdvance", () => {
  it("marks only the 3 advances before the target", () => {
    const marked = [5, 6, 7, 8, 9, 10, 11].filter((advance) =>
      isSlowDownAdvance(advance, 10),
    );
    expect(marked).toEqual([7, 8, 9]);
  });

  it("marks nothing without a target", () => {
    expect(isSlowDownAdvance(9, null)).toBe(false);
  });
});
