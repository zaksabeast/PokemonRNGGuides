import React from "react";
import type { Facing, IconState, Species } from "~/rngTools";
import { getPokemonIconGridPosition } from "~/utils/pokemonIconGrid";
import {
  pokemonIconCellPixels,
  pokemonIconCells,
} from "~/utils/pokemonIconManifest";
import {
  type FramePlayer,
  getNextPlaybackSpeed,
  type PlaybackSpeed,
  startFramePlayer,
} from "./framePlayback";
import type { AnimationFrames } from "./progress";
import {
  SCREEN_HEIGHT_PIXELS,
  SCREEN_WIDTH_PIXELS,
  toScreenPixels,
} from "./screenCoordinates";

// The game draws its 32 px icons at 2x, but these icons fill more of their cell, so 48 px matches the size players see.
const ICON_SIZE_PIXELS = 48;

const CANVAS_PIXELS_PER_SCREEN_PIXEL = 4;
export const CANVAS_WIDTH_PIXELS =
  SCREEN_WIDTH_PIXELS * CANVAS_PIXELS_PER_SCREEN_PIXEL;
export const CANVAS_HEIGHT_PIXELS =
  SCREEN_HEIGHT_PIXELS * CANVAS_PIXELS_PER_SCREEN_PIXEL;
const CANVAS_ICON_SIZE_PIXELS =
  ICON_SIZE_PIXELS * CANVAS_PIXELS_PER_SCREEN_PIXEL;

const iconMirrors = {
  Left: 1,
  Right: -1,
} as const satisfies Record<Facing, number>;

const sheetImages = new Map<string, HTMLImageElement>();

const getSheetImage = (url: string): HTMLImageElement => {
  const cachedImage = sheetImages.get(url);
  if (cachedImage != null) {
    return cachedImage;
  }

  const image = new Image();
  image.src = url;
  sheetImages.set(url, image);

  return image;
};

const isImageLoaded = (image: HTMLImageElement) => {
  return image.complete && image.naturalWidth > 0;
};

const drawIcon = (
  context: CanvasRenderingContext2D,
  species: Species,
  state: IconState,
) => {
  const cell = pokemonIconCells[species];
  if (cell == null) {
    return;
  }

  const [sheet, index] = cell;
  const image = getSheetImage(sheet.url);
  if (!isImageLoaded(image)) {
    return;
  }

  const { column, row } = getPokemonIconGridPosition(index);
  const { x, y } = toScreenPixels(state.position);

  context.save();
  context.translate(
    x * CANVAS_PIXELS_PER_SCREEN_PIXEL,
    y * CANVAS_PIXELS_PER_SCREEN_PIXEL,
  );

  context.scale(iconMirrors[state.facing], 1);
  context.drawImage(
    image,
    column * pokemonIconCellPixels,
    row * pokemonIconCellPixels,
    pokemonIconCellPixels,
    pokemonIconCellPixels,
    -CANVAS_ICON_SIZE_PIXELS / 2,
    -CANVAS_ICON_SIZE_PIXELS / 2,
    CANVAS_ICON_SIZE_PIXELS,
    CANVAS_ICON_SIZE_PIXELS,
  );

  context.restore();
};

const drawIcons = (
  context: CanvasRenderingContext2D,
  party: readonly Species[],
  iconStates: readonly IconState[],
) => {
  context.clearRect(0, 0, CANVAS_WIDTH_PIXELS, CANVAS_HEIGHT_PIXELS);
  iconStates.forEach((state, slot) => {
    const species = party.at(slot);
    if (species != null) {
      drawIcon(context, species, state);
    }
  });
};

const getPixelArtContext = (
  canvas: HTMLCanvasElement | null,
): CanvasRenderingContext2D | null => {
  const context = canvas?.getContext("2d") ?? null;
  if (context != null) {
    context.imageSmoothingEnabled = false;
  }

  return context;
};

const drawOpens = (
  contexts: readonly (CanvasRenderingContext2D | null)[],
  party: readonly Species[],
  animationsByOpen: readonly AnimationFrames[],
  frameIndex: number,
) => {
  animationsByOpen.forEach((frames, openIndex) => {
    const context = contexts.at(openIndex);
    if (context != null) {
      drawIcons(context, party, frames.at(frameIndex) ?? []);
    }
  });
};

export type PoketchPlayback = {
  getCanvasRef: (openIndex: number) => React.RefCallback<HTMLCanvasElement>;
  isPaused: boolean;
  speed: PlaybackSpeed;
  togglePaused: () => void;
  changeSpeed: () => void;
  replay: () => void;
  stepFrame: () => void;
};

export const usePoketchPlayback = (
  party: readonly Species[],
  animationsByOpen: readonly AnimationFrames[],
): PoketchPlayback => {
  const canvasesRef = React.useRef<(HTMLCanvasElement | null)[]>([]);
  const playerRef = React.useRef<FramePlayer>(null);

  const [isPaused, setIsPaused] = React.useState(false);
  const [speed, setSpeed] = React.useState<PlaybackSpeed>(1);

  React.useEffect(() => {
    const player = startFramePlayer();
    playerRef.current = player;

    return () => {
      player.stop();
      playerRef.current = null;
    };
  }, []);

  React.useEffect(() => {
    const contexts = canvasesRef.current.map(getPixelArtContext);
    const frameCount = Math.max(
      0,
      ...animationsByOpen.map(({ length }) => length),
    );

    playerRef.current?.showFrames(frameCount, (frameIndex) => {
      drawOpens(contexts, party, animationsByOpen, frameIndex);
    });
  }, [party, animationsByOpen]);

  const getCanvasRef = (openIndex: number) => {
    return (canvas: HTMLCanvasElement | null) => {
      canvasesRef.current[openIndex] = canvas;
    };
  };

  const togglePaused = () => {
    playerRef.current?.setPaused(!isPaused);
    setIsPaused(!isPaused);
  };

  const changeSpeed = () => {
    const nextSpeed = getNextPlaybackSpeed(speed);
    playerRef.current?.setSpeed(nextSpeed);
    setSpeed(nextSpeed);
  };

  const stepFrame = () => {
    playerRef.current?.setPaused(true);
    playerRef.current?.stepFrame();
    setIsPaused(true);
  };

  return {
    getCanvasRef,
    isPaused,
    speed,
    togglePaused,
    changeSpeed,
    replay: () => playerRef.current?.replay(),
    stepFrame,
  };
};
