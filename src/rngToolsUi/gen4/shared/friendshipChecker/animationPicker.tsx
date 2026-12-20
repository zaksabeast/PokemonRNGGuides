import styled from "@emotion/styled";
import { Button, Icon } from "~/components";
import { Flex } from "~/components/flex";
import {
  ChipButton,
  FormCard,
  FormSection,
  OutlinedButton,
  TonalIconButton,
} from "~/components/form";
import { useActiveRouteTranslations } from "~/hooks/useActiveRoute";
import type { Species } from "~/rngTools";
import type { Translation } from "~/translations";
import { formatHex } from "~/utils/formatHex";
import { usePoketchPlayback } from "./poketchPlayback";
import { PoketchScreen } from "./poketchScreen";
import type { AnimationFrames } from "./progress";

const openLabels = [
  "First opening",
  "Second opening",
] as const satisfies Translation[];

const SCREEN_COLUMN_MAX_WIDTH = 440;

const MatchLayout = styled.div(({ theme }) => ({
  display: "grid",
  gridTemplateAreas: `"header" "screens" "controls"`,
  gap: 16,
  [theme.mediaQueries.up("smallTablet")]: {
    gridTemplateColumns: `minmax(0, ${SCREEN_COLUMN_MAX_WIDTH}px) minmax(0, 1fr)`,
    gridTemplateRows: "auto 1fr",
    gridTemplateAreas: `"screens header" "screens controls"`,
    columnGap: 24,
    alignItems: "start",
  },
}));

const HeaderArea = styled.div({
  gridArea: "header",
});

const ScreenColumn = styled.div({
  gridArea: "screens",
  display: "grid",
  gap: 12,
});

const ControlsArea = styled.div({
  gridArea: "controls",
  display: "grid",
  gap: 16,
});

const ScreenFigure = styled.figure({
  display: "grid",
  gap: 8,
  margin: 0,
});

const ScreenCaption = styled.figcaption(({ theme }) => ({
  ...theme.typography.labelLarge,
  color: theme.token.colorTextSecondary,
}));

const DecisionRow = styled.div(({ theme }) => ({
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  gap: 12,
  [theme.mediaQueries.up("smallTablet")]: {
    gridTemplateColumns: "minmax(0, 1fr)",
  },
}));

const SecondaryRow = styled.div(({ theme }) => ({
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  paddingTop: 8,
  borderTop: `1px solid ${theme.token.colorSplit}`,
}));

const SeedText = styled.span({
  display: "block",
  fontFamily: "monospace",
});

type Props = {
  party: readonly Species[];
  animationsByOpen: readonly AnimationFrames[];
  shownSeed: number;
  remainingSeedCount: number;
  canGoBack: boolean;
  onMatch: () => void;
  onReject: () => void;
  onSkip: () => void;
  onBack: () => void;
};

export const AnimationPicker = ({
  party,
  animationsByOpen,
  shownSeed,
  remainingSeedCount,
  canGoBack,
  onMatch,
  onReject,
  onSkip,
  onBack,
}: Props) => {
  const t = useActiveRouteTranslations();

  const playback = usePoketchPlayback(party, animationsByOpen);

  const isOneSeedLeft = remainingSeedCount === 1;
  const seedsLeftTemplate = isOneSeedLeft
    ? t["{count} seed left"]
    : t["{count} seeds left"];

  const seedsLeftLabel = seedsLeftTemplate.replace(
    "{count}",
    remainingSeedCount.toString(),
  );

  const seedLabel = `${t.Seed} ${formatHex(shownSeed)}`;

  return (
    <FormCard borderColor={isOneSeedLeft ? "Success" : undefined}>
      <MatchLayout>
        <HeaderArea>
          <FormSection
            title={t["Does this match your screen?"]}
            description={
              <>
                {seedsLeftLabel}
                <SeedText>{seedLabel}</SeedText>
              </>
            }
          />
        </HeaderArea>
        <ScreenColumn>
          {openLabels.map((openLabel, openIndex) => (
            <ScreenFigure key={openLabel}>
              <ScreenCaption>{t[openLabel]}</ScreenCaption>
              <PoketchScreen
                canvasRef={playback.getCanvasRef(openIndex)}
                label={`${seedLabel}, ${t[openLabel]}`}
              />
            </ScreenFigure>
          ))}
        </ScreenColumn>
        <ControlsArea>
          <Flex align="center" justify="space-between" gap={8}>
            <Flex align="center" gap={8}>
              <TonalIconButton
                trackerId="friendship_checker_replay"
                aria-label={t.Replay}
                icon={<Icon name="Replay" />}
                onClick={playback.replay}
              />
              <TonalIconButton
                trackerId="friendship_checker_toggle_pause"
                aria-label={playback.isPaused ? t.Play : t.Pause}
                icon={<Icon name={playback.isPaused ? "PlayArrow" : "Pause"} />}
                onClick={playback.togglePaused}
              />
              <TonalIconButton
                trackerId="friendship_checker_step_frame"
                aria-label={t["Step one frame"]}
                icon={<Icon name="SkipNext" />}
                onClick={playback.stepFrame}
              />
            </Flex>
            <ChipButton
              trackerId="friendship_checker_playback_speed"
              aria-label={`${t["Playback speed"]} ${playback.speed}×`}
              onClick={playback.changeSpeed}
            >
              {`${playback.speed}×`}
            </ChipButton>
          </Flex>
          <DecisionRow>
            <OutlinedButton
              trackerId="friendship_checker_animation_matches"
              icon={<Icon name="Check" color="Success" />}
              onClick={onMatch}
            >
              {t.Matches}
            </OutlinedButton>
            <OutlinedButton
              trackerId="friendship_checker_animation_no_match"
              icon={<Icon name="Close" color="Error" />}
              onClick={onReject}
            >
              {t["No match"]}
            </OutlinedButton>
          </DecisionRow>
          <SecondaryRow>
            <Button
              type="link"
              trackerId="friendship_checker_animation_back"
              icon={<Icon name="ChevronLeft" />}
              disabled={!canGoBack}
              onClick={onBack}
            >
              {t.Back}
            </Button>
            <Button
              type="link"
              trackerId="friendship_checker_animation_skip"
              icon={<Icon name="ChevronRight" />}
              iconPlacement="end"
              disabled={isOneSeedLeft}
              onClick={onSkip}
            >
              {t["Not sure, skip"]}
            </Button>
          </SecondaryRow>
        </ControlsArea>
      </MatchLayout>
    </FormCard>
  );
};
