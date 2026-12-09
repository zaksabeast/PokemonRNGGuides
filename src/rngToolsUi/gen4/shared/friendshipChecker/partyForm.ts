import { range } from "lodash-es";
import { z } from "zod";
import type { SelectOption } from "~/components/form";
import type { Facing, VerticalHeading } from "~/rngTools";
import { species } from "~/types/species";

export const facings = ["Left", "Right"] as const satisfies Facing[];
export const verticalHeadings = [
  "Up",
  "Down",
] as const satisfies VerticalHeading[];

export const partySlotKeys = [
  "slot1",
  "slot2",
  "slot3",
  "slot4",
  "slot5",
  "slot6",
] as const;

export const partySizeOptions: SelectOption<number>[] = range(
  1,
  partySlotKeys.length + 1,
).map((size) => ({ value: size, label: `${size}` }));

export const openingKeys = ["firstOpening", "secondOpening"] as const;

export type PartySlotKey = (typeof partySlotKeys)[number];
export type OpeningKey = (typeof openingKeys)[number];

const observationSchema = z.object({
  facing: z.enum(facings).nullable(),
  verticalHeading: z.enum(verticalHeadings).nullable(),
});

const partySlotSchema = z.object({
  species: z.enum(species).nullable(),
  firstOpening: observationSchema,
  secondOpening: observationSchema,
});

const requiredObservationSchema = z.object({
  facing: z.enum(facings, "Choose a direction"),
  verticalHeading: z.enum(verticalHeadings, "Choose a direction"),
});

const requiredPartySlotSchema = z.object({
  species: z.enum(species, "Choose a Pokémon"),
  firstOpening: requiredObservationSchema,
  secondOpening: requiredObservationSchema,
});

export const partyFieldsSchema = z.object({
  partySize: z.number().int().min(1).max(partySlotKeys.length),
  party: z.object({
    slot1: partySlotSchema,
    slot2: partySlotSchema,
    slot3: partySlotSchema,
    slot4: partySlotSchema,
    slot5: partySlotSchema,
    slot6: partySlotSchema,
  }),
});

export type PartyFormState = z.infer<typeof partyFieldsSchema>;
export type WithPartyFields<SearchOpts> = SearchOpts & PartyFormState;
export type PartySlot = PartyFormState["party"][PartySlotKey];
export type ObservedPartySlot = z.infer<typeof requiredPartySlotSchema>;

export const getShownSlotKeys = (partySize: number): PartySlotKey[] => {
  return partySlotKeys.slice(0, partySize);
};

export const parseShownSlots = ({
  partySize,
  party,
}: PartyFormState): ObservedPartySlot[] | null => {
  const shownSlots = getShownSlotKeys(partySize).map(
    (slotKey) => party[slotKey],
  );

  return z.array(requiredPartySlotSchema).safeParse(shownSlots).data ?? null;
};

const addIssuesForSlot = (
  ctx: z.RefinementCtx,
  slotKey: PartySlotKey,
  slot: PartySlot,
) => {
  const issues = requiredPartySlotSchema.safeParse(slot).error?.issues ?? [];

  issues.forEach((issue) => {
    ctx.addIssue({ ...issue, path: ["party", slotKey, ...issue.path] });
  });
};

const requireShownSlots = (
  { partySize, party }: PartyFormState,
  ctx: z.RefinementCtx,
) => {
  getShownSlotKeys(partySize).forEach((slotKey) => {
    addIssuesForSlot(ctx, slotKey, party[slotKey]);
  });
};

const partyFieldsValidator = partyFieldsSchema.superRefine(requireShownSlots);

/** Adds the party fields to a search form's schema, requiring answers for the shown slots only */
export const withPartyFields = <SearchOpts>(
  searchSchema: z.ZodType<SearchOpts>,
) => {
  return searchSchema.and(partyFieldsValidator);
};

const emptyObservation = { facing: null, verticalHeading: null };

const emptyPartySlot: PartySlot = {
  species: null,
  firstOpening: emptyObservation,
  secondOpening: emptyObservation,
};

export const partyInitialValues: PartyFormState = {
  partySize: 1,
  party: {
    slot1: emptyPartySlot,
    slot2: emptyPartySlot,
    slot3: emptyPartySlot,
    slot4: emptyPartySlot,
    slot5: emptyPartySlot,
    slot6: emptyPartySlot,
  },
};
