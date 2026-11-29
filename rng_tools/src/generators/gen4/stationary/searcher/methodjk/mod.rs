mod cutecharm;
mod no_lead;
mod sync;

use crate::gen4::game_logic::GameSpecificLogic;
use crate::gen4::stationary::generator::encounter_strategy::ReversedEncounterStrategy;
use crate::gen4::stationary::searcher::base_state::BaseStatic4State;
use crate::gen4::stationary::searcher::opts::Static4LeadInput;
use crate::{Ivs, Species};
use cutecharm::get_methodjk_cutecharm;
use no_lead::get_methodjk_no_lead_state;
pub use sync::{GateOnCheck1, NoGate, get_methodjk_sync_state};

pub fn get_methodjk_states<
    Game: GameSpecificLogic + 'static,
    Encounter: ReversedEncounterStrategy + 'static,
>(
    lead: Static4LeadInput,
    species: Species,
    tid: u16,
    sid: u16,
    ivs: Ivs,
    seed: u32,
) -> Box<dyn Iterator<Item = BaseStatic4State>> {
    match lead {
        Static4LeadInput::Synchronize => Box::new(
            get_methodjk_sync_state::<Game, NoGate, Encounter>(species, tid, sid, ivs, seed),
        ),
        Static4LeadInput::CutecharmF | Static4LeadInput::CutecharmM
            if !species.is_fixed_gender() =>
        {
            Box::new(
                get_methodjk_cutecharm::<Game, Encounter>(lead, species, tid, sid, ivs, seed)
                    .into_iter(),
            )
        }
        Static4LeadInput::None | Static4LeadInput::CutecharmF | Static4LeadInput::CutecharmM => {
            Box::new(get_methodjk_no_lead_state::<Game, Encounter>(
                species, tid, sid, ivs, seed, false,
            ))
        }
        Static4LeadInput::Pressure => Box::new(get_methodjk_no_lead_state::<Game, Encounter>(
            species, tid, sid, ivs, seed, true,
        )),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::gen4::LeadAbility;
    use crate::gen4::game_logic::DpptLogic;
    use crate::gen4::stationary::generator::encounter_strategy::WildEncounter;
    use crate::generators::utils::recover_poke_rng_iv;
    use crate::{AbilityType, Characteristic, Gender, Nature, ShinyType, assert_list_eq, ivs};

    const BRONZOR_IVS: Ivs = ivs!(30 / 30 / 30 / 20 / 22 / 27);

    const NO_LEAD_BRONZOR_STATES: [BaseStatic4State; 2] = [
        BaseStatic4State {
            seed: 0x358d043f,
            advance: 0,
            pid: 0x2b97d038,
            ivs: BRONZOR_IVS,
            ability: AbilityType::First,
            gender: Gender::Genderless,
            nature: Nature::Adamant,
            shiny: ShinyType::NotShiny,
            characteristic: Characteristic::SturdyBody,
            lead: LeadAbility::None,
            level: 0,
            encounter_slot: 0,
        },
        BaseStatic4State {
            seed: 0xa77f088c,
            advance: 0,
            pid: 0x3c89ae02,
            ivs: BRONZOR_IVS,
            ability: AbilityType::First,
            gender: Gender::Genderless,
            nature: Nature::Jolly,
            shiny: ShinyType::NotShiny,
            characteristic: Characteristic::LovesToEat,
            lead: LeadAbility::None,
            level: 0,
            encounter_slot: 0,
        },
    ];

    fn bronzor_states(lead: Static4LeadInput) -> Vec<BaseStatic4State> {
        recover_poke_rng_iv(&BRONZOR_IVS, false)
            .into_iter()
            .flat_map(|seed| {
                get_methodjk_states::<DpptLogic, WildEncounter>(
                    lead,
                    Species::Bronzor,
                    12345,
                    54321,
                    BRONZOR_IVS,
                    seed,
                )
            })
            .collect()
    }

    #[test]
    fn fixed_gender_cutecharm_f() {
        let results = bronzor_states(Static4LeadInput::CutecharmF);

        assert_list_eq!(results, NO_LEAD_BRONZOR_STATES);
    }

    #[test]
    fn fixed_gender_cutecharm_m() {
        let results = bronzor_states(Static4LeadInput::CutecharmM);

        assert_list_eq!(results, NO_LEAD_BRONZOR_STATES);
    }
}
