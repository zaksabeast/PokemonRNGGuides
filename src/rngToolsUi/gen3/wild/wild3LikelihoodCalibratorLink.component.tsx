import { Button } from "~/components";
import type { TargetSetup } from "./wild3TargetSetupInput";
import { createWild3LikelihoodCalibratorHref } from "./wild3LikelihoodCalibratorLink";

export const Wild3LikelihoodCalibratorLink = ({
  targetSetup,
}: {
  targetSetup: TargetSetup;
}) => {
  return (
    <Button
      trackerId="wild3_open_likelihood_calibrator"
      href={createWild3LikelihoodCalibratorHref(targetSetup)}
      target="_blank"
      rel="noopener noreferrer"
    >
      Open Likelihood Calibrator
    </Button>
  );
};
