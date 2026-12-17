import styled from "@emotion/styled";
import { Icon, type IconName } from "~/components";
import { FieldFrame, useFieldIds } from "~/components/form";
import { type GuideSetup } from "~/guides";
import { rngGuideVariants } from "~/guideSections";
import { getMethodLabel, getSetupLabel } from "./utils";

type SetupOptionText = {
  description: string;
  icon: IconName;
};

const setupOptionTexts = {
  retail: {
    description: "Play like normal and press A when a timer hits zero",
    icon: "Timer",
  },
  "cfw-emu": {
    description: "Pause the game and inch forward to your target, no rush",
    icon: "PauseCircle",
  },
} as const satisfies Record<GuideSetup, SetupOptionText>;

const MethodLabel = styled.span(({ theme }) => ({
  color: theme.token.colorPrimary,
}));

const Track = styled.div(({ theme }) => ({
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  gap: 4,
  padding: 4,
  border: `1px solid ${theme.token.colorBorder}`,
  borderRadius: theme.shape.large,
  [theme.containerQueries.mobile]: {
    gridTemplateColumns: "minmax(0, 1fr)",
  },
}));

const Option = styled.label(({ theme }) => ({
  ...theme.interactive,
  position: "relative",
  display: "flex",
  alignItems: "center",
  gap: 16,
  padding: "12px 16px",
  borderRadius: theme.shape.medium,
  // The dimmest mixes that keep 4.5:1 contrast on their card, in both color modes
  "--alias-color": `color-mix(in srgb, ${theme.token.colorTextSecondary} 25%, ${theme.token.colorTextTertiary})`,
  "--guide-count-bg": theme.token.colorBgLayout,
  color: theme.token.colorTextSecondary,
  ":hover": {
    backgroundColor: theme.token.colorStateLayerHover,
  },
  ":has(input:checked)": {
    "--alias-color": `color-mix(in srgb, ${theme.token.colorText} 20%, ${theme.token.colorTextSecondary})`,
    "--guide-count-bg": `rgb(from ${theme.token.colorBgLayout} r g b / 0.6)`,
    color: theme.token.colorText,
    backgroundColor: theme.token.colorPrimaryBg,
  },
  ":has(input:focus-visible)": {
    boxShadow: `inset 0 0 0 2px ${theme.token.colorPrimary}`,
  },
}));

const HiddenInput = styled.input({
  position: "absolute",
  opacity: 0,
  width: 1,
  height: 1,
  margin: 0,
  pointerEvents: "none",
});

const OptionText = styled.span({
  display: "flex",
  flexDirection: "column",
  flex: 1,
  minWidth: 0,
  gap: 2,
});

const OptionTitle = styled.span(({ theme }) => ({
  ...theme.typography.titleMedium,
  color: theme.token.colorText,
}));

const OptionAlias = styled.span(({ theme }) => ({
  ...theme.typography.bodySmall,
  marginLeft: 6,
  color: "var(--alias-color)",
}));

const OptionDescription = styled.span(
  ({ theme }) => theme.typography.bodySmall,
);

const GuideCount = styled.span(({ theme }) => ({
  ...theme.typography.labelLarge,
  display: "grid",
  placeItems: "center",
  flex: "none",
  minWidth: 32,
  height: 32,
  paddingInline: 8,
  boxSizing: "border-box",
  borderRadius: theme.shape.full,
  color: theme.token.colorText,
  backgroundColor: "var(--guide-count-bg)",
}));

type Props = {
  value: GuideSetup;
  guideCounts: Record<GuideSetup, number>;
  onChange: (setup: GuideSetup) => void;
};

export const SetupPicker = ({ value, guideCounts, onChange }: Props) => {
  const ids = useFieldIds();

  return (
    <FieldFrame
      ids={ids}
      labelTarget="group"
      label={<MethodLabel>Method</MethodLabel>}
    >
      <Track role="radiogroup" aria-labelledby={ids.labelId}>
        {rngGuideVariants.map((setup) => {
          const text = setupOptionTexts[setup];

          return (
            <Option key={setup}>
              <HiddenInput
                type="radio"
                name={ids.inputId}
                value={setup}
                checked={setup === value}
                onChange={() => onChange(setup)}
              />
              <Icon name={text.icon} size={24} />
              <OptionText>
                <span>
                  <OptionTitle>{getMethodLabel(setup)}</OptionTitle>
                  <OptionAlias>aka {getSetupLabel(setup)}</OptionAlias>
                </span>
                <OptionDescription>{text.description}</OptionDescription>
              </OptionText>
              <GuideCount aria-label={`${guideCounts[setup]} guides`}>
                {guideCounts[setup]}
              </GuideCount>
            </Option>
          );
        })}
      </Track>
    </FieldFrame>
  );
};
