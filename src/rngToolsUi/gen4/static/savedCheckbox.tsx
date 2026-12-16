import { useAtom } from "jotai";
import { Checkbox } from "antd";
import { FormCard } from "~/components/form";
import { static4SavedAtom } from "./state";

/** Asks the user to confirm they saved before the searcher unlocks */
export const Static4SavedCheckbox = () => {
  const [saved, setSaved] = useAtom(static4SavedAtom);
  return (
    <FormCard>
      <Checkbox
        checked={saved}
        onChange={(event) => setSaved(event.target.checked)}
      >
        I saved my game at this location after placing the roamers
      </Checkbox>
    </FormCard>
  );
};
