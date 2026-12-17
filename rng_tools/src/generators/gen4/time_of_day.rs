use serde::{Deserialize, Serialize};
use tsify::Tsify;
use wasm_bindgen::prelude::*;

const MORNING_START_HOUR: u32 = 4;
const DAY_START_HOUR: u32 = 10;
const NIGHT_START_HOUR: u32 = 20;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Tsify, Serialize, Deserialize)]
#[tsify(into_wasm_abi, from_wasm_abi)]
pub enum TimeOfDay {
    Morning,
    Day,
    Night,
}

impl TimeOfDay {
    pub fn from_hour(hour: u32) -> Self {
        match hour {
            MORNING_START_HOUR..DAY_START_HOUR => Self::Morning,
            DAY_START_HOUR..NIGHT_START_HOUR => Self::Day,
            _ => Self::Night,
        }
    }
}

#[wasm_bindgen]
pub fn get_time_of_day(hour: u32) -> TimeOfDay {
    TimeOfDay::from_hour(hour)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::assert_list_eq;

    #[test]
    fn time_of_day_for_every_hour() {
        let results = (0..24).map(TimeOfDay::from_hour).collect::<Vec<_>>();

        let expected = [
            TimeOfDay::Night,
            TimeOfDay::Night,
            TimeOfDay::Night,
            TimeOfDay::Night,
            TimeOfDay::Morning,
            TimeOfDay::Morning,
            TimeOfDay::Morning,
            TimeOfDay::Morning,
            TimeOfDay::Morning,
            TimeOfDay::Morning,
            TimeOfDay::Day,
            TimeOfDay::Day,
            TimeOfDay::Day,
            TimeOfDay::Day,
            TimeOfDay::Day,
            TimeOfDay::Day,
            TimeOfDay::Day,
            TimeOfDay::Day,
            TimeOfDay::Day,
            TimeOfDay::Day,
            TimeOfDay::Night,
            TimeOfDay::Night,
            TimeOfDay::Night,
            TimeOfDay::Night,
        ];

        assert_list_eq!(results, expected);
    }
}
