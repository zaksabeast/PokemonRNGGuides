import { targetSetupAtomSchema } from "./wild3TargetSetupAtomSchema";
import type { TargetSetup } from "./wild3TargetSetupInput";

export const createWild3LikelihoodCalibratorHref = (
  targetSetup: TargetSetup,
): string => {
  const href = "/emerald-wild-method-likelihood-calculator/";
  const prefill = targetSetupAtomSchema.safeParse({ targetSetup });

  if (!prefill.success) {
    return href;
  }

  const params = new URLSearchParams({
    setup: JSON.stringify(prefill.data.targetSetup),
  });

  return `${href}?${params}`;
};

export const parseWild3LikelihoodCalibratorPrefill = (
  search: string,
): TargetSetup | null => {
  const encoded = new URLSearchParams(search).get("setup");
  if (encoded == null) {
    return null;
  }

  try {
    const result = targetSetupAtomSchema.safeParse({
      targetSetup: JSON.parse(encoded),
    });

    return result.success ? result.data.targetSetup : null;
  } catch {
    return null;
  }
};
