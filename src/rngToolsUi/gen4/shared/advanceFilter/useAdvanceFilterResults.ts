import React from "react";
import { type IndexRange } from "~/utils/findIndexBy";
import {
  advanceFilterValidator,
  decorateAdvanceResultsWithTarget,
  getAdvanceFilterInitialValues,
  initialAdvanceFilterPageSettings,
  markMatchedAdvanceResults,
  shouldDisableAdvanceFilterGenerate,
  type AdvanceFilterMode,
  type AdvanceFilterPageSettings,
  type AdvanceFilterResult,
  type FilterMark,
  type LooseAdvanceFilterFormState,
} from "./utils";
import {
  findMatchesFrom,
  getAdvanceSource,
  getInitialCursorIndex,
  getMethodStartAdvance,
  isSlowDownAdvance,
  getPageForIndex,
  getPredictedAdvance,
  moveCursorIndex,
  type AdvanceCursorConfig,
} from "./cursor";

type AdvanceRangeOpts = {
  seed: number;
  initial_advances: number;
  max_advances: number;
};

type CursorOpts<T extends { advance: number }> = AdvanceCursorConfig & {
  /** Called when the player selects a row by clicking or with the keyboard */
  onSelect?: (result: AdvanceFilterResult<T>) => void;
  /** Shows every row in one scrolling list instead of pages */
  scroll?: boolean;
};

type Props<T extends { advance: number }> = {
  mode: AdvanceFilterMode;
  seed?: number | null;
  targetAdvance?: number | null;
  minAdvance?: number;
  generate: (opts: AdvanceRangeOpts) => Promise<T[]>;
  filter: string | readonly unknown[];
  findMatches: (results: AdvanceFilterResult<T>[]) => IndexRange[];
  mark: FilterMark;
  /** Lets the player move through the rows with a cursor */
  cursor?: CursorOpts<T>;
};

export const useAdvanceFilterResults = <T extends { advance: number }>({
  mode,
  seed: maybeSeed,
  targetAdvance: maybeTargetAdvance,
  minAdvance = 0,
  generate,
  filter,
  findMatches,
  mark,
  cursor,
}: Props<T>) => {
  const seed = maybeSeed ?? null;
  const targetAdvance = maybeTargetAdvance ?? null;
  const [results, setResults] = React.useState<AdvanceFilterResult<T>[]>([]);
  const [pageSettings, setPageSettings] =
    React.useState<AdvanceFilterPageSettings>(initialAdvanceFilterPageSettings);
  const [cursorIndex, setCursorIndex] = React.useState<number | null>(null);

  React.useEffect(() => {
    setResults([]);
  }, [seed, targetAdvance]);

  const onSubmit = async (opts: LooseAdvanceFilterFormState) => {
    if (opts.targetAdvance == null || opts.seed == null) {
      return;
    }

    const generated = await generate({
      seed: opts.seed,
      initial_advances: opts.minAdvance,
      max_advances: Math.max(opts.maxAdvance - opts.minAdvance, 0),
    });

    setResults(decorateAdvanceResultsWithTarget(generated, opts.targetAdvance));
  };

  const firstAdvance = results[0]?.advance ?? 0;
  const searchStartIndex =
    cursor == null ? 0 : getMethodStartAdvance(cursor) - firstAdvance;
  const indices = findMatchesFrom(results, searchStartIndex, findMatches);
  const firstMatch = indices[0] ?? null;

  const { hasMatch, markedResults, autoCurrentPage } =
    markMatchedAdvanceResults({
      results,
      indices,
      pageSize: pageSettings.pageSize,
      mark,
    });

  const hasCursor = cursor != null;
  const isScrolling = cursor?.scroll === true;
  const predictedAdvance = cursor == null ? 0 : getPredictedAdvance(cursor);
  const firstMatchEnd = firstMatch?.end ?? null;

  React.useEffect(
    () => {
      if (hasCursor) {
        return;
      }
      setPageSettings((prev) => ({
        ...prev,
        currentPage: autoCurrentPage,
      }));
    },
    // Trigger this on any filter change
    [filter, autoCurrentPage, hasCursor],
  );

  // Put the cursor where the player is expected to be whenever
  // the results, the filter, or the prediction changes
  React.useEffect(
    () => {
      if (!hasCursor) {
        return;
      }
      setCursorIndex(
        getInitialCursorIndex({
          firstAdvance,
          resultCount: results.length,
          predictedAdvance,
          firstMatchEnd,
        }),
      );
    },
    // Trigger this on any filter change
    [results, filter, firstAdvance, firstMatchEnd, predictedAdvance, hasCursor],
  );

  // Keep the cursor's page in view
  React.useEffect(() => {
    if (!hasCursor || isScrolling || cursorIndex == null) {
      return;
    }
    setPageSettings((prev) => ({
      ...prev,
      currentPage: getPageForIndex(cursorIndex, prev.pageSize),
    }));
  }, [cursorIndex, hasCursor, isScrolling]);

  const selectIndex = (index: number) => {
    const result = markedResults[index];
    if (result == null) {
      return;
    }
    setCursorIndex(index);
    cursor?.onSelect?.(result);
  };

  const cursorAdvance =
    cursorIndex == null ? null : (results[cursorIndex]?.advance ?? null);

  const cursorTableProps =
    cursor == null
      ? {}
      : {
          rowClassName: (record: AdvanceFilterResult<T>) => {
            const source = getAdvanceSource(
              record.advance,
              cursor,
              cursorAdvance,
            );
            const classNames = [
              source == null ? null : `advance-source-${source}`,
              // Advances already used keep their source color
              source == null && isSlowDownAdvance(record.advance, targetAdvance)
                ? "advance-slow-down"
                : null,
              record.advance === cursorAdvance ? "advance-cursor" : null,
            ];
            return classNames.filter((name) => name != null).join(" ");
          },
          onRow: (record: AdvanceFilterResult<T>) => ({
            onClick: () => selectIndex(record.advance - firstAdvance),
          }),
        };

  const onResultsKeyDown = (event: React.KeyboardEvent) => {
    if (!hasCursor) {
      return;
    }
    const nextIndex = moveCursorIndex({
      index: cursorIndex,
      key: event.key,
      pageSize: pageSettings.pageSize,
      resultCount: results.length,
    });
    if (nextIndex == null) {
      return;
    }
    // Stop the arrow keys from scrolling the page
    event.preventDefault();
    if (nextIndex !== cursorIndex) {
      selectIndex(nextIndex);
    }
  };

  const initialValues = getAdvanceFilterInitialValues(
    seed,
    targetAdvance,
    minAdvance,
  );
  const hasResults = results.length > 0;

  return {
    hasResults,
    resultCount: results.length,
    hasNoMatches: hasResults && filter.length > 0 && !hasMatch,
    onResultsKeyDown,
    cursorAdvance,
    toolFormProps: {
      pagination: isScrolling
        ? (false as const)
        : {
            current: pageSettings.currentPage,
            pageSize: pageSettings.pageSize,
            onChange: (currentPage: number, pageSize: number) => {
              setPageSettings((prev) => ({ ...prev, currentPage, pageSize }));
            },
          },
      results: markedResults,
      initialValues,
      values: initialValues,
      validationSchema: advanceFilterValidator,
      onSubmit,
      rowKey: "advance" as const,
      disableGenerate: shouldDisableAdvanceFilterGenerate(
        mode,
        seed,
        targetAdvance,
      ),
      ...cursorTableProps,
    },
  };
};
