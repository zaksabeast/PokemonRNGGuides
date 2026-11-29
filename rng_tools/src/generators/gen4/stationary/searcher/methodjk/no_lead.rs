use crate::gen4::LeadAbility;
use crate::gen4::game_logic::GameSpecificLogic;
use crate::gen4::stationary::generator::encounter_strategy::ReversedEncounterStrategy;
use crate::gen4::stationary::searcher::base_state::BaseStatic4State;
use crate::rng::Rng;
use crate::rng::lcrng::Pokerng;
use crate::{Ivs, Nature, Species};

struct MethodJKNoPidLeadStateIterator<Game: GameSpecificLogic, Encounter: ReversedEncounterStrategy>
{
    species: Species,
    pressure: bool,
    tid: u16,
    sid: u16,
    ivs: Ivs,
    pid: u32,
    nature_rand: u16,
    nature: Nature,

    rng: crate::rng::lcrng::PokerngR,
    full_seed: u32,
    next_rng: u16,
    next_rng_2: u16,
    finished: bool,

    _phantom_game: std::marker::PhantomData<Game>,
    _phantom_encounter: std::marker::PhantomData<Encounter>,
}

impl<Game: GameSpecificLogic, Encounter: ReversedEncounterStrategy>
    MethodJKNoPidLeadStateIterator<Game, Encounter>
{
    fn new(species: Species, tid: u16, sid: u16, ivs: Ivs, seed: u32, pressure: bool) -> Self {
        let mut rng = Pokerng::new(seed).reverse();

        let pidh = rng.rand::<u16>() as u32;
        let pidl = rng.rand::<u16>() as u32;
        let pid = (pidh << 16) | pidl;

        let nature_rand = (pid % 25) as u16;
        let nature = Nature::from(nature_rand as u8);

        let full_seed = rng.rand::<u32>();
        let next_rng = (full_seed >> 16) as u16;
        let next_rng_2 = rng.rand::<u16>();

        MethodJKNoPidLeadStateIterator {
            species,
            tid,
            sid,
            ivs,
            pid,
            nature_rand,
            nature,
            rng,
            full_seed,
            next_rng,
            next_rng_2,
            pressure,
            finished: false,
            _phantom_game: std::marker::PhantomData,
            _phantom_encounter: std::marker::PhantomData,
        }
    }
}

impl<Game: GameSpecificLogic, Encounter: ReversedEncounterStrategy> Iterator
    for MethodJKNoPidLeadStateIterator<Game, Encounter>
{
    type Item = BaseStatic4State;

    fn next(&mut self) -> Option<Self::Item> {
        loop {
            if self.finished {
                return None;
            }

            if Game::max(self.next_rng, 25) == self.nature_rand {
                let mut seed_rng = Pokerng::new(self.full_seed).reverse();
                let encounter_slot =
                    Encounter::generate_encounter_slot_reverse(&mut seed_rng, self.pressure);

                let origin_seed = seed_rng.rand::<u32>();

                let result = Some(BaseStatic4State::new(
                    origin_seed,
                    self.species,
                    self.nature,
                    self.pid,
                    self.tid,
                    self.sid,
                    self.ivs,
                    match self.pressure {
                        true => LeadAbility::Pressure,
                        false => LeadAbility::None,
                    },
                    encounter_slot,
                ));

                let hunt_nature =
                    (((self.next_rng as u32) << 16 | self.next_rng_2 as u32) % 25) as u16;

                if hunt_nature == self.nature_rand {
                    self.finished = true;
                }

                self.full_seed = self.rng.rand::<u32>();
                self.next_rng = (self.full_seed >> 16) as u16;
                self.next_rng_2 = self.rng.rand::<u16>();

                return result;
            }

            let hunt_nature = (((self.next_rng as u32) << 16 | self.next_rng_2 as u32) % 25) as u16;
            self.full_seed = self.rng.rand::<u32>();
            self.next_rng = (self.full_seed >> 16) as u16;
            self.next_rng_2 = self.rng.rand::<u16>();

            if hunt_nature == self.nature_rand {
                self.finished = true;
            }
        }
    }
}

pub fn get_methodjk_no_lead_state<Game: GameSpecificLogic, Encounter: ReversedEncounterStrategy>(
    species: Species,
    tid: u16,
    sid: u16,
    ivs: Ivs,
    seed: u32,
    pressure: bool,
) -> impl Iterator<Item = BaseStatic4State> {
    MethodJKNoPidLeadStateIterator::<Game, Encounter>::new(species, tid, sid, ivs, seed, pressure)
}
