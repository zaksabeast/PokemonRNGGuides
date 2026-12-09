import { atomWithPersistence, useAtom } from "~/state/localStorage";
import { TargetSetup } from "./wild3TargetSetupInput";
import { useHydrate } from "~/hooks/useHydrate";
import { Skeleton } from "antd";
import { EmeraldPaintingReseeding } from "../paintingReseeding/paintingReseeding";
import { Wild3TargetSetupSearcher } from "./wild3TargetSetupSearcher";
import { hydrationLock } from "~/utils/hydration";
import { Flex } from "~/components/flex";
import { useCurrentStep } from "~/components/stepper/state";
import { Wild3Calib } from "./wild3Calib";
import { BattleVideoInfo } from "../battleVideo/battleVideo";
import { EmeraldAceChangeSid } from "../ace/emeraldAceChangeSid";
import { createBattleVideoInfoAtom } from "../pokemonRng/shared";
import { atom } from "jotai";
import { SwitchField } from "~/components/form";
import React from "react";
import { targetSetupAtomSchema } from "./wild3TargetSetupAtomSchema";

/*
Possible user flows (documentation for testing):
 - Case 1) Step 1: Low target advance without painting. Step 2: Too low to create battle video, so must skip.
      Step1: Abra, no filter, adv 1005, Wild1. (Abra, Lvl 7, Male, InnerFocus, Lonely, HP 21, ATK 8, DEF 7, SPA 20, SPD 14, SPE 18)
      Step2: Skip.
      Step3: Wild1 bad adv: Whismur, Lvl 6, Female, Hasty, Soundproof, 24/12/7/11/9/9, adv 1027
             Wild2 target adv: Abra, Lvl 7, Male, InnerFocus, Lonely, HP 21, ATK 8, DEF 8, SPA 20, SPD 14, SPE 17
 - Case 2) Step 1: Target advance without painting. Step 2: Press "Skip Battle Video".
      Step1: Abra, no filter, min adv 10000, select adv 10004, Wild1 (Abra, Lvl 8, Male, Careful, HP 22, ATK 10, DEF 9, SPA 19, SPD 16, SPE 21).
      Step2: Skip.
      Step3: Zubat, Lvl 7, Female, Serious, 23/12/11/9/12/14, adv 10008
 - Case 3) Step 1: Target advance without painting. Step 2: Skip the step without confirming. Step 3: Assumes no battle video was created.
      Same as Case 2)
 - Case 4) Step 1: Target advance without painting. Step 2: Create battle video.
      Same as Case 2)
 - Case 5) Step 1: Target advance with painting. Step 2: Can create and update battle video.
      Step 1: Abra, with painting, 31/31/31/31/31/31. select 2,582 | ~19,887.  (Abra, Lvl 7, Male, Synchronize, Modest, HP 22, ATK 8, DEF 9, SPA 23, SPD 14, SPE 19)
      Step 2:  1 painting frame early: Golbat, Lvl 38, Male, Inner Focus, Rash, 107/73/58/63/58/76, adv 5870
               On painting frame target: Makuhita, Lvl 36, Female, Guts, Modest, 100/51/32/30/26/30, adv 5919
      Step 3: Nincada, Lvl 6, Female, Compound Eyes, Naive, 19/10/17/8/8/12, adv 20000
 - Case 6) Step 1: Target advance with painting. Step 2: Create battle video but can't update battle video because too close to target.
       Same as Case 5, but manually specify a battle video safety buffer of 20,000.
 - Case 7) Step 1: Target advance with painting. Step 2: "Skip Battle Video" is unavailable.
       Navigate to Step 3 directly and verify that it requires a Battle Video from Step 2.
 - Case 8) Skip Step 1. Step 2: Battle video without painting. Step 3: Must provide target and battle video info.
 - Case 9) Skip Step 1. Step 2: Painting. Can create but can't update battle video because too close to target. Step 3: Must provide target and battle video info.
 - Case 10) Skip Step 1. Step 2: Painting. Can create and update battle video. Step 3: Must provide target and battle video info.
 - Case 11) Skip Step 1 & 2. Step 3: Must provide target and battle video info.
      Route 116, Sweet Scent, Ordinary Lead, Custom speed 100, advs 2,582 | ~19,887, wild1 (Abra, Lvl 7, Male, Synchronize, Modest, HP 22, ATK 8, DEF 9, SPA 23, SPD 14, SPE 19)
 - Case 12) Step 1: Search for Abra at advance 1005, Wild4, ordinary lead.
      Compare results with "Using RNG-manipulated lead PID?" off and on.
      The first search shows common likelihood. The second shows Ideal Lead Speed and Ideal Likelihood.
      Select a setup and skip Step 2. Step 3 uses the selected setup's audio and lead speed
      and shows the setup as a read-only summary.
 - Case 13) Step 1: Search with shininess set to Any and no level or Hidden Power filter.
      Verify the combined TID/SID row and that Level and Hidden Power columns are hidden.
      Search again with a minimum or maximum level and a Hidden Power filter to reveal those columns.
      For a Feebas setup, hover over Likelihood and verify the method includes its VBlank count, such as Wild4-F2.
 - Case 14) Step 3: From a Step 1 setup, compare Edit with Clear All.
      Both stay on Step 3 and clear the selected target and Battle Video.
      Edit prefills the manual form from the previous setup. Clear All opens it with defaults.
 - Case 15) Step 3: Skip Step 1 and calculate a manual target.
      The Target Pokémon summary appears above the Battle Video and Console fields.
      Edit a setup field. The summary and timer hide until recalculation, and Battle Video inputs keep their values.
      In the manual form, choosing an Egg lead hides the lead speed input.
      With advanced cycle options open, verify that weather is hidden when there is one choice and that a 0% likelihood has a colored warning triangle.
 - Case 16) Step 3: Toggle "Display advanced distinguishing fields" while finding a caught Pokémon.
      Nature stays visible, and Gender appears for species with multiple possible genders.
      The toggle controls Rare Candy inputs and the Remove, Rare Candy stats, and IV Rating columns.
 - Case 17) Open the Likelihood Calibrator from the manual form's advanced options.
      Verify that it opens in a new tab with the setup, audio, and lead speed prefilled.
      Cycle options are always visible. The method distribution and cycle details update as inputs change.
 - Case 18) Turn off "Show instructions" and navigate through the three steps.
      The guide instructions are hidden and the tools remain available.
*/

