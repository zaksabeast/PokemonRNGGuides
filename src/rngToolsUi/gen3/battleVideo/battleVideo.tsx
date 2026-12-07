import { Tooltip } from "antd";
import React from "react";
import z from "zod";
import { Typography, ResultColumn, Button, Flex } from "~/components";
import {
  FormNumberField,
  FormSection,
  FormSelectField,
  FormSummary,
  FormSwitchField,
  SwitchGroup,
  TargetAdvanceField,
  ToolForm,
  type ToolFormSubmit,
} from "~/components/form";
import { EmbeddedRunTimer } from "~/rngToolsUi/timer/embeddedRunTimer";
import { formatLargeInteger } from "~/utils/formatLargeInteger";
import InstructionsNoBattleNoExisting from "./instructions_no_battle_no_existing.mdx";
import InstructionsWithBattleNoExisting from "./instructions_with_battle_no_existing.mdx";
import InstructionsNoBattleWithExisting from "./instructions_no_battle_with_existing.mdx";
import InstructionsWithBattleWithExisting from "./instructions_with_battle_with_existing.mdx";
import { useWatch_UNSAFE } from "~/hooks/form";
import { match } from "ts-pattern";
import {
  Gen3Console,
  gen3ConsoleFpsMap,
  gen3ConsoleOptions,
  gen3Consoles,
} from "~/types/console";
import { Wild3Action } from "~/rngTools";
import { isFishingAction } from "../wild/utils";
import { advanceAfterTxt, targetAdvanceLabel } from "../pokemonRng/labels";
import { pokerng_with_jump } from "~/utils/lcrng";
import { formatHex } from "~/utils/formatHex";

// No waiting in battle
const ADV_MISC_NO_BATTLE = 100; // Advances before last input not caused by frames when not waiting in battle
const MIN_ADV_FOR_BATTLE_VIDEO = 3300; // It takes 3300 adv to boot the game and make a battle video as fast as possible.
const SAFETY_BUFFER_NO_BATTLE = 350; // Additional buffer for satefy

// With waiting in battle (new or updating existing are about the same)
const THRESHOLD_ADV_FOR_BATTLE = 5 * 3600; // Waiting in battle is only considered if the waiting is greater than 5 minutes.
const MIN_ADV_FOR_BATTLE_NEW = 6000; // It takes 6000 adv to start a wild battle, end it immediately, and make a battle video.
const MIN_ADV_FOR_BATTLE_UPDATE = 5000; // It takes 5000 adv to start a wild battle, end it immediately, and make a battle video.
const SWEET_SCENT_TARGET_NEW = 1500; // It takes about 1500 advances to boot the game and start a battle.
const SWEET_SCENT_TARGET_UPDATE = 600; // It takes about 600 advances to close battle video and start a battle.
const POST_BATTLE_BUFFER = 1800; // Buffer to add flexbility to the timing of the battle start
const ADV_MISC_BATTLE = 300; // Advances before last input not caused by frames when waiting in battle
const SAFETY_BUFFER_BATTLE = 1000; // Additional buffer for satefy
const ADV_SWEET_SCENT_INPUT_TO_X2_SPEED_UP = 400; // After pressing A on Sweet Scent, it takes 400 advances until RNG advances by 2 every frame.
const ADV_RUN_INPUT_TO_X1_SPEED_UP = 225; // After pressing A to run from battle, it takes 225 advances until RNG advances stops advancing by 2 every frame.

// When updating existing battle video not in battle
const ADV_MISC_UPDATE_EXISTING = 70; // Advances before last input not caused by frames when updating existing
const SAFETY_BUFFER_UPDATE_EXISTING = 350; // Additional buffer for satefy
const MIN_ADV_FOR_UPDATING_EXISTING = 2500; // It takes 2500 adv to watch battle video then make a new battle video as fast as possible.

// All
const POST_BV_SWEET_SCENT_BUFFER = 600; // It takes about 600 advances to close the battle video and trigger Sweet Scent.
const DEFAULT_RECOMMENDED_BUFFER =
  POST_BV_SWEET_SCENT_BUFFER + SAFETY_BUFFER_NO_BATTLE;
const POST_BV_FISHING_BUFFER = 1500; // It takes about 800 advances to close the battle video and trigger fishing 1st try. 1500 is for 3 tries
const OFFSET_DIALOGUE_TO_BV = 280; // Advances between last player input and battle video creation.

