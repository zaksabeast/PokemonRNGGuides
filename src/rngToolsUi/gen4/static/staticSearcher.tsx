import React from "react";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { map, sortBy } from "lodash-es";
import {
  FieldRow,
  FormNumberField,
  FormSection,
  FormCard,
  FormSelectField,
  PkmFilter,
  SelectField,
  ToolForm,
} from "~/components/form";
import { multiWorkerRngTools } from "~/rngTools";
import { z } from "zod";
import {
  getPkmFilterInitialValues,
  pkmFilterFieldsToRustInput,
  pkmFilterSchema,
} from "~/components/form/pokemon/pkmFilterFields";
import { SpeciesOptionIcon } from "~/components/form/pokemon/speciesOptionIcon";
import { gen4SetupAtom, setGen4RoamersAtom } from "../shared/state/setup";
import { useBatchedTool } from "~/hooks/useBatchedTool";
import { formatSpeciesLabel } from "~/types";
import { chunkIvs } from "~/utils/chunkIvs";
import { MonthSchema, monthToRustFilter } from "~/utils/time";
import { Gen4GameVersion } from "~/types/games";
import { EncountersByGame as StaticEncountersByGame } from "../encounters/static";
import { EncountersByGame as HoneyEncountersByGame } from "../encounters/honey";
import { getSlotPerLevel, type Encounter } from "../encounters/encounter";
import { useField, useWatch } from "~/hooks/form";
import { useActiveRouteTranslations } from "~/hooks/useActiveRoute";
import {
  getStatic4Columns,
  mapStatic4Result,
  type Static4Result,
  type Static4SearchOpts,
} from "./results";
import { Static4SearchFields, static4SearchSchema } from "./searchFields";
import { static4LeadSchema, getLeadOptions } from "../shared/leads";
import { static4SavedAtom, static4SelectedEncounterIdAtom } from "./state";
import { Alert, Flex } from "~/components";
import {
  getHgssStaticPreviousRoute,
  getStatic4EncounterLocation,
} from "../encounters/hgssStaticLocations";

const Validator = z
  .object({
    tid: z.number().int().min(0).max(0xffff),
    sid: z.number().int().min(0).max(0xffff),
    encounter_id: z
      .string()
      .refine((val) => val.length > 0, { message: "Encounter is required" }),
    offset: z.number().int().min(0),
    month: MonthSchema,
    lead: static4LeadSchema,
    force_second: z.number().int().min(0).max(59).nullable(),
  })
  .extend(static4SearchSchema.shape)
  .extend(pkmFilterSchema.shape);

type FormState = z.infer<typeof Validator>;

const dpptInitialValues: FormState = {
  tid: 0,
  sid: 0,
  year: 2000,
  month: "Any",
  encounter_id: "",
  min_delay: 800,
  max_delay: 810,
  min_advance: 0,
  max_advance: 100,
  offset: 0,
  force_second: null,
  lead: "None",
  ...getPkmFilterInitialValues(),
};

const hgssInitialValues: FormState = {
  ...dpptInitialValues,
  min_advance: 15,
};

type OffsetFieldProps = { game: Gen4GameVersion; encounter: Encounter | null };

const OffsetField = ({ game, encounter }: OffsetFieldProps) => {
  const t = useActiveRouteTranslations();
  const [, , { setValue }] = useField<FormState["offset"]>("offset");

  React.useEffect(() => {
    const offset = encounter?.offset ?? 0;
    setValue(offset);
  }, [setValue, game, encounter]);

  return (
    <FormNumberField<FormState>
      name="offset"
      label={t["Offset"]}
      numType="decimal"
    />
  );
};

const getEncounterOptions = (encounters: Record<string, Encounter>) =>
  sortBy(
    map(encounters, (enc, id) => ({
      label: enc.label ?? formatSpeciesLabel(enc.species),
      value: id,
      icon: <SpeciesOptionIcon species={enc.species} />,
    })),
    (enc) => enc.label,
  );

/** Picks the static encounter before the searcher, so the player can go there first */
export const Static4EncounterPicker = () => {
  const t = useActiveRouteTranslations();
  const { game } = useAtomValue(gen4SetupAtom);
  const [selectedEncounterId, setSelectedEncounterId] = useAtom(
    static4SelectedEncounterIdAtom,
  );
  const encounters: Record<string, Encounter> = StaticEncountersByGame[game];
  const value =
    selectedEncounterId != null && selectedEncounterId in encounters
      ? selectedEncounterId
      : null;
  const location = getStatic4EncounterLocation(game, value);

  return (
    <FormCard>
      <SelectField<string | null>
        label={t["Species"]}
        value={value}
        options={getEncounterOptions(encounters)}
        onChange={setSelectedEncounterId}
        helperText={location == null ? undefined : `Go to ${location}`}
      />
    </FormCard>
  );
};

type FieldsProps = {
  game: Gen4GameVersion;
  encountersByGame: Record<Gen4GameVersion, Record<string, Encounter>>;
};

