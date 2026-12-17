import React from "react";
import { useAtom } from "jotai";
import {
  FormCard,
  FormSection,
  RadioField,
  type RadioOption,
} from "~/components/form";
import { useActiveRouteTranslations } from "~/hooks/useActiveRoute";
import { gen4SeedPoketchAppAtom, type Gen4SeedPoketchApp } from "./state/setup";

export const Gen4SeedPoketchAppSetup = () => {
  const t = useActiveRouteTranslations();
  const [seedPoketchApp, setSeedPoketchApp] = useAtom(gen4SeedPoketchAppAtom);

  const [shownSeedPoketchApp, setShownSeedPoketchApp] =
    React.useOptimistic(seedPoketchApp);

  const seedPoketchAppOptions: RadioOption<Gen4SeedPoketchApp>[] = [
    { label: t["Coin Flip"], value: "coinFlip" },
    { label: t["Friendship Checker"], value: "friendshipChecker" },
  ];

  const selectSeedPoketchApp = (seedPoketchApp: Gen4SeedPoketchApp) => {
    // The chosen app's tool is lazy loaded, so without a transition the whole guide suspends to its skeleton.
    React.startTransition(() => {
      setShownSeedPoketchApp(seedPoketchApp);
      setSeedPoketchApp(seedPoketchApp);
    });
  };

  return (
    <FormCard>
      <FormSection>
        <RadioField<Gen4SeedPoketchApp>
          label={t["Poketch App"]}
          cellSize="word"
          value={shownSeedPoketchApp}
          options={seedPoketchAppOptions}
          onChange={selectSeedPoketchApp}
        />
      </FormSection>
    </FormCard>
  );
};
