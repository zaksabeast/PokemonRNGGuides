import z from "zod";
import { gen3Methods } from "~/types";
import { pokeblockSchema } from "~/types/pokeblock";
import {
  gen3LeadSchema,
  wild3Actions,
  wild3FeebasStates,
  wild3MassOutbreakStates,
  wild3RoamerStates,
} from "./utils";
import { wild3CycleOptionsSchema } from "./wild3CycleOptions";

export const targetSetupAtomSchema = z.object({
  targetSetup: z
    .object({
      map: z.string(),
      feebasState: z.enum(wild3FeebasStates),
      feebasVblankCount: z.number().int().min(0).max(5).nullable(),
      feebasCycle: z.number().int().min(0).max(0xffffffff).nullable(),
      roamerState: z.enum(wild3RoamerStates),
      massOutbreakState: z.enum(wild3MassOutbreakStates),
      action: z.enum(wild3Actions),
      lead: gen3LeadSchema,
      targetPaintingAdvs: z.object({
        before: z.number().int().min(0).max(0xffffffff),
        after: z.number().int().min(0).max(0xffffffff),
      }),
      targetMethod: z.enum(gen3Methods),
      requiresWhiteFlute: z.boolean(),
      safariPokeblock: pokeblockSchema,
      aceSid: z.number().int().min(0).max(0xffff).nullable(),
      cycleOptions: wild3CycleOptionsSchema,
    })
    .nullable(),
});