/*
Raw data:
  no battery + battle video as fast as possible:
    Advance=3130
      3003 from frames
      127 from misc

  no battery + battle + battle video as fast as possible:
    Advance=6594
      5668 from frames
      592 from battle
      334 from misc

  update existing
    advance=+2477
      2403 from frames
      74 from misc

  Pressing A to end dialogue and start battle at adv=3600, frame=3576
    Battle video is created at adv=3890, frame=3856
    => conclusion: A press must be ~280 frame early
*/

type BreakdownInfo = {
  name: string;
  adv: number;
  advSources: { name: string; adv: number }[];
};

const Validator = z.object({
  targetAdvance: z.number().min(0).max(0xffff_ffff),
  isUpdatingExisting: z.boolean(),
  existingBattleVideoAdv: z.number().min(0).max(0xffff_ffff),
  console: z.enum(gen3Consoles),
  forFishing: z.boolean(),
  considerWaitingInBattle: z.boolean(),
  displayAdvancedBreakdown: z.boolean(),
  useRecommendedBuffer: z.boolean(),
  specifiedBuffer: z.number().min(0).max(99999),
});

type FormState = z.infer<typeof Validator>;

const createInitialValues = (fixedData?: FixedData): FormState => ({
  targetAdvance: fixedData?.targetAdvance ?? 50_000,
  isUpdatingExisting: fixedData?.isUpdatingExisting ?? false,
  console: fixedData?.consoleType ?? "GBA",
  forFishing: isFishingAction(fixedData?.action ?? "SweetScentLand"),
  considerWaitingInBattle: true,
  displayAdvancedBreakdown: false,
  useRecommendedBuffer: true,
  specifiedBuffer: DEFAULT_RECOMMENDED_BUFFER,
  existingBattleVideoAdv: fixedData?.existingBattleVideoAdv ?? 0,
});

const MyFields = ({
  setDisplayAdvancedBreakdown,
  fixedData,
}: {
  setDisplayAdvancedBreakdown: (val: boolean) => void;
  fixedData: Props["fixedData"];
}) => {
  const useRecommendedBuffer = useWatch_UNSAFE<
    FormState,
    "useRecommendedBuffer"
  >({
    name: "useRecommendedBuffer",
  });
  const targetAdvance = useWatch_UNSAFE<FormState, "targetAdvance">({
    name: "targetAdvance",
  });

  const existingBattleVideoAdv = fixedData?.existingBattleVideoAdv ?? 0;

  return (
    <FormSection>
      <FormSummary
        rows={[
          {
            label: fixedData?.isAfterPainting
              ? "Existing Battle Video advances after painting"
              : "Existing Battle Video advances",
            value: "~" + formatLargeInteger(existingBattleVideoAdv),
            show: fixedData?.isUpdatingExisting === true,
          },
          targetAdvanceLabel(
            targetAdvance,
            fixedData?.isAfterPainting === false,
            existingBattleVideoAdv,
          ),
          {
            label: "Target advance after painting",
            value: advanceAfterTxt(targetAdvance, existingBattleVideoAdv),
            show: fixedData?.isAfterPainting === true,
          },
        ]}
      />
      {fixedData == null && (
        <TargetAdvanceField<FormState> name="targetAdvance" label="Target" />
      )}
      {fixedData?.consoleType == null && (
        <FormSelectField<FormState>
          name="console"
          label="Console"
          options={gen3ConsoleOptions}
        />
      )}
      <SwitchGroup>
        {fixedData == null && (
          <FormSwitchField<FormState>
            name="isUpdatingExisting"
            label="Is updating existing Battle Video?"
          >
            <TargetAdvanceField<FormState>
              name="existingBattleVideoAdv"
              label="Existing Battle Video"
            />
          </FormSwitchField>
        )}
        <FormSwitchField<FormState>
          name="useRecommendedBuffer"
          label="Use recommended buffer to perform action?"
        >
          {fixedData?.action == null ? (
            <FormSwitchField<FormState>
              name="forFishing"
              label="Leave sufficient buffer for fishing?"
            />
          ) : undefined}
        </FormSwitchField>
        <FormSwitchField<FormState>
          name="considerWaitingInBattle"
          label="Consider waiting in battle?"
        />
        <FormSwitchField<FormState>
          name="displayAdvancedBreakdown"
          label="Display advanced breakdown?"
          onChange={setDisplayAdvancedBreakdown}
        />
      </SwitchGroup>
      {!useRecommendedBuffer && (
        <FormNumberField<FormState>
          name="specifiedBuffer"
          label="Buffer (advance)"
          numType="decimal"
        />
      )}
    </FormSection>
  );
};

