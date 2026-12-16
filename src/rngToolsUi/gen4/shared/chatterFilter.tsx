import React from "react";
import { match } from "ts-pattern";
import {
  getSharedAudioContext,
  resumeSharedAudioContext,
} from "~/utils/sharedAudio";
import { ChatterPitch, ChatterState, rngTools } from "~/rngTools";
import { type Translations } from "~/translations";
import { useAtomValue } from "jotai";
import { gen4TargetAtom, getCalibratedLcrngAdvance } from "./state/target";
import { Icon, type ResultColumn, Alert } from "~/components";
import {
  FormSection,
  OutlinedButton,
  TextField,
  ToolForm,
} from "~/components/form";
import { SequenceButtons } from "./advanceFilter/sequenceButtons";
import { useActiveRouteTranslations } from "~/hooks/useActiveRoute";
import { findSubArrayIndices } from "~/utils/findIndexBy";
import {
  LooseAdvanceFilterFormState,
  renderAdvanceFilterStatus,
  type AdvanceFilterBaseProps,
  type AdvanceFilterResult,
} from "./advanceFilter/utils";
import { AdvanceFilterFields } from "./advanceFilter/fields";
import { useAdvanceFilterResults } from "./advanceFilter/useAdvanceFilterResults";
import { AdvanceCursorTable } from "./advanceFilter/cursorTable";
import {
  getLegendSources,
  type AdvanceCursorConfig,
} from "./advanceFilter/cursor";
import { getChatterPlaybackRate } from "./chatterUtils";

// The reference recording is a pure 900 Hz tone, so it's generated directly.
// Resampling a clip and cutting it off mid-wave adds clicks and overtones.
const CHATTER_BASE_HZ = 900;

// The game records 2000 samples at 2000 Hz, so a cry is 1 second at 1x speed
const CHATOT_CRY_SECONDS = 1.0;

// A full-scale sine distorts on many speakers
const CHATTER_VOLUME = 0.4;

// Fading in and out avoids a click at each start and stop
const FADE_SECONDS = 0.01;

type PlayingTone = {
  oscillator: OscillatorNode;
  gain: GainNode;
};

const fadeOutTone = ({ oscillator, gain }: PlayingTone) => {
  const now = oscillator.context.currentTime;
  try {
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(0, now, FADE_SECONDS / 4);
    oscillator.stop(now + FADE_SECONDS * 2);
  } catch {
    // ignore errors from a tone that already stopped
  }
};

const useChatterAudio = () => {
  const playingRef = React.useRef<PlayingTone | null>(null);

  const stop = React.useCallback(() => {
    if (playingRef.current != null) {
      fadeOutTone(playingRef.current);
    }
    playingRef.current = null;
  }, []);

  const play = React.useCallback(
    (rate: number) => {
      // Each new tone replaces the previous one
      stop();
      try {
        const ctx = getSharedAudioContext();
        resumeSharedAudioContext();

        // The game plays the whole recording faster, so it also ends sooner
        const start = ctx.currentTime;
        const end = start + CHATOT_CRY_SECONDS / rate;

        const oscillator = ctx.createOscillator();
        oscillator.type = "sine";
        oscillator.frequency.value = CHATTER_BASE_HZ * rate;

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(CHATTER_VOLUME, start + FADE_SECONDS);
        gain.gain.setValueAtTime(CHATTER_VOLUME, end - FADE_SECONDS);
        gain.gain.linearRampToValueAtTime(0, end);

        oscillator.connect(gain);
        gain.connect(ctx.destination);
        oscillator.addEventListener("ended", () => gain.disconnect());
        oscillator.start(start);
        oscillator.stop(end);

        playingRef.current = { oscillator, gain };
      } catch {
        // ignore errors
      }
    },
    [stop],
  );

  React.useEffect(() => stop, [stop]);

  return { playChatter: play };
};

const ChatterSounds = () => {
  const t = useActiveRouteTranslations();
  const { playChatter } = useChatterAudio();

  return (
    <FormSection
      title={t["Reference sounds"]}
      description='Record the "Low" sound with the "Chatter" ability to use these.'
    >
      <SequenceButtons>
        <OutlinedButton
          trackerId="chatter_play_low"
          onClick={() => playChatter(1.0)}
          icon={<Icon name="Play" />}
          iconPlacement="end"
        >
          Low
        </OutlinedButton>
        <OutlinedButton
          trackerId="chatter_play_medium"
          onClick={() => playChatter(1.125)}
          icon={<Icon name="Play" />}
          iconPlacement="end"
        >
          Medium
        </OutlinedButton>
        <OutlinedButton
          trackerId="chatter_play_high"
          onClick={() => playChatter(1.25)}
          icon={<Icon name="Play" />}
          iconPlacement="end"
        >
          High
        </OutlinedButton>
      </SequenceButtons>
    </FormSection>
  );
};

type Result = AdvanceFilterResult<ChatterState>;

const ChatterLabel = {
  Low: "Low",
  MediumLow: "Medium-Low",
  Medium: "Medium",
  MediumHigh: "Medium-High",
  High: "High",
} as const satisfies Record<ChatterPitch, string>;

const getColumns = (t: Translations): ResultColumn<Result>[] => [
  {
    title: t["Target/Heard"],
    dataIndex: "status",
    render: renderAdvanceFilterStatus,
  },
  {
    title: t["Advance"],
    dataIndex: "advance",
  },
  {
    title: t["Pitch"],
    dataIndex: "pitch",
    render: (pitch: ChatterPitch) => t[ChatterLabel[pitch]],
  },
  {
    title: t["Pitch Value"],
    dataIndex: "pitch_value",
  },
];

