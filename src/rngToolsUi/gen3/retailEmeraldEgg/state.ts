import { atom, useAtom, SetStateAction } from "jotai";
import {
  Gen3HeldEgg,
  Species,
  Compatability,
  Gen3PickupMethod,
  RtcBattery,
} from "~/rngTools";
import { atomWithPersistence } from "~/state/localStorage";
import { maxIvs } from "~/types/ivs";
import { z } from "zod";
import { NullableIvs } from "~/components/form/pokemon/ivFields";
import type { HeldEggCalibrationResult } from "./calibrateHeldEgg/result";
import type { HeldEggCalibrationFilters } from "./calibrateHeldEgg/validator";
import { pokeNavTrainers as trainers } from "./constants";
import { emeraldLangs } from "~/rngToolsUi/gen3/shared/emeraldLang";

export const RegisteredPokeNavTrainersSchema = z.object({
  registeredTrainers: z.enum(trainers).array(),
});

export type RegisteredPokeNavTrainers = z.infer<
  typeof RegisteredPokeNavTrainersSchema
>;

const initialTrainers: RegisteredPokeNavTrainers = {
  registeredTrainers: [],
};

const registeredTrainers = atomWithPersistence(
  "emerald_pokenav_trainers",
  RegisteredPokeNavTrainersSchema,
  initialTrainers,
);

export const useRegisteredTrainers = () => useAtom(registeredTrainers);

const PokeNavGameLanguageSchema = z.object({
  // "default" follows the guide language
  gameLanguage: z.enum(["default", ...emeraldLangs]),
});

type PokeNavGameLanguage = z.infer<typeof PokeNavGameLanguageSchema>;

const initialGameLanguage: PokeNavGameLanguage = {
  gameLanguage: "default",
};

const pokeNavGameLanguage = atomWithPersistence(
  "emerald_pokenav_game_language",
  PokeNavGameLanguageSchema,
  initialGameLanguage,
);

export const usePokeNavGameLanguage = () => useAtom(pokeNavGameLanguage);

export const rtcBatteries = ["Live", "Dry"] as const satisfies RtcBattery[];

export const DEFAULT_MAX_LOAD_SECONDS = 40;

const RtcBatterySchema = z.object({
  battery: z.enum(rtcBatteries),
  maxLoadSeconds: z
    .number()
    .int()
    .min(0)
    .nullable()
    .optional()
    .default(DEFAULT_MAX_LOAD_SECONDS),
});

type RtcBatterySetting = z.infer<typeof RtcBatterySchema>;

const initialRtcBattery: RtcBatterySetting = {
  battery: "Dry",
  maxLoadSeconds: DEFAULT_MAX_LOAD_SECONDS,
};

const rtcBattery = atomWithPersistence(
  "emerald_rtc_battery",
  RtcBatterySchema,
  initialRtcBattery,
);

export const useRtcBattery = () => useAtom(rtcBattery);

type HeldEggSettings = {
  compatability: Compatability;
  egg_species: Species;
  has_lightning_rod: boolean;
  has_roamer: boolean;
  battery: RtcBattery;
  max_load_seconds: number;
};

export type HeldEggState = {
  seed: number;
  target: Gen3HeldEgg | null;
  eggSettings: HeldEggSettings;
};

const initialHeldState: HeldEggState = {
  seed: 0,
  target: null,
  eggSettings: {
    compatability: "DontLikeEachOther",
    egg_species: "Bulbasaur",
    has_lightning_rod: false,
    has_roamer: false,
    battery: "Dry",
    max_load_seconds: DEFAULT_MAX_LOAD_SECONDS,
  },
};

export type HeldEggCalibrationSearch = {
  calibration: number;
  initialAdvances: number;
  maxAdvances: number;
  minRedraw: number | null;
  maxRedraw: number | null;
};

export type HeldEggCalibrationState = {
  // These values are only for debug purposes.
  // They might be out of sync with the user's display.
  debug: {
    filters: HeldEggCalibrationFilters | null;
    search: HeldEggCalibrationSearch | null;
  } | null;
  results: HeldEggCalibrationResult[] | null;
  previousOffsets: number[] | null;
};

export const initialCalibrationState: HeldEggCalibrationState = {
  debug: null,
  results: null,
  previousOffsets: null,
};

const heldEggCalibrationAtom = atom(initialCalibrationState);

const baseHeldEggAtom = atom(initialHeldState);

// Calibration results are relative to the held egg state,
// so changing the state invalidates them.
const heldEggAtom = atom(
  (get) => get(baseHeldEggAtom),
  (get, set, update: SetStateAction<HeldEggState>) => {
    const prev = get(baseHeldEggAtom);
    const next = typeof update === "function" ? update(prev) : update;
    set(baseHeldEggAtom, next);
    set(heldEggCalibrationAtom, initialCalibrationState);
  },
);

export const useHeldEggState = () => useAtom(heldEggAtom);

export const useHeldEggCalibrationState = () => useAtom(heldEggCalibrationAtom);

export type PickupEggState = {
  seed: number;
  targetAdvance: number;
  targetMethod: Gen3PickupMethod;
  parentIvs: [NullableIvs, NullableIvs];
};

const initialPickupState: PickupEggState = {
  seed: 0,
  targetAdvance: 0,
  targetMethod: "EmeraldBred",
  parentIvs: [maxIvs, maxIvs],
};

const pickupEggAtom = atom(initialPickupState);

export const usePickupEggState = () => useAtom(pickupEggAtom);
