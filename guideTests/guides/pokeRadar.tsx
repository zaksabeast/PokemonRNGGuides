import { renderToStaticMarkup } from "react-dom/server";
import type { IconType } from "react-icons";
import { MdCheck, MdClose } from "react-icons/md";
import { IoSparkles } from "react-icons/io5";
import { PiPersonSimpleWalkBold } from "react-icons/pi";
import { expect } from "vitest";
import { sortBy } from "lodash-es";
import { renderGuide } from "../utils/render";
import {
  closestAncestor,
  getButton,
  getByLabel,
  getInputByFieldText,
  getOnly,
  getSelectByLabel,
  getShownOptionLabel,
  getStep,
  isShown,
  readTable,
  selectOption,
  typeInto,
  waitFor,
  waitForSearchResults,
  type TableRow,
} from "../utils/dom";
import { createGoToStep } from "../utils/stepper";
import { typeIvFilter, type IvFilterInputs } from "./pokemonFilter";

export type PatchGridInputs = {
  initialSeed: string;
  advance: string;
  chainCount: string;
  battleResult: string;
  shakeType: string;
};

export type ShinyPatchSearch = {
  route: string;
  species: string;
  tid: string;
  sid: string;
  minDelay: string;
  maxDelay: string;
  minSpreadAdvance: string;
  maxSpreadAdvance: string;
  minPatchAdvance: string;
  maxPatchAdvance: string;
  chain: string;
  ivFilter: IvFilterInputs;
};

export type ShinyPatch = {
  seed: string;
  patchAdvance: number;
};

const STEPS = {
  preparations: 0,
  targetSearcher: 1,
  chainStarter: 2,
  shinyPatch: 3,
};

const toShinyPatch = ({ cells }: TableRow): ShinyPatch => ({
  seed: cells.Seed,
  patchAdvance: Number(cells["Patch Advance"]),
});

const GRID_SIZE = 9;

const EMPTY_TILE = ".";

const PLAYER_TILE = "@";

const PATCH_ICONS = [
  { tile: "S", Icon: IoSparkles },
  { tile: "+", Icon: MdCheck },
  { tile: "x", Icon: MdClose },
];

const readIconMarkup = (Icon: IconType) => {
  const container = document.createElement("div");
  container.innerHTML = renderToStaticMarkup(<Icon />);

  return container.querySelector("svg")?.innerHTML ?? "";
};

const hasPatchTile = (grid: string[]) => {
  return PATCH_ICONS.some(({ tile }) => grid.join("").includes(tile));
};

const isGridOfSize = (element: Element) => {
  const rows = [...element.children];

  return (
    rows.length === GRID_SIZE &&
    rows.every((row) => row.children.length === GRID_SIZE)
  );
};

const getPatchGrid = (root: ParentNode, playerIconMarkup: string) => {
  const playerIcon = [...root.querySelectorAll("svg")].find(
    (svg) => svg.innerHTML === playerIconMarkup,
  );

  const grid =
    playerIcon == null ? null : closestAncestor(playerIcon, isGridOfSize);

  if (grid == null) {
    throw new Error("Patch grid isn't rendered");
  }

  return grid;
};