const columns: ResultColumn<BreakdownInfo>[] = [
  {
    title: "Moment",
    dataIndex: "name",
  },
  {
    title: "Advance at moment",
    dataIndex: "adv",
    render: (val, values) => {
      const plus = values.advSources.reduce((prev, cur) => prev + cur.adv, 0);
      const plusText = values.advSources.map((src) => (
        <div key={src.name}>
          +{formatLargeInteger(src.adv)} for {src.name}
        </div>
      ));
      return (
        <>
          {formatLargeInteger(val)}{" "}
          {plus !== 0 && (
            <Tooltip title={plusText}>(+{formatLargeInteger(plus)})</Tooltip>
          )}
        </>
      );
    },
  },
];

const calculateWithoutBattle = (
  opts: FormState,
  recommendedBuffer?: number,
) => {
  const consoleFps = gen3ConsoleFpsMap[opts.console];
  const actionBufferPostVideo = opts.forFishing
    ? POST_BV_FISHING_BUFFER
    : POST_BV_SWEET_SCENT_BUFFER;

  const safetyBufferNoAction = opts.isUpdatingExisting
    ? SAFETY_BUFFER_UPDATE_EXISTING
    : SAFETY_BUFFER_NO_BATTLE;
  const safetyBufferAdv = opts.useRecommendedBuffer
    ? (recommendedBuffer ?? actionBufferPostVideo + safetyBufferNoAction)
    : opts.specifiedBuffer;

  const initialAdv = opts.isUpdatingExisting ? opts.existingBattleVideoAdv : 0;
  const targetAdvance = opts.targetAdvance - initialAdv;
  const targetAdvAtVideo = targetAdvance - safetyBufferAdv;

  if (
    targetAdvAtVideo <
    (opts.isUpdatingExisting
      ? MIN_ADV_FOR_UPDATING_EXISTING
      : MIN_ADV_FOR_BATTLE_VIDEO)
  ) {
    return {
      submitError: opts.isUpdatingExisting
        ? "Battle video can't be updated because the wait time is too small."
        : "Battle video can't be used because the target advance is too small.",
      milliseconds: [],
      timerLabels: [],
      breakdown: [],
      battleVideoInfo: null,
    };
  }

  const targetAdvAtInput = targetAdvAtVideo - OFFSET_DIALOGUE_TO_BV;

  // To reach targetAdvAtInput, there are 2 types of advances: frame and misc.
  // misc is always ADV_MISC_NO_BATTLE. the rest comes from frame.

  const advMisc = opts.isUpdatingExisting
    ? ADV_MISC_UPDATE_EXISTING
    : ADV_MISC_NO_BATTLE;
  const advFromFrame = targetAdvAtInput - advMisc;

  return {
    submitError: "",
    milliseconds: [5000, (advFromFrame / consoleFps) * 1000],
    timerLabels: [
      opts.isUpdatingExisting
        ? "Close the Battle Video"
        : "Soft reset START+SELECT+A+B",
      "Close Battle Tower trainer opening phrase",
    ],
    breakdown: [
      opts.isUpdatingExisting
        ? {
            name: "Watch existing Battle Video",
            adv: initialAdv,
            advSources: [],
          }
        : { name: "Game started", adv: 0, advSources: [] },
      {
        name: "Last player input to create Battle Video",
        adv: initialAdv + targetAdvAtInput,
        advSources: [
          { name: "Frames (VBlank)", adv: advFromFrame },
          { name: "Other RNG advances", adv: advMisc },
        ],
      },
      {
        name: "Battle Video created",
        adv: initialAdv + targetAdvAtVideo,
        advSources: [
          { name: "Frames (VBlank) & Other", adv: OFFSET_DIALOGUE_TO_BV },
        ],
      },
      {
        name: "Target",
        adv: initialAdv + targetAdvance,
        advSources: opts.useRecommendedBuffer
          ? recommendedBuffer == null
            ? [
                { name: "Performing action", adv: actionBufferPostVideo },
                { name: "Safety buffer", adv: safetyBufferNoAction },
              ]
            : [{ name: "Recommended buffer", adv: safetyBufferAdv }]
          : [{ name: "Specified buffer", adv: safetyBufferAdv }],
      },
    ],
    battleVideoInfo: {
      initialAdv,
      battleVideoAdv: initialAdv + targetAdvAtVideo,
      safetyBufferAdv,
      targetAdv: initialAdv + targetAdvance,
      withBattle: false,
      isUpdatingExisting: opts.isUpdatingExisting,
      consoleType: opts.console,
    },
  };
};

