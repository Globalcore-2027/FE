import type { MetadataRoute } from "next";

/** 홈 화면에 추가하면 주소창 없이 열린다 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "세이프 루트",
    short_name: "세이프 루트",
    description: "아이는 모험 지도를 따라 걷고, 부모는 어디까지 갔는지 알 수 있어요",
    lang: "ko",
    start_url: "/",
    display: "standalone",
    background_color: "#edf8f4",
    theme_color: "#edf8f4",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
