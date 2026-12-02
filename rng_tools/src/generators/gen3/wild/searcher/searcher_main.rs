use std::collections::HashMap;

use itertools::{Itertools, iproduct};
use serde::{Deserialize, Serialize};
use tsify::Tsify;
use wasm_bindgen::prelude::*;

use super::super::{
    Wild3FeebasState, Wild3GeneratorMonResult, Wild3GeneratorOptions, Wild3MassOutbreakState,
    Wild3RoamerState, generate_wild3,
};
use crate::{
    AbilityType, Gender, HiddenPower, Ivs, Nature, PkmFilter, ShinyType, Species,
    gen3::{
        Gen3Lead, Gen3Method, Gen3PkmFilter, SpeciesData, Wild3GeneratorCycleOpts,
        Wild3InitialCycleDistribution, search_wild3_naive, search_wild3_reverse,
        searcher_painter::Wild3PaintingOpts,
        wild::{
            Wild3Action, Wild3EncounterGameData, Wild3EncounterIndex, Wild3MapGameData,
            Wild3PlayingSong, Wild3SearcherCycleDataByLead, Wild3Weather,
            calculate_cycle_data_by_lead,
        },
    },
    gen3_shiny,
    rng::{StateIterator, lcrng::Pokerng},
};

#[derive(Debug, Clone, PartialEq, Tsify, Serialize, Deserialize)]
#[tsify(into_wasm_abi, from_wasm_abi)]
pub struct Wild3MapSetups {
    pub map_data: Wild3MapGameData,
    pub actions: Vec<Wild3Action>,
    pub roamer_states: Vec<Wild3RoamerState>,
    pub mass_outbreak_states: Vec<Wild3MassOutbreakState>,
    pub feebas_states: Vec<Wild3FeebasState>,
}

impl Default for Wild3MapSetups {
    fn default() -> Self {
        Self {
            map_data: Wild3MapGameData::default(),
            actions: vec![Wild3Action::SweetScentLand],
            roamer_states: vec![Wild3RoamerState::Inactive],
            mass_outbreak_states: vec![Wild3MassOutbreakState::Inactive],
            feebas_states: vec![Wild3FeebasState::NotInMap],
        }
    }
}

impl Wild3MapSetups {
    pub fn get_all_encounters_game_data(&self) -> Vec<&Wild3EncounterGameData> {
        let mut encounter_game_datas: Vec<&Wild3EncounterGameData> = vec![];

        encounter_game_datas.extend(
            self.map_data
                .slots_by_action
                .iter()
                .flatten()
                .collect::<Vec<_>>(),
        );

        if let Some(feebas) = self.map_data.feebas.as_ref() {
            encounter_game_datas.push(feebas);
        }
        encounter_game_datas.extend(
            self.map_data
                .mass_outbreaks
                .iter()
                .map(|mass_outbreak| &mass_outbreak.encounter_data),
        );
        encounter_game_datas.extend(
            self.map_data
                .roamers
                .iter()
                .map(|roamer| &roamer.encounter_data),
        );

        encounter_game_datas
    }

    pub fn get_encounter_species_data(&self, species: Species) -> Option<SpeciesData> {
        for encounter_game_data in self.get_all_encounters_game_data() {
            if encounter_game_data.species_data.species == species {
                return Some(SpeciesData { species });
            }
        }
        None
    }
}

/**
 * When searching a target setup, Wild3SafariPokeblockSearchOpt should be None, SoloOnly or All.
 * When calibrating, Wild3SafariPokeblockSearchOpt should be None or Specific.
 */
#[derive(Debug, Default, Clone, Copy, PartialEq, Tsify, Serialize, Deserialize)]
#[tsify(into_wasm_abi, from_wasm_abi)]
#[repr(u8)]
pub enum Wild3SafariPokeblockSearchOpt {
    #[default]
    None,
    SoloOnly,
    All,
    Specific([u8; 5]),
}

#[derive(Debug, Default, Clone, PartialEq, Tsify, Serialize, Deserialize)]
#[tsify(into_wasm_abi, from_wasm_abi)]
pub enum Wild3SearcherCycleOpts {
    #[default]
    Inactive,
    SearchNewTarget {
        consider_weather: bool,
        consider_bike: bool,
        consider_rng_manipulated_lead_pid: bool,
        generate_even_if_impossible: bool, // different than Inactive because it still generates likelihood
        use_cycle_timing_from_mgba: bool,
    },
    Calibrate {
        weather: Wild3Weather,
        playing_song: Wild3PlayingSong,
        lead_cycle_speed: usize,
        use_cycle_timing_from_mgba: bool,
    },
}

