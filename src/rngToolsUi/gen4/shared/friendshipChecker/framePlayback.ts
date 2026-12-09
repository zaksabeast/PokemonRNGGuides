import { NDS_SLOT1_FPS } from "~/utils/consts";

const MILLISECONDS_PER_SECOND = 1000;

export const playbackSpeeds = [1, 0.5, 0.25] as const;

export type PlaybackSpeed = (typeof playbackSpeeds)[number];

export const getNextPlaybackSpeed = (speed: PlaybackSpeed): PlaybackSpeed => {
  const nextIndex = (playbackSpeeds.indexOf(speed) + 1) % playbackSpeeds.length;
  return playbackSpeeds[nextIndex] ?? 1;
};

export type FramePlayer = {
  showFrames: (
    frameCount: number,
    drawFrame: (frameIndex: number) => void,
  ) => void;
  setPaused: (isPaused: boolean) => void;
  setSpeed: (speed: PlaybackSpeed) => void;
  replay: () => void;
  stepFrame: () => void;
  stop: () => void;
};

export const startFramePlayer = (): FramePlayer => {
  let frameCount = 0;
  let drawFrame = (_frameIndex: number) => {};
  let framePosition = 0;
  let isPaused = false;
  let speed: PlaybackSpeed = 1;
  let previousTime: number | null = null;
  let requestId = 0;

  const getElapsedFrames = (time: number) => {
    const elapsedMilliseconds = previousTime == null ? 0 : time - previousTime;
    const elapsedSeconds = elapsedMilliseconds / MILLISECONDS_PER_SECOND;

    return isPaused ? 0 : elapsedSeconds * NDS_SLOT1_FPS * speed;
  };

  const showFrameAt = (time: number) => {
    const elapsedFrames = getElapsedFrames(time);
    previousTime = time;
    framePosition =
      frameCount === 0 ? 0 : (framePosition + elapsedFrames) % frameCount;

    drawFrame(Math.floor(framePosition));
    requestId = requestAnimationFrame(showFrameAt);
  };

  requestId = requestAnimationFrame(showFrameAt);

  return {
    showFrames: (newFrameCount, newDrawFrame) => {
      frameCount = newFrameCount;
      drawFrame = newDrawFrame;
      framePosition = 0;
    },
    setPaused: (shouldPause) => {
      isPaused = shouldPause;
    },
    setSpeed: (newSpeed) => {
      speed = newSpeed;
    },
    replay: () => {
      framePosition = 0;
    },
    stepFrame: () => {
      framePosition =
        frameCount === 0 ? 0 : (Math.floor(framePosition) + 1) % frameCount;
    },
    stop: () => cancelAnimationFrame(requestId),
  };
};
