use crate::gen4::game_logic::{DpptLogic, GameSpecificLogic};
use crate::rng::Rng;
use crate::rng::lcrng::{Pokerng, PokerngR};

const HONEY_LEVEL_COUNT: u16 = 11;
const LAST_HONEY_SLOT: u8 = HONEY_LEVEL_COUNT as u8 - 1;

pub trait EncounterStrategy {
    fn generate_encounter_slot(rng: &mut Pokerng) -> u8;
}

pub trait ReversedEncounterStrategy {
    fn generate_encounter_slot_reverse(rng: &mut PokerngR, pressure: bool) -> u8;
}

pub fn encounter_slot_from_roll(value: u16) -> u8 {
    let scaled = DpptLogic::max(value, 100);
    match scaled {
        0..=19 => 0,
        20..=39 => 1,
        40..=49 => 2,
        50..=59 => 3,
        60..=69 => 4,
        70..=79 => 5,
        80..=84 => 6,
        85..=89 => 7,
        90..=93 => 8,
        94..=97 => 9,
        98 => 10,
        _ => 11,
    }
}

pub struct StaticEncounter;

impl EncounterStrategy for StaticEncounter {
    fn generate_encounter_slot(_rng: &mut Pokerng) -> u8 {
        0
    }
}

impl ReversedEncounterStrategy for StaticEncounter {
    fn generate_encounter_slot_reverse(_rng: &mut PokerngR, _pressure: bool) -> u8 {
        0
    }
}

pub struct WildEncounter;

impl EncounterStrategy for WildEncounter {
    fn generate_encounter_slot(rng: &mut Pokerng) -> u8 {
        encounter_slot_from_roll(rng.rand::<u16>())
    }
}

impl ReversedEncounterStrategy for WildEncounter {
    fn generate_encounter_slot_reverse(rng: &mut PokerngR, _pressure: bool) -> u8 {
        encounter_slot_from_roll(rng.rand::<u16>())
    }
}

pub struct HoneyEncounter;

impl ReversedEncounterStrategy for HoneyEncounter {
    fn generate_encounter_slot_reverse(rng: &mut PokerngR, pressure: bool) -> u8 {
        let use_last_slot = pressure && DpptLogic::max(rng.rand::<u16>(), 2) != 0;
        let slot = DpptLogic::max(rng.rand::<u16>(), HONEY_LEVEL_COUNT) as u8;

        match use_last_slot {
            true => LAST_HONEY_SLOT,
            false => slot,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::gen4::calc_level::{HoneyLevel, LevelCalculator};

    #[test]
    fn honey_pressure_miss() {
        let mut rng = Pokerng::new(0xaabb);
        let level = HoneyLevel::calc_level(&mut rng, 5, 15, true);
        assert_eq!(level, 13);

        rng.rand::<u32>();
        let mut rng = rng.reverse();
        let slot = HoneyEncounter::generate_encounter_slot_reverse(&mut rng, true);
        assert_eq!(slot, 8);
        assert_eq!(rng.rand::<u32>(), 0xaabb);
    }

    #[test]
    fn honey_pressure_hit() {
        let mut rng = Pokerng::new(0);
        let level = HoneyLevel::calc_level(&mut rng, 5, 15, true);
        assert_eq!(level, 15);

        rng.rand::<u32>();
        let mut rng = rng.reverse();
        let slot = HoneyEncounter::generate_encounter_slot_reverse(&mut rng, true);
        assert_eq!(slot, 10);
        assert_eq!(rng.rand::<u32>(), 0);
    }

    #[test]
    fn honey_no_pressure() {
        let mut rng = Pokerng::new(0xaabb);
        let level = HoneyLevel::calc_level(&mut rng, 5, 15, false);
        assert_eq!(level, 13);

        rng.rand::<u32>();
        let mut rng = rng.reverse();
        let slot = HoneyEncounter::generate_encounter_slot_reverse(&mut rng, false);
        assert_eq!(slot, 8);
        assert_eq!(rng.rand::<u32>(), 0xaabb);
    }
}
