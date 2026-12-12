//! Finds a trainer's SID from Pokémon that use the Gen 4 chained shiny PID,
//! such as the HGSS Red Gyarados or Poké Radar chained shinies.
//!
//! Ported from PokéFinder's ChainedSIDCalc (GPL-3.0), by Admiral_Fish, bumba, and EzPzStreamz.
//! https://github.com/Admiral-Fish/PokeFinder

use crate::generators::utils::recover_poke_rng_iv;
use crate::rng::Rng;
use crate::rng::lcrng::Pokerng;
use crate::{Gender, Ivs, Nature, PossibleIvs, Species};
use itertools::iproduct;
use serde::{Deserialize, Serialize};
use tsify::Tsify;
use wasm_bindgen::prelude::*;

/// The chained shiny PID never depends on the lowest 3 bits of the SID,
/// so SIDs can only be narrowed down to a multiple of 8.
const SID_STEP: usize = 8;
const SID_CANDIDATE_COUNT: usize = 0x10000 / SID_STEP;

#[derive(Debug, Clone, PartialEq, Tsify, Serialize, Deserialize)]
#[tsify(into_wasm_abi, from_wasm_abi)]
pub struct ChainedSidEntry {
    /// Every IV value each stat could have, such as the output of the IV calculator.
    pub ivs: PossibleIvs,
    pub nature: Nature,
    pub gender: Gender,
}

#[derive(Debug, Clone, PartialEq, Tsify, Serialize, Deserialize)]
#[tsify(into_wasm_abi, from_wasm_abi)]
pub struct ChainedSidOpts {
    pub tid: u16,
    pub species: Species,
    pub entries: Vec<ChainedSidEntry>,
}

/// The parts of a chained shiny PID that don't depend on the SID.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
struct PartialChainedPid {
    low: u16,
    high_bits: u16,
}

impl PartialChainedPid {
    fn pid(&self, tid: u16, sid: u16) -> u32 {
        let high = ((self.low ^ tid ^ sid) & 0xfff8) | self.high_bits;
        ((high as u32) << 16) | (self.low as u32)
    }
}

/// Walks backwards from the seed that generated the IVs to rebuild the PID.
fn partial_pid_from_iv_seed(seed: u32) -> PartialChainedPid {
    let mut rng = Pokerng::new(seed).reverse();

    let mut low: u16 = 0;
    for bit in (3..=15).rev() {
        low |= (rng.rand::<u16>() & 1) << bit;
    }
    let high_bits = rng.rand::<u16>() & 7;
    low |= rng.rand::<u16>() & 7;

    PartialChainedPid { low, high_bits }
}

fn possible_iv_iter(ivs: &PossibleIvs) -> impl Iterator<Item = Ivs> + '_ {
    iproduct!(
        ivs.hp.iter(),
        ivs.atk.iter(),
        ivs.def.iter(),
        ivs.spa.iter(),
        ivs.spd.iter(),
        ivs.spe.iter()
    )
    .map(|(&hp, &atk, &def, &spa, &spd, &spe)| Ivs::new(hp, atk, def, spa, spd, spe))
}

fn entry_partial_pids(species: Species, entry: &ChainedSidEntry) -> Vec<PartialChainedPid> {
    let mut pids: Vec<PartialChainedPid> = possible_iv_iter(&entry.ivs)
        .flat_map(|ivs| recover_poke_rng_iv(&ivs, false))
        .map(partial_pid_from_iv_seed)
        .filter(|pid| species.gender_from_pid(pid.low as u32) == entry.gender)
        .collect();
    pids.sort_unstable_by_key(|pid| (pid.low, pid.high_bits));
    pids.dedup();
    pids
}

/// Returns every SID (as a multiple of 8) that matches all entries.
#[wasm_bindgen]
pub fn gen4_chained_shiny_sids(opts: ChainedSidOpts) -> Vec<u16> {
    let mut possible = vec![true; SID_CANDIDATE_COUNT];

    for entry in &opts.entries {
        let pids = entry_partial_pids(opts.species, entry);
        let nature = entry.nature as u32;

        for (index, is_possible) in possible.iter_mut().enumerate() {
            if !*is_possible {
                continue;
            }
            let sid = (index * SID_STEP) as u16;
            *is_possible = pids.iter().any(|pid| pid.pid(opts.tid, sid) % 25 == nature);
        }
    }

    possible
        .into_iter()
        .enumerate()
        .filter(|(_, is_possible)| *is_possible)
        .map(|(index, _)| (index * SID_STEP) as u16)
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn possible(min: Ivs, max: Ivs) -> PossibleIvs {
        PossibleIvs {
            hp: (min.hp..=max.hp).collect(),
            atk: (min.atk..=max.atk).collect(),
            def: (min.def..=max.def).collect(),
            spa: (min.spa..=max.spa).collect(),
            spd: (min.spd..=max.spd).collect(),
            spe: (min.spe..=max.spe).collect(),
        }
    }

    fn exact(ivs: Ivs, nature: Nature, gender: Gender) -> ChainedSidEntry {
        ChainedSidEntry {
            ivs: possible(ivs, ivs),
            nature,
            gender,
        }
    }

    // Same data as PokéFinder's "Lake of Rage Gyarados" ChainedSIDCalc test.
    fn red_gyarados_entries() -> Vec<ChainedSidEntry> {
        vec![
            exact(Ivs::new(7, 29, 18, 14, 23, 22), Nature::Hasty, Gender::Male),
            exact(Ivs::new(22, 14, 23, 11, 4, 24), Nature::Bold, Gender::Male),
            exact(Ivs::new(24, 11, 4, 29, 9, 6), Nature::Sassy, Gender::Male),
        ]
    }

    #[test]
    fn no_entries_returns_all_candidates() {
        let result = gen4_chained_shiny_sids(ChainedSidOpts {
            tid: 12345,
            species: Species::Gyarados,
            entries: vec![],
        });
        assert_eq!(result.len(), SID_CANDIDATE_COUNT);
    }

    #[test]
    fn finds_red_gyarados_sid() {
        let result = gen4_chained_shiny_sids(ChainedSidOpts {
            tid: 12345,
            species: Species::Gyarados,
            entries: red_gyarados_entries(),
        });
        assert_eq!(result, vec![54320]);
    }

    #[test]
    fn each_entry_narrows_results() {
        let entries = red_gyarados_entries();
        let counts: Vec<usize> = (1..=entries.len())
            .map(|count| {
                gen4_chained_shiny_sids(ChainedSidOpts {
                    tid: 12345,
                    species: Species::Gyarados,
                    entries: entries[..count].to_vec(),
                })
                .len()
            })
            .collect();
        assert!(counts.windows(2).all(|pair| pair[0] > pair[1]));
        assert!(counts[0] < SID_CANDIDATE_COUNT);
    }

    #[test]
    fn iv_ranges_keep_the_real_sid() {
        let mut entries = red_gyarados_entries();
        entries[0].ivs = possible(
            Ivs::new(6, 28, 18, 14, 22, 22),
            Ivs::new(8, 29, 19, 15, 23, 23),
        );
        let result = gen4_chained_shiny_sids(ChainedSidOpts {
            tid: 12345,
            species: Species::Gyarados,
            entries,
        });
        assert!(result.contains(&54320));
    }

    #[test]
    fn wrong_gender_removes_the_real_sid() {
        let mut entries = red_gyarados_entries();
        entries[0].gender = Gender::Female;
        let result = gen4_chained_shiny_sids(ChainedSidOpts {
            tid: 12345,
            species: Species::Gyarados,
            entries,
        });
        assert!(!result.contains(&54320));
    }
}
