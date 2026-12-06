import { cookies } from "next/headers";
import type { NextRequest } from "next/server";

/** 카카오톡 '나에게 보내기'. 실제 서비스는 비즈니스 채널 알림톡을 쓴다(사업자 등록, 템플릿 심사 필요) */
export async function POST(request: NextRequest) {
  const token = (await cookies()).get("kakao_token")?.value;
  if (!token) return Response.json({ error: "카카오 연결이 필요합니다." }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { text?: string } | null;
  const text = body?.text?.trim();
  if (!text) return Response.json({ error: "보낼 내용이 없습니다." }, { status: 400 });

  const link = `${request.nextUrl.origin}/parent`;
  const template = {
    object_type: "text",
    text: `[세이프 루트]\n${text}`.slice(0, 200),
    link: { web_url: link, mobile_web_url: link },
    button_title: "하굣길 보기",
  };
  const res = await fetch("https://kapi.kakao.com/v2/api/talk/memo/default/send", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/x-www-form-urlencoded;charset=utf-8",
    },
    body: new URLSearchParams({ template_object: JSON.stringify(template) }),
  });
  if (res.status === 401) {
    (await cookies()).delete("kakao_token");
    return Response.json({ error: "카카오 연결이 만료됐습니다. 다시 연결해 주세요." }, { status: 401 });
  }
  if (!res.ok) return Response.json({ error: `카카오 전송 실패 (${res.status})` }, { status: 502 });
  return Response.json({ ok: true });
}
