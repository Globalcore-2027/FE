import type { KakaoPlace } from "@/lib/care";

const DAY = 86_400;
/** 카카오맵에서 초등 돌봄기관을 찾을 때 쓰는 이름 */
const KEYWORDS = ["다함께돌봄센터", "지역아동센터", "우리동네키움센터"];
const RADIUS_M = 3_000;

interface Doc {
  id: string;
  place_name: string;
  phone: string;
  road_address_name: string;
  address_name: string;
  x: string;
  y: string;
  place_url: string;
}

async function search(key: string, keyword: string, lat: number, lng: number): Promise<KakaoPlace[]> {
  const query = new URLSearchParams({ query: keyword, x: String(lng), y: String(lat), radius: String(RADIUS_M), sort: "distance", size: "15" });
  const res = await fetch(`https://dapi.kakao.com/v2/local/search/keyword.json?${query}`, { headers: { Authorization: `KakaoAK ${key}` }, next: { revalidate: DAY }, signal: AbortSignal.timeout(5_000) });
  if (!res.ok) throw new Error(`카카오 장소 ${res.status}`);
  const docs = ((await res.json()) as { documents?: Doc[] }).documents ?? [];
  return docs.map((d) => ({ id: `kakao-${d.id}`, name: d.place_name, kind: keyword, phone: d.phone, address: d.road_address_name || d.address_name, lat: Number(d.y), lng: Number(d.x), url: d.place_url }));
}

/** 보호자가 정한 학교 거점 근처의 돌봄기관을 카카오맵에서 찾는다. 아이 위치는 받지 않는다 */
export async function GET(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site") return Response.json({ message: "이 화면에서만 쓸 수 있어요." }, { status: 403 });
  const params = new URL(request.url).searchParams;
  const lat = Number(params.get("lat"));
  const lng = Number(params.get("lng"));
  if (!(lat > 33 && lat < 39 && lng > 124 && lng < 132)) return Response.json({ message: "위치가 올바르지 않아요." }, { status: 400 });
  const key = process.env.KAKAO_REST_API_KEY;
  if (!key) return Response.json({ message: "카카오 키가 없어요." }, { status: 503 });

  const results = await Promise.allSettled(KEYWORDS.map((k) => search(key, k, lat, lng)));
  const found = results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  if (found.length === 0 && results.every((r) => r.status === "rejected")) {
    console.error("카카오 장소 검색 실패", (results[0] as PromiseRejectedResult).reason?.message);
    return Response.json({ message: "카카오맵에서 기관을 찾지 못했어요." }, { status: 502 });
  }
  // 여러 이름으로 찾아 같은 곳이 겹치면 한 번만 둔다
  const places = [...new Map(found.map((p) => [p.id, p])).values()];
  return Response.json({ places });
}
