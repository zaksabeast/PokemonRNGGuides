use crate::{
    AbilityType, EncounterSlot, Gender, HiddenPower, HiddenPowerFilter, Ivs, Nature, PkmFilter,
    PokemonType, ShinyFilter, ShinyType, Species, assert_list_eq,
    gen3::{
        Gen3Lead, Gen3Method, Gen3PkmFilter, SpeciesData, Wild3Action, Wild3EncounterGameData,
        Wild3EncounterIndex, Wild3FeebasState, Wild3InitialCycleDistribution, Wild3MapGameData,
        Wild3MapSetups, Wild3PlayingSong, Wild3SearcherCycleOpts, Wild3SearcherOptions,
        Wild3SearcherResultMon, Wild3Weather, calculate_pid_speed, search_wild3_naive,
    },
    rng::lcrng::Pokerng,
};

#[test]
fn test_search_wild3_naive_no_filter() {
    let options = Wild3SearcherOptions {
        leads: vec![Gen3Lead::Vanilla],
        methods: vec![Gen3Method::Wild1],
        max_advances: 2,
        max_result_count: 100,
        ..Default::default()
    };

    let expected_results = [
        Wild3SearcherResultMon {
            advance: 0,
            seed: Pokerng::with_jump(options.initial_seed, 0).seed(),
            map_idx: 0,
            encounter_idx: Wild3EncounterIndex::Slot(EncounterSlot::Slot0),
            cycle_data_by_lead: None,
            pid: 0xFC3367DB,
            shiny: ShinyType::NotShiny,
            nature: Nature::Bold,
            ability: AbilityType::Second,
            ivs: Ivs::new(12, 25, 27, 2, 31, 30),
            gender: Gender::Male,
            method: Gen3Method::Wild1,
            lead: Gen3Lead::Vanilla,
            hidden_power: HiddenPower::new(PokemonType::Water, 68),
            species: Species::Shuckle,
            ..Default::default()
        },
        Wild3SearcherResultMon {
            advance: 1,
            seed: Pokerng::with_jump(options.initial_seed, 1).seed(),
            map_idx: 0,
            encounter_idx: Wild3EncounterIndex::Slot(EncounterSlot::Slot5),
            cycle_data_by_lead: None,
            pid: 0x60A1E414,
            shiny: ShinyType::NotShiny,
            nature: Nature::Calm,
            ability: AbilityType::First,
            ivs: Ivs::new(11, 25, 10, 25, 3, 24),
            gender: Gender::Female,
            method: Gen3Method::Wild1,
            lead: Gen3Lead::Vanilla,
            hidden_power: HiddenPower::new(PokemonType::Psychic, 53),
            species: Species::Shuckle,
            ..Default::default()
        },
        Wild3SearcherResultMon {
            advance: 2,
            seed: Pokerng::with_jump(options.initial_seed, 2).seed(),
            map_idx: 0,
            encounter_idx: Wild3EncounterIndex::Slot(EncounterSlot::Slot0),
            cycle_data_by_lead: None,
            pid: 0x639E3D69,
            shiny: ShinyType::NotShiny,
            nature: Nature::Bashful,
            ability: AbilityType::Second,
            ivs: Ivs::new(9, 9, 7, 20, 26, 13),
            gender: Gender::Female,
            method: Gen3Method::Wild1,
            lead: Gen3Lead::Vanilla,
            hidden_power: HiddenPower::new(PokemonType::Ground, 52),
            species: Species::Shuckle,
            ..Default::default()
        },
    ];
    let result = search_wild3_naive(&options);
    assert_list_eq!(result, expected_results);
}

