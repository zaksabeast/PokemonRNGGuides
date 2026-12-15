import React from "react";
import { match } from "ts-pattern";
import Chatter900 from "~/assets/chatter-900.wav";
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

const loadAudioBuffer = async (
  ctx: AudioContext,
  url: string,
): Promise<AudioBuffer> => {
  const res = await fetch(url);
  const arrayBuffer = await res.arrayBuffer();
  return await ctx.decodeAudioData(arrayBuffer);
};

const resampleBuffer = async (
  ctx: BaseAudioContext,
  buffer: AudioBuffer,
  rate: number,
): Promise<AudioBuffer> => {
  if (rate <= 0) {
    throw new Error("rate must be > 0");
  }

  const length = Math.max(1, Math.floor(buffer.length / rate));

  const offline = new OfflineAudioContext(
    buffer.numberOfChannels,
    length,
    ctx.sampleRate,
  );

  const src = offline.createBufferSource();
  src.buffer = buffer;
  src.playbackRate.value = rate;

  src.connect(offline.destination);
  src.start();

  return offline.startRendering();
};

// The game records 2000 samples at 2000 Hz, so a cry is 1 second at 1x speed
const CHATOT_CRY_SECONDS = 1.0;

const playBuffer = (
  ctx: AudioContext,
  buffer: AudioBuffer,
  durationSeconds: number,
  volume = 1.0,
): AudioBufferSourceNode => {
  const gain = ctx.createGain();
  gain.gain.value = volume;

  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.playbackRate.value = 1.0;

  src.connect(gain);
  gain.connect(ctx.destination);

  src.start();

  src.stop(ctx.currentTime + durationSeconds);

  return src;
};

const useChatterAudio = () => {
  const cachedBufferRef = React.useRef<AudioBuffer | null>(null);

  const ensureBuffer = React.useCallback(async (ctx: AudioContext) => {
    if (cachedBufferRef.current == null) {
      cachedBufferRef.current = await loadAudioBuffer(ctx, Chatter900);
    }
    return cachedBufferRef.current;
  }, []);

  const playingRef = React.useRef<AudioBufferSourceNode | null>(null);
  const latestRequestRef = React.useRef(0);

  const stop = React.useCallback(() => {
    try {
      playingRef.current?.stop();
    } catch {
      // ignore errors from a source that already stopped
    }
    playingRef.current = null;
  }, []);

  const play = React.useCallback(
    async (rate: number) => {
      // Each new tone replaces the previous one, including one still resampling
      const request = ++latestRequestRef.current;
      stop();
      try {
        const ctx = getSharedAudioContext();
        // The context may have just been created, so resume it before the
        // awaits below end the user gesture that allows it
        resumeSharedAudioContext();
        const base = await ensureBuffer(ctx);
        const pitched = await resampleBuffer(ctx, base, rate);
        if (request !== latestRequestRef.current) {
          return;
        }
        stop();
        // The game plays the whole recording faster, so it also ends sooner
        playingRef.current = playBuffer(
          ctx,
          pitched,
          CHATOT_CRY_SECONDS / rate,
          1.0,
        );
      } catch {
        // ignore errors
      }
    },
    [ensureBuffer, stop],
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

  const { hasResults, hasNoMatches, toolFormProps, onResultsKeyDown } =
    useAdvanceFilterResults({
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
