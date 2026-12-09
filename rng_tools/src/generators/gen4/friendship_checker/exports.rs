use super::{FriendshipCheckerScreen, IconObservation, IconState, facing_kind};
use crate::Species;
use crate::rng::Rng;
use crate::rng::mt::MT;
use serde::{Deserialize, Serialize};
use tsify::Tsify;
use wasm_bindgen::prelude::*;

/// Each open after the first continues from the MT values the previous open left.
#[derive(Debug, Clone, PartialEq, Eq, Tsify, Serialize, Deserialize)]
#[tsify(into_wasm_abi, from_wasm_abi)]
pub struct FriendshipCheckerFilterOpts {
    pub seeds: Vec<u32>,
    pub mt_advance: usize,
    pub non_egg_party: Vec<Species>,
    pub observations_by_open: Vec<Vec<IconObservation>>,
}

#[derive(Debug, Clone, PartialEq, Eq, Tsify, Serialize, Deserialize)]
#[tsify(into_wasm_abi, from_wasm_abi)]
pub struct FriendshipCheckerAnimationsOpts {
    pub seeds: Vec<u32>,
    pub mt_advance: usize,
    pub non_egg_party: Vec<Species>,
    pub open_count: u32,
    pub frame_count: u32,
}

#[derive(Debug, Clone, PartialEq, Eq, Tsify, Serialize, Deserialize)]
#[tsify(into_wasm_abi, from_wasm_abi)]
pub struct FriendshipCheckerFrame {
    pub icons: Vec<IconState>,
}

/// Frame 0 is the screen the moment the app opens.
#[derive(Debug, Clone, PartialEq, Eq, Tsify, Serialize, Deserialize)]
#[tsify(into_wasm_abi, from_wasm_abi)]
pub struct FriendshipCheckerOpen {
    pub frames: Vec<FriendshipCheckerFrame>,
}

#[derive(Debug, Clone, PartialEq, Eq, Tsify, Serialize, Deserialize)]
#[tsify(into_wasm_abi, from_wasm_abi)]
pub struct FriendshipCheckerAnimation {
    pub seed: u32,
    pub opens: Vec<FriendshipCheckerOpen>,
}

#[wasm_bindgen]
pub fn friendship_checker_filter_seeds(opts: FriendshipCheckerFilterOpts) -> Vec<u32> {
    let mut screen = party_screen(&opts.non_egg_party);

    opts.seeds
        .iter()
        .copied()
        .filter(|&seed| {
            let mut rng = advanced_rng(seed, opts.mt_advance);

            opts.observations_by_open
                .iter()
                .all(|observations| matches_reopened_app(&mut screen, &mut rng, observations))
        })
        .collect()
}

#[wasm_bindgen]
pub fn friendship_checker_animations(
    opts: FriendshipCheckerAnimationsOpts,
) -> Vec<FriendshipCheckerAnimation> {
    let mut screen = party_screen(&opts.non_egg_party);

    opts.seeds
        .iter()
        .map(|&seed| {
            let mut rng = advanced_rng(seed, opts.mt_advance);
            let opens = (0..opts.open_count)
                .map(|_| animate_open(&mut screen, &mut rng, opts.frame_count))
                .collect();

            FriendshipCheckerAnimation { seed, opens }
        })
        .collect()
}

fn party_screen(non_egg_party: &[Species]) -> FriendshipCheckerScreen {
    let facing_kinds = non_egg_party.iter().copied().map(facing_kind).collect();

    FriendshipCheckerScreen::new(facing_kinds)
}

fn advanced_rng(seed: u32, mt_advance: usize) -> MT {
    let mut rng = MT::new(seed);
    rng.advance(mt_advance);

    rng
}

fn matches_reopened_app(
    screen: &mut FriendshipCheckerScreen,
    rng: &mut MT,
    observations: &[IconObservation],
) -> bool {
    screen.open(rng);

    matches_observations(screen.icons(), observations)
}

fn animate_open(
    screen: &mut FriendshipCheckerScreen,
    rng: &mut MT,
    frame_count: u32,
) -> FriendshipCheckerOpen {
    screen.open(rng);

    FriendshipCheckerOpen {
        frames: animation_frames(screen, frame_count),
    }
}

fn animation_frames(
    screen: &mut FriendshipCheckerScreen,
    frame_count: u32,
) -> Vec<FriendshipCheckerFrame> {
    let mut frames = Vec::with_capacity(frame_count as usize);

    for _ in 0..frame_count {
        frames.push(FriendshipCheckerFrame {
            icons: screen.icons().to_vec(),
        });

        screen.advance_frame();
    }

    frames
}

