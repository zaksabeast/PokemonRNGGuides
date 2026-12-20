import React from "react";
import styled from "@emotion/styled";
import { type CSSObject } from "@emotion/react";
import { Flex, Icon, Typography, type IconName } from "~/components";
import { track } from "~/analytics";
import { styledPropGuard } from "~/utils/styled";
import {
  useActiveRoute,
  useActiveRouteTranslations,
} from "~/hooks/useActiveRoute";
import { type Translation } from "~/translations";
import { getGuide } from "~/guides";
import { useCurrentStep } from "./state";
import { StepPicker } from "./stepPicker";

const StepBar = styled.div(({ theme }) => ({
  display: "flex",
  paddingBlock: 12,
  borderBlock: `1px solid ${theme.token.colorBorderSecondary}`,
}));

type StepDirection = "Previous" | "Next";

const stepDirectionLabels = {
  Previous: "Previous",
  Next: "Up next",
} as const satisfies Record<StepDirection, Translation>;

const stepDirectionIcons = {
  Previous: "ChevronLeft",
  Next: "ChevronRight",
} as const satisfies Record<StepDirection, IconName>;

const stepDirectionStyles = {
  Previous: {
    padding: "6px 16px 6px 8px",
    textAlign: "left",
  },
  Next: {
    flexDirection: "row-reverse",
    marginLeft: "auto",
    padding: "6px 8px 6px 16px",
    textAlign: "right",
  },
} as const satisfies Record<StepDirection, CSSObject>;

const StepNavButton = styled(
  "button",
  styledPropGuard,
)<{ $direction: StepDirection }>(({ theme, $direction }) => ({
  ...theme.interactive,
  ...stepDirectionStyles[$direction],
  display: "flex",
  alignItems: "center",
  gap: 8,
  font: "inherit",
  backgroundColor: "transparent",
  border: "none",
  borderRadius: theme.shape.medium,
  ":hover": {
    backgroundColor: theme.token.colorStateLayerHover,
  },
  ":active": {
    backgroundColor: theme.token.colorStateLayerPressed,
  },
}));

type StepNavProps = {
  direction: StepDirection;
  stepTitle: string;
  trackerId: string;
  onClick: () => void;
};

const StepNav = ({
  direction,
  stepTitle,
  trackerId,
  onClick,
}: StepNavProps) => {
  const t = useActiveRouteTranslations();

  const trackedClick = () => {
    track("Button clicked", { id: trackerId });
    onClick();
  };

  return (
    <StepNavButton
      type="button"
      id={trackerId}
      $direction={direction}
      onClick={trackedClick}
    >
      <Icon name={stepDirectionIcons[direction]} size={24} color="Primary" />
      <Flex vertical>
        <Typography.Meta>{t[stepDirectionLabels[direction]]}</Typography.Meta>
        <Typography.ItemTitle>{stepTitle}</Typography.ItemTitle>
      </Flex>
    </StepNavButton>
  );
};

type StepperProps = {
  titles: string[];
  children: React.ReactNode;
};

export const Stepper = React.memo(
  ({ titles, children }: StepperProps) => {
    const route = useActiveRoute();

    const [currentStep, setCurrentStep] = useCurrentStep();
    const hasShownFirstStep = React.useRef(false);
    const scrollRef = React.useRef<HTMLDivElement | null>(null);

    const previousStep = () => setCurrentStep((prev) => prev - 1);
    const nextStep = () => setCurrentStep((prev) => prev + 1);

    React.useEffect(() => {
      // Don't scroll on initial render since there might be content
      // above the stepper that we don't want to scroll past.
      if (hasShownFirstStep.current) {
        scrollRef.current?.scrollIntoView({ behavior: "smooth" });
        return;
      }

      // The shared step still holds the previous guide's step until it's reset.
      hasShownFirstStep.current = currentStep === 0;
    }, [currentStep]);

    React.useEffect(() => {
      setCurrentStep(0);
    }, [setCurrentStep]);

    const previousStepTitle =
      currentStep > 0 ? titles.at(currentStep - 1) : undefined;
    const nextStepTitle = titles.at(currentStep + 1);

    return (
      <Flex vertical gap={24}>
        <div ref={scrollRef} />
        <StepBar>
          <StepPicker
            guideTitle={getGuide(route).meta.navDrawerTitle}
            titles={titles}
            shownStepIndex={currentStep}
            onSelectStep={setCurrentStep}
          />
        </StepBar>
        {children}
        <Flex justify="space-between" align="center" gap={16} pb={24}>
          {previousStepTitle != null && (
            <StepNav
              direction="Previous"
              stepTitle={previousStepTitle}
              trackerId="stepper-previous-button"
              onClick={previousStep}
            />
          )}
          {nextStepTitle != null && (
            <StepNav
              direction="Next"
              stepTitle={nextStepTitle}
              trackerId="stepper-next-button"
              onClick={nextStep}
            />
          )}
        </Flex>
      </Flex>
    );
  },
  (prev, next) => {
    return (
      JSON.stringify(prev.titles) === JSON.stringify(next.titles) &&
      prev.children === next.children
    );
  },
);

type StepProps = {
  step: number;
  children: React.ReactNode;
};

export const Step = ({ step, children }: StepProps) => {
  const [currentStep] = useCurrentStep();
  return (
    <Flex
      vertical
      id={`step-${step}`}
      display={step === currentStep ? "flex" : "none"}
      gap={24}
    >
      {children}
    </Flex>
  );
};
