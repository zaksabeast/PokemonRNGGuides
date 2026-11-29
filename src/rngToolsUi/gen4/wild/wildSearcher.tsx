import { useAtomValue } from "jotai";
import { z } from "zod";
import type { ResultColumn } from "~/components";
import {
  FieldRow,
  FormNumberField,
  FormSection,
  FormSelectField,
  PkmFilter,
  ToolForm,
} from "~/components/form";
import {
  getPkmFilterInitialValues,
  pkmFilterFieldsToRustInput,
  pkmFilterSchema,
} from "~/components/form/pokemon/pkmFilterFields";
import { useWatch } from "~/hooks/form";
import { useActiveRouteTranslations } from "~/hooks/useActiveRoute";
import { useBatchedTool } from "~/hooks/useBatchedTool";
import { multiWorkerRngTools, type Static4State } from "~/rngTools";
import type { DpPt } from "~/types/games";
import { isFixedGender } from "~/types/gender";
import { chunkIvs } from "~/utils/chunkIvs";
import { locations } from "../encounters/wild/locations";
import { getLeadOptions, static4LeadSchema } from "../shared/leads";
import { gen4SetupAtom } from "../shared/state/setup";
import {
  getSpeciesSlots,
  getWildEncounters,
} from "../shared/wildEncounter/encounters";
import { WildEncounterFields } from "../shared/wildEncounter/fields";
import {
  initialEncounterModifiers,
  wildEncounterSchema,
} from "../shared/wildEncounter/schema";
import {
  getStatic4Columns,
  mapStatic4Result,
  type Static4Result,
  type Static4SearchOpts,
} from "../static/results";
import {
  Static4SearchFields,
  static4SearchSchema,
} from "../static/searchFields";
import { locationsWithoutSweetScent } from "./sweetScentBlockers";

const WILD_LOCATIONS = locations.filter(
  (location) =>
    !location.startsWith("Great Marsh") &&
    !locationsWithoutSweetScent.includes(location),
);

const Validator = z
  .object({
    tid: z.number().int().min(0).max(0xffff),
    sid: z.number().int().min(0).max(0xffff),
    lead: static4LeadSchema,
    offset: z.number().int().min(0),
    force_second: z.number().int().min(0).max(59).nullable(),
  })
  .extend(wildEncounterSchema.shape)
  .extend(static4SearchSchema.shape)
  .extend(pkmFilterSchema.shape);

type FormState = z.infer<typeof Validator>;

const initialValues: FormState = {
  tid: 0,
  sid: 0,
  lead: "None",
  location: "Route 201",
  species: "Starly",
  ...initialEncounterModifiers,
  year: 2000,
  min_delay: 800,
  max_delay: 810,
  min_advance: 0,
  max_advance: 100,
  offset: 0,
  force_second: null,
  ...getPkmFilterInitialValues(),
};

type FieldsProps = { game: DpPt | null };

const Fields = ({ game }: FieldsProps) => {
  const t = useActiveRouteTranslations();

  const { species } = useWatch({
    validationSchema: Validator,
    names: { species: true },
  });

  return (
    <>
      <FormSection title={t["Your game"]}>
        <FieldRow>
          <FormNumberField<FormState>
            name="tid"
            label={t["TID"]}
            numType="decimal"
          />
          <FormNumberField<FormState>
            name="sid"
            label={t["SID"]}
            numType="decimal"
          />
        </FieldRow>
        <FormSelectField<FormState>
          name="lead"
          label={t["Lead"]}
          options={getLeadOptions({
            method: "DpptWild",
            isFixedGender: species != null && isFixedGender(species),
          })}
        />
      </FormSection>

      <FormSection title="Encounter">
        <WildEncounterFields
          game={game}
          locations={WILD_LOCATIONS}
          locationLabel="Location"
        />
      </FormSection>

      <FormSection title={t["Search"]}>
        <Static4SearchFields />
      </FormSection>

      <FormSection title={t["Filters"]}>
        <PkmFilter<FormState> generation={4} species={species ?? undefined} />
      </FormSection>

      <FormSection title={t["Advanced"]}>
        <FormNumberField<FormState>
          name="offset"
          label={t["Offset"]}
          numType="decimal"
        />
        <FormNumberField<FormState>
          name="force_second"
          label={t["Force Second"]}
          numType="decimal"
        />
      </FormSection>
    </>
  );
};

const columns: ResultColumn<Static4Result>[] = [
  ...getStatic4Columns({
    isHgss: false,
    selectTrackerId: "select_gen4_wild",
  }),
  { title: "Slot", dataIndex: "encounter_slot" },
  { title: "Level", dataIndex: "level" },
];

const mapWildResult = (
  res: Static4State,
  opts: Static4SearchOpts,
): Static4Result => {
  const { level } = res.state;
  const encounter = { ...opts.encounter, minLevel: level, maxLevel: level };

  return mapStatic4Result(res, { ...opts, encounter });
};

export const Wild4Searcher = () => {
  const setup = useAtomValue(gen4SetupAtom);
  const game = setup.group === "dppt" ? setup.game : null;

  const {
    run: searchWildSeeds,
    data: results,
    progressPercent,
    cancel,
  } = useBatchedTool(multiWorkerRngTools.search_static4, {
    map: mapWildResult,
  });

  const onSubmit = async (opts: FormState) => {
    if (game == null) {
      return;
    }

    const encounterOpts = { ...opts, game };
    const encounter = getWildEncounters(encounterOpts).find(
      (enc) => enc.species === opts.species,
    );

    if (encounter == null) {
      return;
    }

    const baseOpts: Static4SearchOpts = {
      encounter: {
        ...encounter,
        method: "DpptWild",
        location: opts.location,
      },
      filter: pkmFilterFieldsToRustInput(opts),
      force_second: opts.force_second,
      max_advance: opts.max_advance,
      min_advance: opts.min_advance,
      max_delay: opts.max_delay,
      min_delay: opts.min_delay,
      offset: opts.offset,
      sid: opts.sid,
      species: opts.species,
      tid: opts.tid,
      year: opts.year,
      month: null,
      lead: opts.lead,
      encounter_slots: getSpeciesSlots(encounterOpts),
      method: "DpptWild",
      roamers: null,
    };

    const chunkedIvs = chunkIvs(opts.filter_min_ivs, opts.filter_max_ivs);
    const searchOpts = chunkedIvs.map(([minIvs, maxIvs]) => ({
      ...baseOpts,
      filter: {
        ...baseOpts.filter,
        min_ivs: minIvs,
        max_ivs: maxIvs,
      },
    }));

    await searchWildSeeds(searchOpts);
  };

  return (
    <ToolForm<FormState, Static4Result>
      columns={columns}
      results={results}
      initialValues={initialValues}
      validationSchema={Validator}
      onSubmit={onSubmit}
      rowKey="key"
      submitTrackerId="search_gen4_wild"
      allowCancel
      cancelTrackerId="cancel_gen4_wild"
      onCancel={cancel}
      progressPercent={progressPercent}
    >
      <Fields game={game} />
    </ToolForm>
  );
};
