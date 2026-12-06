#![allow(non_snake_case)] // To have the same function names as pokeemerald decompil project.

use super::{
    calc_modulo_cycle_signed, calc_modulo_cycle_unsigned,
    generator_main::{
        INFINITE_CYCLE, Wild3GeneratorMonResult, Wild3GeneratorOptions, Wild3GeneratorResults,
    },
};
use crate::{
    EncounterSlot, Gender, GenderRatio, Ivs, NATURE_COUNT, Nature,
    PERTINENT_CUSTOM_POKEBLOCKS_BY_NATURE, PERTINENT_SOLO_POKEBLOCKS_BY_NATURE,
    POKEBLOCK_NATURE_STAT_FACTORS, Species, TsvTrv,
    gen3::{
        CycleAndModRange, CycleFrameCounter, CycleRange, Gen3Lead, Gen3Method, Moment, Wild3Action,
        Wild3EncounterGameData, Wild3EncounterIndex, Wild3FeebasState, Wild3GeneratorCycleOpts,
        Wild3MapGameData, Wild3MassOutbreakState, Wild3RoamerState, Wild3SafariPokeblockGenOpt,
        passes_pid_filter,
    },
    is_max_size,
    rng::{Rng, lcrng::Pokerng},
};

mod feebas_method5;

pub fn generate_wild3_internal(
    mut rng: Pokerng,
    opts: &Wild3GeneratorOptions,
    map_data: &Wild3MapGameData,
) -> Wild3GeneratorResults {
    let mut cycle_counter = CycleFrameCounter::new(opts);

    match opts.action {
        Wild3Action::SweetScentLand | Wild3Action::SweetScentWater => {
            TrySweetScentEncounter(&mut rng, opts, map_data, &mut cycle_counter)
        }
        Wild3Action::OldRod | Wild3Action::GoodRod | Wild3Action::SuperRod => {
            Fishing_StartEncounter(&mut rng, opts, map_data, &mut cycle_counter)
        }
        Wild3Action::RockSmash => {
            RockSmashWildEncounter(&mut rng, opts, map_data, &mut cycle_counter)
        }
    }
    .unwrap_or_else(Wild3GeneratorResults::empty)
}

fn Fishing_StartEncounter(
    rng: &mut Pokerng,
    opts: &Wild3GeneratorOptions,
    map_data: &Wild3MapGameData,
    cycle_counter: &mut CycleFrameCounter,
) -> Option<Wild3GeneratorResults> {
    cycle_counter.on_moment_reached(Moment::Fishing_StartEncounter);
    FishingWildEncounter(rng, opts, map_data, cycle_counter)
}

fn FishingWildEncounter(
    rng: &mut Pokerng,
    opts: &Wild3GeneratorOptions,
    map_data: &Wild3MapGameData,
    cycle_counter: &mut CycleFrameCounter,
) -> Option<Wild3GeneratorResults> {
    cycle_counter.add_cycle(if opts.consider_mgba_cycle_timing {
        1186
    } else {
        1260
    });
    cycle_counter.on_moment_reached(Moment::FishingWildEncounter);

    let is_feebas = CheckFeebas(rng, opts, cycle_counter);
    if is_feebas != opts.feebas_vblank_count.is_some() {
        return None; // opts.feebas_vblank_count acts as a filter.
    }

    let feebas_method5_ctx =
        feebas_method5::is_enabled(opts, map_data).then(|| FeebasMethod5Context {
            rng: *rng,
            cycle_counter: cycle_counter.clone(),
        });

    if is_feebas {
        let encounter = map_data.feebas.as_ref()?;
        let level = ChooseWildMonLevel(rng, encounter, opts, cycle_counter);
        let encounter_idx = Wild3EncounterIndex::Feebas;
        // We don't want to validate the lvl because it could change if a vblank occurs before ChooseWildMonLevel.
        let encounter = map_data.get_encounter(opts.action, encounter_idx)?;
        return CreateWildMon(
            *rng,
            opts,
            map_data,
            cycle_counter.clone(),
            encounter_idx,
            level,
            encounter,
            feebas_method5_ctx,
        );
    }

    GetCurrentMapWildMonHeaderId(map_data, cycle_counter);
    let (encounter_idx, level) = GenerateFishingWildMon(rng, opts, map_data, cycle_counter)?;

    let encounter = match feebas_method5_ctx.as_ref() {
        // We don't want to validate the lvl because it could change if a vblank occurs before ChooseWildMonLevel.
        Some(_) => map_data.get_encounter(opts.action, encounter_idx),
        None => get_encounter_if_respects_filter(opts, map_data, encounter_idx, level),
    }?;

    CreateWildMon(
        *rng,
        opts,
        map_data,
        cycle_counter.clone(),
        encounter_idx,
        level,
        encounter,
        feebas_method5_ctx,
    )
}

fn CheckFeebas(
    rng: &mut Pokerng,
    opts: &Wild3GeneratorOptions,
    cycle_counter: &mut CycleFrameCounter,
) -> bool {
    cycle_counter.on_moment_reached(Moment::CheckFeebas);
    if opts.feebas_state == Wild3FeebasState::NotInMap {
        cycle_counter.add_cycle(if opts.consider_mgba_cycle_timing {
            47
        } else {
            73
        });
        return false;
    }
    if rng.rand::<u16>() % 100 > 49 {
        return false;
    }

    if let Some(feebas_vblank_count) = opts.feebas_vblank_count {
        rng.jump(feebas_vblank_count);
        cycle_counter
            .set_cycle_for_feebas(opts.cycle_opts.feebas_min_max_cycle(), feebas_vblank_count);
    }

    opts.feebas_state == Wild3FeebasState::OnFeebasTile
}

fn GenerateFishingWildMon(
    rng: &mut Pokerng,
    opts: &Wild3GeneratorOptions,
    map_data: &Wild3MapGameData,
    cycle_counter: &mut CycleFrameCounter,
) -> Option<(Wild3EncounterIndex, u8)> {
    cycle_counter.on_moment_reached(Moment::GenerateFishingWildMon);
    let index = ChooseWildMonIndex_Fishing(rng, opts, cycle_counter);
    let encounter = map_data
        .slots_by_action
        .get(opts.action as usize)?
        .get(index)?;
    let level = ChooseWildMonLevel(rng, encounter, opts, cycle_counter);
    Some((Wild3EncounterIndex::Slot((index as u8).into()), level))
}

fn ChooseWildMonIndex_Fishing(
    rng: &mut Pokerng,
    opts: &Wild3GeneratorOptions,
    cycle_counter: &mut CycleFrameCounter,
) -> usize {
    cycle_counter.on_moment_reached(Moment::ChooseWildMonIndex_Fishing);
    choose_index(rng, opts.action, opts, cycle_counter)
}

fn RockSmashWildEncounter(
    rng: &mut Pokerng,
    opts: &Wild3GeneratorOptions,
    map_data: &Wild3MapGameData,
    cycle_counter: &mut CycleFrameCounter,
) -> Option<Wild3GeneratorResults> {
    cycle_counter.on_moment_reached(Moment::RockSmashWildEncounter);
    GetCurrentMapWildMonHeaderId(map_data, cycle_counter);
    cycle_counter.add_cycle(if opts.consider_mgba_cycle_timing {
        0
    } else {
        226
    });
    if !WildEncounterCheck(rng, map_data.rock_smash_rate, opts, cycle_counter) {
        return None;
    }
    cycle_counter.add_cycle(if opts.consider_mgba_cycle_timing {
        131
    } else {
        151
    });
    let (encounter_idx, level) = TryGenerateWildMon(rng, opts, map_data, 0, cycle_counter)?;
    let encounter = get_encounter_if_respects_filter(opts, map_data, encounter_idx, level)?;
    CreateWildMon(
        *rng,
        opts,
        map_data,
        cycle_counter.clone(),
        encounter_idx,
        level,
        encounter,
        None,
    )
}

