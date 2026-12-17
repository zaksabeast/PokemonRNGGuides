import React from "react";
import type { DefaultValues } from "react-hook-form";
import type * as z from "zod";
import { Button, Icon } from "~/components";
import { Alert } from "~/components/alert";
import { Flex } from "~/components/flex";
import {
  FormCard,
  FormSection,
  FormStepCard,
  StepForm,
  StepFormActions,
} from "~/components/form";
import { useActiveRouteTranslations } from "~/hooks/useActiveRoute";
import {
  type FriendshipCheckerOpen,
  type IconObservation,
  rngTools,
  type Species,
} from "~/rngTools";
import { formatHex } from "~/utils/formatHex";
import { AnimationPicker } from "./animationPicker";
import {
  type ObservedPartySlot,
  type OpeningKey,
  openingKeys,
  parseShownSlots,
  type PartyFormState,
} from "./partyForm";
import FirstOpeningInstructions from "./instructions/firstOpening.mdx";
import PartyInstructions from "./instructions/party.mdx";
import SecondOpeningInstructions from "./instructions/secondOpening.mdx";
import { OpeningFields, PartyFields } from "./partySection";
import {
  type AnimationFrames,
  type FriendshipCheckerSeedRow,
  type FriendshipCheckerState,
  getPositionAfterRejecting,
  getPositionAfterSkipping,
  type MatchingSeeds,
  OPEN_COUNT,
  type ReviewPosition,
} from "./progress";

const FIRST_OPEN_MT_ADVANCE = 0;
const ANIMATION_FRAME_COUNT = 360;

const STEP_COUNT = 5;

const FIRST_REVIEW_POSITION: ReviewPosition = {
  shownSeedIndex: 0,
  rejectedSeedIndexes: [],
};

type ReviewHistory = ReviewPosition & {
  previousPositions: ReviewPosition[];
};

type GetNextPosition = (
  seedCount: number,
  position: ReviewPosition,
) => ReviewPosition | null;

type ObservedParty = {
  nonEggParty: Species[];
  observationsByOpen: IconObservation[][];
};

const toIconObservation = ({
  facing,
  verticalHeading,
}: ObservedPartySlot[OpeningKey]): IconObservation => ({
  facing,
  vertical_heading: verticalHeading,
});

const getObservationsAtOpening = (
  slots: readonly ObservedPartySlot[],
  openingKey: OpeningKey,
): IconObservation[] => {
  return slots.map((slot) => toIconObservation(slot[openingKey]));
};

const toObservedParty = (partyForm: PartyFormState): ObservedParty | null => {
  const slots = parseShownSlots(partyForm);
  if (slots == null) {
    return null;
  }

  return {
    nonEggParty: slots.map((slot) => slot.species),
    observationsByOpen: openingKeys.map((openingKey) => {
      return getObservationsAtOpening(slots, openingKey);
    }),
  };
};

const keepMatchingRows = <Row extends FriendshipCheckerSeedRow>(
  rows: readonly Row[],
  matchingSeeds: Iterable<number>,
): Row[] => {
  const matchingSeedSet = new Set(matchingSeeds);
  return rows.filter((row) => matchingSeedSet.has(row.seed));
};

const getMatchingRows = async <Row extends FriendshipCheckerSeedRow>(
  candidateSeeds: readonly Row[],
  { nonEggParty, observationsByOpen }: ObservedParty,
): Promise<Row[]> => {
  const matchingSeeds = await rngTools.friendship_checker_filter_seeds({
    seeds: candidateSeeds.map((row) => row.seed),
    mt_advance: FIRST_OPEN_MT_ADVANCE,
    non_egg_party: nonEggParty,
    observations_by_open: observationsByOpen,
  });

  return keepMatchingRows(candidateSeeds, matchingSeeds);
};

const toAnimationFrames = ({ frames }: FriendshipCheckerOpen) => {
  return frames.map(({ icons }) => icons);
};

const getAnimationsByOpen = async (
  seed: number,
  nonEggParty: Species[],
): Promise<AnimationFrames[]> => {
  const animations = await rngTools.friendship_checker_animations({
    seeds: [seed],
    mt_advance: FIRST_OPEN_MT_ADVANCE,
    non_egg_party: nonEggParty,
    open_count: OPEN_COUNT,
    frame_count: ANIMATION_FRAME_COUNT,
  });

  const opens = animations.at(0)?.opens ?? [];

  return opens.map(toAnimationFrames);
};

