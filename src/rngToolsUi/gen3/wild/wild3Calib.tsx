import React from "react";
import { Flex, Button } from "~/components";
import {
  FormCard,
  FormSection,
  FormSummary,
  type SummaryRow,
} from "~/components/form";
import { EmbeddedRunTimer } from "~/rngToolsUi/timer/embeddedRunTimer";
import { TargetSetup } from "./wild3TargetSetupInput";
import { Wild3CalibCaughtMon } from "./wild3CalibCaughtMon.component";
import { Gen3Console, gen3ConsoleFpsMap } from "~/types/console";
import {
  FEEBAS_MAP,
  formatActionName,
  formatLeadLabel,
  formatMapName,
  isFishingAction,
} from "./utils";
import { BattleVideoInfo } from "../battleVideo/battleVideo";
import { AllOrNone } from "~/types";
import { BattleVideoInfoInput } from "../battleVideo/calibBattleVideoInfoInput";
import { calculateTargetSetupResult } from "./calculateTargetSetupResult";
import { Gen3Method } from "~/rngTools";
import { FeebasTileVisualizer } from "./feebasMap";

import Instructions_calib_with_battle_video from "./instructions_calib_with_battle_video.mdx";
import Instructions_calib_without_battle_video from "./instructions_calib_without_battle_video.mdx";
import Instructions_calib_wrong_method from "./instructions_calib_wrong_method.mdx";
import Instructions_calib_skip_setup from "./instructions_calib_skip_setup.mdx";
import { Wild3Action } from "../../../../rng_tools/pkg/rng_tools";
import { Wild3PokeblockDescription } from "~/components/form/pokemon/pokeblockField";
import { AVERAGE_LEAD_CYCLE_SPEED } from "./wild3LeadCycleSpeedInput";
import { Wild3TargetSetupInput } from "./wild3TargetSetupInput";
import { Gen3CalibFields, CalibOffset } from "../pokemonRng/calib";
import { getGen3CalibPreviousStepRows } from "../pokemonRng/labels";
import {
  defaultAudioInfluences,
  type Wild3AudioInfluences,
  formatWild3Weather,
  formatPlayingSong,
  getWild3AudioInfluenceOptions,
} from "./wild3AudioInfluences";
import { createWild3CalibratorHref } from "./wild3CalibratorLink";

const FISHING_CALIB_OFFSET: CalibOffset = {
  offset: 4,
  // assuming x2 fishing attempts and using SELECT to activate rod, (+3 advs per attempt)
  calibNoBattleVideo: 17,
  calibBattleVideo: 11,
};

const CALIB_OFFSET_BY_ACTION = {
  OldRod: FISHING_CALIB_OFFSET,
  GoodRod: FISHING_CALIB_OFFSET,
  SuperRod: FISHING_CALIB_OFFSET,
  SweetScentLand: {
    offset: 264,
    calibNoBattleVideo: 10,
    calibBattleVideo: 6, // (SetSaveBlocksPointers + x2 MoveSaveBlocks_ResetHeap) called twice
  },
  SweetScentWater: {
    offset: 354,
    calibNoBattleVideo: 10,
    calibBattleVideo: 6,
  },
  RockSmash: {
    // assuming interacting with the rock from the overworld
    offset: 301,
    calibNoBattleVideo: 10,
    calibBattleVideo: 6,
  },
} as const satisfies Record<Wild3Action, CalibOffset>;

const getEncounterTimerLabel = (action: Wild3Action | undefined): string => {
  if (action != null && isFishingAction(action)) {
    return "Press A to reel in the Pokemon";
  }
  if (action === "RockSmash") {
    return "Press A to smash the rock";
  }
  return "Trigger Sweet Scent";
};

type Props = AllOrNone<{
  targetSetup: TargetSetup;
  audioInfluences: Wild3AudioInfluences;
  battleVideoInfo: BattleVideoInfo;
  leadCycleSpeed: number;
  feebasCycles?: number | null;
  clearAll?: () => void;
}> & {
  displayInstructions?: boolean;
  simplified?: boolean;
  summaryTitle?: string;
  onEdit?: () => void;
};

