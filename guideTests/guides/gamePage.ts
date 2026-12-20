import { expect } from "vitest";
import type { Route } from "~/routes/defs";
import { renderGuide } from "../utils/render";
import {
  getByLabel,
  getOnly,
  getText,
  readTextNodes,
  waitFor,
} from "../utils/dom";

export type SetupGuides = {
  setup: string | null;
  pokemonRngGuides: string[];
};

const SETUP_LABEL = "Method";
const POKEMON_RNG_HEADING = "Pokemon RNG";

const readFirstText = (element: Element) => {
  return readTextNodes(element)[0] ?? "";
};

const getSetupRadios = (root: ParentNode) => {
  const group = getByLabel(root, SETUP_LABEL);

  return [...group.querySelectorAll<HTMLInputElement>("input[type=radio]")];
};

// Each option shows its name before its alias, description, and guide count
const getSetupName = (radio: HTMLInputElement) => {
  const option = radio.closest("label");

  return option == null ? "" : readFirstText(option);
};

const getSetupRadio = (root: ParentNode, setup: string) => {
  const radios = getSetupRadios(root).filter(
    (radio) => getSetupName(radio) === setup,
  );

  return getOnly(radios, `setup named "${setup}"`);
};

const isSectionHeadedBy = (section: Element, heading: string) => {
  const headingElement = section.querySelector("h2");

  return headingElement != null && getText(headingElement) === heading;
};

const readGuideTitles = (root: ParentNode, heading: string) => {
  const sections = [...root.querySelectorAll("section")].filter((section) =>
    isSectionHeadedBy(section, heading),
  );

  return sections.flatMap((section) =>
    [...section.querySelectorAll("a")].map(readFirstText),
  );
};

export const openGamePage = async (route: Route) => {
  const container = renderGuide(route);
  await waitFor(() => getSetupRadios(container));

  const readSetupGuides = (): SetupGuides => {
    const checkedRadio = getSetupRadios(container).find(
      (radio) => radio.checked,
    );

    return {
      setup: checkedRadio == null ? null : getSetupName(checkedRadio),
      pokemonRngGuides: readGuideTitles(container, POKEMON_RNG_HEADING),
    };
  };

  return {
    readSetupGuides,

    pickSetup: (setup: string) => {
      getSetupRadio(container, setup).click();

      return waitFor(() => {
        const setupGuides = readSetupGuides();
        expect(setupGuides.setup).toBe(setup);

        return setupGuides;
      });
    },
  };
};
