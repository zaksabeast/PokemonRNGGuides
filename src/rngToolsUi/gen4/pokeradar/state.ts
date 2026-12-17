import { atom } from "jotai";
import type {
  BattleResult,
  EncounterSlotLevel,
  LeadAbility,
  Species,
} from "~/rngTools";

export type SelectedShinyPatch = {
  seed: number;
  hour: number;
  advance: number;
  spreadAdvance: number;
  chainCount: number;
  battleResult: BattleResult;
  tid: number;
  sid: number;
  lead: LeadAbility;
  species: Species;
  level: number;
  encounterSlots: EncounterSlotLevel[];
};

export const selectedShinyPatchAtom = atom<SelectedShinyPatch | null>(null);
