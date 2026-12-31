import type { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Tan Hng Wu — Software Engineer Portfolio",
    short_name: "HngWu Portfolio",
    description:
      "Cinematic dual-mode portfolio showcasing software engineering systems, experience, and interactive 3D engineering.",
    start_url: "/",
    display: "standalone",
    background_color: "#080808",
    theme_color: "#080808",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  }
}
