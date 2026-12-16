use super::base_state::{BaseStatic4State, Static4State};
use super::method1::get_method1_states;
use super::methodjk::{GateOnCheck1, get_methodjk_states, get_methodjk_sync_state};
use super::opts::{EncounterSlotLevel, SearchStatic4Opts, Static4LeadInput};
use super::radar_shiny::get_shiny_methodjk_states;
use super::seed_filter::SeedFilters;
use crate::gen4::Static4Method;
use crate::gen4::game_logic::{DpptLogic, HgssLogic};
use crate::gen4::stationary::generator::encounter_strategy::{
    HoneyEncounter, StaticEncounter, WildEncounter,
};
use crate::generators::utils::recover_poke_rng_iv;
use crate::{Ivs, Species, iv_iter};
use wasm_bindgen::prelude::*;

// Mappers might return different types of iterators,
// so we use a macro to avoid having to write the same code for each method
macro_rules! search_iv_seeds {
    ($ivs:expr, $opts:expr, $mapper:expr) => {{
        let seeds = recover_poke_rng_iv(&$ivs, false);
        let states = seeds.into_iter().flat_map(move |seed| {
            $mapper($opts.lead, $opts.species, $opts.tid, $opts.sid, $ivs, seed)
        });
        // Don't check IVs since the states were derived from matching ivs
        states
            .filter(|state| $opts.filter.pass_filter_no_ivs(state))
            .filter_map(|state| set_level_from_slot(state, &$opts.encounter_slots))
    }};
}

macro_rules! search_seeds {
    ($opts:expr, $mapper:expr) => {{
        let states = iv_iter($opts.filter.min_ivs, $opts.filter.max_ivs)
            .flat_map(|ivs| search_iv_seeds!(ivs, $opts, $mapper));
        SeedFilters::from($opts).filter(states)
    }};
}

#[wasm_bindgen]
pub fn search_static4(opts: &SearchStatic4Opts) -> Vec<Static4State> {
    match opts.method {
        Static4Method::One => search_seeds!(opts, get_method1_states),
        Static4Method::DpptJ => {
            search_seeds!(opts, get_methodjk_states::<DpptLogic, StaticEncounter>)
        }
        Static4Method::HgssK => {
            search_seeds!(opts, get_methodjk_states::<HgssLogic, StaticEncounter>)
        }
        Static4Method::ShinyHgssK => {
            search_seeds!(opts, get_shiny_methodjk_states::<HgssLogic>)
        }
        Static4Method::Honey => {
            search_seeds!(opts, get_methodjk_states::<DpptLogic, HoneyEncounter>)
        }
        Static4Method::Radar => search_seeds!(opts, get_radar_states),
        Static4Method::ShinyRadar => {
            search_seeds!(opts, get_shiny_methodjk_states::<DpptLogic>)
        }
        Static4Method::DpptWild => {
            search_seeds!(opts, get_methodjk_states::<DpptLogic, WildEncounter>)
        }
    }
}

fn set_level_from_slot(
    state: BaseStatic4State,
    encounter_slots: &[EncounterSlotLevel],
) -> Option<BaseStatic4State> {
    let slot_level = encounter_slots
        .iter()
        .find(|slot_level| slot_level.encounter_slot == state.encounter_slot)?;

    Some(BaseStatic4State {
        level: slot_level.level,
        ..state
    })
}