impl Wild3SearcherCycleOpts {
    pub fn generate_even_if_impossible(&self) -> bool {
        !matches!(
            self,
            Self::SearchNewTarget {
                generate_even_if_impossible: false,
                ..
            }
        )
    }
    pub fn use_cycle_timing_from_mgba(&self) -> bool {
        matches!(
            self,
            Self::SearchNewTarget {
                use_cycle_timing_from_mgba: true,
                ..
            } | Self::Calibrate {
                use_cycle_timing_from_mgba: true,
                ..
            }
        )
    }
    fn get_min_max_cycle_from_distrs(
        distrs: &[&Wild3InitialCycleDistribution],
        feebas_vblank_count: Option<usize>,
    ) -> (usize, usize) {
        distrs
            .iter()
            .filter(|calibration| calibration.feebas_vblank_count == feebas_vblank_count)
            .map(|calibration| (calibration.min, calibration.max))
            .reduce(|(min, max), (next_min, next_max)| (min.min(next_min), max.max(next_max)))
            .unwrap_or_else(|| {
                Wild3InitialCycleDistribution::new_default(Wild3Action::SweetScentLand).to_min_max()
            })
    }

    pub fn generator_cycle_opts(
        &self,
        distrs: &[&Wild3InitialCycleDistribution],
        feebas_vblank_count: Option<usize>,
    ) -> Wild3GeneratorCycleOpts {
        if matches!(self, Self::Inactive) {
            return Wild3GeneratorCycleOpts::Inactive;
        }

        let min_max_initial_cycle =
            Self::get_min_max_cycle_from_distrs(distrs, feebas_vblank_count);

        match self {
            Self::Inactive => Wild3GeneratorCycleOpts::Inactive,
            Self::SearchNewTarget {
                consider_rng_manipulated_lead_pid,
                generate_even_if_impossible,
                ..
            } => Wild3GeneratorCycleOpts::Searching {
                min_max_initial_cycle,
                generate_even_if_impossible: *generate_even_if_impossible,
                consider_rng_manipulated_lead_pid: *consider_rng_manipulated_lead_pid,
            },
            Self::Calibrate {
                lead_cycle_speed, ..
            } => Wild3GeneratorCycleOpts::LikelihoodForLead {
                lead_cycle_spd: *lead_cycle_speed,
                min_max_initial_cycle,
            },
        }
    }

    /** Always returns at least 1 value. Returns both non-feebas and feebas distributions. */
    pub fn get_initial_cycle_distrs<'a>(
        &self,
        map_data: &'a Wild3MapGameData,
        action: Wild3Action,
    ) -> Vec<&'a Wild3InitialCycleDistribution> {
        let default = Wild3InitialCycleDistribution::new_default(action);

        match self {
            Self::Inactive => vec![default],
            Self::SearchNewTarget {
                consider_bike,
                consider_weather,
                ..
            } => {
                let list = map_data
                    .initial_cycle_distrs
                    .iter()
                    .filter(|init_distr| {
                        init_distr.is_equivalent_action(action)
                            && (*consider_weather || init_distr.weather == Wild3Weather::Sunny)
                            && (*consider_bike
                                || init_distr.playing_song != Wild3PlayingSong::BikeSong)
                    })
                    .collect_vec();

                if !list.is_empty() {
                    list
                } else {
                    vec![default]
                }
            }

            Self::Calibrate {
                weather,
                playing_song,
                ..
            } => {
                let list = map_data
                    .initial_cycle_distrs
                    .iter()
                    .filter(|init_distr| {
                        init_distr.is_equivalent_action(action)
                            && init_distr.playing_song == *playing_song
                            && init_distr.weather == *weather
                    })
                    .collect_vec();

                if !list.is_empty() {
                    list
                } else {
                    vec![default]
                }
            }
        }
    }
}

