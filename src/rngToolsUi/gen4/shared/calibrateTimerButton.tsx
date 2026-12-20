import { useCalibrateTimer } from "./useCalibrateTimer";
import { useCurrentStep } from "~/components/stepper/state";
import { Button } from "~/components";
import { useActiveRouteTranslations } from "~/hooks/useActiveRoute";

type CalibrateTimerButtonProps = {
  hitDelay: number;
  trackerId: string;
  lastStepOnClick?: number;
};

export const CalibrateTimerButton = ({
  hitDelay,
  trackerId,
  lastStepOnClick = 1,
}: CalibrateTimerButtonProps) => {
  const t = useActiveRouteTranslations();
  const [, setCurrentStep] = useCurrentStep();

  const { calibrateTimer, messageContextHolder } = useCalibrateTimer();

  const onClick = async () => {
    calibrateTimer(hitDelay);
    setCurrentStep((step) => step - lastStepOnClick);
  };

  return (
    <>
      {messageContextHolder}
      <Button trackerId={trackerId} onClick={onClick}>
        {t["Calibrate"]}
      </Button>
    </>
  );
};
