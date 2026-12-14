import React from "react";
import { Popover, Progress } from "antd";
import styled from "@emotion/styled";
import { useTheme } from "@emotion/react";
import { useActiveRouteTranslations } from "~/hooks/useActiveRoute";
import { styledPropGuard } from "~/utils/styled";
import { Flex } from "../flex";
import { Icon } from "../icons";
import { Typography } from "../typography";
import { DesktopOnly, MobileOnly } from "../pageLayout";
import { StepList } from "./stepList";

const PICKER_MAX_WIDTH = 456;

const PickerContainer = styled.div(({ theme }) => ({
  position: "relative",
  flex: 1,
  maxWidth: PICKER_MAX_WIDTH,
  [theme.containerQueries.mobile]: {
    maxWidth: "none",
  },
}));

const PickerButton = styled.button(({ theme }) => ({
  ...theme.interactive,
  display: "flex",
  alignItems: "center",
  gap: 12,
  width: "100%",
  padding: "6px 6px 6px 8px",
  font: "inherit",
  textAlign: "left",
  color: theme.token.colorText,
  backgroundColor: theme.token.colorFillQuaternary,
  border: `1px solid ${theme.token.colorBorderSecondary}`,
  borderRadius: theme.shape.full,
  ":hover": {
    backgroundColor: theme.token.colorFillTertiary,
  },
}));

const StepsChip = styled.span(({ theme }) => ({
  ...theme.typography.labelLarge,
  display: "flex",
  flexShrink: 0,
  alignItems: "center",
  gap: 4,
  padding: "8px 12px 8px 16px",
  whiteSpace: "nowrap",
  color: theme.token.colorText,
  backgroundColor: theme.token.colorPrimaryBg,
  borderRadius: theme.shape.full,
}));

const Chevron = styled(
  "span",
  styledPropGuard,
)<{ $isOpen: boolean }>(({ $isOpen }) => ({
  display: "flex",
  transform: $isOpen ? "rotate(-90deg)" : "rotate(90deg)",
  transition: "transform 150ms ease",
}));

type StepPickerProps = {
  guideTitle: string;
  titles: string[];
  shownStepIndex: number;
  onSelectStep: (stepIndex: number) => void;
};

export const StepPicker = ({
  guideTitle,
  titles,
  shownStepIndex,
  onSelectStep,
}: StepPickerProps) => {
  const t = useActiveRouteTranslations();
  const theme = useTheme();

  const [isOpen, setIsOpen] = React.useState(false);

  const shownStepNumber = shownStepIndex + 1;
  const stepLabel = t["Step {current} of {total}"]
    .replace("{current}", shownStepNumber.toString())
    .replace("{total}", titles.length.toString());

  const selectStep = (stepIndex: number) => {
    onSelectStep(stepIndex);
    setIsOpen(false);
  };

  return (
    <PickerContainer>
      <Popover
        open={isOpen}
        onOpenChange={setIsOpen}
        trigger="click"
        placement="bottomLeft"
        arrow={false}
        zIndex={theme.zIndex.appBar - 1}
        getPopupContainer={(trigger) => trigger.parentElement ?? document.body}
        styles={{ root: { width: "100%" }, container: { padding: 0 } }}
        content={
          <StepList
            guideTitle={guideTitle}
            titles={titles}
            shownStepIndex={shownStepIndex}
            onSelectStep={selectStep}
          />
        }
      >
        <PickerButton type="button" aria-expanded={isOpen}>
          <Progress
            type="circle"
            status="normal"
            size={40}
            strokeWidth={10}
            strokeColor={theme.token.colorPrimary}
            percent={(shownStepNumber / titles.length) * 100}
            format={() => `${shownStepNumber}/${titles.length}`}
          />
          <Flex vertical flex={1} minWidth={0}>
            <Typography.Meta>{stepLabel}</Typography.Meta>
            <Typography.ItemTitle>
              {titles[shownStepIndex]}
            </Typography.ItemTitle>
          </Flex>
          <StepsChip>
            <DesktopOnly>{t["All steps"]}</DesktopOnly>
            <MobileOnly>{t["Steps"]}</MobileOnly>
            <Chevron $isOpen={isOpen}>
              <Icon name="ChevronRight" size={20} />
            </Chevron>
          </StepsChip>
        </PickerButton>
      </Popover>
    </PickerContainer>
  );
};
