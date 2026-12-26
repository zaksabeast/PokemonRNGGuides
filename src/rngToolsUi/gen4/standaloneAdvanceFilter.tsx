import React from "react";
import { match } from "ts-pattern";
import { Flex } from "~/components";
import { FormCard, RadioField, type RadioOption } from "~/components/form";
import { useActiveRouteTranslations } from "~/hooks/useActiveRoute";
import { ChatterAdvanceFinder } from "./shared/chatterFilter";
import { ChatterSeedFinder } from "./shared/chatterSeedFinder";
import { FriendshipCheckerSeedFinder } from "./shared/friendshipChecker/seedFinder";
import { HgssElmCallAdvanceFilterBase } from "./shared/hgssElmCalls/advanceFilter";
import { gen4MarkersAtom, setGen4MarkersAtom } from "./shared/state/markers";
import { gen4TargetAtom } from "./shared/state/target";
import { atom, useAtom, useAtomValue, useSetAtom } from "jotai";

type FilterMode = "chatot" | "elm" | "friendshipChecker" | "chatotSeed";

const filterModeAtom = atom<FilterMode>("chatot");

const StandaloneChatterAdvanceFinder = () => {
  const target = useAtomValue(gen4TargetAtom);
  const { chatterPitches } = useAtomValue(gen4MarkersAtom);
  const setMarkers = useSetAtom(setGen4MarkersAtom);

  // Kept from the first render because a new initial value resets the form while pitches are being added.
  const [initialMaxAdvance] = React.useState(chatterPitches.length + 10);

  return (
    <ChatterAdvanceFinder
      seed={target?.seedTime.seed}
      initialMaxAdvance={initialMaxAdvance}
      heardPitches={chatterPitches}
      setHeardPitches={(chatterPitches) => setMarkers({ chatterPitches })}
      mode="standalone"
      submitTrackerId="standalone_chatter_filter"
    />
  );
};

export const StandaloneGen4AdvanceFilter = () => {
  const t = useActiveRouteTranslations();
  const [filterMode, setFilterMode] = useAtom(filterModeAtom);
  const target = useAtomValue(gen4TargetAtom);

  const filterModeOptions: RadioOption<FilterMode>[] = [
    { label: t["Chatot Advance Finder"], value: "chatot" },
    { label: t["Pokégear Calls"], value: "elm" },
    { label: t["Friendship Checker"], value: "friendshipChecker" },
    { label: t["Chatot Seed Finder"], value: "chatotSeed" },
  ];

  const filter = match(filterMode)
    .with("chatot", () => <StandaloneChatterAdvanceFinder />)
    .with("elm", () => (
      <HgssElmCallAdvanceFilterBase
        seed={target?.seedTime.seed}
        targetAdvance={target?.mtAdvance}
        mode="standalone"
        submitTrackerId="elm_call_advance_filter_generate"
      />
    ))
    .with("friendshipChecker", () => <FriendshipCheckerSeedFinder />)
    .with("chatotSeed", () => <ChatterSeedFinder />)
    .exhaustive();

  return (
    <Flex vertical gap={16}>
      <FormCard>
        <RadioField<FilterMode>
          label={t["Filter"]}
          cellSize="word"
          value={filterMode}
          options={filterModeOptions}
          onChange={setFilterMode}
        />
      </FormCard>
      {filter}
    </Flex>
  );
};