fn WildEncounterCheck(
    rng: &mut Pokerng,
    encounter_rate: u32,
    opts: &Wild3GeneratorOptions,
    cycle_counter: &mut CycleFrameCounter,
) -> bool {
    cycle_counter.on_moment_reached(Moment::WildEncounterCheck);
    // Rock Smash ignores encounter-rate abilities, but still checks the held item.
    cycle_counter.add(
        if opts.consider_mgba_cycle_timing {
            3298
        } else {
            3585
        },
        8,
    );
    let mut rate = encounter_rate * 16;
    if opts.using_white_flute {
        rate += rate / 2;
    }
    EncounterOddsCheck(rng, rate as u16, opts, cycle_counter)
}

fn EncounterOddsCheck(
    rng: &mut Pokerng,
    encounter_rate: u16,
    opts: &Wild3GeneratorOptions,
    cycle_counter: &mut CycleFrameCounter,
) -> bool {
    cycle_counter.on_moment_reached(Moment::EncounterOddsCheck);
    let value = rng.rand::<u16>();
    cycle_counter.add_cycle(
        calc_modulo_cycle_unsigned(value as u32, 2880)
            + if opts.consider_mgba_cycle_timing {
                43
            } else {
                43
            },
    );
    value % 2880 < encounter_rate
}

fn TrySweetScentEncounter(
    rng: &mut Pokerng,
    opts: &Wild3GeneratorOptions,
    map_data: &Wild3MapGameData,
    cycle_counter: &mut CycleFrameCounter,
) -> Option<Wild3GeneratorResults> {
    cycle_counter.on_moment_reached(Moment::TrySweetScentEncounter);
    cycle_counter.add_cycle(if opts.consider_mgba_cycle_timing {
        2001
    } else {
        2019
    });
    SweetScentWildEncounter(rng, opts, map_data, cycle_counter)
}

fn SweetScentWildEncounter(
    rng: &mut Pokerng,
    opts: &Wild3GeneratorOptions,
    map_data: &Wild3MapGameData,
    cycle_counter: &mut CycleFrameCounter,
) -> Option<Wild3GeneratorResults> {
    cycle_counter.on_moment_reached(Moment::SweetScentWildEncounter);

    cycle_counter.add_cycle(if opts.consider_mgba_cycle_timing {
        526
    } else {
        572
    });
    GetCurrentMapWildMonHeaderId(map_data, cycle_counter);
    if opts.action == Wild3Action::SweetScentWater {
        cycle_counter.add_cycle(if opts.consider_mgba_cycle_timing {
            443
        } else {
            466
        });
    }

    if let Some(roamer) = TryStartRoamerEncounter(rng, opts, cycle_counter) {
        return Some(CreateRoamerMonInstance(opts, map_data, roamer));
    }

    if opts.action == Wild3Action::SweetScentWater {
        cycle_counter.add_cycle(if opts.consider_mgba_cycle_timing {
            12
        } else {
            12
        });
    }

    if opts.action == Wild3Action::SweetScentLand
        && DoMassOutbreakEncounterTest(rng, opts, cycle_counter)
    {
        let (outbreak, level) = SetUpMassOutbreakEncounter(rng, 0, opts, map_data, cycle_counter)?;
        let encounter = get_encounter_if_respects_filter(opts, map_data, outbreak, level)?;
        return CreateWildMon(
            *rng,
            opts,
            map_data,
            cycle_counter.clone(),
            outbreak,
            level,
            encounter,
            None,
        );
    }

    let (encounter_idx, level) = TryGenerateWildMon(rng, opts, map_data, 0, cycle_counter)?;
    let encounter = get_encounter_if_respects_filter(opts, map_data, encounter_idx, level)?;
    CreateWildMon(
        *rng,
        opts,
        map_data,
        cycle_counter.clone(),
        encounter_idx,
        level,
        encounter,
        None,
    )
}

fn GetCurrentMapWildMonHeaderId(
    map_data: &Wild3MapGameData,
    cycle_counter: &mut CycleFrameCounter,
) -> usize {
    const HEADER_LOOKUPS: [(usize, usize); 124] = calculate_map_header_lookups();

    let header_id = map_data.map_internal_idx;
    let Some(&(matched_header_id, cycles)) = HEADER_LOOKUPS.get(header_id) else {
        // Error
        return header_id;
    };
    cycle_counter.add_cycle(cycles);
    matched_header_id
}

const fn calculate_map_header_lookups() -> [(usize, usize); 124] {
    // Map groups in Emerald's gWildMonHeaders order, matching the map
    // encounter array in emerald_wild_encounters.ts used by wild3GameData.ts.
    const MAP_GROUPS: [u8; 124] = [
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 24, 24, 24, 24, 24, 24, 26, 0, 24, 24, 24, 24,
        24, 0, 0, 0, 0, 0, 24, 0, 0, 0, 0, 0, 24, 24, 24, 24, 24, 24, 24, 24, 0, 0, 0, 0, 0, 0, 0,
        0, 0, 0, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 26, 26, 26, 24,
        24, 24, 24, 24, 24, 24, 24, 24, 0, 0, 0, 0, 0, 0, 0, 0, 24, 24, 0, 24, 24, 26, 26, 24, 24,
        24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24,
    ];

    let mut lookups = [(0, 0); MAP_GROUPS.len()];
    let mut header_id = 0;
    while header_id < MAP_GROUPS.len() {
        // Altering Cave's nine tables share a map ID.
        let scan_end = if header_id >= 114 && header_id <= 122 {
            114
        } else {
            header_id
        };
        let mut cycles = 218;
        let mut index = 0;
        while index < scan_end {
            // src/wild_encounter.c short-circuits the map-number comparison when
            // the map group differs. Costs are calibrated from emulator intervals.
            cycles += if MAP_GROUPS[index] == MAP_GROUPS[header_id] {
                94
            } else {
                77
            };
            index += 1;
        }
        lookups[header_id] = (scan_end, cycles);
        header_id += 1;
    }
    lookups
}

fn CreateRoamerMonInstance(
    opts: &Wild3GeneratorOptions,
    map_data: &Wild3MapGameData,
    roamer: Wild3EncounterIndex,
) -> Wild3GeneratorResults {
    let lvl = map_data
        .get_encounter(opts.action, roamer)
        .map(|enc| enc.min_level) // roamer min/max level is the same.
        .unwrap_or(1);

    Wild3GeneratorResults {
        mon_results: vec![Wild3GeneratorMonResult {
            encounter_idx: roamer,
            pid: 0, // Roamers PID and IVs are generated by an in-game event
            ivs: Ivs::default(),
            lvl,
            method: Gen3Method::Wild1,
            cycle_range: if opts.cycle_opts != Wild3GeneratorCycleOpts::Inactive {
                Some(CycleRange::new(0, 0, INFINITE_CYCLE))
            } else {
                None
            },
            used_safari_pokeblock: None,
        }],
        cycle_counter: CycleFrameCounter::Inactive,
    }
}

fn get_encounter_if_respects_filter<'a>(
    opts: &Wild3GeneratorOptions,
    map_data: &'a Wild3MapGameData,
    encounter_idx: Wild3EncounterIndex,
    lvl: u8,
) -> Option<&'a Wild3EncounterGameData> {
    let encounter = map_data.get_encounter(opts.action, encounter_idx)?;

    if let Some(species) = opts.gen3_filter.species
        && species != encounter.species_data.species
    {
        return None;
    }

    if !opts.gen3_filter.matches_level(lvl) {
        return None;
    }

    Some(encounter)
}

