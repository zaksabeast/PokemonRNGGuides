import React from "react";
import { Flex, ResultColumn, Typography, Icon, Tag } from "~/components";
import {
  FieldRow,
  FormNumberField,
  FormRadioField,
  FormSection,
  FormSelectField,
  NatureField,
  PkmFilter,
  ToolForm,
  type ToolFormSubmit,
} from "~/components/form";
import { CalibrateTimerButton } from "~/components/calibrateTimerButton";
import {
  DEFAULT_MAX_LOAD_SECONDS,
  HeldEggState,
  initialCalibrationState,
  useHeldEggCalibrationState,
  useHeldEggState,
  useRegisteredTrainers,
  useRtcBattery,
} from "../state";
import { pokeNavTrainers } from "../constants";
import {
  rngTools,
  Gen3HeldEgg,
  PokeNavTrainer,
  RtcBattery,
  Species,
} from "~/rngTools";
import { sortBy, uniqueId } from "lodash-es";
import { getPkmFilterInitialValues } from "~/components/form/pokemon/pkmFilterFields";
import { toOptions } from "~/utils/options";
import { useHydrate } from "~/hooks/useHydrate";
import { Skeleton } from "antd";
import { Gen3EmbeddedTimer } from "~/rngToolsUi/gen3/shared/timer";
import { formatOffset } from "~/utils/offsetSymbol";
import { useActiveRouteTranslations } from "~/hooks/useActiveRoute";
import { useWatch } from "~/hooks/form";
import { Translations } from "~/translations";
import { usePokeNavTrainerTranslations } from "../trainerTranslations";
import {
  PokeNavTrainerTranslationPair,
  PokeNavTrainerTranslations,
} from "~/translations/en/pokeNav";
import { sortLocale } from "~/utils/sortLocale";
import { createGen3TimerAtom } from "~/rngToolsUi/timer/atoms";
import { Validator, HeldEggCalibrationFilters as FormState } from "./validator";
import { HeldEggCalibrationResult as Result } from "./result";
import { MatchCallCell } from "../matchCallCell";

const timerAtom = createGen3TimerAtom();

const getColumns = ({
  t,
  target,
  translatedTrainers,
}: {
  t: Translations;
  target: Gen3HeldEgg | null;
  translatedTrainers: PokeNavTrainerTranslations;
}): ResultColumn<Result>[] => [
  {
    title: t["Calibrate"],
    dataIndex: "advance",
    disableVerticalPadding: true,
    render: (_, result) => {
      if (result.redraws != null && result.redraws !== target?.redraws) {
        return <Tag color="Error">{t["Wrong Pokedex Count"]}</Tag>;
      }

      if (result.calibration !== target?.calibration) {
        return <Tag color="Error">{t["Wrong Calibration"]}</Tag>;
      }

      return (
        <CalibrateTimerButton
          type="gen3"
          hitAdvance={result.advance}
          timer={timerAtom}
          trackerId="calibrate_retail_emerald_held_egg"
        />
      );
    },
  },
  {
    key: "isTarget",
    title: t["Is Target"],
    dataIndex: "advance",
    render: (_, result) =>
      result.calibration === target?.calibration &&
      result.advance === target?.advance &&
      result.match_call === target?.match_call &&
      result.redraws === target?.redraws ? (
        <Icon name="CheckCircle" color="Success" size={30} />
      ) : null,
  },
  {
    title: t["Advance Offset"],
    dataIndex: "advanceOffset",
    render: formatOffset,
  },
  {
    title: t["Pokedex Offset"],
    dataIndex: "redrawOffset",
    render: (offset) => (offset == null ? t["None"] : formatOffset(offset)),
  },
  {
    title: t["Pokedex"],
    dataIndex: "redraws",
    render: (redraws) => (redraws == null ? "?" : redraws),
  },
  {
    title: t["Advance"],
    dataIndex: "advance",
  },
  {
    title: t["Nature"],
    dataIndex: "nature",
    render: (nature) => (nature == null ? t["No Egg"] : t[nature]),
  },
  {
    title: t["Match call"],
    dataIndex: "match_call",
    render: (matchCall, result) => (
      <MatchCallCell
        matchCall={matchCall}
        timing={result.match_call_timing}
        t={t}
        translatedTrainers={translatedTrainers}
      />
    ),
  },
];

