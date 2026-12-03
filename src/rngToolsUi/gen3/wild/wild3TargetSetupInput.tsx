import {
  Gen3Method,
  Wild3Action,
  Wild3FeebasState,
  Wild3RoamerState,
  Wild3MassOutbreakState,
  Gen3Lead,
} from "~/rngTools";
import {
  FormSection,
  FormSelectField,
  FormSwitchField,
  PokeblockField,
  SwitchGroup,
  ToolForm,
  type ToolFormSubmit,
} from "~/components/form";
import { toOptions } from "~/utils/options";
import { useFormContext, useWatch_UNSAFE } from "~/hooks/form";
import { z } from "zod";

import {
  formatMapName,
  formatActionName,
  wild3Actions,
  wild3FeebasStates,
  formatRoamerStateName,
  wild3RoamerStates,
  wild3MassOutbreakStates,
  formatMassOutbreakStateName,
  formatFeebasStateName,
  leadsLabels,
  gen3Leads,
} from "./utils";
import { getWild3EmeraldGameData } from "./data/wild3GameData";
import { getPossibleValuesForMap } from "./dataUtils";
import { calculateTargetSetupResult } from "./calculateTargetSetupResult";
import { Pokeblock, pokeblockSchema } from "~/types/pokeblock";
import { PaintingReseedingFields } from "../pokemonRng/targetSetupInput";
import { lcrng_distance } from "~/utils/lcrng";
import { FeebasTilesField } from "./feebasMap";
import {
  FeebasVblankCountField,
  getMostProbableFeebasVblankCount,
} from "./wild3FeebasVblankCountSelector";
import {
  getDefaultWild3AudioInfluences,
  normalizeWild3AudioInfluences,
} from "./wild3AudioInfluences";
import type { Wild3CalibratorPrefill } from "./wild3CalibratorLink";
import { isEqual } from "lodash-es";
import {
  defaultWild3CycleOptions,
  type Wild3CycleOptions,
} from "./wild3CycleOptions";
import { Wild3LeadCycleSpeedSelector } from "./wild3LeadCycleSpeedSelector";

const emeraldWildGameData = getWild3EmeraldGameData();

// Wild5 is not supported. To support it, we would need to be able to indicate the number of PID rerolls when the vblank occured.
// Wild3 is currently bugged.
const supportedGen3Methods = ["Wild1", "Wild2", "Wild4"] as Gen3Method[];

const Validator = z
  .object({
    map: z.string(),
    feebasState: z.enum(wild3FeebasStates),
    roamerState: z.enum(wild3RoamerStates),
    massOutbreakState: z.enum(wild3MassOutbreakStates),
    action: z.enum(wild3Actions),
    // Limitation: value in Select must be a primitive, so we use the index instead of Gen3Lead.
    leadIdx: z
      .number()
      .min(0)
      .max(gen3Leads.length - 1),
    usingRngManipulatedLead: z.boolean(),
    usingPaintingReseeding: z.boolean(),
    targetFrameBeforePainting: z.number().min(1).max(0xffff),
    targetMethod: z.enum(supportedGen3Methods),
    targetAdvance: z.number().int().min(0).max(0xffffffff),
    requiresWhiteFlute: z.boolean(),
    safariPokeblock: pokeblockSchema,
    feebasCycles: z.array(z.number().int().min(0).max(0xffffffff)),
    feebasVblankCount: z.number().int().min(0).max(5).nullable(),
    useAutomaticFeebasVblankCount: z.boolean(),
    useAdvancedCycleOptions: z.boolean(),
    weather: z.enum(["Sunny", "Rain", "Thunderstorm"]),
    playingSong: z.enum(["MapSong", "BikeSong", "SurfSong"]),
    leadCycleSpeed: z.number().int().min(0).max(900),
    cycleTiming: z.enum(["Retail", "mGBA"]),
  })
  .refine(
    ({ feebasState, feebasCycles }) =>
      feebasState !== "OnFeebasTile" || feebasCycles.length > 0,
    {
      message: "A feebas fishing spot must be defined.",
      path: ["feebasCycles"],
    },
  );

type Props = {
  setTargetSetup: (
    targetSetup: TargetSetup | null,
    feebasCycles?: number | null,
  ) => void;
  prefill?: Wild3CalibratorPrefill | null;
  showAdvancedByDefault?: boolean;
  permitEnablingDebugOptions?: boolean;
};