fn PickWildMonNature(
    rng: &mut Pokerng,
    opts: &Wild3GeneratorOptions,
    map_data: &Wild3MapGameData,
    cycle_counter: &mut CycleFrameCounter,
    pick_random: impl FnOnce(&mut CycleFrameCounter, &mut Pokerng) -> Nature,
) -> (Nature, Option<[u8; 5]>) {
    cycle_counter.on_moment_reached(Moment::PickWildMonNature);
    if map_data.is_safari
        && let Some((nature, used_safari_pokeblock)) =
            pick_wild_mon_nature_safari(rng, opts, cycle_counter)
    {
        return (nature, used_safari_pokeblock);
    }
    if opts.lead == Gen3Lead::Egg {
        cycle_counter.add_cycle(if opts.consider_mgba_cycle_timing {
            438
        } else {
            455
        });
    } else {
        let ability_cycles = match opts.lead {
            Gen3Lead::Synchronize(_) => {
                if opts.consider_mgba_cycle_timing {
                    6177
                } else {
                    7019
                }
            }
            Gen3Lead::HustleVitalSpiritPressure | Gen3Lead::Static => {
                if opts.consider_mgba_cycle_timing {
                    6095
                } else {
                    6736
                }
            }
            Gen3Lead::MagnetPull => {
                if opts.consider_mgba_cycle_timing {
                    6151
                } else {
                    6986
                }
            }
            _ => {
                if opts.consider_mgba_cycle_timing {
                    6183
                } else {
                    7108
                }
            }
        };
        cycle_counter.add(ability_cycles, 16);
    }
    if let Gen3Lead::Synchronize(lead_nature) = opts.lead {
        cycle_counter.on_moment_reached(Moment::PickWildMonNature_RandomTestSynchro);
        if (rand_next_u16(rng, "PickWildMonNature", 2) & 1) == 0 {
            // The nature lookup performs another modulo operation on the lead PID.
            cycle_counter.add(
                if opts.consider_mgba_cycle_timing {
                    351
                } else {
                    442
                },
                1,
            );
            return (lead_nature, None);
        }
        cycle_counter.add_cycle(if opts.consider_mgba_cycle_timing {
            96
        } else {
            112
        });
    }
    (pick_random(cycle_counter, rng), None)
}

fn CreateWildMon(
    mut rng: Pokerng,
    opts: &Wild3GeneratorOptions,
    map_data: &Wild3MapGameData,
    mut cycle_counter: CycleFrameCounter,
    encounter_idx: Wild3EncounterIndex,
    lvl: u8,
    encounter: &Wild3EncounterGameData,
    feebas_method5_ctx: Option<FeebasMethod5Context>,
) -> Option<Wild3GeneratorResults> {
    cycle_counter.on_moment_reached(Moment::CreateWildMon);
    let encounter_gender_ratio = encounter.species_data.gender_ratio();

    let check_cute_charm = encounter_gender_ratio.has_multiple_genders();
    if !check_cute_charm {
        cycle_counter.add_cycle(if opts.consider_mgba_cycle_timing {
            8092
        } else {
            8386
        });
    } else {
        match opts.lead {
            Gen3Lead::Egg => cycle_counter.add_cycle(if opts.consider_mgba_cycle_timing {
                8335
            } else {
                8623
            }),
            Gen3Lead::Vanilla | Gen3Lead::Synchronize(_) => cycle_counter.add(
                if opts.consider_mgba_cycle_timing {
                    14062
                } else {
                    15086
                },
                16,
            ),
            Gen3Lead::MagnetPull => cycle_counter.add(
                if opts.consider_mgba_cycle_timing {
                    14030
                } else {
                    15167
                },
                16,
            ),
            Gen3Lead::HustleVitalSpiritPressure | Gen3Lead::Static => {
                cycle_counter.add(
                    if opts.consider_mgba_cycle_timing {
                        13974
                    } else {
                        14918
                    },
                    16,
                );
            }
            Gen3Lead::CuteCharm(_) => cycle_counter.add(
                14062
                    + 5763
                    + if opts.consider_mgba_cycle_timing {
                        66
                    } else {
                        1239
                    },
                16,
            ),
        }
    }

    let pick_random_wild_mon_nature =
        |cycle: &mut CycleFrameCounter, rng: &mut Pokerng| -> Nature {
            cycle.on_moment_reached(Moment::PickWildMonNature_RandomPickNature);

            let nature_rand_val = rand_next_u16(rng, "pick_random_wild_mon_nature", 25); // PickWildMonNature at return Random() % NUM_NATURES;
            cycle.add_cycle(calc_modulo_cycle_unsigned(nature_rand_val as u32, 25));
            cycle.add_cycle(if opts.consider_mgba_cycle_timing {
                137
            } else {
                148
            });

            ((nature_rand_val % 25) as u8).into()
        };

    let required_gender = {
        match (opts.lead, check_cute_charm) {
            (Gen3Lead::CuteCharm(lead_gender), true) => {
                cycle_counter.on_moment_reached(Moment::CreateWildMon_RandomTestCuteCharm);

                let cute_charm_rand_val = rand_next_u16(&mut rng, "cute_charm_rand_val", 3);

                // between CreateWildMon_CuteCharmRandom and PickWildMonNature_pickRandom
                cycle_counter.add_cycle(calc_modulo_cycle_unsigned(cute_charm_rand_val as u32, 3));

                if !cute_charm_rand_val.is_multiple_of(3) {
                    cycle_counter.add(
                        if opts.consider_mgba_cycle_timing {
                            3296
                        } else {
                            3724
                        },
                        8,
                    );
                    Some(if lead_gender == Gender::Female {
                        Gender::Male
                    } else {
                        Gender::Female
                    })
                } else {
                    cycle_counter.add_cycle(if opts.consider_mgba_cycle_timing {
                        106
                    } else {
                        118
                    });
                    None
                }
            }
            _ => {
                cycle_counter.add_cycle(if opts.consider_mgba_cycle_timing {
                    5763
                } else {
                    5763
                });
                None
            }
        }
    };

    // Can't filter early with feebas
    if feebas_method5_ctx.is_none()
        && let Some(gender) = required_gender
        && let Some(target_gender) = opts.filter.gender
        && target_gender != gender
    {
        return None;
    }

    let (required_nature, used_safari_pokeblock) = PickWildMonNature(
        &mut rng,
        opts,
        map_data,
        &mut cycle_counter,
        pick_random_wild_mon_nature,
    );

    // Can't filter early with feebas
    if feebas_method5_ctx.is_none()
        && let Some(target_nature) = opts.filter.nature
        && !target_nature[required_nature as usize]
    {
        return None;
    }

    let gen_data = GenTmpData {
        opts,
        encounter_idx,
        encounter_species: encounter.species_data.species,
        lvl,
        encounter_gender_ratio,
        required_gender,
        required_nature,
        used_safari_pokeblock,
        tsv_trv: TsvTrv::from_tid_sid(opts.tid, opts.sid),
        feebas_method5_ctx,
    };

    if required_gender.is_some() {
        Some(CreateMonWithGenderNatureLetter(
            rng,
            gen_data,
            cycle_counter,
            map_data,
        ))
    } else {
        Some(CreateMonWithNature(rng, gen_data, cycle_counter, map_data))
    }
}

fn CreateMonWithNature(
    rng: Pokerng,
    gen_data: GenTmpData<'_>,
    mut cycle_counter: CycleFrameCounter,
    map_data: &Wild3MapGameData,
) -> Wild3GeneratorResults {
    cycle_counter.on_moment_reached(Moment::CreateMonWithNature);
    cycle_counter.add_cycle(42);
    generate_personality(rng, gen_data, cycle_counter, map_data)
}

fn CreateMonWithGenderNatureLetter(
    rng: Pokerng,
    gen_data: GenTmpData<'_>,
    mut cycle_counter: CycleFrameCounter,
    map_data: &Wild3MapGameData,
) -> Wild3GeneratorResults {
    cycle_counter.on_moment_reached(Moment::CreateMonWithGenderNatureLetter);
    cycle_counter.add_cycle(64);
    generate_personality(rng, gen_data, cycle_counter, map_data)
}

