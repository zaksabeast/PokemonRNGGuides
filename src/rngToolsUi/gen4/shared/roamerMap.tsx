import React from "react";
import styled from "@emotion/styled";
import { Flex, PokemonIcon, Typography } from "~/components";
import { RadioField } from "~/components/form";
import { useActiveRouteTranslations } from "~/hooks/useActiveRoute";
import type { HgssRoamerRoute, HgssRoamers, Species } from "~/rngTools";
// Roamer map from PokeFinder (https://github.com/Admiral-Fish/PokeFinder),
// Form/Images/roamers.png, GPL-3.0.
// Copyright (C) 2017-2024 by Admiral_Fish, bumba, and EzPzStreamz
import HgssRoamerMap from "~/assets/hgssRoamerMap.png";

type RouteSpot = HgssRoamerRoute & {
  /** Center of the route's numbered circle, as a percent of the image */
  x: number;
  y: number;
};

const ROUTE_SPOTS: RouteSpot[] = [
  { region: "Kanto", route: "Route1", x: 66.07, y: 56.36 },
  { region: "Kanto", route: "Route2", x: 66.07, y: 35.17 },
  { region: "Kanto", route: "Route3", x: 71.83, y: 17.8 },
  { region: "Kanto", route: "Route4", x: 79.76, y: 17.8 },
  { region: "Kanto", route: "Route5", x: 85.32, y: 29.66 },
  { region: "Kanto", route: "Route6", x: 85.52, y: 48.73 },
  { region: "Kanto", route: "Route7", x: 82.94, y: 41.53 },
  { region: "Kanto", route: "Route8", x: 91.27, y: 41.53 },
  { region: "Kanto", route: "Route9", x: 91.47, y: 23.73 },
  { region: "Kanto", route: "Route10", x: 94.84, y: 35.59 },
  { region: "Kanto", route: "Route11", x: 90.87, y: 55.08 },
  { region: "Kanto", route: "Route12", x: 94.84, y: 51.27 },
  { region: "Kanto", route: "Route13", x: 92.06, y: 65.68 },
  { region: "Kanto", route: "Route14", x: 90.08, y: 75.0 },
  { region: "Kanto", route: "Route15", x: 84.92, y: 76.69 },
  { region: "Kanto", route: "Route16", x: 74.4, y: 47.46 },
  { region: "Kanto", route: "Route17", x: 73.41, y: 61.02 },
  { region: "Kanto", route: "Route18", x: 74.4, y: 76.69 },
  { region: "Kanto", route: "Route19", x: 78.37, y: 85.59 },
  { region: "Kanto", route: "Route20", x: 69.84, y: 88.56 },
  { region: "Kanto", route: "Route21", x: 66.27, y: 78.81 },
  { region: "Kanto", route: "Route22", x: 60.32, y: 47.88 },
  { region: "Kanto", route: "Route24", x: 87.7, y: 8.47 },
  { region: "Kanto", route: "Route26", x: 56.75, y: 62.71 },
  { region: "Kanto", route: "Route28", x: 53.17, y: 46.61 },
  { region: "Johto", route: "Route29", x: 42.06, y: 72.03 },
  { region: "Johto", route: "Route30", x: 37.7, y: 58.47 },
  { region: "Johto", route: "Route31", x: 35.32, y: 47.46 },
  { region: "Johto", route: "Route32", x: 30.36, y: 61.86 },
  { region: "Johto", route: "Route33", x: 30.36, y: 82.63 },
  { region: "Johto", route: "Route34", x: 23.21, y: 74.58 },
  { region: "Johto", route: "Route35", x: 23.41, y: 50.42 },
  { region: "Johto", route: "Route36", x: 23.21, y: 41.95 },
  { region: "Johto", route: "Route37", x: 25.79, y: 35.59 },
  { region: "Johto", route: "Route38", x: 19.44, y: 29.66 },
  { region: "Johto", route: "Route39", x: 15.87, y: 35.17 },
  { region: "Johto", route: "Route42", x: 28.37, y: 28.81 },
  { region: "Johto", route: "Route43", x: 35.12, y: 21.19 },
  { region: "Johto", route: "Route44", x: 40.08, y: 29.66 },
  { region: "Johto", route: "Route45", x: 44.84, y: 47.88 },
  { region: "Johto", route: "Route46", x: 42.46, y: 64.41 },
];

// Width of a route circle as a percent of the image width
const SPOT_SIZE = 3.6;

export type RoamerMapTarget = "raikou" | "entei" | "lati";

const TARGETS = ["raikou", "entei", "lati"] as const;

const markerColors: Record<RoamerMapTarget, string> = {
  raikou: "var(--ant-color-warning)",
  entei: "var(--ant-color-error)",
  lati: "var(--ant-color-info)",
};

const MapFrame = styled.div({
  position: "relative",
  width: "100%",
  maxWidth: 760,
  "& img": {
    display: "block",
    width: "100%",
    height: "auto",
    imageRendering: "pixelated",
    borderRadius: 8,
  },
});

const Spot = styled.button({
  position: "absolute",
  width: `${SPOT_SIZE}%`,
  aspectRatio: "1",
  transform: "translate(-50%, -50%)",
  padding: 0,
  border: "none",
  borderRadius: "50%",
  background: "transparent",
  cursor: "pointer",
  // Lets markers size their icons to the circle
  containerType: "inline-size",
  "&:hover, &:focus-visible": {
    outline: "3px solid var(--ant-color-primary)",
    outlineOffset: 1,
  },
  "&:disabled": {
    cursor: "not-allowed",
    background: "var(--ant-color-bg-mask)",
  },
  "&:disabled:hover": {
    outline: "none",
  },
});

