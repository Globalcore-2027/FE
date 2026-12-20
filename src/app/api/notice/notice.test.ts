import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { toChanges } from "@/lib/notice";
import { POST } from "./route";

const TODAY = "2026-12-15";
const row = (date: string, time: string | null = "12:40") => ({ date, time, reason: "교직원 연수", quote: "12시 40분에 하교합니다." });
const openai = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
const answer = (changes: unknown, status = "completed") => Response.json({ status, output: [{ content: [{ type: "output_text", text: JSON.stringify({ changes }) }] }] });
const post = (body: unknown, site = "same-origin") => POST(new Request("https://saferoute.test/api/notice", { method: "POST", headers: { "sec-fetch-site": site }, body: JSON.stringify(body) }));
const photo = { image: "data:image/jpeg;base64,AAAA", today: TODAY };

beforeEach(() => {
  vi.stubEnv("OPENAI_API_KEY", "key");
  vi.stubGlobal("fetch", openai);
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  openai.mockReset();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("하교로 볼 수 없는 시각은 비워 보호자가 정하게 한다", () => {
  expect(toChanges([row("2026-12-16")], TODAY)[0].minute).toBe(760);
  expect(toChanges([row("2026-12-16", "09:00")], TODAY)[0].minute).toBeNull();
  expect(toChanges([row("2026-12-16", null)], TODAY)[0].minute).toBeNull();
});

it("지난 날, 주말, 없는 날짜는 빼고 날짜순으로 둔다", () => {
  const rows = [row("2026-12-18"), row("2026-12-14"), row("2026-12-19"), row("2026-02-30"), row("12월 16일"), row("2026-12-16")];
  expect(toChanges(rows, TODAY).map((c) => c.date)).toEqual(["2026-12-16", "2026-12-18"]);
});

it("사진을 저장하지 않게 요청하고 읽은 일정을 돌려준다", async () => {
  openai.mockResolvedValueOnce(answer([row("2026-12-16")]));
  const res = await post(photo);
  expect(res.status).toBe(200);
  expect(((await res.json()) as { changes: unknown[] }).changes).toHaveLength(1);
  expect(JSON.parse(openai.mock.lastCall![1].body as string)).toMatchObject({ store: false });
});

it("다른 사이트의 요청과 사진이 아닌 것은 보내지 않는다", async () => {
  expect((await post(photo, "cross-site")).status).toBe(403);
  expect((await post({ ...photo, image: "https://example.test/a.jpg" })).status).toBe(400);
  expect((await post(null)).status).toBe(400);
  expect(openai).not.toHaveBeenCalled();
});

it("키가 없으면 503, 읽지 못하면 502로 알린다", async () => {
  openai.mockResolvedValueOnce(new Response("", { status: 429 }));
  expect((await post(photo)).status).toBe(502);
  openai.mockResolvedValueOnce(answer([], "incomplete"));
  expect((await post(photo)).status).toBe(502);
  vi.stubEnv("OPENAI_API_KEY", "");
  expect((await post(photo)).status).toBe(503);
});
