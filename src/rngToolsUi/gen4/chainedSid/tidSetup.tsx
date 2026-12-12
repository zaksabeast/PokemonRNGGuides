import React from "react";
import { useAtom } from "jotai";
import { FormBody, FormSection, NumberField } from "~/components/form";
import { useActiveRouteTranslations } from "~/hooks/useActiveRoute";
import { chainedSidTidAtom } from "~/rngToolsUi/gen4/chainedSid/state";

const MAX_TID = 65535;

export const ChainedShinySidTidSetup = () => {
  const t = useActiveRouteTranslations();
  const [tid, setTid] = useAtom(chainedSidTidAtom);
  const [draft, setDraft] = React.useState<number | null>(tid);

  const isValid =
    draft == null ||
    (Number.isInteger(draft) && draft >= 0 && draft <= MAX_TID);

  const onChange = (value: number | null) => {
    setDraft(value);
    const valid =
      value != null &&
      Number.isInteger(value) &&
      value >= 0 &&
      value <= MAX_TID;
    setTid(valid ? value : null);
  };

  return (
    <FormBody>
      <FormSection title={t["Your game"]}>
        <NumberField
          name="tid"
          label={t["TID"]}
          numType="decimal"
          value={draft}
          onChange={onChange}
          errorMessage={
            isValid ? undefined : `Enter a TID from 0 to ${MAX_TID}.`
          }
        />
      </FormSection>
    </FormBody>
  );
};
