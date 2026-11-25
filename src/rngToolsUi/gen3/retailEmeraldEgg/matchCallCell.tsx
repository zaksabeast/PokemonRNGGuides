import { match } from "ts-pattern";
import { Flex, Tag } from "~/components";
import { MatchCallTiming, PokeNavTrainer } from "~/rngTools";
import { Translations } from "~/translations";
import { PokeNavTrainerTranslations } from "~/translations/en/pokeNav";

type MatchCallCellProps = {
  matchCall: PokeNavTrainer;
  timing: MatchCallTiming;
  t: Translations;
  translatedTrainers: PokeNavTrainerTranslations;
};

export const MatchCallCell = ({
  matchCall,
  timing,
  t,
  translatedTrainers,
}: MatchCallCellProps) => {
  const trainerName = translatedTrainers[matchCall];

  return match(timing)
    .with("Possible", () => trainerName)
    .with("Blocked", () => (
      <Flex gap={8} align="center" wrap="wrap">
        {trainerName}
        <Tag color="Info">{t["No call (timer)"]}</Tag>
      </Flex>
    ))
    .with("Uncertain", () => (
      <Flex gap={8} align="center" wrap="wrap">
        {trainerName}
        <Tag color="Warning">{t["Call uncertain"]}</Tag>
      </Flex>
    ))
    .exhaustive();
};