fn exclude_method3_from_pending_method5(
    results: &mut Vec<Wild3GeneratorMonResult>,
    pending_method5_index: &mut Option<usize>,
    method3_start: usize,
    method3_range: usize,
) {
    // Exclude the Wild3 window from the pending Wild5 cycle range, keeping
    // the portion before it and any remaining tail as separate results.
    if let Some(index) = pending_method5_index.take() {
        let range = results[index].cycle_range.unwrap();
        let range_end = range.end().cycle;
        if method3_start < range_end {
            let tail_start = (method3_start + method3_range).min(range_end);
            let mut tail = results[index].clone();
            results[index].cycle_range.as_mut().unwrap().len = method3_start - range.start.cycle;
            if tail_start < range_end {
                let tail_range = tail.cycle_range.as_mut().unwrap();
                tail_range.start.cycle = tail_start;
                tail_range.len = range_end - tail_start;
                *pending_method5_index = Some(results.len());
                results.push(tail);
            }
        }
    }
}

fn generate_personality(
    mut rng: Pokerng,
    mut gen_data: GenTmpData<'_>,
    mut cycle_counter: CycleFrameCounter,
    map_data: &Wild3MapGameData,
) -> Wild3GeneratorResults {
    let opts = gen_data.opts;
    let required_nature = gen_data.required_nature;
    let required_gender = gen_data.required_gender;
    let encounter_gender_ratio = gen_data.encounter_gender_ratio;
    let mut results: Vec<Wild3GeneratorMonResult> = Vec::new();

    let methods_contains_wild3 = opts.methods.contains(&Gen3Method::Wild3);
    let methods_contains_wild5 = opts.methods.contains(&Gen3Method::Wild5);

    let mut skip_method5_counter = 0;
    let mut pending_method5_index: Option<usize> = None;
    let mut pid: u32;
    loop {
        cycle_counter.on_moment_reached(Moment::CreateMonWithNature_RandomPidLow);
        let pid_low = rand_next_u16(&mut rng, "pid_low", 1) as u32;

        let method3_range = 80;
        let mut feebas_cycle_range = None;

        if (methods_contains_wild3 || methods_contains_wild5)
            && cycle_counter.can_generate_method(method3_range)
            && let Some((wild3_pid, wild3_ivs)) = simulate_wild_method3(&gen_data, rng, pid_low)
        {
            feebas_cycle_range = gen_data
                .feebas_method5_ctx
                .as_ref()
                .map(|context| context.cycle_counter.cycle_range_to(&cycle_counter));

            exclude_method3_from_pending_method5(
                &mut results,
                &mut pending_method5_index,
                cycle_counter.get_current_post_cycle_count(),
                method3_range,
            );
            if methods_contains_wild3
                && passes_pid_filter_internal(&gen_data, wild3_pid)
                && let Some(result) = create_if_passes_filter(
                    &gen_data,
                    wild3_pid,
                    wild3_ivs,
                    Gen3Method::Wild3,
                    cycle_counter.create_cycle_range(method3_range),
                )
            {
                results.push(result);
            }
        }

        cycle_counter.add_cycle(method3_range);

        if let Some(context) = gen_data.feebas_method5_ctx.take() {
            let cycle_range = feebas_cycle_range
                .unwrap_or_else(|| context.cycle_counter.cycle_range_to(&cycle_counter));

            if context.cycle_counter.can_generate_method(cycle_range.len) {
                results.extend(feebas_method5::generate(
                    context.rng,
                    opts,
                    map_data,
                    gen_data.encounter_idx == Wild3EncounterIndex::Feebas,
                    cycle_range,
                ));
            }
        }

        cycle_counter.on_moment_reached(Moment::CreateMonWithNature_RandomPidHigh);
        let pid_high = rand_next_u16(&mut rng, "pid_high", 1) as u32;
        pid = (pid_high << 16) | pid_low;

        let good_nature = Nature::from_pid(pid) == required_nature;

        let good_gender = if let Some(required_gender) = required_gender {
            let generated_mon_gender = encounter_gender_ratio.gender_from_pid(pid);
            generated_mon_gender == required_gender
        } else {
            true
        };

        if good_nature && good_gender {
            break;
        }

        // between CreateMonWithNature_pidhigh and CreateMonWithNature_pidlow (retry)
        let retry_pid_cycle = if required_gender.is_some() {
            if gen_data.opts.consider_mgba_cycle_timing {
                144
            } else {
                164
            }
        } else {
            if gen_data.opts.consider_mgba_cycle_timing {
                140
            } else {
                163
            }
        };
        let gender_check_cycles = if required_gender.is_some() && good_nature {
            92
        } else {
            0
        };

        if methods_contains_wild5 {
            // Multiple iterations will result in the same Method5 Pokémon.
            // To avoid duplicates, we add the generated Pokémon only in the first possible PID reroll
            // then skip until a different Pokémon would be generated.
            if skip_method5_counter > 0 {
                skip_method5_counter -= 1;
            } else {
                let opt_pid_ivs: Option<(u32, Ivs)>;
                let method5_range;
                (skip_method5_counter, method5_range, opt_pid_ivs) =
                    get_wild_method5_retry_count(&gen_data, rng, pid);

                if let Some((pid, ivs)) = opt_pid_ivs
                    && cycle_counter.can_generate_method(method5_range)
                    && let Some(res) = create_if_passes_filter(
                        &gen_data,
                        pid,
                        ivs,
                        Gen3Method::Wild5,
                        cycle_counter.create_cycle_range(method5_range),
                    )
                {
                    if res.cycle_range.is_some() {
                        pending_method5_index = Some(results.len());
                    }
                    results.push(res);
                }
            }
        }

        // When tracking with CycleAtMomentWithEmuLog, we must simulate v-blank occuring in case of Wild5
        let frame_before = match &cycle_counter {
            CycleFrameCounter::DetailedBreakdown { current_cycle, .. } => current_cycle.frame,
            _ => 0,
        };
        cycle_counter
            .add_cycle(retry_pid_cycle + gender_check_cycles + calc_modulo_cycle_unsigned(pid, 25));
        if matches!(
            opts.cycle_opts,
            Wild3GeneratorCycleOpts::CycleAtMomentWithEmuLog { .. }
        ) && let CycleFrameCounter::DetailedBreakdown { current_cycle, .. } = &cycle_counter
        {
            rng.jump(current_cycle.frame - frame_before);
        }
    }

    if !passes_pid_filter_internal(&gen_data, pid) {
        return Wild3GeneratorResults {
            mon_results: results,
            cycle_counter,
        };
    }

    let gender_check_cycles = if required_gender.is_some() {
        if gen_data.opts.consider_mgba_cycle_timing {
            246
        } else {
            311
        }
    } else {
        if gen_data.opts.consider_mgba_cycle_timing {
            154
        } else {
            161
        }
    };
    cycle_counter.add_cycle(calc_modulo_cycle_unsigned(pid, 25) + gender_check_cycles);
    CreateMon(rng, gen_data, cycle_counter, pid, results)
}

fn CreateMon(
    mut rng: Pokerng,
    gen_data: GenTmpData<'_>,
    mut cycle_counter: CycleFrameCounter,
    pid: u32,
    mut results: Vec<Wild3GeneratorMonResult>,
) -> Wild3GeneratorResults {
    cycle_counter.on_moment_reached(Moment::CreateMon);
    let opts = gen_data.opts;

    let method2_range = get_method2_range(pid, opts);

    if opts.methods.contains(&Gen3Method::Wild2)
        && cycle_counter.can_generate_method(method2_range)
        && let Some(gen_mon_wild2) = simulate_wild_method2(
            &gen_data,
            rng,
            pid,
            cycle_counter.create_cycle_range(method2_range),
        )
    {
        results.push(gen_mon_wild2);
    }
    cycle_counter.add_cycle(method2_range);

    cycle_counter.on_moment_reached(Moment::CreateBoxMon_RandomIvs1);
    let iv1 = rand_next_u16(&mut rng, "iv1_wild1or4", 1);

    let method4_range = get_method4_range(pid, opts);

    if opts.methods.contains(&Gen3Method::Wild4)
        && cycle_counter.can_generate_method(method4_range)
        && let Some(gen_mon_wild4) = simulate_wild_method4(
            &gen_data,
            rng,
            pid,
            iv1,
            cycle_counter.create_cycle_range(method4_range),
        )
    {
        results.push(gen_mon_wild4);
    }
    cycle_counter.add_cycle(method4_range);

    cycle_counter.on_moment_reached(Moment::CreateBoxMon_RandomIvs2);
    if opts.methods.contains(&Gen3Method::Wild1)
        && cycle_counter.can_generate_method(INFINITE_CYCLE)
    {
        let ivs = Ivs::new_g3(iv1, rand_next_u16(&mut rng, "iv2_wild1", 1));

        if let Some(gen_mon_wild1) = create_if_passes_filter(
            &gen_data,
            pid,
            ivs,
            Gen3Method::Wild1,
            cycle_counter.create_cycle_range(INFINITE_CYCLE),
        ) {
            results.push(gen_mon_wild1);
        }
    }

    Wild3GeneratorResults {
        mon_results: results,
        cycle_counter,
    }
}

