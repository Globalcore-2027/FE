import { NextResponse, type NextRequest } from "next/server";
import { freshSession, kakaoKeys, KakaoError, type KakaoKeys, type KakaoSession } from "./kakao";
import { seal, unseal } from "./seal";

const SESSION = "saferoute-kakao";
export const STATE = "saferoute-kakao-state";
/** 카카오 리프레시 토큰 기한(약 두 달)에 맞춘다 */
const SESSION_AGE = 60 * 86_400;

export const cookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/api/kakao" };

export function saveSession(res: NextResponse, keys: KakaoKeys, session: KakaoSession) {
  res.cookies.set(SESSION, seal(session, keys.secret), { ...cookieOptions, maxAge: SESSION_AGE });
}

export function dropSession(res: NextResponse) {
  res.cookies.set(SESSION, "", { ...cookieOptions, maxAge: 0 });
  return res;
}

const fail = (status: number, message: string) => NextResponse.json({ message }, { status });

/** 로그인한 브라우저의 요청만 받아 처리하고, 새로 받은 토큰을 다시 담아 준다 */
export async function withSession(request: NextRequest, work: (session: KakaoSession) => Promise<NextResponse>): Promise<NextResponse> {
  const keys = kakaoKeys();
  if (!keys) return fail(503, "카카오 키가 없어요.");
  const saved = unseal<KakaoSession>(request.cookies.get(SESSION)?.value ?? "", keys.secret);
  if (!saved) return fail(401, "카카오톡을 먼저 연결해 주세요.");

  let session = saved;
  let res: NextResponse;
  try {
    session = await freshSession(keys, saved);
    res = await work(session);
  } catch (e) {
    if (e instanceof KakaoError && e.needsLogin) return dropSession(fail(401, "카카오톡을 다시 연결해 주세요."));
    // 오류 내용에 토큰이 섞이지 않게 종류만 남긴다
    console.error("카카오 요청 실패", e instanceof KakaoError ? e.message : (e as Error).name);
    res = fail(502, "카카오톡에 닿지 못했어요. 잠시 후 다시 해 주세요.");
  }
  if (session !== saved) saveSession(res, keys, session);
  return res;
}