export type TargetSetup = {
  map: string;
  action: Wild3Action;
  feebasState: Wild3FeebasState;
  feebasVblankCount: number | null;
  roamerState: Wild3RoamerState;
  massOutbreakState: Wild3MassOutbreakState;
  lead: Gen3Lead;
  targetPaintingAdvs: { before: number; after: number };
  targetMethod: Gen3Method;
  requiresWhiteFlute: boolean;
  safariPokeblock: Pokeblock | null;
  aceSid: number | null;
  cycleOptions: Wild3CycleOptions;
};

export type FormState = z.infer<typeof Validator>;

const getInitialValues = (): FormState => {
  return {
    map: "MAP_ROUTE101",
    action: "SweetScentLand",
    feebasState: "NotInMap",
    roamerState: "Inactive",
    massOutbreakState: "Inactive",
    leadIdx: 0,
    usingRngManipulatedLead: false,
    usingPaintingReseeding: false,
    targetFrameBeforePainting: 1,
    targetAdvance: 1000,
    targetMethod: "Wild1",
    requiresWhiteFlute: false,
    safariPokeblock: null,
    feebasCycles: [],
    feebasVblankCount: 0,
    useAutomaticFeebasVblankCount: true,
    useAdvancedCycleOptions: false,
    weather: "Sunny",
    playingSong: "MapSong",
    leadCycleSpeed: defaultWild3CycleOptions.leadCycleSpeed,
    cycleTiming: "Retail",
  };
};

const convertFormStateValuesToTargetSetup = (
  values: FormState,
): TargetSetup => {
  const lead = gen3Leads[values.leadIdx];
  const audioInfluences = values.useAdvancedCycleOptions
    ? normalizeWild3AudioInfluences(values.map, values.action, {
        weather: values.weather,
        playing_song: values.playingSong,
      })
    : getDefaultWild3AudioInfluences(values.map, values.action);
  const feebasCycle = values.feebasCycles[0] ?? null;
  const feebasVblankCount =
    values.feebasState !== "OnFeebasTile"
      ? null
      : values.useAutomaticFeebasVblankCount && feebasCycle != null
        ? getMostProbableFeebasVblankCount(feebasCycle, audioInfluences.weather)
        : values.feebasVblankCount;

  return {
    map: values.map,
    action: values.action,
    feebasState: values.feebasState,
    roamerState: values.roamerState,
    massOutbreakState: values.massOutbreakState,
    lead,
    targetPaintingAdvs: {
      before: values.usingPaintingReseeding
        ? values.targetFrameBeforePainting
        : 0,
      after: values.targetAdvance,
    },
    feebasVblankCount,
    targetMethod: values.targetMethod,
    requiresWhiteFlute:
      values.action === "RockSmash" && values.requiresWhiteFlute,
    safariPokeblock: values.safariPokeblock,
    aceSid: null,
    cycleOptions: {
      useAdvancedCycleOptions: values.useAdvancedCycleOptions,
      audioInfluences,
      leadCycleSpeed:
        lead === "Egg"
          ? 0
          : values.useAdvancedCycleOptions
            ? values.leadCycleSpeed
            : defaultWild3CycleOptions.leadCycleSpeed,
      useMgbaCycleTiming:
        values.useAdvancedCycleOptions && values.cycleTiming === "mGBA",
    },
  };
};

type FieldsProps = {
  mapId: string;
  action: Wild3Action;
  feebasState: Wild3FeebasState;
  feebasCycles: number[];
  usingPaintingReseeding: boolean;
  equivalentInitialAdvs: number;
  permitEnablingDebugOptions: boolean;
};

