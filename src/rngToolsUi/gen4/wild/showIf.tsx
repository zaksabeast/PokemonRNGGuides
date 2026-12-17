import { useStatic4Target } from "../static/state";
import { getSweetScentBlocker } from "./sweetScentBlockers";

type Wild4ShowIfSweetScentBlockerProps = {
  blocker?: string; // Not a strict type in case mdx has bad value
  children?: React.ReactNode;
};

export const Wild4ShowIfSweetScentBlocker = ({
  blocker,
  children,
}: Wild4ShowIfSweetScentBlockerProps) => {
  const static4Target = useStatic4Target();
  const location = static4Target?.details.location;

  if (static4Target == null || location == null) {
    return null;
  }

  const { game } = static4Target.target.searchedFor;

  if (getSweetScentBlocker(game, location) !== blocker) {
    return null;
  }

  return <>{children}</>;
};
