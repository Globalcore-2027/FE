"use client";

import { useEffect, useRef, useState } from "react";
import { spotsOf, type Spot } from "@/lib/route";
import RouteMap from "./RouteMap";

/** 카카오 지도 JavaScript 키. 브라우저에 그대로 보이는 공개 키이고, 카카오 콘솔에 등록한 도메인에서만 열린다 */
const KEY = process.env.NEXT_PUBLIC_KAKAO_MAP_KEY;

/* 카카오 지도 SDK에서 쓰는 만큼만 적는다 */
interface LatLngObj {
  readonly brand: "LatLng";
}
interface KakaoMaps {
  load(done: () => void): void;
  LatLng: new (lat: number, lng: number) => LatLngObj;
  LatLngBounds: new () => { extend(p: LatLngObj): void };
  Map: new (el: HTMLElement, options: { center: LatLngObj; level: number; draggable?: boolean }) => { setBounds(b: unknown, ...pad: number[]): void; relayout(): void };
  Polyline: new (o: { map: unknown; path: LatLngObj[]; strokeWeight: number; strokeColor: string; strokeOpacity: number; zIndex?: number }) => unknown;
  CustomOverlay: new (o: { map: unknown; position: LatLngObj; content: HTMLElement; yAnchor?: number; zIndex?: number }) => unknown;
}
declare global {
  interface Window {
    kakao?: { maps: KakaoMaps };
  }
}

let loading: Promise<KakaoMaps> | null = null;

/** SDK를 한 번만 불러온다 */
function loadKakao(key: string): Promise<KakaoMaps> {
  loading ??= new Promise<KakaoMaps>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(key)}&autoload=false`;
    script.async = true;
    script.onload = () => (window.kakao ? window.kakao.maps.load(() => resolve(window.kakao!.maps)) : reject(new Error("카카오 지도 없음")));
    script.onerror = () => reject(new Error("카카오 지도를 불러오지 못함"));
    document.head.append(script);
  }).catch((e: unknown) => {
    loading = null;
    throw e;
  });
  return loading;
}

/** 거점 코드 순서대로 실제 보행 길을 받는다. 실패하면 null */
async function walkingPath(codes: string[]): Promise<[number, number][] | null> {
  try {
    const res = await fetch(`/api/route/path?codes=${codes.map(encodeURIComponent).join(",")}`);
    if (!res.ok) return null;
    return ((await res.json()) as { path: [number, number][] }).path;
  } catch {
    return null;
  }
}

const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/** 거점 점과 이름표. 색은 CSS 클래스로 정한다 */
function marker(spot: Spot, end: boolean) {
  const el = document.createElement("span");
  el.className = end ? "p-kmap__end" : "p-kmap__spot";
  el.setAttribute("aria-hidden", "true");
  if (end) el.textContent = spot.code === "home" ? "집" : "학교";
  return el;
}

/** 실제 지도 위에 귀갓길을 그린다. 키가 없거나 불러오지 못하면 약도로 보여 준다 */
export default function KakaoRouteMap({ codes, others }: { codes: string[]; others: string[][] }) {
  const box = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const key = [codes, ...others].map((c) => c.join(",")).join("|");

  useEffect(() => {
    if (!KEY || !box.current) return;
    let alive = true;
    const el = box.current;
    loadKakao(KEY)
      .then((maps) => {
        if (!alive) return;
        el.replaceChildren();
        const lines = [codes, ...others].map(spotsOf);
        const [main] = lines;
        const at = (s: Spot) => new maps.LatLng(s.lat, s.lng);
        const map = new maps.Map(el, { center: at(main[0]), level: 4 });
        const bounds = new maps.LatLngBounds();
        lines.flat().forEach((s) => bounds.extend(at(s)));
        main.forEach((s, i) => new maps.CustomOverlay({ map, position: at(s), content: marker(s, i === 0 || i === main.length - 1), yAnchor: 0.5, zIndex: 3 }));
        map.setBounds(bounds, 40, 40, 40, 40);
        // 실제 보행 길을 받아 그린다. 받지 못하면 거점 사이를 직선으로 잇는다
        const draw = async (line: Spot[], main: boolean) => {
          const walked = await walkingPath(line.map((s) => s.code));
          if (!alive) return;
          const path = walked ? walked.map(([lat, lng]) => new maps.LatLng(lat, lng)) : line.map(at);
          new maps.Polyline({ map, path, strokeWeight: main ? 7 : 5, strokeColor: token(main ? "--p-green" : "--gray-400"), strokeOpacity: main ? 1 : 0.9, zIndex: main ? 2 : 1 });
        };
        lines.slice(1).forEach((line) => void draw(line, false));
        void draw(main, true);
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
    // codes와 others는 key로 비교한다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (!KEY || failed) return <RouteMap codes={codes} others={others} />;
  const names = spotsOf(codes).map((s) => s.name).join(", ");
  return <div ref={box} className="p-kmap" role="img" aria-label={`${names} 순서로 지나는 길`} />;
}
