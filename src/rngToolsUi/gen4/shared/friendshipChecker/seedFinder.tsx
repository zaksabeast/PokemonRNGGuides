import { useAtomValue, useSetAtom } from "jotai";
import { useCurrentStep } from "~/components/stepper/state";
import type { Species } from "~/rngTools";
import { getSeedTime4WithMarkers } from "../getFindableSeeds";
import { SeedTimeSearchFields } from "../seedTimeSearch/fields";
import {
  type SeedTimeSearchFormState,
  type SeedTimeSearchRow,
  seedTimeSearchInitialValues,
  seedTimeSearchValidator,
} from "../seedTimeSearch/utils";
import {
  gen4MarkersAtom,
  selectGen4SeedKeepingMarkersAtom,
  setGen4MarkersAtom,
} from "../state/markers";
import {
  type FriendshipCheckerState,
  getInitialFriendshipCheckerState,
  getMtAdvancesUsedByOpens,
} from "./progress";
import {
  partyInitialValues,
  withPartyFields,
  type WithPartyFields,
} from "./partyForm";
import FinderRecordingInstructions from "./instructions/finderRecording.mdx";
import { SeedNarrower } from "./seedNarrower";

type FinderFormState = WithPartyFields<SeedTimeSearchFormState>;

type FinderState = FriendshipCheckerState<SeedTimeSearchRow, FinderFormState>;

const finderValidator = withPartyFields(seedTimeSearchValidator);

const finderInitialValues: FinderFormState = {
  ...seedTimeSearchInitialValues,
  ...partyInitialValues,
};

const searchSeeds = async (
  searchOpts: FinderFormState,
): Promise<SeedTimeSearchRow[]> => {
  const results = await getSeedTime4WithMarkers({
    ...searchOpts,
    includeCoinFlips: false,
    includeElmCalls: false,
    includeChatterPitches: false,
  });

  return results.map(({ id, seed, seedTime }) => ({ id, seed, seedTime }));
};

export const FriendshipCheckerSeedFinder = () => {
  const [, setCurrentStep] = useCurrentStep();

  const markers = useAtomValue(gen4MarkersAtom);
  const setMarkers = useSetAtom(setGen4MarkersAtom);
  const selectSeed = useSetAtom(selectGen4SeedKeepingMarkersAtom);

  const state =
    markers.friendshipCheckerFinder ??
    getInitialFriendshipCheckerState<SeedTimeSearchRow, FinderFormState>(
      finderInitialValues,
    );

  const changeState = (newState: FinderState) => {
    setMarkers({ friendshipCheckerFinder: newState });
  };

  const selectConfirmedSeed = (
    seed: SeedTimeSearchRow,
    nonEggParty: Species[],
  ) => {
    selectSeed({
      seedTime: seed.seedTime,
      consumedMtAdvanceCount: getMtAdvancesUsedByOpens(nonEggParty.length),
    });
    setCurrentStep((step) => step + 1);
  };

  return (
    <SeedNarrower
      state={state}
      isPartySizeLocked={false}
      recordingInstructions={<FinderRecordingInstructions />}
      initialSearchOpts={state.searchOpts}
      validationSchema={finderValidator}
      searchFields={<SeedTimeSearchFields filterItemCountLabel={null} />}
      isSearchDisabled={false}
      searchSeeds={searchSeeds}
      confirmedSeedDetails={null}
      onStateChange={changeState}
      onSeedConfirmed={selectConfirmedSeed}
    />
  );
};