const initialValues: FormState = {
  nature: "Adamant",
  hasEgg: "true",
  pokeNavCall: "None",
  advanceRange: 1000,
  redrawRange: 0,
  calibration: null,
  ...getPkmFilterInitialValues(),
};

type FieldProps = {
  t: Translations;
  eggSpecies: Species;
  translatedTrainers: PokeNavTrainerTranslationPair;
  trainerLocale: string;
};

const Fields = ({
  t,
  translatedTrainers,
  trainerLocale,
  eggSpecies,
}: FieldProps) => {
  const { hasEgg: hasEggString } = useWatch({
    validationSchema: Validator,
    names: { hasEgg: true },
  });
  const unsortedTrainerOptions = toOptions(
    pokeNavTrainers,
    (name) => translatedTrainers.withoutTitle[name],
  );
  const sortedOptions = sortLocale(
    unsortedTrainerOptions,
    "label",
    trainerLocale,
  );
  const trainerOptions = [
    { label: t["None"], value: "None" },
    ...sortedOptions,
  ] satisfies { value: PokeNavTrainer; label: string }[];

  const hasEgg = hasEggString === "true";

  return (
    <>
      <FormSection title={t["Your game"]}>
        <FormSelectField<FormState>
          name="pokeNavCall"
          label={t["PokeNav Call"]}
          options={trainerOptions}
        />
        <FormRadioField<FormState>
          name="hasEgg"
          label={t["Has Egg"]}
          cellSize="word"
          options={[
            { label: t["Yes"], value: "true" },
            { label: t["No"], value: "false" },
          ]}
        />
      </FormSection>

      {hasEgg && (
        <FormSection title={t["Hatched Egg"]}>
          <NatureField<FormState> name="nature" />
          <PkmFilter<FormState>
            generation={3}
            species={eggSpecies}
            displayHiddenAbility={false}
            displayHiddenPower={false}
            displayIvs={false}
            displayShiny={false}
            displayNature={false}
          />
        </FormSection>
      )}

      <FormSection title={t["Advanced"]}>
        <FieldRow>
          <FormNumberField<FormState>
            name="advanceRange"
            label={t["Advance Range ±"]}
            numType="decimal"
          />
          <FormNumberField<FormState>
            name="redrawRange"
            label={t["Pokedex Range ±"]}
            numType="decimal"
          />
        </FieldRow>
        <FormNumberField<FormState>
          name="calibration"
          label={t["Calibration Override"]}
          numType="decimal"
          helperText={t["Do not touch unless you know what you're doing"]}
        />
      </FormSection>
    </>
  );
};

const calcNoEggs = async ({
  filters,
  maxAdvances,
  initialAdvances,
  target,
  state,
  registeredTrainers,
  battery,
  maxLoadSeconds,
}: {
  filters: FormState;
  maxAdvances: number;
  initialAdvances: number;
  target: Gen3HeldEgg;
  state: HeldEggState;
  registeredTrainers: PokeNavTrainer[];
  battery: RtcBattery;
  maxLoadSeconds: number;
}) => {
  const calibration = filters.calibration ?? target.calibration;
  const callResults = await rngTools.generate_no_egg_match_calls({
    has_roamer: target.has_roamer,
    calibration,
    has_lightning_rod: state.eggSettings.has_lightning_rod,
    battery,
    max_load_seconds: maxLoadSeconds,
    max_advances: maxAdvances,
    registered_trainers: registeredTrainers,
    seed: state.seed,
    initial_advances: initialAdvances,
    match_call_filter: filters.pokeNavCall,
  });

  return callResults.map((result) => ({
    ...result,
    calibration,
    redraws: null,
    offset: result.advance - target.advance,
  }));
};

type InnerProps = {
  registeredTrainers: PokeNavTrainer[];
  battery: RtcBattery;
  maxLoadSeconds: number;
};