const getMatchingSeedsAt = async <Row extends FriendshipCheckerSeedRow>(
  nonEggParty: Species[],
  rows: Row[],
  position: ReviewPosition | null,
  previousPositions: ReviewPosition[],
): Promise<MatchingSeeds<Row>> => {
  const shownRow = position == null ? null : rows.at(position.shownSeedIndex);
  if (position == null || shownRow == null) {
    return {
      nonEggParty,
      rows,
      review: { type: "AllRejected", previousPositions },
    };
  }

  const shownAnimationsByOpen = await getAnimationsByOpen(
    shownRow.seed,
    nonEggParty,
  );

  return {
    nonEggParty,
    rows,
    review: {
      type: "Reviewing",
      ...position,
      shownSeed: shownRow.seed,
      shownAnimationsByOpen,
      previousPositions,
    },
  };
};

const toReviewPosition = ({
  shownSeedIndex,
  rejectedSeedIndexes,
}: ReviewPosition): ReviewPosition => ({ shownSeedIndex, rejectedSeedIndexes });

type SeedFoundCardProps = {
  seed: number;
  confirmedSeedDetails: React.ReactNode;
};

const SeedFoundCard = ({ seed, confirmedSeedDetails }: SeedFoundCardProps) => {
  const t = useActiveRouteTranslations();

  return (
    <FormCard>
      <FormSection title={t["Seed found"]} description={formatHex(seed)}>
        {confirmedSeedDetails}
      </FormSection>
    </FormCard>
  );
};

const NoMatchAlert = () => {
  const t = useActiveRouteTranslations();

  return <Alert showIcon type="error" title={t["No seeds match"]} />;
};

type AllRejectedCardProps = {
  onBack: () => void;
};

const AllRejectedCard = ({ onBack }: AllRejectedCardProps) => {
  const t = useActiveRouteTranslations();

  return (
    <FormCard borderColor="Warning">
      <FormSection title={t["No animations matched"]}>
        <Flex>
          <Button
            type="link"
            trackerId="friendship_checker_back_from_no_match"
            icon={<Icon name="ChevronLeft" />}
            onClick={onBack}
          >
            {t.Back}
          </Button>
        </Flex>
      </FormSection>
    </FormCard>
  );
};

type Props<
  Row extends FriendshipCheckerSeedRow,
  SearchOpts extends PartyFormState,
> = {
  state: FriendshipCheckerState<Row, SearchOpts>;
  isPartySizeLocked: boolean;
  recordingInstructions: React.ReactNode;
  initialSearchOpts: DefaultValues<SearchOpts>;
  validationSchema: z.ZodType<SearchOpts>;
  searchFields: React.ReactNode;
  isSearchDisabled: boolean;
  searchSeeds: (searchOpts: SearchOpts) => Promise<Row[]>;
  confirmedSeedDetails: React.ReactNode;
  onStateChange: (state: FriendshipCheckerState<Row, SearchOpts>) => void;
  onSeedConfirmed: (seed: Row, nonEggParty: Species[]) => void;
};

export const SeedNarrower = <
  Row extends FriendshipCheckerSeedRow,
  SearchOpts extends PartyFormState,