fn TryStartRoamerEncounter(
    rng: &mut Pokerng,
    opts: &Wild3GeneratorOptions,
    cycle_counter: &mut CycleFrameCounter,
) -> Option<Wild3EncounterIndex> {
    cycle_counter.on_moment_reached(Moment::TryStartRoamerEncounter);
    if opts.roamer_state == Wild3RoamerState::Inactive {
        cycle_counter.add_cycle(if opts.consider_mgba_cycle_timing {
            133
        } else {
            147
        });
    }
    match opts.roamer_state {
        Wild3RoamerState::ActiveInMapLatias | Wild3RoamerState::ActiveInMapLatios
            if rng.rand::<u16>() % 4 == 0 =>
        {
            Some(Wild3EncounterIndex::Roamer(opts.roamer_state))
        }
        _ => None,
    }
}

fn DoMassOutbreakEncounterTest(
    rng: &mut Pokerng,
    opts: &Wild3GeneratorOptions,
    cycle_counter: &mut CycleFrameCounter,
) -> bool {
    cycle_counter.on_moment_reached(Moment::DoMassOutbreakEncounterTest);
    if opts.mass_outbreak_state == Wild3MassOutbreakState::Inactive {
        cycle_counter.add_cycle(if opts.consider_mgba_cycle_timing {
            84
        } else {
            92
        });
    }
    !matches!(
        opts.mass_outbreak_state,
        Wild3MassOutbreakState::Inactive | Wild3MassOutbreakState::ActiveNotInMap
    ) && rng.rand::<u16>() % 100 < 50
}

fn SetUpMassOutbreakEncounter(
    rng: &mut Pokerng,
    _flags: u8,
    opts: &Wild3GeneratorOptions,
    map_data: &Wild3MapGameData,
    cycle_counter: &mut CycleFrameCounter,
) -> Option<(Wild3EncounterIndex, u8)> {
    cycle_counter.on_moment_reached(Moment::SetUpMassOutbreakEncounter);
    let index = Wild3EncounterIndex::MassOutbreak(opts.mass_outbreak_state);
    let encounter = map_data.get_encounter(opts.action, index)?;
    let level = ChooseWildMonLevel(rng, encounter, opts, cycle_counter);
    Some((index, level))
}

fn TryGenerateWildMon(
    rng: &mut Pokerng,
    opts: &Wild3GeneratorOptions,
    map_data: &Wild3MapGameData,
    _flags: u8,
    cycle_counter: &mut CycleFrameCounter,
) -> Option<(Wild3EncounterIndex, u8)> {
    cycle_counter.on_moment_reached(Moment::TryGenerateWildMon);
    if opts.action == Wild3Action::SweetScentLand {
        cycle_counter.add_cycle(if opts.consider_mgba_cycle_timing {
            67
        } else {
            67
        });
    } else if opts.action == Wild3Action::SweetScentWater {
        cycle_counter.add_cycle(if opts.consider_mgba_cycle_timing {
            59
        } else {
            59
        });
    } else if opts.action == Wild3Action::RockSmash {
        cycle_counter.add_cycle(if opts.consider_mgba_cycle_timing {
            56
        } else {
            56
        });
    }
    let slots = map_data.slots_by_action.get(opts.action as usize)?;
    let index = if opts.action == Wild3Action::SweetScentLand {
        TryGetAbilityInfluencedWildMonIndex(
            rng,
            slots,
            true,
            Gen3Lead::MagnetPull,
            opts,
            cycle_counter,
        )
        .or_else(|| {
            TryGetAbilityInfluencedWildMonIndex(
                rng,
                slots,
                false,
                Gen3Lead::Static,
                opts,
                cycle_counter,
            )
        })
        .unwrap_or_else(|| ChooseWildMonIndex_Land(rng, opts, cycle_counter))
    } else if opts.action == Wild3Action::SweetScentWater {
        TryGetAbilityInfluencedWildMonIndex(
            rng,
            slots,
            false,
            Gen3Lead::Static,
            opts,
            cycle_counter,
        )
        .unwrap_or_else(|| ChooseWildMonIndex_WaterRock(rng, opts, cycle_counter))
    } else {
        ChooseWildMonIndex_WaterRock(rng, opts, cycle_counter)
    };
    let encounter = slots.get(index)?;
    let level = ChooseWildMonLevel(rng, encounter, opts, cycle_counter);
    if opts.action == Wild3Action::RockSmash {
        // Repel and Keen Eye/Intimidate checks run after level selection.
        if opts.lead == Gen3Lead::Egg {
            cycle_counter.add_cycle(if opts.consider_mgba_cycle_timing {
                435
            } else {
                435
            });
        } else {
            let cycles = if matches!(opts.lead, Gen3Lead::CuteCharm(_)) {
                if opts.consider_mgba_cycle_timing {
                    6482
                } else {
                    7265
                }
            } else {
                if opts.consider_mgba_cycle_timing {
                    6180
                } else {
                    6870
                }
            };
            cycle_counter.add(cycles, 16);
        }
    }
    Some((Wild3EncounterIndex::Slot((index as u8).into()), level))
}

fn TryGetAbilityInfluencedWildMonIndex(
    rng: &mut Pokerng,
    slots: &[Wild3EncounterGameData],
    steel: bool,
    ability: Gen3Lead,
    opts: &Wild3GeneratorOptions,
    cycle_counter: &mut CycleFrameCounter,
) -> Option<usize> {
    let lead = opts.lead;
    cycle_counter.on_moment_reached(Moment::TryGetAbilityInfluencedWildMonIndex);
    if lead == Gen3Lead::Egg {
        cycle_counter.add_cycle(if steel {
            if opts.consider_mgba_cycle_timing {
                296
            } else {
                314
            }
        } else {
            if opts.consider_mgba_cycle_timing {
                279
            } else {
                297
            }
        });
    } else {
        let ability_cycles = if lead == Gen3Lead::Static {
            if steel {
                if opts.consider_mgba_cycle_timing {
                    5953
                } else {
                    6597
                }
            } else {
                if opts.consider_mgba_cycle_timing {
                    5936
                } else {
                    6596
                }
            }
        } else if lead == Gen3Lead::MagnetPull {
            if steel {
                if opts.consider_mgba_cycle_timing {
                    6009
                } else {
                    6839
                }
            } else {
                if opts.consider_mgba_cycle_timing {
                    5992
                } else {
                    6827
                }
            }
        } else if steel {
            if opts.consider_mgba_cycle_timing {
                6041
            } else {
                6831
            }
        } else {
            if opts.consider_mgba_cycle_timing {
                6024
            } else {
                6829
            }
        };
        cycle_counter.add_cycle(ability_cycles);
        cycle_counter.add_mod(16);
    }
    if lead != ability {
        return None;
    }
    if rng.rand::<u16>() % 2 != 0 {
        cycle_counter.add_cycle(if opts.consider_mgba_cycle_timing {
            72
        } else {
            72
        });
        return None;
    }
    cycle_counter.add_cycle(if opts.consider_mgba_cycle_timing {
        68
    } else {
        68
    });
    TryGetRandomWildMonIndexByType(rng, slots, steel, opts, cycle_counter)
}

