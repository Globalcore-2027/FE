import { NextResponse, type NextRequest } from "next/server";
import { exchangeCode, kakaoKeys, KakaoError } from "@/lib/server/kakao";
import { cookieOptions, saveSession, STATE } from "@/lib/server/kakaoCookie";

/** 카카오에서 돌아오는 곳. 결과만 주소에 붙여 설정 화면으로 보낸다 */
export async function GET(request: NextRequest) {
  const { origin, searchParams } = request.nextUrl;
  const back = (result: string) => {
    const res = NextResponse.redirect(`${origin}/parent/me/kakao?result=${result}`);
    res.cookies.set(STATE, "", { ...cookieOptions, maxAge: 0 });
    return res;
  };

  const keys = kakaoKeys();
  if (!keys) return back("off");
  const state = request.cookies.get(STATE)?.value;
  if (!state || state !== searchParams.get("state")) return back("fail");
  const code = searchParams.get("code");
  if (!code) return back(searchParams.get("error") === "access_denied" ? "cancel" : "fail");

  try {
    const { session, agreedAll } = await exchangeCode(keys, code, `${origin}/api/kakao/callback`);
    if (!agreedAll) return back("scope");
    const res = back("ok");
    saveSession(res, keys, session);
    return res;
  } catch (e) {
    console.error("카카오 로그인 실패", e instanceof KakaoError ? e.message : (e as Error).name);
    return back("fail");
  }
}
