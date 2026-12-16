import { NextResponse, type NextRequest } from "next/server";
import { listFriends } from "@/lib/server/kakao";
import { dropSession, withSession } from "@/lib/server/kakaoCookie";

/** 알림을 받을 수 있는 친구. 연결 상태도 이 응답으로 안다 */
export const GET = (request: NextRequest) => withSession(request, async (session) => NextResponse.json({ friends: await listFriends(session) }));

/** 이 브라우저의 카카오 연결을 끊는다 */
export const DELETE = () => dropSession(new NextResponse(null, { status: 204 }));
