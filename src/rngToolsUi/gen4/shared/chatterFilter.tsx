import React from "react";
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
  getErrorMessage,
  LooseAdvanceFilterFormState,
  renderAdvanceFilterStatus,
  type AdvanceFilterBaseProps,
  type AdvanceFilterResult,
} from "./advanceFilter/utils";
import { AdvanceFilterFields } from "./advanceFilter/fields";
import { useAdvanceFilterResults } from "./advanceFilter/useAdvanceFilterResults";
import {
  isMiniPitch,
  isMiniPitchEqualToChatter,
  type MiniPitch,
} from "./chatterPitch";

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

const playBuffer = (
  ctx: AudioContext,
  buffer: AudioBuffer,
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

  // Cap play time in seconds
  src.stop(ctx.currentTime + 2.0);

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

  const play = React.useCallback(
    async (rate: number) => {
      try {
        const ctx = getSharedAudioContext();
        // The context may have just been created, so resume it before the
        // awaits below end the user gesture that allows it
        resumeSharedAudioContext();
        const base = await ensureBuffer(ctx);
        const pitched = await resampleBuffer(ctx, base, rate);
        playBuffer(ctx, pitched, 1.0);
      } catch {
        // ignore errors
      }
    },
    [ensureBuffer],
  );

  return { playChatter: play };
};

export const ChatterSounds = () => {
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

type ChatterFilterButtonsProps = {
  pitches: MiniPitch[];
  setPitches: (pitches: MiniPitch[]) => void;
  hasResults: boolean;
  maxPitches: number;
};

export const ChatterFilterButtons = ({
  pitches,
  setPitches,
  hasResults,
  maxPitches,
}: ChatterFilterButtonsProps) => {
  const t = useActiveRouteTranslations();
  const addPitch = (pitch: MiniPitch) => setPitches([...pitches, pitch]);

  return (
    <FormSection title={t["Filters"]}>
      <SequenceButtons>
        <OutlinedButton
          trackerId="chatter_filter_low"
          onClick={() => addPitch("L")}
        >
          Low
        </OutlinedButton>
        <OutlinedButton
          trackerId="chatter_filter_medium"
          onClick={() => addPitch("M")}
        >
          Medium
        </OutlinedButton>
        <OutlinedButton
          trackerId="chatter_filter_high"
          onClick={() => addPitch("H")}
        >
          High
        </OutlinedButton>
      </SequenceButtons>
      <TextField
        label={t["Chatot Pitches"]}
        value={pitches.join("")}
        placeholder="LMH"
        errorMessage={getErrorMessage({
          filter: pitches.join(""),
          hasResults,
          maxResults: maxPitches,
          unitName: "Chatot pitches",
        })}
        onChange={(value) => setPitches(value.split("").filter(isMiniPitch))}
        onClear={() => setPitches([])}
      />
    </FormSection>
  );
};

type ChatterAdvanceFinderProps = AdvanceFilterBaseProps & {
  initialMaxAdvance?: number;
  heardPitches: MiniPitch[];
  setHeardPitches: (pitches: MiniPitch[]) => void;
};

export const ChatterAdvanceFinder = ({
  seed,
  targetAdvance,
  minAdvance,
  initialMaxAdvance,
  submitTrackerId,
  mode,
  heardPitches,
  setHeardPitches,
}: ChatterAdvanceFinderProps) => {
  const { hasResults, resultCount, hasNoMatches, toolFormProps } =
    useAdvanceFilterResults({
      mode,
      seed,
      targetAdvance,
      minAdvance,
      initialMaxAdvance,
      generate: (opts) => rngTools.get_chatters(opts),
      filter: heardPitches,
      findMatches: (results) => {
        const pitches = results.map(({ pitch }) => pitch);

        return findSubArrayIndices(
          pitches,
          heardPitches,
          isMiniPitchEqualToChatter,
        );
      },
      mark: "Heard",
    });

  return (
    <ToolForm<LooseAdvanceFilterFormState, Result>
      {...toolFormProps}
      filters={
        <>
          <ChatterSounds />
          <ChatterFilterButtons
            pitches={heardPitches}
            setPitches={setHeardPitches}
            hasResults={hasResults}
            maxPitches={resultCount}
          />
          {hasNoMatches && (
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
    >
      <AdvanceFilterFields mode={mode} targetAdvance={targetAdvance} />
    </ToolForm>
  );
};

export const ChatterFilterBase = (props: AdvanceFilterBaseProps) => {
  const { seed, targetAdvance } = props;
  const [heardPitches, setHeardPitches] = React.useState<MiniPitch[]>([]);

  React.useEffect(() => {
    setHeardPitches([]);
  }, [seed, targetAdvance]);

  return (
    <ChatterAdvanceFinder
      {...props}
      heardPitches={heardPitches}
      setHeardPitches={setHeardPitches}
    />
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
