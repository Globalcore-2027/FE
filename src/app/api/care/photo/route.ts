const DAY = 86_400;

interface ImageDoc {
  thumbnail_url: string;
  doc_url: string;
  display_sitename: string;
}

/** 기관 이름으로 카카오 이미지 검색의 첫 사진을 찾는다. 사진은 저장하지 않고 주소와 출처만 돌려준다 */
export async function GET(request: Request) {
  // 다른 사이트가 우리 키로 검색하지 못하게 한다
  if (request.headers.get("sec-fetch-site") === "cross-site") return Response.json({ message: "이 화면에서만 쓸 수 있어요." }, { status: 403 });
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (query.length < 2 || query.length > 40) return Response.json({ message: "기관 이름이 필요해요." }, { status: 400 });
  const key = process.env.KAKAO_REST_API_KEY;
  if (!key) return Response.json({ photo: null });

  try {
    const res = await fetch(`https://dapi.kakao.com/v2/search/image?${new URLSearchParams({ query, size: "1", sort: "accuracy" })}`, {
      headers: { Authorization: `KakaoAK ${key}` },
      next: { revalidate: DAY },
      signal: AbortSignal.timeout(5_000),
    });
    if (!res.ok) throw new Error(`카카오 검색 ${res.status}`);
    const doc = ((await res.json()) as { documents?: ImageDoc[] }).documents?.[0];
    // 사진이 없는 기관은 그림 없이 보여 준다
    if (!doc || !doc.thumbnail_url.startsWith("https://")) return Response.json({ photo: null });
    return Response.json({ photo: { src: doc.thumbnail_url, source: doc.doc_url, site: doc.display_sitename || "카카오 검색" } });
  } catch (e) {
    console.error("기관 사진 검색 실패", (e as Error).message.startsWith("카카오") ? (e as Error).message : (e as Error).name);
    return Response.json({ photo: null });
  }
}