const Fields = ({
  mapId,
  action,
  feebasState,
  feebasCycles,
  usingPaintingReseeding,
  equivalentInitialAdvs,
  permitEnablingDebugOptions,
}: FieldsProps) => {
  const {
    actions,
    feebas_states,
    roamer_states,
    mass_outbreak_states,
    canUsePokeblock,
  } = getPossibleValuesForMap(mapId, action);
  const mapField = (
    <FormSelectField<FormState>
      name="map"
      label="Map"
      options={toOptions(emeraldWildGameData.maps, formatMapName)}
    />
  );

  if (actions.length === 0) {
    return <FormSection>{mapField}</FormSection>;
  }

  return (
    <FormSection>
      {mapField}
      <FormSelectField<FormState>
        name="action"
        label="Player action"
        options={toOptions(actions, formatActionName)}
      />
      {(action === "RockSmash" || canUsePokeblock) && (
        <SwitchGroup>
          {action === "RockSmash" && (
            <FormSwitchField<FormState>
              name="requiresWhiteFlute"
              label="Using White Flute?"
            />
          )}
          {canUsePokeblock && (
            <PokeblockField<FormState>
              name="safariPokeblock"
              label="Using Pokéblock?"
            />
          )}
        </SwitchGroup>
      )}
      <FormSelectField<FormState>
        name="leadIdx"
        label="Lead"
        // Limitation: value must be a primitive, so we use the index instead of Gen3Lead.
        options={leadsLabels}
      />
      <PaintingReseedingFields
        usingPaintingReseeding={usingPaintingReseeding}
        equivalentInitialAdvs={equivalentInitialAdvs}
      />
      <FormSelectField<FormState>
        name="targetMethod"
        label="Target method"
        options={toOptions(supportedGen3Methods)}
      />
      <FormSwitchField<FormState>
        name="useAdvancedCycleOptions"
        label="Display advanced cycle calibration options"
      >
        <LeadCycleSpeedFields
          permitEnablingDebugOptions={permitEnablingDebugOptions}
        />
      </FormSwitchField>
      {feebas_states.length > 1 && (
        <>
          <FormSelectField<FormState>
            name="feebasState"
            label="Feebas state"
            options={toOptions(feebas_states, formatFeebasStateName)}
          />
          <FeebasTilesField<FormState>
            name="feebasCycles"
            label="Feebas fishing spot"
            canOnlySelectOne
          />
          {feebasState === "OnFeebasTile" && (
            <FeebasVblankCountField feebasCycle={feebasCycles[0] ?? null} />
          )}
        </>
      )}
      {roamer_states.length > 1 && (
        <FormSelectField<FormState>
          name="roamerState"
          label="Roamer state"
          options={toOptions(roamer_states, formatRoamerStateName)}
        />
      )}
      {mass_outbreak_states.length > 1 && (
        <FormSelectField<FormState>
          name="massOutbreakState"
          label="Mass outbreak state"
          options={toOptions(mass_outbreak_states, formatMassOutbreakStateName)}
        />
      )}
    </FormSection>
  );
};

const LeadCycleSpeedFields = ({
  permitEnablingDebugOptions,
}: {
  permitEnablingDebugOptions: boolean;
}) => {
  const values = useWatch_UNSAFE<FormState>();
  const { setFieldValue } = useFormContext<FormState>();
  const parsedValues = Validator.safeParse(values);

  if (!parsedValues.success) {
    return null;
  }

  const targetSetup = convertFormStateValuesToTargetSetup(parsedValues.data);
  const audioInfluences = targetSetup.cycleOptions.audioInfluences;

  return (
    <Wild3LeadCycleSpeedSelector
      targetSetup={targetSetup}
      feebasCycles={
        parsedValues.data.feebasState === "OnFeebasTile"
          ? (parsedValues.data.feebasCycles[0] ?? null)
          : null
      }
      audioInfluences={audioInfluences}
      setAudioInfluences={(audio) => {
        if (audio.weather !== parsedValues.data.weather) {
          setFieldValue("weather", audio.weather);
        }

        if (audio.playing_song !== parsedValues.data.playingSong) {
          setFieldValue("playingSong", audio.playing_song);
        }
      }}
      permitEnablingDebugOptions={permitEnablingDebugOptions}
      leadCycleSpeed={targetSetup.cycleOptions.leadCycleSpeed}
      setLeadCycleSpeed={(speed) => {
        if (speed !== parsedValues.data.leadCycleSpeed) {
          setFieldValue("leadCycleSpeed", speed);
        }
      }}
      useMgbaCycleTiming={targetSetup.cycleOptions.useMgbaCycleTiming}
      setUseMgbaCycleTiming={(useMgba) =>
        setFieldValue("cycleTiming", useMgba ? "mGBA" : "Retail")
      }
    />
  );
};