const calculateWithBattle = (opts: FormState, recommendedBuffer?: number) => {
  const actionBufferPostVideo = opts.forFishing
    ? POST_BV_FISHING_BUFFER
    : POST_BV_SWEET_SCENT_BUFFER;

  const safetyBufferAdv = opts.useRecommendedBuffer
    ? (recommendedBuffer ?? actionBufferPostVideo + SAFETY_BUFFER_BATTLE)
    : opts.specifiedBuffer;

  const initialAdv = opts.isUpdatingExisting ? opts.existingBattleVideoAdv : 0;
  const targetAdvance = opts.targetAdvance - initialAdv;
  const targetAdvAtVideo = targetAdvance - safetyBufferAdv;
  const targetAdvAtInput = targetAdvAtVideo - OFFSET_DIALOGUE_TO_BV;

  const minAdvForBattle = opts.isUpdatingExisting
    ? MIN_ADV_FOR_BATTLE_UPDATE
    : MIN_ADV_FOR_BATTLE_NEW;

  // To reach targetAdvAtInput, there are 3 types of advances: "frame outside battle", "advance in battle" and misc.
  // misc is always ADV_MISC_BATTLE.
  // "frame outside battle" is at the minimum minAdvForBattle. As small as possible for best speed up.
  //     However, making it too small means that the player must start and end the battle exactly at the right time, which is not feasible.
  //     We add POST_BATTLE_BUFFER for flexibility. (instead of waiting 15 sec in battle, we wait 30 sec at battle frontier)
  //     "frame outside battle" is split in tow parts: before battle (POST_BOOT_SWEET_SCENT_BUFFER) and after battle (the rest)
  // the rest of advances comes from "advance in battle".

  const advFromFrameOutsideBattle = minAdvForBattle + POST_BATTLE_BUFFER;
  const advFromBattle =
    targetAdvAtInput - ADV_MISC_BATTLE - advFromFrameOutsideBattle;
  const frameInBattleAtX2Rate = Math.floor(advFromBattle / 2);
  // x2 speedup doesn't immediately starts after pressing A for sweet scent. and it doesn't immediately end on running away.
  const speedupLatency =
    ADV_SWEET_SCENT_INPUT_TO_X2_SPEED_UP - ADV_RUN_INPUT_TO_X1_SPEED_UP;
  const frameInBattle = frameInBattleAtX2Rate + speedupLatency;

  const sweetScentTarget = opts.isUpdatingExisting
    ? SWEET_SCENT_TARGET_UPDATE
    : SWEET_SCENT_TARGET_NEW;
  const frameFromFrameOutsideBattleBefore = sweetScentTarget;
  const advFromFrameOutsideBattleAfter =
    advFromFrameOutsideBattle - sweetScentTarget;

  const frameFromFrameOutsideBattleAfter =
    advFromFrameOutsideBattleAfter - speedupLatency;

  const consoleFps = gen3ConsoleFpsMap[opts.console];

  return {
    submitError: "",
    milliseconds: [
      5000,
      (frameFromFrameOutsideBattleBefore / consoleFps) * 1000, // boot -> trigger sweet scent
      (frameInBattle / consoleFps) * 1000, // battle start -> battle end
      (frameFromFrameOutsideBattleAfter / consoleFps) * 1000,
    ],
    timerLabels: [
      opts.isUpdatingExisting
        ? "Close the Battle Video"
        : "Soft reset START+SELECT+A+B",
      "Trigger Sweet Scent",
      `End "Got away safely" message`,
      "Close Battle Tower trainer opening phrase",
    ],
    breakdown: [
      opts.isUpdatingExisting
        ? {
            name: "Watch existing Battle Video",
            adv: initialAdv,
            advSources: [],
          }
        : { name: "Game started", adv: 0, advSources: [] },
      {
        name: "Player input to trigger Sweet Scent",
        adv: initialAdv + sweetScentTarget,
        advSources: [
          { name: "Frames (VBlank) & Others", adv: sweetScentTarget },
        ],
      },
      {
        name: "Battle started",
        adv:
          initialAdv + sweetScentTarget + ADV_SWEET_SCENT_INPUT_TO_X2_SPEED_UP,
        advSources: [
          {
            name: "Frames (VBlank) & Others",
            adv: ADV_SWEET_SCENT_INPUT_TO_X2_SPEED_UP,
          },
        ],
      },
      {
        name: "Player input to run from battle",
        adv:
          initialAdv +
          sweetScentTarget +
          ADV_SWEET_SCENT_INPUT_TO_X2_SPEED_UP +
          advFromBattle -
          ADV_RUN_INPUT_TO_X1_SPEED_UP,
        advSources: [
          {
            name: "Frames (VBlank) & Battle",
            adv: advFromBattle - ADV_RUN_INPUT_TO_X1_SPEED_UP,
          },
        ],
      },
      {
        name: "Battle ended",
        adv:
          initialAdv +
          sweetScentTarget +
          ADV_SWEET_SCENT_INPUT_TO_X2_SPEED_UP +
          advFromBattle,
        advSources: [
          {
            name: "Frames (VBlank) & Others",
            adv: ADV_RUN_INPUT_TO_X1_SPEED_UP,
          },
        ],
      },

      {
        name: "Last player input to create Battle Video",
        adv: initialAdv + targetAdvAtInput,
        advSources: [
          {
            name: "Frames (VBlank)",
            adv:
              targetAdvAtInput -
              (sweetScentTarget +
                ADV_SWEET_SCENT_INPUT_TO_X2_SPEED_UP +
                advFromBattle),
          },
          { name: "Other RNG advances", adv: ADV_MISC_BATTLE },
        ],
      },
      {
        name: "Battle Video created",
        adv: initialAdv + targetAdvAtVideo,
        advSources: [
          { name: "Frames (VBlank) & Other", adv: OFFSET_DIALOGUE_TO_BV },
        ],
      },
      {
        name: "Target",
        adv: initialAdv + targetAdvance,
        advSources: opts.useRecommendedBuffer
          ? recommendedBuffer == null
            ? [
                { name: "Time for action", adv: actionBufferPostVideo },
                { name: "Safety buffer", adv: SAFETY_BUFFER_BATTLE },
              ]
            : [{ name: "Recommended buffer", adv: safetyBufferAdv }]
          : [{ name: "Specified buffer", adv: safetyBufferAdv }],
      },
    ],
    battleVideoInfo: {
      initialAdv,
      battleVideoAdv: targetAdvAtVideo + initialAdv,
      safetyBufferAdv,
      targetAdv: opts.targetAdvance,
      withBattle: true,
      isUpdatingExisting: opts.isUpdatingExisting,
      consoleType: opts.console,
    },
  };
};