type SimpleChatterPitch = Exclude<ChatterPitch, "MediumLow" | "MediumHigh">;
type MiniPitch = "L" | "M" | "H";

const isMiniPitch = (char: string): char is MiniPitch =>
  char === "L" || char === "M" || char === "H";

const MINI_PITCH_MAP = {
  // eslint-disable-next-line id-length
  L: "Low",
  // eslint-disable-next-line id-length
  M: "Medium",
  // eslint-disable-next-line id-length
  H: "High",
} as const satisfies Record<MiniPitch, SimpleChatterPitch>;

const isMiniPitchEqualToChatter = (
  { pitch }: Result,
  mini: MiniPitch,
): boolean => {
  const miniPitch = MINI_PITCH_MAP[mini];
  return match({ pitch, miniPitch })
    .with({ pitch: "Low", miniPitch: "Low" }, () => true)
    .with({ pitch: "Medium", miniPitch: "Medium" }, () => true)
    .with({ pitch: "High", miniPitch: "High" }, () => true)
    .with({ pitch: "MediumLow", miniPitch: "Medium" }, () => true)
    .with({ pitch: "MediumHigh", miniPitch: "Medium" }, () => true)
    .with({ pitch: "MediumLow", miniPitch: "Low" }, () => true)
    .with({ pitch: "MediumHigh", miniPitch: "High" }, () => true)
    .otherwise(() => false);
};

type ChatterFilterButtonsProps = {
  pitches: MiniPitch[];
  setPitches: (pitches: MiniPitch[]) => void;
  onClickPitch: (pitch: MiniPitch) => void;
};

const ChatterFilterButtons = ({
  pitches,
  setPitches,
  onClickPitch,
}: ChatterFilterButtonsProps) => {
  const t = useActiveRouteTranslations();

  return (
    <FormSection title={t["Filters"]}>
      <SequenceButtons>
        <OutlinedButton
          trackerId="chatter_filter_low"
          onClick={() => onClickPitch("L")}
        >
          Low
        </OutlinedButton>
        <OutlinedButton
          trackerId="chatter_filter_medium"
          onClick={() => onClickPitch("M")}
        >
          Medium
        </OutlinedButton>
        <OutlinedButton
          trackerId="chatter_filter_high"
          onClick={() => onClickPitch("H")}
        >
          High
        </OutlinedButton>
      </SequenceButtons>
      <TextField
        label={t["Chatot Pitches"]}
        value={pitches.join("")}
        placeholder="LMH"
        onChange={(value) => setPitches(value.split("").filter(isMiniPitch))}
        onClear={() => setPitches([])}
      />
    </FormSection>
  );
};

export const ChatterFilterBase = ({
  seed,
  targetAdvance,
  minAdvance,
  roamerAdvances = 0,
  irwinAdvances = 0,
  submitTrackerId,
  mode,
}: AdvanceFilterBaseProps) => {
  const [filter, setFilter] = React.useState<MiniPitch[]>([]);
  const { playChatter } = useChatterAudio();
  const cursorConfig: AdvanceCursorConfig = {
    roamerAdvances,
    irwinAdvances,
    method: "chatot",
  };

  React.useEffect(() => {
    setFilter([]);
  }, [seed, targetAdvance]);

  const {
    hasResults,
    hasNoMatches,
    toolFormProps,
    onResultsKeyDown,
    cursorAdvance,
  } = useAdvanceFilterResults({
    mode,
    seed,
    targetAdvance,
    minAdvance,
    generate: (opts) => rngTools.get_chatters(opts),
    filter,
    findMatches: (results) =>
      findSubArrayIndices(results, filter, isMiniPitchEqualToChatter),
    mark: "Heard",
    cursor: {
      ...cursorConfig,
      onSelect: (result) =>
        playChatter(getChatterPlaybackRate(result.pitch_value)),
      scroll: true,
    },
  });

  return (
    <ToolForm<LooseAdvanceFilterFormState, Result>
      {...toolFormProps}
      filters={
        <>
          <ChatterSounds />
          <ChatterFilterButtons
            pitches={filter}
            setPitches={setFilter}
            onClickPitch={(pitch) => setFilter((prev) => [...prev, pitch])}
          />
          {(hasNoMatches || (filter.length > 0 && !hasResults)) && (
            <Alert
              showIcon
              type="error"
              title="No matches found"
              description="A pitch may be incorrect, or the advance range may be too small. Try increasing the advance range."
            />
          )}
        </>
      }
      getColumns={getColumns}
      submitTrackerId={submitTrackerId}
      wrapResultTable={(table) => (
        <AdvanceCursorTable
          onKeyDown={onResultsKeyDown}
          sources={getLegendSources(cursorConfig)}
          scroll
          cursorAdvance={cursorAdvance}
        >
          {table}
        </AdvanceCursorTable>
      )}
    >
      <AdvanceFilterFields mode={mode} targetAdvance={targetAdvance} />
    </ToolForm>
  );
};

export const Gen4ChatterFilter = () => {
  const target = useAtomValue(gen4TargetAtom);

  return (
    <ChatterFilterBase
      seed={target?.seedTime.seed ?? null}
      targetAdvance={getCalibratedLcrngAdvance(target)}
      mode="embedded"
      submitTrackerId="chatter_filter_generate"
    />
  );
};
