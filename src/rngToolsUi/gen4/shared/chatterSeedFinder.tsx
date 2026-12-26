import React from "react";
import { useAtomValue, useSetAtom } from "jotai";
import type { ChatterPitch } from "~/rngTools";
import { ToolForm, type ToolFormSubmit } from "~/components/form";
import { ChatterFilterButtons, ChatterSounds } from "./chatterFilter";
import { formatChatterPitches, matchesHeardPitches } from "./chatterPitch";
import { getSeedTime4WithMarkers } from "./getFindableSeeds";
import { gen4MarkersAtom, setGen4MarkersAtom } from "./state/markers";
import { SeedTimeSearchFields } from "./seedTimeSearch/fields";
import {
  type SeedTimeSearchFormState,
  type SeedTimeSearchRow,
  getSeedTimeSearchColumns,
  seedTimeSearchInitialValues,
  seedTimeSearchValidator,
} from "./seedTimeSearch/utils";

type ResultRow = SeedTimeSearchRow & {
  chatterPitches: ChatterPitch[];
};

export const ChatterSeedFinder = () => {
  const markers = useAtomValue(gen4MarkersAtom);
  const setMarkers = useSetAtom(setGen4MarkersAtom);

  const [allResults, setAllResults] = React.useState<ResultRow[]>([]);
  const [filterItemCount, setFilterItemCount] = React.useState(
    seedTimeSearchInitialValues.filterItemCount,
  );

  const filteredResults = allResults.filter((result) => {
    return matchesHeardPitches(result.chatterPitches, markers.chatterPitches);
  });

  const onSubmit: ToolFormSubmit<SeedTimeSearchFormState> = async (opts) => {
    const results = await getSeedTime4WithMarkers({
      ...opts,
      includeCoinFlips: false,
      includeElmCalls: false,
      includeChatterPitches: true,
    });

    setFilterItemCount(opts.filterItemCount);
    setAllResults(results);
  };

  return (
    <ToolForm<SeedTimeSearchFormState, ResultRow>
      getColumns={(t) => {
        return [
          ...getSeedTimeSearchColumns(t, { trackerId: "chatter_select_seed" }),
          {
            title: t["Chatot Pitches"],
            dataIndex: "chatterPitches",
            render: formatChatterPitches,
          },
        ];
      }}
      results={filteredResults}
      initialValues={seedTimeSearchInitialValues}
      validationSchema={seedTimeSearchValidator}
      filters={
        <>
          <ChatterSounds />
          <ChatterFilterButtons
            pitches={markers.chatterPitches}
            setPitches={(chatterPitches) => setMarkers({ chatterPitches })}
            hasResults={allResults.length > 0}
            maxPitches={filterItemCount}
          />
        </>
      }
      onSubmit={onSubmit}
      rowKey="id"
      submitTrackerId="chatter_seed_search"
    >
      <SeedTimeSearchFields filterItemCountLabel="Pitch Count" />
    </ToolForm>
  );
};
