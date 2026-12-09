import type React from "react";
import styled from "@emotion/styled";
import { poketchColors } from "./colors";
import { CANVAS_HEIGHT_PIXELS, CANVAS_WIDTH_PIXELS } from "./poketchPlayback";
import {
  SCREEN_HEIGHT_PIXELS,
  SCREEN_WIDTH_PIXELS,
  toPercent,
} from "./screenCoordinates";

const GRID_CELL_PIXELS = 16;

const SCREEN_CORNER_RADIUS_PIXELS = 4;

const gridLine = `${poketchColors.gridLine} 0 1px, transparent 1px`;

const Screen = styled.canvas({
  display: "block",
  width: "100%",
  aspectRatio: `${SCREEN_WIDTH_PIXELS} / ${SCREEN_HEIGHT_PIXELS}`,
  backgroundColor: poketchColors.screen,
  backgroundImage: `linear-gradient(90deg, ${gridLine}), linear-gradient(${gridLine})`,
  backgroundSize: `${toPercent(GRID_CELL_PIXELS, SCREEN_WIDTH_PIXELS)}% ${toPercent(GRID_CELL_PIXELS, SCREEN_HEIGHT_PIXELS)}%`,
  borderRadius: SCREEN_CORNER_RADIUS_PIXELS,
});

type Props = {
  canvasRef: React.Ref<HTMLCanvasElement>;
  label: string;
};

export const PoketchScreen = ({ canvasRef, label }: Props) => (
  <Screen
    ref={canvasRef}
    role="img"
    aria-label={label}
    width={CANVAS_WIDTH_PIXELS}
    height={CANVAS_HEIGHT_PIXELS}
  />
);
