import { EmbeddedRunTimer } from "~/rngToolsUi/timer/embeddedRunTimer";
import { EmeraldSeedToAdvances } from "./seedToAdvances";
import React, { useState } from "react";
import {
  Gen3Console,
  gen3ConsoleFpsMap,
  gen3ConsoleOptions,
} from "~/types/console";
import { Button, Flex } from "~/components";
import {
  FormCard,
  FormSection,
  FormSummary,
  NumberField,
  SelectField,
} from "~/components/form";

import Instructions_0_createBattleVideo from "./instructions_0_createBattleVideo.mdx";
import Instructions_1_validateFrame from "./instructions_1_validateFrame.mdx";
import Instructions_2_validateFrame from "./instructions_2_validateFrame.mdx";
import { BattleVideo, BattleVideoInfo } from "../battleVideo/battleVideo";
import { formatLargeInteger } from "~/utils/formatLargeInteger";
import { Wild3Action } from "~/rngTools";
import { AllOrNone } from "~/types";
import { Wild3CalibCaughtMonForPainting } from "../wild/wild3CalibCaughtMonForPainting";
import {
  targetAdvanceAfterPaintingLabel,
  targetAdvanceLabel,
  targetFrameBeforePaintingLabel,
} from "../pokemonRng/labels";

const FRAME_BATTLE_VIDEO_TO_SWEET_SCENT = 60 * 10; // ~10s
const NON_VBLANK_ADV_BATTLE_VIDEO_TO_SWEET_SCENT = 210;
const APPROX_ADV_BATTLE_VIDEO_TO_SWEET_SCENT =
  FRAME_BATTLE_VIDEO_TO_SWEET_SCENT +
  NON_VBLANK_ADV_BATTLE_VIDEO_TO_SWEET_SCENT;

const FRAME_PAINTING_TO_BATTLE_VIDEO = 60 * 80; // ~80s
const NON_VBLANK_ADV_PAINTING_TO_BATTLE_VIDEO = 380;
const APPROX_ADV_PAINTING_TO_BATTLE_VIDEO =
  FRAME_PAINTING_TO_BATTLE_VIDEO + NON_VBLANK_ADV_PAINTING_TO_BATTLE_VIDEO;

const DEFAULT_CALIB_FOR_PAINTING = 30;
const MIN_ADV_FOR_BATTLE_VIDEO = 6000; // Otherwise, the tool will say that the advance is too small.

export const PaintingReseedingTimers = ({
  frame_before_painting,
  existingBattleVideoAdv,
  consoleType: consoleTypeProp,
  setConsoleType: setConsoleTypeProp,
  calibration,
  setCalibration,
  displayInstructions = true,
}: {
  frame_before_painting: number;
  existingBattleVideoAdv: number;
  consoleType?: Gen3Console | null;
  setConsoleType: (consoleType: Gen3Console) => void;
  calibration: number;
  setCalibration: (calibration: number) => void;
  displayInstructions?: boolean;
}) => {
  const [consoleType, setConsoleType] = React.useState<Gen3Console>(
    consoleTypeProp ?? "GBA",
  );
  const fps = gen3ConsoleFpsMap[consoleType];

  const msPerFrame = 1000 / fps;
  const timeAtPaintingInteract = frame_before_painting - calibration;

  const millisecondsCreateVideo = [
    5000,
    timeAtPaintingInteract * msPerFrame,
    FRAME_PAINTING_TO_BATTLE_VIDEO * msPerFrame,
  ];
  const labelsCreateVideo = [
    "Soft reset START+SELECT+A+B",
    "Interact with the painting",
    "Close Battle Tower trainer opening phrase",
  ];

  const millisecondsValidateFrame = [
    5000,
    FRAME_BATTLE_VIDEO_TO_SWEET_SCENT * msPerFrame,
  ];
  const labelsValidateFrame = ["Close the Battle Video", "Trigger Sweet Scent"];

  return (
    <>
      <h2>Step 2: Interact with the painting and create the Battle Video</h2>
      {displayInstructions && <Instructions_0_createBattleVideo />}

      <FormCard>
        <FormSection>
          <FormSummary
            rows={[
              targetFrameBeforePaintingLabel(frame_before_painting),
              {
                label: "Battle Video created at",
                value: `~${formatLargeInteger(existingBattleVideoAdv)} advances after painting.`,
              },
              {
                label: "Console",
                value:
                  gen3ConsoleOptions.find(
                    (opt) => opt.value === consoleTypeProp,
                  )?.label ?? "",
                show: consoleTypeProp != null,
              },
            ]}
          />
          {consoleTypeProp == null && (
            <SelectField<Gen3Console>
              name="console"
              label="Console"
              value={consoleType}
              options={gen3ConsoleOptions}
              onChange={(val) => {
                setConsoleType(val);
                setConsoleTypeProp(val);
              }}
            />
          )}
          <NumberField
            label="Calibration + Offset (advance)"
            value={calibration}
            numType="decimal"
            onChange={(val) => setCalibration(val ?? 0)}
          />
        </FormSection>
      </FormCard>
      <EmbeddedRunTimer
        milliseconds={millisecondsCreateVideo}
        labels={labelsCreateVideo}
        startTrackerId="painting_battle_video_timer_start"
        stopTrackerId="painting_battle_video_timer_stop"
      />

      <h2>Step 3: Validate that the painting frame was hit</h2>
      {displayInstructions && <Instructions_1_validateFrame />}
      <EmbeddedRunTimer
        milliseconds={millisecondsValidateFrame}
        labels={labelsValidateFrame}
        startTrackerId="painting_battle_video_timer_start"
        stopTrackerId="painting_battle_video_timer_stop"
      />
    </>
  );
};

