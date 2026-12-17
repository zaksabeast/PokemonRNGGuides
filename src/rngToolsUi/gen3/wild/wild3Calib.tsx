import React from "react";
import { Flex, Button } from "~/components";
import {
  FormCard,
  FormSection,
  FormSummary,
  type SummaryRow,
} from "~/components/form";
import { EmbeddedRunTimer } from "~/rngToolsUi/timer/embeddedRunTimer";
import {
  type TargetSetup,
  Wild3CalibSetupInput,
} from "./wild3TargetSetupInput";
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
import Instructions_calib_skip_setup from "./instructions_calib_skip_setup.mdx";
import { Wild3Action } from "../../../../rng_tools/pkg/rng_tools";
import { Wild3PokeblockDescription } from "~/components/form/pokemon/pokeblockField";
import { AVERAGE_LEAD_CYCLE_SPEED } from "./wild3LeadCycleSpeedInput";
import { Gen3CalibFields, CalibOffset } from "../pokemonRng/calib";
import { getGen3CalibPreviousStepRows } from "../pokemonRng/labels";
import {
  defaultAudioInfluences,
  formatWild3Weather,
  formatPlayingSong,
  getWild3AudioInfluenceOptions,
} from "./wild3AudioInfluences";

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
  battleVideoInfo: BattleVideoInfo;
  clearAll?: () => void;
}> & {
  displayInstructions?: boolean;
  simplified?: boolean;
  summaryTitle?: string;
  onEdit?: () => void;
  setupPrefill?: TargetSetup | null;
};

export const Wild3Calib = ({
  targetSetup: targetSetupProp,
  battleVideoInfo: battleVideoInfoProp,
  clearAll,
  displayInstructions = true,
  simplified = false,
  summaryTitle = "Setup info from previous steps",
  onEdit,
  setupPrefill,
}: Props) => {
  const [targetSetup, setTargetSetup] = React.useState<TargetSetup | null>(
    targetSetupProp ?? null,
  );
  const [targetSetupHasEncounter, setTargetSetupHasEncounter] =
    React.useState(false);
  const [battleVideoTargetPaintingAdvs, setBattleVideoTargetPaintingAdvs] =
    React.useState<TargetSetup["targetPaintingAdvs"] | null>(null);

  React.useEffect(() => {
    setTargetSetup(targetSetupProp ?? null);
  }, [targetSetupProp]);

  const [targetSetupResult, setTargetSetupResult] =
    React.useState<React.ReactNode>(null);

  const finalLeadCycleSpeed =
    targetSetup?.cycleOptions.leadCycleSpeed ?? AVERAGE_LEAD_CYCLE_SPEED;
  const finalAudioInfluences =
    targetSetup?.cycleOptions.audioInfluences ?? defaultAudioInfluences;
  const finalFeebasCycles = targetSetup?.feebasCycle ?? null;

  React.useEffect(() => {
    if (targetSetup == null) {
      setTargetSetupHasEncounter(false);
      return setTargetSetupResult(null);
    }

    calculateTargetSetupResult({
      targetSetup,
      showProbabilityInfo: !simplified,
    }).then(({ content, hasEncounter }) => {
      setTargetSetupResult(content);
      setTargetSetupHasEncounter(hasEncounter);

      if (hasEncounter && targetSetupProp == null) {
        setBattleVideoTargetPaintingAdvs(targetSetup.targetPaintingAdvs);
      }
    });
  }, [targetSetup, targetSetupProp, simplified]);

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
      <Wild3CalibSetupInput
        setTargetSetup={handleTargetSetupChange}
        setupPrefill={setupPrefill}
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
    if (battleVideoTargetPaintingAdvs == null) {
      return null;
    }

    return (
      <BattleVideoInfoInput
        targetPaintingAdvs={battleVideoTargetPaintingAdvs}
        setBattleVideoInfo={setBattleVideoInfo}
      />
    );
  };

  const canDoCalib =
    initialAdv > 0 || targetSetup?.targetPaintingAdvs.before === 0;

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
                description: isFishingAction(targetSetupProp.action)
                  ? "Map song plays when fishing while standing near water, not on a bike."
                  : "Map song plays when not on a bike.",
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

  const usingBattleVideo =
    (battleVideoInfo?.battleVideoAdvAfterPainting ?? 0) > 0;

  return (
    <Flex gap={32} vertical>
      {targetSetupProp == null ? targetSetupInputForm() : infoFromPrevSteps()}

      {targetSetupProp == null &&
        targetSetup != null &&
        targetSetupResult != null && (
          <FormCard>
            <FormSummary
              rows={[{ label: "Target Pokémon", value: targetSetupResult }]}
            />
          </FormCard>
        )}

      {targetSetupProp == null && battleVideoInfoInputForm()}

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
            setLatestHitAdv={setLatestHitAdv}
          />
          {hasHitTargetAdv && (
            <p>
              You hit the target advance but a different method. Try again, or
              search for a new setup with a higher likelihood.
            </p>
          )}
        </>
      )}
    </Flex>
  );
};
