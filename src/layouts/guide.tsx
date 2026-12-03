import React from "react";
import { FloatButton } from "antd";
import { MainLayout } from "~/layouts/main";
import { GuideMeta } from "~/guides";
import {
  Flex,
  Typography,
  Button,
  Icon,
  Alert,
  LanguageButton,
  NavBreadcrumbs,
} from "~/components";
import { settings } from "~/settings";
import styled from "@emotion/styled";
import { track } from "~/analytics";

const SmallScreenFab = styled(FloatButton)(({ theme }) => ({
  [theme.mediaQueries.up("tablet")]: {
    display: "none",
  },
}));

const GuideHeaderButtons = styled(Flex)(({ theme }) => ({
  gap: 10,
  flexDirection: "column-reverse",
  width: "fit-content",
  [theme.mediaQueries.up("smallTablet")]: {
    flexDirection: "row",
  },
}));

type Props = {
  guideMeta: GuideMeta;
  children: React.ReactNode;
};

export const GuideLayout = ({ guideMeta, children }: Props) => {
  const topRef = React.useRef<HTMLDivElement>(null);
  return (
    <MainLayout>
      <Flex ref={topRef} mb={20} vertical gap={14}>
        <Flex vertical gap={12}>
          <NavBreadcrumbs route={guideMeta.slug} />
          <Typography.H1>{guideMeta.navDrawerTitle}</Typography.H1>
        </Flex>

        {guideMeta.lastUpdated != null && (
          <Typography.Text type="secondary">{`Updated ${guideMeta.lastUpdated} UTC`}</Typography.Text>
        )}

        <GuideHeaderButtons>
          {guideMeta.translations != null && (
            <LanguageButton {...guideMeta.translations} />
          )}

          <Flex>
            <Button
              trackerId="get_help_on_discord"
              icon={<Icon name="Discord" />}
              type="primary"
              size="middle"
              href={settings.discordUrl}
            >
              Hunt and Trade on PokemonRNG
            </Button>
          </Flex>
        </GuideHeaderButtons>
      </Flex>

      {guideMeta.isRoughDraft && (
        <Alert
          type="warning"
          showIcon
          title="This is a rough draft!"
          description="Everything on this page is a work in progress!"
        />
      )}

      {children}

      <SmallScreenFab
        icon={<Icon name="ArrowUp" />}
        onClick={() => {
          track("Button clicked", { id: "scroll_to_top" });
          topRef.current?.scrollIntoView({ behavior: "smooth" });
        }}
      />
    </MainLayout>
  );
};