const InnerCalibrateHeldEgg = ({
  registeredTrainers,
  battery,
  maxLoadSeconds,
}: InnerProps) => {
  const [state] = useHeldEggState();
  const t = useActiveRouteTranslations();
  const { translatedTrainers, locale: trainerLocale } =
    usePokeNavTrainerTranslations();
  const [{ results, previousOffsets }, setCalibration] =
    useHeldEggCalibrationState();

  // The form always starts from its default values,
  // so previous results and filters shouldn't outlive a remount.
  React.useEffect(() => {
    setCalibration(initialCalibrationState);
  }, [setCalibration]);

  const onSubmit: ToolFormSubmit<FormState> = async (filters) => {
    const target = state.target;

    if (target == null) {
      setCalibration(initialCalibrationState);
      return;
    }

    const maxAdvances = filters.advanceRange * 2;
    const initialAdvances = Math.max(target.advance - filters.advanceRange, 0);
    const hasEgg = filters.hasEgg === "true";
    const calibration = filters.calibration ?? target.calibration;
    const minRedraw = Math.max(target.redraws - filters.redrawRange, 0);
    const maxRedraw = target.redraws + filters.redrawRange;

    const eggResults = hasEgg
      ? await rngTools.emerald_egg_held_states({
          ...state.eggSettings,
          battery,
          max_load_seconds: maxLoadSeconds,
          has_roamer: target.has_roamer,
          // preset
          tid: 0,
          sid: 0,
          delay: 0,
          registered_trainers: registeredTrainers,
          lua_adjustment: true,
          min_redraw: minRedraw,
          max_redraw: maxRedraw,
          calibration,
          initial_advances: initialAdvances,
          max_advances: maxAdvances,
          filter_impossible_to_hit: false,
          filters: {
            shiny: "Any",
            nature: [filters.nature],
            ability: filters.filter_ability,
            gender: filters.filter_gender,
            match_call: filters.pokeNavCall,
          },
        })
      : await calcNoEggs({
          filters,
          maxAdvances,
          initialAdvances,
          target,
          state,
          registeredTrainers,
          battery,
          maxLoadSeconds,
        });

    const offsetResults = eggResults.map((result) => ({
      ...result,
      redrawOffset:
        result.redraws != null ? result.redraws - target.redraws : null,
      advanceOffset: result.advance - target.advance,
      id: uniqueId(),
    }));
    const sortedResults: Result[] = sortBy(offsetResults, [
      (res) => Math.abs(res.advanceOffset),
      (res) => Math.abs(res.redrawOffset ?? 0),
    ]);

    setCalibration({
      debug: {
        filters,
        search: {
          calibration,
          initialAdvances,
          maxAdvances,
          minRedraw: hasEgg ? minRedraw : null,
          maxRedraw: hasEgg ? maxRedraw : null,
        },
      },
      results: sortedResults,
      previousOffsets:
        results?.map((egg) => egg.advanceOffset).slice(0, 20) ?? [],
    });
  };

  const columns = getColumns({
    t,
    target: state.target,
    translatedTrainers: translatedTrainers.withoutTitle,
  });

  return (
    <Flex vertical gap={16} width="100%">
      <Typography.Text mv={0}>
        {t["Previous offsets"]}:{" "}
        {previousOffsets == null || previousOffsets.length === 0
          ? t["None"]
          : previousOffsets.join(", ")}
      </Typography.Text>

      <ToolForm<FormState, Result>
        columns={columns}
        results={results ?? []}
        initialValues={initialValues}
        validationSchema={Validator}
        disableGenerate={state.target == null}
        onSubmit={onSubmit}
        submitTrackerId="filter_retail_emerald_held_egg"
        submitButtonLabel="Find matching eggs"
        rowKey="id"
      >
        <Fields
          t={t}
          translatedTrainers={translatedTrainers}
          trainerLocale={trainerLocale}
          eggSpecies={state.eggSettings.egg_species}
        />
      </ToolForm>
    </Flex>
  );
};

export const CalibrateHeldEgg = () => {
  const [lockedState] = useRegisteredTrainers();
  const { hydrated, client } = useHydrate(lockedState);

  const [lockedBattery] = useRtcBattery();
  const { hydrated: isBatteryHydrated, client: batteryClient } =
    useHydrate(lockedBattery);

  if (!hydrated || !isBatteryHydrated) {
    return <Skeleton />;
  }

  return (
    <InnerCalibrateHeldEgg
      registeredTrainers={client.registeredTrainers}
      battery={batteryClient.battery}
      maxLoadSeconds={batteryClient.maxLoadSeconds ?? DEFAULT_MAX_LOAD_SECONDS}
    />
  );
};

export const CalibrateHeldEggTimer = () => {
  const [state] = useHeldEggState();
  const targetAdvance = state.target?.advance ?? 0;

  return (
    <Gen3EmbeddedTimer
      trackerId="retail_emerald_held_egg"
      targetAdvance={targetAdvance}
      timer={timerAtom}
    />
  );
};
