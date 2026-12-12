import React from "react";
import { useAtomValue } from "jotai";
import { chainedSidFoundAtom } from "~/rngToolsUi/gen4/chainedSid/state";

/** Only shows its content once the Chained Shiny SID tool has found a single SID. */
export const ChainedShinySidFound = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const sid = useAtomValue(chainedSidFoundAtom);
  return sid == null ? null : children;
};
