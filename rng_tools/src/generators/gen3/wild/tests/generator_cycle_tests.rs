use crate::{
    EncounterSlot, Ivs, Nature, PkmFilter,
    gen3::{
        CycleRange, Gen3Lead, Gen3Method, INFINITE_CYCLE, Wild3EncounterIndex,
        Wild3GeneratorCycleOpts, Wild3GeneratorMonResult, Wild3GeneratorOptions, Wild3MapGameData,
        generate_wild3,
    },
    rng::lcrng::Pokerng,
};

#[test]
fn test_generate_wild3_cycle_method_3() {
    let options = Wild3GeneratorOptions {
        methods: vec![Gen3Method::Wild3],
        lead: Gen3Lead::Synchronize(Nature::Serious),
        cycle_opts: Wild3GeneratorCycleOpts::Searching {
            min_max_initial_cycle: (30_000, 70_000),
            generate_even_if_impossible: false,
            consider_rng_manipulated_lead_pid: true,
        },
        ..Default::default()
    };

    let result = generate_wild3(
        Pokerng::with_advances(0, 3012),
        &options,
        &Wild3MapGameData::default(),
    )
    .mon_results;
    let expected_result = vec![
        Wild3GeneratorMonResult {
            encounter_idx: Wild3EncounterIndex::Slot(EncounterSlot::Slot5),
            pid: 1459093362,
            ivs: Ivs::new(13, 14, 2, 20, 14, 15),
            method: Gen3Method::Wild3,
            cycle_range: Some(CycleRange::new(145285, 81, 80)),
            ..Default::default()
        },
        Wild3GeneratorMonResult {
            encounter_idx: Wild3EncounterIndex::Slot(EncounterSlot::Slot5),
            pid: 3087365287,
            ivs: Ivs::new(21, 3, 3, 11, 15, 19),
            method: Gen3Method::Wild3,
            cycle_range: Some(CycleRange::new(159191, 81, 80)),
            ..Default::default()
        },
    ];
    assert_eq!(result, expected_result);
}

#[test]
fn test_generate_wild3_cycle_method_3_no_rng_lead_pid() {
    // Same as test_generate_wild3_cycle_method_3, but consider_rng_manipulated_lead_pid is false.
    // This should return an empty result, as the method cannot be triggered with a common lead PID.
    let options = Wild3GeneratorOptions {
        methods: vec![Gen3Method::Wild3],
        lead: Gen3Lead::Synchronize(Nature::Serious),
        filter: PkmFilter::new_allow_all(),
        cycle_opts: Wild3GeneratorCycleOpts::Searching {
            min_max_initial_cycle: (30_000, 70_000),
            generate_even_if_impossible: false,
            consider_rng_manipulated_lead_pid: false,
        },
        ..Default::default()
    };

    let result = generate_wild3(
        Pokerng::with_advances(0, 3013),
        &options,
        &Wild3MapGameData::default(),
    )
    .mon_results;
    assert_eq!(result, vec![]);
}

#[test]
fn test_generate_wild3_cycle_method_5() {
    let options = Wild3GeneratorOptions {
        methods: vec![Gen3Method::Wild5],
        cycle_opts: Wild3GeneratorCycleOpts::Searching {
            min_max_initial_cycle: (30_000, 70_000),
            generate_even_if_impossible: false,
            consider_rng_manipulated_lead_pid: true,
        },
        ..Default::default()
    };

    let result = generate_wild3(
        Pokerng::with_advances(0, 4894),
        &options,
        &Wild3MapGameData::default(),
    )
    .mon_results;
    let expected_result = vec![
        Wild3GeneratorMonResult {
            encounter_idx: Wild3EncounterIndex::Slot(EncounterSlot::Slot5),
            pid: 1946911046,
            ivs: Ivs::new(4, 29, 8, 25, 7, 14),
            method: Gen3Method::Wild5,
            cycle_range: Some(CycleRange::new(120518, 80, 19852)),
            ..Default::default()
        },
        Wild3GeneratorMonResult {
            encounter_idx: Wild3EncounterIndex::Slot(EncounterSlot::Slot5),
            pid: 26625321,
            ivs: Ivs::new(21, 2, 31, 1, 18, 19),
            method: Gen3Method::Wild5,
            cycle_range: Some(CycleRange::new(140370, 80, 6888)),
            ..Default::default()
        },
        Wild3GeneratorMonResult {
            encounter_idx: Wild3EncounterIndex::Slot(EncounterSlot::Slot5),
            pid: 2210948146,
            ivs: Ivs::new(13, 0, 19, 1, 12, 6),
            method: Gen3Method::Wild5,
            cycle_range: Some(CycleRange::new(147338, 80, 2988)),
            ..Default::default()
        },
        Wild3GeneratorMonResult {
            encounter_idx: Wild3EncounterIndex::Slot(EncounterSlot::Slot5),
            pid: 2335347696,
            ivs: Ivs::new(13, 12, 19, 0, 1, 29),
            method: Gen3Method::Wild5,
            cycle_range: Some(CycleRange::new(150326, 80, 6877)),
            ..Default::default()
        },
    ];
    assert_eq!(result, expected_result);
}

