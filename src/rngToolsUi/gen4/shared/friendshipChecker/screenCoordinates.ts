import type { VecFx32 } from "~/rngTools";

const FX32_ONE = 4096;

const SCREEN_LEFT_PIXEL = 16;
const SCREEN_TOP_PIXEL = 16;
export const SCREEN_WIDTH_PIXELS = 192;
export const SCREEN_HEIGHT_PIXELS = 160;

export const toPercent = (pixels: number, totalPixels: number) => {
  return (pixels / totalPixels) * 100;
};

type ScreenPixels = {
  x: number;
  y: number;
};

export const toScreenPixels = (position: VecFx32): ScreenPixels => ({
  x: position.x / FX32_ONE - SCREEN_LEFT_PIXEL,
  y: position.y / FX32_ONE - SCREEN_TOP_PIXEL,
});