#[derive(Debug, Clone, PartialEq, Tsify, Serialize, Deserialize)]
#[tsify(into_wasm_abi, from_wasm_abi)]
pub struct Wild3SearcherOptions {
    pub initial_seed: u32,
    pub tid: u16,
    pub sid: u16,
    pub initial_advances: usize,
    pub max_advances: usize,
    /** max_result_count limits PID path groups (number of distinct PID/IVs Pokémon). It doesn't limit the number of setups for each distinct Pokémon. */
    pub max_result_count: usize,
    pub filter: PkmFilter,
    pub gen3_filter: Gen3PkmFilter,
    pub leads: Vec<Gen3Lead>,
    pub map_setups: Vec<Wild3MapSetups>,
    pub methods: Vec<Gen3Method>,
    pub cycle_opts: Wild3SearcherCycleOpts,
    pub painting_opts: Option<Wild3PaintingOpts>,
    pub using_white_flute: bool,
    pub considered_safari_pokeblocks: Wild3SafariPokeblockSearchOpt,
}

impl Default for Wild3SearcherOptions {
    fn default() -> Self {
        Self {
            initial_seed: 0,
            tid: 0,
            sid: 0,
            initial_advances: 0,
            max_advances: 0,
            max_result_count: 0,
            filter: PkmFilter::default(),
            gen3_filter: Gen3PkmFilter::default(),
            leads: vec![],
            map_setups: vec![Wild3MapSetups::default()],
            methods: vec![],
            cycle_opts: Wild3SearcherCycleOpts::default(),
            painting_opts: None,
            using_white_flute: true,
            considered_safari_pokeblocks: Wild3SafariPokeblockSearchOpt::default(),
        }
    }
}

#[derive(Debug, Clone, Default, PartialEq, Tsify, Serialize, Deserialize)]
#[tsify(into_wasm_abi, from_wasm_abi)]
pub struct Wild3SearcherResultMon {
    pub pid: u32,
    pub ivs: Ivs,
    pub method: Gen3Method,
    pub encounter_idx: Wild3EncounterIndex,
    pub lvl: u8,
    pub cycle_data_by_lead: Option<Wild3SearcherCycleDataByLead>,
    pub used_safari_pokeblock: Option<[u8; 5]>,

    pub species: Species,

    // derived from pid
    pub ability: AbilityType,
    pub gender: Gender,
    pub nature: Nature,
    pub shiny: ShinyType,

    // derived from ivs
    pub hidden_power: HiddenPower,

    // from generator options
    /** advance is distance from initial_seed to seed. initial_seed is 0 if searcher finds painting seed */
    pub advance: usize,
    pub seed: u32,
    pub lead: Gen3Lead,
    pub map_idx: usize,
    pub action: Wild3Action,
    pub roamer_state: Wild3RoamerState,
    pub feebas_state: Wild3FeebasState,
    pub feebas_vblank_count: Option<usize>,
    pub mass_outbreak_state: Wild3MassOutbreakState,
}

impl Wild3SearcherResultMon {
    pub fn new(
        gen_res: &Wild3GeneratorMonResult,
        gen_opts: &Wild3GeneratorOptions,
        seed: u32,
        advance: usize,
        encounter: &Wild3EncounterGameData,
        initial_cycle_distrs: &[&Wild3InitialCycleDistribution],
    ) -> Wild3SearcherResultMon {
        let cycle_data_by_lead = gen_res.cycle_range.map(|cycle_range| {
            let is_egg = matches!(gen_opts.lead, Gen3Lead::Egg);
            let lead_cycle_spd = gen_opts.cycle_opts.lead_cycle_spd();

            calculate_cycle_data_by_lead(&cycle_range, is_egg, lead_cycle_spd, initial_cycle_distrs)
        });

        Wild3SearcherResultMon {
            pid: gen_res.pid,
            ivs: gen_res.ivs,
            method: gen_res.method,
            encounter_idx: gen_res.encounter_idx,
            lvl: gen_res.lvl,
            cycle_data_by_lead,
            used_safari_pokeblock: gen_res.used_safari_pokeblock,
            species: encounter.species_data.species,
            shiny: gen3_shiny(gen_res.pid, gen_opts.tid, gen_opts.sid),
            nature: Nature::from_pid(gen_res.pid),
            ability: AbilityType::from_gen3_pid(gen_res.pid),
            gender: encounter
                .species_data
                .gender_ratio()
                .gender_from_pid(gen_res.pid),
            hidden_power: HiddenPower::from_ivs(&gen_res.ivs),
            advance,
            seed,
            map_idx: gen_opts.map_idx,
            lead: gen_opts.lead,
            action: gen_opts.action,
            roamer_state: gen_opts.roamer_state,
            feebas_state: gen_opts.feebas_state,
            feebas_vblank_count: gen_opts.feebas_vblank_count,
            mass_outbreak_state: gen_opts.mass_outbreak_state,
        }
    }
}

