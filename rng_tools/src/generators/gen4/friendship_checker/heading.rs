use super::{Facing, IconState};
use crate::VecFx32;
use serde::{Deserialize, Serialize};
use tsify::Tsify;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Tsify, Serialize, Deserialize)]
#[tsify(into_wasm_abi, from_wasm_abi)]
pub enum VerticalHeading {
    Up,
    Down,
}

impl VerticalHeading {
    /// Screen space, where y grows downward. An icon moving exactly sideways matches both.
    pub fn matches_velocity(self, velocity: VecFx32) -> bool {
        velocity.y == 0 || velocity.y.signum() == self.y_sign()
    }

    fn y_sign(self) -> i32 {
        match self {
            VerticalHeading::Up => -1,
            VerticalHeading::Down => 1,
        }
    }
}

/// What a player sees of one icon the moment the app opens.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Tsify, Serialize, Deserialize)]
#[tsify(into_wasm_abi, from_wasm_abi)]
pub struct IconObservation {
    pub facing: Facing,
    pub vertical_heading: VerticalHeading,
}

impl IconObservation {
    pub fn matches_icon(self, icon: &IconState) -> bool {
        icon.facing == self.facing && self.vertical_heading.matches_velocity(icon.velocity)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::assert_list_eq;

    #[test]
    fn vertical_heading_matches_velocity() {
        let velocities = [
            VecFx32 { x: 0, y: -256 },
            VecFx32 { x: 255, y: -1 },
            VecFx32 { x: 256, y: 0 },
            VecFx32 { x: 0, y: 0 },
            VecFx32 { x: -255, y: 1 },
            VecFx32 { x: 0, y: 256 },
        ];

        let result: Vec<bool> = velocities
            .into_iter()
            .map(|velocity| VerticalHeading::Up.matches_velocity(velocity))
            .collect();

        assert_list_eq!(result, [true, true, true, true, false, false]);
    }

    #[test]
    fn observation_matches_icon() {
        let icons = [
            IconState {
                position: VecFx32::default(),
                velocity: VecFx32 { x: 181, y: -181 },
                facing: Facing::Right,
            },
            IconState {
                position: VecFx32::default(),
                velocity: VecFx32 { x: 181, y: -181 },
                facing: Facing::Left,
            },
            IconState {
                position: VecFx32::default(),
                velocity: VecFx32 { x: 181, y: 181 },
                facing: Facing::Right,
            },
        ];
        let observation = IconObservation {
            facing: Facing::Right,
            vertical_heading: VerticalHeading::Up,
        };

        let result: Vec<bool> = icons
            .iter()
            .map(|icon| observation.matches_icon(icon))
            .collect();

        assert_list_eq!(result, [true, false, false]);
    }
}
