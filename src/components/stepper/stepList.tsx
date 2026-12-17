import styled from "@emotion/styled";
import { type Theme } from "@emotion/react";
import { match } from "ts-pattern";
import { settings } from "~/settings";
import { useActiveRouteTranslations } from "~/hooks/useActiveRoute";
import { type Translation } from "~/translations";
import { styledPropGuard } from "~/utils/styled";
import { Button } from "../button";
import { Flex } from "../flex";
import { Icon } from "../icons";
import { Typography } from "../typography";

type StepStatus = "Done" | "Current" | "Upcoming";

const STEP_ROW_PADDING_X = 12;
const STEP_MARKER_SIZE = 24;
const STEP_MARKER_CENTER_X = STEP_ROW_PADDING_X + STEP_MARKER_SIZE / 2;

const stepStatusLabels = {
  Done: "Done",
  Current: "You are here",
  Upcoming: null,
} as const satisfies Record<StepStatus, Translation | null>;

const getStepStatus = (
  stepIndex: number,
  shownStepIndex: number,
): StepStatus => {
  return match({
    isDone: stepIndex < shownStepIndex,
    isCurrent: stepIndex === shownStepIndex,
  })
    .with({ isDone: true }, () => "Done" as const)
    .with({ isCurrent: true }, () => "Current" as const)
    .otherwise(() => "Upcoming" as const);
};

const stepMarkerColors = (theme: Theme, status: StepStatus) => {
  return match(status)
    .with("Done", () => ({
      color: theme.token.colorPrimary,
      backgroundColor: theme.token.colorPrimaryBg,
      border: "none",
    }))
    .with("Current", () => ({
      color: theme.token.colorOnPrimary,
      backgroundColor: theme.token.colorPrimary,
      border: "none",
    }))
    .with("Upcoming", () => ({
      color: theme.token.colorText,
      backgroundColor: theme.token.colorBgElevated,
      border: `1.5px solid ${theme.token.colorTextSecondary}`,
    }))
    .exhaustive();
};

const StepRows = styled.div({
  isolation: "isolate",
});

const StepRow = styled(
  "button",
  styledPropGuard,
)<{ $status: StepStatus }>(({ theme, $status }) => ({
  ...theme.interactive,
  position: "relative",
  display: "flex",
  alignItems: "center",
  gap: 16,
  width: "100%",
  minHeight: theme.size.listItem,
  padding: `0 ${STEP_ROW_PADDING_X}px`,
  font: "inherit",
  textAlign: "left",
  color: theme.token.colorText,
  border: "none",
  borderRadius: theme.shape.medium,
  backgroundColor:
    $status === "Current" ? theme.token.colorPrimaryBg : "transparent",
  ":hover": {
    backgroundColor:
      $status === "Current"
        ? theme.token.colorPrimaryBg
        : theme.token.colorStateLayerHover,
  },
  [theme.mediaQueries.dense]: {
    minHeight: theme.size.dense.listItem,
  },
  "&:not(:last-of-type)::after": {
    content: '""',
    position: "absolute",
    zIndex: -1,
    left: STEP_MARKER_CENTER_X - 1,
    top: `calc(50% + ${STEP_MARKER_SIZE / 2}px)`,
    width: 2,
    height: `calc(100% - ${STEP_MARKER_SIZE}px)`,
    backgroundColor:
      $status === "Done"
        ? theme.token.colorPrimary
        : theme.token.colorBorderSecondary,
  },
}));

const StepMarker = styled(
  "span",
  styledPropGuard,
)<{ $status: StepStatus }>(({ theme, $status }) => ({
  ...theme.typography.bodySmall,
  ...stepMarkerColors(theme, $status),
  display: "flex",
  flexShrink: 0,
  alignItems: "center",
  justifyContent: "center",
  boxSizing: "border-box",
  width: STEP_MARKER_SIZE,
  height: STEP_MARKER_SIZE,
  borderRadius: theme.shape.full,
  fontWeight: 500,
}));

const PanelFooter = styled.div(({ theme }) => ({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 12,
  marginTop: 4,
  padding: `12px ${STEP_ROW_PADDING_X}px 4px`,
  borderTop: `1px solid ${theme.token.colorBorderSecondary}`,
}));

type StepListRowProps = {
  title: string;
  stepIndex: number;
  status: StepStatus;
  onSelectStep: (stepIndex: number) => void;
};

const StepListRow = ({
  title,
  stepIndex,
  status,
  onSelectStep,
}: StepListRowProps) => {
  const t = useActiveRouteTranslations();
  const statusLabel = stepStatusLabels[status];

  return (
    <StepRow
      type="button"
      $status={status}
      aria-current={status === "Current" ? "step" : undefined}
      onClick={() => onSelectStep(stepIndex)}
    >
      <StepMarker $status={status}>
        {status === "Done" ? <Icon name="Check" size={14} /> : stepIndex + 1}
      </StepMarker>
      <Typography.ItemTitle flex={1}>{title}</Typography.ItemTitle>
      {statusLabel != null && (
        <Typography.Meta>{t[statusLabel]}</Typography.Meta>
      )}
    </StepRow>
  );
};

type StepListProps = {
  guideTitle: string;
  titles: string[];
  shownStepIndex: number;
  onSelectStep: (stepIndex: number) => void;
};

export const StepList = ({
  guideTitle,
  titles,
  shownStepIndex,
  onSelectStep,
}: StepListProps) => {
  const t = useActiveRouteTranslations();
  const completedStepCount = shownStepIndex;
  const progressLabel = t["{total} steps · {completed} done"]
    .replace("{total}", titles.length.toString())
    .replace("{completed}", completedStepCount.toString());

  return (
    <Flex vertical gap={4} p={8}>
      <Flex
        align="baseline"
        justify="space-between"
        gap={12}
        pv={8}
        ph={STEP_ROW_PADDING_X}
      >
        <Typography.PrimaryLabel>{guideTitle}</Typography.PrimaryLabel>
        <Typography.Meta>{progressLabel}</Typography.Meta>
      </Flex>
      <StepRows>
        {titles.map((title, stepIndex) => (
          <StepListRow
            key={title}
            title={title}
            stepIndex={stepIndex}
            status={getStepStatus(stepIndex, shownStepIndex)}
            onSelectStep={onSelectStep}
          />
        ))}
      </StepRows>
      <PanelFooter>
        <Flex vertical>
          <Typography.Meta>{t["Stuck on a step?"]}</Typography.Meta>
          <Typography.ItemTitle>{t["Ask the community"]}</Typography.ItemTitle>
        </Flex>
        <Button
          trackerId="stepper-ask-on-discord"
          href={settings.discordUrl}
          target="_blank"
          rel="noopener noreferrer"
          icon={<Icon name="Discord" />}
        >
          {t["Ask on Discord"]}
        </Button>
      </PanelFooter>
    </Flex>
  );
};
