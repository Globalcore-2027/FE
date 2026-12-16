import { SAMPLE_NOTICE, schoolDay, toMinute, type NoticeChange } from "./schedule";
import { createStore } from "./storage";

/** 방금 읽은 통신문의 결과. 확인 화면으로 넘길 때 쓴다. 사진은 담지 않는다 */
export const noticeStore = createStore("saferoute-notice", { changes: [] as NoticeChange[], isSample: false });

/** AI가 돌려준 한 줄. 형식은 맞아도 값은 틀릴 수 있다 */
export interface NoticeRow {
  date: string;
  time: string | null;
  reason: string;
  quote: string;
}

const isDate = (text: string) => /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(Date.parse(text)) && new Date(text).toISOString().startsWith(text);

/** 수업이 있는 날만 남기고, 하교 시각으로 볼 수 없는 값은 보호자가 정하게 비운다 */
export function toChanges(rows: NoticeRow[], today: string): NoticeChange[] {
  const byDate = new Map<string, NoticeChange>();
  for (const { date, time, reason, quote } of rows) {
    if (!isDate(date) || date < today || !schoolDay(date, {})) continue;
    byDate.set(date, { id: date, date, minute: time ? toMinute(time) : null, reason: reason.slice(0, 20), quote: quote.slice(0, 80) });
  }
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

const CANNOT_SAVE = "이 브라우저에 저장할 수 없어요. 일반 창에서 열어 주세요.";
const MAX_SIDE = 1_800;

/** 글자를 읽을 만큼만 남기고 줄인다. 사진에 든 촬영 위치도 이때 빠진다 */
async function shrink(file: File): Promise<string> {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas.toDataURL("image/jpeg", 0.85);
}

/** 통신문을 읽어 결과를 담아 둔다. 실패하면 화면에 보여 줄 이유를 돌려준다 */
export async function readNotice(file: File, today: string): Promise<string | null> {
  let image: string;
  try {
    image = await shrink(file);
  } catch {
    return "이 사진은 열 수 없어요. 다른 사진으로 해 주세요.";
  }
  let res: Response;
  let body: { changes?: NoticeChange[]; message?: string };
  try {
    res = await fetch("/api/notice", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ image, today }), signal: AbortSignal.timeout(45_000) });
    body = await res.json();
  } catch {
    return "통신문을 읽지 못했어요. 잠시 후 다시 해 주세요.";
  }
  // 키를 넣기 전에는 예시 결과로 화면을 보여 준다
  if (res.status === 503) return noticeStore.set({ changes: SAMPLE_NOTICE, isSample: true }) ? null : CANNOT_SAVE;
  if (!res.ok || !body.changes) return body.message ?? "통신문을 읽지 못했어요. 잠시 후 다시 해 주세요.";
  if (body.changes.length === 0) return "바뀌는 하교 시각을 찾지 못했어요. 글자가 잘 보이게 다시 찍어 주세요.";
  return noticeStore.set({ changes: body.changes, isSample: false }) ? null : CANNOT_SAVE;
}
