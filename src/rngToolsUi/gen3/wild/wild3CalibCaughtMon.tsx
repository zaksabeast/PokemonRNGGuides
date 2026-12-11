import {
  getPkmFilterInitialValues,
  pkmFilterFieldsToRustInput,
} from "~/components/form/pokemon/pkmFilterFields";
import { gen3Methods, isFixedGender } from "~/types";
import {
  Wild3EncounterGameData,
  Wild3MapSetups,
  Wild3SearcherOptions,
} from "~/rngTools";
import {
  getWild3EmeraldGameData,
  withFeebasCycleDistributions,
} from "./data/wild3GameData";
import { getAllFeebasCycleDistributions } from "./data/initial_cycle/feebas_cycle_info";
import type { TargetSetup } from "./wild3TargetSetupInput";
import { isFishingAction, wild3Actions } from "./utils";
import {
  normalizeWild3AudioInfluences,
  type Wild3AudioInfluences,
} from "./wild3AudioInfluences";
import { getIvRangeFromStats } from "~/types/statRange";
import {
  gen3PkmFilterFieldsToRustInput,
  getGen3PkmFilterInitialValues,
} from "~/components/form/pokemon/gen3PkmFilterFields";
import {
  BATTLE_VIDEO_CONFIDENCE_RANGE,
  type FormState,
} from "../pokemonRng/calibCaughtMon";

export const emeraldWildGameData = getWild3EmeraldGameData();

export const createWild3SearcherOptions = async (
  values: FormState,
  targetSetup: TargetSetup,
  feebasCycles: number | null,
  leadCycleSpeed: number,
  audioInfluences: Wild3AudioInfluences,
) => {
  const initial_seed = targetSetup.targetPaintingAdvs.before;

  const initial_advances = Math.max(
    targetSetup.targetPaintingAdvs.after - BATTLE_VIDEO_CONFIDENCE_RANGE,
    0,
  );

  const map_data = emeraldWildGameData.maps_data.find(
    (map) => map.map_id === targetSetup.map,
  );
  if (map_data == null) {
    return null;
  }

  let map_setups: Wild3MapSetups[] = [
    {
      map_data,
      actions: [targetSetup.action],
      roamer_states: [targetSetup.roamerState],
      mass_outbreak_states: [targetSetup.massOutbreakState],
      feebas_states: [targetSetup.feebasState],
    },
  ];

  if (targetSetup.feebasState === "OnFeebasTile" && feebasCycles != null) {
    map_setups = withFeebasCycleDistributions(
      map_setups,
      getAllFeebasCycleDistributions(feebasCycles),
    );
  }

  const minMaxIvs = await getIvRangeFromStats({
    species: values.wildSpecies,
    lvl: values.wildLvl,
    nature: values.nature,
    stats: {
      hp: values.hpStat,
      atk: values.atkStat,
      def: values.defStat,
      spa: values.spaStat,
      spd: values.spdStat,
      spe: values.speStat,
    },
  });

  if (minMaxIvs == null) {
    return null;
  }

  const max_advances = BATTLE_VIDEO_CONFIDENCE_RANGE * 2;
  const opts: Wild3SearcherOptions = {
    initial_seed,
    tid: 0, // doesn't matter
    sid: 0, // doesn't matter
    initial_advances,
    max_advances,
    max_result_count: 2 ** 32 - 1, // No limit
    filter: {
      ...pkmFilterFieldsToRustInput({
        ...getPkmFilterInitialValues(),
        filter_nature: [values.nature],
        filter_gender: isFixedGender(values.wildSpecies) ? null : values.gender,
        filter_ability: values.ability,
      }),
      ...minMaxIvs,
    },
    gen3_filter: gen3PkmFilterFieldsToRustInput(
      {
        ...getGen3PkmFilterInitialValues(),
        filter_min_lvl: values.wildLvl,
        filter_max_lvl: values.wildLvl,
      },
      values.wildSpecies,
    ),
    leads: [targetSetup.lead],
    map_setups,
    methods: gen3Methods,
    cycle_opts: {
      Calibrate: {
        ...normalizeWild3AudioInfluences(
          targetSetup.map,
          targetSetup.action,
          audioInfluences,
        ),
        lead_cycle_speed: leadCycleSpeed,
        consider_mgba_cycle_timing:
          targetSetup.cycleOptions.considerMgbaCycleTiming,
      },
    },
    using_white_flute: targetSetup.requiresWhiteFlute,
    painting_opts: null,
    considered_safari_pokeblocks:
      targetSetup.safariPokeblock == null
        ? "None"
        : {
            Specific: targetSetup.safariPokeblock,
          },
  };

  return opts;
};

export const getPossibleEncountersForMap = (targetSetup: TargetSetup) => {
  const map_data = emeraldWildGameData.maps_data.find(
    (map) => map.map_id === targetSetup.map,
  );
  if (map_data == null) {
    return [];
  }

  const list: Wild3EncounterGameData[] = [
    ...map_data.slots_by_action[wild3Actions.indexOf(targetSetup.action)],
  ];
  if (isFishingAction(targetSetup.action) && map_data.feebas != null) {
    list.push(map_data.feebas);
  }
  if (targetSetup.action === "SweetScentLand") {
    list.push(
      ...map_data.roamers
        .filter((roamer) => roamer.id === targetSetup.roamerState)
        .map((roamer) => roamer.encounter_data),
    );
  }
  if (
    targetSetup.action === "SweetScentLand" ||
    targetSetup.action === "SweetScentWater"
  ) {
    list.push(
      ...map_data.mass_outbreaks
        .filter(
          (mass_outbreak) => mass_outbreak.id === targetSetup.massOutbreakState,
        )
        .map((mass_outbreak) => mass_outbreak.encounter_data),
    );
  }
  return list;
};
