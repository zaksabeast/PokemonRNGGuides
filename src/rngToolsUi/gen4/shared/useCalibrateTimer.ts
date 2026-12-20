import { message } from "antd";
import { useSetAtom } from "jotai";
import { calibrateGen4TimerAtom } from "./state/timer";

export const useCalibrateTimer = () => {
  const calibrateGen4Timer = useSetAtom(calibrateGen4TimerAtom);
  const [messageApi, messageContextHolder] = message.useMessage();

  const calibrateTimer = (hitDelay: number) => {
    calibrateGen4Timer(hitDelay);
    messageApi.success("Calibrated timer");
  };

  return { calibrateTimer, messageContextHolder };
};
