"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import { CITY_SPOTS } from "@/lib/city";

type Raw = { zones: [number, number, string, string, number][] };

/** 색은 CSS 토큰에서 읽는다 */
const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

export default function CityMap() {
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let map: import("leaflet").Map | null = null;
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !el.current) return;
      map = L.map(el.current, { scrollWheelZoom: false }).setView([33.5057, 126.5398], 16);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "© OpenStreetMap",
      }).addTo(map);

      const zoneC = token("--color-accent-deep");
      const spotC = token("--color-accent-2");
      const newC = token("--color-mint-deep");

      // 공공데이터: 제주 어린이보호구역 (행안부 전국 표준데이터)
      try {
        const raw = (await (await fetch("/data/safety-jeju.json")).json()) as Raw;
        for (const [lat, lng, name] of raw.zones) {
          L.circle([lat, lng], { radius: 300, color: zoneC, weight: 1, fillOpacity: 0.06 })
            .bindTooltip(`어린이보호구역: ${name}`)
            .addTo(map);
        }
      } catch {
        /* 보호구역을 못 불러와도 거점은 보여 준다 */
      }

      const max = Math.max(...CITY_SPOTS.map((s) => s.taps));
      for (const s of CITY_SPOTS) {
        const c = s.id === "newpath" ? newC : spotC;
        L.circleMarker([s.lat, s.lng], {
          radius: 8 + 16 * Math.sqrt(s.taps / max),
          color: c,
          weight: 2,
          fillColor: c,
          fillOpacity: 0.45,
        })
          .bindTooltip(`${s.name} (${s.kind})<br>4주 도장 ${s.taps.toLocaleString("ko-KR")}개`)
          .addTo(map);
      }
    })();
    return () => {
      cancelled = true;
      map?.remove();
    };
  }, []);

  return <div ref={el} className="map" role="img" aria-label="데모 동네 지도. 거점별 도장 수와 어린이보호구역" />;
}
