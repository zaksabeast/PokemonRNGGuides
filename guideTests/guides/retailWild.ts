import { expect } from "vitest";
import { renderGuide } from "../utils/render";
import {
  getButton,
  getByLabel,
  getInputValue,
  getOnly,
  getSelectByLabel,
  getStep,
  getText,
  isShown,
  readSelectOptionLabels,
  selectOption,
  typeInto,
  waitFor,
  waitForSearchResults,
  type TableRow,
} from "../utils/dom";
import { createGoToStep } from "../utils/stepper";
import {
  toIvs,
  typeIvFilter,
  type IvFilterInputs,
  type Stats,
} from "./pokemonFilter";

export type WildSearch = {
  location: string;
  species: string;
  delay: string;
  maxAdvance: string;
  ivFilter: IvFilterInputs;
};

export type WildResult = {
  nature: string;
  ability: string;
  gender: string;
  ivs: Stats;
  lead: string;
  pid: string;
  advance: string;
  delay: string;
  seed: string;
  slot: string;
  level: string;
};

const STEPS = {
  setUp: 0,
  pickPokemon: 1,
  hitSeed: 2,
  getPokemon: 3,
};

const toWildResult = ({ cells }: TableRow): WildResult => ({
  nature: cells.Nature,
  ability: cells.Ability,
  gender: cells.Gender,
  ivs: toIvs(cells),
  lead: cells.Lead,
  pid: cells.PID,
  advance: cells.Advance,
  delay: cells.Delay,
  seed: cells.Seed,
  slot: cells.Slot,
  level: cells.Level,
});

export const openRetailWildGuide = async () => {
  const container = renderGuide("/retail-dppt-wild/");
  const setUp = await waitFor(() => getStep(container, STEPS.setUp));
  const pickPokemon = getStep(container, STEPS.pickPokemon);
  const hitSeed = getStep(container, STEPS.hitSeed);
  const getPokemon = getStep(container, STEPS.getPokemon);
  const goToStep = createGoToStep(container, [
    setUp,
    pickPokemon,
    hitSeed,
    getPokemon,
  ]);

  const search = async (inputs: WildSearch): Promise<TableRow[]> => {
    await goToStep(STEPS.pickPokemon);
    await selectOption(
      getSelectByLabel(pickPokemon, "Location"),
      inputs.location,
    );
    await selectOption(
      getSelectByLabel(pickPokemon, "Species"),
      inputs.species,
    );
    typeInto(getByLabel(pickPokemon, "Min Delay"), inputs.delay);
    typeInto(getByLabel(pickPokemon, "Max Delay"), inputs.delay);
    typeInto(getByLabel(pickPokemon, "Max Advance"), inputs.maxAdvance);
    typeIvFilter(pickPokemon, inputs.ivFilter);

    getButton(pickPokemon, "Generate").click();

    return waitForSearchResults(pickPokemon);
  };

  return {
    selectGame: async (game: string) => {
      await goToStep(STEPS.setUp);
      await selectOption(getSelectByLabel(setUp, "Game"), game);
    },

    locationOptions: async (): Promise<string[]> => {
      await goToStep(STEPS.pickPokemon);

      return readSelectOptionLabels(getSelectByLabel(pickPokemon, "Location"));
    },

    searchPokemon: async (inputs: WildSearch): Promise<WildResult[]> => {
      const rows = await search(inputs);

      return rows.map(toWildResult);
    },

    selectOnlySearchResult: async (inputs: WildSearch) => {
      const rows = await search(inputs);
      const row = getOnly(rows, "search result");

      getButton(row.element, "Select").click();
      await waitFor(() => expect(isShown(hitSeed)).toBe(true));
    },

    targetAdvance: async (): Promise<string> => {
      await goToStep(STEPS.getPokemon);

      return getInputValue(getByLabel(getPokemon, "Target Advance"));
    },

    waitForHitSeedText: (text: string) => {
      return waitFor(() => expect(getText(hitSeed)).toContain(text));
    },

    hitSeedText: () => getText(hitSeed),
  };
};