type Props = AllOrNone<{
  targetPaintingAdvs: {
    before: number;
    after: number;
  };
  onBattleVideoCreatedOrSkipped: (info: BattleVideoInfo) => void;
  targetAction: Wild3Action;
  clearAll?: () => void;
  specifiedBuffer?: number;
}> & { displayInstructions?: boolean };

export const EmeraldPaintingReseeding = ({
  targetPaintingAdvs: targetPaintingAdvsProp,
  onBattleVideoCreatedOrSkipped,
  targetAction,
  clearAll,
  specifiedBuffer,
  displayInstructions = true,
}: Props) => {
  const [targetPaintingAdvs, setTargetPaintingAdvs] = useState<{
    before: number;
    after: number;
  } | null>(targetPaintingAdvsProp ?? null);

  const [
    battleVideoAdvAfterPaintingConfirmed,
    setBattleVideoAdvAfterPaintingConfirmed,
  ] = useState<number | null>(null);

  const [consoleType, setConsoleType] = React.useState<Gen3Console>("GBA");

  const [calibrationForPainting, setCalibrationForPainting] = useState<number>(
    DEFAULT_CALIB_FOR_PAINTING,
  );

  React.useEffect(() => {
    setTargetPaintingAdvs(targetPaintingAdvsProp ?? null);
    setBattleVideoAdvAfterPaintingConfirmed(null);
    setCalibrationForPainting(DEFAULT_CALIB_FOR_PAINTING);
  }, [targetPaintingAdvsProp]);

  const setBattleVideoAdv =
    onBattleVideoCreatedOrSkipped == null || targetPaintingAdvs == null
      ? undefined
      : (adv: number | null, consoleType: Gen3Console | null) => {
          if (consoleType != null) {
            setConsoleType(consoleType);
          }
          onBattleVideoCreatedOrSkipped({
            targetPaintingAdvs,
            battleVideoAdvAfterPainting: adv ?? 0,
            consoleType: adv == null ? null : consoleType,
          });
        };

  const inputForm = () => (
    <>
      {displayInstructions && (
        <>
          <h2>Step 1: Selecting the target painting frame and advance</h2>
          <div>
            Fill the fields, press Generate and select the row with the smallest
            time to create Battle Video.
          </div>
        </>
      )}
      <EmeraldSeedToAdvances
        onSelected={(paintingAdvs) => {
          setTargetPaintingAdvs(paintingAdvs);
        }}
      />
    </>
  );

  const infoFromPrevStep = () => {
    if (targetPaintingAdvsProp == null) {
      return null;
    }

    return (
      <FormCard>
        <FormSection title="Info from the previous step">
          <FormSummary
            rows={[
              targetFrameBeforePaintingLabel(targetPaintingAdvsProp.before),
              targetAdvanceAfterPaintingLabel(targetPaintingAdvsProp),
              targetAdvanceLabel(
                targetPaintingAdvsProp.after,
                targetPaintingAdvsProp.before === 0,
              ),
            ]}
          />
          {clearAll != null && (
            <Button
              trackerId="paintingReseeding_clearAll"
              danger
              maxWidth={150}
              size="small"
              onClick={clearAll}
            >
              Clear All
            </Button>
          )}
        </FormSection>
      </FormCard>
    );
  };

  const content = () => {
    if (targetPaintingAdvs == null) {
      return null;
    }

    // case 1: no painting
    if (targetPaintingAdvs.before === 0) {
      // case 1a: not enough time for battle video
      if (targetPaintingAdvs.after < MIN_ADV_FOR_BATTLE_VIDEO) {
        return (
          <Flex vertical gap={20}>
            <div>
              No need to create Battle Video, because the number of advances is
              very small.
            </div>
          </Flex>
        );
      }

      // case 1b: enough time for battle video
      return (
        <>
          <h2>Create Battle Video (without Painting Reseeding)</h2>
          <BattleVideo
            key={`${targetPaintingAdvs.after}-${consoleType}`}
            specifiedBuffer={specifiedBuffer}
            fixedData={{
              targetAdvance: targetPaintingAdvs.after,
              isUpdatingExisting: false,
              existingBattleVideoAdv: 0,
              isAfterPainting: false,
              action: targetAction,
            }}
            setBattleVideoAdv={setBattleVideoAdv}
            showSkipButton={false}
          />
        </>
      );
    }

    // case 2: painting
    const targetAdvForPaintingCalib = {
      before: targetPaintingAdvs.before,
      after:
        APPROX_ADV_PAINTING_TO_BATTLE_VIDEO +
        APPROX_ADV_BATTLE_VIDEO_TO_SWEET_SCENT,
    };
    const setLatestHitAdv = (hitAdv: {
      frame_before_painting: number;
      adv_after_painting: number;
    }) => {
      const distBefore =
        hitAdv.frame_before_painting - targetAdvForPaintingCalib.before;
      if (distBefore === 0) {
        // Painting frame was hit
        const battleVideoAdvAfterPainting =
          hitAdv.adv_after_painting - APPROX_ADV_BATTLE_VIDEO_TO_SWEET_SCENT;

        setBattleVideoAdvAfterPaintingConfirmed(battleVideoAdvAfterPainting);
      } else {
        setCalibrationForPainting(calibrationForPainting + distBefore);
      }
    };

    const calibPaintingFrame = (
      <>
        <PaintingReseedingTimers
          existingBattleVideoAdv={APPROX_ADV_PAINTING_TO_BATTLE_VIDEO}
          frame_before_painting={targetAdvForPaintingCalib.before}
          calibration={calibrationForPainting}
          setCalibration={setCalibrationForPainting}
          setConsoleType={setConsoleType}
          displayInstructions={displayInstructions}
        />

        <Wild3CalibCaughtMonForPainting
          targetPaintingAdvs={targetAdvForPaintingCalib}
          setLatestHitAdv={setLatestHitAdv}
        />

        {displayInstructions && <Instructions_2_validateFrame />}

        {battleVideoAdvAfterPaintingConfirmed == null && (
          <Flex>
            <Button
              trackerId="wild3_painting_force_calib"
              danger
              onClick={() => {
                setBattleVideoAdvAfterPaintingConfirmed(
                  APPROX_ADV_PAINTING_TO_BATTLE_VIDEO,
                );
              }}
            >
              Skip validating the frame before painting was hit
            </Button>
          </Flex>
        )}
      </>
    );

    const updateBattleVideo = battleVideoAdvAfterPaintingConfirmed != null && (
      <>
        <h2>Update Battle Video</h2>
        <BattleVideo
          key={`${targetPaintingAdvs.after}-${consoleType}-${battleVideoAdvAfterPaintingConfirmed}`}
          specifiedBuffer={specifiedBuffer}
          fixedData={{
            consoleType,
            targetAdvance: targetPaintingAdvs.after,
            isUpdatingExisting: true,
            existingBattleVideoAdv: battleVideoAdvAfterPaintingConfirmed,
            isAfterPainting: true,
            action: targetAction,
          }}
          setBattleVideoAdv={setBattleVideoAdv}
          showSkipButton={false}
        />
      </>
    );

    return (
      <>
        {calibPaintingFrame}
        {updateBattleVideo}
      </>
    );
  };

  return (
    <Flex vertical gap={20}>
      {targetPaintingAdvsProp == null ? inputForm() : infoFromPrevStep()}

      {targetPaintingAdvs?.before === 0 && setBattleVideoAdv != null && (
        <Button
          trackerId="wild3_battle_video_skip_early"
          onClick={() => setBattleVideoAdv(null, null)}
        >
          Skip Battle Video
        </Button>
      )}

      {content()}
    </Flex>
  );
};
