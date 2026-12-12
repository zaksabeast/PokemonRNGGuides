import React from "react";
import { z } from "zod";
import { useAtomValue, useSetAtom } from "jotai";
import {
  Alert,
  Flex,
  ResultColumn,
  ResultTable,
  Typography,
} from "~/components";
import {
  FormRadioField,
  FormSection,
  FormSelectField,
  getNatureOptions,
  OutlinedButton,
  StatRadioFields,
  ToolForm,
} from "~/components/form";
import { useWatch } from "~/hooks/form";
import { ChainedShinySidTidSetup } from "~/rngToolsUi/gen4/chainedSid/tidSetup";
import { useActiveRouteTranslations } from "~/hooks/useActiveRoute";
import {
  chainedSidFoundAtom,
  chainedSidTidAtom,
} from "~/rngToolsUi/gen4/chainedSid/state";
import {
  rngTools,
  type Characteristic,
  type LevelStat,
  type Nature,
  type PossibleIvs,
} from "~/rngTools";
import {
  defaultMinMaxStats,
  type MinMaxStats,
  nature,
  StatFieldsSchema,
} from "~/types";
import { getStatRange } from "~/types/statRange";
import type { Translations } from "~/translations";
import { formatStatRange } from "~/rngToolsUi/ivCalc/utils";
import { STAT_I18N_KEYS, STAT_KEYS } from "~/rngToolsUi/ivCalc/constants";
import {
  characteristics,
  Characteristic4Options,
} from "~/rngToolsUi/gen4/gen4types";

// The HGSS Red Gyarados is always a level 30 chained shiny.
const SPECIES = "Gyarados";
const CATCH_LEVEL = 30;
// The chained shiny PID doesn't depend on the lowest 3 bits of the SID.
const SID_STEP = 8;
// Each IV combination adds candidate PIDs. Past this, a Gyarados barely narrows the SID.
const MAX_USEFUL_IV_COMBINATIONS = 2;
// After 10 Rare Candies, adding the Gyarados as-is finds the SID about as fast as
// leveling further (simulated: 5.1 catches on average vs 5.0 with up to 21 candies).
const MAX_RARE_CANDIES = 10;
const GIVE_UP_LEVEL = CATCH_LEVEL + MAX_RARE_CANDIES;

const Validator = z
  .object({
    nature: z.enum(nature),
    gender: z.enum(["Male", "Female"]),
    characteristic: z.enum(["None", ...characteristics]),
  })
  .extend(StatFieldsSchema.shape);

type FormState = z.infer<typeof Validator>;
type GyaradosGender = FormState["gender"];

// Nature, gender, and characteristic start empty so they're picked fresh for every Gyarados.
const initialValues: Partial<FormState> = {
  hpStat: 0,
  atkStat: 0,
  defStat: 0,
  spaStat: 0,
  spdStat: 0,
  speStat: 0,
};

/** The Gyarados currently being caught, before it's added to the SID search. */
type CurrentGyarados = {
  nature: Nature;
  gender: GyaradosGender;
  characteristic: FormState["characteristic"];
  levelStats: LevelStat[];
  possibleIvs: PossibleIvs;
};

type Entry = {
  id: number;
  nature: Nature;
  gender: GyaradosGender;
  possibleIvs: PossibleIvs;
};

type ToolState = {
  current: CurrentGyarados | null;
  entries: Entry[];
  tsvs: number[] | null;
  errorMessage: string | null;
};

const initialState: ToolState = {
  current: null,
  entries: [],
  tsvs: null,
  errorMessage: null,
};

const hasImpossibleStat = (ivs: PossibleIvs): boolean =>
  STAT_KEYS.some((key) => ivs[key].length === 0);

const countIvCombinations = (ivs: PossibleIvs): number =>
  STAT_KEYS.reduce((total, key) => total * ivs[key].length, 1);

/** Whether the current Gyarados is done, so the only next step is adding it to the SID search. */
const isReadyToAdd = (current: CurrentGyarados | null): boolean => {
  if (current == null) {
    return false;
  }
  const isPrecise =
    countIvCombinations(current.possibleIvs) <= MAX_USEFUL_IV_COMBINATIONS;
  const lastLevel = current.levelStats.at(-1)?.level ?? CATCH_LEVEL;
  return isPrecise || lastLevel >= GIVE_UP_LEVEL;
};

