import "lite-youtube-embed/src/lite-yt-embed.css";

// The library registers the custom element on import and needs the DOM,
// so it's loaded after the element mounts in the browser instead of during prerender.
const loadLiteYoutube = () => import("lite-youtube-embed");

export const playLiteYoutube = async (element: HTMLElement) => {
  await loadLiteYoutube();

  if ("activate" in element && typeof element.activate === "function") {
    element.activate();
  }
};
