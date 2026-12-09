import { pokemonIconColumns } from "~/utils/pokemonIconManifest";

type PokemonIconGridPosition = {
  column: number;
  row: number;
};

export const getPokemonIconGridPosition = (
  index: number,
): PokemonIconGridPosition => ({
  column: index % pokemonIconColumns,
  row: Math.floor(index / pokemonIconColumns),
});
