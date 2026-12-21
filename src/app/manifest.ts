import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Hệ thống thi tìm hiểu pháp luật và nghiệp vụ Công an",
    short_name: "Thi pháp luật",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#c4121f",
    lang: "vi",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
