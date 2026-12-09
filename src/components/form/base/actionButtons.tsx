import React from "react";
import styled from "@emotion/styled";
import { type Theme } from "@emotion/react";
import { useFormState } from "react-hook-form";
import { Button, type ButtonProps } from "~/components/button";
import { Flex } from "~/components/flex";
import { useActiveRouteTranslations } from "~/hooks/useActiveRoute";

const ICON_SIZE = 20;

const pillStyles = (theme: Theme) => ({
  ...theme.typography.titleMedium,
  // A min height lets taller content, like images, grow the button
  height: "auto",
  minHeight: theme.size.button,
  [theme.mediaQueries.dense]: {
    minHeight: theme.size.dense.button,
  },
  paddingInline: 24,
  gap: 8,
  borderRadius: theme.shape.full,
  boxShadow: "none",
  ".ant-btn-icon": {
    fontSize: ICON_SIZE,
  },
  [theme.mediaQueries.down("mobile")]: {
    width: "100%",
  },
});

const StyledPrimaryButton = styled(Button)(({ theme }) => ({
  "&&&&.ant-btn-primary": pillStyles(theme),
}));

const StyledOutlinedButton = styled(Button)(({ theme }) => ({
  "&&&&.ant-btn-default": {
    ...pillStyles(theme),
    color: theme.token.colorText,
    backgroundColor: "transparent",
    borderColor: theme.token.colorBorder,
    ":hover": {
      backgroundColor: theme.token.colorStateLayerHover,
    },
    ":active": {
      backgroundColor: theme.token.colorStateLayerPressed,
    },
  },
}));

const StyledTonalIconButton = styled(Button)(({ theme }) => ({
  "&&": {
    width: theme.size.touchTarget,
    height: theme.size.touchTarget,
    border: "none",
    backgroundColor: theme.token.colorFillQuaternary,
    [theme.mediaQueries.dense]: {
      width: theme.size.dense.touchTarget,
      height: theme.size.dense.touchTarget,
    },
  },
}));

const StyledChipButton = styled(Button)(({ theme }) => ({
  "&&": {
    height: 32,
    paddingInline: 12,
    borderRadius: theme.shape.full,
  },
}));

type ActionButtonProps = Omit<ButtonProps, "type">;

/** The one main action of a tool, like Generate */
export const PrimaryButton = (props: ActionButtonProps) => (
  <StyledPrimaryButton {...props} type="primary" />
);

/** Secondary actions next to the primary one, like Cancel or Reset */
export const OutlinedButton = (props: ActionButtonProps) => (
  <StyledOutlinedButton {...props} type="default" />
);

type IconButtonProps = Omit<ActionButtonProps, "children" | "aria-label"> & {
  "aria-label": string;
  icon: React.ReactNode;
};

/** An icon-only control in a row of related controls, like media playback */
export const TonalIconButton = (props: IconButtonProps) => (
  <StyledTonalIconButton {...props} />
);

/** A compact pill for a short toggle value, like a playback speed */
export const ChipButton = (props: ActionButtonProps) => (
  <StyledChipButton {...props} />
);

const ErrorText = styled.div(({ theme }) => ({
  ...theme.typography.bodyMedium,
  color: theme.token.colorError,
}));

const FormErrorSummary = () => {
  const t = useActiveRouteTranslations();

  const { errors } = useFormState();

  if (Object.keys(errors).length === 0) {
    return null;
  }

  return (
    <ErrorText role="alert">{t["At least 1 input field is invalid"]}</ErrorText>
  );
};

type FormActionsProps = {
  children: React.ReactNode;
};

export const FormActions = ({ children }: FormActionsProps) => (
  <Flex vertical gap={12}>
    <FormErrorSummary />
    <Flex wrap gap={12}>
      {children}
    </Flex>
  </Flex>
);