export const Wild3TargetSetupInputFields = ({
  permitEnablingDebugOptions = false,
}: {
  permitEnablingDebugOptions?: boolean;
}) => {
  const map = useWatch_UNSAFE<FormState, "map">({ name: "map" });
  const action = useWatch_UNSAFE<FormState, "action">({ name: "action" });
  const feebasState = useWatch_UNSAFE<FormState, "feebasState">({
    name: "feebasState",
  });
  const feebasCycles = useWatch_UNSAFE<FormState, "feebasCycles">({
    name: "feebasCycles",
  });
  const usingPaintingReseeding = useWatch_UNSAFE<
    FormState,
    "usingPaintingReseeding"
  >({
    name: "usingPaintingReseeding",
  });
  const targetFrameBeforePainting = useWatch_UNSAFE<
    FormState,
    "targetFrameBeforePainting"
  >({
    name: "targetFrameBeforePainting",
  });
  const targetAdvance = useWatch_UNSAFE<FormState, "targetAdvance">({
    name: "targetAdvance",
  });
  const equivalentInitialAdvs =
    (lcrng_distance(0, targetFrameBeforePainting) + targetAdvance) % 2 ** 32;

  return (
    <Fields
      mapId={map}
      action={action}
      feebasState={feebasState}
      feebasCycles={feebasCycles}
      usingPaintingReseeding={usingPaintingReseeding}
      equivalentInitialAdvs={equivalentInitialAdvs}
      permitEnablingDebugOptions={permitEnablingDebugOptions}
    />
  );
};

export const Wild3TargetSetupInput = ({
  setTargetSetup,
  prefill,
  showAdvancedByDefault = false,
  permitEnablingDebugOptions = false,
}: Props) => {
  const onSubmit: ToolFormSubmit<FormState> = async (values) => {
    const targetSetup = convertFormStateValuesToTargetSetup(values);
    const feebasCycles =
      values.feebasState === "OnFeebasTile"
        ? (values.feebasCycles[0] ?? null)
        : null;
    const { content } = await calculateTargetSetupResult(
      targetSetup,
      targetSetup.cycleOptions.useAdvancedCycleOptions
        ? targetSetup.cycleOptions.leadCycleSpeed
        : null,
      targetSetup.cycleOptions.audioInfluences,
      feebasCycles,
      false,
      !targetSetup.cycleOptions.useAdvancedCycleOptions,
      targetSetup.cycleOptions.useMgbaCycleTiming,
    );
    setTargetSetup(content == null ? null : targetSetup, feebasCycles);
  };

  const initialValues = getInitialValues();
  initialValues.useAdvancedCycleOptions = showAdvancedByDefault;
  if (prefill != null) {
    initialValues.map = prefill.map;
    initialValues.action = prefill.action;
    initialValues.feebasState = prefill.feebasState;
    initialValues.feebasVblankCount = prefill.feebasVblankCount;
    initialValues.roamerState = prefill.roamerState;
    initialValues.massOutbreakState = prefill.massOutbreakState;
    initialValues.leadIdx = gen3Leads.findIndex((lead) =>
      isEqual(lead, prefill.lead),
    );
    initialValues.usingPaintingReseeding =
      prefill.targetPaintingAdvs.before !== 0;
    initialValues.targetFrameBeforePainting =
      prefill.targetPaintingAdvs.before || 1;
    initialValues.targetAdvance = prefill.targetPaintingAdvs.after;
    initialValues.targetMethod = prefill.targetMethod;
    initialValues.requiresWhiteFlute = prefill.requiresWhiteFlute;
    initialValues.safariPokeblock = prefill.safariPokeblock;
    initialValues.feebasCycles =
      prefill.feebasCycles == null ? [] : [prefill.feebasCycles];
    initialValues.useAutomaticFeebasVblankCount =
      prefill.feebasState !== "OnFeebasTile" ||
      prefill.feebasVblankCount == null;
    initialValues.useAdvancedCycleOptions = true;
    initialValues.weather = prefill.audioInfluences.weather;
    initialValues.playingSong = prefill.audioInfluences.playing_song;
  }

  return (
    <ToolForm<FormState, never>
      validationSchema={Validator}
      initialValues={initialValues}
      onSubmit={onSubmit}
      submitTrackerId="wild3_calib_target"
      rowKey="uid"
      submitButtonLabel="Calculate Target"
    >
      <Wild3TargetSetupInputFields
        permitEnablingDebugOptions={permitEnablingDebugOptions}
      />
    </ToolForm>
  );
};
