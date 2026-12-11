use serde::{Deserialize, Serialize};
use tsify::Tsify;
use wasm_bindgen::prelude::*;

use crate::{
    Ivs, PkmFilter,
    gen3::{
        CycleAndModCount, CycleFrameCounter, CycleRange, Gen3Lead, Gen3Method, Gen3PkmFilter,
        Wild3Action, Wild3EncounterIndex, Wild3FeebasState, Wild3MapGameData,
        Wild3MassOutbreakState, Wild3PlayingSong, Wild3RoamerState, Wild3SafariPokeblockGenOpt,
        generate_wild3_internal,
    },
    rng::lcrng::Pokerng,
};

pub const INFINITE_CYCLE: usize = 10_000_000;
pub const VBLANK_FREQ: usize = 280_896;

// The generator doesn't evaluate relative likelihood. It only differentiates between possible and impossible methods.
// Precise likelihood is evaluated in the cycle_data_calculator.rs

#[derive(Debug, Clone, Default, PartialEq, Tsify, Serialize, Deserialize)]
#[tsify(into_wasm_abi, from_wasm_abi)]
pub enum Wild3GeneratorCycleOpts {
    #[default]
    Inactive,
    Searching {
        min_max_initial_cycle: (usize, usize),
        generate_even_if_impossible: bool,
        consider_rng_manipulated_lead_pid: bool,
    },
    LikelihoodForLead {
        min_max_initial_cycle: (usize, usize),
        lead_cycle_spd: usize,
    },
    CycleAtMomentNoEmuLog {
        initial_cycle: usize,
        playing_song: Wild3PlayingSong,
        lead_cycle_spd: usize,
    },
    CycleAtMomentWithEmuLog {
        lead_cycle_spd: usize,
        initial_cycle: usize,
        vblank_cycles: Vec<usize>,
    },
}

impl Wild3GeneratorCycleOpts {
    pub fn lead_cycle_spd(&self) -> Option<usize> {
        match self {
            Self::LikelihoodForLead { lead_cycle_spd, .. }
            | Self::CycleAtMomentNoEmuLog { lead_cycle_spd, .. }
            | Self::CycleAtMomentWithEmuLog { lead_cycle_spd, .. } => Some(*lead_cycle_spd),
            _ => None,
        }
    }
    pub fn feebas_min_max_cycle(&self) -> (usize, usize) {
        match self {
            Self::Searching {
                min_max_initial_cycle,
                ..
            }
            | Self::LikelihoodForLead {
                min_max_initial_cycle,
                ..
            } => *min_max_initial_cycle,
            Self::CycleAtMomentNoEmuLog { initial_cycle, .. }
            | Self::CycleAtMomentWithEmuLog { initial_cycle, .. } => {
                (*initial_cycle, *initial_cycle)
            }
            _ => (0, 0),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Tsify, Serialize, Deserialize)]
#[tsify(into_wasm_abi, from_wasm_abi)]
pub struct Wild3GeneratorOptions {
    pub tid: u16,
    pub sid: u16,
    pub map_idx: usize,
    pub action: Wild3Action,
    pub methods: Vec<Gen3Method>,
    pub lead: Gen3Lead,
    pub filter: PkmFilter,
    pub gen3_filter: Gen3PkmFilter,
    pub cycle_opts: Wild3GeneratorCycleOpts,
    pub consider_mgba_cycle_timing: bool,
    pub roamer_state: Wild3RoamerState,
    pub mass_outbreak_state: Wild3MassOutbreakState,
    pub feebas_state: Wild3FeebasState,
    pub feebas_vblank_count: Option<usize>,
    pub using_white_flute: bool,
    pub safari_pokeblock: Option<Wild3SafariPokeblockGenOpt>,
}

impl Default for Wild3GeneratorOptions {
    fn default() -> Self {
        Self {
            tid: 0,
            sid: 0,
            map_idx: 0,
            action: Wild3Action::default(),
            methods: vec![],
            lead: Gen3Lead::default(),
            filter: PkmFilter::default(),
            gen3_filter: Gen3PkmFilter::default(),
            cycle_opts: Wild3GeneratorCycleOpts::default(),
            roamer_state: Wild3RoamerState::default(),
            mass_outbreak_state: Wild3MassOutbreakState::default(),
            feebas_state: Wild3FeebasState::default(),
            feebas_vblank_count: None,
            using_white_flute: true,
            consider_mgba_cycle_timing: true,
            safari_pokeblock: None,
        }
    }
}

impl Wild3GeneratorOptions {
    pub fn pick_cycle(&self, cycle_mgba: usize, cycle_retail: usize) -> usize {
        if self.consider_mgba_cycle_timing {
            cycle_mgba
        } else {
            cycle_retail
        }
    }
}

#[derive(Clone, Debug, Default, PartialEq, Tsify, Serialize, Deserialize)]
#[tsify(into_wasm_abi, from_wasm_abi)]
pub struct Wild3GeneratorMonResult {
    pub encounter_idx: Wild3EncounterIndex,
    pub pid: u32,
    pub ivs: Ivs,
    pub lvl: u8,
    pub method: Gen3Method,
    pub cycle_range: Option<CycleRange<CycleAndModCount>>,
    pub used_safari_pokeblock: Option<[u8; 5]>,
}

#[derive(Clone, Debug, Tsify, Serialize, Deserialize)]
#[tsify(into_wasm_abi, from_wasm_abi)]
pub struct Wild3GeneratorResults {
    pub mon_results: Vec<Wild3GeneratorMonResult>,
    pub cycle_counter: CycleFrameCounter,
}

impl Wild3GeneratorResults {
    pub fn empty() -> Wild3GeneratorResults {
        Wild3GeneratorResults {
            mon_results: vec![],
            cycle_counter: CycleFrameCounter::Inactive,
        }
    }
}

#[wasm_bindgen]
pub fn generate_wild3_wasm(
    initial_seed: u32,
    advances: usize,
    opts: &Wild3GeneratorOptions,
    map_data: &Wild3MapGameData,
) -> Wild3GeneratorResults {
    generate_wild3(Pokerng::with_jump(initial_seed, advances), opts, map_data)
}

// Entry point
pub fn generate_wild3(
    rng: Pokerng,
    opts: &Wild3GeneratorOptions,
    map_data: &Wild3MapGameData,
) -> Wild3GeneratorResults {
    generate_wild3_internal(rng, opts, map_data)
}