#[test]
fn test_search_wild3_naive_with_filter() {
    let mut options = Wild3SearcherOptions {
        initial_seed: 0x346A4A45,
        methods: vec![Gen3Method::Wild1],
        initial_advances: 60,
        max_advances: 3540,
        max_result_count: 100,
        leads: vec![Gen3Lead::Vanilla],
        filter: PkmFilter {
            nature: PkmFilter::new_nature_filter(&[Nature::Adamant]),
            gender: Some(Gender::Female),
            min_ivs: Ivs::new(10, 10, 10, 10, 10, 10),
            ability: Some(AbilityType::Second),
            ..Default::default()
        },
        gen3_filter: Gen3PkmFilter {
            species: Some(Species::Shuckle),
            ..Default::default()
        },
        ..Default::default()
    };

    options.map_setups[0].map_data.slots_by_action[Wild3Action::SweetScentLand as usize]
        [EncounterSlot::Slot0 as usize]
        .species_data
        .species = Species::Shuckle;
    options.map_setups[0].map_data.slots_by_action[Wild3Action::SweetScentLand as usize]
        [EncounterSlot::Slot6 as usize]
        .species_data
        .species = Species::Shuckle;
    options.map_setups[0].map_data.slots_by_action[Wild3Action::SweetScentLand as usize]
        [EncounterSlot::Slot8 as usize]
        .species_data
        .species = Species::Shuckle;

    let expected_results = [
        Wild3SearcherResultMon {
            advance: 908,
            seed: Pokerng::with_jump(options.initial_seed, 908).seed(),
            map_idx: 0,
            encounter_idx: Wild3EncounterIndex::Slot(EncounterSlot::Slot0),
            cycle_data_by_lead: None,
            pid: 0x02FA9E49,
            shiny: ShinyType::NotShiny,
            nature: Nature::Adamant,
            ability: AbilityType::Second,
            ivs: Ivs::new(12, 29, 23, 10, 14, 13),
            gender: Gender::Female,
            method: Gen3Method::Wild1,
            lead: Gen3Lead::Vanilla,
            hidden_power: HiddenPower::new(PokemonType::Ground, 63),
            species: Species::Shuckle,
            ..Default::default()
        },
        Wild3SearcherResultMon {
            advance: 3543,
            seed: Pokerng::with_jump(options.initial_seed, 3543).seed(),
            map_idx: 0,
            encounter_idx: Wild3EncounterIndex::Slot(EncounterSlot::Slot0),
            cycle_data_by_lead: None,
            pid: 0xA44D455D,
            shiny: ShinyType::NotShiny,
            nature: Nature::Adamant,
            ability: AbilityType::Second,
            ivs: Ivs::new(31, 13, 30, 26, 21, 24),
            gender: Gender::Female,
            method: Gen3Method::Wild1,
            lead: Gen3Lead::Vanilla,
            hidden_power: HiddenPower::new(PokemonType::Fire, 43),
            species: Species::Shuckle,
            ..Default::default()
        },
        Wild3SearcherResultMon {
            advance: 3577,
            seed: Pokerng::with_jump(options.initial_seed, 3577).seed(),
            map_idx: 0,
            encounter_idx: Wild3EncounterIndex::Slot(EncounterSlot::Slot6),
            cycle_data_by_lead: None,
            pid: 0xA44D455D,
            shiny: ShinyType::NotShiny,
            nature: Nature::Adamant,
            ability: AbilityType::Second,
            ivs: Ivs::new(31, 13, 30, 26, 21, 24),
            gender: Gender::Female,
            method: Gen3Method::Wild1,
            lead: Gen3Lead::Vanilla,
            hidden_power: HiddenPower::new(PokemonType::Fire, 43),
            species: Species::Shuckle,
            ..Default::default()
        },
    ];
    let result = search_wild3_naive(&options);
    assert_list_eq!(result, expected_results);
}

