import { atom } from "jotai";
import type { MiniPitch } from "../chatterPitch";
import { sanitizeFlips } from "../dpptCoinFlip/utils";
import { sanitizeElmCalls } from "../hgssElmCalls/utils";
import type { WithPartyFields } from "../friendshipChecker/partyForm";
import type { FriendshipCheckerState } from "../friendshipChecker/progress";
import type {
  CalibrationRow,
  SeedCalibratorFormState,
} from "../seedTimeCalibration/utils";
import type {
  SeedTimeSearchFormState,
  SeedTimeSearchRow,
} from "../seedTimeSearch/utils";
import {
  gen4TargetAtom,
  selectGen4TargetAtom,
  type Gen4TargetInput,
} from "./target";

export type Gen4Markers = {
  coinFlips: string;
  elmCalls: string;
  chatterPitches: MiniPitch[];
  friendshipCheckerFinder: FriendshipCheckerState<
    SeedTimeSearchRow,
    WithPartyFields<SeedTimeSearchFormState>
  > | null;
  friendshipCheckerCalibrator: FriendshipCheckerState<
    CalibrationRow,
    WithPartyFields<SeedCalibratorFormState>
  > | null;
};

type TaggedGen4Markers = Gen4Markers & {
  targetId: string | null;
};

const noGen4Markers: Gen4Markers = {
  coinFlips: "",
  elmCalls: "",
  chatterPitches: [],
  friendshipCheckerFinder: null,
  friendshipCheckerCalibrator: null,
};

const markersAtom = atom<TaggedGen4Markers>({
  ...noGen4Markers,
  targetId: null,
});

export const gen4MarkersAtom = atom((get): Gen4Markers => {
  const { targetId, ...markers } = get(markersAtom);
  const activeTargetId = get(gen4TargetAtom)?.id ?? null;
  return targetId === activeTargetId ? markers : noGen4Markers;
});

export const setGen4MarkersAtom = atom(
  null,
  (get, set, markers: Partial<Gen4Markers>) => {
    const prev = get(gen4MarkersAtom);
    set(markersAtom, {
      coinFlips: sanitizeFlips(markers.coinFlips ?? prev.coinFlips),
      elmCalls: sanitizeElmCalls(markers.elmCalls ?? prev.elmCalls),
      chatterPitches: markers.chatterPitches ?? prev.chatterPitches,
      friendshipCheckerFinder:
        markers.friendshipCheckerFinder === undefined
          ? prev.friendshipCheckerFinder
          : markers.friendshipCheckerFinder,
      friendshipCheckerCalibrator:
        markers.friendshipCheckerCalibrator === undefined
          ? prev.friendshipCheckerCalibrator
          : markers.friendshipCheckerCalibrator,
      targetId: get(gen4TargetAtom)?.id ?? null,
    });
  },
);

export const selectGen4SeedKeepingMarkersAtom = atom(
  null,
  (get, set, input: Gen4TargetInput) => {
    const markers = get(gen4MarkersAtom);
    set(selectGen4TargetAtom, input);
    set(setGen4MarkersAtom, markers);
  },
);

export const clearGen4MarkersAtom = atom(null, (_get, set) => {
  set(markersAtom, { ...noGen4Markers, targetId: null });
});
