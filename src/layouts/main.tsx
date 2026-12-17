import React from "react";
import { Typography, Flex, Header, DesktopDrawer } from "~/components";
import { useScreenViewed } from "~/hooks/useScreenViewed";
import { useActiveRoute } from "~/hooks/useActiveRoute";
import { settings } from "~/settings";
import { useMaxWidthEnabled } from "~/state/contentMaxWidth";
import { useNavDrawerCollapsed } from "~/state/navDrawer";
import styled from "@emotion/styled";
import { styledPropGuard } from "~/utils/styled";

type Props = {
  children: React.ReactNode;
  trackerName?: string;
  fullWidth?: boolean;
};

export const SIDE_MARGIN = 18;

const CONTENT_MAX_WIDTH = 800;
const CONTENT_PADDING_X = 32;

const NAV_DRAWER_WIDTH = 286;
const NAV_DRAWER_TRANSITION = "200ms ease";

const ContentLayout = styled(
  "div",
  styledPropGuard,
)<{ $navDrawerCollapsed: boolean }>(({ theme, $navDrawerCollapsed }) => ({
  ...theme.pageContainer,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  // The document scrolls instead of this container so mobile browsers can hide their toolbars
  minHeight: `calc(100dvh - ${theme.token.layoutHeaderHeight})`,
  width: "100%",
  minWidth: 0,
  overflowX: "auto",
  gap: 24,
  boxSizing: "border-box",
  marginTop: theme.token.layoutHeaderHeight,

  backgroundColor: theme.token.colorBgContainer,
  [theme.mediaQueries.up("desktop")]: {
    borderTopLeftRadius: $navDrawerCollapsed ? 0 : 16,
    transition: `border-top-left-radius ${NAV_DRAWER_TRANSITION}`,
  },
}));

const Main = styled.main(({ theme }) => ({
  display: "flex",
  flexDirection: "column",
  width: "100%",
  gap: 24,
  backgroundColor: theme.token.colorBgContainer,
}));

const DesktopNavDrawerContainer = styled(
  "div",
  styledPropGuard,
)<{ $navDrawerCollapsed: boolean }>(({ theme, $navDrawerCollapsed }) => ({
  display: "none",
  flexDirection: "column",
  alignItems: "flex-end",
  position: "sticky",
  top: theme.token.layoutHeaderHeight,
  alignSelf: "flex-start",
  height: `calc(100dvh - ${theme.token.layoutHeaderHeight})`,
  width: "100%",
  marginTop: theme.token.layoutHeaderHeight,
  maxWidth: $navDrawerCollapsed ? 0 : NAV_DRAWER_WIDTH,
  overflow: "hidden",
  // Keeps the collapsed drawer's links out of the tab order
  visibility: $navDrawerCollapsed ? "hidden" : "visible",
  transition: `max-width ${NAV_DRAWER_TRANSITION}, visibility ${NAV_DRAWER_TRANSITION}`,
  backgroundColor: theme.token.colorBgLayout,
  [theme.mediaQueries.up("desktop")]: {
    display: "flex",
  },
  "@media (prefers-reduced-motion: reduce)": {
    transition: "none",
  },
}));

const BodyContainer = styled.div(({ theme }) => ({
  flex: 1,
  width: "100%",
  display: "flex",
  backgroundColor: theme.token.colorBgLayout,
}));

const ContentContainer = styled(
  "div",
  styledPropGuard,
)<{ $useMaxWidth: boolean; $fullWidth: boolean }>(({
  theme,
  $useMaxWidth,
  $fullWidth,
}) => {
  const useMaxWidth = $useMaxWidth && !$fullWidth;
  return {
    height: "100%",
    width: "100%",
    // Includes the padding so the content itself gets the full max width
    maxWidth: useMaxWidth ? CONTENT_MAX_WIDTH + CONTENT_PADDING_X * 2 : "none",
    display: "flex",
    flexDirection: "column",
    gap: 32,
    boxSizing: "border-box",
    padding: $fullWidth ? 0 : `28px ${CONTENT_PADDING_X}px 0`,
    [theme.containerQueries.mobile]: {
      padding: $fullWidth ? 0 : "8px 16px 0",
    },
  };
});

const BottomSpace = styled.div({
  paddingBottom: 32,
});

const Footer = styled(
  "footer",
  styledPropGuard,
)<{ $fullWidth: boolean }>(({ theme, $fullWidth }) => ({
  width: "100%",
  boxSizing: "border-box",
  marginTop: 100,
  paddingTop: 24,
  paddingBottom: 36,
  paddingLeft: $fullWidth ? SIDE_MARGIN : 0,
  paddingRight: $fullWidth ? SIDE_MARGIN : 0,
  backgroundColor: "unset",
  borderTop: `1px solid ${theme.token.colorBorder}`,
}));

export const MainLayout = ({
  children,
  trackerName,
  fullWidth = false,
}: Props) => {
  const route = useActiveRoute();
  const [maxWidthEnabled, setMaxWidthEnabled] = useMaxWidthEnabled();
  const [navDrawerCollapsed] = useNavDrawerCollapsed();
  useScreenViewed(trackerName ?? route);

  React.useEffect(() => {
    setMaxWidthEnabled(true);
  }, [route, setMaxWidthEnabled]);

  return (
    <>
      <Header />

      <BodyContainer>
        <DesktopNavDrawerContainer $navDrawerCollapsed={navDrawerCollapsed}>
          <Flex
            flex={1}
            vertical
            p={8}
            width={NAV_DRAWER_WIDTH}
            boxSizing="border-box"
            overflowY="auto"
          >
            <DesktopDrawer />
          </Flex>
        </DesktopNavDrawerContainer>
        <ContentLayout $navDrawerCollapsed={navDrawerCollapsed}>
          <ContentContainer
            $useMaxWidth={maxWidthEnabled}
            $fullWidth={fullWidth}
          >
            <Main>{children}</Main>
            {settings.hallOfFameSupporters.length === 0 && <BottomSpace />}
            {settings.hallOfFameSupporters.length > 0 && (
              <Footer $fullWidth={fullWidth}>
                <Typography.Text color="TextSecondary">
                  <Typography.Text strong>
                    Special thanks to our Hall of Fame supporters:{" "}
                  </Typography.Text>
                  {settings.hallOfFameSupporters
                    .map((supporter) => supporter.name)
                    .join(", ")}
                </Typography.Text>
              </Footer>
            )}
          </ContentContainer>
        </ContentLayout>
      </BodyContainer>
    </>
  );
};
