import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Taran Updates — News from the land of five rivers",
    short_name: "Taran Updates",
    description: "Live news from Punjab, India and the world in English, Hindi and Punjabi.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#161B33",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