const formatIvs = (ivs: PossibleIvs, t: Translations) =>
  STAT_KEYS.map((key) => formatStatRange(ivs[key], t["N/A"])).join(" / ");

// One Rare Candy per stats entry after the level 30 catch.
const nextLevel = (current: CurrentGyarados | null) =>
  CATCH_LEVEL + (current?.levelStats.length ?? 0);

// With a TID of 0, the "SIDs" the search returns are TSVs (TID XOR SID), so the
// TID is only needed once a single TSV is left.
const findTsvs = async (entries: Entry[]): Promise<number[]> => {
  const tsvs = await rngTools.gen4_chained_shiny_sids({
    tid: 0,
    species: SPECIES,
    entries: entries.map((entry) => ({
      ivs: entry.possibleIvs,
      nature: entry.nature,
      gender: entry.gender,
    })),
  });
  return Array.from(tsvs);
};

const getEntryColumns = (t: Translations): ResultColumn<Entry>[] => [
  { title: "Gyarados", dataIndex: "id" },
  {
    title: t["Nature"],
    dataIndex: "nature",
    render: (value: Nature) => t[value],
  },
  {
    title: t["Gender"],
    dataIndex: "gender",
    render: (value: GyaradosGender) => t[value],
  },
  {
    title: t["IVs"],
    dataIndex: "possibleIvs",
    render: (_value: unknown, entry: Entry) => formatIvs(entry.possibleIvs, t),
  },
];

const getLevelStatColumns = (t: Translations): ResultColumn<LevelStat>[] => [
  { title: t["Level"], dataIndex: "level" },
  ...STAT_KEYS.map(
    (key, index): ResultColumn<LevelStat> => ({
      title: t[STAT_I18N_KEYS[index]],
      dataIndex: "stats",
      key,
      render: (_value: unknown, levelStat: LevelStat) => levelStat.stats[key],
    }),
  ),
];

const ZERO_EVS = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };

/** Stat ranges at `level` that are still possible for the IVs already narrowed down. */
const getPossibleStatRange = async (
  level: number,
  nature: Nature,
  possibleIvs: PossibleIvs,
): Promise<MinMaxStats> => {
  const pick = (choose: (values: number[]) => number) => ({
    hp: choose(possibleIvs.hp),
    atk: choose(possibleIvs.atk),
    def: choose(possibleIvs.def),
    spa: choose(possibleIvs.spa),
    spd: choose(possibleIvs.spd),
    spe: choose(possibleIvs.spe),
  });
  // Stats only go up as IVs go up, so the lowest and highest IVs bound the stats.
  const [minStats, maxStats] = await Promise.all([
    rngTools.calculate_stats(
      SPECIES,
      level,
      nature,
      pick((values) => Math.min(...values)),
      ZERO_EVS,
    ),
    rngTools.calculate_stats(
      SPECIES,
      level,
      nature,
      pick((values) => Math.max(...values)),
      ZERO_EVS,
    ),
  ]);
  return {
    hp: { min: minStats.hp, max: maxStats.hp },
    atk: { min: minStats.atk, max: maxStats.atk },
    def: { min: minStats.def, max: maxStats.def },
    spa: { min: minStats.spa, max: maxStats.spa },
    spd: { min: minStats.spd, max: maxStats.spd },
    spe: { min: minStats.spe, max: maxStats.spe },
  };
};

type FieldsProps = {
  level: number;
  current: CurrentGyarados | null;
};

const Fields = ({ level, current }: FieldsProps) => {
  const t = useActiveRouteTranslations();
  const [minMaxStats, setMinMaxStats] =
    React.useState<MinMaxStats>(defaultMinMaxStats);
  const watched = useWatch({
    names: { nature: true },
    validationSchema: Validator,
  });

  React.useEffect(() => {
    const run = async () => {
      // Once some levels are entered, only offer stats the remaining IVs allow.
      if (current != null && !hasImpossibleStat(current.possibleIvs)) {
        setMinMaxStats(
          await getPossibleStatRange(
            level,
            current.nature,
            current.possibleIvs,
          ),
        );
        return;
      }
      if (watched.nature == null) {
        return;
      }
      const range = await getStatRange({
        species: SPECIES,
        nature: watched.nature,
        levelRange: [level, level],
      });
      setMinMaxStats(range);
    };
    run();
  }, [watched.nature, level, current]);

  return (
    <>
      <FormSection title="Red Gyarados">
        <FormSelectField<FormState>
          name="nature"
          label={t["Nature"]}
          options={getNatureOptions(t)}
        />
        <FormRadioField<FormState>
          name="gender"
          label={t["Gender"]}
          cellSize="word"
          options={[
            { label: t["Male"], value: "Male" },
            { label: t["Female"], value: "Female" },
          ]}
        />
        <FormSelectField<FormState>
          name="characteristic"
          label={t["Characteristic"]}
          options={[
            { label: t["None"], value: "None" },
            ...Characteristic4Options,
          ]}
        />
      </FormSection>
      <FormSection title={`${t["Stats"]} (${t["Level"]} ${level})`}>
        <StatRadioFields<FormState> minMaxStats={minMaxStats} />
      </FormSection>
    </>
  );
};