#[test]
fn test_search_wild3_naive_shiny() {
    let options = Wild3SearcherOptions {
        initial_seed: 0x14a22065,
        tid: 34760,
        sid: 47362,
        methods: vec![Gen3Method::Wild1],
        max_advances: 10,
        max_result_count: 100,
        leads: vec![Gen3Lead::Vanilla],
        filter: PkmFilter {
            shiny: ShinyFilter::AnyShiny,
            nature: PkmFilter::new_nature_filter(&[Nature::Naive]),
            gender: Some(Gender::Male),
            ability: Some(AbilityType::Second),
            ..Default::default()
        },
        ..Default::default()
    };
    let expected_results = [Wild3SearcherResultMon {
        advance: 0,
        seed: Pokerng::with_jump(options.initial_seed, 0).seed(),
        map_idx: 0,
        encounter_idx: Wild3EncounterIndex::Slot(EncounterSlot::Slot4),
        cycle_data_by_lead: None,
        pid: 0x692A57E1,
        shiny: ShinyType::StarShiny,
        nature: Nature::Naive,
        ability: AbilityType::Second,
        ivs: Ivs::new(0, 0, 0, 8, 13, 25),
        gender: Gender::Male,
        method: Gen3Method::Wild1,
        lead: Gen3Lead::Vanilla,
        hidden_power: HiddenPower::new(PokemonType::Water, 30),
        species: Species::Shuckle,
        ..Default::default()
    }];
    let result = search_wild3_naive(&options);
    assert_list_eq!(result, expected_results);
}

#[test]
fn test_search_wild3_naive_synchronize() {
    let options = Wild3SearcherOptions {
        initial_seed: 0x14a22065,
        methods: vec![Gen3Method::Wild1],
        max_advances: 2,
        max_result_count: 100,
        leads: vec![Gen3Lead::Synchronize(Nature::Hardy)],
        ..Default::default()
    };
    let expected_results = [
        Wild3SearcherResultMon {
            advance: 0,
            seed: Pokerng::with_jump(options.initial_seed, 0).seed(),
            map_idx: 0,
            encounter_idx: Wild3EncounterIndex::Slot(EncounterSlot::Slot4),
            cycle_data_by_lead: None,
            pid: 0x3A5DEC53,
            shiny: ShinyType::NotShiny,
            nature: Nature::Hardy,
            ability: AbilityType::Second,
            ivs: Ivs::new(0, 4, 15, 8, 25, 13),
            gender: Gender::Female,
            method: Gen3Method::Wild1,
            lead: Gen3Lead::Synchronize(Nature::Hardy),
            hidden_power: HiddenPower::new(PokemonType::Grass, 32),
            species: Species::Shuckle,
            ..Default::default()
        },
        Wild3SearcherResultMon {
            advance: 1,
            seed: Pokerng::with_jump(options.initial_seed, 1).seed(),
            map_idx: 0,
            encounter_idx: Wild3EncounterIndex::Slot(EncounterSlot::Slot9),
            cycle_data_by_lead: None,
            pid: 0x95BC176C,
            shiny: ShinyType::NotShiny,
            nature: Nature::Careful,
            ability: AbilityType::First,
            ivs: Ivs::new(18, 20, 2, 13, 0, 15),
            gender: Gender::Female,
            method: Gen3Method::Wild1,
            lead: Gen3Lead::Synchronize(Nature::Hardy),
            hidden_power: HiddenPower::new(PokemonType::Bug, 38),
            species: Species::Shuckle,
            ..Default::default()
        },
        Wild3SearcherResultMon {
            advance: 2,
            seed: Pokerng::with_jump(options.initial_seed, 2).seed(),
            map_idx: 0,
            encounter_idx: Wild3EncounterIndex::Slot(EncounterSlot::Slot7),
            cycle_data_by_lead: None,
            pid: 0x7697C055,
            shiny: ShinyType::NotShiny,
            nature: Nature::Hasty,
            ability: AbilityType::Second,
            ivs: Ivs::new(7, 10, 25, 11, 26, 22),
            gender: Gender::Female,
            method: Gen3Method::Wild1,
            lead: Gen3Lead::Synchronize(Nature::Hardy),
            hidden_power: HiddenPower::new(PokemonType::Bug, 67),
            species: Species::Shuckle,
            ..Default::default()
        },
    ];
    let result = search_wild3_naive(&options);
    assert_list_eq!(result, expected_results);
}