fn matches_observations(icons: &[IconState], observations: &[IconObservation]) -> bool {
    icons.len() == observations.len()
        && icons
            .iter()
            .zip(observations)
            .all(|(icon, observation)| observation.matches_icon(icon))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::generators::gen4::friendship_checker::{Facing, VerticalHeading};
    use crate::{VecFx32, assert_list_eq};

    const SEED: u32 = 5489;

    fn non_egg_party() -> Vec<Species> {
        vec![Species::Bulbasaur, Species::Poliwag, Species::Pikachu]
    }

    fn observation(facing: Facing, vertical_heading: VerticalHeading) -> IconObservation {
        IconObservation {
            facing,
            vertical_heading,
        }
    }

    fn icon(x: i32, y: i32, velocity_x: i32, velocity_y: i32, facing: Facing) -> IconState {
        IconState {
            position: VecFx32 { x, y },
            velocity: VecFx32 {
                x: velocity_x,
                y: velocity_y,
            },
            facing,
        }
    }

    #[test]
    fn animations_from_open() {
        let opts = FriendshipCheckerAnimationsOpts {
            seeds: vec![SEED],
            mt_advance: 0,
            non_egg_party: non_egg_party(),
            open_count: 1,
            frame_count: 2,
        };

        let result = friendship_checker_animations(opts);

        let expected = [FriendshipCheckerAnimation {
            seed: SEED,
            opens: vec![FriendshipCheckerOpen {
                frames: vec![
                    FriendshipCheckerFrame {
                        icons: vec![
                            icon(196608, 180224, -45, 251, Facing::Left),
                            icon(720896, 180224, 125, 223, Facing::Left),
                            icon(196608, 376832, 255, -21, Facing::Right),
                        ],
                    },
                    FriendshipCheckerFrame {
                        icons: vec![
                            icon(195888, 184240, -45, 251, Facing::Left),
                            icon(722896, 183792, 125, 223, Facing::Left),
                            icon(200688, 376496, 255, -21, Facing::Right),
                        ],
                    },
                ],
            }],
        }];

        assert_list_eq!(result, expected);
    }

    #[test]
    fn animations_from_reopening() {
        let opts = FriendshipCheckerAnimationsOpts {
            seeds: vec![SEED],
            mt_advance: 0,
            non_egg_party: vec![Species::Bulbasaur],
            open_count: 2,
            frame_count: 1,
        };

        let result = friendship_checker_animations(opts);

        let expected = [FriendshipCheckerAnimation {
            seed: SEED,
            opens: vec![
                FriendshipCheckerOpen {
                    frames: vec![FriendshipCheckerFrame {
                        icons: vec![icon(196608, 180224, -45, 251, Facing::Left)],
                    }],
                },
                FriendshipCheckerOpen {
                    frames: vec![FriendshipCheckerFrame {
                        icons: vec![icon(196608, 180224, 125, 223, Facing::Right)],
                    }],
                },
            ],
        }];

        assert_list_eq!(result, expected);
    }

    #[test]
    fn filter_seeds_by_opened_observations() {
        let opts = FriendshipCheckerFilterOpts {
            seeds: vec![0, 1, SEED, 4357, 0xFFFF_FFFF],
            mt_advance: 0,
            non_egg_party: non_egg_party(),
            observations_by_open: vec![vec![
                observation(Facing::Left, VerticalHeading::Down),
                observation(Facing::Left, VerticalHeading::Down),
                observation(Facing::Right, VerticalHeading::Up),
            ]],
        };

        let result = friendship_checker_filter_seeds(opts);

        assert_list_eq!(result, [SEED]);
    }

    #[test]
    fn filter_seeds_needs_an_observation_per_slot() {
        let opts = FriendshipCheckerFilterOpts {
            seeds: vec![SEED],
            mt_advance: 0,
            non_egg_party: non_egg_party(),
            observations_by_open: vec![vec![
                observation(Facing::Left, VerticalHeading::Down),
                observation(Facing::Left, VerticalHeading::Down),
            ]],
        };

        let result = friendship_checker_filter_seeds(opts);

        assert_list_eq!(result, [] as [u32; 0]);
    }

    #[test]
    fn filter_seeds_rejects_one_wrong_vertical_heading() {
        let opts = FriendshipCheckerFilterOpts {
            seeds: vec![SEED],
            mt_advance: 0,
            non_egg_party: non_egg_party(),
            observations_by_open: vec![vec![
                observation(Facing::Left, VerticalHeading::Down),
                observation(Facing::Left, VerticalHeading::Down),
                observation(Facing::Right, VerticalHeading::Down),
            ]],
        };

        let result = friendship_checker_filter_seeds(opts);

        assert_list_eq!(result, [] as [u32; 0]);
    }

    #[test]
    fn filter_seeds_rejects_turned_always_left_icon() {
        let opts = FriendshipCheckerFilterOpts {
            seeds: vec![SEED],
            mt_advance: 0,
            non_egg_party: non_egg_party(),
            observations_by_open: vec![vec![
                observation(Facing::Left, VerticalHeading::Down),
                observation(Facing::Right, VerticalHeading::Down),
                observation(Facing::Right, VerticalHeading::Up),
            ]],
        };

        let result = friendship_checker_filter_seeds(opts);

        assert_list_eq!(result, [] as [u32; 0]);
    }

    #[test]
    fn filter_seeds_by_reopened_observations() {
        let opts = FriendshipCheckerFilterOpts {
            seeds: vec![SEED],
            mt_advance: 0,
            non_egg_party: vec![Species::Bulbasaur],
            observations_by_open: vec![
                vec![observation(Facing::Left, VerticalHeading::Down)],
                vec![observation(Facing::Right, VerticalHeading::Down)],
            ],
        };

        let result = friendship_checker_filter_seeds(opts);

        assert_list_eq!(result, [SEED]);
    }

    #[test]
    fn filter_seeds_rejects_wrong_reopened_observation() {
        let opts = FriendshipCheckerFilterOpts {
            seeds: vec![SEED],
            mt_advance: 0,
            non_egg_party: vec![Species::Bulbasaur],
            observations_by_open: vec![
                vec![observation(Facing::Left, VerticalHeading::Down)],
                vec![observation(Facing::Left, VerticalHeading::Down)],
            ],
        };

        let result = friendship_checker_filter_seeds(opts);

        assert_list_eq!(result, [] as [u32; 0]);
    }
}
