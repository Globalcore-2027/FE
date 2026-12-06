import { errorResponse, readSchedule } from "@/lib/ai";

export const maxDuration = 120;

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    text?: string;
    image?: { data?: string; mediaType?: string };
  } | null;
  const text = body?.text?.trim() || undefined;
  const image =
    body?.image?.data && body.image.mediaType && IMAGE_TYPES.includes(body.image.mediaType)
      ? { data: body.image.data, mediaType: body.image.mediaType }
      : undefined;
  if (!text && !image) return Response.json({ error: "사진이나 글을 넣어 주세요." }, { status: 400 });
  if ((text?.length ?? 0) > 8000) return Response.json({ error: "글이 너무 깁니다 (8천 자 이하)." }, { status: 400 });
  if ((image?.data.length ?? 0) > 7_000_000)
    return Response.json({ error: "사진이 너무 큽니다. 5MB 이하로 줄여 주세요." }, { status: 400 });
  try {
    return Response.json({ schedule: await readSchedule({ text, image }) });
  } catch (e) {
    return errorResponse(e);
  }
}
