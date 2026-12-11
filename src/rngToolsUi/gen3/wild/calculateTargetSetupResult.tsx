import {
  AbilityType,
  rngTools,
  Species,
  Wild3GeneratorMonResult,
  Wild3GeneratorOptions,
  Wild3InitialCycleDistribution,
} from "~/rngTools";
import { AVERAGE_LEAD_CYCLE_SPEED } from "./wild3LeadCycleSpeedInput";
import { TargetSetup } from "./wild3TargetSetupInput";
import {
  getPkmFilterInitialValues,
  pkmFilterFieldsToRustInput,
} from "~/components/form/pokemon/pkmFilterFields";
import {
  gen3PkmFilterFieldsToRustInput,
  getGen3PkmFilterInitialValues,
} from "~/components/form/pokemon/gen3PkmFilterFields";
import { emeraldWildGameData } from "./wild3CalibCaughtMon";
import { nature_from_pid } from "~/types";
import { formatProbability } from "~/utils/formatProbability";
import { formatHex } from "~/utils/formatHex";
import { Flex, Icon, PokemonName, Typography } from "~/components";

import {
  getWild3InitialCycleDistributionForSetup,
  normalizeWild3AudioInfluences,
} from "./wild3AudioInfluences";

const COMMON_LEAD_CYCLE_SPEEDS = [608, 868] as const;

const getProbabilityInfo = async (
  res: Wild3GeneratorMonResult,
  lead_cycle_speed: number,
  distribution: Wild3InitialCycleDistribution,
  useCommonRange: boolean,
) => {
  const cycleRange = res.cycle_range;
  if (cycleRange == null) {
    return null;
  }

  const lead_cycle_speeds =
    useCommonRange && lead_cycle_speed !== 0
      ? COMMON_LEAD_CYCLE_SPEEDS
      : [lead_cycle_speed];
  const probabilities = await Promise.all(
    lead_cycle_speeds.map(async (speed) => {
      const info = await rngTools.calculate_cycle_data_for_specific_lead_spd(
        cycleRange,
        speed,
        distribution,
      );

      return info.method_probability;
    }),
  );
  const lower = formatProbability(Math.min(...probabilities));
  const upper = formatProbability(Math.max(...probabilities));
  const likelihood = lower === upper ? lower : `${lower}–${upper}`;

  return (
    <Flex mt={10} vertical>
      <div>
        {likelihood === "0%" && (
          <Typography.Text type="warning">
            <Icon
              name="WarningOutline"
              aria-label="Warning: zero likelihood"
              marginRight={4}
            />
          </Typography.Text>
        )}
        {likelihood} likelihood to hit method {res.method}.
      </div>
    </Flex>
  );
};

/** Example of return values: Sturdy, Sturdy (1), Sturdy (2), First, Second */
export const getAbilityDisplayStr = async (species: Species, pid: number) => {
  const abilityType = await rngTools.get_ability_type_from_gen3_pid(pid);

  return getAbilityDisplayStrFromAbType(species, abilityType);
};

/** Example of return values: Sturdy, Sturdy (1), Sturdy (2), First, Second */
export const getAbilityDisplayStrFromAbType = async (
  species: Species,
  abilityType: AbilityType,
) => {
  const abilities = await rngTools.get_species_abilities(species);
  const suffix =
    abilities[0] === abilities[1]
      ? ` (${abilityType === "First" ? 1 : 2})`
      : ``;
  if (abilityType === "First") {
    return abilities[0] == null ? abilityType : `${abilities[0]}${suffix}`;
  }
  if (abilityType === "Second") {
    return abilities[0] == null && abilities[1] == null
      ? abilityType
      : `${abilities[1] ?? abilities[0]}${suffix}`;
  }
  if (abilityType === "Hidden") {
    return abilityType;
  }
  return "";
};

