import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/today",
    name: "Life OS",
    short_name: "Life OS",
    description: "Our 2027, from today's schedule up to the wheel.",
    start_url: "/today",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#2d3a22",
    theme_color: "#2d3a22",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Log gym", url: "/today?log=gym", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Log a run", url: "/today?log=run", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