fn TryGetRandomWildMonIndexByType(
    rng: &mut Pokerng,
    slots: &[Wild3EncounterGameData],
    steel: bool,
    opts: &Wild3GeneratorOptions,
    cycle_counter: &mut CycleFrameCounter,
) -> Option<usize> {
    cycle_counter.on_moment_reached(Moment::TryGetRandomWildMonIndexByType);
    let matching: Vec<_> = slots
        .iter()
        .enumerate()
        .filter_map(|(i, slot)| {
            let matched = if steel {
                slot.species_data.is_steel_type()
            } else {
                slot.species_data.is_electric_type()
            };
            matched.then_some(i)
        })
        .collect();
    if matching.is_empty() || matching.len() == slots.len() {
        return None;
    }
    let value = rng.rand::<u16>();
    // If types[0] matches the wanted type, types[1] is not checked, which saves cycles
    let wanted_type = if steel {
        crate::PokemonType::Steel
    } else {
        crate::PokemonType::Electric
    };
    let primary_matches = slots
        .iter()
        .filter(|slot| slot.species_data.species.personal().types[0] == wanted_type)
        .count();
    cycle_counter.add_cycle(
        (if opts.consider_mgba_cycle_timing {
            1444
        } else {
            1444
        }) - (if opts.consider_mgba_cycle_timing {
            7
        } else {
            7
        }) * primary_matches,
    );
    cycle_counter.add_cycle(calc_modulo_cycle_unsigned(
        value as u32,
        matching.len() as u32,
    ));
    Some(matching[value as usize % matching.len()])
}

fn choose_index(
    rng: &mut Pokerng,
    action: Wild3Action,
    opts: &Wild3GeneratorOptions,
    cycle_counter: &mut CycleFrameCounter,
) -> usize {
    cycle_counter.add_cycle(if opts.consider_mgba_cycle_timing {
        12
    } else {
        12
    });
    let moment = match action {
        Wild3Action::SweetScentLand => Moment::ChooseWildMonIndex_Land_Random,
        Wild3Action::SweetScentWater | Wild3Action::RockSmash => {
            Moment::ChooseWildMonIndex_WaterRock_Random
        }
        Wild3Action::OldRod | Wild3Action::GoodRod | Wild3Action::SuperRod => {
            Moment::ChooseWildMonIndex_Fishing_Random
        }
    };
    cycle_counter.on_moment_reached(moment);
    let value = rng.rand::<u16>() as u32;
    cycle_counter.add_cycle(calc_modulo_cycle_unsigned(value, 100));
    let slot =
        EncounterSlot::from_rand((value % 100) as u8, EncounterSlot::gen3_thresholds(action));
    let selection_cycles = if action == Wild3Action::SweetScentLand {
        // Each unsuccessful land-slot threshold check adds 18 cycles; the last slot is a fallback.
        if slot == EncounterSlot::Slot11 {
            if opts.consider_mgba_cycle_timing {
                325
            } else {
                325
            }
        } else {
            (if opts.consider_mgba_cycle_timing {
                153
            } else {
                161
            }) + (if opts.consider_mgba_cycle_timing {
                18
            } else {
                18
            }) * slot as usize
        }
    } else {
        if slot == EncounterSlot::Slot4 {
            if opts.consider_mgba_cycle_timing {
                211
            } else {
                211
            }
        } else {
            (if opts.consider_mgba_cycle_timing {
                147
            } else {
                155
            }) + (if opts.consider_mgba_cycle_timing {
                18
            } else {
                18
            }) * slot as usize
        }
    };
    cycle_counter.add_cycle(selection_cycles);
    slot as usize
}

fn ChooseWildMonIndex_Land(
    rng: &mut Pokerng,
    opts: &Wild3GeneratorOptions,
    cycle_counter: &mut CycleFrameCounter,
) -> usize {
    cycle_counter.on_moment_reached(Moment::ChooseWildMonIndex_Land);
    choose_index(rng, Wild3Action::SweetScentLand, opts, cycle_counter)
}

fn ChooseWildMonIndex_WaterRock(
    rng: &mut Pokerng,
    opts: &Wild3GeneratorOptions,
    cycle_counter: &mut CycleFrameCounter,
) -> usize {
    cycle_counter.on_moment_reached(Moment::ChooseWildMonIndex_WaterRock);
    choose_index(rng, Wild3Action::SweetScentWater, opts, cycle_counter)
}

fn ChooseWildMonLevel(
    rng: &mut Pokerng,
    encounter: &Wild3EncounterGameData,
    opts: &Wild3GeneratorOptions,
    cycle_counter: &mut CycleFrameCounter,
) -> u8 {
    let lead = opts.lead;
    cycle_counter.on_moment_reached(Moment::ChooseWildMonLevel);
    cycle_counter.add_cycle(if opts.consider_mgba_cycle_timing {
        63
    } else {
        67
    });
    cycle_counter.on_moment_reached(Moment::ChooseWildMonLevel_RandomLvl);
    let range = encounter.max_level - encounter.min_level + 1;
    let value = rng.rand::<u16>();
    cycle_counter.add_cycle(calc_modulo_cycle_signed(value as i32, range as i32));
    match lead {
        Gen3Lead::Egg => cycle_counter.add_cycle(if opts.consider_mgba_cycle_timing {
            426
        } else {
            453
        }),
        Gen3Lead::HustleVitalSpiritPressure => cycle_counter.add(
            if opts.consider_mgba_cycle_timing {
                6118
            } else {
                6784
            },
            16,
        ),
        Gen3Lead::Static => cycle_counter.add(
            if opts.consider_mgba_cycle_timing {
                6091
            } else {
                6745
            },
            16,
        ),
        Gen3Lead::MagnetPull => cycle_counter.add(
            if opts.consider_mgba_cycle_timing {
                6147
            } else {
                6993
            },
            16,
        ),
        _ => cycle_counter.add(
            if opts.consider_mgba_cycle_timing {
                6179
            } else {
                6981
            },
            16,
        ),
    }
    let mut increment = (value % range as u16) as u8;
    if lead == Gen3Lead::HustleVitalSpiritPressure {
        if rng.rand::<u16>() % 2 == 0 {
            cycle_counter.add_cycle(if opts.consider_mgba_cycle_timing {
                6
            } else {
                6
            });
            return encounter.max_level;
        }
        if increment != 0 {
            cycle_counter.add_cycle(if opts.consider_mgba_cycle_timing {
                18
            } else {
                18
            });
            increment -= 1;
        }
    }
    encounter.min_level + increment
}

struct GenTmpData<'a> {
    opts: &'a Wild3GeneratorOptions,
    encounter_idx: Wild3EncounterIndex,
    encounter_species: Species,
    lvl: u8,
    encounter_gender_ratio: GenderRatio,
    required_gender: Option<Gender>,
    required_nature: Nature,
    used_safari_pokeblock: Option<[u8; 5]>,
    tsv_trv: TsvTrv,
    feebas_method5_ctx: Option<FeebasMethod5Context>,
}

// State at the end of CheckFeebas
struct FeebasMethod5Context {
    rng: Pokerng,
    cycle_counter: CycleFrameCounter,
}

fn rand_next_u16(rng: &mut Pokerng, _reason: &str, _modulo: u16) -> u16 {
    rng.rand::<u16>()
    // rand_next_u16_with_debug_print(rng, _reason, _modulo) // Uncomment for debugging
}

