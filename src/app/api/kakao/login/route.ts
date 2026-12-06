import { cookies } from "next/headers";
import type { NextRequest } from "next/server";

/** 카카오 로그인으로 보낸다. '카카오톡 메시지 전송'(talk_message) 동의를 받아 부모 본인 카톡으로 알림을 보낸다 */
export async function GET(request: NextRequest) {
  const key = process.env.KAKAO_REST_API_KEY;
  if (!key) return Response.redirect(new URL("/parent/kakao?kakao=nokey", request.nextUrl.origin));
  const state = crypto.randomUUID();
  (await cookies()).set("kakao_state", state, { httpOnly: true, sameSite: "lax", secure: true, maxAge: 600, path: "/" });
  const url = new URL("https://kauth.kakao.com/oauth/authorize");
  url.searchParams.set("client_id", key);
  url.searchParams.set("redirect_uri", `${request.nextUrl.origin}/api/kakao/callback`);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "talk_message");
  url.searchParams.set("state", state);
  return Response.redirect(url);
}
