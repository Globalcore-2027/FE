import { NextRequest, type NextResponse } from "next/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { SELF } from "@/lib/kakao";
import { GET as callback } from "./callback/route";
import { GET as friends } from "./friends/route";
import { GET as login } from "./login/route";
import { POST as send } from "./send/route";

const ORIGIN = "https://saferoute.test";
const kakao = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
const json = (body: unknown, status = 200) => Response.json(body, { status });
const tokens = (expires_in = 21_599) => json({ access_token: "액세스", refresh_token: "리프레시", expires_in, scope: "friends talk_message" });
const cookiesOf = (res: NextResponse) => res.cookies.getAll().filter((c) => c.value).map((c) => `${c.name}=${c.value}`).join("; ");
const get = (path: string, cookie = "") => new NextRequest(`${ORIGIN}${path}`, { headers: { cookie } });
const post = (body: unknown, cookie = "") => new NextRequest(`${ORIGIN}/api/kakao/send`, { method: "POST", body: JSON.stringify(body), headers: { cookie } });
const resultOf = (res: Response) => new URL(res.headers.get("location")!).searchParams.get("result");

async function startLogin() {
  const res = await login(get("/api/kakao/login"));
  return { state: new URL(res.headers.get("location")!).searchParams.get("state"), cookie: cookiesOf(res) };
}

async function connect(expiresIn?: number) {
  const { state, cookie } = await startLogin();
  kakao.mockResolvedValueOnce(tokens(expiresIn));
  return callback(get(`/api/kakao/callback?code=abc&state=${state}`, cookie));
}

beforeEach(() => {
  vi.stubEnv("KAKAO_REST_API_KEY", "rest");
  vi.stubEnv("KAKAO_CLIENT_SECRET", "secret");
  vi.stubGlobal("fetch", kakao);
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  kakao.mockReset();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("로그인하면 토큰을 읽을 수 없는 쿠키로만 남긴다", async () => {
  const res = await connect();
  expect(resultOf(res)).toBe("ok");
  const header = res.headers.get("set-cookie")!;
  expect(header).toContain("HttpOnly");
  expect(decodeURIComponent(header)).not.toMatch(/액세스|리프레시/);
});

it("이 브라우저가 시작하지 않은 로그인은 받지 않는다", async () => {
  const { cookie } = await startLogin();
  expect(resultOf(await callback(get("/api/kakao/callback?code=abc&state=other", cookie)))).toBe("fail");
  expect(resultOf(await callback(get("/api/kakao/callback?code=abc")))).toBe("fail");
  expect(kakao).not.toHaveBeenCalled();
});

it("취소하거나 일부만 동의하면 연결하지 않는다", async () => {
  const { state, cookie } = await startLogin();
  expect(resultOf(await callback(get(`/api/kakao/callback?error=access_denied&state=${state}`, cookie)))).toBe("cancel");
  kakao.mockResolvedValueOnce(json({ access_token: "a", refresh_token: "b", expires_in: 10, scope: "friends" }));
  const res = await callback(get(`/api/kakao/callback?code=abc&state=${state}`, cookie));
  expect(resultOf(res)).toBe("scope");
  expect(cookiesOf(res)).toBe("");
});

it("키가 없으면 503, 연결하지 않았으면 401로 알린다", async () => {
  expect((await friends(get("/api/kakao/friends"))).status).toBe(401);
  vi.stubEnv("KAKAO_CLIENT_SECRET", "");
  expect((await friends(get("/api/kakao/friends"))).status).toBe(503);
});

it("친구의 이름과 보낼 때 쓸 값만 돌려준다", async () => {
  const cookie = cookiesOf(await connect());
  kakao.mockResolvedValueOnce(json({ elements: [{ uuid: "u1", profile_nickname: "보호자", id: 1234 }] }));
  expect(await (await friends(get("/api/kakao/friends", cookie))).json()).toEqual({ friends: [SELF, { uuid: "u1", name: "보호자" }], limited: false });
});

it("친구 목록 권한이 없으면 나에게 보내기만 돌려준다", async () => {
  const cookie = cookiesOf(await connect());
  kakao.mockResolvedValueOnce(json({ code: -5 }, 403));
  const res = await friends(get("/api/kakao/friends", cookie));
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ friends: [SELF], limited: true });
});

