import { useAtomValue } from "jotai";
import { getStatic4EncounterLocation } from "../encounters/hgssStaticLocations";
import { gen4SetupAtom } from "../shared/state/setup";
import { static4SelectedEncounterIdAtom } from "./state";

/** Where the Pokémon picked in the static searcher is, for guide text */
export const Static4EncounterLocation = () => {
  const { game } = useAtomValue(gen4SetupAtom);
  const encounterId = useAtomValue(static4SelectedEncounterIdAtom);
  const location = getStatic4EncounterLocation(game, encounterId);

  if (location == null) {
    return <>the Pokémon you pick in the tool below</>;
  }

  return <strong>{location}</strong>;
};
