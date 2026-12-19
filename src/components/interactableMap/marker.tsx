import { Button, ButtonProps } from "../button";
import styled from "@emotion/styled";

const MARKER_TIP_HEIGHT = 8;

const TextButton = (props: ButtonProps) => {
  return <Button type="text" height="unset" {...props} />;
};

export const MapMarker = styled(TextButton)<{ onClick?: () => void }>(
  ({ theme, onClick }) => ({
    "&&&": {
      marginBottom: MARKER_TIP_HEIGHT,
      cursor: onClick != null ? "pointer" : "default",
      backgroundColor: theme.token.colorWhite,
      transition: "filter 0.3s ease-in-out",
      filter: `drop-shadow(0 1px 0 rgba(0,0,0,0.25))
    drop-shadow(0 3px 6px rgba(0,0,0,0.2))`,
      ":hover": {
        backgroundColor: theme.token.colorWhite,
        filter: `drop-shadow(0 1px 0 rgba(0,0,0,0.18))
    drop-shadow(0 2px 4px rgba(0,0,0,0.22))
    drop-shadow(0 6px 10px rgba(0,0,0,0.18))`,
      },
    },
    "::after": {
      content: '""',
      position: "absolute",
      bottom: -MARKER_TIP_HEIGHT,
      left: "50%",
      transform: "translateX(-50%)",
      width: 10,
      height: 10,
      background: theme.token.colorWhite,
      clipPath: "polygon(50% 100%, 0 0, 100% 0)",
    },
  }),
);
