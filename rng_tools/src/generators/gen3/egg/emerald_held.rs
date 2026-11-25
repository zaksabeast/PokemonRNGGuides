use crate::Nature;
use crate::rng::lcrng::Pokerng;
use crate::rng::{Rng, StateIterator};
use crate::{AbilityType, Gender, ShinyFilter, ShinyType, Species, gen3_shiny};
use num_enum::FromPrimitive;
use serde::{Deserialize, Serialize};
use tsify::Tsify;
use wasm_bindgen::prelude::*;

fn apply_roamer(calibration: usize, has_roamer: bool) -> usize {
    match has_roamer {
        true => calibration.wrapping_add(1),
        false => calibration,
    }
}

fn remove_roamer(calibration: usize, has_roamer: bool) -> usize {
    match has_roamer {
        true => calibration.wrapping_sub(1),
        false => calibration,
    }
}

#[derive(Default, Debug, Clone, Copy, PartialEq, Tsify, Serialize, Deserialize)]
#[tsify(into_wasm_abi, from_wasm_abi)]
pub enum Compatability {
    #[default]
    DontLikeEachOther = 20,
    GetAlong = 50,
    GetAlongVeryWell = 70,
}

#[derive(Debug, Default, Clone, Copy, PartialEq, Eq, Tsify, Serialize, Deserialize)]
#[tsify(into_wasm_abi, from_wasm_abi)]
pub enum RtcBattery {
    Live,
    #[default]
    Dry,
}

#[derive(Debug, Default, Clone, Copy, PartialEq, Eq, Tsify, Serialize, Deserialize)]
#[tsify(into_wasm_abi, from_wasm_abi)]
pub enum MatchCallTiming {
    #[default]
    Possible,
    Blocked,
    Uncertain,
}

const GBA_FRAMES_PER_SECOND: f64 = 59.7275;

// Assumed earliest time between soft resetting and loading the save.
const MIN_LOAD_SECONDS: f64 = 5.0;

// On load, the game stores the RTC minute plus 10, then rejects match calls until the RTC is 10 minutes past that.
// Both checks compare whole RTC minutes, so each edge can land up to a minute early.
const MATCH_CALL_BLOCK_START_SECONDS: f64 = 10.0 * 60.0;
const MATCH_CALL_BLOCK_END_SECONDS: f64 = 20.0 * 60.0;
const RTC_MINUTE_SECONDS: f64 = 60.0;

fn match_call_timing_at(
    held_advance: usize,
    battery: RtcBattery,
    max_load_seconds: u16,
) -> MatchCallTiming {
    if battery == RtcBattery::Dry {
        return MatchCallTiming::Possible;
    }

    let seconds_since_reset = held_advance as f64 / GBA_FRAMES_PER_SECOND;
    let earliest_seconds_since_load = seconds_since_reset - f64::from(max_load_seconds);
    let latest_seconds_since_load = seconds_since_reset - MIN_LOAD_SECONDS;

    let is_never_blocked = latest_seconds_since_load
        <= MATCH_CALL_BLOCK_START_SECONDS - RTC_MINUTE_SECONDS
        || earliest_seconds_since_load >= MATCH_CALL_BLOCK_END_SECONDS;
    if is_never_blocked {
        return MatchCallTiming::Possible;
    }

    let is_always_blocked = earliest_seconds_since_load >= MATCH_CALL_BLOCK_START_SECONDS
        && latest_seconds_since_load < MATCH_CALL_BLOCK_END_SECONDS - RTC_MINUTE_SECONDS;
    if is_always_blocked {
        return MatchCallTiming::Blocked;
    }

    MatchCallTiming::Uncertain
}

fn timed_match_call(
    rng: &mut Pokerng,
    timing: MatchCallTiming,
    has_lightning_rod: bool,
    ordered_trainers: &[PokeNavTrainer],
) -> PokeNavTrainer {
    match timing {
        MatchCallTiming::Blocked => PokeNavTrainer::None,
        MatchCallTiming::Possible | MatchCallTiming::Uncertain => {
            generate_match_call(rng, has_lightning_rod, ordered_trainers)
        }
    }
}

fn passes_match_call_filter(
    filter: Option<PokeNavTrainer>,
    match_call: PokeNavTrainer,
    timing: MatchCallTiming,
) -> bool {
    let Some(filter) = filter else {
        return true;
    };

    filter == match_call || (timing == MatchCallTiming::Uncertain && filter == PokeNavTrainer::None)
}

struct Gen3HeldEggPid {
    advance: usize,
    redraws: usize,
    calibration: usize,
    has_roamer: bool,
    pid: u32,
    match_call: PokeNavTrainer,
    match_call_timing: MatchCallTiming,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Tsify, Serialize, Deserialize)]
#[tsify(into_wasm_abi, from_wasm_abi)]
pub struct Gen3HeldEgg {
    pub advance: usize,
    pub redraws: usize,
    pub has_roamer: bool,
    pub calibration: usize,
    pub pid: u32,
    pub gender: Gender,
    pub shiny: ShinyType,
    pub nature: Nature,
    pub ability: AbilityType,
    pub match_call: PokeNavTrainer,
    pub match_call_timing: MatchCallTiming,
}

