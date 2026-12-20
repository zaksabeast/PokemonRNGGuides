import { PixelImage } from "~/components";
import type { Species } from "~/rngTools";
import styled from "@emotion/styled";

const SpriteContainer = styled.div({
  width: 22,
  height: 22,
  overflow: "hidden",
});

const Sprite = styled(PixelImage)({
  position: "relative",
  top: -8,
  left: -10,
});

type MapSpriteProps = {
  name: Extract<Species, keyof typeof image> | "Chatot" | "Munchlax";
};

export const MapSprite = ({ name }: MapSpriteProps) => (
  <SpriteContainer>
    <Sprite name={name} />
  </SpriteContainer>
);
