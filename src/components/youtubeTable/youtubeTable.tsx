import React from "react";
import styled from "@emotion/styled";
import { withTags } from "../tagDetector/provider";
import { Flex } from "../flex";
import { Typography } from "../typography";
import { type YouTubeVideo } from "./types";
import { VideoCardButton } from "./videoCard";
import { VideoPlayer } from "./videoPlayer";

type YouTubeTableProps = {
  videos?: YouTubeVideo[];
};

const VIDEO_CARD_MIN_WIDTH = 280;
const VIDEO_CARD_GAP = 12;
const HALF_ROW_WIDTH = `(100% - ${VIDEO_CARD_GAP}px) / 2`;

const VideoCards = styled.div({
  display: "grid",
  gridTemplateColumns: `repeat(auto-fill, minmax(max(${VIDEO_CARD_MIN_WIDTH}px, ${HALF_ROW_WIDTH}), 1fr))`,
  gap: VIDEO_CARD_GAP,
});

export const YouTubeTable = withTags(
  ({ videos }: YouTubeTableProps) => {
    const [playingVideo, setPlayingVideo] = React.useState<YouTubeVideo | null>(
      null,
    );

    const safeVideos = videos ?? [];
    if (safeVideos.length === 0) {
      return null;
    }

    return (
      <Flex vertical gap={16}>
        <Typography.H3 level={2}>Prefer video?</Typography.H3>
        <VideoCards>
          {safeVideos.map((video) => (
            <VideoCardButton
              key={video.id}
              video={video}
              isPlaying={video.id === playingVideo?.id}
              onPlay={setPlayingVideo}
            />
          ))}
        </VideoCards>
        {playingVideo != null && (
          <VideoPlayer
            video={playingVideo}
            onClose={() => setPlayingVideo(null)}
          />
        )}
      </Flex>
    );
  },
  {
    video_guide: true,
  },
);
