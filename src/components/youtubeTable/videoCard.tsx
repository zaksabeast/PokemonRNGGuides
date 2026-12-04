import styled from "@emotion/styled";
import { Flex } from "../flex";
import { Typography } from "../typography";
import { type YouTubeVideo } from "./types";

const youTubeThumbnailUrl = (id: string) => {
  return `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
};

const VideoCard = styled.button(({ theme }) => ({
  ...theme.interactive,
  display: "flex",
  alignItems: "center",
  gap: 20,
  padding: "0 16px 0 0",
  overflow: "hidden",
  font: "inherit",
  textAlign: "left",
  color: theme.token.colorText,
  backgroundColor: theme.token.colorFillQuaternary,
  border: `1px solid ${theme.token.colorBorder}`,
  borderRadius: theme.shape.large,
  ":hover": {
    backgroundColor: theme.token.colorFillTertiary,
  },
  "&[aria-pressed='true']": {
    borderColor: theme.token.colorPrimary,
  },
  [theme.containerQueries.mobile]: {
    gap: 12,
    padding: "0 12px 0 0",
  },
}));

const Thumbnail = styled.span<{ backgroundImage: string }>(
  ({ theme, backgroundImage }) => ({
    flexShrink: 0,
    alignSelf: "stretch",
    width: "clamp(120px, 42%, 240px)",
    aspectRatio: "16 / 9",
    backgroundColor: theme.token.colorFillSecondary,
    backgroundSize: "cover",
    backgroundPosition: "center",
    backgroundImage,
    [theme.containerQueries.mobile]: {
      width: 152,
    },
  }),
);

const VideoText = styled(Flex)(({ theme }) => ({
  flex: 1,
  minWidth: 0,
  paddingBlock: 12,
  overflowWrap: "anywhere",
  [theme.containerQueries.mobile]: {
    paddingBlock: 8,
  },
}));

const VideoTitle = styled(Typography.ItemTitle)(({ theme }) => ({
  [theme.containerQueries.mobile]: {
    display: "block",
    overflow: "hidden",
    whiteSpace: "nowrap",
    textOverflow: "ellipsis",
  },
}));

const VideoDescription = styled(Typography.Body)(({ theme }) => ({
  [theme.containerQueries.mobile]: {
    display: "-webkit-box",
    overflow: "hidden",
    WebkitBoxOrient: "vertical",
    WebkitLineClamp: 2,
  },
}));

type VideoCardButtonProps = {
  video: YouTubeVideo;
  isPlaying: boolean;
  onPlay: (video: YouTubeVideo) => void;
};

export const VideoCardButton = ({
  video,
  isPlaying,
  onPlay,
}: VideoCardButtonProps) => (
  <VideoCard
    type="button"
    aria-pressed={isPlaying}
    onClick={() => onPlay(video)}
  >
    <Thumbnail backgroundImage={`url(${youTubeThumbnailUrl(video.id)})`} />
    <VideoText vertical gap={2}>
      <VideoTitle>{video.title}</VideoTitle>
      {video.description != null && (
        <VideoDescription>{video.description}</VideoDescription>
      )}
    </VideoText>
  </VideoCard>
);
