import type { IconState, Species } from "~/rngTools";
import { openingKeys } from "./partyForm";

export type FriendshipCheckerSeedRow = {
  id: string;
  seed: number;
};

export type AnimationFrames = IconState[][];

export type ReviewPosition = {
  shownSeedIndex: number;
  rejectedSeedIndexes: number[];
};

export type SeedReview<Row extends FriendshipCheckerSeedRow> =
  | (ReviewPosition & {
      type: "Reviewing";
      shownSeed: number;
      shownAnimationsByOpen: AnimationFrames[];
      previousPositions: ReviewPosition[];
    })
  | { type: "AllRejected"; previousPositions: ReviewPosition[] }
  | { type: "Confirmed"; confirmedSeed: Row };

export type MatchingSeeds<Row extends FriendshipCheckerSeedRow> = {
  nonEggParty: Species[];
  rows: Row[];
  review: SeedReview<Row>;
};

export type FriendshipCheckerState<
  Row extends FriendshipCheckerSeedRow,
  SearchOpts,
> = {
  searchOpts: SearchOpts;
  matchingSeeds: MatchingSeeds<Row> | null;
};

export const getConfirmedSeed = <Row extends FriendshipCheckerSeedRow>(
  matchingSeeds: MatchingSeeds<Row> | null,
): Row | null => {
  return matchingSeeds?.review.type === "Confirmed"
    ? matchingSeeds.review.confirmedSeed
    : null;
};

const getNextUnrejectedSeedIndex = (
  seedCount: number,
  { shownSeedIndex, rejectedSeedIndexes }: ReviewPosition,
): number | null => {
  for (let offset = 1; offset <= seedCount; offset++) {
    const seedIndex = (shownSeedIndex + offset) % seedCount;
    if (!rejectedSeedIndexes.includes(seedIndex)) {
      return seedIndex;
    }
  }

  return null;
};

export const getPositionAfterRejecting = (
  seedCount: number,
  position: ReviewPosition,
): ReviewPosition | null => {
  const rejectedSeedIndexes = [
    ...position.rejectedSeedIndexes,
    position.shownSeedIndex,
  ];

  const nextSeedIndex = getNextUnrejectedSeedIndex(seedCount, {
    ...position,
    rejectedSeedIndexes,
  });

  return nextSeedIndex == null
    ? null
    : { shownSeedIndex: nextSeedIndex, rejectedSeedIndexes };
};

export const getPositionAfterSkipping = (
  seedCount: number,
  position: ReviewPosition,
): ReviewPosition | null => {
  const nextSeedIndex = getNextUnrejectedSeedIndex(seedCount, position);

  return nextSeedIndex == null
    ? null
    : { ...position, shownSeedIndex: nextSeedIndex };
};

export const OPEN_COUNT = openingKeys.length;

export const getInitialFriendshipCheckerState = <
  Row extends FriendshipCheckerSeedRow,
  SearchOpts,
>(
  searchOpts: SearchOpts,
): FriendshipCheckerState<Row, SearchOpts> => ({
  searchOpts,
  matchingSeeds: null,
});

const MT_ADVANCES_PER_ICON_OPEN = 2;

export const getMtAdvancesUsedByOpens = (nonEggPartySize: number): number => {
  return OPEN_COUNT * MT_ADVANCES_PER_ICON_OPEN * nonEggPartySize;
};