#[test]
fn test_search_wild3_naive_all_methods() {
    let options = Wild3SearcherOptions {
        tid: 0x1234,
        sid: 0x4321,
        methods: vec![
            Gen3Method::Wild1,
            Gen3Method::Wild2,
            Gen3Method::Wild3,
            Gen3Method::Wild4,
            Gen3Method::Wild5,
        ],
        initial_advances: 5000,
        max_advances: 1000,
        max_result_count: 100,
        leads: vec![Gen3Lead::Vanilla],
        filter: PkmFilter {
            shiny: ShinyFilter::AnyShiny,
            max_ivs: Ivs::new_all31(),
            ..Default::default()
        },
        ..Default::default()
    };
    let expected_results = [
        Wild3SearcherResultMon {
            pid: 2495399342,
            ivs: Ivs::new(21, 24, 8, 26, 20, 25),
            method: Gen3Method::Wild3,
            encounter_idx: Wild3EncounterIndex::Slot(EncounterSlot::Slot6),
            cycle_data_by_lead: None,
            ability: AbilityType::First,
            gender: Gender::Male,
            nature: Nature::Quiet,
            shiny: ShinyType::StarShiny,
            advance: 5022,
            seed: Pokerng::with_jump(options.initial_seed, 5022).seed(),
            lead: Gen3Lead::Vanilla,
            map_idx: 0,
            hidden_power: HiddenPower::new(PokemonType::Poison, 40),
            species: Species::Shuckle,
            ..Default::default()
        },
        Wild3SearcherResultMon {
            pid: 2495399342,
            ivs: Ivs::new(21, 24, 8, 26, 20, 25),
            method: Gen3Method::Wild3,
            encounter_idx: Wild3EncounterIndex::Slot(EncounterSlot::Slot9),
            cycle_data_by_lead: None,
            ability: AbilityType::First,
            gender: Gender::Male,
            nature: Nature::Quiet,
            shiny: ShinyType::StarShiny,
            advance: 5080,
            seed: Pokerng::with_jump(options.initial_seed, 5080).seed(),
            lead: Gen3Lead::Vanilla,
            map_idx: 0,
            hidden_power: HiddenPower::new(PokemonType::Poison, 40),
            species: Species::Shuckle,
            ..Default::default()
        },
    ];
    let result = search_wild3_naive(&options);
    assert_list_eq!(result, expected_results);
}

#[test]
fn test_search_wild3_naive_hidden_power() {
    let options = Wild3SearcherOptions {
        methods: vec![Gen3Method::Wild1],
        initial_advances: 440,
        max_advances: 10,
        max_result_count: 1,
        leads: vec![Gen3Lead::Vanilla],
        filter: PkmFilter {
            hidden_power: HiddenPowerFilter {
                active: true,
                pokemon_types: vec![PokemonType::Flying, PokemonType::Fire],
                min_bp: 67,
                max_bp: 69,
            },
            ..Default::default()
        },
        ..Default::default()
    };
    let expected_results = [Wild3SearcherResultMon {
        pid: 3070009587,
        ivs: Ivs::new(28, 5, 15, 10, 6, 30),
        method: Gen3Method::Wild1,
        encounter_idx: Wild3EncounterIndex::Slot(EncounterSlot::Slot0),
        cycle_data_by_lead: None,
        ability: AbilityType::Second,
        gender: Gender::Male,
        nature: Nature::Serious,
        shiny: ShinyType::NotShiny,
        advance: 445,
        seed: Pokerng::with_jump(options.initial_seed, 445).seed(),
        lead: Gen3Lead::Vanilla,
        map_idx: 0,
        hidden_power: HiddenPower::new(PokemonType::Flying, 68),
        species: Species::Shuckle,
        ..Default::default()
    }];
    let result = search_wild3_naive(&options);
    assert_list_eq!(result, expected_results);
}

