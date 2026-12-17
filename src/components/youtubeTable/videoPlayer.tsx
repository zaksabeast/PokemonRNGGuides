import styled from "@emotion/styled";
import { Button } from "../button";
import { Card } from "../card";
import { Flex } from "../flex";
import { Icon } from "../icons";
import { Typography } from "../typography";
import { playLiteYoutube } from "./liteYoutube";
import { type YouTubeVideo } from "./types";

const PlayerFrame = styled.div(({ theme }) => ({
  "& lite-youtube": {
    width: "100%",
    maxWidth: "none",
    overflow: "hidden",
    borderRadius: theme.shape.medium,
    backgroundColor: theme.token.colorFillQuaternary,
  },
}));

const startPlaying = (element: HTMLElement | null) => {
  if (element == null) {
    return;
  }

  void playLiteYoutube(element);
};

type VideoPlayerProps = {
  video: YouTubeVideo;
  onClose: () => void;
};

export const VideoPlayer = ({ video, onClose }: VideoPlayerProps) => (
  <Card>
    <Flex vertical gap={12}>
      <Flex justify="space-between" align="center" gap={8}>
        <Typography.ItemTitle>{video.title}</Typography.ItemTitle>
        <Button
          trackerId="close_video_player"
          aria-label="Close video"
          type="text"
          icon={<Icon name="Close" />}
          onClick={onClose}
        />
      </Flex>
      <PlayerFrame>
        <lite-youtube
          key={video.id}
          videoid={video.id}
          playlabel={video.title}
          ref={startPlaying}
        />
      </PlayerFrame>
    </Flex>
  </Card>
);
