use serde::{Deserialize, Serialize};
use std::ops::{Add, Sub};
use tsify::Tsify;

const FX32_SHIFT: u32 = 12;
const FX32_HALF: i64 = 1 << (FX32_SHIFT - 1);

const NORMALIZE_NUMERATOR: i64 = 1 << 56;
const NORMALIZE_RESULT_SHIFT: u32 = 13;
const NORMALIZE_ROUNDING: i32 = 1 << (NORMALIZE_RESULT_SHIFT - 1);

/// A 2D vector of DS fixed-point numbers with 12 fractional bits, so 4096 is 1.0.
/// The math matches the NitroSDK `VEC_` routines bit for bit, with z always 0.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq, Tsify, Serialize, Deserialize)]
#[tsify(into_wasm_abi, from_wasm_abi)]
pub struct VecFx32 {
    pub x: i32,
    pub y: i32,
}

impl Add for VecFx32 {
    type Output = Self;

    fn add(self, other: Self) -> Self {
        Self {
            x: self.x.wrapping_add(other.x),
            y: self.y.wrapping_add(other.y),
        }
    }
}

impl Sub for VecFx32 {
    type Output = Self;

    fn sub(self, other: Self) -> Self {
        Self {
            x: self.x.wrapping_sub(other.x),
            y: self.y.wrapping_sub(other.y),
        }
    }
}

impl VecFx32 {
    pub const fn from_whole_numbers(x: i32, y: i32) -> Self {
        Self {
            x: fx32_from_whole_number(x),
            y: fx32_from_whole_number(y),
        }
    }

    /// `scale * self + addend`, with the product truncated rather than rounded.
    pub fn mult_add(self, scale: i32, addend: Self) -> Self {
        Self {
            x: addend.x.wrapping_add(truncated_product(scale, self.x)),
            y: addend.y.wrapping_add(truncated_product(scale, self.y)),
        }
    }

    pub fn dot(self, other: Self) -> i32 {
        let sum = (i64::from(self.x) * i64::from(other.x))
            .wrapping_add(i64::from(self.y) * i64::from(other.y));

        (sum.wrapping_add(FX32_HALF) >> FX32_SHIFT) as i32
    }

    pub fn magnitude(self) -> i32 {
        let root = hardware_sqrt(self.squared_length().wrapping_mul(4)) as i32;

        root.wrapping_add(1) >> 1
    }

    /// A zero vector stays zero.
    pub fn normalized(self) -> Self {
        let squared_length = self.squared_length();
        if squared_length == 0 {
            return Self::default();
        }

        let root = i64::from(hardware_sqrt(squared_length.wrapping_mul(4)));
        let scale = root.wrapping_mul(NORMALIZE_NUMERATOR.wrapping_div(squared_length));

        Self {
            x: normalized_component(scale, self.x),
            y: normalized_component(scale, self.y),
        }
    }

    fn squared_length(self) -> i64 {
        (i64::from(self.x) * i64::from(self.x)).wrapping_add(i64::from(self.y) * i64::from(self.y))
    }
}

pub const fn fx32_from_whole_number(value: i32) -> i32 {
    value << FX32_SHIFT
}

/// Rounds the product to nearest, where `VecFx32::mult_add` truncates.
pub fn fx_mul(left: i32, right: i32) -> i32 {
    let product = i64::from(left) * i64::from(right);

    (product.wrapping_add(FX32_HALF) >> FX32_SHIFT) as i32
}

/// C's `/` on two `fx32` values: a truncated integer quotient, not a fixed-point one.
/// The game's division routine returns the numerator when dividing by zero.
pub fn c_divide(numerator: i32, divisor: i32) -> i32 {
    if divisor == 0 {
        return numerator;
    }

    numerator.wrapping_div(divisor)
}

fn truncated_product(scale: i32, component: i32) -> i32 {
    ((i64::from(scale) * i64::from(component)) >> FX32_SHIFT) as i32
}

fn normalized_component(scale: i64, component: i32) -> i32 {
    let high_word = (scale.wrapping_mul(i64::from(component)) >> 32) as i32;

    high_word.wrapping_add(NORMALIZE_ROUNDING) >> NORMALIZE_RESULT_SHIFT
}

fn hardware_sqrt(radicand: i64) -> u32 {
    (radicand as u64).isqrt() as u32
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::assert_list_eq;

    #[test]
    fn add_and_sub() {
        let left = VecFx32 { x: 4096, y: -8192 };
        let right = VecFx32 { x: 1024, y: 2048 };

        let result = [left + right, left - right];

        let expected = [
            VecFx32 { x: 5120, y: -6144 },
            VecFx32 { x: 3072, y: -10240 },
        ];

        assert_list_eq!(result, expected);
    }

    #[test]
    fn mult_add() {
        let result = [
            VecFx32 { x: 256, y: -256 }.mult_add(
                0x10000,
                VecFx32 {
                    x: 0x30000,
                    y: 0x2c000,
                },
            ),
            VecFx32 { x: -5, y: 5 }.mult_add(3, VecFx32::default()),
        ];

        let expected = [
            VecFx32 {
                x: 0x31000,
                y: 0x2b000,
            },
            VecFx32 { x: -1, y: 0 },
        ];

        assert_list_eq!(result, expected);
    }

    #[test]
    fn dot() {
        let result = VecFx32 { x: 4096, y: 8192 }.dot(VecFx32 { x: 2048, y: -4096 });

        assert_eq!(result, -6144);
    }

    #[test]
    fn magnitude() {
        let vectors = [
            VecFx32 { x: 0, y: 0 },
            VecFx32 { x: 12288, y: 16384 },
            VecFx32 { x: 4096, y: 4096 },
        ];

        let result: Vec<i32> = vectors.into_iter().map(VecFx32::magnitude).collect();

        assert_list_eq!(result, [0, 20480, 5793]);
    }

    #[test]
    fn normalized() {
        let vectors = [
            VecFx32 { x: 0, y: 0 },
            VecFx32 { x: 4096, y: 0 },
            VecFx32 { x: -4096, y: 0 },
            VecFx32 { x: 0, y: 20480 },
            VecFx32 { x: 12288, y: 16384 },
            VecFx32 { x: 4096, y: -4096 },
        ];

        let result: Vec<VecFx32> = vectors.into_iter().map(VecFx32::normalized).collect();

        let expected = [
            VecFx32 { x: 0, y: 0 },
            VecFx32 { x: 4096, y: 0 },
            VecFx32 { x: -4096, y: 0 },
            VecFx32 { x: 0, y: 4096 },
            VecFx32 { x: 2458, y: 3277 },
            VecFx32 { x: 2896, y: -2896 },
        ];

        assert_list_eq!(result, expected);
    }

    #[test]
    fn fx_mul_rounds_to_nearest() {
        let result = [fx_mul(4096, 410), fx_mul(-2896, 410)];

        assert_list_eq!(result, [410, -290]);
    }

    #[test]
    fn c_divide_truncates() {
        let result = [
            c_divide(-15, 4),
            c_divide(15, -4),
            c_divide(7, 0),
            c_divide(-7, 0),
            c_divide(i32::MIN, -1),
        ];

        assert_list_eq!(result, [-3, -3, 7, -7, i32::MIN]);
    }
}
