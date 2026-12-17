import { Button, ResultColumn, ShinyIcon } from "~/components";
import {
  FieldRow,
  FormNumberField,
  FormSection,
  FormSelectField,
  PkmFilter,
  ToolForm,
} from "~/components/form";
import {
  multiWorkerRngTools,
  Static4State,
  SearchStatic4Opts,
  Species,
} from "~/rngTools";
import { z } from "zod";
import {
  getPkmFilterInitialValues,
  pkmFilterSchema,
  pkmFilterFieldsToRustInput,
} from "~/components/form/pokemon/pkmFilterFields";
import {
  flattenIvs,
  FlattenIvs,
  getIvColumns,
} from "~/rngToolsUi/shared/ivColumns";
import { FormSpeciesField } from "~/components/form/pokemon/speciesField";
import { useCurrentStep } from "~/components/stepper/state";
import { match } from "ts-pattern";
import { dpptStarters, hgssStarters, allStarters } from "./state";
import { gen4SetupAtom } from "../shared/state/setup";
import { selectGen4TargetAtom } from "../shared/state/target";
import { Gen4GameVersion } from "~/types/games";
import { useBatchedTool } from "~/hooks/useBatchedTool";
import { chunkIvs } from "~/utils/chunkIvs";
import { RustOption } from "~/types";
import { useActiveRouteTranslations } from "~/hooks/useActiveRoute";
import { Translations } from "~/translations";
import { MONTHS, MonthSchema, monthToRustFilter } from "~/utils/time";
import { useWatch } from "~/hooks/form";
import { useAtomValue, useSetAtom } from "jotai";

type Result = FlattenIvs<
  Static4State["state"] & {
    species: Species;
    seed_time: Static4State["seed_time"];
    key: string;
    second: number;
    seed: number;
    delay: number;
  }
>;

type SelectButtonProps = {
  target: Result;
};

const SelectButton = ({ target }: SelectButtonProps) => {
  const [, setCurrentStep] = useCurrentStep();
  const selectTarget = useSetAtom(selectGen4TargetAtom);

  return (
    <Button
      trackerId="select_gen4_starter"
      onClick={() => {
        selectTarget({
          seedTime: target.seed_time,
          lcrngAdvance: target.advance,
          details: { tool: "starter", species: target.species },
        });
        setCurrentStep((prev) => prev + 1);
      }}
    >
      Select
    </Button>
  );
};

const Validator = z
  .object({
    tid: z.number().int().min(0).max(65535),
    sid: z.number().int().min(0).max(65535),
    year: z.number().int().min(2000).max(2100),
    month: MonthSchema,
    species: z.enum(allStarters),
    min_delay: z.number().int().min(0),
    max_delay: z.number().int().min(0),
    platinum_target_advance: z.number().int().min(0),
    force_second: z.number().int().min(0).max(59).nullable(),
  })
  .extend(pkmFilterSchema.shape);

export type FormState = z.infer<typeof Validator>;

const dpptInitialValues: FormState = {
  tid: 0,
  sid: 0,
  year: 2000,
  month: "Any",
  species: "Turtwig",
  min_delay: 600,
  max_delay: 1000,
  platinum_target_advance: 4,
  force_second: null,
  ...getPkmFilterInitialValues(),
};

const hgssInitialValues: FormState = {
  ...dpptInitialValues,
  species: "Chikorita",
};

const getStarterAdvance = ({
  species,
  game,
  platinum_target_advance,
}: {
  species: Species;
  game: Gen4GameVersion;
  platinum_target_advance: number;
}): number => {
  return match({ species, game })
    .with({ game: "Platinum" }, () => platinum_target_advance)
    .with({ game: "Diamond" }, () => 0)
    .with({ game: "Pearl" }, () => 0)
    .with({ species: "Chikorita" }, () => 0)
    .with({ species: "Cyndaquil" }, () => 4)
    .with({ species: "Totodile" }, () => 8)
    .otherwise(() => 0);
};

const getColumns = (t: Translations): ResultColumn<Result>[] => [
  {
    title: t["Select"],
    dataIndex: "key",
    disableVerticalPadding: true,
    render: (_, target) => <SelectButton target={target} />,
  },
  {
    title: t["Shiny"],
    dataIndex: "shiny",
    render: (shiny) => <ShinyIcon shiny={shiny} />,
  },
  { title: t["Nature"], dataIndex: "nature" },
  { title: t["Ability"], dataIndex: "ability" },
  { title: t["Gender"], dataIndex: "gender" },
  ...getIvColumns(t),
  {
    title: t["PID"],
    dataIndex: "pid",
    monospace: true,
    render: (pid) => pid.toString(16).padStart(8, "0").toUpperCase(),
  },
  { title: t["Delay"], dataIndex: "delay" },
  {
    title: t["Second"],
    dataIndex: "second",
  },
  {
    title: t["Seed"],
    dataIndex: "seed",
    monospace: true,
    render: (seed) => seed.toString(16).padStart(8, "0").toUpperCase(),
  },
];