impl Gen3HeldEgg {
    fn from_pid(
        egg: &Gen3HeldEggPid,
        species: Species,
        tid: u16,
        sid: u16,
        delay: i16,
        lua_adjustment: bool,
    ) -> Self {
        let pid = egg.pid;
        let mut advance = egg
            .advance
            // Lua scripts are off by 1
            .saturating_add(lua_adjustment as usize);

        if delay > 0 {
            advance = advance.saturating_sub(delay as usize);
        } else {
            advance = advance.saturating_add(delay.unsigned_abs() as usize);
        }

        let gender = match species {
            Species::NidoranF | Species::Illumise => {
                let val = (pid & 0xFFFF) as u16;
                if val < 0x8000 {
                    Gender::Female
                } else {
                    Gender::Male
                }
            }
            _ => species.gender_from_pid(pid),
        };

        Self {
            pid,
            advance,
            gender,
            has_roamer: egg.has_roamer,
            redraws: egg.redraws,
            calibration: egg.calibration,
            nature: Nature::from_pid(pid),
            shiny: gen3_shiny(pid, tid, sid),
            ability: AbilityType::from_gen3_pid(pid),
            match_call: egg.match_call,
            match_call_timing: egg.match_call_timing,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Tsify, Serialize, Deserialize)]
#[tsify(into_wasm_abi, from_wasm_abi)]
pub struct Egg3HeldFilters {
    pub shiny: ShinyFilter,
    pub nature: Vec<Nature>,
    pub ability: Option<AbilityType>,
    pub gender: Option<Gender>,
    pub match_call: Option<PokeNavTrainer>,
}

impl Egg3HeldFilters {
    fn pass_filter(&self, egg: &Gen3HeldEgg) -> bool {
        if !self.shiny.allows(egg.shiny) {
            return false;
        }

        if !self.nature.is_empty() && !self.nature.contains(&egg.nature) {
            return false;
        }

        if let Some(ability) = self.ability
            && egg.ability != ability
        {
            return false;
        }

        if let Some(gender) = self.gender
            && egg.gender != gender
        {
            return false;
        }

        passes_match_call_filter(self.match_call, egg.match_call, egg.match_call_timing)
    }
}

#[derive(Debug, Clone, PartialEq, Tsify, Serialize, Deserialize)]
#[tsify(into_wasm_abi, from_wasm_abi)]
pub struct Egg3HeldOptions {
    pub delay: i16,
    pub initial_advances: usize,
    pub max_advances: usize,
    pub has_roamer: bool,
    pub has_lightning_rod: bool,
    pub battery: RtcBattery,
    pub max_load_seconds: u16,
    pub registered_trainers: Vec<PokeNavTrainer>,
    pub calibration: usize,
    pub min_redraw: usize,
    pub max_redraw: usize,
    pub compatability: Compatability,
    pub tid: u16,
    pub sid: u16,
    pub egg_species: Species,
    pub filters: Egg3HeldFilters,
    pub lua_adjustment: bool,
    pub filter_impossible_to_hit: bool,
}

#[wasm_bindgen]
pub fn emerald_egg_held_states(opts: &Egg3HeldOptions) -> Vec<Gen3HeldEgg> {
    let mut result = StateIterator::new(Pokerng::new(0))
        .enumerate()
        .skip(opts.initial_advances)
        .take(opts.max_advances.saturating_add(1))
        .flat_map(|(advance, rng)| generate_redraw_states(rng, opts, advance))
        .collect::<Vec<Gen3HeldEgg>>();
    result.sort_by_key(|a| a.advance);
    result
}

fn generate_redraw_states(
    mut rng: Pokerng,
    opts: &Egg3HeldOptions,
    advance: usize,
) -> Vec<Gen3HeldEgg> {
    if (rng.rand::<u16>() as u32).wrapping_mul(100) / 0xffff >= (opts.compatability as u32) {
        return vec![];
    }

    let ordered_trainers = order_trainer_list(&opts.registered_trainers);
    let calibration = apply_roamer(opts.calibration, opts.has_roamer);

    let mut generate_state_opts = GenerateStateOpts {
        go: rng,
        ordered_trainers: &ordered_trainers,
        calibration,
        has_roamer: opts.has_roamer,
        has_lightning_rod: opts.has_lightning_rod,
        battery: opts.battery,
        max_load_seconds: opts.max_load_seconds,
        filter_impossible_to_hit: opts.filter_impossible_to_hit,
        advance: 0,
        redraws: 0,
    };

    (opts.min_redraw..=opts.max_redraw)
        .flat_map(|redraw| {
            generate_state_opts.redraws = redraw;
            generate_state_opts.advance = advance;
            let egg_pid = generate_state(&generate_state_opts)?;
            let spread = Gen3HeldEgg::from_pid(
                &egg_pid,
                opts.egg_species,
                opts.tid,
                opts.sid,
                opts.delay,
                opts.lua_adjustment,
            );
            if opts.filters.pass_filter(&spread) {
                Some(spread)
            } else {
                None
            }
        })
        .collect()
}

#[derive(
    Debug, Default, Clone, Copy, PartialEq, Eq, Tsify, Serialize, Deserialize, FromPrimitive,
)]
#[repr(u64)]
pub enum PokeNavTrainer {
    #[default]
    None = 0b0,
    AromaLadyRose = 0b1,
    RuinManiacAndres = 0b10,
    RuinManiacDusty = 0b100,
    TuberLola = 0b1000,
    TuberRicky = 0b10000,
    SisAndBroLilaRoy = 0b100000,
    CoolTrainerCristin = 0b1000000,
    CoolTrainerBrooke = 0b10000000,
    CoolTrainerWilton = 0b100000000,
    HexManiacValerie = 0b1000000000,
    LadyCindy = 0b10000000000,
    BeautyThalia = 0b100000000000,
    BeautyJessica = 0b1000000000000,
    RichBoyWinston = 0b10000000000000,
    PokemaniacSteve = 0b100000000000000,
    SwimmerTony = 0b1000000000000000,
    BlackBeltNob = 0b10000000000000000,
    BlackBeltKoji = 0b100000000000000000,
    GuitaristFernando = 0b1000000000000000000,
    GuitaristDalton = 0b10000000000000000000,
    KindlerBernie = 0b100000000000000000000,
    CamperEthan = 0b1000000000000000000000,
    OldCoupleJohnJay = 0b10000000000000000000000,
    BugManiacJeffrey = 0b100000000000000000000000,
    PsychicCameron = 0b1000000000000000000000000,
    PsychicJacki = 0b10000000000000000000000000,
    GentlemanWalter = 0b100000000000000000000000000,
    SchoolKidKaren = 0b1000000000000000000000000000,
    SchoolKidJerry = 0b10000000000000000000000000000,
    SrAndJrAnnaMeg = 0b100000000000000000000000000000,
    PokefanIsabel = 0b1000000000000000000000000000000,
    PokefanMiguel = 0b10000000000000000000000000000000,
    ExpertTimothy = 0b100000000000000000000000000000000,
    ExpertShelby = 0b1000000000000000000000000000000000,
    YoungsterCalvin = 0b10000000000000000000000000000000000,
    FishermanElliot = 0b100000000000000000000000000000000000,
    TriathleteIsaiah = 0b1000000000000000000000000000000000000,
    TriathleteMaria = 0b10000000000000000000000000000000000000,
    TriathleteAbigail = 0b100000000000000000000000000000000000000,
    TriathleteDylan = 0b1000000000000000000000000000000000000000,
    TriathleteKatelyn = 0b10000000000000000000000000000000000000000,
    TriathleteBenjamin = 0b100000000000000000000000000000000000000000,
    TriathletePablo = 0b1000000000000000000000000000000000000000000,
    DragonTamerNicolas = 0b10000000000000000000000000000000000000000000,
    BirdKeeperRobert = 0b100000000000000000000000000000000000000000000,
    NinjaBoyLao = 0b1000000000000000000000000000000000000000000000,
    BattleGirlCyndy = 0b10000000000000000000000000000000000000000000000,
    ParasolLadyMadeline = 0b100000000000000000000000000000000000000000000000,
    SwimmerJenny = 0b1000000000000000000000000000000000000000000000000,
    PicknickerDiana = 0b10000000000000000000000000000000000000000000000000,
    TwinsAmyLiv = 0b100000000000000000000000000000000000000000000000000,
    SailorErnest = 0b1000000000000000000000000000000000000000000000000000,
    SailorCory = 0b10000000000000000000000000000000000000000000000000000,
    CollectorEdwin = 0b100000000000000000000000000000000000000000000000000000,
    PkmnBreederLydia = 0b1000000000000000000000000000000000000000000000000000000,
    PkmnBreederIsaac = 0b10000000000000000000000000000000000000000000000000000000,
    PkmnBreederGabrielle = 0b100000000000000000000000000000000000000000000000000000000,
    PkmnRangerCatherine = 0b1000000000000000000000000000000000000000000000000000000000,
    PkmnRangerJackson = 0b10000000000000000000000000000000000000000000000000000000000,
    LassHaley = 0b100000000000000000000000000000000000000000000000000000000000,
    BugCatcherJames = 0b1000000000000000000000000000000000000000000000000000000000000,
    HikerTrent = 0b10000000000000000000000000000000000000000000000000000000000000,
    HikerSawyer = 0b100000000000000000000000000000000000000000000000000000000000000,
    YoungCoupleKiraDan = 0b1000000000000000000000000000000000000000000000000000000000000000,
}

fn trainers_from_bits(bits: u64) -> Vec<PokeNavTrainer> {
    (0..64_u64)
        .filter_map(|bit| {
            let mask = 1 << bit;
            match bits & mask != 0 {
                true => Some(PokeNavTrainer::from(mask)),
                false => None,
            }
        })
        .collect()
}

// Using a bit field preserves game's order of trainers
// while not caring about input order from the function caller
// or needing a separate struct of bools.
fn order_trainer_list(trainers: &[PokeNavTrainer]) -> Vec<PokeNavTrainer> {
    let registered_trainers = trainers
        .iter()
        .fold(0, |acc, &trainer| acc | trainer as u64);

    trainers_from_bits(registered_trainers)
}

fn generate_match_call(
    rng: &mut Pokerng,
    has_lightning_rod: bool,
    ordered_trainers: &[PokeNavTrainer],
) -> PokeNavTrainer {
    if ordered_trainers.is_empty() {
        return PokeNavTrainer::None;
    }

    let chance = match has_lightning_rod {
        true => 6,
        false => 3,
    };

    if rng.rand::<u16>() % 10 < chance {
        let rand = (rng.rand::<u16>() as usize) % ordered_trainers.len();
        return ordered_trainers.get(rand).copied().unwrap_or_default();
    }

    PokeNavTrainer::None
}

#[derive(Default, Debug, Clone, PartialEq, Tsify, Serialize, Deserialize)]
#[tsify(into_wasm_abi, from_wasm_abi)]
pub struct NoEggMatchCallOpts {
    seed: u32,
    initial_advances: usize,
    calibration: usize,
    max_advances: usize,
    has_lightning_rod: bool,
    battery: RtcBattery,
    max_load_seconds: u16,
    has_roamer: bool,
    registered_trainers: Vec<PokeNavTrainer>,
    match_call_filter: Option<PokeNavTrainer>,
}

#[derive(Default, Debug, Clone, PartialEq, Tsify, Serialize, Deserialize)]
#[tsify(into_wasm_abi, from_wasm_abi)]
pub struct NoEggMatchCall {
    advance: usize,
    match_call: PokeNavTrainer,
    match_call_timing: MatchCallTiming,
}

#[wasm_bindgen]
pub fn generate_no_egg_match_calls(opts: NoEggMatchCallOpts) -> Vec<NoEggMatchCall> {
    let rng = Pokerng::new(opts.seed);
    let ordered_trainers = order_trainer_list(&opts.registered_trainers);
    let skip = apply_roamer(opts.calibration, opts.has_roamer);

    StateIterator::new(rng)
        .skip(skip)
        .enumerate()
        .skip(opts.initial_advances)
        .take(opts.max_advances.saturating_add(1))
        .map(|(advance, mut rng)| {
            let match_call_timing =
                match_call_timing_at(advance, opts.battery, opts.max_load_seconds);
            let match_call = timed_match_call(
                &mut rng,
                match_call_timing,
                opts.has_lightning_rod,
                &ordered_trainers,
            );

            NoEggMatchCall {
                advance,
                match_call,
                match_call_timing,
            }
        })
        .filter(|call| {
            passes_match_call_filter(
                opts.match_call_filter,
                call.match_call,
                call.match_call_timing,
            )
        })
        .collect()
}

