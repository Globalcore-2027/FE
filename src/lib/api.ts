import { mockApi } from "./mock";
import type { BaseResponse, Character, Clock, ClockPatch, PassRequest, PassResult, TodayResponse } from "./types";

const BASE = process.env.NEXT_PUBLIC_API_BASE;
const TIMEOUT_MS = 8_000;
export const USE_MOCK = !BASE || process.env.NEXT_PUBLIC_USE_MOCK === "1";

export class ApiError extends Error {
  constructor(
    public readonly errorCode: string,
    message: string,
    /** HTTP 상태. 서버에 닿지 못했으면 0 */
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }

  /** 연결이 끊겼거나 서버가 잠깐 아픈 경우. 다시 보내면 될 수 있다 */
  get isTemporary() {
    return this.status === 0 || this.status >= 500;
  }
}

let deviceToken: string | null = null;
export const setDeviceToken = (token: string | null) => {
  deviceToken = token;
};

function parse<T>(text: string): BaseResponse<T> | null {
  try {
    return JSON.parse(text) as BaseResponse<T>;
  } catch {
    return null;
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (deviceToken) headers.Authorization = `Bearer ${deviceToken}`;

  let res: Response;
  let text: string;
  try {
    // 본문을 다 읽을 때까지 제한 시간을 둔다. 멈춘 응답이 자동 조회를 막지 않게 한다
    res = await fetch(`${BASE}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    text = await res.text();
  } catch {
    throw new ApiError("NETWORK", "인터넷 연결을 확인해 주세요.", 0);
  }
  const json = parse<T>(text);
  if (!res.ok || !json?.success) {
    throw new ApiError(json?.errorCode ?? `HTTP_${res.status}`, json?.message ?? "잠시 후 다시 시도해 주세요.", res.status);
  }
  return json.data as T;
}

const serverApi: typeof mockApi = {
  getToday: () => request<TodayResponse>("GET", "/api/today"),
  postPass: (body: PassRequest) => request<PassResult>("POST", "/api/passes", body),
  postSignal: () => request<void>("POST", "/api/signals", {}),
  putCharacter: (character: Character) => request<void>("PUT", "/api/character", { character }),
  patchClock: (patch: ClockPatch) => request<Clock>("PATCH", "/api/demo/clock", patch),
  resetDemo: () => request<void>("POST", "/api/demo/reset"),
};

export const api = USE_MOCK ? mockApi : serverApi;
