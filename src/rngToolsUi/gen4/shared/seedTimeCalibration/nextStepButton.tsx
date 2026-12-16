import { Button } from "~/components";
import { useCurrentStep } from "~/components/stepper/state";
import { useActiveRouteTranslations } from "~/hooks/useActiveRoute";

type NextStepButtonProps = {
  trackerId: string;
};

// Hitting the target seed needs no calibration, so this moves on instead
export const NextStepButton = ({ trackerId }: NextStepButtonProps) => {
  const t = useActiveRouteTranslations();
  const [, setCurrentStep] = useCurrentStep();

  return (
    <Button
      trackerId={trackerId}
      onClick={() => setCurrentStep((step) => step + 1)}
    >
      {t["Next Step"]}
    </Button>
  );
};