type FieldsProps = {
  game: Gen4GameVersion;
  t: Translations;
};

const Fields = ({ game, t }: FieldsProps) => {
  const watched = useWatch({
    validationSchema: Validator,
    names: { species: true },
  });

  const starters = match(game)
    .with("Diamond", "Pearl", "Platinum", () => dpptStarters)
    .with("HeartGold", "SoulSilver", () => hgssStarters)
    .exhaustive();

  const monthOptions = MONTHS.map((month) => ({
    label: t[month],
    value: month,
    muted: month === "Any",
  }));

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
        <FormSpeciesField<FormState>
          name="species"
          label={t["Species"]}
          species={starters}
        />
      </FormSection>

      <FormSection title={t["Search"]}>
        <FieldRow>
          <FormNumberField<FormState>
            name="year"
            label={t["Year"]}
            numType="decimal"
          />
          <FormSelectField<FormState>
            name="month"
            label={t["Month"]}
            options={monthOptions}
          />
        </FieldRow>
        <FieldRow>
          <FormNumberField<FormState>
            name="min_delay"
            label={t["Min Delay"]}
            numType="decimal"
          />
          <FormNumberField<FormState>
            name="max_delay"
            label={t["Max Delay"]}
            numType="decimal"
          />
        </FieldRow>
        {game === "Platinum" && (
          <FormNumberField<FormState>
            name="platinum_target_advance"
            label={t["Target Advance"]}
            numType="decimal"
          />
        )}
      </FormSection>

      <FormSection title={t["Filters"]}>
        <PkmFilter<FormState>
          generation={4}
          species={watched.species ?? undefined}
        />
      </FormSection>

      <FormSection title={t["Advanced"]}>
        <FormNumberField<FormState>
          name="force_second"
          label={t["Force Second"]}
          numType="decimal"
        />
      </FormSection>
    </>
  );
};

const mapResult = (
  res: Static4State,
  opts: RustOption<SearchStatic4Opts>,
): Result => {
  const { state, seed_time } = res;
  return {
    ...flattenIvs(state),
    seed_time,
    species: opts.species,
    key: `${seed_time.seed}-${state.pid}`,
    second: seed_time.datetime.second,
    seed: seed_time.seed,
    delay: seed_time.delay,
  };
};

export const PickStarter4 = () => {
  const t = useActiveRouteTranslations();
  const { game } = useAtomValue(gen4SetupAtom);
  const {
    run: searchStarterSeeds,
    data: results,
    progressPercent,
    cancel,
  } = useBatchedTool(multiWorkerRngTools.search_static4, {
    map: mapResult,
  });

  const onSubmit = async (opts: FormState) => {
    const advance = getStarterAdvance({
      game,
      species: opts.species,
      platinum_target_advance: opts.platinum_target_advance,
    });
    const baseOpts: RustOption<SearchStatic4Opts> = {
      ...opts,
      month: monthToRustFilter(opts.month),
      min_advance: advance,
      max_advance: advance,
      encounter_slots: [{ encounter_slot: 0, level: 5, time_of_day: null }],
      force_second: opts.force_second,
      filter: pkmFilterFieldsToRustInput(opts),
      lead: "None",
      offset: 0,
      method: "One",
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
    await searchStarterSeeds(searchOpts);
  };

  const initialValues = match(game)
    .with("Diamond", "Pearl", "Platinum", () => dpptInitialValues)
    .with("HeartGold", "SoulSilver", () => hgssInitialValues)
    .exhaustive();

  return (
    <ToolForm<FormState, Result>
      getColumns={getColumns}
      results={results}
      initialValues={initialValues}
      values={initialValues}
      validationSchema={Validator}
      onSubmit={onSubmit}
      rowKey="key"
      submitTrackerId="search_gen4_starters"
      allowCancel
      cancelTrackerId="cancel_gen4_starters"
      submitButtonLabel={t["Generate"]}
      cancelButtonLabel={t["Cancel"]}
      onCancel={cancel}
      progressPercent={progressPercent}
    >
      <Fields game={game} t={t} />
    </ToolForm>
  );
};
