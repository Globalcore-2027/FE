import { cookies } from "next/headers";
import type { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const back = (q: string) => Response.redirect(new URL(`/parent/kakao?kakao=${q}`, origin));
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const store = await cookies();
  const expected = store.get("kakao_state")?.value;
  store.delete("kakao_state");
  if (!code || !state || state !== expected) return back("fail");

  const form = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: process.env.KAKAO_REST_API_KEY ?? "",
    redirect_uri: `${origin}/api/kakao/callback`,
    code,
  });
  if (process.env.KAKAO_CLIENT_SECRET) form.set("client_secret", process.env.KAKAO_CLIENT_SECRET);
  const res = await fetch("https://kauth.kakao.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded;charset=utf-8" },
    body: form,
  });
  if (!res.ok) return back("fail");
  const token = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!token.access_token) return back("fail");
  store.set("kakao_token", token.access_token, {
    httpOnly: true,
    sameSite: "lax",
    secure: true,
    maxAge: Math.min(token.expires_in ?? 3600, 6 * 3600),
    path: "/",
  });
  return back("ok");
}
