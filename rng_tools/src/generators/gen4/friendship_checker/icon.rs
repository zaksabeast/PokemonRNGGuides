use crate::{Species, VecFx32};
use serde::{Deserialize, Serialize};
use tsify::Tsify;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Tsify, Serialize, Deserialize)]
#[tsify(into_wasm_abi, from_wasm_abi)]
pub enum Facing {
    Left,
    Right,
}

impl Facing {
    pub fn new(facing_kind: FacingKind, velocity: VecFx32) -> Self {
        match facing_kind {
            FacingKind::AlwaysLeft => Facing::Left,
            FacingKind::Turns if velocity.x > 0 => Facing::Right,
            FacingKind::Turns => Facing::Left,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Tsify, Serialize, Deserialize)]
#[tsify(into_wasm_abi, from_wasm_abi)]
pub enum FacingKind {
    Turns,
    AlwaysLeft,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Tsify, Serialize, Deserialize)]
#[tsify(into_wasm_abi, from_wasm_abi)]
pub struct IconState {
    pub position: VecFx32,
    pub velocity: VecFx32,
    pub facing: Facing,
}

/// The species with `flip_sprite` set in the game's species data never turn their icon.
pub fn facing_kind(species: Species) -> FacingKind {
    match species {
        Species::Poliwag
        | Species::Poliwhirl
        | Species::Poliwrath
        | Species::Politoed
        | Species::Machoke
        | Species::Kingler
        | Species::Staryu
        | Species::Electabuzz
        | Species::Elekid
        | Species::Magby
        | Species::Igglybuff
        | Species::Croconaw
        | Species::Unown
        | Species::Teddiursa
        | Species::Sneasel
        | Species::Roselia
        | Species::Budew
        | Species::Roserade
        | Species::Zangoose
        | Species::Seviper
        | Species::Spinda
        | Species::Absol
        | Species::Torterra
        | Species::Chimchar
        | Species::Monferno
        | Species::Magmortar
        | Species::Togekiss
        | Species::Shaymin_Sky => FacingKind::AlwaysLeft,
        _ => FacingKind::Turns,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::assert_list_eq;

    #[test]
    fn facing_kinds() {
        let species = [
            Species::Poliwag,
            Species::Politoed,
            Species::Unown,
            Species::Torterra,
            Species::Togekiss,
            Species::Shaymin_Sky,
            Species::Shaymin_Land,
            Species::Bulbasaur,
            Species::Turtwig,
            Species::Starly,
        ];

        let result: Vec<FacingKind> = species.into_iter().map(facing_kind).collect();

        let expected = [
            FacingKind::AlwaysLeft,
            FacingKind::AlwaysLeft,
            FacingKind::AlwaysLeft,
            FacingKind::AlwaysLeft,
            FacingKind::AlwaysLeft,
            FacingKind::AlwaysLeft,
            FacingKind::Turns,
            FacingKind::Turns,
            FacingKind::Turns,
            FacingKind::Turns,
        ];

        assert_list_eq!(result, expected);
    }
}
