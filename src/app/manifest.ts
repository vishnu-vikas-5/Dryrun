import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Dryrun",
    short_name: "Dryrun",
    description: "See how it works. Then code it. Algorithm and code visualizer.",
    start_url: "/",
    display: "standalone",
    background_color: "#161512",
    theme_color: "#d4461c",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