/*
 ===Components overview ===

Utilities:
  - Wild3CalibSetupInput
      submits a manual TargetSetup and clears the calculated target when setup inputs change
  - EmeraldPaintingReseeding
      input = target advance
      output = battle video
  - Wild3CalibCaughtMon
      input = target setup
      displays fields to specify caught pokemon
      output = hit advance

Standalone:
  - Wild3 (Root for steps 1,2,3): 
    Step-1: Wild3TargetSetupSearcher
        display: fields to search for target pokemon
        output = TargetSetup (including cycle options and the Feebas cycle)

    Step-2: EmeraldPaintingReseeding

    Step-3: Wild3Calib
      Mode 1: If Step 1 is completed, uses the selected setup and Battle Video info as readonly. Then Wild3CalibCaughtMon
      Mode 2: If Step 1 is skipped, displays Wild3CalibSetupInput. Then Wild3CalibCaughtMon

  - Wild3LikelihoodCalibrator
      setup fields and shows the live method distribution and cycle details with all possible cycle calibration options
*/

const targetSetupAtom = atomWithPersistence(
  "emerald_wild_targetSetup",
  targetSetupAtomSchema,
  { targetSetup: null },
);

const battleVideoInfoAtom = createBattleVideoInfoAtom(
  "emerald_wild_battleVideoInfo",
);
const showInstructionsAtom = atom(true);

export const Wild3ShowInstructionsControl = () => {
  const [showInstructions, setShowInstructions] = useAtom(showInstructionsAtom);

  return (
    <SwitchField
      label="Show instructions"
      value={showInstructions}
      onChange={setShowInstructions}
    />
  );
};

export const Wild3Instructions = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [showInstructions] = useAtom(showInstructionsAtom);

  return showInstructions ? children : null;
};

export const useTargetSetup = () => useAtom(targetSetupAtom);
export const useBattleVideoInfo = () => useAtom(battleVideoInfoAtom);

// Step 1: Vanilla Wild3TargetSetupSearcher
export const Wild3TargetSetupSearcher_WithSetTargetSetup = () => {
  const [targetSetup, setTargetSetup] = useTargetSetup();
  const targetSetupHydrate = useHydrate(targetSetup);

  const [, setBattleVideoInfo] = useBattleVideoInfo();

  if (!targetSetupHydrate.hydrated) {
    return <Skeleton />;
  }

  const handleSetTargetSetup = (targetSetup: TargetSetup | null) => {
    setTargetSetup(
      hydrationLock({
        targetSetup,
      }),
    );
    setBattleVideoInfo(
      hydrationLock({
        battleVideoInfo: null,
      }),
    );
  };

  return <Wild3TargetSetupSearcher setTargetSetup={handleSetTargetSetup} />;
};

export const EmeraldWildAceChangeSid_WithTargetSetup = () => {
  const [targetSetupLock] = useTargetSetup();
  const targetSetupHydrate = useHydrate(targetSetupLock);

  if (!targetSetupHydrate.hydrated) {
    return <Skeleton />;
  }

  const { targetSetup } = targetSetupHydrate.client;

  const { aceSid } = targetSetup ?? {};
  if (aceSid == null) {
    // No ACE setup
    return null;
  }

  return <EmeraldAceChangeSid sid={aceSid} />;
};

