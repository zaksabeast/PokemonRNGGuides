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

// Shades the advances right before the target, so the player slows down
const slowDownColor = "var(--ant-color-error-bg)";

const cursorShadow = "var(--ant-color-primary)";

// Tall enough for about 7 rows, so the selected row has some on each side
const SCROLL_HEIGHT = 450;

const scrollStyles = {
  "&& .ant-table-content": {
    maxHeight: SCROLL_HEIGHT,
    // antd sets "overflow: auto hidden" inline, which blocks wheel scrolling.
    // The CSS types don't allow !important, but emotion passes it through.
    overflowY: "auto !important" as "auto",
  },
  "&& .ant-table-thead > tr > th": {
    position: "sticky",
    top: 0,
    zIndex: 2,
  },
} as const;

const Container = styled.div<{ isScrolling: boolean }>(({ isScrolling }) => ({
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
  "&& .ant-table-tbody > tr.advance-slow-down > td": {
    background: slowDownColor,
  },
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
  ...(isScrolling ? scrollStyles : {}),
}));

/** Scrolls the list so the selected row sits in the middle, like a wheel */
const useCenterCursorRow = (
  containerRef: React.RefObject<HTMLDivElement | null>,
  cursorAdvance: number | null,
  enabled: boolean,
) => {
  React.useEffect(() => {
    const container = containerRef.current;
    if (!enabled || container == null || cursorAdvance == null) {
      return;
    }
    const scroller = container.querySelector<HTMLElement>(".ant-table-content");
    const row = container.querySelector<HTMLElement>(
      `tr[data-row-key="${cursorAdvance}"]`,
    );
    if (scroller == null || row == null) {
      return;
    }
    // The sticky header covers the top of the list, so center the row in
    // the part below it
    const headerHeight =
      container.querySelector<HTMLElement>(".ant-table-thead")?.offsetHeight ??
      0;
    const rowTop =
      row.getBoundingClientRect().top -
      scroller.getBoundingClientRect().top +
      scroller.scrollTop;
    const rowCenter = rowTop + row.offsetHeight / 2;
    const visibleCenter = (headerHeight + scroller.clientHeight) / 2;
    scroller.scrollTo({
      top: rowCenter - visibleCenter,
      behavior: "smooth",
    });
  }, [containerRef, cursorAdvance, enabled]);
};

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
  /** Shows the rows as one scrolling list that keeps the cursor centered */
  scroll?: boolean;
  /** The advance the cursor is on, used to keep it centered */
  cursorAdvance?: number | null;
  children: React.ReactNode;
};

export const AdvanceCursorTable = ({
  onKeyDown,
  sources,
  scroll = false,
  cursorAdvance = null,
  children,
}: Props) => {
  const t = useActiveRouteTranslations();
  const containerRef = React.useRef<HTMLDivElement>(null);
  useCenterCursorRow(containerRef, cursorAdvance, scroll);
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
        <Flex gap={6} align="center">
          <Swatch color={slowDownColor} />
          <Typography.Text>Slow down</Typography.Text>
        </Flex>
        <Typography.Text type="secondary">
          Click a row, then use the arrow keys to move through the table.
        </Typography.Text>
      </Flex>
      <Container
        ref={containerRef}
        isScrolling={scroll}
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
