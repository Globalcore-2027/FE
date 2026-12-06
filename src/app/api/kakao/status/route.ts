import { cookies } from "next/headers";

export async function GET() {
  return Response.json({
    configured: Boolean(process.env.KAKAO_REST_API_KEY),
    connected: Boolean((await cookies()).get("kakao_token")?.value),
  });
}