>({
  state,
  isPartySizeLocked,
  recordingInstructions,
  initialSearchOpts,
  validationSchema,
  searchFields,
  isSearchDisabled,
  searchSeeds,
  confirmedSeedDetails,
  onStateChange,
  onSeedConfirmed,
}: Props<Row, SearchOpts>) => {
  const t = useActiveRouteTranslations();

  const [hasFoundNoMatch, setHasFoundNoMatch] = React.useState(false);

  const { matchingSeeds } = state;
  const review = matchingSeeds?.review ?? null;

  const showPosition = async (
    position: ReviewPosition | null,
    previousPositions: ReviewPosition[],
  ) => {
    if (matchingSeeds == null) {
      return;
    }

    const newMatchingSeeds = await getMatchingSeedsAt(
      matchingSeeds.nonEggParty,
      matchingSeeds.rows,
      position,
      previousPositions,
    );

    onStateChange({ ...state, matchingSeeds: newMatchingSeeds });
  };

  const showNextPosition = (
    history: ReviewHistory,
    getNextPosition: GetNextPosition,
  ) => {
    return showPosition(
      getNextPosition(matchingSeeds?.rows.length ?? 0, history),
      [...history.previousPositions, toReviewPosition(history)],
    );
  };

  const goBack = (previousPositions: ReviewPosition[]) => {
    const lastPosition = previousPositions.at(-1);
    if (lastPosition == null) {
      return;
    }

    showPosition(lastPosition, previousPositions.slice(0, -1));
  };

  const confirmSeedAt = (seedIndex: number) => {
    const confirmedSeed = matchingSeeds?.rows.at(seedIndex);
    if (matchingSeeds == null || confirmedSeed == null) {
      return;
    }

    onStateChange({
      ...state,
      matchingSeeds: {
        ...matchingSeeds,
        review: { type: "Confirmed", confirmedSeed },
      },
    });

    onSeedConfirmed(confirmedSeed, matchingSeeds.nonEggParty);
  };

  const narrowSeeds = async (searchOpts: SearchOpts) => {
    const observedParty = toObservedParty(searchOpts);
    if (observedParty == null) {
      return;
    }

    const candidateSeeds = await searchSeeds(searchOpts);
    const rows = await getMatchingRows(candidateSeeds, observedParty);
    if (rows.length === 0) {
      setHasFoundNoMatch(true);
      onStateChange({ ...state, searchOpts, matchingSeeds: null });

      return;
    }

    setHasFoundNoMatch(false);
    const newMatchingSeeds = await getMatchingSeedsAt(
      observedParty.nonEggParty,
      rows,
      FIRST_REVIEW_POSITION,
      [],
    );

    onStateChange({ ...state, searchOpts, matchingSeeds: newMatchingSeeds });
  };

  return (
    <Flex vertical gap={16}>
      <StepForm<SearchOpts>
        initialValues={initialSearchOpts}
        validationSchema={validationSchema}
        onSubmit={narrowSeeds}
      >
        <FormStepCard
          stepNumber={1}
          stepCount={STEP_COUNT}
          title={t.Party}
          instructions={<PartyInstructions />}
        >
          <PartyFields isPartySizeLocked={isPartySizeLocked} />
        </FormStepCard>
        <FormStepCard
          stepNumber={2}
          stepCount={STEP_COUNT}
          title={t.Recording}
          instructions={recordingInstructions}
        />
        <FormStepCard stepNumber={3} stepCount={STEP_COUNT} title={t.Timing}>
          {searchFields}
        </FormStepCard>
        <FormStepCard
          stepNumber={4}
          stepCount={STEP_COUNT}
          title={t["First opening"]}
          instructions={<FirstOpeningInstructions />}
        >
          <OpeningFields openingKey="firstOpening" />
        </FormStepCard>
        <FormStepCard
          stepNumber={5}
          stepCount={STEP_COUNT}
          title={t["Second opening"]}
          instructions={<SecondOpeningInstructions />}
        >
          <OpeningFields openingKey="secondOpening" />
          {hasFoundNoMatch && <NoMatchAlert />}
          <StepFormActions
            submitButtonLabel={t["Find seed"]}
            submitTrackerId="friendship_checker_find_seed"
            disabled={isSearchDisabled}
          />
        </FormStepCard>
      </StepForm>
      {matchingSeeds != null && review?.type === "Reviewing" && (
        <AnimationPicker
          party={matchingSeeds.nonEggParty}
          animationsByOpen={review.shownAnimationsByOpen}
          shownSeed={review.shownSeed}
          remainingSeedCount={
            matchingSeeds.rows.length - review.rejectedSeedIndexes.length
          }
          canGoBack={review.previousPositions.length > 0}
          onMatch={() => confirmSeedAt(review.shownSeedIndex)}
          onReject={() => showNextPosition(review, getPositionAfterRejecting)}
          onSkip={() => showNextPosition(review, getPositionAfterSkipping)}
          onBack={() => goBack(review.previousPositions)}
        />
      )}
      {review?.type === "AllRejected" && (
        <AllRejectedCard onBack={() => goBack(review.previousPositions)} />
      )}
      {review?.type === "Confirmed" && (
        <SeedFoundCard
          seed={review.confirmedSeed.seed}
          confirmedSeedDetails={confirmedSeedDetails}
        />
      )}
    </Flex>
  );
};
