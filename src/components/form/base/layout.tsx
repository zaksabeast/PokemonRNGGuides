import React from "react";
import { type Color } from "@emotion/react";
import styled from "@emotion/styled";
import { Card } from "~/components/card";
import { Flex } from "~/components/flex";
import { Typography } from "~/components/typography";
import { useActiveRouteTranslations } from "~/hooks/useActiveRoute";

export const FormBody = styled.div({
  display: "flex",
  flexDirection: "column",
  gap: 28,
  minWidth: 0,
});

type FormCardProps = {
  borderColor?: Color;
  children: React.ReactNode;
};

/** Card wrapper for fields that live outside a ToolForm, so they match tool forms */
export const FormCard = ({ borderColor, children }: FormCardProps) => (
  <Card borderColor={borderColor}>
    <FormBody>{children}</FormBody>
  </Card>
);

const Section = styled.section({
  display: "flex",
  flexDirection: "column",
  gap: 16,
  minWidth: 0,
});

/** Stacks a heading's title and description */
export const HeadingGroup = styled.div({
  display: "flex",
  flexDirection: "column",
  gap: 2,
});

/** Supporting text under a heading's title */
export const HeadingDescription = styled.div(({ theme }) => ({
  ...theme.typography.bodySmall,
  color: theme.token.colorTextTertiary,
}));

const SectionTitle = styled.h3(({ theme }) => ({
  ...theme.typography.titleSmall,
  margin: 0,
  color: theme.token.colorPrimary,
}));

type FormSectionProps = {
  title?: React.ReactNode;
  description?: React.ReactNode;
  children?: React.ReactNode;
};

/** A group of related fields under an optional header */
export const FormSection = ({
  title,
  description,
  children,
}: FormSectionProps) => (
  <Section>
    {(title != null || description != null) && (
      <HeadingGroup>
        {title != null && <SectionTitle>{title}</SectionTitle>}
        {description != null && (
          <HeadingDescription>{description}</HeadingDescription>
        )}
      </HeadingGroup>
    )}
    {children}
  </Section>
);

type FormStepCardProps = {
  stepNumber: number;
  stepCount: number;
  title: React.ReactNode;
  instructions?: React.ReactNode;
  children?: React.ReactNode;
};

export const FormStepCard = ({
  stepNumber,
  stepCount,
  title,
  instructions,
  children,
}: FormStepCardProps) => {
  const t = useActiveRouteTranslations();

  const stepLabel = t["Step {current} of {total}"]
    .replace("{current}", stepNumber.toString())
    .replace("{total}", stepCount.toString());

  return (
    <Card>
      <Flex vertical gap={20} minWidth={0}>
        <Flex vertical gap={12}>
          <Flex vertical gap={4}>
            <Typography.PrimaryLabel>{stepLabel}</Typography.PrimaryLabel>
            <Typography.H3>{title}</Typography.H3>
          </Flex>
          {instructions}
        </Flex>
        {children}
      </Flex>
    </Card>
  );
};

/** Two short, related fields side by side, like TID and SID */
export const FieldRow = styled.div({
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  gap: 12,
  alignItems: "start",
});
