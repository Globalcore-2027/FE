import { toChanges } from "@/lib/notice";
import { readNoticeImage } from "@/lib/server/openai";

export const maxDuration = 60;
/** Vercel 함수가 받을 수 있는 크기(4.5MB)보다 조금 작게 막는다 */
const MAX_LENGTH = 4_000_000;

const fail = (status: number, message: string) => Response.json({ message }, { status });

/** 가정통신문 사진 한 장을 읽는다. 사진은 저장하거나 로그로 남기지 않는다 */
export async function POST(request: Request) {
  // 다른 사이트가 우리 키로 읽지 못하게 한다
  if (request.headers.get("sec-fetch-site") !== "same-origin") return fail(403, "이 화면에서만 쓸 수 있어요.");
  const body = (await request.json().catch(() => null)) as { image?: unknown; today?: unknown } | null;
  const image = body?.image;
  const today = body?.today;
  if (typeof image !== "string" || !/^data:image\/jpeg;base64,[\w+/=]+$/.test(image) || typeof today !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(today)) {
    return fail(400, "사진을 다시 골라 주세요.");
  }
  if (image.length > MAX_LENGTH) return fail(413, "사진이 너무 커요.");
  const key = process.env.OPENAI_API_KEY;
  if (!key) return fail(503, "통신문을 읽을 키가 없어요.");

  try {
    return Response.json({ changes: toChanges(await readNoticeImage(key, image, today), today) });
  } catch (e) {
    console.error("통신문 읽기 실패", (e as Error).name, (e as Error).message.startsWith("OpenAI") ? (e as Error).message : "");
    return fail(502, "통신문을 읽지 못했어요. 잠시 후 다시 해 주세요.");
  }
}