const CurrentGyaradosSummary = ({
  current,
}: {
  current: CurrentGyarados | null;
}) => {
  const t = useActiveRouteTranslations();
  if (current == null) {
    return null;
  }

  const combinations = countIvCombinations(current.possibleIvs);
  const isPrecise = combinations <= MAX_USEFUL_IV_COMBINATIONS;
  const lastLevel = current.levelStats.at(-1)?.level ?? CATCH_LEVEL;
  const isDoneLeveling = !isPrecise && lastLevel >= GIVE_UP_LEVEL;

  return (
    <Flex vertical gap={8}>
      <Alert
        showIcon
        type={isPrecise ? "success" : "warning"}
        title={`${t["Possible IVs"]}: ${formatIvs(current.possibleIvs, t)}`}
        description={
          isPrecise || isDoneLeveling
            ? `That's enough Rare Candies. Click "Add Gyarados to SID Search".`
            : `There are still too many possibilities to narrow down your SID. Use one Rare Candy, then select the new stats and click "Add Stats".`
        }
      />
      <Typography.Title level={4}>Current Gyarados</Typography.Title>
      <ResultTable
        columns={getLevelStatColumns(t)}
        dataSource={current.levelStats}
        rowKey="level"
      />
    </Flex>
  );
};

const toSid = (tsv: number, tid: number) => (tsv ^ tid) & ~(SID_STEP - 1);

const SidResult = ({
  tsvs,
  tid,
}: {
  tsvs: number[] | null;
  tid: number | null;
}) => {
  if (tsvs == null) {
    return null;
  }

  if (tsvs.length === 0) {
    return (
      <Alert
        showIcon
        type="error"
        title="No SID matches these Gyarados"
        description="At least one of the Gyarados had a wrong nature, gender, characteristic, or stat input. Click Reset and start over."
      />
    );
  }

  if (tsvs.length > 1) {
    return (
      <Alert
        showIcon
        type="info"
        title={`${tsvs.length} possibilities remain`}
        description="Reset your game and add another Red Gyarados to narrow it down."
      />
    );
  }

  const tsv = tsvs[0];
  return (
    <Flex vertical gap={16}>
      <Alert
        showIcon
        type="success"
        title={`TSV found: ${tsv}`}
        description="Enter your TID below to get your SID."
      />
      <ChainedShinySidTidSetup />
      {tid != null && (
        <Alert
          showIcon
          type="success"
          title={`SID found: ${toSid(tsv, tid)}`}
        />
      )}
    </Flex>
  );
};

