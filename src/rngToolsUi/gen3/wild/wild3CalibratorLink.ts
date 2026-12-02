import { z } from "zod";
import { isEqual } from "lodash-es";
import { pokeblockSchema } from "~/types/pokeblock";
import {
  gen3LeadSchema,
  gen3Leads,
  wild3Actions,
  wild3FeebasStates,
  wild3MassOutbreakStates,
  wild3RoamerStates,
} from "./utils";
import {
  type Wild3AudioInfluences,
  wild3AudioInfluencesSchema,
} from "./wild3AudioInfluences";
import type { TargetSetup } from "./wild3TargetSetupInput";
import { getWild3EmeraldGameData } from "./data/wild3GameData";

const calibratorPrefillSchema = z
  .object({
    map: z
      .string()
      .refine((map) => getWild3EmeraldGameData().maps.includes(map)),
    action: z.enum(wild3Actions),
    feebasState: z.enum(wild3FeebasStates),
    feebasVblankCount: z.number().int().min(0).max(5).nullable(),
    roamerState: z.enum(wild3RoamerStates),
    massOutbreakState: z.enum(wild3MassOutbreakStates),
    lead: gen3LeadSchema.refine((lead) =>
      gen3Leads.some((item) => isEqual(item, lead)),
    ),
    targetPaintingAdvs: z.object({
      before: z.number().int().min(0).max(0xffffffff),
      after: z.number().int().min(0).max(0xffffffff),
    }),
    targetMethod: z.enum(["Wild1", "Wild2", "Wild4"]),
    requiresWhiteFlute: z.boolean(),
    safariPokeblock: pokeblockSchema,
    feebasCycles: z.number().int().min(0).max(0xffffffff).nullable(),
    audioInfluences: wild3AudioInfluencesSchema,
  })
  .refine(
    ({ feebasState, feebasCycles }) =>
      feebasState !== "OnFeebasTile" || feebasCycles != null,
  );

export type Wild3CalibratorPrefill = z.infer<typeof calibratorPrefillSchema>;

export const createWild3CalibratorHref = (
  targetSetup: TargetSetup,
  feebasCycles: number | null,
  audioInfluences: Wild3AudioInfluences,
): string => {
  const prefill = calibratorPrefillSchema.parse({
    ...targetSetup,
    feebasCycles,
    audioInfluences,
  });
  const params = new URLSearchParams({ setup: JSON.stringify(prefill) });

  return `/emerald-wild-method-likelihood-calculator/?${params}`;
};

export const parseWild3CalibratorPrefill = (
  search: string,
): Wild3CalibratorPrefill | null => {
  const encoded = new URLSearchParams(search).get("setup");
  if (encoded == null) {
    return null;
  }

  try {
    const result = calibratorPrefillSchema.safeParse(JSON.parse(encoded));

    return result.success ? result.data : null;
  } catch {
    return null;
  }
};
