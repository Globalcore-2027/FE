import type { AlertKind, KakaoFriend } from "./kakao";

const TIMEOUT_MS = 20_000;
type Result<T> = { ok: true; data: T } | { ok: false; status: number; message: string };

async function call<T>(path: string, init?: RequestInit): Promise<Result<T>> {
  try {
    const res = await fetch(`/api/kakao/${path}`, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
    const body = res.status === 204 ? null : await res.json();
    if (res.ok) return { ok: true, data: body as T };
    return { ok: false, status: res.status, message: (body as { message?: string } | null)?.message ?? "잠시 후 다시 해 주세요." };
  } catch {
    return { ok: false, status: 0, message: "인터넷 연결을 확인해 주세요." };
  }
}

export const getFriends = () => call<{ friends: KakaoFriend[]; limited: boolean }>("friends");
export const disconnect = () => call<null>("friends", { method: "DELETE" });
export const postAlert = (kind: AlertKind, to: string) =>
  call<{ sent: boolean }>("send", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, to }) });