export const openPokeRadarGuide = async () => {
  const container = renderGuide("/dppt-pokeradar-rng/");
  const shinyPatch = await waitFor(() => {
    const step = getStep(container, STEPS.shinyPatch);
    getButton(step, "Calculate");

    return step;
  });

  const preparations = getStep(container, STEPS.preparations);
  const targetSearcher = getStep(container, STEPS.targetSearcher);
  const chainStarter = getStep(container, STEPS.chainStarter);
  const goToStep = createGoToStep(container, [
    preparations,
    targetSearcher,
    chainStarter,
    shinyPatch,
  ]);

  const playerIconMarkup = readIconMarkup(PiPersonSimpleWalkBold);
  const tilesByIconMarkup = new Map([
    [playerIconMarkup, PLAYER_TILE],
    ...PATCH_ICONS.map(
      ({ tile, Icon }) => [readIconMarkup(Icon), tile] as const,
    ),
  ]);

  const readTile = (cell: Element) => {
    const icon = cell.querySelector("svg");
    if (icon == null) {
      return EMPTY_TILE;
    }

    return tilesByIconMarkup.get(icon.innerHTML) ?? "?";
  };

  const readGrid = () => {
    const grid = getPatchGrid(shinyPatch, playerIconMarkup);

    return [...grid.children].map((row) =>
      [...row.children].map(readTile).join(""),
    );
  };

  const shakeTypeSelect = () => getSelectByLabel(shinyPatch, "Shake Type");

  const getShinyPatchRow = ({ seed, patchAdvance }: ShinyPatch) => {
    const rows = readTable(targetSearcher).filter(
      ({ cells }) =>
        cells.Seed === seed && cells["Patch Advance"] === `${patchAdvance}`,
    );

    return getOnly(rows, `shiny patch for seed ${seed}`);
  };

  const readChainStarterAdvances = () => {
    return readTable(chainStarter).map(({ cells }) => Number(cells.Advance));
  };

  return {
    readGrid,

    /** Results come back in the order the search workers finish, so they're sorted */
    searchShinyPatches: async (
      inputs: ShinyPatchSearch,
    ): Promise<ShinyPatch[]> => {
      const numberFields = [
        { label: "TID", value: inputs.tid },
        { label: "SID", value: inputs.sid },
        { label: "Min Delay", value: inputs.minDelay },
        { label: "Max Delay", value: inputs.maxDelay },
        { label: "Min Spread Advance", value: inputs.minSpreadAdvance },
        { label: "Max Spread Advance", value: inputs.maxSpreadAdvance },
        { label: "Min Patch Advance", value: inputs.minPatchAdvance },
        { label: "Max Patch Advance", value: inputs.maxPatchAdvance },
        { label: "Chain", value: inputs.chain },
      ];

      await goToStep(STEPS.targetSearcher);
      await selectOption(
        getSelectByLabel(targetSearcher, "Route"),
        inputs.route,
      );
      await selectOption(
        getSelectByLabel(targetSearcher, "Species"),
        inputs.species,
      );

      for (const { label, value } of numberFields) {
        typeInto(getByLabel(targetSearcher, label), value);
      }

      typeIvFilter(targetSearcher, inputs.ivFilter);

      getButton(targetSearcher, "Generate").click();
      const rows = await waitForSearchResults(targetSearcher);

      return sortBy(rows.map(toShinyPatch), ["seed", "patchAdvance"]);
    },

    selectShinyPatch: async (patch: ShinyPatch) => {
      getButton(getShinyPatchRow(patch).element, "Select").click();
      await waitFor(() => expect(isShown(chainStarter)).toBe(true));
    },

    chainStarterAdvances: async (maxAdvance: string): Promise<number[]> => {
      typeInto(getByLabel(chainStarter, "Max Advance"), maxAdvance);
      getButton(chainStarter, "Generate").click();

      return waitFor(() => {
        const advances = readChainStarterAdvances();
        expect(advances).not.toEqual([]);

        return advances;
      });
    },

    selectedShakeType: () => getShownOptionLabel(shakeTypeSelect()),

    calculate: async (inputs: PatchGridInputs) => {
      const numberFields = [
        { label: "Initial Seed", value: inputs.initialSeed },
        { label: "Advance", value: inputs.advance },
        { label: "Chain Count", value: inputs.chainCount },
      ];

      for (const { label, value } of numberFields) {
        typeInto(getInputByFieldText(shinyPatch, label), value);
      }

      await selectOption(
        getSelectByLabel(shinyPatch, "Battle Result"),
        inputs.battleResult,
      );
      await selectOption(shakeTypeSelect(), inputs.shakeType);

      getButton(shinyPatch, "Calculate").click();

      return waitFor(() => {
        const grid = readGrid();
        expect(hasPatchTile(grid)).toBe(true);

        return grid;
      });
    },
  };
};