struct GenerateStateOpts<'a> {
    go: Pokerng,
    ordered_trainers: &'a [PokeNavTrainer],
    calibration: usize,
    has_roamer: bool,
    has_lightning_rod: bool,
    battery: RtcBattery,
    max_load_seconds: u16,
    advance: usize,
    redraws: usize,
    filter_impossible_to_hit: bool,
}

fn generate_state(opts: &GenerateStateOpts) -> Option<Gen3HeldEggPid> {
    let mut go = opts.go;
    let redraws = opts.redraws;
    let advance = opts.advance;
    let calibration = opts.calibration;
    let has_lightning_rod = opts.has_lightning_rod;

    let offset = redraws.wrapping_mul(3).wrapping_add(calibration);
    // PokeFinder lets held_advance can wrap backwards as a u32
    // So we want to duplicate that behavior here.
    let held_advance = (advance as u32).wrapping_sub(calibration as u32) as usize;
    let seed = ((advance).wrapping_add(1).wrapping_sub(offset)) & 0xffff;
    let mut trng = Pokerng::new(seed as u32);

    // Filter out any results that are impossible to hit
    if opts.filter_impossible_to_hit
        && redraws
            .saturating_mul(180 /* ~3 seconds of video frames per redraw */)
            .saturating_add(1800 /* ~30 seconds of video frames to load the game */)
            >= held_advance
    {
        // Impossible to hit
        return None;
    }

    let pid = (go.rand_max::<u16>(0xfffe) + 1) as u32 | ((trng.rand::<u16>() as u32) << 16);
    let match_call_timing = match_call_timing_at(held_advance, opts.battery, opts.max_load_seconds);
    let match_call = timed_match_call(
        &mut go,
        match_call_timing,
        has_lightning_rod,
        opts.ordered_trainers,
    );

    Some(Gen3HeldEggPid {
        redraws,
        calibration: remove_roamer(calibration, opts.has_roamer),
        has_roamer: opts.has_roamer,
        pid,
        advance: held_advance,
        match_call,
        match_call_timing,
    })
}

#[cfg(test)]
mod test {
    use itertools::Itertools;

    use super::Gender::*;
    use super::Nature::*;
    use super::*;
    use crate::AbilityType;
    use crate::assert_list_eq;

    fn register_all_trainers() -> Vec<PokeNavTrainer> {
        trainers_from_bits(u64::MAX)
    }

    fn match_call_window_opts(
        battery: RtcBattery,
        initial_advances: usize,
        max_advances: usize,
        match_call: Option<PokeNavTrainer>,
    ) -> Egg3HeldOptions {
        Egg3HeldOptions {
            delay: 0,
            filter_impossible_to_hit: false,
            compatability: Compatability::GetAlongVeryWell,
            calibration: 21,
            has_roamer: false,
            has_lightning_rod: true,
            battery,
            max_load_seconds: 40,
            registered_trainers: register_all_trainers(),
            initial_advances,
            max_advances,
            min_redraw: 0,
            max_redraw: 0,
            tid: 0,
            sid: 0,
            lua_adjustment: false,
            egg_species: Species::Ralts,
            filters: Egg3HeldFilters {
                ability: None,
                shiny: ShinyFilter::Any,
                nature: vec![],
                gender: None,
                match_call,
            },
        }
    }

    fn no_egg_window_opts(
        battery: RtcBattery,
        initial_advances: usize,
        match_call_filter: Option<PokeNavTrainer>,
    ) -> NoEggMatchCallOpts {
        NoEggMatchCallOpts {
            seed: 0,
            initial_advances,
            calibration: 20,
            max_advances: 2,
            has_lightning_rod: true,
            battery,
            max_load_seconds: 40,
            has_roamer: false,
            registered_trainers: register_all_trainers(),
            match_call_filter,
        }
    }

    #[test]
    fn match_call_timing_boundaries() {
        let results = [
            (32551, RtcBattery::Live, 40),
            (32552, RtcBattery::Live, 40),
            (38225, RtcBattery::Live, 40),
            (38226, RtcBattery::Live, 40),
            (68387, RtcBattery::Live, 40),
            (68388, RtcBattery::Live, 40),
            (74062, RtcBattery::Live, 40),
            (74063, RtcBattery::Live, 40),
            (41211, RtcBattery::Live, 90),
            (41212, RtcBattery::Live, 90),
            (77048, RtcBattery::Live, 90),
            (77049, RtcBattery::Live, 90),
            (50000, RtcBattery::Dry, 40),
        ]
        .map(|(held_advance, battery, max_load_seconds)| {
            match_call_timing_at(held_advance, battery, max_load_seconds)
        });

        let expected = [
            MatchCallTiming::Possible,
            MatchCallTiming::Uncertain,
            MatchCallTiming::Uncertain,
            MatchCallTiming::Blocked,
            MatchCallTiming::Blocked,
            MatchCallTiming::Uncertain,
            MatchCallTiming::Uncertain,
            MatchCallTiming::Possible,
            MatchCallTiming::Uncertain,
            MatchCallTiming::Blocked,
            MatchCallTiming::Uncertain,
            MatchCallTiming::Possible,
            MatchCallTiming::Possible,
        ];

        assert_list_eq!(results, expected);
    }

    #[test]
    fn dry_battery_rolls_match_calls_in_live_window() {
        let opts = match_call_window_opts(RtcBattery::Dry, 50003, 1, None);

        let results = emerald_egg_held_states(&opts);

        let expected = [
            Gen3HeldEgg {
                advance: 49982,
                redraws: 0,
                calibration: 21,
                has_roamer: false,
                pid: 0x3d8a9191,
                gender: Male,
                shiny: ShinyType::NotShiny,
                nature: Lax,
                ability: AbilityType::Second,
                match_call: PokeNavTrainer::SailorCory,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 49983,
                redraws: 0,
                calibration: 21,
                has_roamer: false,
                pid: 0x7f5159dd,
                gender: Male,
                shiny: ShinyType::NotShiny,
                nature: Adamant,
                ability: AbilityType::Second,
                match_call: PokeNavTrainer::CamperEthan,
                match_call_timing: MatchCallTiming::Possible,
            },
        ];

        assert_list_eq!(results, expected);
    }

    #[test]
    fn live_battery_blocks_match_calls() {
        let opts = match_call_window_opts(RtcBattery::Live, 50003, 1, None);

        let results = emerald_egg_held_states(&opts);

        let expected = [
            Gen3HeldEgg {
                advance: 49982,
                redraws: 0,
                calibration: 21,
                has_roamer: false,
                pid: 0x3d8a9191,
                gender: Male,
                shiny: ShinyType::NotShiny,
                nature: Lax,
                ability: AbilityType::Second,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Blocked,
            },
            Gen3HeldEgg {
                advance: 49983,
                redraws: 0,
                calibration: 21,
                has_roamer: false,
                pid: 0x7f5159dd,
                gender: Male,
                shiny: ShinyType::NotShiny,
                nature: Adamant,
                ability: AbilityType::Second,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Blocked,
            },
        ];

        assert_list_eq!(results, expected);
    }

    #[test]
    fn dry_battery_no_call_filter() {
        let opts = match_call_window_opts(RtcBattery::Dry, 33000, 3, Some(PokeNavTrainer::None));

        let results = emerald_egg_held_states(&opts);

        let expected = [Gen3HeldEgg {
            advance: 32980,
            redraws: 0,
            calibration: 21,
            has_roamer: false,
            pid: 0xe136ea09,
            gender: Female,
            shiny: ShinyType::NotShiny,
            nature: Relaxed,
            ability: AbilityType::Second,
            match_call: PokeNavTrainer::None,
            match_call_timing: MatchCallTiming::Possible,
        }];

        assert_list_eq!(results, expected);
    }

    #[test]
    fn live_battery_uncertain_calls_pass_no_call_filter() {
        let opts = match_call_window_opts(RtcBattery::Live, 33000, 3, Some(PokeNavTrainer::None));

        let results = emerald_egg_held_states(&opts);

        let expected = [
            Gen3HeldEgg {
                advance: 32979,
                redraws: 0,
                calibration: 21,
                has_roamer: false,
                pid: 0x9f6f38f3,
                gender: Male,
                shiny: ShinyType::NotShiny,
                nature: Rash,
                ability: AbilityType::Second,
                match_call: PokeNavTrainer::CoolTrainerWilton,
                match_call_timing: MatchCallTiming::Uncertain,
            },
            Gen3HeldEgg {
                advance: 32980,
                redraws: 0,
                calibration: 21,
                has_roamer: false,
                pid: 0xe136ea09,
                gender: Female,
                shiny: ShinyType::NotShiny,
                nature: Relaxed,
                ability: AbilityType::Second,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Uncertain,
            },
            Gen3HeldEgg {
                advance: 32982,
                redraws: 0,
                calibration: 21,
                has_roamer: false,
                pid: 0x64c2e4c0,
                gender: Male,
                shiny: ShinyType::NotShiny,
                nature: Rash,
                ability: AbilityType::First,
                match_call: PokeNavTrainer::TriathletePablo,
                match_call_timing: MatchCallTiming::Uncertain,
            },
        ];

        assert_list_eq!(results, expected);
    }

