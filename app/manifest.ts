import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Dantseva",
    short_name: "Dantseva",
    description: "Assistive pregnancy tracking and OPD digitisation for OB-GYN practices.",
    start_url: "/today",
    display: "standalone",
    background_color: "#e4f2f7",
    theme_color: "#e4f2f7",
    icons: [
      {
        src: "/logo.jpg",
        sizes: "512x512",
        type: "image/jpeg",
        purpose: "any",
      },
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
