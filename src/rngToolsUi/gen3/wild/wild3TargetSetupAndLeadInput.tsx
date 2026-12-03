import { Flex } from "~/components";
import { FormCard, FormSummary } from "~/components/form";

import Instructions_calib_skip_setup from "./instructions_calib_skip_setup.mdx";
import { TargetSetup, Wild3TargetSetupInput } from "./wild3TargetSetupInput";
import React from "react";
import { calculateTargetSetupResult } from "./calculateTargetSetupResult";
import { AVERAGE_LEAD_CYCLE_SPEED } from "./wild3LeadCycleSpeedInput";
import {
  defaultAudioInfluences,
  type Wild3AudioInfluences,
} from "./wild3AudioInfluences";
import {
  parseWild3CalibratorPrefill,
  type Wild3CalibratorPrefill,
} from "./wild3CalibratorLink";

type Props = {
  audioInfluences?: Wild3AudioInfluences;
  setAudioInfluences?: (audioInfluences: Wild3AudioInfluences) => void;
  setTargetSetup?: (targetSetup: TargetSetup) => void;
  setFeebasCycles?: (feebasCycles: number | null) => void;
  setLeadCycleSpeed?: (spd: number) => void;
  leadCycleSpeed: number;
  displayInstructions: boolean;
  permitEnablingDebugOptions: boolean;
  prefill?: Wild3CalibratorPrefill | null;
};

export const Wild3TargetSetupAndLeadInput = ({
  setTargetSetup: setTargetSetupProp,
  setFeebasCycles: setFeebasCyclesProp,
  audioInfluences: audioInfluencesProp,
  setAudioInfluences: setAudioInfluencesProp,
  setLeadCycleSpeed: setLeadCycleSpeedProp,
  leadCycleSpeed: leadCycleSpeedProp,
  displayInstructions,
  permitEnablingDebugOptions,
  prefill,
}: Props) => {
  const [targetSetup, setTargetSetup] = React.useState<TargetSetup | null>(
    null,
  );
  const [feebasCycles, setFeebasCycles] = React.useState<number | null>(null);
  const [useMgbaCycleTiming, setUseMgbaCycleTiming] = React.useState(false);

  const [localAudioInfluences, setLocalAudioInfluences] =
    React.useState<Wild3AudioInfluences>(
      prefill?.audioInfluences ?? defaultAudioInfluences,
    );

  const audioInfluences = audioInfluencesProp ?? localAudioInfluences;

  const setAudioInfluencesBoth = (audio: Wild3AudioInfluences) => {
    setLocalAudioInfluences(audio);
    setAudioInfluencesProp?.(audio);
  };

  const setTargetSetupBoth = (
    targetSetup: TargetSetup | null,
    selectedFeebasCycles: number | null = null,
  ) => {
    if (targetSetup == null && permitEnablingDebugOptions) {
      return; // When debugging, it is useful to not reset the target setup and debugging info.
    }

    const feebasCyclesToUse = targetSetup == null ? null : selectedFeebasCycles;

    setTargetSetup(targetSetup);
    setFeebasCycles(feebasCyclesToUse);
    setFeebasCyclesProp?.(feebasCyclesToUse);
    if (targetSetup != null) {
      setAudioInfluencesBoth(targetSetup.cycleOptions.audioInfluences);
      setLeadCycleSpeed(targetSetup.cycleOptions.leadCycleSpeed);
      setLeadCycleSpeedProp?.(targetSetup.cycleOptions.leadCycleSpeed);
      setUseMgbaCycleTiming(targetSetup.cycleOptions.useMgbaCycleTiming);
      setTargetSetupProp?.(targetSetup);
    }
  };

  const [localLeadCycleSpeed, setLeadCycleSpeed] =
    React.useState<number>(leadCycleSpeedProp);
  const leadCycleSpeed =
    setLeadCycleSpeedProp == null ? localLeadCycleSpeed : leadCycleSpeedProp;

  const [targetSetupResult, setTargetSetupResult] =
    React.useState<React.ReactNode>(null);

  React.useEffect(() => {
    if (targetSetup == null) {
      return setTargetSetupResult(null);
    }

    calculateTargetSetupResult(
      targetSetup,
      leadCycleSpeed,
      audioInfluences,
      feebasCycles,
      true,
      false,
      useMgbaCycleTiming,
    ).then(({ content }) => {
      setTargetSetupResult(content);
    });
  }, [
    leadCycleSpeed,
    targetSetup,
    audioInfluences,
    feebasCycles,
    useMgbaCycleTiming,
  ]);

  return (
    <Flex vertical gap={10}>
      {displayInstructions && <Instructions_calib_skip_setup />}
      <Wild3TargetSetupInput
        setTargetSetup={setTargetSetupBoth}
        prefill={prefill}
        showAdvancedByDefault
        permitEnablingDebugOptions={permitEnablingDebugOptions}
      />
      {targetSetupResult != null && targetSetup != null && (
        <Flex vertical gap={20} mt={20}>
          <FormCard>
            <FormSummary
              rows={[{ label: "Target Pokémon", value: targetSetupResult }]}
            />
          </FormCard>
        </Flex>
      )}
    </Flex>
  );
};

export const Wild3TargetSetupAndLeadInputStandalone = ({
  permitEnablingDebugOptions,
}: {
  permitEnablingDebugOptions: boolean;
}) => {
  const [prefill] = React.useState(() =>
    parseWild3CalibratorPrefill(
      typeof window === "undefined" ? "" : window.location.search,
    ),
  );

  return (
    <Wild3TargetSetupAndLeadInput
      leadCycleSpeed={AVERAGE_LEAD_CYCLE_SPEED}
      displayInstructions={false}
      permitEnablingDebugOptions={permitEnablingDebugOptions}
      prefill={prefill}
    />
  );
};
