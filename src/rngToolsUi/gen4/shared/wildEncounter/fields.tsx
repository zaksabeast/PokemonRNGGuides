import { sortBy, uniq } from "lodash-es";
import { FieldRow, FormSelectField, FormSwitchField } from "~/components/form";
import { FormSpeciesField } from "~/components/form/pokemon/speciesField";
import { getGen4Species } from "~/components/form/pokemon/speciesOptions";
import { useWatch } from "~/hooks/form";
import { useActiveRouteTranslations } from "~/hooks/useActiveRoute";
import { type DpPt, Gen3GameVersions } from "~/types/games";
import { toOptions } from "~/utils/options";
import type { Encounter } from "~/rngToolsUi/gen4/encounters/encounter";
import type { Location } from "~/rngToolsUi/gen4/encounters/wild/locations";
import { TROPHY_GARDEN, TROPHY_GARDEN_DP, TROPHY_GARDEN_PT } from "./constants";
import { getWildEncounters } from "./encounters";
import {
  initialEncounterModifiers,
  type WildEncounterFormState,
  wildEncounterSchema,
} from "./schema";

type Game = DpPt | null | undefined;

export const useWildEncounters = (game: Game): Encounter[] => {
  const { location, swarmActive, ...modifiers } = useWatch({
    validationSchema: wildEncounterSchema,
    names: {
      location: true,
      swarmActive: true,
      dualSlotGame: true,
      shouldReplaceTrophyGarden: true,
      newestTrophyGardenSpecies: true,
      olderTrophyGardenSpecies: true,
    },
  });

  if (game == null || location == null || swarmActive == null) {
    return [];
  }

  return getWildEncounters({
    game,
    location,
    swarmActive,
    dualSlotGame: modifiers.dualSlotGame ?? null,
    shouldReplaceTrophyGarden: modifiers.shouldReplaceTrophyGarden ?? false,
    newestTrophyGardenSpecies:
      modifiers.newestTrophyGardenSpecies ??
      initialEncounterModifiers.newestTrophyGardenSpecies,
    olderTrophyGardenSpecies:
      modifiers.olderTrophyGardenSpecies ??
      initialEncounterModifiers.olderTrophyGardenSpecies,
  });
};

type TrophyGardenFieldsProps = { game: Game };

const TrophyGardenFields = ({ game }: TrophyGardenFieldsProps) => {
  const { shouldReplaceTrophyGarden } = useWatch({
    validationSchema: wildEncounterSchema,
    names: { shouldReplaceTrophyGarden: true },
  });

  const trophyGardenSpecies = getGen4Species().byFilteredName(
    game === "Platinum" ? TROPHY_GARDEN_PT : TROPHY_GARDEN_DP,
  );

  return (
    <>
      <FormSwitchField<WildEncounterFormState>
        name="shouldReplaceTrophyGarden"
        label="Replace?"
      />
      {shouldReplaceTrophyGarden && (
        <FieldRow>
          <FormSpeciesField<WildEncounterFormState>
            name="newestTrophyGardenSpecies"
            label="Newest Pokémon (slot 6)"
            species={trophyGardenSpecies}
          />
          <FormSpeciesField<WildEncounterFormState>
            name="olderTrophyGardenSpecies"
            label="Older Pokémon (slot 7)"
            species={trophyGardenSpecies}
          />
        </FieldRow>
      )}
    </>
  );
};

type WildEncounterFieldsProps = {
  game: Game;
  locations: readonly Location[];
  locationLabel: string;
};

export const WildEncounterFields = ({
  game,
  locations,
  locationLabel,
}: WildEncounterFieldsProps) => {
  const t = useActiveRouteTranslations();

  const { location } = useWatch({
    validationSchema: wildEncounterSchema,
    names: { location: true },
  });

  const encounters = useWildEncounters(game);

  const encounterSpecies = uniq(encounters.map(({ species }) => species));

  return (
    <>
      <FormSelectField<WildEncounterFormState>
        name="location"
        label={locationLabel}
        options={sortBy(toOptions(locations), (opt) => opt.label)}
      />
      {location === TROPHY_GARDEN && <TrophyGardenFields game={game} />}
      <FormSwitchField<WildEncounterFormState>
        name="swarmActive"
        label="Swarm"
        tooltip={{
          title: "Swarm",
          description:
            "Each day, a swarm makes a different Pokémon common in one location. Turn this on if today's swarm is at your location. After getting the National Pokédex, talk to Dawn or Lucas's little sister in Sandgem Town to find the swarm.",
        }}
      />
      <FormSelectField<WildEncounterFormState>
        name="dualSlotGame"
        label="Dual Slot Game"
        tooltip={{
          title: "Dual Slot Game",
          description:
            "The GBA game inserted in your DS. It only changes wild Pokémon after you get the National Pokédex.",
        }}
        options={[
          { label: t["None"], value: null },
          ...toOptions(Gen3GameVersions),
        ]}
      />
      <FormSpeciesField<WildEncounterFormState>
        name="species"
        label={t["Species"]}
        species={encounterSpecies}
      />
    </>
  );
};