fn pick_wild_mon_nature_safari(
    rng: &mut Pokerng,
    opts: &Wild3GeneratorOptions,
    cycle_counter: &mut CycleFrameCounter,
) -> Option<(Nature, Option<[u8; 5]>)> {
    let pokeblock_gen_opt = &opts.safari_pokeblock;
    let roll = rand_next_u16(rng, "test_safari_zone_pokeblock", 100);
    cycle_counter.add_cycle(
        (if opts.consider_mgba_cycle_timing {
            64
        } else {
            64
        }) + calc_modulo_cycle_unsigned(roll as u32, 100),
    );
    if roll % 100 >= 80 {
        return None;
    }

    if pokeblock_gen_opt.is_none() {
        // Checking for an active feeder still costs cycles when no Pokeblock is present.
        cycle_counter.add_cycle(if opts.consider_mgba_cycle_timing {
            626
        } else {
            520
        });
    }

    pokeblock_gen_opt.as_ref().map(|pokeblock_gen_opt| {
        let (nature, pokeblock, cycles) =
            calculate_safari_pokeblock_nature_and_cycles(rng, pokeblock_gen_opt);
        cycle_counter.add_cycle(
            cycles
                + if opts.consider_mgba_cycle_timing {
                    0
                } else {
                    4862
                },
        );
        (nature, pokeblock)
    })
}

pub fn calculate_nature_from_safari_pokeblock(
    rng: &mut Pokerng,
    pokeblock_gen_opt: &Wild3SafariPokeblockGenOpt,
) -> (Nature, Option<[u8; 5]>) {
    let (nature, pokeblock, _) =
        calculate_safari_pokeblock_nature_and_cycles(rng, pokeblock_gen_opt);
    (nature, pokeblock)
}

fn calculate_safari_pokeblock_nature_and_cycles(
    rng: &mut Pokerng,
    pokeblock_gen_opt: &Wild3SafariPokeblockGenOpt,
) -> (Nature, Option<[u8; 5]>, usize) {
    let mut all_natures_by_priority: [Nature; NATURE_COUNT] = [
        Nature::Hardy,
        Nature::Lonely,
        Nature::Brave,
        Nature::Adamant,
        Nature::Naughty,
        Nature::Bold,
        Nature::Docile,
        Nature::Relaxed,
        Nature::Impish,
        Nature::Lax,
        Nature::Timid,
        Nature::Hasty,
        Nature::Serious,
        Nature::Jolly,
        Nature::Naive,
        Nature::Modest,
        Nature::Mild,
        Nature::Quiet,
        Nature::Bashful,
        Nature::Rash,
        Nature::Calm,
        Nature::Gentle,
        Nature::Sassy,
        Nature::Careful,
        Nature::Quirky,
    ];
    let mut swap_count = 0;
    for i in 0..(NATURE_COUNT - 1) {
        for j in (i + 1)..NATURE_COUNT {
            if rand_next_u16(rng, "test_safari_zone_pokeblock", 2) & 1 == 1 {
                all_natures_by_priority.swap(i, j);
                swap_count += 1;
            }
        }
    }

    let mut natures_by_priority: [Nature; 20] = Default::default();
    let mut next_idx = 0_usize;

    all_natures_by_priority.iter().for_each(|nature| {
        // Those natures are never selected because their score can't be over 0. This is to improve performance.
        if matches!(
            nature,
            Nature::Hardy | Nature::Docile | Nature::Serious | Nature::Bashful | Nature::Quirky
        ) {
            return;
        }
        natures_by_priority[next_idx] = *nature;
        next_idx += 1;
    });

    let has_positive_score = |nature: Nature, flavors: &[u8; 5]| -> bool {
        let score = flavors
            .iter()
            .enumerate()
            .map(|(flavor, flavor_val)| {
                (*flavor_val as i32) * POKEBLOCK_NATURE_STAT_FACTORS[nature as usize][flavor]
            })
            .sum::<i32>();
        score > 0
    };

    let get_nature_from_flavors = |flavors: &[u8; 5]| -> Nature {
        natures_by_priority
            .into_iter()
            .find(|nature| has_positive_score(*nature, flavors))
            .unwrap_or(natures_by_priority[0])
    };

    let (nature, pokeblock) = match pokeblock_gen_opt {
        Wild3SafariPokeblockGenOpt::Specific(flavors) => {
            let nature = get_nature_from_flavors(flavors);
            (nature, Some(*flavors))
        }
        Wild3SafariPokeblockGenOpt::ForSearching {
            wanted_nature,
            consider_all_safari_pokeblocks,
        } => {
            let wanted_nature_idx = *wanted_nature as usize;
            let pokeblock = if *consider_all_safari_pokeblocks {
                PERTINENT_SOLO_POKEBLOCKS_BY_NATURE[wanted_nature_idx]
                    .iter()
                    .chain(PERTINENT_CUSTOM_POKEBLOCKS_BY_NATURE[wanted_nature_idx].iter())
                    .find(|&flavors| get_nature_from_flavors(flavors) == *wanted_nature)
            } else {
                PERTINENT_SOLO_POKEBLOCKS_BY_NATURE[wanted_nature_idx]
                    .iter()
                    .find(|&flavors| get_nature_from_flavors(flavors) == *wanted_nature)
            };

            if let Some(pokeblock) = pokeblock {
                (*wanted_nature, Some(*pokeblock))
            } else {
                (natures_by_priority[0], None) // will be filtered out later
            }
        }
    };
    let nature_checks = all_natures_by_priority
        .iter()
        .position(|candidate| *candidate == nature)
        .unwrap()
        + 1;
    // PokeblockGetGain performs extra work for each nonzero flavor.
    let nonzero_flavors = pokeblock.map_or(0, |flavors| {
        flavors.iter().filter(|&&value| value != 0).count()
    });
    let scoring_cycles = 631 + 23 * nonzero_flavors;
    let cycles = 34114 + 6 * swap_count + scoring_cycles * nature_checks;
    (nature, pokeblock, cycles)
}

fn simulate_wild_method2(
    gen_data: &GenTmpData,
    mut rng: Pokerng,
    pid: u32,
    cycle_range: CycleAndModRange,
) -> Option<Wild3GeneratorMonResult> {
    rand_next_u16(&mut rng, "vblank_between_pid_iv1_for_wild2", 1); // Vblank from method2

    let ivs = Ivs::new_g3(
        rand_next_u16(&mut rng, "iv1_wild2", 1),
        rand_next_u16(&mut rng, "iv2_wild2", 1),
    );

    create_if_passes_filter(gen_data, pid, ivs, Gen3Method::Wild2, cycle_range)
}

fn simulate_wild_method3(
    gen_data: &GenTmpData,
    mut rng: Pokerng,
    pid_low: u32,
) -> Option<(u32, Ivs)> {
    rand_next_u16(&mut rng, "vblank_between_pid_low_high_for_wild3", 1); // Vblank from method3

    let pid_high = rand_next_u16(&mut rng, "pid_high_wild3", 1) as u32;
    let pid = (pid_high << 16) | pid_low;
    if Nature::from_pid(pid) != gen_data.required_nature {
        return None;
    }
    if let Some(required_gender) = gen_data.required_gender {
        let generated_mon_gender = gen_data.encounter_gender_ratio.gender_from_pid(pid);
        if generated_mon_gender != required_gender {
            return None;
        }
    }

    let ivs = Ivs::new_g3(
        rand_next_u16(&mut rng, "iv1_wild3", 1),
        rand_next_u16(&mut rng, "iv2_wild3", 1),
    );

    // Detect the window independently of filters; result creation happens after splitting Wild5.
    Some((pid, ivs))
}

fn simulate_wild_method4(
    gen_data: &GenTmpData,
    mut rng: Pokerng,
    pid: u32,
    iv1: u16,
    cycle_range: CycleAndModRange,
) -> Option<Wild3GeneratorMonResult> {
    rand_next_u16(&mut rng, "vblank_between_iv1_and_iv2_for_wild4", 1);

    let ivs = Ivs::new_g3(iv1, rand_next_u16(&mut rng, "iv2_wild4", 1));

    create_if_passes_filter(gen_data, pid, ivs, Gen3Method::Wild4, cycle_range)
}

