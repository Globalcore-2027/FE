import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { authorizeUrl, kakaoKeys } from "@/lib/server/kakao";
import { cookieOptions, STATE } from "@/lib/server/kakaoCookie";

/** 카카오 동의 화면으로 보낸다 */
export async function GET(request: NextRequest) {
  const { origin } = request.nextUrl;
  const keys = kakaoKeys();
  if (!keys) return NextResponse.redirect(`${origin}/parent/me/kakao?result=off`);

  // 돌아왔을 때 이 브라우저가 시작한 로그인인지 확인한다
  const state = randomUUID();
  const res = NextResponse.redirect(authorizeUrl(keys, `${origin}/api/kakao/callback`, state));
  res.cookies.set(STATE, state, { ...cookieOptions, maxAge: 600 });
  return res;
}