// Workaround because it's not possible to return Vec<Vec<T>> in wasm
#[derive(Debug, Clone, Default, PartialEq, Tsify, Serialize, Deserialize)]
#[tsify(into_wasm_abi, from_wasm_abi)]
pub struct VecWrapperForWasm {
    pub vec: Vec<Wild3SearcherResultMon>,
}

/**
 *  The returned vector contains the results by pid_path
 * (all the results that give the same Pokémon outcome are grouped together).
 * */
#[wasm_bindgen]
pub fn search_wild3(opts: &Wild3SearcherOptions) -> Vec<VecWrapperForWasm> {
    if !has_possible_level_encounter(opts) {
        return vec![];
    }

    let res = if does_search_wild3_reverse_support_options(opts) {
        search_wild3_reverse(opts)
    } else {
        search_wild3_naive(opts)
    };

    split_by_pid_path(res)
}

fn has_possible_level_encounter(opts: &Wild3SearcherOptions) -> bool {
    if opts.gen3_filter.min_lvl.is_none() && opts.gen3_filter.max_lvl.is_none() {
        return true;
    }

    let min_lvl = opts.gen3_filter.min_lvl.unwrap_or(0);
    let max_lvl = opts.gen3_filter.max_lvl.unwrap_or(u8::MAX);
    let matches = |encounter: &Wild3EncounterGameData| {
        opts.gen3_filter
            .species
            .is_none_or(|species| encounter.species_data.species == species)
            && encounter.min_level <= max_lvl
            && encounter.max_level >= min_lvl
    };

    opts.map_setups
        .iter()
        .flat_map(Wild3MapSetups::get_all_encounters_game_data)
        .any(matches)
}

pub fn does_search_wild3_reverse_support_options(opts: &Wild3SearcherOptions) -> bool {
    if opts.methods.contains(&Gen3Method::Wild5) {
        return false;
    }

    if opts.gen3_filter.species.is_none() {
        return false;
    }

    // Fishing a non-Feebas Pokémon in the feebas map is not supported.
    if opts.gen3_filter.species != Some(Species::Feebas)
        && opts.map_setups.iter().any(|map_setup| {
            map_setup.map_data.feebas.is_some()
                && map_setup.actions.iter().any(|action| action.is_fishing())
        })
    {
        return false;
    }

    true
}

fn split_by_pid_path(results: Vec<Wild3SearcherResultMon>) -> Vec<VecWrapperForWasm> {
    let mut groups: Vec<VecWrapperForWasm> = Vec::new();
    let mut group_indices = HashMap::new();
    for result in results {
        let ivs = result.ivs;
        let key = (
            result.pid,
            [ivs.hp, ivs.atk, ivs.def, ivs.spa, ivs.spd, ivs.spe],
        );
        let index = *group_indices.entry(key).or_insert_with(|| {
            groups.push(VecWrapperForWasm { vec: vec![] });
            groups.len() - 1
        });
        groups[index].vec.push(result);
    }
    groups
}

/**
 *  The returned vector contains the results by distance from min_initial_seed.
 *  Ex: vector[4] contains the results for seed min_initial_seed + 4.
 * */
#[wasm_bindgen]
pub fn search_wild3_with_initial_advances_range(
    opts: &Wild3SearcherOptions,
    min_initial_seed: u32,
    max_initial_seed: u32,
) -> Vec<VecWrapperForWasm> {
    (min_initial_seed..=max_initial_seed)
        .map(|initial_seed| {
            let mut new_opts = opts.clone();
            new_opts.initial_seed = initial_seed;
            search_wild3_reverse(&new_opts)
        })
        .map(|vec| VecWrapperForWasm { vec })
        .collect_vec()
}

#[path = "searcher_naive.rs"]
pub mod searcher_naive;

#[path = "searcher_reverse.rs"]
pub mod searcher_reverse;
