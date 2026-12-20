// swarm/SwarmMap.tsx
import { useAtomValue } from "jotai";
import {
  HgssMap,
  CITIES_AND_ROUTES as JOHTO_KANTO_AREAS,
} from "../shared/hgssMap";
import {
  SinnohMap,
  CITIES_AND_ROUTES as SINNOH_AREAS,
} from "../shared/sinnohMap";
import { getAreaCenter } from "../shared/mapFeatures";
import { formatSpeciesLabel } from "~/types";
import { MapSprite } from "../shared/mapSprite";
import { gen4SetupAtom } from "../shared/state/setup";
import { isGameRoute, useSwarmState } from "./state";
import { gameMons, gameRoutes, type SwarmRoute } from "./constants";
import type { Gen4GameVersion } from "~/types/games";
import type { Species } from "~/rngTools";
import {
  MapKeepScale,
  MapMarker,
  Typography,
  type MapFeature,
} from "~/components";

const AREA_OVERRIDES: Partial<Record<SwarmRoute, string>> = {
  LakeVerity: "verityLakefront",
  LakeValor: "valorLakefront",
  LakeAcuity: "acuityLakefront",
};

const getAreaName = (route: SwarmRoute) =>
  AREA_OVERRIDES[route] ?? route.charAt(0).toLowerCase() + route.slice(1);

const isHgss = (game: Gen4GameVersion) =>
  game === "HeartGold" || game === "SoulSilver";

type SwarmMarkerProps = {
  route: SwarmRoute;
  species: Species | undefined;
  selected: boolean;
  onClick: () => void;
};

const SwarmMarker = ({
  route,
  species,
  selected,
  onClick,
}: SwarmMarkerProps) => (
  <MapMarker
    trackerId={`select-swarm-${route}`}
    p={4}
    borderRadius={50}
    pr={selected ? 10 : 4}
    onClick={onClick}
  >
    {species != null && <MapSprite name={species} />}
    {selected && (
      <Typography.Text whiteSpace="nowrap" color="Success">
        Selected
      </Typography.Text>
    )}
  </MapMarker>
);

export const SwarmMap = () => {
  const { game } = useAtomValue(gen4SetupAtom);
  const [targetRoutes, setTargetRoutes] = useSwarmState();

  const hgss = isHgss(game);
  const areas = hgss ? JOHTO_KANTO_AREAS : SINNOH_AREAS;
  const routes: readonly SwarmRoute[] = gameRoutes[game];
  const mons: Partial<Record<SwarmRoute, Species>> = gameMons[game];

  const features = routes.flatMap((route): MapFeature[] => {
    const name = getAreaName(route);
    // DarkCave ha 3 aree con lo stesso nome: un marker per ognuna
    return areas
      .filter((area) => area.name === name)
      .map(
        (area): MapFeature => ({
          type: "point",
          point: getAreaCenter(area.points),
          node: (
            <MapKeepScale>
              <SwarmMarker
                route={route}
                species={mons[route]}
                selected={targetRoutes[game] === route}
                onClick={() => {
                  if (isGameRoute(game, route)) {
                    setTargetRoutes((prev) => ({ ...prev, [game]: route }));
                  }
                }}
              />
            </MapKeepScale>
          ),
        }),
      );
  });

  return hgss ? (
    <HgssMap features={features} />
  ) : (
    <SinnohMap features={features} />
  );
};