    #[test]
    fn no_egg_dry_battery_rolls_match_calls_in_live_window() {
        let results = generate_no_egg_match_calls(no_egg_window_opts(RtcBattery::Dry, 50003, None));

        let expected = [
            NoEggMatchCall {
                advance: 50003,
                match_call: PokeNavTrainer::BlackBeltKoji,
                match_call_timing: MatchCallTiming::Possible,
            },
            NoEggMatchCall {
                advance: 50004,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            NoEggMatchCall {
                advance: 50005,
                match_call: PokeNavTrainer::SwimmerJenny,
                match_call_timing: MatchCallTiming::Possible,
            },
        ];

        assert_list_eq!(results, expected);
    }

    #[test]
    fn no_egg_live_battery_blocks_match_calls() {
        let results =
            generate_no_egg_match_calls(no_egg_window_opts(RtcBattery::Live, 50003, None));

        let expected = [
            NoEggMatchCall {
                advance: 50003,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Blocked,
            },
            NoEggMatchCall {
                advance: 50004,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Blocked,
            },
            NoEggMatchCall {
                advance: 50005,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Blocked,
            },
        ];

        assert_list_eq!(results, expected);
    }

    #[test]
    fn no_egg_dry_battery_no_call_filter() {
        let results = generate_no_egg_match_calls(no_egg_window_opts(
            RtcBattery::Dry,
            33000,
            Some(PokeNavTrainer::None),
        ));

        let expected = [NoEggMatchCall {
            advance: 33001,
            match_call: PokeNavTrainer::None,
            match_call_timing: MatchCallTiming::Possible,
        }];

        assert_list_eq!(results, expected);
    }

    #[test]
    fn no_egg_live_battery_uncertain_calls_pass_no_call_filter() {
        let results = generate_no_egg_match_calls(no_egg_window_opts(
            RtcBattery::Live,
            33000,
            Some(PokeNavTrainer::None),
        ));

        let expected = [
            NoEggMatchCall {
                advance: 33000,
                match_call: PokeNavTrainer::AromaLadyRose,
                match_call_timing: MatchCallTiming::Uncertain,
            },
            NoEggMatchCall {
                advance: 33001,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Uncertain,
            },
            NoEggMatchCall {
                advance: 33002,
                match_call: PokeNavTrainer::BlackBeltKoji,
                match_call_timing: MatchCallTiming::Uncertain,
            },
        ];

        assert_list_eq!(results, expected);
    }

    #[test]
    fn no_egg_live_battery_trainer_filter_drops_blocked_and_other_uncertain_calls() {
        let results = generate_no_egg_match_calls(NoEggMatchCallOpts {
            max_advances: 16,
            ..no_egg_window_opts(
                RtcBattery::Live,
                38212,
                Some(PokeNavTrainer::TriathleteAbigail),
            )
        });

        let expected = [NoEggMatchCall {
            advance: 38212,
            match_call: PokeNavTrainer::TriathleteAbigail,
            match_call_timing: MatchCallTiming::Uncertain,
        }];

        assert_list_eq!(results, expected);
    }

    #[test]
    fn generates_results() {
        let opts = Egg3HeldOptions {
            delay: 0,
            filter_impossible_to_hit: false,
            compatability: Compatability::DontLikeEachOther,
            calibration: 18,
            has_roamer: false,
            has_lightning_rod: false,
            battery: RtcBattery::Dry,
            max_load_seconds: 40,
            registered_trainers: vec![],
            initial_advances: 0,
            max_advances: 10,
            min_redraw: 0,
            max_redraw: 5,
            tid: 0,
            sid: 0,
            lua_adjustment: false,
            egg_species: Species::Bulbasaur,
            filters: Egg3HeldFilters {
                ability: None,
                shiny: ShinyFilter::Any,
                nature: vec![],
                gender: None,
                match_call: None,
            },
        };

        let results = emerald_egg_held_states(&opts);
        let expected = [
            Gen3HeldEgg {
                advance: 4294967278,
                redraws: 0,
                calibration: 18,
                has_roamer: false,
                pid: 0xf042e97f,
                gender: Male,
                shiny: ShinyType::NotShiny,
                nature: Mild,
                ability: AbilityType::Second,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 4294967278,
                redraws: 1,
                calibration: 18,
                has_roamer: false,
                pid: 0x2aefe97f,
                gender: Male,
                shiny: ShinyType::NotShiny,
                nature: Lonely,
                ability: AbilityType::Second,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 4294967278,
                redraws: 2,
                calibration: 18,
                has_roamer: false,
                pid: 0x659ce97f,
                gender: Male,
                shiny: ShinyType::NotShiny,
                nature: Relaxed,
                ability: AbilityType::Second,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 4294967278,
                redraws: 3,
                calibration: 18,
                has_roamer: false,
                pid: 0xa049e97f,
                gender: Male,
                shiny: ShinyType::NotShiny,
                nature: Jolly,
                ability: AbilityType::Second,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 4294967278,
                redraws: 4,
                calibration: 18,
                has_roamer: false,
                pid: 0xdaf6e97f,
                gender: Male,
                shiny: ShinyType::NotShiny,
                nature: Rash,
                ability: AbilityType::Second,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 4294967278,
                redraws: 5,
                calibration: 18,
                has_roamer: false,
                pid: 0x15a3e97f,
                gender: Male,
                shiny: ShinyType::NotShiny,
                nature: Naughty,
                ability: AbilityType::Second,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 4294967281,
                redraws: 0,
                calibration: 18,
                has_roamer: false,
                pid: 0xb5958e43,
                gender: Male,
                shiny: ShinyType::NotShiny,
                nature: Naughty,
                ability: AbilityType::Second,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 4294967281,
                redraws: 1,
                calibration: 18,
                has_roamer: false,
                pid: 0xf0428e43,
                gender: Male,
                shiny: ShinyType::NotShiny,
                nature: Timid,
                ability: AbilityType::Second,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 4294967281,
                redraws: 2,
                calibration: 18,
                has_roamer: false,
                pid: 0x2aef8e43,
                gender: Male,
                shiny: ShinyType::NotShiny,
                nature: Calm,
                ability: AbilityType::Second,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 4294967281,
                redraws: 3,
                calibration: 18,
                has_roamer: false,
                pid: 0x659c8e43,
                gender: Male,
                shiny: ShinyType::NotShiny,
                nature: Lonely,
                ability: AbilityType::Second,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 4294967281,
                redraws: 4,
                calibration: 18,
                has_roamer: false,
                pid: 0xa0498e43,
                gender: Male,
                shiny: ShinyType::NotShiny,
                nature: Relaxed,
                ability: AbilityType::Second,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 4294967281,
                redraws: 5,
                calibration: 18,
                has_roamer: false,
                pid: 0xdaf68e43,
                gender: Male,
                shiny: ShinyType::NotShiny,
                nature: Jolly,
                ability: AbilityType::Second,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
        ];

        assert_list_eq!(results, expected);
    }

    #[test]
    fn reasonable_initial_advances() {
        let opts = Egg3HeldOptions {
            delay: 0,
            filter_impossible_to_hit: false,
            compatability: Compatability::DontLikeEachOther,
            calibration: 18,
            has_roamer: false,
            has_lightning_rod: false,
            battery: RtcBattery::Dry,
            max_load_seconds: 40,
            registered_trainers: vec![],
            initial_advances: 1000,
            max_advances: 10,
            min_redraw: 0,
            max_redraw: 5,
            tid: 0,
            sid: 0,
            lua_adjustment: false,
            egg_species: Species::Bulbasaur,
            filters: Egg3HeldFilters {
                ability: None,
                shiny: ShinyFilter::Any,
                nature: vec![],
                gender: None,
                match_call: None,
            },
        };

        let results = emerald_egg_held_states(&opts);
        let expected = [
            Gen3HeldEgg {
                advance: 983,
                redraws: 0,
                calibration: 18,
                has_roamer: false,
                pid: 0xd23d2c1d,
                gender: Female,
                shiny: ShinyType::NotShiny,
                nature: Quirky,
                ability: AbilityType::Second,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 983,
                redraws: 1,
                calibration: 18,
                has_roamer: false,
                pid: 0xcea2c1d,
                gender: Female,
                shiny: ShinyType::NotShiny,
                nature: Lax,
                ability: AbilityType::Second,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 983,
                redraws: 2,
                calibration: 18,
                has_roamer: false,
                pid: 0x47972c1d,
                gender: Female,
                shiny: ShinyType::NotShiny,
                nature: Modest,
                ability: AbilityType::Second,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 983,
                redraws: 3,
                calibration: 18,
                has_roamer: false,
                pid: 0x82452c1d,
                gender: Female,
                shiny: ShinyType::NotShiny,
                nature: Relaxed,
                ability: AbilityType::Second,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 983,
                redraws: 4,
                calibration: 18,
                has_roamer: false,
                pid: 0xbcf22c1d,
                gender: Female,
                shiny: ShinyType::NotShiny,
                nature: Jolly,
                ability: AbilityType::Second,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 983,
                redraws: 5,
                calibration: 18,
                has_roamer: false,
                pid: 0xf79f2c1d,
                gender: Female,
                shiny: ShinyType::NotShiny,
                nature: Rash,
                ability: AbilityType::Second,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 984,
                redraws: 0,
                calibration: 18,
                has_roamer: false,
                pid: 0x1404aa0a,
                gender: Female,
                shiny: ShinyType::NotShiny,
                nature: Rash,
                ability: AbilityType::First,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 984,
                redraws: 1,
                calibration: 18,
                has_roamer: false,
                pid: 0x4eb1aa0a,
                gender: Female,
                shiny: ShinyType::NotShiny,
                nature: Hardy,
                ability: AbilityType::First,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 984,
                redraws: 2,
                calibration: 18,
                has_roamer: false,
                pid: 0x895eaa0a,
                gender: Female,
                shiny: ShinyType::NotShiny,
                nature: Docile,
                ability: AbilityType::First,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 984,
                redraws: 3,
                calibration: 18,
                has_roamer: false,
                pid: 0xc40baa0a,
                gender: Female,
                shiny: ShinyType::NotShiny,
                nature: Serious,
                ability: AbilityType::First,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 984,
                redraws: 4,
                calibration: 18,
                has_roamer: false,
                pid: 0xfeb8aa0a,
                gender: Female,
                shiny: ShinyType::NotShiny,
                nature: Bashful,
                ability: AbilityType::First,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 984,
                redraws: 5,
                calibration: 18,
                has_roamer: false,
                pid: 0x3965aa0a,
                gender: Female,
                shiny: ShinyType::NotShiny,
                nature: Adamant,
                ability: AbilityType::First,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 987,
                redraws: 0,
                calibration: 18,
                has_roamer: false,
                pid: 0xd957c6ec,
                gender: Male,
                shiny: ShinyType::NotShiny,
                nature: Adamant,
                ability: AbilityType::First,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 987,
                redraws: 1,
                calibration: 18,
                has_roamer: false,
                pid: 0x1404c6ec,
                gender: Male,
                shiny: ShinyType::NotShiny,
                nature: Jolly,
                ability: AbilityType::First,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 987,
                redraws: 2,
                calibration: 18,
                has_roamer: false,
                pid: 0x4eb1c6ec,
                gender: Male,
                shiny: ShinyType::NotShiny,
                nature: Rash,
                ability: AbilityType::First,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 987,
                redraws: 3,
                calibration: 18,
                has_roamer: false,
                pid: 0x895ec6ec,
                gender: Male,
                shiny: ShinyType::NotShiny,
                nature: Hardy,
                ability: AbilityType::First,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 987,
                redraws: 4,
                calibration: 18,
                has_roamer: false,
                pid: 0xc40bc6ec,
                gender: Male,
                shiny: ShinyType::NotShiny,
                nature: Docile,
                ability: AbilityType::First,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 987,
                redraws: 5,
                calibration: 18,
                has_roamer: false,
                pid: 0xfeb8c6ec,
                gender: Male,
                shiny: ShinyType::NotShiny,
                nature: Serious,
                ability: AbilityType::First,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
        ];

        assert_list_eq!(results, expected);
    }

    #[test]
    fn compatability_get_along() {
        let opts = Egg3HeldOptions {
            delay: 0,
            filter_impossible_to_hit: false,
            compatability: Compatability::GetAlong,
            calibration: 18,
            has_roamer: false,
            has_lightning_rod: false,
            battery: RtcBattery::Dry,
            max_load_seconds: 40,
            registered_trainers: vec![],
            initial_advances: 1000,
            max_advances: 3,
            min_redraw: 0,
            max_redraw: 1,
            tid: 0,
            sid: 0,
            lua_adjustment: false,
            egg_species: Species::Bulbasaur,
            filters: Egg3HeldFilters {
                ability: None,
                shiny: ShinyFilter::Any,
                nature: vec![],
                gender: None,
                match_call: None,
            },
        };

        let results = emerald_egg_held_states(&opts);
        let expected = [
            Gen3HeldEgg {
                advance: 982,
                redraws: 0,
                calibration: 18,
                has_roamer: false,
                pid: 0x907710c8,
                gender: Male,
                shiny: ShinyType::NotShiny,
                nature: Lax,
                ability: AbilityType::First,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 982,
                redraws: 1,
                calibration: 18,
                has_roamer: false,
                pid: 0xcb2410c8,
                gender: Male,
                shiny: ShinyType::NotShiny,
                nature: Modest,
                ability: AbilityType::First,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 983,
                redraws: 0,
                calibration: 18,
                has_roamer: false,
                pid: 0xd23d2c1d,
                gender: Female,
                shiny: ShinyType::NotShiny,
                nature: Quirky,
                ability: AbilityType::Second,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 983,
                redraws: 1,
                calibration: 18,
                has_roamer: false,
                pid: 0xcea2c1d,
                gender: Female,
                shiny: ShinyType::NotShiny,
                nature: Lax,
                ability: AbilityType::Second,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 984,
                redraws: 0,
                calibration: 18,
                has_roamer: false,
                pid: 0x1404aa0a,
                gender: Female,
                shiny: ShinyType::NotShiny,
                nature: Rash,
                ability: AbilityType::First,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 984,
                redraws: 1,
                calibration: 18,
                has_roamer: false,
                pid: 0x4eb1aa0a,
                gender: Female,
                shiny: ShinyType::NotShiny,
                nature: Hardy,
                ability: AbilityType::First,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
        ];

        assert_list_eq!(results, expected);
    }

    #[test]
    fn compatability_get_along_well() {
        let opts = Egg3HeldOptions {
            delay: 0,
            filter_impossible_to_hit: false,
            compatability: Compatability::GetAlongVeryWell,
            calibration: 18,
            has_roamer: false,
            has_lightning_rod: false,
            battery: RtcBattery::Dry,
            max_load_seconds: 40,
            registered_trainers: vec![],
            initial_advances: 1000,
            max_advances: 3,
            min_redraw: 0,
            max_redraw: 1,
            tid: 0,
            sid: 0,
            lua_adjustment: false,
            egg_species: Species::Bulbasaur,
            filters: Egg3HeldFilters {
                ability: None,
                shiny: ShinyFilter::Any,
                nature: vec![],
                gender: None,
                match_call: None,
            },
        };

        let results = emerald_egg_held_states(&opts);
        let expected = [
            Gen3HeldEgg {
                advance: 982,
                redraws: 0,
                calibration: 18,
                has_roamer: false,
                pid: 0x907710c8,
                gender: Male,
                shiny: ShinyType::NotShiny,
                nature: Lax,
                ability: AbilityType::First,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 982,
                redraws: 1,
                calibration: 18,
                has_roamer: false,
                pid: 0xcb2410c8,
                gender: Male,
                shiny: ShinyType::NotShiny,
                nature: Modest,
                ability: AbilityType::First,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 983,
                redraws: 0,
                calibration: 18,
                has_roamer: false,
                pid: 0xd23d2c1d,
                gender: Female,
                shiny: ShinyType::NotShiny,
                nature: Quirky,
                ability: AbilityType::Second,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 983,
                redraws: 1,
                calibration: 18,
                has_roamer: false,
                pid: 0xcea2c1d,
                gender: Female,
                shiny: ShinyType::NotShiny,
                nature: Lax,
                ability: AbilityType::Second,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 984,
                redraws: 0,
                calibration: 18,
                has_roamer: false,
                pid: 0x1404aa0a,
                gender: Female,
                shiny: ShinyType::NotShiny,
                nature: Rash,
                ability: AbilityType::First,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 984,
                redraws: 1,
                calibration: 18,
                has_roamer: false,
                pid: 0x4eb1aa0a,
                gender: Female,
                shiny: ShinyType::NotShiny,
                nature: Hardy,
                ability: AbilityType::First,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 985,
                redraws: 0,
                calibration: 18,
                has_roamer: false,
                pid: 0x55cae766,
                gender: Male,
                shiny: ShinyType::NotShiny,
                nature: Calm,
                ability: AbilityType::First,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 985,
                redraws: 1,
                calibration: 18,
                has_roamer: false,
                pid: 0x9077e766,
                gender: Male,
                shiny: ShinyType::NotShiny,
                nature: Lonely,
                ability: AbilityType::First,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
        ];

        assert_list_eq!(results, expected);
    }

    #[test]
    fn shiny_filter() {
        let opts = Egg3HeldOptions {
            delay: 0,
            filter_impossible_to_hit: false,
            compatability: Compatability::GetAlong,
            calibration: 18,
            has_roamer: false,
            has_lightning_rod: false,
            battery: RtcBattery::Dry,
            max_load_seconds: 40,
            registered_trainers: vec![],
            initial_advances: 1000,
            max_advances: 3,
            min_redraw: 0,
            max_redraw: 1,
            tid: 53821,
            sid: 11293,
            lua_adjustment: false,
            egg_species: Species::Bulbasaur,
            filters: Egg3HeldFilters {
                ability: None,
                shiny: ShinyFilter::AnyShiny,
                nature: vec![],
                gender: None,
                match_call: None,
            },
        };

        let results = emerald_egg_held_states(&opts);
        let expected = [Gen3HeldEgg {
            advance: 983,
            redraws: 0,
            calibration: 18,
            has_roamer: false,
            pid: 0xD23D2C1D,
            shiny: ShinyType::SquareShiny,
            nature: Nature::Quirky,
            ability: AbilityType::Second,
            gender: Gender::Female,
            match_call: PokeNavTrainer::None,
            match_call_timing: MatchCallTiming::Possible,
        }];

        assert_list_eq!(results, expected);
    }

    #[test]
    fn ability_filter() {
        let opts = Egg3HeldOptions {
            delay: 0,
            filter_impossible_to_hit: false,
            compatability: Compatability::GetAlong,
            calibration: 18,
            has_roamer: false,
            has_lightning_rod: false,
            battery: RtcBattery::Dry,
            max_load_seconds: 40,
            registered_trainers: vec![],
            initial_advances: 1000,
            max_advances: 3,
            min_redraw: 0,
            max_redraw: 1,
            tid: 0,
            sid: 0,
            lua_adjustment: false,
            egg_species: Species::Bulbasaur,
            filters: Egg3HeldFilters {
                ability: Some(AbilityType::First),
                shiny: ShinyFilter::Any,
                nature: vec![],
                gender: None,
                match_call: None,
            },
        };

        let results = emerald_egg_held_states(&opts);
        let expected = [
            Gen3HeldEgg {
                advance: 982,
                redraws: 0,
                calibration: 18,
                has_roamer: false,
                pid: 0x907710c8,
                gender: Male,
                shiny: ShinyType::NotShiny,
                nature: Lax,
                ability: AbilityType::First,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 982,
                redraws: 1,
                calibration: 18,
                has_roamer: false,
                pid: 0xcb2410c8,
                gender: Male,
                shiny: ShinyType::NotShiny,
                nature: Modest,
                ability: AbilityType::First,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 984,
                redraws: 0,
                calibration: 18,
                has_roamer: false,
                pid: 0x1404aa0a,
                gender: Female,
                shiny: ShinyType::NotShiny,
                nature: Rash,
                ability: AbilityType::First,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 984,
                redraws: 1,
                calibration: 18,
                has_roamer: false,
                pid: 0x4eb1aa0a,
                gender: Female,
                shiny: ShinyType::NotShiny,
                nature: Hardy,
                ability: AbilityType::First,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
        ];

        assert_list_eq!(results, expected);
    }

    #[test]
    fn positive_delay() {
        let mut opts = Egg3HeldOptions {
            delay: 0,
            filter_impossible_to_hit: false,
            compatability: Compatability::GetAlong,
            calibration: 18,
            has_roamer: false,
            has_lightning_rod: false,
            battery: RtcBattery::Dry,
            max_load_seconds: 40,
            registered_trainers: vec![],
            initial_advances: 1000,
            max_advances: 3,
            min_redraw: 0,
            max_redraw: 1,
            tid: 0,
            sid: 0,
            lua_adjustment: false,
            egg_species: Species::Bulbasaur,
            filters: Egg3HeldFilters {
                ability: None,
                shiny: ShinyFilter::Any,
                nature: vec![],
                gender: None,
                match_call: None,
            },
        };

        let first_results = emerald_egg_held_states(&opts);
        opts.delay = 10;
        let second_results = emerald_egg_held_states(&opts)
            .into_iter()
            .map(|mut egg| {
                egg.advance = egg.advance.saturating_add(10);
                egg
            })
            .collect::<Vec<_>>();

        assert_list_eq!(first_results, second_results);
    }

    #[test]
    fn negative_delay() {
        let mut opts = Egg3HeldOptions {
            delay: 0,
            filter_impossible_to_hit: false,
            compatability: Compatability::GetAlong,
            calibration: 18,
            has_roamer: false,
            has_lightning_rod: false,
            battery: RtcBattery::Dry,
            max_load_seconds: 40,
            registered_trainers: vec![],
            initial_advances: 1000,
            max_advances: 3,
            min_redraw: 0,
            max_redraw: 1,
            tid: 0,
            sid: 0,
            lua_adjustment: false,
            egg_species: Species::Bulbasaur,
            filters: Egg3HeldFilters {
                ability: None,
                shiny: ShinyFilter::Any,
                nature: vec![],
                gender: None,
                match_call: None,
            },
        };

        let first_results = emerald_egg_held_states(&opts);
        opts.delay = -10;
        let second_results = emerald_egg_held_states(&opts)
            .into_iter()
            .map(|mut egg| {
                egg.advance = egg.advance.saturating_sub(10);
                egg
            })
            .collect::<Vec<_>>();

        assert_list_eq!(first_results, second_results);
    }

    #[test]
    fn lua_adjustment() {
        let mut opts = Egg3HeldOptions {
            delay: 0,
            filter_impossible_to_hit: false,
            compatability: Compatability::GetAlong,
            calibration: 18,
            has_roamer: false,
            has_lightning_rod: false,
            battery: RtcBattery::Dry,
            max_load_seconds: 40,
            registered_trainers: vec![],
            initial_advances: 1000,
            max_advances: 3,
            min_redraw: 0,
            max_redraw: 1,
            tid: 0,
            sid: 0,
            lua_adjustment: false,
            egg_species: Species::Bulbasaur,
            filters: Egg3HeldFilters {
                ability: None,
                shiny: ShinyFilter::Any,
                nature: vec![],
                gender: None,
                match_call: None,
            },
        };

        let first_results = emerald_egg_held_states(&opts);
        opts.lua_adjustment = true;
        let second_results = emerald_egg_held_states(&opts)
            .into_iter()
            .map(|mut egg| {
                egg.advance = egg.advance.saturating_sub(1);
                egg
            })
            .collect::<Vec<_>>();

        assert_list_eq!(first_results, second_results);
    }

    #[test]
    fn illumise_gender() {
        let opts = Egg3HeldOptions {
            delay: 0,
            filter_impossible_to_hit: false,
            compatability: Compatability::GetAlong,
            calibration: 18,
            has_roamer: false,
            has_lightning_rod: false,
            battery: RtcBattery::Dry,
            max_load_seconds: 40,
            registered_trainers: vec![],
            initial_advances: 101,
            max_advances: 5,
            min_redraw: 0,
            max_redraw: 0,
            tid: 0,
            sid: 0,
            lua_adjustment: false,
            egg_species: Species::Illumise,
            filters: Egg3HeldFilters {
                ability: None,
                shiny: ShinyFilter::Any,
                nature: vec![],
                gender: None,
                match_call: None,
            },
        };

        let result = emerald_egg_held_states(&opts);

        let expected = [
            Gen3HeldEgg {
                advance: 83,
                redraws: 0,
                calibration: 18,
                has_roamer: false,
                pid: 0x95122D94,
                shiny: ShinyType::NotShiny,
                nature: Nature::Hardy,
                ability: AbilityType::First,
                gender: Gender::Female,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 84,
                redraws: 0,
                calibration: 18,
                has_roamer: false,
                pid: 0xD6D80967,
                shiny: ShinyType::NotShiny,
                nature: Nature::Relaxed,
                ability: AbilityType::Second,
                gender: Gender::Female,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 85,
                redraws: 0,
                calibration: 18,
                has_roamer: false,
                pid: 0x189E112E,
                shiny: ShinyType::NotShiny,
                nature: Nature::Calm,
                ability: AbilityType::First,
                gender: Gender::Female,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 86,
                redraws: 0,
                calibration: 18,
                has_roamer: false,
                pid: 0x5A65A1E1,
                shiny: ShinyType::NotShiny,
                nature: Nature::Quiet,
                ability: AbilityType::Second,
                gender: Gender::Male,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 88,
                redraws: 0,
                calibration: 18,
                has_roamer: false,
                pid: 0xDDF173C5,
                shiny: ShinyType::NotShiny,
                nature: Nature::Quirky,
                ability: AbilityType::Second,
                gender: Gender::Female,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
        ];

        assert_list_eq!(result, expected);
    }

    #[test]
    fn nidoranf_gender() {
        let opts = Egg3HeldOptions {
            delay: 0,
            filter_impossible_to_hit: false,
            compatability: Compatability::GetAlong,
            calibration: 18,
            has_roamer: false,
            has_lightning_rod: false,
            battery: RtcBattery::Dry,
            max_load_seconds: 40,
            registered_trainers: vec![],
            initial_advances: 101,
            max_advances: 5,
            min_redraw: 0,
            max_redraw: 0,
            tid: 0,
            sid: 0,
            lua_adjustment: false,
            egg_species: Species::NidoranF,
            filters: Egg3HeldFilters {
                ability: None,
                shiny: ShinyFilter::Any,
                nature: vec![],
                gender: None,
                match_call: None,
            },
        };

        let result = emerald_egg_held_states(&opts);

        let expected = [
            Gen3HeldEgg {
                advance: 83,
                redraws: 0,
                calibration: 18,
                has_roamer: false,
                pid: 0x95122D94,
                shiny: ShinyType::NotShiny,
                nature: Nature::Hardy,
                ability: AbilityType::First,
                gender: Gender::Female,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 84,
                redraws: 0,
                calibration: 18,
                has_roamer: false,
                pid: 0xD6D80967,
                shiny: ShinyType::NotShiny,
                nature: Nature::Relaxed,
                ability: AbilityType::Second,
                gender: Gender::Female,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 85,
                redraws: 0,
                calibration: 18,
                has_roamer: false,
                pid: 0x189E112E,
                shiny: ShinyType::NotShiny,
                nature: Nature::Calm,
                ability: AbilityType::First,
                gender: Gender::Female,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 86,
                redraws: 0,
                calibration: 18,
                has_roamer: false,
                pid: 0x5A65A1E1,
                shiny: ShinyType::NotShiny,
                nature: Nature::Quiet,
                ability: AbilityType::Second,
                gender: Gender::Male,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 88,
                redraws: 0,
                calibration: 18,
                has_roamer: false,
                pid: 0xDDF173C5,
                shiny: ShinyType::NotShiny,
                nature: Nature::Quirky,
                ability: AbilityType::Second,
                gender: Gender::Female,
                match_call: PokeNavTrainer::None,
                match_call_timing: MatchCallTiming::Possible,
            },
        ];

        assert_list_eq!(result, expected);
    }

    #[test]
    fn all_match_calls() {
        let opts = Egg3HeldOptions {
            delay: 0,
            filter_impossible_to_hit: false,
            compatability: Compatability::GetAlong,
            calibration: 21,
            has_roamer: false,
            has_lightning_rod: true,
            battery: RtcBattery::Dry,
            max_load_seconds: 40,
            registered_trainers: register_all_trainers(),
            initial_advances: 2000,
            max_advances: 2100,
            min_redraw: 0,
            max_redraw: 0,
            tid: 12345,
            sid: 54321,
            lua_adjustment: true,
            egg_species: Species::Ralts,
            filters: Egg3HeldFilters {
                ability: None,
                shiny: ShinyFilter::AnyShiny,
                nature: vec![],
                gender: None,
                match_call: None,
            },
        };

        let result = emerald_egg_held_states(&opts);

        let expected = [Gen3HeldEgg {
            advance: 2040,
            redraws: 0,
            calibration: 21,
            has_roamer: false,
            pid: 0x2441C04C,
            shiny: ShinyType::StarShiny,
            nature: Nature::Rash,
            ability: AbilityType::First,
            gender: Gender::Female,
            match_call: PokeNavTrainer::GuitaristFernando,
            match_call_timing: MatchCallTiming::Possible,
        }];

        assert_list_eq!(result, expected);
    }

    #[test]
    fn partial_match_calls() {
        use PokeNavTrainer::*;
        let opts = Egg3HeldOptions {
            delay: 0,
            filter_impossible_to_hit: false,
            compatability: Compatability::GetAlong,
            calibration: 21,
            has_roamer: false,
            has_lightning_rod: true,
            battery: RtcBattery::Dry,
            max_load_seconds: 40,
            registered_trainers: vec![
                AromaLadyRose,
                RuinManiacAndres,
                RuinManiacDusty,
                TuberLola,
                TuberRicky,
                SisAndBroLilaRoy,
                CoolTrainerCristin,
                CoolTrainerBrooke,
                CoolTrainerWilton,
                HexManiacValerie,
            ],
            initial_advances: 2000,
            max_advances: 2100,
            min_redraw: 0,
            max_redraw: 0,
            tid: 12345,
            sid: 54321,
            lua_adjustment: true,
            egg_species: Species::Ralts,
            filters: Egg3HeldFilters {
                ability: Option::None,
                shiny: ShinyFilter::AnyShiny,
                nature: vec![],
                gender: Option::None,
                match_call: Option::None,
            },
        };

        let result = emerald_egg_held_states(&opts);

        let expected = [Gen3HeldEgg {
            advance: 2040,
            redraws: 0,
            calibration: 21,
            has_roamer: false,
            pid: 0x2441C04C,
            shiny: ShinyType::StarShiny,
            nature: Nature::Rash,
            ability: AbilityType::First,
            gender: Gender::Female,
            match_call: PokeNavTrainer::RuinManiacDusty,
            match_call_timing: MatchCallTiming::Possible,
        }];

        assert_list_eq!(result, expected);
    }

    #[test]
    fn filter_match_calls() {
        let opts = Egg3HeldOptions {
            delay: 0,
            filter_impossible_to_hit: false,
            compatability: Compatability::GetAlong,
            calibration: 21,
            has_roamer: false,
            has_lightning_rod: true,
            battery: RtcBattery::Dry,
            max_load_seconds: 40,
            registered_trainers: register_all_trainers(),
            initial_advances: 2000,
            max_advances: 100,
            min_redraw: 0,
            max_redraw: 0,
            tid: 12345,
            sid: 54321,
            lua_adjustment: true,
            egg_species: Species::Ralts,
            filters: Egg3HeldFilters {
                ability: None,
                shiny: ShinyFilter::Any,
                nature: vec![],
                gender: None,
                match_call: Some(PokeNavTrainer::FishermanElliot),
            },
        };

        let result = emerald_egg_held_states(&opts);

        let expected = [
            Gen3HeldEgg {
                advance: 1996,
                redraws: 0,
                has_roamer: false,
                calibration: 21,
                pid: 0xd62b19f8,
                gender: Male,
                shiny: ShinyType::NotShiny,
                nature: Calm,
                ability: AbilityType::First,
                match_call: PokeNavTrainer::FishermanElliot,
                match_call_timing: MatchCallTiming::Possible,
            },
            Gen3HeldEgg {
                advance: 2042,
                redraws: 0,
                has_roamer: false,
                calibration: 21,
                pid: 0xa7cdf7d3,
                gender: Male,
                shiny: ShinyType::NotShiny,
                nature: Calm,
                ability: AbilityType::Second,
                match_call: PokeNavTrainer::FishermanElliot,
                match_call_timing: MatchCallTiming::Possible,
            },
        ];

        assert_list_eq!(result, expected);
    }

    #[test]
    fn no_lightning_rod_match_calls() {
        let opts = Egg3HeldOptions {
            delay: 0,
            filter_impossible_to_hit: false,
            compatability: Compatability::GetAlong,
            calibration: 21,
            has_roamer: false,
            has_lightning_rod: false,
            battery: RtcBattery::Dry,
            max_load_seconds: 40,
            registered_trainers: register_all_trainers(),
            initial_advances: 2000,
            max_advances: 2100,
            min_redraw: 0,
            max_redraw: 0,
            tid: 12345,
            sid: 54321,
            lua_adjustment: true,
            egg_species: Species::Ralts,
            filters: Egg3HeldFilters {
                ability: None,
                shiny: ShinyFilter::AnyShiny,
                nature: vec![],
                gender: None,
                match_call: None,
            },
        };

        let result = emerald_egg_held_states(&opts);

        let expected = [Gen3HeldEgg {
            advance: 2040,
            redraws: 0,
            calibration: 21,
            has_roamer: false,
            pid: 0x2441C04C,
            shiny: ShinyType::StarShiny,
            nature: Nature::Rash,
            ability: AbilityType::First,
            gender: Gender::Female,
            match_call: PokeNavTrainer::None,
            match_call_timing: MatchCallTiming::Possible,
        }];

        assert_list_eq!(result, expected);
    }

    #[test]
    fn roamer_rod_match_calls() {
        let opts = Egg3HeldOptions {
            delay: 0,
            filter_impossible_to_hit: false,
            compatability: Compatability::GetAlong,
            calibration: 22,
            has_roamer: true,
            has_lightning_rod: true,
            battery: RtcBattery::Dry,
            max_load_seconds: 40,
            registered_trainers: register_all_trainers(),
            initial_advances: 6600,
            max_advances: 200,
            min_redraw: 0,
            max_redraw: 0,
            tid: 12345,
            sid: 54321,
            lua_adjustment: true,
            egg_species: Species::Ralts,
            filters: Egg3HeldFilters {
                ability: None,
                shiny: ShinyFilter::AnyShiny,
                nature: vec![],
                gender: None,
                match_call: None,
            },
        };

        let result = emerald_egg_held_states(&opts);

        let expected = [Gen3HeldEgg {
            advance: 6695,
            redraws: 0,
            calibration: 22,
            has_roamer: true,
            pid: 0x292DCD22,
            shiny: ShinyType::StarShiny,
            nature: Nature::Modest,
            ability: AbilityType::First,
            gender: Gender::Female,
            match_call: PokeNavTrainer::CoolTrainerCristin,
            match_call_timing: MatchCallTiming::Possible,
        }];

        assert_eq!(result, expected);
    }

    #[test]
    fn match_call() {
        let opts = NoEggMatchCallOpts {
            initial_advances: 0,
            calibration: 20,
            has_lightning_rod: true,
            battery: RtcBattery::Dry,
            max_load_seconds: 40,
            has_roamer: false,
            max_advances: 12,
            registered_trainers: register_all_trainers(),
            seed: 0,
            match_call_filter: None,
        };

        let results = generate_no_egg_match_calls(opts);

        let expected: Vec<NoEggMatchCall> = [
            PokeNavTrainer::None,
            PokeNavTrainer::None,
            PokeNavTrainer::AromaLadyRose,
            PokeNavTrainer::None,
            PokeNavTrainer::None,
            PokeNavTrainer::GuitaristDalton,
            PokeNavTrainer::None,
            PokeNavTrainer::FishermanElliot,
            PokeNavTrainer::TriathleteBenjamin,
            PokeNavTrainer::PokefanIsabel,
            PokeNavTrainer::TriathleteBenjamin,
            PokeNavTrainer::RichBoyWinston,
            PokeNavTrainer::OldCoupleJohnJay,
        ]
        .into_iter()
        .enumerate()
        .map(|(advance, match_call)| NoEggMatchCall {
            advance,
            match_call,
            match_call_timing: MatchCallTiming::Possible,
        })
        .collect();

        assert_list_eq!(results, expected);
    }

    #[test]
    fn match_call_filter() {
        let opts = NoEggMatchCallOpts {
            initial_advances: 0,
            calibration: 20,
            has_lightning_rod: true,
            battery: RtcBattery::Dry,
            max_load_seconds: 40,
            has_roamer: false,
            max_advances: 12,
            registered_trainers: register_all_trainers(),
            seed: 0,
            match_call_filter: Some(PokeNavTrainer::TriathleteBenjamin),
        };

        let results = generate_no_egg_match_calls(opts);

        let expected: [NoEggMatchCall; 2] = [
            NoEggMatchCall {
                advance: 8,
                match_call: PokeNavTrainer::TriathleteBenjamin,
                match_call_timing: MatchCallTiming::Possible,
            },
            NoEggMatchCall {
                advance: 10,
                match_call: PokeNavTrainer::TriathleteBenjamin,
                match_call_timing: MatchCallTiming::Possible,
            },
        ];

        assert_list_eq!(results, expected);
    }

    mod pokefinder {
        use super::*;

        fn parse_pokefinder(str: &str) -> Vec<Gen3HeldEgg> {
            str.lines()
                .map(|raw_line| {
                    let line = raw_line.trim();

                    if line.is_empty() {
                        panic!("Empty line in chatter data");
                    }

                    let parts: Vec<&str> = line.split("\t").collect();
                    let advance: usize = parts[0].parse().unwrap();
                    let redraws: usize = parts[2].parse().unwrap();
                    let pid = u32::from_str_radix(parts[3], 16).unwrap();
                    let shiny = match parts[4] {
                        "No" => ShinyType::NotShiny,
                        "Square" => ShinyType::SquareShiny,
                        _ => ShinyType::StarShiny,
                    };
                    let nature = Nature::from_str(parts[5]);
                    let ability = AbilityType::from_pokefinder_str(parts[6]);
                    let gender = Gender::from_pokefinder_str(parts[15]);

                    Gen3HeldEgg {
                        advance: advance + (redraws * 3),
                        redraws,
                        has_roamer: false,
                        calibration: 18,
                        pid,
                        gender,
                        shiny,
                        nature,
                        ability,
                        match_call: PokeNavTrainer::None,
                        match_call_timing: MatchCallTiming::Possible,
                    }
                })
                .collect()
        }

        macro_rules! pokefinder {
            ($file:expr) => {
                parse_pokefinder(include_str!($file))
            };
        }

        fn clear_match_call(results: Vec<Gen3HeldEgg>) -> Vec<Gen3HeldEgg> {
            results
                .into_iter()
                .map(|egg| Gen3HeldEgg {
                    match_call: PokeNavTrainer::None,
                    ..egg
                })
                .collect()
        }

        fn sort(eggs: Vec<Gen3HeldEgg>) -> Vec<Gen3HeldEgg> {
            eggs.into_iter()
                .sorted_by(|a, b| a.redraws.cmp(&b.redraws).then(a.advance.cmp(&b.advance)))
                .collect()
        }

        #[test]
        fn dont_like_each_other() {
            let opts = Egg3HeldOptions {
                delay: 0,
                filter_impossible_to_hit: false,
                compatability: Compatability::DontLikeEachOther,
                calibration: 18,
                has_roamer: false,
                has_lightning_rod: false,
                battery: RtcBattery::Dry,
                max_load_seconds: 40,
                registered_trainers: vec![],
                initial_advances: 100,
                max_advances: 100,
                min_redraw: 0,
                max_redraw: 5,
                tid: 12345,
                sid: 54321,
                lua_adjustment: false,
                egg_species: Species::Bulbasaur,
                filters: Egg3HeldFilters {
                    ability: None,
                    shiny: ShinyFilter::Any,
                    nature: vec![],
                    gender: None,
                    match_call: None,
                },
            };

            let results = sort(clear_match_call(emerald_egg_held_states(&opts)));
            let expected = sort(pokefinder!("test_data/held/dont_like_each_other.txt"));

            assert_list_eq!(results, expected);
        }

        #[test]
        fn get_along() {
            let opts = Egg3HeldOptions {
                delay: 0,
                filter_impossible_to_hit: false,
                compatability: Compatability::GetAlong,
                calibration: 18,
                has_roamer: false,
                has_lightning_rod: false,
                battery: RtcBattery::Dry,
                max_load_seconds: 40,
                registered_trainers: vec![],
                initial_advances: 100,
                max_advances: 100,
                min_redraw: 0,
                max_redraw: 5,
                tid: 0,
                sid: 0,
                lua_adjustment: false,
                egg_species: Species::Bulbasaur,
                filters: Egg3HeldFilters {
                    ability: None,
                    shiny: ShinyFilter::Any,
                    nature: vec![],
                    gender: None,
                    match_call: None,
                },
            };

            let results = sort(clear_match_call(emerald_egg_held_states(&opts)));
            let expected = sort(pokefinder!("test_data/held/get_along.txt"));

            assert_list_eq!(results, expected);
        }

        #[test]
        fn get_along_well() {
            let opts = Egg3HeldOptions {
                delay: 0,
                filter_impossible_to_hit: false,
                compatability: Compatability::GetAlongVeryWell,
                calibration: 18,
                has_roamer: false,
                has_lightning_rod: false,
                battery: RtcBattery::Dry,
                max_load_seconds: 40,
                registered_trainers: vec![],
                initial_advances: 100,
                max_advances: 100,
                min_redraw: 0,
                max_redraw: 5,
                tid: 0,
                sid: 0,
                lua_adjustment: false,
                egg_species: Species::Bulbasaur,
                filters: Egg3HeldFilters {
                    ability: None,
                    shiny: ShinyFilter::Any,
                    nature: vec![],
                    gender: None,
                    match_call: None,
                },
            };

            let results = sort(clear_match_call(emerald_egg_held_states(&opts)));
            let expected = sort(pokefinder!("test_data/held/get_along_very_well.txt"));

            assert_list_eq!(results, expected);
        }
    }
}