#[test]
fn test_search_wild3_naive_max_size() {
    let options = Wild3SearcherOptions {
        methods: vec![Gen3Method::Wild1],
        initial_advances: 121000,
        max_advances: 1000,
        max_result_count: 1,
        leads: vec![Gen3Lead::Vanilla],
        gen3_filter: Gen3PkmFilter {
            max_size: true,
            ..Default::default()
        },
        ..Default::default()
    };
    let expected_results = [Wild3SearcherResultMon {
        pid: 1686167762,
        ivs: Ivs::new(25, 16, 21, 18, 0, 31),
        method: Gen3Method::Wild1,
        encounter_idx: Wild3EncounterIndex::Slot(EncounterSlot::Slot6),
        cycle_data_by_lead: None,
        ability: AbilityType::First,
        gender: Gender::Male,
        nature: Nature::Serious,
        shiny: ShinyType::NotShiny,
        advance: 121132,
        seed: Pokerng::with_jump(options.initial_seed, 121132).seed(),
        lead: Gen3Lead::Vanilla,
        map_idx: 0,
        hidden_power: HiddenPower::new(PokemonType::Ground, 45),
        species: Species::Shuckle,
        ..Default::default()
    }];
    let result = search_wild3_naive(&options);
    assert_list_eq!(result, expected_results);
}

/*
// Kept to help future debugging
#[test]
fn test_search_wild3_naive_debug() {
    let options = Wild3SearcherOptions {
        initial_seed: 0,
        tid: 0,
        sid: 0,
        gender_ratio: GenderRatio::OneToOne,
        methods: vec![Gen3Method::Wild2],
        initial_advances: 1005,
        max_advances: 0,
        max_result_count: 100,
        cycle_opts: Wild3SearcherCycleOpts::Inactive,
        leads: vec![Gen3Lead::Vanilla],
        filter: PkmFilter::new_allow_all(),
    };

    let results = search_wild3_naive( &options);

    println!("{:?}", results);
    assert!(false);
}
*/

#[test]
fn test_search_wild3_naive_magikarp_in_feebas_map() {
    for feebas_state in [
        Wild3FeebasState::OnFeebasTile,
        Wild3FeebasState::InMapButNotOnFeebasTile,
    ] {
        let encounter = |min_level, max_level, species| Wild3EncounterGameData {
            min_level,
            max_level,
            species_data: SpeciesData { species },
        };
        let options = Wild3SearcherOptions {
            initial_advances: 59890,
            max_advances: 0,
            max_result_count: 10,
            filter: PkmFilter {
                nature: PkmFilter::new_nature_filter(&[Nature::Docile]),
                gender: Some(Gender::Male),
                min_ivs: Ivs::new(20, 3, 15, 25, 10, 26),
                max_ivs: Ivs::new(20, 3, 15, 25, 10, 26),
                ..Default::default()
            },
            gen3_filter: Gen3PkmFilter {
                min_lvl: Some(8),
                max_lvl: Some(8),
                species: Some(Species::Magikarp),
                ..Default::default()
            },
            leads: vec![Gen3Lead::Vanilla],
            map_setups: vec![Wild3MapSetups {
                map_data: Wild3MapGameData {
                    map_id: "MAP_ROUTE119".to_string(),
                    slots_by_action: vec![
                        vec![],
                        vec![],
                        vec![
                            encounter(5, 10, Species::Magikarp),
                            encounter(5, 10, Species::Tentacool),
                        ],
                        vec![],
                        vec![],
                        vec![],
                    ],
                    feebas: Some(encounter(20, 25, Species::Feebas)),
                    ..Default::default()
                },
                actions: vec![Wild3Action::OldRod],
                feebas_states: vec![feebas_state],
                ..Default::default()
            }],
            methods: vec![Gen3Method::Wild4],
            cycle_opts: Wild3SearcherCycleOpts::Calibrate {
                weather: Wild3Weather::Sunny,
                playing_song: Wild3PlayingSong::MapSong,
                lead_cycle_speed: calculate_pid_speed(0x7933A9CB),
                use_cycle_timing_from_mgba: true,
            },
            using_white_flute: false,
            ..Default::default()
        };

        let results: Vec<Wild3SearcherResultMon> = search_wild3_naive(&options);
        assert!(!results.is_empty());
    }
}

