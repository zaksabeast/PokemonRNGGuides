import { useAtomValue, useSetAtom } from "jotai";
import { ResultTable } from "~/components/resultTable";
import { useActiveRouteTranslations } from "~/hooks/useActiveRoute";
import { rngTools, type SeedTime4 } from "~/rngTools";
import { useCalibrateTimer } from "../useCalibrateTimer";
import { SeedCalibratorFields } from "../seedTimeCalibration/fields";
import {
  type CalibrationRow,
  getCalibrationResultColumns,
  type SeedCalibratorFormState,
  seedCalibratorInitialValues,
  seedCalibratorValidator,
  toCalibrationRows,
} from "../seedTimeCalibration/utils";
import { gen4MarkersAtom, setGen4MarkersAtom } from "../state/markers";
import { gen4TargetAtom } from "../state/target";
import {
  type FriendshipCheckerState,
  getConfirmedSeed,
  getInitialFriendshipCheckerState,
} from "./progress";
import {
  partyInitialValues,
  withPartyFields,
  type WithPartyFields,
} from "./partyForm";
import CalibratorRecordingInstructions from "./instructions/calibratorRecording.mdx";
import { SeedNarrower } from "./seedNarrower";

type CalibratorFormState = WithPartyFields<SeedCalibratorFormState>;

type CalibratorState = FriendshipCheckerState<
  CalibrationRow,
  CalibratorFormState
>;

const calibratorValidator = withPartyFields(seedCalibratorValidator);

const getCalibratorInitialValues = (
  lockedPartySize: number | null,
): CalibratorFormState => ({
  ...seedCalibratorInitialValues,
  ...partyInitialValues,
  partySize: lockedPartySize ?? partyInitialValues.partySize,
});

const searchSeedsNear = async (
  targetSeedTime: SeedTime4,
  searchOpts: SeedCalibratorFormState,
): Promise<CalibrationRow[]> => {
  const results = await rngTools.get_relative_dppt_seedtimes({
    seedtime: targetSeedTime,
    delay_offset: searchOpts.delayOffset,
    second_offset: searchOpts.secondOffset,
    coin_flip_count: 0,
  });

  return toCalibrationRows(results, targetSeedTime, () => ({}));
};

type CalibrationResultTableProps = {
  confirmedSeed: CalibrationRow;
};

const CalibrationResultTable = ({
  confirmedSeed,
}: CalibrationResultTableProps) => {
  const t = useActiveRouteTranslations();

  return (
    <ResultTable<CalibrationRow>
      columns={getCalibrationResultColumns(t)}
      dataSource={[confirmedSeed]}
      rowKey="id"
      pagination={false}
    />
  );
};

export const FriendshipCheckerSeedCalibrator = () => {
  const target = useAtomValue(gen4TargetAtom);
  const markers = useAtomValue(gen4MarkersAtom);
  const setMarkers = useSetAtom(setGen4MarkersAtom);

  const { calibrateTimer, messageContextHolder } = useCalibrateTimer();

  const lockedPartySize = target?.friendshipCheckerPartySize ?? null;
  const state =
    markers.friendshipCheckerCalibrator ??
    getInitialFriendshipCheckerState<CalibrationRow, CalibratorFormState>(
      getCalibratorInitialValues(lockedPartySize),
    );

  const confirmedSeed = getConfirmedSeed(state.matchingSeeds);

  const changeState = (newState: CalibratorState) => {
    setMarkers({ friendshipCheckerCalibrator: newState });
  };

  const searchSeeds = async (searchOpts: CalibratorFormState) => {
    return target == null ? [] : searchSeedsNear(target.seedTime, searchOpts);
  };

  const calibrateToSeed = (seed: CalibrationRow) => {
    calibrateTimer(seed.delay);
  };

  return (
    <>
      {messageContextHolder}
      <SeedNarrower
        key={target?.id}
        state={state}
        isPartySizeLocked={lockedPartySize != null}
        recordingInstructions={<CalibratorRecordingInstructions />}
        initialSearchOpts={state.searchOpts}
        validationSchema={calibratorValidator}
        searchFields={<SeedCalibratorFields />}
        isSearchDisabled={target == null}
        searchSeeds={searchSeeds}
        confirmedSeedDetails={
          confirmedSeed == null ? null : (
            <CalibrationResultTable confirmedSeed={confirmedSeed} />
          )
        }
        onStateChange={changeState}
        onSeedConfirmed={calibrateToSeed}
      />
    </>
  );
};