export const ChainedShinySid = () => {
  const t = useActiveRouteTranslations();
  const tid = useAtomValue(chainedSidTidAtom);
  const [state, setState] = React.useState<ToolState>(initialState);
  const [formKey, setFormKey] = React.useState(0);
  const startNextGyarados = () => setFormKey((key) => key + 1);

  const setFoundSid = useSetAtom(chainedSidFoundAtom);
  React.useEffect(() => {
    const tsv = state.tsvs?.length === 1 ? state.tsvs[0] : null;
    setFoundSid(tsv == null || tid == null ? null : toSid(tsv, tid));
  }, [state.tsvs, tid, setFoundSid]);

  const setError = (errorMessage: string) =>
    setState((prev) => ({ ...prev, errorMessage }));

  const addStats = async (opts: FormState) => {
    if (isReadyToAdd(state.current)) {
      return;
    }

    const { current } = state;
    if (
      current != null &&
      (current.nature !== opts.nature ||
        current.gender !== opts.gender ||
        current.characteristic !== opts.characteristic)
    ) {
      setError(
        'The nature, gender, or characteristic changed. Click "Add Gyarados to SID Search" or "Clear Current Gyarados" before starting a new Gyarados.',
      );
      return;
    }

    const levelStats: LevelStat[] = [
      ...(current?.levelStats ?? []),
      {
        level: nextLevel(current),
        stats: {
          hp: opts.hpStat,
          atk: opts.atkStat,
          def: opts.defStat,
          spa: opts.spaStat,
          spd: opts.spdStat,
          spe: opts.speStat,
        },
      },
    ];
    const ivRanges = await rngTools.calculate_iv_ranges({
      species: SPECIES,
      nature: opts.nature,
      level_stats: levelStats,
      characteristic:
        opts.characteristic === "None"
          ? null
          : (opts.characteristic as Characteristic),
      hidden_power: null,
    });

    if (ivRanges == null || hasImpossibleStat(ivRanges.possible_ivs)) {
      const impossibleStats =
        ivRanges == null
          ? []
          : STAT_KEYS.filter((key) => ivRanges.possible_ivs[key].length === 0);
      const statNames = impossibleStats
        .map((key) => t[STAT_I18N_KEYS[STAT_KEYS.indexOf(key)]])
        .join(", ");
      setError(
        impossibleStats.length > 0 && impossibleStats.length < STAT_KEYS.length
          ? `No IVs match the ${statNames} stat${impossibleStats.length > 1 ? "s" : ""} at level ${nextLevel(current)}. Check the nature, characteristic, and stats, then try again. These stats weren't added.`
          : "No IVs match these stats. Check the nature, characteristic, and stats, then try again. These stats weren't added.",
      );
      return;
    }

    setState((prev) => ({
      ...prev,
      errorMessage: null,
      current: {
        nature: opts.nature,
        gender: opts.gender,
        characteristic: opts.characteristic,
        levelStats,
        possibleIvs: ivRanges.possible_ivs,
      },
    }));
  };

  const addGyarados = async () => {
    const { current } = state;
    if (current == null || hasImpossibleStat(current.possibleIvs)) {
      return;
    }
    const entries: Entry[] = [
      ...state.entries,
      {
        id: state.entries.length + 1,
        nature: current.nature,
        gender: current.gender,
        possibleIvs: current.possibleIvs,
      },
    ];
    const tsvs = await findTsvs(entries);
    setState({ current: null, entries, tsvs, errorMessage: null });
    startNextGyarados();
  };

  const clearCurrent = () => {
    setState((prev) => ({ ...prev, current: null, errorMessage: null }));
    startNextGyarados();
  };

  return (
    <Flex vertical gap={16}>
      <ToolForm<FormState, Record<string, unknown>>
        // Remount after each added Gyarados to clear the previous Gyarados' selections.
        key={formKey}
        allowReset
        resetTrackerId="chained_shiny_sid_reset"
        submitTrackerId="chained_shiny_sid_add_stats"
        submitButtonLabel="Add Stats"
        submitButtonIcon="AddCircleOutline"
        initialValues={initialValues}
        validationSchema={Validator}
        onReset={() => setState(initialState)}
        onSubmit={addStats}
        disableGenerate={isReadyToAdd(state.current)}
        additionalButtons={
          <>
            <OutlinedButton
              trackerId="chained_shiny_sid_add_gyarados"
              disabled={state.current == null}
              onClick={addGyarados}
            >
              Add Gyarados to SID Search
            </OutlinedButton>
            <OutlinedButton
              trackerId="chained_shiny_sid_clear_current"
              disabled={state.current == null}
              onClick={clearCurrent}
            >
              Clear Current Gyarados
            </OutlinedButton>
          </>
        }
      >
        <Fields level={nextLevel(state.current)} current={state.current} />
      </ToolForm>
      {state.errorMessage != null && (
        <Alert showIcon type="error" title={state.errorMessage} />
      )}
      <CurrentGyaradosSummary current={state.current} />
      <Flex vertical gap={8}>
        <Typography.Title level={4}>
          Previously Caught Gyarados
        </Typography.Title>
        <ResultTable
          columns={getEntryColumns(t)}
          dataSource={state.entries}
          rowKey="id"
        />
      </Flex>
      <SidResult tsvs={state.tsvs} tid={tid} />
    </Flex>
  );
};