const Fields = ({ game, encountersByGame }: FieldsProps) => {
  const t = useActiveRouteTranslations();
  const { encounter_id } = useWatch({
    validationSchema: Validator,
    names: { encounter_id: true },
  });
  const encounters = encountersByGame[game];
  const encounter = encounter_id == null ? null : encounters[encounter_id];
  const [selectedEncounterId, setSelectedEncounterId] = useAtom(
    static4SelectedEncounterIdAtom,
  );
  const [, , { setValue: setEncounterId }] =
    useField<FormState["encounter_id"]>("encounter_id");
  const location = getStatic4EncounterLocation(game, encounter_id);

  // Keep the species in sync with the picker at the top of the guide
  React.useEffect(() => {
    if (selectedEncounterId != null && selectedEncounterId in encounters) {
      setEncounterId(selectedEncounterId);
    }
  }, [selectedEncounterId, encounters, setEncounterId]);

  React.useEffect(() => {
    if (encounter_id != null && encounter_id !== "") {
      setSelectedEncounterId(encounter_id);
    }
  }, [encounter_id, setSelectedEncounterId]);

  // The previous location is fixed by where the target is
  const setRoamers = useSetAtom(setGen4RoamersAtom);
  React.useEffect(() => {
    setRoamers({
      player_previous_route: getHgssStaticPreviousRoute(game, encounter_id),
    });
  }, [game, encounter_id, setRoamers]);

  const encounterOptions = getEncounterOptions(encounters);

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
          name="encounter_id"
          label={t["Species"]}
          options={encounterOptions}
          helperText={location == null ? undefined : `Go to ${location}`}
        />
        <FormSelectField<FormState>
          name="lead"
          label={t["Lead"]}
          options={getLeadOptions(encounter)}
        />
      </FormSection>

      <FormSection title={t["Search"]}>
        <Static4SearchFields />
      </FormSection>

      <FormSection title={t["Filters"]}>
        <PkmFilter<FormState> generation={4} species={encounter?.species} />
      </FormSection>

      <FormSection title={t["Advanced"]}>
        <OffsetField game={game} encounter={encounter} />
        <FormNumberField<FormState>
          name="force_second"
          label={t["Force Second"]}
          numType="decimal"
        />
      </FormSection>
    </>
  );
};

type Static4SearcherProps = {
  honey?: boolean;
  /** Keeps search disabled until the user confirms they saved their game */
  requireSaved?: boolean;
};

export const Static4Searcher = ({
  honey = false,
  requireSaved = false,
}: Static4SearcherProps) => {
  const setup = useAtomValue(gen4SetupAtom);
  const saved = useAtomValue(static4SavedAtom);
  const waitingForSave = requireSaved && !saved;
  const { game } = setup;
  const isHgss = setup.group === "hgss";

  const encountersByGame = honey
    ? HoneyEncountersByGame
    : StaticEncountersByGame;

  const {
    run: searchStaticSeeds,
    data: results,
    progressPercent,
    cancel,
  } = useBatchedTool(multiWorkerRngTools.search_static4, {
    map: mapStatic4Result,
  });

  const onSubmit = async (opts: FormState) => {
    const encounters: Record<string, Encounter> = encountersByGame[game];
    const encounter = encounters[opts.encounter_id];

    if (encounter == null) {
      return;
    }

    const baseOpts: Static4SearchOpts = {
      encounter,
      filter: pkmFilterFieldsToRustInput(opts),
      force_second: opts.force_second,
      max_advance: opts.max_advance,
      min_advance: opts.min_advance,
      max_delay: opts.max_delay,
      min_delay: opts.min_delay,
      offset: opts.offset,
      sid: opts.sid,
      species: encounter.species,
      tid: opts.tid,
      year: opts.year,
      month: monthToRustFilter(opts.month),
      lead: opts.lead,
      encounter_slots: getSlotPerLevel(encounter),
      method: encounter.method,
      roamers: setup.group === "hgss" ? setup.roamers : null,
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

    await searchStaticSeeds(searchOpts);
  };

  const form = (
    <ToolForm<FormState, Static4Result>
      columns={getStatic4Columns({
        isHgss,
        selectTrackerId: "select_gen4_static",
      })}
      results={results}
      initialValues={isHgss ? hgssInitialValues : dpptInitialValues}
      validationSchema={Validator}
      onSubmit={onSubmit}
      rowKey="key"
      submitTrackerId="search_gen4_static"
      allowCancel
      cancelTrackerId="cancel_gen4_static"
      onCancel={cancel}
      progressPercent={progressPercent}
      disableGenerate={waitingForSave}
    >
      <Fields game={game} encountersByGame={encountersByGame} />
    </ToolForm>
  );

  if (!requireSaved) {
    return form;
  }

  return (
    <Flex vertical gap={16}>
      {waitingForSave && (
        <Alert
          type="warning"
          showIcon
          title="Save your game first"
          description="Search unlocks once you check that you saved your game in the step above."
        />
      )}
      {form}
    </Flex>
  );
};
