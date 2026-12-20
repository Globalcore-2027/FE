import { SPOTS } from "@/lib/route";

const DAY = 86_400;
/** OpenStreetMap 도보 경로(FOSSGIS 운영 OSRM). 키가 필요 없다 */
const FOOT = "https://routing.openstreetmap.de/routed-foot/route/v1/foot";

/** 거점 코드 순서대로 실제 보행 길을 받아 온다. 좌표는 받지 않고 보호자가 정한 거점 코드만 받는다 */
export async function GET(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site") return Response.json({ message: "이 화면에서만 쓸 수 있어요." }, { status: 403 });
  const codes = (new URL(request.url).searchParams.get("codes") ?? "").split(",").filter(Boolean);
  const spots = codes.map((c) => SPOTS.find((s) => s.code === c));
  if (codes.length < 2 || codes.length > 10 || spots.some((s) => !s)) return Response.json({ message: "거점이 올바르지 않아요." }, { status: 400 });

  const points = spots.map((s) => `${s!.lng},${s!.lat}`).join(";");
  try {
    const res = await fetch(`${FOOT}/${points}?overview=full&geometries=geojson`, { next: { revalidate: DAY }, signal: AbortSignal.timeout(6_000) });
    if (!res.ok) throw new Error(`도보 경로 ${res.status}`);
    const body = (await res.json()) as { code?: string; routes?: { distance: number; duration: number; geometry: { coordinates: [number, number][] } }[] };
    const route = body.routes?.[0];
    if (body.code !== "Ok" || !route) throw new Error(`도보 경로 ${body.code}`);
    return Response.json({ path: route.geometry.coordinates.map(([lng, lat]) => [lat, lng]), distanceM: Math.round(route.distance) });
  } catch (e) {
    console.error("도보 경로 실패", (e as Error).message.startsWith("도보") ? (e as Error).message : (e as Error).name);
    return Response.json({ message: "길을 받아 오지 못했어요." }, { status: 502 });
  }
}
