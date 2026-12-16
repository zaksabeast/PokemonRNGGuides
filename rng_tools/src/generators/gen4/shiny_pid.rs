use crate::rng::{GetRand, Rng};

/// Builds a chained shiny PID, such as a Poké Radar chain or the Red Gyarados,
/// by reading the RNG backwards from the seed that generated the IVs.
pub(crate) fn shiny_pid_rev<R: Rng + GetRand<u16>>(rng: &mut R, tsv: u16) -> u32 {
    let mut low: u16 = 0;
    for j in (3..=15).rev() {
        low |= (rng.rand::<u16>() % 2) << j;
    }
    let mut high = rng.rand::<u16>() % 8;
    low |= rng.rand::<u16>() % 8;
    high |= (low ^ tsv) & 0xfff8;
    ((high as u32) << 16) | (low as u32)
}
