import type { CareCenter } from "@/lib/care";
import { toCenter, type SeoulRow } from "@/lib/seoulCare";

/** 우리동네키움센터와 지역아동센터 */
const SERVICES = ["TnFcltySttusInfo1001", "TnFcltySttusInfo1003"];
const DAY = 86_400;

async function load(service: string, key: string, district: string): Promise<CareCenter[]> {
  // 원본이 매월 바뀌므로 하루 동안 저장해 두고 쓴다
  const res = await fetch(`http://openapi.seoul.go.kr:8088/${key}/json/${service}/1/1000/`, { next: { revalidate: DAY }, signal: AbortSignal.timeout(10_000) });
  const body = (await res.json()) as Record<string, { row?: SeoulRow[] } | undefined>;
  const rows = body[service]?.row;
  if (!rows) throw new Error(`${service} 응답에 자료가 없다`);
  return rows.filter((row) => row.ATDRC_NM === district).map(toCenter).filter((c): c is CareCenter => c !== null);
}

/** 자치구의 초등 돌봄기관. 위치는 받지 않고 자치구 이름만 받는다. 거리는 화면에서 계산한다 */
export async function GET(request: Request) {
  const key = process.env.SEOUL_OPEN_API_KEY;
  const district = new URL(request.url).searchParams.get("district") ?? "";
  if (!/^[가-힣]{1,5}구$/.test(district)) return Response.json({ message: "자치구 이름이 필요해요." }, { status: 400 });
  if (!key) return Response.json({ message: "공공데이터 키가 없어요." }, { status: 503 });

  const results = await Promise.allSettled(SERVICES.map((s) => load(s, key, district)));
  const loaded = results.filter((r) => r.status === "fulfilled");
  // 오류에는 키가 든 주소가 섞일 수 있어 종류만 남긴다
  if (loaded.length < results.length) console.error("돌봄기관 조회 실패", results.length - loaded.length, "건");
  if (loaded.length === 0) return Response.json({ message: "돌봄기관을 불러오지 못했어요." }, { status: 502 });

  // 한쪽만 불러왔으면 화면에서 빠진 곳이 있다고 알린다
  return Response.json({ centers: loaded.flatMap((r) => r.value), partial: loaded.length < results.length });
}