export const calculateTargetSetupResult = async ({
  targetSetup,
  showProbabilityInfo = true,
}: {
  targetSetup: TargetSetup;
  showProbabilityInfo?: boolean;
}) => {
  const map_data = emeraldWildGameData.maps_data.find(
    (map) => map.map_id === targetSetup.map,
  );

  if (map_data == null) {
    return { content: null, hasEncounter: false };
  }

  const { cycleOptions, feebasCycle } = targetSetup;
  const { audioInfluences, useAdvancedCycleOptions, considerMgbaCycleTiming } =
    cycleOptions;
  const leadCycleSpeed = useAdvancedCycleOptions
    ? cycleOptions.leadCycleSpeed
    : null;
  const useCommonRange = !useAdvancedCycleOptions;
  const validatedAudioInfluences = normalizeWild3AudioInfluences(
    targetSetup.map,
    targetSetup.action,
    audioInfluences,
  );
  const { initial_cycle_opts, initial_cycle_distr } =
    getWild3InitialCycleDistributionForSetup({
      map: targetSetup.map,
      action: targetSetup.action,
      ...validatedAudioInfluences,
      feebasCycles: feebasCycle,
      feebasVblankCount: targetSetup.feebasVblankCount,
    });

  if (initial_cycle_opts == null) {
    return { content: null, hasEncounter: false };
  }

  const opts: Wild3GeneratorOptions = {
    tid: 0,
    sid: 0,
    map_idx: 0,
    action: targetSetup.action,
    methods: [targetSetup.targetMethod],
    lead: targetSetup.lead,
    filter: pkmFilterFieldsToRustInput(getPkmFilterInitialValues()),
    gen3_filter: gen3PkmFilterFieldsToRustInput(
      getGen3PkmFilterInitialValues(),
      null,
    ),
    using_white_flute: targetSetup.requiresWhiteFlute,
    roamer_state: targetSetup.roamerState,
    mass_outbreak_state: targetSetup.massOutbreakState,
    feebas_state: targetSetup.feebasState,
    feebas_vblank_count: targetSetup.feebasVblankCount,
    cycle_opts:
      leadCycleSpeed == null
        ? {
            Searching: {
              ...initial_cycle_opts,
              generate_even_if_impossible: true,
              consider_rng_manipulated_lead_pid: true,
            },
          }
        : {
            LikelihoodForLead: {
              ...initial_cycle_opts,
              lead_cycle_spd: leadCycleSpeed,
            },
          },
    safari_pokeblock:
      targetSetup.safariPokeblock != null
        ? {
            Specific: targetSetup.safariPokeblock,
          }
        : null,
    consider_mgba_cycle_timing: considerMgbaCycleTiming,
  };

  const genRes = await rngTools.generate_wild3_wasm(
    targetSetup.targetPaintingAdvs.before,
    targetSetup.targetPaintingAdvs.after,
    opts,
    map_data,
  );

  if (genRes.mon_results.length === 0) {
    if (targetSetup.action === "RockSmash") {
      return {
        content: (
          <div>No Pokémon encounter when using Rock Smash with that setup.</div>
        ),
        hasEncounter: false,
      };
    }
    if (targetSetup.feebasState === "OnFeebasTile") {
      return {
        content: (
          <div>
            {targetSetup.feebasVblankCount == null
              ? "The target Pokémon is not Feebas, but that setup results in a Feebas."
              : "The target Pokémon is Feebas, but that setup doesn't result in a Feebas."}
          </div>
        ),
        hasEncounter: false,
      };
    }
    return { content: null, hasEncounter: false };
  }

  const res = genRes.mon_results[0];
  const encounter = await rngTools.get_encounter_for_wild3_map_game_data(
    map_data,
    targetSetup.action,
    res.encounter_idx,
  );
  if (encounter == null) {
    return { content: null, hasEncounter: false };
  }

  const { species } = encounter.species_data;

  const nature = nature_from_pid(res.pid);

  const stats = await rngTools.calculate_stats(
    species,
    res.lvl,
    nature,
    res.ivs,
    { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
  );

  const gender = await rngTools.get_species_gender_from_pid(species, res.pid);
  const { ivs } = res;

  const probabilityInfo = showProbabilityInfo
    ? await getProbabilityInfo(
        res,
        leadCycleSpeed ??
          (targetSetup.lead === "Egg" ? 0 : AVERAGE_LEAD_CYCLE_SPEED),
        initial_cycle_distr,
        useCommonRange,
      )
    : null;
  const abilityStr = await getAbilityDisplayStr(species, res.pid);

  return {
    content: (
      <Flex vertical>
        <div>
          <PokemonName species={species} />, Lvl {res.lvl}, {gender},{" "}
          {abilityStr}, {nature}, HP {stats.hp}, ATK {stats.atk}, DEF{" "}
          {stats.def}, SPA {stats.spa}, SPD {stats.spd}, SPE {stats.spe}
        </div>
        <div>
          PID: {formatHex(res.pid)}, IVS: {ivs.hp}/{ivs.atk}/{ivs.def}/{ivs.spa}
          /{ivs.spd}/{ivs.spe}
        </div>
        {probabilityInfo}
      </Flex>
    ),
    hasEncounter: true,
    species,
  };
};