// Covers the route circle with a radius 25% larger than the circle.
// Two roamers on one route split it in half.
const MARKER_SCALE = 1.25;
const MARKER_INSET = `${((1 - MARKER_SCALE) / 2) * 100}%`;

const Markers = styled.span({
  position: "absolute",
  inset: MARKER_INSET,
  display: "flex",
  borderRadius: "50%",
  overflow: "hidden",
  pointerEvents: "none",
});

const SpotMarker = styled.span<{ color: string }>(({ color }) => ({
  flex: 1,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  overflow: "hidden",
  background: "var(--ant-color-bg-container)",
  boxShadow: `inset 0 0 0 2px ${color}`,
}));

// The icon sprite is sized in em, so scale it with the circle's width
const SpotIcon = styled(PokemonIcon)<{ $shared: boolean }>(({ $shared }) => ({
  fontSize: `${($shared ? 0.7 : 1) * MARKER_SCALE * 100}cqi`,
}));

const Marker = styled.span<{ color: string }>(({ color }) => ({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: 24,
  height: 24,
  borderRadius: "50%",
  background: "var(--ant-color-bg-container)",
  border: `2px solid ${color}`,
  color,
  fontSize: 11,
  fontWeight: 700,
  lineHeight: 1,
}));

const MARKER_ICON_SIZE = 22;

const getRouteTargets = (
  roamers: HgssRoamers,
  spot: HgssRoamerRoute,
): RoamerMapTarget[] => {
  const targets: RoamerMapTarget[] = [];
  if (spot.region === "Johto" && roamers.raikou === spot.route) {
    targets.push("raikou");
  }
  if (spot.region === "Johto" && roamers.entei === spot.route) {
    targets.push("entei");
  }
  if (spot.region === "Kanto" && roamers.lati === spot.route) {
    targets.push("lati");
  }
  return targets;
};

const canPlace = (target: RoamerMapTarget, spot: HgssRoamerRoute) => {
  switch (target) {
    case "raikou":
    case "entei":
      return spot.region === "Johto";
    case "lati":
      return spot.region === "Kanto";
  }
};

const toRoute = ({ region, route }: RouteSpot): HgssRoamerRoute =>
  region === "Johto" ? { region, route } : { region, route };

type Props = {
  /** Latias roams in HeartGold and Latios in SoulSilver */
  latiSpecies: Species;
  roamers: HgssRoamers;
  onChange: (roamers: Partial<HgssRoamers>) => void;
};

/** Pick a roamer, then click a route to place it there */
export const RoamerMapPicker = ({ latiSpecies, roamers, onChange }: Props) => {
  const t = useActiveRouteTranslations();
  const [target, setTarget] = React.useState<RoamerMapTarget>("raikou");

  const targetSpecies: Record<RoamerMapTarget, Species> = {
    raikou: "Raikou",
    entei: "Entei",
    lati: latiSpecies,
  };

  const renderMarkerContent = (value: RoamerMapTarget) => (
    <PokemonIcon species={targetSpecies[value]} size={MARKER_ICON_SIZE} />
  );

  const targetLabels: Record<RoamerMapTarget, string> = {
    raikou: t["Raikou"],
    entei: t["Entei"],
    lati: t["Latias/Latios"],
  };

  // Clicking the route a target is already on clears it
  const onClickRoute = (spot: HgssRoamerRoute) => {
    if (spot.region === "Johto" && target === "raikou") {
      onChange({
        raikou: roamers.raikou === spot.route ? undefined : spot.route,
      });
    } else if (spot.region === "Johto" && target === "entei") {
      onChange({
        entei: roamers.entei === spot.route ? undefined : spot.route,
      });
    } else if (spot.region === "Kanto" && target === "lati") {
      onChange({ lati: roamers.lati === spot.route ? undefined : spot.route });
    }
  };

  return (
    <Flex vertical gap={12}>
      <RadioField<RoamerMapTarget>
        label="Place on the map"
        cellSize="word"
        value={target}
        onChange={setTarget}
        options={TARGETS.map((value) => ({
          label: targetLabels[value],
          value,
        }))}
        helperText="Click a route number to place it there. Click the same route again to clear it."
      />
      <MapFrame>
        <img src={HgssRoamerMap} alt="Johto and Kanto roamer routes" />
        {ROUTE_SPOTS.map((spot) => {
          const route = toRoute(spot);
          const targets = getRouteTargets(roamers, route);
          const label = `${t[spot.route]} (${spot.region})`;
          return (
            <Spot
              key={`${spot.region}-${spot.route}`}
              type="button"
              style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
              disabled={!canPlace(target, route)}
              aria-label={label}
              title={label}
              onClick={() => onClickRoute(route)}
            >
              {targets.length > 0 && (
                <Markers>
                  {targets.map((placed) => (
                    <SpotMarker key={placed} color={markerColors[placed]}>
                      <SpotIcon
                        species={targetSpecies[placed]}
                        $shared={targets.length > 1}
                      />
                    </SpotMarker>
                  ))}
                </Markers>
              )}
            </Spot>
          );
        })}
      </MapFrame>
      <Flex gap={12} wrap>
        {TARGETS.map((value) => (
          <Flex key={value} gap={4} align="center">
            <Marker color={markerColors[value]}>
              {renderMarkerContent(value)}
            </Marker>
            <Typography.Text>{targetLabels[value]}</Typography.Text>
          </Flex>
        ))}
      </Flex>
      <Typography.Text type="secondary">
        Map from{" "}
        <a href="https://github.com/Admiral-Fish/PokeFinder">PokeFinder</a>.
      </Typography.Text>
    </Flex>
  );
};
