import React from "react";
import { useAtomValue, useSetAtom } from "jotai";
import { Alert } from "~/components";
import {
  FormCard,
  FormSection,
  SelectField,
  type SelectOption,
} from "~/components/form";
import { useActiveRouteTranslations } from "~/hooks/useActiveRoute";
import type {
  HgssRoamers,
  JohtoRoamerRoute,
  KantoRoamerRoute,
} from "~/rngTools";
import type { Translations } from "~/translations";
import { gen4SetupAtom, setGen4RoamersAtom } from "./state/setup";
import { johtoRoamerRoutes, kantoRoamerRoutes } from "./roamerRoutes";
import { RoamerMapPicker } from "./roamerMap";

// Shown until the user picks a route or "Not roaming" for a roamer
const NOT_SET = "not-set";
type NotSet = typeof NOT_SET;

const getRouteOptions = <Route extends JohtoRoamerRoute | KantoRoamerRoute>(
  t: Translations,
  routes: Route[],
): SelectOption<Route | null | NotSet>[] => {
  return [
    { label: "Not set", value: NOT_SET, muted: true },
    { label: t["Not roaming"], value: null, muted: true },
    ...routes.map((route) => ({ label: t[route], value: route })),
  ];
};

const ROAMER_KEYS = ["raikou", "entei", "lati"] as const;
type RoamerKey = (typeof ROAMER_KEYS)[number];

/**
 * A roamer is unset when it has no route and the user hasn't chosen
 * "Not roaming" for it either.
 */
const getUnsetRoamers = (
  roamers: HgssRoamers,
  chosen: ReadonlySet<RoamerKey>,
): RoamerKey[] =>
  ROAMER_KEYS.filter((key) => roamers[key] == null && !chosen.has(key));

export const Gen4RoamerSetup = () => {
  const t = useActiveRouteTranslations();
  const setup = useAtomValue(gen4SetupAtom);
  const setGen4Roamers = useSetAtom(setGen4RoamersAtom);
  const [chosen, setChosen] = React.useState<ReadonlySet<RoamerKey>>(
    () => new Set(),
  );

  if (setup.group !== "hgss") {
    return null;
  }

  const { roamers } = setup;

  // Remembers which roamers the user has made a choice for, including
  // clearing one or choosing "Not roaming"
  const setRoamers = (update: Partial<HgssRoamers>) => {
    setGen4Roamers(update);
    const keys = ROAMER_KEYS.filter((key) => key in update);
    setChosen((prev) => new Set([...prev, ...keys]));
  };

  const getSelectValue = <Route extends string>(
    key: RoamerKey,
    route: Route | undefined,
  ): Route | null | NotSet => {
    if (route != null) {
      return route;
    }
    return chosen.has(key) ? null : NOT_SET;
  };

  const onSelect = <Route extends string>(
    key: RoamerKey,
    value: Route | null | NotSet,
  ) => {
    if (value === NOT_SET) {
      setGen4Roamers({ [key]: undefined });
      setChosen((prev) => new Set([...prev].filter((item) => item !== key)));
      return;
    }
    setRoamers({ [key]: value ?? undefined });
  };

  const roamerLabels: Record<RoamerKey, string> = {
    raikou: t["Raikou"],
    entei: t["Entei"],
    lati: t["Latias/Latios"],
  };
  const unsetRoamers = getUnsetRoamers(roamers, chosen);
  const johtoOptions = getRouteOptions(t, johtoRoamerRoutes);
  const kantoOptions = getRouteOptions(t, kantoRoamerRoutes);

  return (
    <FormCard>
      <FormSection title={t["Roamers"]}>
        <RoamerMapPicker
          latiSpecies={setup.game === "HeartGold" ? "Latias" : "Latios"}
          roamers={roamers}
          onChange={setRoamers}
        />
        <SelectField<JohtoRoamerRoute | null | NotSet>
          label={t["Raikou"]}
          value={getSelectValue("raikou", roamers.raikou)}
          options={johtoOptions}
          onChange={(value) => onSelect("raikou", value)}
        />
        <SelectField<JohtoRoamerRoute | null | NotSet>
          label={t["Entei"]}
          value={getSelectValue("entei", roamers.entei)}
          options={johtoOptions}
          onChange={(value) => onSelect("entei", value)}
        />
        <SelectField<KantoRoamerRoute | null | NotSet>
          label={t["Latias/Latios"]}
          value={getSelectValue("lati", roamers.lati)}
          options={kantoOptions}
          onChange={(value) => onSelect("lati", value)}
        />
        {unsetRoamers.length > 0 && (
          <Alert
            type="warning"
            showIcon
            title={`Not set yet: ${unsetRoamers.map((key) => roamerLabels[key]).join(", ")}`}
            description="Place each released roamer on the map, or choose Not roaming. If you save before filling in the roamer locations, some results may be inaccurate."
          />
        )}
      </FormSection>
    </FormCard>
  );
};