fn get_wild_method5_retry_count(
    gen_data: &GenTmpData,
    mut rng: Pokerng,
    initial_pid: u32,
) -> (usize, usize, Option<(u32, Ivs)>) {
    let mut unshifted_pid_low = rand_next_u16(&mut rng, "vblank_wild5", 1) as u32;
    let retry_cycles = |pid| {
        calc_modulo_cycle_unsigned(pid, 25)
            + if gen_data.required_gender.is_some() {
                let pid_cycles = if gen_data.opts.consider_mgba_cycle_timing {
                    144
                } else {
                    164
                };

                pid_cycles
                    + if Nature::from_pid(pid) == gen_data.required_nature {
                        92
                    } else {
                        0
                    }
            } else if gen_data.opts.consider_mgba_cycle_timing {
                140
            } else {
                163
            }
    };
    let mut cycle_increment = retry_cycles(initial_pid);
    let mut unshifted_pid_accepted = false;

    // Limitation: Only 1 vblank is supported. In theory, multiple vblanks could occur.

    let mut pid: u32;
    let mut retry_count = 0_usize;
    loop {
        let pid_low = rand_next_u16(&mut rng, "pid_low_wild5", 1) as u32;
        let pid_high = rand_next_u16(&mut rng, "pid_high_wild5", 1) as u32;
        pid = (pid_high << 16) | pid_low;

        // The shifted low half is the high half of the next unshifted PID.
        let unshifted_pid = (pid_low << 16) | unshifted_pid_low;
        let unshifted_good_nature = Nature::from_pid(unshifted_pid) == gen_data.required_nature;
        if !unshifted_pid_accepted {
            cycle_increment += 80;
            unshifted_pid_accepted = unshifted_good_nature
                && gen_data.required_gender.is_none_or(|gender| {
                    gen_data
                        .encounter_gender_ratio
                        .gender_from_pid(unshifted_pid)
                        == gender
                });
            if unshifted_pid_accepted {
                cycle_increment += calc_modulo_cycle_unsigned(unshifted_pid, 25)
                    + if gen_data.required_gender.is_some() {
                        if gen_data.opts.consider_mgba_cycle_timing {
                            246
                        } else {
                            311
                        }
                    } else if gen_data.opts.consider_mgba_cycle_timing {
                        154
                    } else {
                        161
                    };
            }
        }
        unshifted_pid_low = pid_high;

        let unshifted_retry_cycles = if unshifted_pid_accepted {
            0
        } else {
            retry_cycles(unshifted_pid)
        };
        if Nature::from_pid(pid) != gen_data.required_nature {
            retry_count += 1;
            cycle_increment += unshifted_retry_cycles;
            continue;
        }
        if let Some(required_gender) = gen_data.required_gender {
            let generated_mon_gender = gen_data.encounter_gender_ratio.gender_from_pid(pid);
            if generated_mon_gender != required_gender {
                retry_count += 1;
                cycle_increment += unshifted_retry_cycles;
                continue;
            }
        }
        break;
    }

    if !passes_pid_filter_internal(gen_data, pid) {
        return (retry_count, cycle_increment, None);
    }

    let ivs = Ivs::new_g3(
        rand_next_u16(&mut rng, "iv1_wild5", 1),
        rand_next_u16(&mut rng, "iv2_wild5", 1),
    );

    (retry_count, cycle_increment, Some((pid, ivs)))
}

// Before the first IV roll, eight encrypted setters contribute 96 GetSubstruct
// calls and the initial checksum contributes four. The successful nature check
// is already counted before CreateMon. Permutation costs use median residuals
// from unique PID/species samples with (pid / 24) % 5 != 0; the rest were held out.
fn get_method2_range(pid: u32, opts: &Wild3GeneratorOptions) -> usize {
    const FIXED_CYCLES: usize = 37807;
    const MGBA_PERMUTATION_CYCLES: [usize; 24] = [
        1245, 965, 1257, 1296, 960, 1187, 1092, 1482, 1449, 1505, 1483, 1047, 487, 532, 350, 549,
        350, 577, 0, 768, 611, 350, 798, 50,
    ];
    const RETAIL_PERMUTATION_CYCLES: [usize; 24] = [
        4351, 4340, 4418, 4354, 4040, 4117, 4218, 4146, 4464, 4586, 4408, 4069, 3151, 3697, 3049,
        2911, 3199, 2570, 2755, 3617, 3407, 3159, 3549, 2794,
    ];

    let permutation_index = (pid % 24) as usize;
    let permutation_cycles = if opts.consider_mgba_cycle_timing {
        MGBA_PERMUTATION_CYCLES[permutation_index]
    } else {
        RETAIL_PERMUTATION_CYCLES[permutation_index]
    };

    100 * calc_modulo_cycle_unsigned(pid, 24) + FIXED_CYCLES + permutation_cycles
}

// Three IV setters each perform twelve GetSubstruct calls. The table models
// the remaining permutation-dependent work, calibrated from median residuals
// on unique PID samples where (pid / 24) % 5 != 0; the rest were held out.
fn get_method4_range(pid: u32, opts: &Wild3GeneratorOptions) -> usize {
    const FIXED_CYCLES: usize = 11602;
    const MGBA_PERMUTATION_CYCLES: [usize; 24] = [
        293, 239, 311, 311, 355, 451, 431, 383, 488, 561, 383, 342, 68, 59, 59, 203, 200, 59, 0,
        131, 224, 124, 131, 92,
    ];
    const RETAIL_PERMUTATION_CYCLES: [usize; 24] = [
        1642, 1402, 1503, 1613, 1466, 1438, 1415, 1438, 1598, 1543, 1538, 1380, 1072, 1152, 930,
        1164, 1107, 841, 984, 1191, 1178, 1124, 1176, 928,
    ];

    let permutation_index = (pid % 24) as usize;
    let permutation_cycles = if opts.consider_mgba_cycle_timing {
        MGBA_PERMUTATION_CYCLES[permutation_index]
    } else {
        RETAIL_PERMUTATION_CYCLES[permutation_index]
    };

    36 * calc_modulo_cycle_unsigned(pid, 24) + FIXED_CYCLES + permutation_cycles
}

fn passes_pid_filter_internal(gen_data: &GenTmpData, pid: u32) -> bool {
    passes_pid_filter(
        &gen_data.opts.filter,
        &gen_data.opts.gen3_filter,
        Some(gen_data.encounter_gender_ratio),
        pid,
        gen_data.tsv_trv,
    )
}

fn passes_ivs_filter(opts: &Wild3GeneratorOptions, ivs: &Ivs) -> bool {
    Ivs::filter(ivs, &opts.filter.min_ivs, &opts.filter.max_ivs)
        && opts.filter.pass_filter_hidden_power(ivs)
}

fn create_if_passes_filter(
    gen_data: &GenTmpData,
    pid: u32,
    ivs: Ivs,
    method: Gen3Method,
    cycle_range: CycleAndModRange,
) -> Option<Wild3GeneratorMonResult> {
    if !passes_ivs_filter(gen_data.opts, &ivs) {
        return None;
    }

    if gen_data.opts.gen3_filter.max_size && !is_max_size(pid, &ivs) {
        return None;
    }

    let cycle_range = if gen_data.opts.cycle_opts != Wild3GeneratorCycleOpts::Inactive {
        Some(cycle_range)
    } else {
        None
    };

    // If fishing feebas, that test may have been skipped early on.
    if let Some(required_species) = gen_data.opts.gen3_filter.species
        && required_species != gen_data.encounter_species
    {
        return None;
    }

    if !gen_data.opts.gen3_filter.matches_level(gen_data.lvl) {
        return None;
    }

    Some(Wild3GeneratorMonResult {
        pid,
        ivs,
        method,
        encounter_idx: gen_data.encounter_idx,
        lvl: gen_data.lvl,
        cycle_range,
        used_safari_pokeblock: gen_data.used_safari_pokeblock,
    })
}

#[path = "tests/generator_tests.rs"]
#[cfg(test)]
mod tests;

#[path = "tests/generator_cycle_tests.rs"]
#[cfg(test)]
mod tests_cycle;
