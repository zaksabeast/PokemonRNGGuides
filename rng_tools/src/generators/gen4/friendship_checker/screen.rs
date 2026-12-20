use super::{Facing, FacingKind, IconState};
use crate::rng::Rng;
use crate::rng::mt::MT;
use crate::{VecFx32, c_divide, fx32_from_whole_number};

const VELOCITY_RAND_RANGE: u32 = 64;
const VELOCITY_RAND_OFFSET: i32 = 32;

const TIME_STEPS_PER_FRAME: i32 = 16;
const FRAME_TIME: i32 = fx32_from_whole_number(TIME_STEPS_PER_FRAME);

const LEFT_EDGE: i32 = fx32_from_whole_number(-10);
const RIGHT_EDGE: i32 = fx32_from_whole_number(217);
const TOP_EDGE: i32 = fx32_from_whole_number(-22);
const BOTTOM_EDGE: i32 = fx32_from_whole_number(183);

const ICON_DIAMETER: i32 = fx32_from_whole_number(32);
const COLLISION_COOLDOWN_FRAMES: u8 = 20;

const MAX_WANDER_SPEED: i32 = 768;
const WANDER_SLOWDOWN_PERCENT: i32 = 96;

const INITIAL_POSITIONS: [VecFx32; 6] = [
    VecFx32::from_whole_numbers(48, 44),
    VecFx32::from_whole_numbers(176, 44),
    VecFx32::from_whole_numbers(48, 92),
    VecFx32::from_whole_numbers(176, 92),
    VecFx32::from_whole_numbers(48, 140),
    VecFx32::from_whole_numbers(176, 140),
];

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Axis {
    X,
    Y,
}

impl Axis {
    fn component(self, vector: VecFx32) -> i32 {
        match self {
            Axis::X => vector.x,
            Axis::Y => vector.y,
        }
    }

    fn crossed_edge(self, position: i32) -> Option<i32> {
        let (low_edge, high_edge) = match self {
            Axis::X => (LEFT_EDGE, RIGHT_EDGE),
            Axis::Y => (TOP_EDGE, BOTTOM_EDGE),
        };

        match position {
            position if position < low_edge => Some(low_edge),
            position if position > high_edge => Some(high_edge),
            _ => None,
        }
    }

