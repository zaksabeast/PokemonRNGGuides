import React from "react";
import { Skeleton } from "antd";
import { Card, Flex } from "~/components";
import { MetronomeButton } from "~/components/metronome";
import { useHydrate } from "~/hooks/useHydrate";
import { useMetronome } from "~/hooks/useMetronome";
import { useTimerSequence } from "~/hooks/useTimerSequence";
import { RunView } from "~/rngToolsUi/timer/runView";
import { TimerModeField, type TimerMode } from "~/rngToolsUi/timer/setupParts";
import { useAtom } from "~/state/localStorage";
import { multiTimerStateAtom } from "~/state/multiTimerState";
import { hydrationLock } from "~/utils/hydration";
import type { Gen4Console } from "~/rngToolsUi/gen4/gen4types";
import { Gen4EmbeddedSetup } from "./embeddedSetup";
import { useAtomValue, useSetAtom } from "jotai";
import { gen4SetupAtom } from "./state/setup";
import { gen4TimerAtom, setGen4TimerSettingsAtom } from "./state/timer";

const firstPhaseLabels = {
  NdsDsi: "Start game",
  "3dsNormalSettings": "Soft reset",
  "3dsAltSettings": "Soft reset",
} as const satisfies Record<Gen4Console, string>;

type Props = {
  secondPhaseLabel?: string;
};

type InnerProps = Required<Props> & {
  maxBeepCount: number;
  setMaxBeepCount: (maxBeepCount: number) => void;
};

const InnerGen4EmbeddedTimer = ({
  secondPhaseLabel,
  maxBeepCount,
  setMaxBeepCount,
}: InnerProps) => {
  const setup = useAtomValue(gen4SetupAtom);
  const timer = useAtomValue(gen4TimerAtom);
  const setTimerSettings = useSetAtom(setGen4TimerSettingsAtom);
  const [mode, setMode] = React.useState<TimerMode>("run");
  const metronome = useMetronome({ enableAudio: true });
  const sequence = useTimerSequence({ milliseconds: timer.ms, maxBeepCount });

  const is3ds = setup.console === "3dsNormalSettings";
  const phaseLabels = [firstPhaseLabels[setup.console], secondPhaseLabel];

  return (
    <Flex vertical gap={16}>
      <TimerModeField
        value={mode}
        onChange={setMode}
        isRunning={sequence.isRunning}
      />

      {mode === "run" && (
        <RunView
          sequence={sequence}
          milliseconds={timer.ms}
          startTrackerId="gen4_timer_start"
          stopTrackerId="gen4_timer_stop"
          listTitle="Timers"
          rows={timer.ms.map((ms, index) => ({
            id: index,
            label: phaseLabels[index] ?? `Phase ${index + 1}`,
            ms,
          }))}
          onEdit={() => setMode("setup")}
          disableStart={
            (is3ds && !metronome.isRunning) ||
            (metronome.isRunning && !metronome.justTicked)
          }
          belowStartButton={is3ds && <MetronomeButton {...metronome} />}
        />
      )}

      {mode === "setup" && (
        <Gen4EmbeddedSetup
          settings={timer.settings}
          maxBeepCount={maxBeepCount}
          setMaxBeepCount={setMaxBeepCount}
          onSet={(settings) => {
            setTimerSettings(settings);
            setMode("run");
          }}
        />
      )}
    </Flex>
  );
};

export const Gen4EmbeddedTimer = ({
  secondPhaseLabel = "Load save",
}: Props) => {
  const [lockedMultiTimerState, setLockedMultiTimerState] =
    useAtom(multiTimerStateAtom);
  const { hydrated, client: multiTimerState } = useHydrate(
    lockedMultiTimerState,
  );

  return (
    <Card>
      {hydrated ? (
        <InnerGen4EmbeddedTimer
          secondPhaseLabel={secondPhaseLabel}
          maxBeepCount={multiTimerState.maxBeepCount}
          setMaxBeepCount={(maxBeepCount) =>
            setLockedMultiTimerState(
              hydrationLock({ ...multiTimerState, maxBeepCount }),
            )
          }
        />
      ) : (
        <Skeleton />
      )}
    </Card>
  );
};
