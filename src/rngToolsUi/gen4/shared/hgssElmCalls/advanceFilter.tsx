import { Alert, Flex, type ResultColumn } from "~/components";
import { ToolForm } from "~/components/form";
import { useAtomValue, useSetAtom } from "jotai";
import { gen4MarkersAtom, setGen4MarkersAtom } from "../state/markers";
import { rngTools, type ElmCall, type ElmCallAdvanceState } from "~/rngTools";
import { type Translations } from "~/translations";
import { findElmCallSequenceIndices, splitElmCalls } from "./utils";
import { ElmCallFilterButtons } from "./elmCallFilterButtons";
import {
  LooseAdvanceFilterFormState,
  renderAdvanceFilterStatus,
  type AdvanceFilterBaseProps,
  type AdvanceFilterResult,
} from "../advanceFilter/utils";
import { AdvanceFilterFields } from "../advanceFilter/fields";
import { useAdvanceFilterResults } from "../advanceFilter/useAdvanceFilterResults";
import { AdvanceCursorTable } from "../advanceFilter/cursorTable";
import {
  getLegendSources,
  type AdvanceCursorConfig,
} from "../advanceFilter/cursor";

type Result = AdvanceFilterResult<ElmCallAdvanceState>;

const getColumns = (t: Translations): ResultColumn<Result>[] => [
  {
    title: t["Target/Seen"],
    dataIndex: "status",
    render: renderAdvanceFilterStatus,
  },
  {
    title: t["Advance"],
    dataIndex: "advance",
  },
  {
    title: t.Call,
    dataIndex: "elm_call",
    disableVerticalPadding: true,
    render: (elmCall: ElmCall) => (
      <Flex align="center" gap={8}>
        {elmCall}
      </Flex>
    ),
  },
];

export const HgssElmCallAdvanceFilterBase = ({
  seed,
  targetAdvance,
  minAdvance,
  roamerAdvances = 0,
  submitTrackerId,
  mode,
}: AdvanceFilterBaseProps) => {
  const markers = useAtomValue(gen4MarkersAtom);
  const setMarkers = useSetAtom(setGen4MarkersAtom);
  // Each entered call is one advance
  const cursorConfig: AdvanceCursorConfig = {
    roamerAdvances,
    irwinAdvances: splitElmCalls(markers.elmCalls).length,
    method: "irwin",
  };

  const {
    hasResults,
    resultCount,
    hasNoMatches,
    toolFormProps,
    onResultsKeyDown,
  } = useAdvanceFilterResults({
    mode,
    seed,
    targetAdvance,
    minAdvance,
    generate: (opts) => rngTools.get_elm_calls(opts),
    filter: markers.elmCalls,
    findMatches: (results) =>
      findElmCallSequenceIndices(
        results.map((result) => result.elm_call),
        markers.elmCalls,
      ),
    mark: "Seen",
    cursor: cursorConfig,
  });

  return (
    <ToolForm<LooseAdvanceFilterFormState, Result>
      {...toolFormProps}
      getColumns={getColumns}
      submitTrackerId={submitTrackerId}
      wrapResultTable={(table) => (
        <AdvanceCursorTable
          onKeyDown={onResultsKeyDown}
          sources={getLegendSources(cursorConfig)}
        >
          {table}
        </AdvanceCursorTable>
      )}
      filters={
        <>
          <ElmCallFilterButtons
            hasResults={hasResults}
            maxElmCalls={resultCount}
            elmCallFilter={markers.elmCalls}
            onElmCallFilterChange={(elmCalls) => {
              setMarkers({ elmCalls });
            }}
            eTrackerId="elm_call_advance_filter_e"
            kTrackerId="elm_call_advance_filter_k"
            pTrackerId="elm_call_advance_filter_p"
          />
          {hasNoMatches && (
            <Alert
              showIcon
              type="error"
              title="No matches found"
              description="A call may be incorrect, or the advance range may be too small. Try increasing the advance range."
            />
          )}
        </>
      }
    >
      <AdvanceFilterFields mode={mode} targetAdvance={targetAdvance} />
    </ToolForm>
  );
};
