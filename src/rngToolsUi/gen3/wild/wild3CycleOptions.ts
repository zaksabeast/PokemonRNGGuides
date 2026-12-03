import { z } from "zod";
import { AVERAGE_LEAD_CYCLE_SPEED } from "./wild3LeadCycleSpeedInput";
import {
  defaultAudioInfluences,
  wild3AudioInfluencesSchema,
} from "./wild3AudioInfluences";

export const wild3CycleOptionsSchema = z.object({
  useAdvancedCycleOptions: z.boolean(),
  audioInfluences: wild3AudioInfluencesSchema,
  leadCycleSpeed: z.number().int().min(0).max(900),
  useMgbaCycleTiming: z.boolean(),
});

export type Wild3CycleOptions = z.infer<typeof wild3CycleOptionsSchema>;

export const defaultWild3CycleOptions: Wild3CycleOptions = {
  useAdvancedCycleOptions: false,
  audioInfluences: defaultAudioInfluences,
  leadCycleSpeed: AVERAGE_LEAD_CYCLE_SPEED,
  useMgbaCycleTiming: false,
};