#[test]
fn test_search_wild3_naive_feebas_vblank_counts() {
    let encounter = |min_level, max_level, species| Wild3EncounterGameData {
        min_level,
        max_level,
        species_data: SpeciesData { species },
    };
    let normal_distribution =
        Wild3InitialCycleDistribution::new_default(Wild3Action::OldRod).clone();
    let options = Wild3SearcherOptions {
        max_advances: 0,
        max_result_count: 10,
        leads: vec![Gen3Lead::Vanilla],
        methods: vec![Gen3Method::Wild1],
        map_setups: vec![Wild3MapSetups {
            map_data: Wild3MapGameData {
                map_id: "MAP_ROUTE119".to_string(),
                slots_by_action: vec![
                    vec![],
                    vec![],
                    vec![encounter(5, 10, Species::Magikarp)],
                    vec![],
                    vec![],
                    vec![],
                ],
                feebas: Some(encounter(20, 25, Species::Feebas)),
                initial_cycle_distrs: vec![
                    normal_distribution.clone(),
                    Wild3InitialCycleDistribution {
                        feebas_vblank_count: Some(0),
                        feebas_vblank_count_probability: 0.2,
                        feebas_cycle: Some(205_803),
                        ..normal_distribution.clone()
                    },
                    Wild3InitialCycleDistribution {
                        feebas_vblank_count: Some(1),
                        feebas_vblank_count_probability: 0.8,
                        feebas_cycle: Some(205_803),
                        ..normal_distribution
                    },
                ],
                ..Default::default()
            },
            actions: vec![Wild3Action::OldRod],
            feebas_states: vec![Wild3FeebasState::OnFeebasTile],
            ..Default::default()
        }],
        cycle_opts: Wild3SearcherCycleOpts::Calibrate {
            weather: Wild3Weather::Sunny,
            playing_song: Wild3PlayingSong::MapSong,
            lead_cycle_speed: 775,
            use_cycle_timing_from_mgba: true,
        },
        ..Default::default()
    };

    let results = [59783, 59890]
        .into_iter()
        .flat_map(|advance| {
            search_wild3_naive(&Wild3SearcherOptions {
                initial_advances: advance,
                ..options.clone()
            })
        })
        .map(|result| {
            (
                result.advance,
                result.encounter_idx,
                result.species,
                result.feebas_vblank_count,
                result.pid,
                result.cycle_data_by_lead.map(|data| {
                    (
                        data.ideal_lead.method_probability,
                        data.ideal_lead.feebas_cycle,
                    )
                }),
            )
        })
        .collect::<Vec<_>>();

    assert_eq!(
        results,
        vec![
            (
                59783,
                Wild3EncounterIndex::Feebas,
                Species::Feebas,
                Some(0),
                2085016591,
                Some((0.2, Some(205_803))),
            ),
            (
                59783,
                Wild3EncounterIndex::Feebas,
                Species::Feebas,
                Some(1),
                563486912,
                Some((0.8, Some(205_803))),
            ),
            (
                59890,
                Wild3EncounterIndex::Slot(EncounterSlot::Slot0),
                Species::Magikarp,
                None,
                3382355381,
                Some((1.0, None)),
            ),
        ]
    );
}
