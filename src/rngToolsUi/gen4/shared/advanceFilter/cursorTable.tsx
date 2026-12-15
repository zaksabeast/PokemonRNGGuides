import React from "react";
import styled from "@emotion/styled";
import { Flex, Typography } from "~/components";
import { useActiveRouteTranslations } from "~/hooks/useActiveRoute";
import { type AdvanceSource } from "./cursor";

const sourceColors = {
  roamer: "var(--ant-color-warning-bg)",
  irwin: "var(--ant-color-success-bg)",
  chatot: "var(--ant-color-info-bg)",
} as const satisfies Record<AdvanceSource, string>;

const cursorShadow = "var(--ant-color-primary)";

const Container = styled.div({
  borderRadius: 8,
  outline: "none",
  "&:focus-visible": {
    boxShadow: `0 0 0 2px ${cursorShadow}`,
  },
  "&& .ant-table-tbody > tr.ant-table-row": {
    cursor: "pointer",
  },
  ...Object.fromEntries(
    Object.entries(sourceColors).map(([source, color]) => [
      `&& .ant-table-tbody > tr.advance-source-${source} > td`,
      { background: color },
    ]),
  ),
  "&& .ant-table-tbody > tr.advance-cursor > td": {
    boxShadow: `inset 0 2px 0 ${cursorShadow}, inset 0 -2px 0 ${cursorShadow}`,
    fontWeight: 600,
  },
  "&& .ant-table-tbody > tr.advance-cursor > td:first-of-type": {
    boxShadow: `inset 2px 2px 0 ${cursorShadow}, inset 0 -2px 0 ${cursorShadow}`,
  },
  "&& .ant-table-tbody > tr.advance-cursor > td:last-of-type": {
    boxShadow: `inset -2px 2px 0 ${cursorShadow}, inset 0 -2px 0 ${cursorShadow}`,
  },
});

const Swatch = styled.span<{ color: string }>(({ color }) => ({
  display: "inline-block",
  width: 14,
  height: 14,
  borderRadius: 3,
  background: color,
  border: "1px solid var(--ant-color-border)",
}));

type Props = {
  onKeyDown: (event: React.KeyboardEvent) => void;
  /** The sources that can appear in this table, in legend order */
  sources: AdvanceSource[];
  children: React.ReactNode;
};

export const AdvanceCursorTable = ({ onKeyDown, sources, children }: Props) => {
  const t = useActiveRouteTranslations();
  const labels: Record<AdvanceSource, string> = {
    roamer: t["Roamers"],
    irwin: t["Pokégear Calls"],
    chatot: t["Chatot"],
  };

  return (
    <Flex vertical gap={8}>
      <Flex gap={16} wrap align="center">
        {sources.map((source) => (
          <Flex key={source} gap={6} align="center">
            <Swatch color={sourceColors[source]} />
            <Typography.Text>{labels[source]}</Typography.Text>
          </Flex>
        ))}
        <Typography.Text type="secondary">
          Click a row, then use the arrow keys to move through the table.
        </Typography.Text>
      </Flex>
      <Container
        tabIndex={0}
        role="group"
        aria-label="Advances. Use the arrow keys to move the selected row."
        onKeyDown={onKeyDown}
      >
        {children}
      </Container>
    </Flex>
  );
};