const calculate = (opts: FormState, recommendedBuffer?: number) => {
  const initialAdv = opts.isUpdatingExisting ? opts.existingBattleVideoAdv : 0;
  const targetAdvance = opts.targetAdvance - initialAdv;

  if (
    !opts.considerWaitingInBattle ||
    targetAdvance < THRESHOLD_ADV_FOR_BATTLE
  ) {
    return calculateWithoutBattle(opts, recommendedBuffer);
  }

  return calculateWithBattle(opts, recommendedBuffer);
};

type FixedData = {
  targetAdvance: number;
  isUpdatingExisting: boolean;
  existingBattleVideoAdv: number;
  isAfterPainting: boolean;
  consoleType?: Gen3Console;
  action?: Wild3Action;
};

export type BattleVideoInfo = {
  targetPaintingAdvs: {
    before: number;
    after: number;
  };
  battleVideoAdvAfterPainting: number;
  consoleType: Gen3Console | null;
};

export type Props = {
  fixedData?: FixedData;
  specifiedBuffer?: number;
  setBattleVideoAdv?: (
    adv: number | null,
    consoleType: Gen3Console | null,
  ) => void;
  showSkipButton?: boolean;
};

export const BattleVideo = ({
  fixedData,
  specifiedBuffer,
  setBattleVideoAdv,
  showSkipButton = true,
}: Props) => {
  const [milliseconds, setMilliseconds] = React.useState<number[]>([]);
  const [timerLabels, setTimerLabels] = React.useState<string[]>([]);
  const [submitError, setSubmitError] = React.useState("");
  const [breakdown, setBreakdown] = React.useState<BreakdownInfo[]>([]);

  const [displayAdvancedBreakdown, setDisplayAdvancedBreakdown] =
    React.useState(false);

  const [battleVideoInfo, setBattleVideoInfo] = React.useState<{
    initialAdv: number;
    battleVideoAdv: number;
    safetyBufferAdv: number;
    targetAdv: number;
    withBattle: boolean;
    isUpdatingExisting: boolean;
    consoleType: Gen3Console | null;
  } | null>(null);

  const onSubmit: ToolFormSubmit<FormState> = async (opts) => {
    const {
      submitError,
      milliseconds,
      timerLabels,
      breakdown,
      battleVideoInfo,
    } = calculate(opts, specifiedBuffer);
    setSubmitError(submitError);
    setMilliseconds(milliseconds);
    setTimerLabels(timerLabels);
    setBreakdown(breakdown);
    setBattleVideoInfo(battleVideoInfo);
  };

  const displayedProps = displayAdvancedBreakdown
    ? { results: breakdown, columns }
    : {};

  const initialValues = createInitialValues(fixedData);

  const battleVideoSeedTxt =
    battleVideoInfo == null
      ? ""
      : `Seed: ${formatHex(pokerng_with_jump(0, battleVideoInfo.battleVideoAdv))}`;

  return (
    <>
      <ToolForm<FormState, BreakdownInfo>
        initialValues={initialValues}
        validationSchema={Validator}
        onSubmit={onSubmit}
        submitTrackerId="battle_video_calc_timer"
        submitButtonLabel="Generate Battle Video Timers"
        {...displayedProps}
      >
        <MyFields
          setDisplayAdvancedBreakdown={setDisplayAdvancedBreakdown}
          fixedData={fixedData}
        />
      </ToolForm>

      {submitError !== "" && (
        <Typography.Text type="danger">{submitError}</Typography.Text>
      )}

      {battleVideoInfo != null && (
        <>
          {match(battleVideoInfo)
            .with({ withBattle: false, isUpdatingExisting: false }, () => (
              <InstructionsNoBattleNoExisting />
            ))
            .with({ withBattle: false, isUpdatingExisting: true }, () => (
              <InstructionsNoBattleWithExisting />
            ))
            .with({ withBattle: true, isUpdatingExisting: false }, () => (
              <InstructionsWithBattleNoExisting />
            ))
            .with({ withBattle: true, isUpdatingExisting: true }, () => (
              <InstructionsWithBattleWithExisting />
            ))
            .exhaustive()}

          <div>
            Battle Video will be created at advance ~
            <Tooltip title={battleVideoSeedTxt}>
              {formatLargeInteger(battleVideoInfo.battleVideoAdv)}
            </Tooltip>
            .
            {battleVideoInfo.isUpdatingExisting && (
              <>
                {" "}
                (+
                {formatLargeInteger(
                  battleVideoInfo.battleVideoAdv - battleVideoInfo.initialAdv,
                )}{" "}
                advances compared to the previous Battle Video)
              </>
            )}
          </div>

          <div>
            Safety buffer: {formatLargeInteger(battleVideoInfo.safetyBufferAdv)}{" "}
            advances.
          </div>

          <div>
            Target advance for the RNG manipulation:{" "}
            {formatLargeInteger(battleVideoInfo.targetAdv)}.
          </div>
        </>
      )}

      {milliseconds.length > 0 && (
        <EmbeddedRunTimer
          milliseconds={milliseconds}
          labels={timerLabels}
          startTrackerId="battle_video_timer_start"
          stopTrackerId="battle_video_timer_stop"
        />
      )}

      {setBattleVideoAdv != null && (
        <Flex wrap gap={10} mt={20}>
          <div>Step outcome: </div>
          {(battleVideoInfo != null || initialValues.isUpdatingExisting) && (
            <Button
              trackerId="wild3_battle_video_created"
              onClick={() => {
                if (battleVideoInfo != null) {
                  setBattleVideoAdv(
                    battleVideoInfo.battleVideoAdv,
                    battleVideoInfo.consoleType,
                  );
                } else {
                  setBattleVideoAdv(initialValues.existingBattleVideoAdv, null);
                }
              }}
            >
              Battle Video was created at advance{" ~"}
              {formatLargeInteger(
                battleVideoInfo?.battleVideoAdv ??
                  initialValues.existingBattleVideoAdv,
              )}
            </Button>
          )}

          {showSkipButton && (
            <Button
              trackerId="wild3_battle_video_skip"
              onClick={() => {
                setBattleVideoAdv(null, null);
              }}
            >
              Skip (no Battle Video created)
            </Button>
          )}
        </Flex>
      )}
    </>
  );
};
