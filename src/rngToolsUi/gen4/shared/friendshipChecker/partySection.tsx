import {
  FieldRow,
  FormRadioField,
  FormSection,
  FormSelectField,
  type RadioOption,
  type SelectOption,
} from "~/components/form";
import {
  getGen4Species,
  toSpeciesOptions,
} from "~/components/form/pokemon/speciesOptions";
import { PokemonName } from "~/components/pokemonName";
import { useWatch } from "~/hooks/form";
import { useActiveRouteTranslations } from "~/hooks/useActiveRoute";
import type { Facing, Species, VerticalHeading } from "~/rngTools";
import type { Translations } from "~/translations";
import {
  facings,
  getShownSlotKeys,
  type OpeningKey,
  partyFieldsSchema,
  type PartyFormState,
  partyInitialValues,
  partySizeOptions,
  type PartySlotKey,
  verticalHeadings,
} from "./partyForm";

type ShownSlot = {
  slotKey: PartySlotKey;
  species: Species | null;
};

const getSpeciesOptions = (t: Translations): SelectOption<Species | null>[] => {
  return [
    { value: null, label: t["Choose a Pokémon"], muted: true },
    ...toSpeciesOptions(getGen4Species().byName),
  ];
};

const getDirectionOptions = <Direction extends Facing | VerticalHeading>(
  directions: readonly Direction[],
  t: Translations,
): RadioOption<Direction | null>[] => {
  return directions.map((direction) => ({
    value: direction,
    label: t[direction],
  }));
};

const getSlotNumberLabel = (t: Translations, slotIndex: number) => {
  return `${t.Pokémon} ${slotIndex + 1}`;
};

const useShownSlots = (): ShownSlot[] => {
  const { partySize, party } = useWatch({
    names: { partySize: true, party: true },
    validationSchema: partyFieldsSchema,
  });

  const shownSlotKeys = getShownSlotKeys(
    partySize ?? partyInitialValues.partySize,
  );

  return shownSlotKeys.map((slotKey) => ({
    slotKey,
    species: party?.[slotKey].species ?? null,
  }));
};

type PartyFieldsProps = {
  isPartySizeLocked: boolean;
};

export const PartyFields = ({ isPartySizeLocked }: PartyFieldsProps) => {
  const t = useActiveRouteTranslations();

  const shownSlots = useShownSlots();

  const speciesOptions = getSpeciesOptions(t);

  return (
    <FormSection>
      <FieldRow>
        <FormSelectField<PartyFormState>
          name="partySize"
          label={t["Party size (no Eggs)"]}
          options={partySizeOptions}
          disabled={isPartySizeLocked}
        />
      </FieldRow>
      <FieldRow>
        {shownSlots.map(({ slotKey }, slotIndex) => (
          <FormSelectField<PartyFormState>
            key={slotKey}
            name={`party.${slotKey}.species`}
            label={getSlotNumberLabel(t, slotIndex)}
            options={speciesOptions}
          />
        ))}
      </FieldRow>
    </FormSection>
  );
};

type SlotTitleProps = {
  species: Species | null;
  slotIndex: number;
};

const SlotTitle = ({ species, slotIndex }: SlotTitleProps) => {
  const t = useActiveRouteTranslations();

  if (species == null) {
    return getSlotNumberLabel(t, slotIndex);
  }

  return <PokemonName species={species} />;
};

type OpeningFieldsProps = {
  openingKey: OpeningKey;
};

export const OpeningFields = ({ openingKey }: OpeningFieldsProps) => {
  const t = useActiveRouteTranslations();

  const shownSlots = useShownSlots();

  const facingOptions = getDirectionOptions(facings, t);
  const verticalHeadingOptions = getDirectionOptions(verticalHeadings, t);

  return shownSlots.map(({ slotKey, species }, slotIndex) => (
    <FormSection
      key={slotKey}
      title={<SlotTitle species={species} slotIndex={slotIndex} />}
    >
      <FieldRow>
        <FormRadioField<PartyFormState>
          name={`party.${slotKey}.${openingKey}.facing`}
          label={t.Facing}
          cellSize="word"
          options={facingOptions}
        />
        <FormRadioField<PartyFormState>
          name={`party.${slotKey}.${openingKey}.verticalHeading`}
          label={t.Moving}
          cellSize="word"
          options={verticalHeadingOptions}
        />
      </FieldRow>
    </FormSection>
  ));
};
