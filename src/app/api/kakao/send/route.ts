import { NextResponse, type NextRequest } from "next/server";
import { isAlertKind } from "@/lib/kakao";
import { sendAlert } from "@/lib/server/kakao";
import { withSession } from "@/lib/server/kakaoCookie";

/** 정해 둔 알림 하나를 친구 한 명에게 보낸다. 글은 받지 않고 종류만 받는다 */
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as { kind?: unknown; to?: unknown } | null;
  const kind = body?.kind;
  const to = body?.to;
  if (!isAlertKind(kind) || typeof to !== "string" || !/^[\w+/=-]{1,100}$/.test(to)) {
    return NextResponse.json({ message: "보낼 내용이 올바르지 않아요." }, { status: 400 });
  }
  return withSession(request, async (session) => {
    if (await sendAlert(session, to, kind, request.nextUrl.origin)) return NextResponse.json({ sent: true });
    return NextResponse.json({ message: "카카오톡이 전해지지 않았어요." }, { status: 502 });
  });
}