export const Wild3Calib = ({
  targetSetup: targetSetupProp,
  audioInfluences: audioInfluencesProp,
  leadCycleSpeed: leadCycleSpeedProp,
  feebasCycles: feebasCyclesProp,
  battleVideoInfo: battleVideoInfoProp,
  clearAll,
  displayInstructions = true,
  simplified = false,
  summaryTitle = "Setup info from previous steps",
  onEdit,
}: Props) => {
  const [targetSetup, setTargetSetup] = React.useState<TargetSetup | null>(
    targetSetupProp ?? null,
  );
  const [localFeebasCycles, setLocalFeebasCycles] = React.useState<
    number | null
  >(null);
  const [targetSetupHasEncounter, setTargetSetupHasEncounter] =
    React.useState(false);

  React.useEffect(() => {
    setTargetSetup(targetSetupProp ?? null);
  }, [targetSetupProp]);

  const [targetSetupResult, setTargetSetupResult] =
    React.useState<React.ReactNode>(null);

  const finalLeadCycleSpeed =
    targetSetup?.cycleOptions.leadCycleSpeed ??
    leadCycleSpeedProp ??
    AVERAGE_LEAD_CYCLE_SPEED;
  const finalAudioInfluences =
    targetSetup?.cycleOptions.audioInfluences ??
    audioInfluencesProp ??
    defaultAudioInfluences;
  const finalFeebasCycles =
    feebasCyclesProp === undefined ? localFeebasCycles : feebasCyclesProp;

  React.useEffect(() => {
    if (targetSetup == null) {
      setTargetSetupHasEncounter(false);
      return setTargetSetupResult(null);
    }

    calculateTargetSetupResult(
      targetSetup,
      targetSetup.cycleOptions.useAdvancedCycleOptions
        ? finalLeadCycleSpeed
        : null,
      finalAudioInfluences,
      finalFeebasCycles,
      !simplified,
      !targetSetup.cycleOptions.useAdvancedCycleOptions,
      targetSetup.cycleOptions.useMgbaCycleTiming,
      true,
    ).then(({ content, hasEncounter }) => {
      setTargetSetupResult(content);
      setTargetSetupHasEncounter(hasEncounter);
    });
  }, [
    finalLeadCycleSpeed,
    targetSetup,
    finalAudioInfluences,
    finalFeebasCycles,
    simplified,
  ]);

  const [battleVideoInfo, setBattleVideoInfo] =
    React.useState<BattleVideoInfo | null>(battleVideoInfoProp ?? null);

  React.useEffect(() => {
    setBattleVideoInfo(battleVideoInfoProp ?? null);
  }, [battleVideoInfoProp]);

  const [consoleTypeFromInput, setConsoleTypeFromInput] =
    React.useState<Gen3Console>("GBA");

  const [humanInputDelay, setHumanInputDelay] = React.useState<number | null>(
    0,
  );
  const [hasHitTargetAdv, setHasHitTargetAdv] = React.useState(false);

  React.useEffect(() => {
    setHasHitTargetAdv(false);
  }, [targetSetupProp]);

  const handleTargetSetupChange = (setup: TargetSetup | null) => {
    setTargetSetup(setup);
    setHasHitTargetAdv(false);
  };

  const targetSetupInputForm = () => (
    <>
      {displayInstructions && <Instructions_calib_skip_setup />}
      <Wild3TargetSetupInput
        setTargetSetup={(setup, feebasCycles) => {
          handleTargetSetupChange(setup);
          setLocalFeebasCycles(feebasCycles ?? null);
        }}
      />
    </>
  );

  const setLatestHitAdv = (
    hitAdv: {
      frame_before_painting: number;
      adv_after_painting: number;
    },
    hitMethod: Gen3Method,
  ) => {
    if (
      hitAdv.adv_after_painting === targetSetup?.targetPaintingAdvs.after &&
      hitMethod !== targetSetup?.targetMethod
    ) {
      setHasHitTargetAdv(true);
    }

    setHumanInputDelay(
      (humanInputDelay ?? 0) + hitAdv.adv_after_painting - targetForTimer,
    );
  };

  const targetForTimer = targetSetup?.targetPaintingAdvs.after ?? 0;

  const initialAdv = battleVideoInfo?.battleVideoAdvAfterPainting ?? 0;

  const { offset, calibBattleVideo, calibNoBattleVideo } =
    CALIB_OFFSET_BY_ACTION[targetSetup?.action ?? "SweetScentLand"];

  const calibration = initialAdv > 0 ? calibBattleVideo : calibNoBattleVideo;

  const advFromTimer =
    targetForTimer - initialAdv - (humanInputDelay ?? 0) - offset - calibration;

  const consoleType = battleVideoInfo?.consoleType ?? consoleTypeFromInput;

  const milliseconds = [
    5000,
    Math.round((advFromTimer / gen3ConsoleFpsMap[consoleType]) * 1000),
  ];
  const labels = [
    initialAdv > 0 ? "Close the Battle Video" : "Soft reset START+SELECT+A+B",
    getEncounterTimerLabel(targetSetup?.action),
  ];

  const battleVideoInfoInputForm = () => {
    if (targetSetup == null || !targetSetupHasEncounter) {
      return null;
    }

    return (
      <BattleVideoInfoInput
        targetPaintingAdvs={targetSetup.targetPaintingAdvs}
        setBattleVideoInfo={setBattleVideoInfo}
      />
    );
  };

  const canDoCalib =
    battleVideoInfo != null || targetSetup?.targetPaintingAdvs.before === 0;

  const infoFromPrevSteps = () => {
    if (targetSetupProp == null) {
      return null;
    }

    const { weathers } = getWild3AudioInfluenceOptions(
      targetSetupProp.map,
      targetSetupProp.action,
    );
    const rows: SummaryRow[] = [
      {
        label: "Map",
        value: formatMapName(targetSetupProp.map),
      },
      {
        label: "Player action",
        value: formatActionName(targetSetupProp.action),
      },
      {
        label: "Weather audio",
        value: formatWild3Weather(finalAudioInfluences.weather),
        show: !simplified && weathers.length > 1,
      },
      {
        label: "Playing song",
        value: formatPlayingSong(finalAudioInfluences.playing_song),
        tooltip:
          finalAudioInfluences.playing_song === "MapSong"
            ? {
                title: "Map song",
                description: (
                  <>
                    <p>
                      If fishing: Fish while standing near water, not on a bike.
                    </p>
                    <p>
                      If Sweet Scent (Land): Trigger Sweet Scent while not on a
                      bike.
                    </p>
                  </>
                ),
              }
            : undefined,
        show: !simplified,
      },
      {
        label: "Requires White Flute?",
        value: targetSetupProp.requiresWhiteFlute ? "Yes" : "No",
        show: targetSetupProp.action === "RockSmash",
      },
      {
        label: "Pokéblock",
        value:
          targetSetupProp.safariPokeblock !== null ? (
            <Wild3PokeblockDescription
              pokeblock={targetSetupProp.safariPokeblock}
            />
          ) : null,
        show: targetSetupProp.safariPokeblock !== null,
      },
      {
        label: "Lead",
        value: formatLeadLabel(targetSetupProp.lead),
      },
      ...getGen3CalibPreviousStepRows({
        targetSetup: targetSetupProp,
        battleVideoInfo: battleVideoInfoProp,
        initialAdv,
        showTargetMethod: !simplified,
      }),
      {
        label: "Lead Cycle Speed",
        value: finalLeadCycleSpeed,
        show:
          !simplified &&
          targetSetupProp.lead !== "Egg" &&
          targetSetupProp.cycleOptions.useAdvancedCycleOptions,
      },
      {
        label: "Target Pokémon",
        value: targetSetupResult,
      },
      {
        label: "Fishing spot",
        value: finalFeebasCycles != null && (
          <FeebasTileVisualizer selectedTileCycle={finalFeebasCycles} />
        ),
        show:
          targetSetupProp.map === FEEBAS_MAP &&
          isFishingAction(targetSetupProp.action) &&
          finalFeebasCycles != null,
      },
    ];

    return (
      <FormCard>
        <FormSection title={summaryTitle}>
          <FormSummary rows={rows} />
          {clearAll != null && (
            <Flex gap={8}>
              {onEdit != null && (
                <Button
                  trackerId="wild3Calib_edit"
                  maxWidth={150}
                  size="small"
                  onClick={onEdit}
                >
                  Edit
                </Button>
              )}
              <Button
                trackerId="wild3Calib_clearAll"
                danger
                maxWidth={150}
                size="small"
                onClick={clearAll}
              >
                Clear All
              </Button>
            </Flex>
          )}
        </FormSection>
      </FormCard>
    );
  };

  const inputForms = () => {
    return (
      <>
        {targetSetupInputForm()}
        {battleVideoInfoInputForm()}
      </>
    );
  };

  const usingBattleVideo =
    (battleVideoInfo?.battleVideoAdvAfterPainting ?? 0) > 0;

  return (
    <Flex gap={32} vertical>
      {targetSetupProp == null ? inputForms() : infoFromPrevSteps()}

      {targetSetupProp == null && targetSetupResult != null && (
        <FormCard>
          <FormSummary
            rows={[{ label: "Target Pokémon", value: targetSetupResult }]}
          />
        </FormCard>
      )}

      {canDoCalib && targetSetup != null && targetSetupHasEncounter && (
        <>
          {displayInstructions &&
            (usingBattleVideo ? (
              <Instructions_calib_with_battle_video />
            ) : (
              <Instructions_calib_without_battle_video />
            ))}
          <Gen3CalibFields
            battleVideoInfoProp={battleVideoInfoProp}
            consoleTypeFromInput={consoleTypeFromInput}
            setConsoleTypeFromInput={setConsoleTypeFromInput}
            calibration={calibration}
            offset={offset}
            humanInputDelay={humanInputDelay}
            setHumanInputDelay={setHumanInputDelay}
          />
          <EmbeddedRunTimer
            milliseconds={milliseconds}
            labels={labels}
            startTrackerId="start_wild3_calib_timer"
            stopTrackerId="stop_wild3_calib_timer"
          />
          <Wild3CalibCaughtMon
            targetSetup={targetSetup}
            feebasCycles={finalFeebasCycles}
            audioInfluences={finalAudioInfluences}
            setLatestHitAdv={setLatestHitAdv}
            leadCycleSpeed={finalLeadCycleSpeed}
          />
          {hasHitTargetAdv && targetSetup != null && (
            <>
              {simplified ? (
                <p>
                  You hit the target advance but a different method. Try again,
                  or use Ignore Recommended Setups to search with an Egg lead
                  for a more consistent setup.
                </p>
              ) : (
                <>
                  <Instructions_calib_wrong_method />
                  {targetSetup.lead !== "Egg" && (
                    <a
                      href={createWild3CalibratorHref(
                        targetSetup,
                        finalFeebasCycles,
                        finalAudioInfluences,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Wild Method Likelihood Calibrator
                    </a>
                  )}
                </>
              )}
            </>
          )}
        </>
      )}
    </Flex>
  );
};
