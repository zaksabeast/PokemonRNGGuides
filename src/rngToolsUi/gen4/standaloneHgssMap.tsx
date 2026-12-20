import React from "react";
import { Alert, Flex } from "~/components";
import { FormCard, SwitchField, SwitchGroup } from "~/components/form";
import { HgssMap } from "./shared/hgssMap";

export const StandaloneHgssMap = () => {
  const [showChatot, setShowChatot] = React.useState(false);
  const [showMarkerSubmission, setShowMarkerSubmission] = React.useState(false);

  return (
    <Flex vertical gap={16}>
      {showMarkerSubmission && (
        <Alert
          showIcon
          type="tip"
          title="Click directly on the map to draft a point or polygon, then copy the generated JSON."
        />
      )}

      {showChatot && (
        <Alert
          showIcon
          type="tip"
          title="Chatot only appear while the radio is playing the Sinnoh Sound (Thursdays, after obtaining the National Pokédex)."
        />
      )}

      <HgssMap
        chatot={showChatot}
        capture={showMarkerSubmission ? { defaultMode: "point" } : undefined}
      />

      <FormCard>
        <SwitchGroup>
          <SwitchField
            label="Chatot Locations"
            value={showChatot}
            onChange={setShowChatot}
          />
          <SwitchField
            label="Draw mode"
            value={showMarkerSubmission}
            onChange={setShowMarkerSubmission}
          />
        </SwitchGroup>
      </FormCard>
    </Flex>
  );
};