#[test]
fn test_generate_wild3_cycle_method_5_retail() {
    let options = Wild3GeneratorOptions {
        methods: vec![Gen3Method::Wild5],
        consider_mgba_cycle_timing: false,
        cycle_opts: Wild3GeneratorCycleOpts::Searching {
            min_max_initial_cycle: (30_000, 70_000),
            generate_even_if_impossible: false,
            consider_rng_manipulated_lead_pid: true,
        },
        ..Default::default()
    };

    let result = generate_wild3(
        Pokerng::with_advances(0, 4894),
        &options,
        &Wild3MapGameData::default(),
    )
    .mon_results;
    let expected_result = vec![
        Wild3GeneratorMonResult {
            encounter_idx: Wild3EncounterIndex::Slot(EncounterSlot::Slot5),
            pid: 1946911046,
            ivs: Ivs::new(4, 29, 8, 25, 7, 14),
            method: Gen3Method::Wild5,
            cycle_range: Some(CycleRange::new(126606, 80, 20312)),
            ..Default::default()
        },
        Wild3GeneratorMonResult {
            encounter_idx: Wild3EncounterIndex::Slot(EncounterSlot::Slot5),
            pid: 26625321,
            ivs: Ivs::new(21, 2, 31, 1, 18, 19),
            method: Gen3Method::Wild5,
            cycle_range: Some(CycleRange::new(146918, 80, 7049)),
            ..Default::default()
        },
        Wild3GeneratorMonResult {
            encounter_idx: Wild3EncounterIndex::Slot(EncounterSlot::Slot5),
            pid: 2210948146,
            ivs: Ivs::new(13, 0, 19, 1, 12, 6),
            method: Gen3Method::Wild5,
            cycle_range: Some(CycleRange::new(154047, 80, 3057)),
            ..Default::default()
        },
        Wild3GeneratorMonResult {
            encounter_idx: Wild3EncounterIndex::Slot(EncounterSlot::Slot5),
            pid: 2335347696,
            ivs: Ivs::new(13, 12, 19, 0, 1, 29),
            method: Gen3Method::Wild5,
            cycle_range: Some(CycleRange::new(157104, 80, 7022)),
            ..Default::default()
        },
    ];

    assert_eq!(result, expected_result);
}

#[test]
fn test_generate_wild3_cycle_methods_1_2_4() {
    let options = Wild3GeneratorOptions {
        methods: vec![Gen3Method::Wild1, Gen3Method::Wild2, Gen3Method::Wild4],
        lead: Gen3Lead::Synchronize(Nature::Hardy),
        cycle_opts: Wild3GeneratorCycleOpts::Searching {
            min_max_initial_cycle: (30_000, 70_000),
            generate_even_if_impossible: false,
            consider_rng_manipulated_lead_pid: true,
        },
        ..Default::default()
    };

    let result = generate_wild3(
        Pokerng::with_advances(0, 3001),
        &options,
        &Wild3MapGameData::default(),
    )
    .mon_results;

    let expected_result = vec![
        Wild3GeneratorMonResult {
            encounter_idx: Wild3EncounterIndex::Slot(EncounterSlot::Slot3),
            pid: 3864471792,
            ivs: Ivs::new(0, 9, 4, 5, 4, 3),
            method: Gen3Method::Wild2,
            cycle_range: Some(CycleRange::new(58250, 80, 114352)),
            ..Default::default()
        },
        Wild3GeneratorMonResult {
            encounter_idx: Wild3EncounterIndex::Slot(EncounterSlot::Slot3),
            pid: 3864471792,
            ivs: Ivs::new(26, 8, 17, 5, 4, 3),
            method: Gen3Method::Wild4,
            cycle_range: Some(CycleRange::new(172602, 80, 39003)),
            ..Default::default()
        },
        Wild3GeneratorMonResult {
            encounter_idx: Wild3EncounterIndex::Slot(EncounterSlot::Slot3),
            pid: 3864471792,
            ivs: Ivs::new(26, 8, 17, 9, 4, 0),
            method: Gen3Method::Wild1,
            cycle_range: Some(CycleRange::new(211605, 80, INFINITE_CYCLE)),
            ..Default::default()
        },
    ];

    assert_eq!(result, expected_result);
}