/** Step 2: Painting + Battle Video
 * This component has 2 modes:
 * 1) Step 1 (targetSetup) is not completed. The user must input the target advs in the fields of the component.
 * 2) Step 1 (targetSetup) is completed. The target advs are provided to the component, and the fields are read-only.
 **/
export const EmeraldWildPaintingReseeding_WithTargetSetup = () => {
  const [step, setStep] = useCurrentStep();
  const [showInstructions] = useAtom(showInstructionsAtom);

  const [targetSetupLock, setTargetSetup] = useTargetSetup();
  const targetSetupHydrate = useHydrate(targetSetupLock);

  const [battleVideoInfo, setBattleVideoInfo] = useBattleVideoInfo();
  const battleVideoInfoHydrate = useHydrate(battleVideoInfo);

  if (!targetSetupHydrate.hydrated || !battleVideoInfoHydrate.hydrated) {
    return <Skeleton />;
  }

  const { targetSetup } = targetSetupHydrate.client;

  if (targetSetup == null) {
    // If step 1 isn't completed, step 2 info isn't forwarded to step 3, to simplify the code.
    return <EmeraldPaintingReseeding displayInstructions={showInstructions} />;
  }

  const onBattleVideoCreatedOrSkipped = (battleVideoInfo: BattleVideoInfo) => {
    setBattleVideoInfo(
      hydrationLock({
        battleVideoInfo,
      }),
    );
    setStep(step + 1);
  };

  const clearAll = () => {
    setTargetSetup(
      hydrationLock({
        targetSetup: null,
      }),
    );
    setBattleVideoInfo(
      hydrationLock({
        battleVideoInfo: null,
      }),
    );
  };

  return (
    <Flex vertical gap={40}>
      <EmeraldPaintingReseeding
        targetPaintingAdvs={targetSetup.targetPaintingAdvs}
        onBattleVideoCreatedOrSkipped={onBattleVideoCreatedOrSkipped}
        targetAction={targetSetup.action}
        clearAll={clearAll}
        displayInstructions={showInstructions}
      />
    </Flex>
  );
};

export const Wild3Calib_WithTargetSetupAndBattleVideo = () => {
  const [setupPrefill, setSetupPrefill] = React.useState<TargetSetup | null>(
    null,
  );
  const [showInstructions] = useAtom(showInstructionsAtom);
  const [targetSetupLock, setTargetSetup] = useTargetSetup();
  const targetSetupHydrate = useHydrate(targetSetupLock);
  const [battleVideoInfoLock, setBattleVideoInfo] = useBattleVideoInfo();
  const battleVideoHydrate = useHydrate(battleVideoInfoLock);

  if (!targetSetupHydrate.hydrated || !battleVideoHydrate.hydrated) {
    return <Skeleton />;
  }
  const { targetSetup } = targetSetupHydrate.client;
  const { battleVideoInfo } = battleVideoHydrate.client;

  // To simplify the code, Wild3Calib is not adapted to support battle video info without target setup.
  // The downside is that it forces the user to input twice their battle video advances.
  if (targetSetup == null) {
    return (
      <Wild3Calib
        key="manual"
        displayInstructions={showInstructions}
        setupPrefill={setupPrefill}
      />
    );
  }

  // If painting is required, step 2 (creating battle video) can't be skipped.
  if (targetSetup.targetPaintingAdvs.before !== 0) {
    if (
      battleVideoInfo == null ||
      battleVideoInfo.battleVideoAdvAfterPainting === 0
    ) {
      return "You must complete the previous step to create a Battle Video.";
    }
  }

  // If step 2 is skipped, we assume that battle video was not created.
  const battleVideoInfoWithFallback: BattleVideoInfo = battleVideoInfo ?? {
    targetPaintingAdvs: targetSetup.targetPaintingAdvs,
    battleVideoAdvAfterPainting: 0,
    consoleType: null,
  };

  const resetSetup = (prefill: TargetSetup | null) => {
    setSetupPrefill(prefill);
    setTargetSetup(
      hydrationLock({
        targetSetup: null,
      }),
    );
    setBattleVideoInfo(
      hydrationLock({
        battleVideoInfo: null,
      }),
    );
  };

  return (
    <Wild3Calib
      key="selected"
      targetSetup={targetSetup}
      battleVideoInfo={battleVideoInfoWithFallback}
      clearAll={() => resetSetup(null)}
      onEdit={() => resetSetup(targetSetup)}
      displayInstructions={showInstructions}
    />
  );
};
