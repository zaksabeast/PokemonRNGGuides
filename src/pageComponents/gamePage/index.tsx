import React from "react";
import styled from "@emotion/styled";
import { track } from "~/analytics";
import {
  getGuide,
  getGuidesBySectionForSlug,
  getOtherGuideSetup,
  type GameGuideRow,
  type GuideSetup,
  type GuidesBySection,
} from "~/guides";
import { useActiveRoute } from "~/hooks/useActiveRoute";
import { isRngGuideSection, rngGuideSections } from "~/guideSections";
import {
  sectionDisplayOrder,
  getSectionLabel,
  type PageSection,
} from "./utils";
import { SetupPicker } from "./setupPicker";
import { GuideSection } from "./guideList";

const PageContent = styled.div(({ theme }) => ({
  display: "flex",
  flexDirection: "column",
  gap: 32,
  color: theme.token.colorText,
  [theme.containerQueries.mobile]: {
    gap: 24,
  },
}));

const getRngGuides = (guidesBySection: GuidesBySection, setup: GuideSetup) => {
  return rngGuideSections.flatMap((section) => guidesBySection[section][setup]);
};

type SectionGuides = {
  guides: GameGuideRow[];
  otherSetupOnlyGuides: GameGuideRow[];
};

const getSectionGuides = (
  guidesBySection: GuidesBySection,
  section: PageSection,
  setup: GuideSetup,
): SectionGuides => {
  if (!isRngGuideSection(section)) {
    return { guides: guidesBySection[section], otherSetupOnlyGuides: [] };
  }

  const otherSetupGuides = guidesBySection[section][getOtherGuideSetup(setup)];

  return {
    guides: guidesBySection[section][setup],
    otherSetupOnlyGuides: otherSetupGuides.filter(
      (guide) => guide.otherSetupLink == null,
    ),
  };
};

type GameGuidesProps = {
  guidesBySection: GuidesBySection;
};

const GameGuides = ({ guidesBySection }: GameGuidesProps) => {
  const counts: Record<GuideSetup, number> = {
    retail: getRngGuides(guidesBySection, "retail").length,
    "cfw-emu": getRngGuides(guidesBySection, "cfw-emu").length,
  };
  const [setup, setSetup] = React.useState<GuideSetup>(
    counts.retail > 0 ? "retail" : "cfw-emu",
  );

  const pickSetup = (nextSetup: GuideSetup) => {
    track("Button clicked", { id: `game-page-setup-${nextSetup}` });
    setSetup(nextSetup);
  };

  return (
    <>
      {counts.retail + counts["cfw-emu"] > 0 && (
        <SetupPicker value={setup} guideCounts={counts} onChange={pickSetup} />
      )}

      {sectionDisplayOrder.map((section) => (
        <GuideSection
          key={section}
          title={getSectionLabel(section)}
          {...getSectionGuides(guidesBySection, section, setup)}
          setup={setup}
          isSetupSpecific={isRngGuideSection(section)}
        />
      ))}
    </>
  );
};

export const GamePageComponent = () => {
  const route = useActiveRoute();
  const { meta } = getGuide(route);

  return (
    <PageContent>
      {/* Every game page shares this component, so the key resets the setup between games */}
      <GameGuides
        key={meta.slug}
        guidesBySection={getGuidesBySectionForSlug(meta.slug)}
      />
    </PageContent>
  );
};