    fn reflected(self, velocity: VecFx32) -> VecFx32 {
        match self {
            Axis::X => VecFx32 {
                x: velocity.x.wrapping_neg(),
                y: velocity.y,
            },
            Axis::Y => VecFx32 {
                x: velocity.x,
                y: velocity.y.wrapping_neg(),
            },
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Collision {
    None,
    Edge {
        slot: usize,
        axis: Axis,
    },
    Icons {
        first_slot: usize,
        second_slot: usize,
    },
}

struct EarliestCollision {
    collision: Collision,
    time: i32,
}

impl EarliestCollision {
    fn keep_earlier(&mut self, collision: Collision, time: i32) {
        if time < self.time {
            self.collision = collision;
            self.time = time;
        }
    }
}

/// The Friendship Checker's party icons, one per non-egg party slot in order, with nobody touching the screen.
/// Slots past the sixth are ignored.
pub struct FriendshipCheckerScreen {
    facing_kinds: Vec<FacingKind>,
    icons: Vec<IconState>,
    collision_cooldown_frames: Vec<u8>,
    planned_positions: Vec<VecFx32>,
}

impl FriendshipCheckerScreen {
    pub fn new(facing_kinds: Vec<FacingKind>) -> Self {
        let icon_count = facing_kinds.len().min(INITIAL_POSITIONS.len());

        Self {
            facing_kinds,
            icons: Vec::with_capacity(icon_count),
            collision_cooldown_frames: Vec::with_capacity(icon_count),
            planned_positions: Vec::with_capacity(icon_count),
        }
    }

    pub fn icons(&self) -> &[IconState] {
        &self.icons
    }

    /// Replaces the icons with the ones the app sets up when it opens, taking 2 MT values per icon.
    pub fn open(&mut self, rng: &mut MT) {
        self.icons.clear();

        for (&facing_kind, &position) in self.facing_kinds.iter().zip(INITIAL_POSITIONS.iter()) {
            self.icons.push(opened_icon(rng, facing_kind, position));
        }

        self.collision_cooldown_frames.clear();
        self.collision_cooldown_frames.resize(self.icons.len(), 0);
    }

    pub fn advance_frame(&mut self) {
        self.limit_wander_speeds();
        self.move_icons();
        self.update_facings();
    }

    fn limit_wander_speeds(&mut self) {
        let cooldowns = self.collision_cooldown_frames.iter_mut();

        for (icon, cooldown_frames) in self.icons.iter_mut().zip(cooldowns) {
            if *cooldown_frames > 0 {
                *cooldown_frames -= 1;
                continue;
            }

            icon.velocity = limited_wander_velocity(icon.velocity);
        }
    }

    fn move_icons(&mut self) {
        let mut remaining_time = FRAME_TIME;

        loop {
            let earliest = self.earliest_collision(remaining_time);
            if earliest.time <= 0 {
                return;
            }

            self.advance_positions(earliest.time);
            self.resolve(earliest.collision);
            remaining_time = remaining_time.wrapping_sub(earliest.time);

            if earliest.collision == Collision::None {
                return;
            }
        }
    }

    fn earliest_collision(&mut self, time: i32) -> EarliestCollision {
        self.plan_positions(time);

        let mut earliest = EarliestCollision {
            collision: Collision::None,
            time,
        };

        for slot in 0..self.icons.len() {
            self.keep_earlier_edge_collision(slot, Axis::X, &mut earliest);
            self.keep_earlier_edge_collision(slot, Axis::Y, &mut earliest);
        }

        for (first_slot, second_slot) in slot_pairs(self.icons.len()) {
            self.keep_earlier_icon_collision(first_slot, second_slot, &mut earliest);
        }

        earliest
    }

    fn plan_positions(&mut self, time: i32) {
        self.planned_positions.clear();

        let planned_positions = self
            .icons
            .iter()
            .map(|icon| icon.velocity.mult_add(time, icon.position));

        self.planned_positions.extend(planned_positions);
    }

    fn keep_earlier_edge_collision(
        &self,
        slot: usize,
        axis: Axis,
        earliest: &mut EarliestCollision,
    ) {
        let planned = axis.component(self.planned_positions[slot]);
        let velocity = axis.component(self.icons[slot].velocity);
        let Some(edge) = axis.crossed_edge(planned) else {
            return;
        };

        if velocity == 0 {
            return;
        }

        let time = edge_time(earliest.time, planned, velocity, edge);
        earliest.keep_earlier(Collision::Edge { slot, axis }, time);
    }

    fn keep_earlier_icon_collision(
        &self,
        first_slot: usize,
        second_slot: usize,
        earliest: &mut EarliestCollision,
    ) {
        let displacement = self.planned_positions[first_slot] - self.planned_positions[second_slot];
        let distance = displacement.magnitude();
        if distance >= ICON_DIAMETER {
            return;
        }

        let collision_angle = displacement.normalized();
        let relative_velocity = self.icons[first_slot].velocity - self.icons[second_slot].velocity;
        let closing_speed = relative_velocity.dot(collision_angle);
        let overlap = ICON_DIAMETER - distance;
        let time = earliest
            .time
            .wrapping_sub(c_divide(overlap, closing_speed.wrapping_neg()));

        let collision = Collision::Icons {
            first_slot,
            second_slot,
        };

        earliest.keep_earlier(collision, time);
    }

    fn advance_positions(&mut self, time: i32) {
        for icon in self.icons.iter_mut() {
            icon.position = icon.velocity.mult_add(time, icon.position);
        }
    }

    fn resolve(&mut self, collision: Collision) {
        match collision {
            Collision::None => {}
            Collision::Edge { slot, axis } => {
                self.icons[slot].velocity = axis.reflected(self.icons[slot].velocity);
            }
            Collision::Icons {
                first_slot,
                second_slot,
            } => self.bounce_icons(first_slot, second_slot),
        }
    }

    fn bounce_icons(&mut self, first_slot: usize, second_slot: usize) {
        let first = self.icons[first_slot];
        let second = self.icons[second_slot];
        let collision_angle = (first.position - second.position).normalized();
        let closing_speed = (first.velocity - second.velocity).dot(collision_angle);

        self.icons[first_slot].velocity =
            collision_angle.mult_add(closing_speed.wrapping_neg(), first.velocity);

        self.icons[second_slot].velocity = collision_angle.mult_add(closing_speed, second.velocity);

        self.collision_cooldown_frames[first_slot] = COLLISION_COOLDOWN_FRAMES;
        self.collision_cooldown_frames[second_slot] = COLLISION_COOLDOWN_FRAMES;
    }

    fn update_facings(&mut self) {
        for (icon, &facing_kind) in self.icons.iter_mut().zip(self.facing_kinds.iter()) {
            icon.facing = Facing::new(facing_kind, icon.velocity);
        }
    }
}

fn slot_pairs(icon_count: usize) -> impl Iterator<Item = (usize, usize)> {
    (0..icon_count)
        .flat_map(|second_slot| (0..second_slot).map(move |first_slot| (first_slot, second_slot)))
}

/// The game subtracts a quotient of two `fx32` values, a plain count rather than a time,
/// so an icon reaches the edge nearly a whole step late.
fn edge_time(time: i32, planned_component: i32, velocity_component: i32, edge: i32) -> i32 {
    let overshoot = planned_component.wrapping_sub(edge);

    time.wrapping_sub(c_divide(overshoot, velocity_component))
}

fn limited_wander_velocity(velocity: VecFx32) -> VecFx32 {
    let speed = velocity.magnitude();
    if speed <= MAX_WANDER_SPEED {
        return velocity;
    }

    let slowed_speed = c_divide(speed.wrapping_mul(WANDER_SLOWDOWN_PERCENT), 100);

    velocity
        .normalized()
        .mult_add(slowed_speed, VecFx32::default())
}

fn opened_icon(rng: &mut MT, facing_kind: FacingKind, position: VecFx32) -> IconState {
    let velocity = random_velocity(rng);

    IconState {
        position,
        velocity,
        facing: Facing::new(facing_kind, velocity),
    }
}

fn random_velocity(rng: &mut MT) -> VecFx32 {
    let x = velocity_component(rng.rand::<u32>());
    let y = velocity_component(rng.rand::<u32>());
    let direction = VecFx32 { x, y }.normalized();

    VecFx32 {
        x: direction.x / TIME_STEPS_PER_FRAME,
        y: direction.y / TIME_STEPS_PER_FRAME,
    }
}

fn velocity_component(rand: u32) -> i32 {
    let offset_rand = (rand % VELOCITY_RAND_RANGE) as i32 - VELOCITY_RAND_OFFSET;

    fx32_from_whole_number(offset_rand)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::assert_list_eq;

    const SEED: u32 = 5489;

    fn screen_with_turning_icons(
        icons: Vec<IconState>,
        collision_cooldown_frames: Vec<u8>,
    ) -> FriendshipCheckerScreen {
        let mut screen = FriendshipCheckerScreen::new(vec![FacingKind::Turns; icons.len()]);
        screen.icons = icons;
        screen.collision_cooldown_frames = collision_cooldown_frames;

        screen
    }

    fn moving_icon(x: i32, y: i32, velocity_x: i32, facing: Facing) -> IconState {
        IconState {
            position: VecFx32 { x, y },
            velocity: VecFx32 {
                x: velocity_x,
                y: 0,
            },
            facing,
        }
    }

    #[test]
    fn first_frame_after_open() {
        let mut screen = FriendshipCheckerScreen::new(vec![
            FacingKind::Turns,
            FacingKind::AlwaysLeft,
            FacingKind::Turns,
        ]);
        let mut rng = MT::new(SEED);
        screen.open(&mut rng);

        screen.advance_frame();

        let expected = [
            IconState {
                position: VecFx32 {
                    x: 195888,
                    y: 184240,
                },
                velocity: VecFx32 { x: -45, y: 251 },
                facing: Facing::Left,
            },
            IconState {
                position: VecFx32 {
                    x: 722896,
                    y: 183792,
                },
                velocity: VecFx32 { x: 125, y: 223 },
                facing: Facing::Left,
            },
            IconState {
                position: VecFx32 {
                    x: 200688,
                    y: 376496,
                },
                velocity: VecFx32 { x: 255, y: -21 },
                facing: Facing::Right,
            },
        ];

        assert_list_eq!(screen.icons().to_vec(), expected);
        assert_list_eq!(screen.collision_cooldown_frames, [0, 0, 0]);
    }

    #[test]
    fn left_edge_bounce() {
        let mut screen = screen_with_turning_icons(
            vec![moving_icon(-40860, 409600, -256, Facing::Left)],
            vec![0],
        );

        screen.advance_frame();

        let expected = [moving_icon(-44956, 409600, 256, Facing::Right)];

        assert_list_eq!(screen.icons().to_vec(), expected);
    }

    #[test]
    fn head_on_icon_collision() {
        let mut screen = screen_with_turning_icons(
            vec![
                moving_icon(409600, 409600, 256, Facing::Right),
                moving_icon(544768, 409600, -256, Facing::Left),
            ],
            vec![0, 0],
        );

        screen.advance_frame();

        let expected = [
            moving_icon(413694, 409600, -256, Facing::Left),
            moving_icon(540672, 409600, 256, Facing::Right),
        ];

        assert_list_eq!(screen.icons().to_vec(), expected);
        assert_list_eq!(screen.collision_cooldown_frames, [20, 20]);
    }

    #[test]
    fn wander_speed_limit() {
        let mut screen = screen_with_turning_icons(
            vec![moving_icon(409600, 409600, 1000, Facing::Right)],
            vec![0],
        );

        screen.advance_frame();

        let expected = [moving_icon(424960, 409600, 960, Facing::Right)];

        assert_list_eq!(screen.icons().to_vec(), expected);
    }

    #[test]
    fn collision_cooldown_skips_speed_limit() {
        let mut screen = screen_with_turning_icons(
            vec![moving_icon(409600, 409600, 1000, Facing::Right)],
            vec![5],
        );

        screen.advance_frame();

        let expected = [moving_icon(425600, 409600, 1000, Facing::Right)];

        assert_list_eq!(screen.icons().to_vec(), expected);
        assert_list_eq!(screen.collision_cooldown_frames, [4]);
    }

    #[test]
    fn open() {
        let mut screen = FriendshipCheckerScreen::new(vec![
            FacingKind::Turns,
            FacingKind::AlwaysLeft,
            FacingKind::Turns,
        ]);
        let mut rng = MT::new(SEED);

        screen.open(&mut rng);

        let expected = [
            IconState {
                position: VecFx32 {
                    x: 196608,
                    y: 180224,
                },
                velocity: VecFx32 { x: -45, y: 251 },
                facing: Facing::Left,
            },
            IconState {
                position: VecFx32 {
                    x: 720896,
                    y: 180224,
                },
                velocity: VecFx32 { x: 125, y: 223 },
                facing: Facing::Left,
            },
            IconState {
                position: VecFx32 {
                    x: 196608,
                    y: 376832,
                },
                velocity: VecFx32 { x: 255, y: -21 },
                facing: Facing::Right,
            },
        ];

        assert_list_eq!(screen.icons().to_vec(), expected);
    }

    #[test]
    fn open_from_later_advance() {
        let mut screen = FriendshipCheckerScreen::new(vec![FacingKind::Turns]);
        let mut rng = MT::new(SEED);
        rng.advance(2);

        screen.open(&mut rng);

        let expected = [IconState {
            position: VecFx32 {
                x: 196608,
                y: 180224,
            },
            velocity: VecFx32 { x: 125, y: 223 },
            facing: Facing::Right,
        }];

        assert_list_eq!(screen.icons().to_vec(), expected);
    }

    #[test]
    fn reopen_replaces_icons() {
        let mut screen = FriendshipCheckerScreen::new(vec![FacingKind::Turns]);
        let mut rng = MT::new(SEED);

        screen.open(&mut rng);
        screen.open(&mut rng);

        let expected = [IconState {
            position: VecFx32 {
                x: 196608,
                y: 180224,
            },
            velocity: VecFx32 { x: 125, y: 223 },
            facing: Facing::Right,
        }];

        assert_list_eq!(screen.icons().to_vec(), expected);
    }
}
