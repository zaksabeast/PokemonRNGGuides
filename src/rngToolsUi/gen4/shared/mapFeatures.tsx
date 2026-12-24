import {
  MapGlow,
  MapKeepScale,
  MapMarker,
  MapTooltip,
  type MapFeature,
  type Point,
} from "~/components";
import { MapSprite } from "./mapSprite";

export type FeatureTemplate = {
  name: string;
  label: string;
  points: Point[];
};

export const getAreaFeature = ({
  label,
  points,
}: FeatureTemplate): MapFeature => ({
  type: "polygon",
  points,
  node: (
    <MapTooltip title={label}>
      <MapGlow />
    </MapTooltip>
  ),
});

export const getAreaCenter = (points: Point[]): Point => ({
  x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
  y: points.reduce((sum, point) => sum + point.y, 0) / points.length,
});

export const getChatotFeature = (point: Point): MapFeature => ({
  type: "point",
  point,
  node: (
    <MapKeepScale>
      <MapMarker trackerId={`chatot-${point.x}-${point.y}`} p={4}>
        <MapSprite name="Chatot" />
      </MapMarker>
    </MapKeepScale>
  ),
});