it("권한 부재가 아닌 거절(앱 정지 등)은 나에게 보내기로 덮지 않고 실패로 알린다", async () => {
  const cookie = cookiesOf(await connect());
  kakao.mockResolvedValueOnce(json({ code: -12 }, 403));
  expect((await friends(get("/api/kakao/friends", cookie))).status).toBe(502);
});

it("메시지에만 동의해도 연결한다", async () => {
  const { state, cookie } = await startLogin();
  kakao.mockResolvedValueOnce(json({ access_token: "a", refresh_token: "b", expires_in: 10, scope: "talk_message" }));
  expect(resultOf(await callback(get(`/api/kakao/callback?code=abc&state=${state}`, cookie)))).toBe("ok");
});

it("나에게 보내기는 나와의 채팅으로 정해 둔 글만 보낸다", async () => {
  const cookie = cookiesOf(await connect());
  kakao.mockResolvedValueOnce(json({ result_code: 0 }));
  expect((await send(post({ kind: "ARRIVED", to: SELF.uuid }, cookie))).status).toBe(200);
  const [url, init] = kakao.mock.lastCall!;
  expect(url).toContain("/talk/memo/default/send");
  expect((init.body as URLSearchParams).get("receiver_uuids")).toBeNull();
  expect((init.body as URLSearchParams).get("template_object")).toContain("도착했어요");
});

it("성공 응답을 읽지 못하면 친구가 없다고 하지 않고 실패로 알린다", async () => {
  const cookie = cookiesOf(await connect());
  kakao.mockResolvedValueOnce(new Response("깨진 응답"));
  expect((await friends(get("/api/kakao/friends", cookie))).status).toBe(502);
});

it("정해 둔 글을 고른 친구에게 보낸다", async () => {
  const cookie = cookiesOf(await connect());
  kakao.mockResolvedValueOnce(json({ successful_receiver_uuids: ["u1"] }));
  const res = await send(post({ kind: "LATE", to: "u1", text: "마음대로 쓴 글" }, cookie));
  expect(res.status).toBe(200);
  const body = kakao.mock.lastCall![1].body as URLSearchParams;
  expect(body.get("receiver_uuids")).toBe('["u1"]');
  expect(body.get("template_object")).toContain("늦어지고");
  expect(body.get("template_object")).not.toContain("마음대로");
});

it("모르는 종류는 카카오에 보내지 않는다", async () => {
  const cookie = cookiesOf(await connect());
  kakao.mockClear();
  expect((await send(post({ kind: "HELLO", to: "u1" }, cookie))).status).toBe(400);
  expect((await send(post(null, cookie))).status).toBe(400);
  expect(kakao).not.toHaveBeenCalled();
});

it("받은 사람이 없으면 실패로 알린다", async () => {
  const cookie = cookiesOf(await connect());
  kakao.mockResolvedValueOnce(json({ successful_receiver_uuids: [] }));
  expect((await send(post({ kind: "LATE", to: "u1" }, cookie))).status).toBe(502);
});

it("토큰이 끝나 가면 새로 받아 쿠키에 다시 담는다. 보내기에 실패해도 담는다", async () => {
  const cookie = cookiesOf(await connect(10));
  kakao.mockResolvedValueOnce(json({ access_token: "새것", expires_in: 21_599 })).mockResolvedValueOnce(json({ code: -1 }, 500));
  const res = await send(post({ kind: "LATE", to: "u1" }, cookie));
  expect(res.status).toBe(502);
  expect((kakao.mock.lastCall![1].headers as Record<string, string>).Authorization).toBe("Bearer 새것");
  expect(cookiesOf(res)).toContain("saferoute-kakao=");
});

it("연결이 끊겼으면 쿠키를 지우고, 잠깐 아픈 것이면 남긴다", async () => {
  const cookie = cookiesOf(await connect());
  kakao.mockResolvedValueOnce(json({ code: -401 }, 401));
  const gone = await friends(get("/api/kakao/friends", cookie));
  expect(gone.status).toBe(401);
  expect(gone.headers.get("set-cookie")).toContain("Max-Age=0");
  kakao.mockRejectedValueOnce(new TypeError("fetch failed"));
  const busy = await friends(get("/api/kakao/friends", cookie));
  expect(busy.status).toBe(502);
  expect(busy.headers.get("set-cookie")).toBeNull();
});