fn get_radar_states(
    lead: Static4LeadInput,
    species: Species,
    tid: u16,
    sid: u16,
    ivs: Ivs,
    seed: u32,
) -> Vec<BaseStatic4State> {
    match lead {
        Static4LeadInput::Pressure => vec![],
        Static4LeadInput::Synchronize => {
            get_methodjk_sync_state::<DpptLogic, GateOnCheck1, StaticEncounter>(
                species, tid, sid, ivs, seed,
            )
            .collect()
        }
        _ => get_methodjk_states::<DpptLogic, StaticEncounter>(lead, species, tid, sid, ivs, seed)
            .collect(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::gen4::LeadAbility;
    use crate::gen4::seed_time::calc_seed;
    use crate::{AbilityType, Characteristic, Gender, Nature, PkmFilter, ShinyType, Species};

    const MIN_HONEY_LEVEL: u8 = 5;
    const MAX_HONEY_LEVEL: u8 = 15;

    fn single_slot(level: u8) -> Vec<EncounterSlotLevel> {
        vec![EncounterSlotLevel {
            encounter_slot: 0,
            level,
            time_of_day: None,
        }]
    }

    fn honey_slots() -> Vec<EncounterSlotLevel> {
        (MIN_HONEY_LEVEL..=MAX_HONEY_LEVEL)
            .map(|level| EncounterSlotLevel {
                encounter_slot: level - MIN_HONEY_LEVEL,
                level,
                time_of_day: None,
            })
            .collect()
    }

    fn parse_honey_states(lead: LeadAbility, str: &str) -> Vec<BaseStatic4State> {
        let mut results: Vec<BaseStatic4State> = Vec::new();
        for raw_line in str.lines() {
            let line = raw_line.trim();

            if line.is_empty() {
                continue;
            }

            let parts: Vec<&str> = line.split("\t").collect();
            let seed = u32::from_str_radix(parts[0], 16).unwrap();
            let advance: usize = parts[1].parse().unwrap();
            // item
            // slot
            let level: u8 = parts[4].parse().unwrap();
            let pid = u32::from_str_radix(parts[5], 16).unwrap();
            let shiny = match parts[6] {
                "No" => ShinyType::NotShiny,
                "Square" => ShinyType::SquareShiny,
                _ => ShinyType::StarShiny,
            };
            let nature = Nature::from_str(parts[7]);
            let ability = AbilityType::from_pokefinder_str(parts[8]);
            let ivs = Ivs::from_pokefinder_strs(&parts[9..][..6]);
            let gender = Gender::from_pokefinder_str(parts[17]);
            let characteristic = Characteristic::from_pokefinder_str(parts[18]);

            results.push(BaseStatic4State {
                seed,
                advance,
                pid,
                ivs,
                ability,
                gender,
                nature,
                shiny,
                characteristic,
                lead,
                level,
                encounter_slot: 0,
            });
        }
        results
    }

    macro_rules! pokefinder_honey {
        ($lead:expr, $file:expr) => {
            parse_honey_states($lead, include_str!($file))
        };
    }

    fn set_honey_slot(state: BaseStatic4State) -> BaseStatic4State {
        BaseStatic4State {
            encounter_slot: state.level - MIN_HONEY_LEVEL,
            ..state
        }
    }

    macro_rules! honey_slot_states {
        ($lead:expr, $file:expr) => {
            parse_honey_states($lead, include_str!($file))
                .into_iter()
                .map(set_honey_slot)
                .collect::<Vec<_>>()
        };
    }

    fn parse_wild_states(lead: LeadAbility, str: &str) -> Vec<BaseStatic4State> {
        let mut results: Vec<BaseStatic4State> = Vec::new();
        for raw_line in str.lines() {
            let line = raw_line.trim();

            if line.is_empty() {
                continue;
            }

            let parts: Vec<&str> = line.split("\t").collect();
            let seed = u32::from_str_radix(parts[0], 16).unwrap();
            let advance: usize = parts[1].parse().unwrap();
            // item
            let encounter_slot: u8 = parts[3].split(':').next().unwrap().parse().unwrap();
            let level: u8 = parts[4].parse().unwrap();
            let pid = u32::from_str_radix(parts[5], 16).unwrap();
            let shiny = match parts[6] {
                "No" => ShinyType::NotShiny,
                "Square" => ShinyType::SquareShiny,
                _ => ShinyType::StarShiny,
            };
            let nature = Nature::from_str(parts[7]);
            let ability = AbilityType::from_pokefinder_str(parts[8]);
            let ivs = Ivs::from_pokefinder_strs(&parts[9..][..6]);
            let gender = Gender::from_pokefinder_str(parts[17]);
            let characteristic = Characteristic::from_pokefinder_str(parts[18]);

            results.push(BaseStatic4State {
                seed,
                advance,
                pid,
                ivs,
                ability,
                gender,
                nature,
                shiny,
                characteristic,
                lead,
                level,
                encounter_slot,
            });
        }
        results
    }

    macro_rules! pokefinder_wild {
        ($lead:expr, $file:expr) => {
            parse_wild_states($lead, include_str!($file))
        };
    }

    fn drop_delay_and_hour(line: &str) -> String {
        let mut columns: Vec<&str> = line.split("\t").collect();
        columns.drain(1..3);

        columns.join("\t")
    }

    macro_rules! pokefinder_wild_with_delay_and_hour {
        ($lead:expr, $file:expr) => {{
            let lines: Vec<String> = include_str!($file)
                .lines()
                .map(drop_delay_and_hour)
                .collect();

            parse_wild_states($lead, &lines.join("\n"))
        }};
    }

    fn parse_static_states(lead: LeadAbility, str: &str) -> Vec<BaseStatic4State> {
        let mut results: Vec<BaseStatic4State> = Vec::new();
        for raw_line in str.lines() {
            let line = raw_line.trim();

            if line.is_empty() {
                continue;
            }

            let parts: Vec<&str> = line.split("\t").collect();
            let seed = u32::from_str_radix(parts[0], 16).unwrap();
            let advance: usize = parts[1].parse().unwrap();
            let pid = u32::from_str_radix(parts[2], 16).unwrap();
            let shiny = match parts[3] {
                "No" => ShinyType::NotShiny,
                "Square" => ShinyType::SquareShiny,
                _ => ShinyType::StarShiny,
            };
            let nature = Nature::from_str(parts[4]);
            let ability = AbilityType::from_pokefinder_str(parts[5]);
            let ivs = Ivs::from_pokefinder_strs(&parts[6..][..6]);
            let gender = Gender::from_pokefinder_str(parts[14]);
            let characteristic = Characteristic::from_pokefinder_str(parts[15]);

            results.push(BaseStatic4State {
                seed,
                advance,
                pid,
                ivs,
                ability,
                gender,
                nature,
                shiny,
                characteristic,
                lead,

                // The level is not included in the static pokefinder output
                level: 0,
                encounter_slot: 0,
            });
        }
        results
    }

    macro_rules! pokefinder_static {
        ($lead:expr, $file:expr) => {
            parse_static_states($lead, include_str!($file))
        };
    }

    mod method1 {
        use super::*;
        use crate::{assert_list_eq, datetime, gen4::seed_time::SeedTime4, ivs};

        #[test]
        fn offset_10() {
            let opts = SearchStatic4Opts {
                tid: 12345,
                sid: 54321,
                offset: 10,
                year: Some(2000),
                month: None,
                encounter_slots: single_slot(0),
                min_delay: 800,
                max_delay: 900,
                min_advance: 0,
                max_advance: 30,
                force_second: None,
                method: Static4Method::One,
                roamers: None,
                species: Species::Omanyte,
                lead: Static4LeadInput::None,
                filter: PkmFilter {
                    min_ivs: ivs!(30 / 30 / 30 / 20 / 20 / 20),
                    ..Default::default()
                },
            };

            let results = search_static4(&opts);
            let expected = pokefinder_static!(LeadAbility::None, "test_data/method1/offset_10.txt");

            assert_list_eq!(results, expected);
        }

        #[test]
        fn min_advance_0() {
            let opts = SearchStatic4Opts {
                tid: 12345,
                sid: 54321,
                offset: 0,
                year: Some(2000),
                month: None,
                encounter_slots: single_slot(0),
                min_delay: 800,
                max_delay: 900,
                min_advance: 0,
                max_advance: 30,
                force_second: None,
                method: Static4Method::One,
                roamers: None,
                species: Species::Omanyte,
                lead: Static4LeadInput::None,
                filter: PkmFilter {
                    min_ivs: ivs!(30 / 30 / 30 / 20 / 20 / 20),
                    ..Default::default()
                },
            };

            let results = search_static4(&opts);
            let expected =
                pokefinder_static!(LeadAbility::None, "test_data/method1/min_advance_0.txt");

            assert_list_eq!(results, expected);
        }

        #[test]
        fn min_advance_40() {
            let opts = SearchStatic4Opts {
                tid: 12345,
                sid: 54321,
                offset: 0,
                year: Some(2000),
                month: None,
                encounter_slots: single_slot(0),
                min_delay: 800,
                max_delay: 900,
                min_advance: 40,
                max_advance: 60,
                force_second: None,
                method: Static4Method::One,
                roamers: None,
                species: Species::Omanyte,
                lead: Static4LeadInput::None,
                filter: PkmFilter {
                    min_ivs: ivs!(30 / 30 / 30 / 20 / 20 / 20),
                    ..Default::default()
                },
            };

            let results = search_static4(&opts);
            let expected =
                pokefinder_static!(LeadAbility::None, "test_data/method1/min_advance_40.txt");

            assert_list_eq!(results, expected);
        }

        #[test]
        fn delay_range_uses_decoded_delay() {
            let datetime = datetime!(2026-05-14 12:34:30).unwrap();
            let seed = calc_seed(&datetime, 1749);
            let state = BaseStatic4State::new(
                seed,
                Species::Omanyte,
                Nature::Hardy,
                0,
                12345,
                54321,
                ivs!(0 / 0 / 0 / 0 / 0 / 0),
                LeadAbility::None,
                0,
            );

            let results = SeedFilters {
                offset: 0,
                min_advance: 0,
                max_advance: 0,
                year: Some(datetime.year),
                month: Some(datetime.month),
                min_delay: 800,
                max_delay: 1750,
                force_second: Some(datetime.second),
                roamers: None,
                encounter_slots: single_slot(0),
            }
            .filter(std::iter::once(state));

            assert_list_eq!(
                results,
                [Static4State {
                    state: BaseStatic4State {
                        seed: 0x860c06ef,
                        advance: 0,
                        pid: 0,
                        ivs: ivs!(0 / 0 / 0 / 0 / 0 / 0),
                        ability: AbilityType::First,
                        gender: Gender::Female,
                        nature: Nature::Hardy,
                        shiny: ShinyType::NotShiny,
                        characteristic: Characteristic::LovesToEat,
                        lead: LeadAbility::None,
                        level: 0,
                        encounter_slot: 0
                    },
                    seed_time: SeedTime4 {
                        seed: 0x860c06ef,
                        datetime: datetime!(2026-05-09 12:59:30).unwrap(),
                        delay: 1749
                    },
                    roamer_advances: 0,
                }]
            );
        }

        #[test]
        fn optional_year_returns_first_matching_year() {
            let datetime = datetime!(2026-05-14 12:34:30).unwrap();
            let seed = calc_seed(&datetime, 1749);
            let state = BaseStatic4State::new(
                seed,
                Species::Omanyte,
                Nature::Hardy,
                0,
                12345,
                54321,
                ivs!(0 / 0 / 0 / 0 / 0 / 0),
                LeadAbility::None,
                0,
            );

            let results = SeedFilters {
                offset: 0,
                min_advance: 0,
                max_advance: 0,
                year: None,
                month: Some(datetime.month),
                min_delay: 1749,
                max_delay: 1750,
                force_second: Some(datetime.second),
                roamers: None,
                encounter_slots: single_slot(0),
            }
            .filter(std::iter::once(state));

            assert_list_eq!(
                results,
                [Static4State {
                    state: BaseStatic4State {
                        seed: 0x860c06ef,
                        advance: 0,
                        pid: 0,
                        ivs: ivs!(0 / 0 / 0 / 0 / 0 / 0),
                        ability: AbilityType::First,
                        gender: Gender::Female,
                        nature: Nature::Hardy,
                        shiny: ShinyType::NotShiny,
                        characteristic: Characteristic::LovesToEat,
                        lead: LeadAbility::None,
                        level: 0,
                        encounter_slot: 0
                    },
                    seed_time: SeedTime4 {
                        seed: 0x860c06ef,
                        datetime: datetime!(2025-05-09 12:59:30).unwrap(),
                        delay: 1750
                    },
                    roamer_advances: 0,
                }]
            );
        }
    }

    mod roamers {
        use super::*;
        use crate::gen4::seed_time::SeedTime4;
        use crate::gen4::seed_time::roamers::{HgssRoamers, JohtoRoamerRoute, KantoRoamerRoute};
        use crate::{assert_list_eq, datetime, ivs};

        fn filter_seed(roamers: Option<HgssRoamers>) -> Vec<Static4State> {
            let datetime = datetime!(2026-05-14 12:34:30).unwrap();
            let seed = calc_seed(&datetime, 1749);
            let state = BaseStatic4State::new(
                seed,
                Species::Omanyte,
                Nature::Hardy,
                0,
                12345,
                54321,
                ivs!(0 / 0 / 0 / 0 / 0 / 0),
                LeadAbility::None,
                0,
            );

            SeedFilters {
                offset: 0,
                min_advance: 0,
                max_advance: 0,
                year: Some(datetime.year),
                month: Some(datetime.month),
                min_delay: 1749,
                max_delay: 1749,
                force_second: Some(datetime.second),
                roamers,
                encounter_slots: single_slot(0),
            }
            .filter(std::iter::once(state))
        }

        #[test]
        fn keeps_hits_below_roamer_advances() {
            let results = filter_seed(Some(HgssRoamers {
                raikou: Some(JohtoRoamerRoute::Route42),
                entei: Some(JohtoRoamerRoute::Route42),
                lati: Some(KantoRoamerRoute::Route1),
                player_previous_route: None,
            }));

            assert_list_eq!(
                results,
                [Static4State {
                    state: BaseStatic4State {
                        seed: 0x860c06ef,
                        advance: 0,
                        pid: 0,
                        ivs: ivs!(0 / 0 / 0 / 0 / 0 / 0),
                        ability: AbilityType::First,
                        gender: Gender::Female,
                        nature: Nature::Hardy,
                        shiny: ShinyType::NotShiny,
                        characteristic: Characteristic::LovesToEat,
                        lead: LeadAbility::None,
                        level: 0,
                        encounter_slot: 0
                    },
                    seed_time: SeedTime4 {
                        seed: 0x860c06ef,
                        datetime: datetime!(2026-05-09 12:59:30).unwrap(),
                        delay: 1749
                    },
                    roamer_advances: 3,
                }]
            );
        }

        #[test]
        fn no_roamer_advances_without_roamers() {
            let results = filter_seed(None);

            assert_list_eq!(
                results,
                [Static4State {
                    state: BaseStatic4State {
                        seed: 0x860c06ef,
                        advance: 0,
                        pid: 0,
                        ivs: ivs!(0 / 0 / 0 / 0 / 0 / 0),
                        ability: AbilityType::First,
                        gender: Gender::Female,
                        nature: Nature::Hardy,
                        shiny: ShinyType::NotShiny,
                        characteristic: Characteristic::LovesToEat,
                        lead: LeadAbility::None,
                        level: 0,
                        encounter_slot: 0
                    },
                    seed_time: SeedTime4 {
                        seed: 0x860c06ef,
                        datetime: datetime!(2026-05-09 12:59:30).unwrap(),
                        delay: 1749
                    },
                    roamer_advances: 0,
                }]
            );
        }
    }

    mod slot_times {
        use super::*;
        use crate::gen4::TimeOfDay;
        use crate::gen4::seed_time::SeedTime4;
        use crate::{assert_list_eq, datetime, ivs};

        const fn timed_slot(
            encounter_slot: u8,
            time_of_day: Option<TimeOfDay>,
        ) -> EncounterSlotLevel {
            EncounterSlotLevel {
                encounter_slot,
                level: 0,
                time_of_day,
            }
        }

        fn state_in_slot(encounter_slot: u8) -> BaseStatic4State {
            let datetime = datetime!(2026-05-14 12:34:30).unwrap();

            BaseStatic4State::new(
                calc_seed(&datetime, 1749),
                Species::Omanyte,
                Nature::Hardy,
                0,
                12345,
                54321,
                ivs!(0 / 0 / 0 / 0 / 0 / 0),
                LeadAbility::None,
                encounter_slot,
            )
        }

        fn day_state_in_slot(encounter_slot: u8) -> Static4State {
            Static4State {
                state: BaseStatic4State {
                    seed: 0x860c06ef,
                    advance: 0,
                    pid: 0,
                    ivs: ivs!(0 / 0 / 0 / 0 / 0 / 0),
                    ability: AbilityType::First,
                    gender: Gender::Female,
                    nature: Nature::Hardy,
                    shiny: ShinyType::NotShiny,
                    characteristic: Characteristic::LovesToEat,
                    lead: LeadAbility::None,
                    level: 0,
                    encounter_slot,
                },
                seed_time: SeedTime4 {
                    seed: 0x860c06ef,
                    datetime: datetime!(2026-05-09 12:59:30).unwrap(),
                    delay: 1749,
                },
                roamer_advances: 0,
            }
        }

        #[test]
        fn day_seed_keeps_only_slots_active_during_the_day() {
            let results = SeedFilters {
                offset: 0,
                min_advance: 0,
                max_advance: 0,
                year: Some(2026),
                month: Some(5),
                min_delay: 1749,
                max_delay: 1749,
                force_second: Some(30),
                roamers: None,
                encounter_slots: vec![
                    timed_slot(0, None),
                    timed_slot(1, Some(TimeOfDay::Morning)),
                    timed_slot(2, Some(TimeOfDay::Day)),
                    timed_slot(3, Some(TimeOfDay::Night)),
                    timed_slot(4, Some(TimeOfDay::Morning)),
                    timed_slot(4, Some(TimeOfDay::Day)),
                ],
            }
            .filter((0..6).map(state_in_slot));

            let expected = [
                day_state_in_slot(0),
                day_state_in_slot(2),
                day_state_in_slot(4),
            ];

            assert_list_eq!(results, expected);
        }
    }

    mod methodj {
        use super::*;
        use crate::{assert_list_eq, ivs};

        #[test]
        fn no_lead() {
            let opts = SearchStatic4Opts {
                tid: 12345,
                sid: 54321,
                offset: 0,
                lead: Static4LeadInput::None,
                method: Static4Method::DpptJ,
                roamers: None,
                species: Species::Drifloon,
                filter: PkmFilter {
                    min_ivs: ivs!(30 / 30 / 30 / 20 / 20 / 20),
                    ..Default::default()
                },
                year: Some(2000),
                month: None,
                encounter_slots: single_slot(0),
                min_delay: 800,
                max_delay: 900,
                min_advance: 0,
                max_advance: 30,
                force_second: None,
            };
            let results = search_static4(&opts);
            let expected = pokefinder_static!(LeadAbility::None, "test_data/methodj/no_lead.txt");

            assert_list_eq!(results, expected);
        }

        #[test]
        fn pressure() {
            let opts = SearchStatic4Opts {
                tid: 12345,
                sid: 54321,
                offset: 0,
                lead: Static4LeadInput::Pressure,
                method: Static4Method::DpptJ,
                roamers: None,
                species: Species::Drifloon,
                filter: PkmFilter {
                    min_ivs: ivs!(30 / 30 / 30 / 20 / 20 / 20),
                    ..Default::default()
                },
                year: Some(2000),
                month: None,
                encounter_slots: single_slot(0),
                min_delay: 800,
                max_delay: 900,
                min_advance: 0,
                max_advance: 30,
                force_second: None,
            };
            let results = search_static4(&opts);
            // Pressure is a no-op for static Pokemon, so same behavior as no lead
            let expected =
                pokefinder_static!(LeadAbility::Pressure, "test_data/methodj/no_lead.txt");

            assert_list_eq!(results, expected);
        }

        #[test]
        fn cutecharm_m() {
            let opts = SearchStatic4Opts {
                tid: 12345,
                sid: 54321,
                offset: 0,
                method: Static4Method::DpptJ,
                roamers: None,
                species: Species::Drifloon,
                lead: Static4LeadInput::CutecharmM,
                filter: PkmFilter {
                    min_ivs: ivs!(30 / 30 / 30 / 20 / 20 / 20),
                    ..Default::default()
                },
                year: Some(2000),
                month: None,
                encounter_slots: single_slot(0),
                min_delay: 800,
                max_delay: 900,
                min_advance: 0,
                max_advance: 30,
                force_second: None,
            };
            let results = search_static4(&opts);
            let expected =
                pokefinder_static!(LeadAbility::CutecharmM, "test_data/methodj/cutecharm_m.txt");

            assert_list_eq!(results, expected);
        }

        #[test]
        fn cutecharm_f() {
            let opts = SearchStatic4Opts {
                tid: 12345,
                sid: 54321,
                offset: 0,
                method: Static4Method::DpptJ,
                roamers: None,
                species: Species::Drifloon,
                lead: Static4LeadInput::CutecharmF,
                filter: PkmFilter {
                    min_ivs: ivs!(30 / 30 / 30 / 20 / 20 / 20),
                    ..Default::default()
                },
                year: Some(2000),
                month: None,
                encounter_slots: single_slot(0),
                min_delay: 800,
                max_delay: 900,
                min_advance: 0,
                max_advance: 30,
                force_second: None,
            };
            let results = search_static4(&opts);
            let expected =
                pokefinder_static!(LeadAbility::CutecharmF, "test_data/methodj/cutecharm_f.txt");

            assert_list_eq!(results, expected);
        }

        #[test]
        fn sync() {
            let opts = SearchStatic4Opts {
                tid: 12345,
                sid: 54321,
                offset: 0,
                method: Static4Method::DpptJ,
                roamers: None,
                species: Species::Drifloon,
                lead: Static4LeadInput::Synchronize,
                filter: PkmFilter {
                    min_ivs: ivs!(30 / 30 / 30 / 25 / 25 / 20),
                    ..Default::default()
                },
                year: Some(2000),
                month: None,
                encounter_slots: single_slot(0),
                min_delay: 800,
                max_delay: 801,
                min_advance: 0,
                max_advance: 200,
                force_second: None,
            };
            let results = search_static4(&opts);
            let expected = pokefinder_static!(LeadAbility::None, "test_data/methodj/sync.txt")
                .into_iter()
                .map(|mut state| {
                    state.lead = LeadAbility::Synchronize(state.nature);
                    state
                })
                .collect::<Vec<_>>();

            assert_list_eq!(results, expected);
        }
    }

    mod methodk {
        use super::*;
        use crate::{assert_list_eq, ivs};

        #[test]
        fn no_lead() {
            let opts = SearchStatic4Opts {
                tid: 12345,
                sid: 54321,
                offset: 0,
                species: Species::Snorlax,
                method: Static4Method::HgssK,
                roamers: None,
                lead: Static4LeadInput::None,
                filter: PkmFilter {
                    min_ivs: ivs!(30 / 30 / 30 / 20 / 20 / 20),
                    ..Default::default()
                },
                encounter_slots: single_slot(0),
                min_advance: 0,
                max_advance: 30,
                min_delay: 800,
                max_delay: 900,
                year: Some(2000),
                month: None,
                force_second: None,
            };
            let results = search_static4(&opts);
            let expected = pokefinder_static!(LeadAbility::None, "test_data/methodk/no_lead.txt");

            assert_list_eq!(results, expected);
        }

        #[test]
        fn pressure() {
            let opts = SearchStatic4Opts {
                tid: 12345,
                sid: 54321,
                offset: 0,
                species: Species::Snorlax,
                method: Static4Method::HgssK,
                roamers: None,
                lead: Static4LeadInput::Pressure,
                filter: PkmFilter {
                    min_ivs: ivs!(30 / 30 / 30 / 20 / 20 / 20),
                    ..Default::default()
                },
                encounter_slots: single_slot(0),
                min_advance: 0,
                max_advance: 30,
                min_delay: 800,
                max_delay: 900,
                year: Some(2000),
                month: None,
                force_second: None,
            };
            let results = search_static4(&opts);
            // Pressure is a no-op for static Pokemon, so same behavior as no lead
            let expected =
                pokefinder_static!(LeadAbility::Pressure, "test_data/methodk/no_lead.txt");

            assert_list_eq!(results, expected);
        }

        #[test]
        fn sync() {
            let opts = SearchStatic4Opts {
                tid: 12345,
                sid: 54321,
                offset: 0,
                species: Species::Snorlax,
                method: Static4Method::HgssK,
                roamers: None,
                lead: Static4LeadInput::Synchronize,
                filter: PkmFilter {
                    min_ivs: ivs!(30 / 30 / 30 / 25 / 25 / 20),
                    ..Default::default()
                },
                encounter_slots: single_slot(0),
                min_advance: 0,
                max_advance: 200,
                min_delay: 800,
                max_delay: 801,
                year: Some(2000),
                month: None,
                force_second: None,
            };
            let results = search_static4(&opts);
            let expected = pokefinder_static!(LeadAbility::None, "test_data/methodk/sync.txt")
                .into_iter()
                .map(|mut state| {
                    state.lead = LeadAbility::Synchronize(state.nature);
                    state
                })
                .collect::<Vec<_>>();

            assert_list_eq!(results, expected);
        }

        #[test]
        fn cutecharm_f() {
            let opts = SearchStatic4Opts {
                tid: 12345,
                sid: 54321,
                offset: 0,
                species: Species::Snorlax,
                method: Static4Method::HgssK,
                roamers: None,
                lead: Static4LeadInput::CutecharmF,
                filter: PkmFilter {
                    min_ivs: ivs!(30 / 30 / 30 / 20 / 20 / 20),
                    ..Default::default()
                },
                encounter_slots: single_slot(0),
                min_advance: 0,
                max_advance: 30,
                min_delay: 800,
                max_delay: 900,
                year: Some(2000),
                month: None,
                force_second: None,
            };
            let results = search_static4(&opts);
            let expected =
                pokefinder_static!(LeadAbility::CutecharmF, "test_data/methodk/cutecharm_f.txt");

            assert_list_eq!(results, expected);
        }

        #[test]
        fn cutecharm_m() {
            let opts = SearchStatic4Opts {
                tid: 12345,
                sid: 54321,
                offset: 0,
                species: Species::Snorlax,
                method: Static4Method::HgssK,
                roamers: None,
                lead: Static4LeadInput::CutecharmM,
                filter: PkmFilter {
                    min_ivs: ivs!(30 / 30 / 30 / 20 / 20 / 20),
                    ..Default::default()
                },
                encounter_slots: single_slot(0),
                min_advance: 0,
                max_advance: 30,
                min_delay: 800,
                max_delay: 900,
                year: Some(2000),
                month: None,
                force_second: None,
            };
            let results = search_static4(&opts);
            let expected =
                pokefinder_static!(LeadAbility::CutecharmM, "test_data/methodk/cutecharm_m.txt");

            assert_list_eq!(results, expected);
        }
    }

    mod method_honey {
        use super::*;
        use crate::{assert_list_eq, ivs};

        #[test]
        fn no_lead() {
            let opts = SearchStatic4Opts {
                tid: 12345,
                sid: 54321,
                offset: 0,
                species: Species::Munchlax,
                method: Static4Method::Honey,
                roamers: None,
                lead: Static4LeadInput::None,
                filter: PkmFilter {
                    min_ivs: ivs!(30 / 30 / 30 / 20 / 20 / 20),
                    ..Default::default()
                },
                encounter_slots: honey_slots(),
                min_advance: 0,
                max_advance: 30,
                min_delay: 800,
                max_delay: 900,
                year: Some(2000),
                month: None,
                force_second: None,
            };
            let results = search_static4(&opts);
            let expected =
                honey_slot_states!(LeadAbility::None, "test_data/method_honey/no_lead.txt");

            assert_list_eq!(results, expected);
        }

        #[test]
        fn sync() {
            let opts = SearchStatic4Opts {
                tid: 12345,
                sid: 54321,
                offset: 0,
                species: Species::Munchlax,
                method: Static4Method::Honey,
                roamers: None,
                lead: Static4LeadInput::Synchronize,
                filter: PkmFilter {
                    min_ivs: ivs!(30 / 30 / 30 / 25 / 25 / 20),
                    ..Default::default()
                },
                encounter_slots: honey_slots(),
                min_advance: 0,
                max_advance: 200,
                min_delay: 800,
                max_delay: 801,
                year: Some(2000),
                month: None,
                force_second: None,
            };
            let results = search_static4(&opts);
            let expected = honey_slot_states!(LeadAbility::None, "test_data/method_honey/sync.txt")
                .into_iter()
                .map(|mut state| {
                    state.lead = LeadAbility::Synchronize(state.nature);
                    state
                })
                .collect::<Vec<_>>();

            assert_list_eq!(results, expected);
        }

        #[test]
        fn cutecharm_f() {
            let opts = SearchStatic4Opts {
                tid: 12345,
                sid: 54321,
                offset: 0,
                species: Species::Munchlax,
                method: Static4Method::Honey,
                roamers: None,
                lead: Static4LeadInput::CutecharmF,
                filter: PkmFilter {
                    min_ivs: ivs!(30 / 30 / 30 / 20 / 20 / 20),
                    ..Default::default()
                },
                encounter_slots: honey_slots(),
                min_advance: 0,
                max_advance: 30,
                min_delay: 800,
                max_delay: 900,
                year: Some(2000),
                month: None,
                force_second: None,
            };
            let results = search_static4(&opts);
            let expected = honey_slot_states!(
                LeadAbility::CutecharmF,
                "test_data/method_honey/cutecharm_f.txt"
            );

            assert_list_eq!(results, expected);
        }

        #[test]
        fn cutecharm_m() {
            let opts = SearchStatic4Opts {
                tid: 12345,
                sid: 54321,
                offset: 0,
                species: Species::Munchlax,
                method: Static4Method::Honey,
                roamers: None,
                lead: Static4LeadInput::CutecharmM,
                filter: PkmFilter {
                    min_ivs: ivs!(30 / 30 / 30 / 20 / 20 / 20),
                    ..Default::default()
                },
                encounter_slots: honey_slots(),
                min_advance: 0,
                max_advance: 30,
                min_delay: 800,
                max_delay: 900,
                year: Some(2000),
                month: None,
                force_second: None,
            };
            let results = search_static4(&opts);
            let expected = honey_slot_states!(
                LeadAbility::CutecharmM,
                "test_data/method_honey/cutecharm_m.txt"
            );

            assert_list_eq!(results, expected);
        }

        #[test]
        fn pressure() {
            let opts = SearchStatic4Opts {
                tid: 12345,
                sid: 54321,
                offset: 0,
                species: Species::Munchlax,
                method: Static4Method::Honey,
                roamers: None,
                lead: Static4LeadInput::Pressure,
                filter: PkmFilter {
                    min_ivs: ivs!(30 / 30 / 30 / 20 / 20 / 20),
                    ..Default::default()
                },
                encounter_slots: honey_slots(),
                min_advance: 0,
                max_advance: 30,
                min_delay: 800,
                max_delay: 900,
                year: Some(2000),
                month: None,
                force_second: None,
            };
            let results = search_static4(&opts);
            let expected =
                honey_slot_states!(LeadAbility::Pressure, "test_data/method_honey/pressure.txt");

            assert_list_eq!(results, expected);
        }
    }

    mod method_dppt_wild {
        use super::*;
        use crate::{assert_list_eq, ivs};

        // Diamond Route 201 grass slot 0 is a level 2 Starly
        const STARLY_SLOT: EncounterSlotLevel = EncounterSlotLevel {
            encounter_slot: 0,
            level: 2,
            time_of_day: None,
        };

        fn search_wild_states(
            species: Species,
            lead: Static4LeadInput,
            encounter_slots: Vec<EncounterSlotLevel>,
        ) -> Vec<Static4State> {
            let opts = SearchStatic4Opts {
                tid: 12345,
                sid: 54321,
                offset: 0,
                species,
                method: Static4Method::DpptWild,
                roamers: None,
                lead,
                filter: PkmFilter {
                    min_ivs: ivs!(30 / 30 / 30 / 20 / 20 / 20),
                    ..Default::default()
                },
                encounter_slots,
                min_advance: 0,
                max_advance: 30,
                min_delay: 800,
                max_delay: 900,
                year: Some(2000),
                month: None,
                force_second: None,
            };

            search_static4(&opts)
        }

        fn search_starly_states(
            lead: Static4LeadInput,
            encounter_slots: Vec<EncounterSlotLevel>,
        ) -> Vec<Static4State> {
            search_wild_states(Species::Starly, lead, encounter_slots)
        }

        fn slot_levels(slot_level_pairs: &[(u8, u8)]) -> Vec<EncounterSlotLevel> {
            slot_level_pairs
                .iter()
                .map(|&(encounter_slot, level)| EncounterSlotLevel {
                    encounter_slot,
                    level,
                    time_of_day: None,
                })
                .collect()
        }

        fn state_in_slot(encounter_slot: u8, level: u8) -> BaseStatic4State {
            BaseStatic4State {
                seed: 0,
                advance: 0,
                pid: 0,
                ivs: ivs!(0 / 0 / 0 / 0 / 0 / 0),
                ability: AbilityType::First,
                gender: Gender::Female,
                nature: Nature::Hardy,
                shiny: ShinyType::NotShiny,
                characteristic: Characteristic::LovesToEat,
                lead: LeadAbility::None,
                level,
                encounter_slot,
            }
        }

        #[test]
        fn each_slot_has_its_own_level() {
            let encounter_slots = [
                STARLY_SLOT,
                EncounterSlotLevel {
                    encounter_slot: 2,
                    level: 3,
                    time_of_day: None,
                },
            ];

            let states = [
                state_in_slot(0, 0),
                state_in_slot(1, 0),
                state_in_slot(2, 0),
                state_in_slot(11, 0),
            ];

            let results = states
                .into_iter()
                .filter_map(|state| set_level_from_slot(state, &encounter_slots))
                .collect::<Vec<_>>();

            let expected = vec![state_in_slot(0, 2), state_in_slot(2, 3)];

            assert_list_eq!(results, expected);
        }

        #[test]
        fn no_encounter_slots() {
            let results = search_starly_states(Static4LeadInput::None, vec![]);
            let expected: Vec<BaseStatic4State> = vec![];

            assert_list_eq!(results, expected);
        }

        #[test]
        fn diamond_route_201_starly() {
            let encounter_slots = slot_levels(&[(0, 2), (2, 3), (4, 3), (6, 3), (8, 2), (10, 2)]);

            let results = search_starly_states(Static4LeadInput::None, encounter_slots);
            let expected = pokefinder_wild_with_delay_and_hour!(
                LeadAbility::None,
                "test_data/method_dppt_wild/route_201_starly.txt"
            );

            assert_list_eq!(results, expected);
        }

        #[test]
        fn platinum_route_213_shellos() {
            let encounter_slots = slot_levels(&[(0, 24), (5, 25), (9, 26), (11, 26)]);

            let results = search_wild_states(
                Species::Shellos_East,
                Static4LeadInput::None,
                encounter_slots,
            );

            let expected = pokefinder_wild_with_delay_and_hour!(
                LeadAbility::None,
                "test_data/method_dppt_wild/route_213_shellos.txt"
            );

            assert_list_eq!(results, expected);
        }

        #[test]
        fn no_lead() {
            let results = search_starly_states(Static4LeadInput::None, vec![STARLY_SLOT]);
            let expected =
                pokefinder_wild!(LeadAbility::None, "test_data/method_dppt_wild/no_lead.txt");

            assert_list_eq!(results, expected);
        }

        #[test]
        fn sync() {
            let results = search_starly_states(Static4LeadInput::Synchronize, vec![STARLY_SLOT]);
            let expected =
                pokefinder_wild!(LeadAbility::None, "test_data/method_dppt_wild/sync.txt")
                    .into_iter()
                    .map(|mut state| {
                        state.lead = LeadAbility::Synchronize(state.nature);
                        state
                    })
                    .collect::<Vec<_>>();

            assert_list_eq!(results, expected);
        }

        #[test]
        fn cutecharm_f() {
            let results = search_starly_states(Static4LeadInput::CutecharmF, vec![STARLY_SLOT]);
            let expected = pokefinder_wild!(
                LeadAbility::CutecharmF,
                "test_data/method_dppt_wild/cutecharm_f.txt"
            );

            assert_list_eq!(results, expected);
        }

        #[test]
        fn cutecharm_m() {
            let results = search_starly_states(Static4LeadInput::CutecharmM, vec![STARLY_SLOT]);
            let expected = pokefinder_wild!(
                LeadAbility::CutecharmM,
                "test_data/method_dppt_wild/cutecharm_m.txt"
            );

            assert_list_eq!(results, expected);
        }
    }

    mod method_radar {
        use super::*;
        use crate::{assert_list_eq, ivs};

        #[test]
        fn no_lead() {
            let opts = SearchStatic4Opts {
                tid: 39259,
                sid: 25081,
                offset: 0,
                method: Static4Method::Radar,
                roamers: None,
                species: Species::Snover,
                lead: Static4LeadInput::None,
                filter: PkmFilter {
                    min_ivs: ivs!(28 / 28 / 28 / 28 / 28 / 28),
                    ..Default::default()
                },
                year: Some(2000),
                month: None,
                encounter_slots: single_slot(33),
                min_delay: 800,
                max_delay: 900,
                min_advance: 0,
                max_advance: 30,
                force_second: None,
            };
            let results = search_static4(&opts);
            let expected =
                pokefinder_honey!(LeadAbility::None, "test_data/method_pokeradar/no_lead.txt");

            assert_list_eq!(results, expected);
        }

        #[test]
        fn sync() {
            let opts = SearchStatic4Opts {
                tid: 39259,
                sid: 25081,
                offset: 0,
                method: Static4Method::Radar,
                roamers: None,
                species: Species::Snover,
                lead: Static4LeadInput::Synchronize,
                filter: PkmFilter {
                    min_ivs: ivs!(28 / 28 / 28 / 28 / 28 / 28),
                    ..Default::default()
                },
                year: Some(2000),
                month: None,
                encounter_slots: single_slot(33),
                min_delay: 800,
                max_delay: 900,
                min_advance: 0,
                max_advance: 5,
                force_second: None,
            };
            let results = search_static4(&opts);
            let expected =
                pokefinder_honey!(LeadAbility::None, "test_data/method_pokeradar/sync.txt")
                    .into_iter()
                    .map(|mut state| {
                        state.lead = LeadAbility::Synchronize(state.nature);
                        state
                    })
                    .collect::<Vec<_>>();

            assert_list_eq!(results, expected);
        }

        #[test]
        fn cutecharm_f() {
            let opts = SearchStatic4Opts {
                tid: 39259,
                sid: 25081,
                offset: 0,
                method: Static4Method::Radar,
                roamers: None,
                species: Species::Snover,
                lead: Static4LeadInput::CutecharmF,
                filter: PkmFilter {
                    min_ivs: ivs!(28 / 28 / 28 / 28 / 28 / 28),
                    ..Default::default()
                },
                year: Some(2000),
                month: None,
                encounter_slots: single_slot(33),
                min_delay: 800,
                max_delay: 900,
                min_advance: 0,
                max_advance: 30,
                force_second: None,
            };
            let results = search_static4(&opts);
            let expected = pokefinder_honey!(
                LeadAbility::CutecharmF,
                "test_data/method_pokeradar/cutecharm_f.txt"
            );

            assert_list_eq!(results, expected);
        }

        #[test]
        fn cutecharm_m() {
            let opts = SearchStatic4Opts {
                tid: 39259,
                sid: 25081,
                offset: 0,
                method: Static4Method::Radar,
                roamers: None,
                species: Species::Snover,
                lead: Static4LeadInput::CutecharmM,
                filter: PkmFilter {
                    min_ivs: ivs!(28 / 28 / 28 / 28 / 28 / 28),
                    ..Default::default()
                },
                year: Some(2000),
                month: None,
                encounter_slots: single_slot(33),
                min_delay: 800,
                max_delay: 900,
                min_advance: 0,
                max_advance: 30,
                force_second: None,
            };
            let results = search_static4(&opts);
            let expected = pokefinder_honey!(
                LeadAbility::CutecharmM,
                "test_data/method_pokeradar/cutecharm_m.txt"
            );

            assert_list_eq!(results, expected);
        }
    }

    mod method_shiny_k {
        use super::*;
        use crate::{assert_list_eq, ivs};

        #[test]
        fn no_lead() {
            let opts = SearchStatic4Opts {
                tid: 12345,
                sid: 54321,
                offset: 0,
                method: Static4Method::ShinyHgssK,
                roamers: None,
                species: Species::Gyarados,
                lead: Static4LeadInput::None,
                filter: PkmFilter {
                    min_ivs: ivs!(28 / 28 / 28 / 28 / 28 / 28),
                    ..Default::default()
                },
                year: Some(2000),
                month: None,
                encounter_slots: single_slot(0),
                min_delay: 800,
                max_delay: 900,
                min_advance: 0,
                max_advance: 30,
                force_second: None,
            };
            let results = search_static4(&opts);
            let expected =
                pokefinder_static!(LeadAbility::None, "test_data/methodk/shiny_gyarados.txt");

            assert_list_eq!(results, expected);
        }
    }

    mod method_radar_shiny {
        use super::*;
        use crate::{assert_list_eq, ivs};

        #[test]
        fn no_lead() {
            let opts = SearchStatic4Opts {
                tid: 39259,
                sid: 25081,
                offset: 0,
                method: Static4Method::ShinyRadar,
                roamers: None,
                species: Species::Snover,
                lead: Static4LeadInput::None,
                filter: PkmFilter {
                    min_ivs: ivs!(28 / 28 / 28 / 28 / 28 / 28),
                    ..Default::default()
                },
                year: Some(2000),
                month: None,
                encounter_slots: single_slot(33),
                min_delay: 800,
                max_delay: 900,
                min_advance: 0,
                max_advance: 30,
                force_second: None,
            };
            let results = search_static4(&opts);
            let expected = pokefinder_honey!(
                LeadAbility::None,
                "test_data/method_shiny_pokeradar/no_lead.txt"
            );

            assert_list_eq!(results, expected);
        }

        #[test]
        fn sync() {
            let opts = SearchStatic4Opts {
                tid: 39259,
                sid: 25081,
                offset: 0,
                method: Static4Method::ShinyRadar,
                roamers: None,
                species: Species::Snover,
                lead: Static4LeadInput::Synchronize,
                filter: PkmFilter {
                    min_ivs: ivs!(28 / 28 / 28 / 28 / 28 / 28),
                    ..Default::default()
                },
                year: Some(2000),
                month: None,
                encounter_slots: single_slot(33),
                min_delay: 800,
                max_delay: 900,
                min_advance: 0,
                max_advance: 5,
                force_second: None,
            };
            let results = search_static4(&opts);
            let expected = pokefinder_honey!(
                LeadAbility::None,
                "test_data/method_shiny_pokeradar/sync.txt"
            )
            .into_iter()
            .map(|mut state| {
                state.lead = LeadAbility::Synchronize(state.nature);
                state
            })
            .collect::<Vec<_>>();

            assert_list_eq!(results, expected);
        }

        #[test]
        fn cutecharm_f() {
            let opts = SearchStatic4Opts {
                tid: 39259,
                sid: 25081,
                offset: 0,
                method: Static4Method::ShinyRadar,
                roamers: None,
                species: Species::Snover,
                lead: Static4LeadInput::CutecharmF,
                filter: PkmFilter {
                    min_ivs: ivs!(28 / 28 / 28 / 28 / 28 / 28),
                    ..Default::default()
                },
                year: Some(2000),
                month: None,
                encounter_slots: single_slot(33),
                min_delay: 800,
                max_delay: 900,
                min_advance: 0,
                max_advance: 30,
                force_second: None,
            };
            let results = search_static4(&opts);
            let expected = pokefinder_honey!(
                LeadAbility::CutecharmF,
                "test_data/method_shiny_pokeradar/cutecharm_f.txt"
            );

            assert_list_eq!(results, expected);
        }

        #[test]
        fn cutecharm_m() {
            let opts = SearchStatic4Opts {
                tid: 39259,
                sid: 25081,
                offset: 0,
                method: Static4Method::ShinyRadar,
                roamers: None,
                species: Species::Snover,
                lead: Static4LeadInput::CutecharmM,
                filter: PkmFilter {
                    min_ivs: ivs!(28 / 28 / 28 / 28 / 28 / 28),
                    ..Default::default()
                },
                year: Some(2000),
                month: None,
                encounter_slots: single_slot(33),
                min_delay: 800,
                max_delay: 900,
                min_advance: 0,
                max_advance: 30,
                force_second: None,
            };
            let results = search_static4(&opts);
            let expected = pokefinder_honey!(
                LeadAbility::CutecharmM,
                "test_data/method_shiny_pokeradar/cutecharm_m.txt"
            );

            assert_list_eq!(results, expected);
        }
    }
}
