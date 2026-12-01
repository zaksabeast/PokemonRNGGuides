use super::game_logic::{DpptLogic, GameSpecificLogic};
use crate::rng::{GetRand, Rng, lcrng::Pokerng};

pub trait LevelCalculator<R: Rng + GetRand<u16>> {
    fn calc_level(rng: &mut R, min: u8, max: u8, pressure: bool) -> u8;
}

pub struct SetLevel;

impl<R: Rng + GetRand<u16>> LevelCalculator<R> for SetLevel {
    fn calc_level(_rng: &mut R, min: u8, _max: u8, _pressure: bool) -> u8 {
        min
    }
}

pub struct HoneyLevel;

impl LevelCalculator<Pokerng> for HoneyLevel {
    fn calc_level(rng: &mut Pokerng, min: u8, max: u8, pressure: bool) -> u8 {
        let range = max - min + 1;
        let rand = DpptLogic::max(rng.rand(), range as u16) as u8;

        if pressure && DpptLogic::max(rng.rand(), 2) != 0 {
            return max;
        }

        min + rand
    }
}
