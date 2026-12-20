import { ALERT_TEXT, SELF, type AlertKind, type KakaoFriend } from "@/lib/kakao";

const AUTH = "https://kauth.kakao.com/oauth";
const TALK = "https://kapi.kakao.com/v1/api/talk/friends";
const MEMO = "https://kapi.kakao.com/v2/api/talk/memo/default/send";
const TIMEOUT_MS = 8_000;
export const SCOPES = ["talk_message", "friends"];

export interface KakaoKeys {
  restKey: string;
  secret: string;
}

export interface KakaoSession {
  access: string;
  refresh: string;
  /** 액세스 토큰이 끝나는 시각(ms) */
  expiresAt: number;
}

interface TokenBody {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  scope?: string;
}

/** 카카오가 거절했다. 토큰이나 키는 절대 담지 않는다 */
export class KakaoError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
  ) {
    super(`카카오 응답 ${status} (${code})`);
    this.name = "KakaoError";
  }

  /** 다시 로그인해야 풀리는 경우 */
  get needsLogin() {
    return this.status === 401 || this.code === "invalid_grant";
  }
}

export function kakaoKeys(): KakaoKeys | null {
  const restKey = process.env.KAKAO_REST_API_KEY;
  const secret = process.env.KAKAO_CLIENT_SECRET;
  return restKey && secret ? { restKey, secret } : null;
}

async function call<T>(url: string, init: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    throw new KakaoError(res.status, String(body.error ?? body.code ?? ""));
  }
  return (await res.json()) as T;
}

export function authorizeUrl({ restKey }: KakaoKeys, redirectUri: string, state: string) {
  const query = new URLSearchParams({ client_id: restKey, redirect_uri: redirectUri, response_type: "code", scope: SCOPES.join(","), state });
  return `${AUTH}/authorize?${query}`;
}

const token = ({ restKey, secret }: KakaoKeys, params: Record<string, string>) =>
  call<TokenBody>(`${AUTH}/token`, { method: "POST", body: new URLSearchParams({ client_id: restKey, client_secret: secret, ...params }) });

export async function exchangeCode(keys: KakaoKeys, code: string, redirectUri: string) {
  const body = await token(keys, { grant_type: "authorization_code", code, redirect_uri: redirectUri });
  const agreed = body.scope?.split(" ") ?? [];
  const session: KakaoSession = { access: body.access_token, refresh: body.refresh_token ?? "", expiresAt: Date.now() + body.expires_in * 1000 };
  // 친구 목록은 권한을 받기 전까지 비어 있을 수 있어 메시지 동의만 있으면 연결한다
  return { session, agreedAll: agreed.includes("talk_message") };
}

/** 곧 끝날 토큰이면 새로 받는다. 리프레시 토큰은 기한이 얼마 안 남았을 때만 함께 온다 */
export async function freshSession(keys: KakaoKeys, session: KakaoSession): Promise<KakaoSession> {
  if (session.expiresAt - Date.now() > 60_000) return session;
  const body = await token(keys, { grant_type: "refresh_token", refresh_token: session.refresh });
  return { access: body.access_token, refresh: body.refresh_token ?? session.refresh, expiresAt: Date.now() + body.expires_in * 1000 };
}

/** 친구 목록 권한이 없을 때 카카오가 주는 코드. 기능 꺼짐(-3), 권한 없음(-5), 사용자 미동의(-402) */
const NO_FRIENDS_PERMISSION = ["-3", "-5", "-402"];

/** 나에게 보내기와, 이 앱에 함께 등록되고 친구 목록 제공에 동의한 카카오톡 친구. limited면 친구 목록을 읽지 못한 것이다 */
export async function listFriends({ access }: KakaoSession): Promise<{ friends: KakaoFriend[]; limited: boolean }> {
  try {
    const body = await call<{ elements?: { uuid: string; profile_nickname?: string }[] }>(`${TALK}?limit=100`, { headers: { Authorization: `Bearer ${access}` } });
    return { friends: [SELF, ...(body.elements ?? []).map((f) => ({ uuid: f.uuid, name: f.profile_nickname ?? "이름 없는 친구" }))], limited: false };
  } catch (e) {
    // 친구 목록 권한을 받기 전에는 나에게 보내기만 쓴다. 앱 정지 같은 다른 거절은 그대로 알린다
    if (e instanceof KakaoError && e.status === 403 && NO_FRIENDS_PERMISSION.includes(e.code)) return { friends: [SELF], limited: true };
    throw e;
  }
}

/** 정해 둔 문구만 보낸다. 받은 사람이 없으면 false */
export async function sendAlert({ access }: KakaoSession, to: string, kind: AlertKind, origin: string): Promise<boolean> {
  const url = `${origin}/parent`;
  const template = { object_type: "text", text: ALERT_TEXT[kind], link: { web_url: url, mobile_web_url: url }, button_title: "하굣길 보기" };
  if (to === SELF.uuid) {
    const memo = await call<{ result_code?: number }>(MEMO, { method: "POST", headers: { Authorization: `Bearer ${access}` }, body: new URLSearchParams({ template_object: JSON.stringify(template) }) });
    return memo.result_code === 0;
  }
  const body = await call<{ successful_receiver_uuids?: string[] }>(`${TALK}/message/default/send`, {
    method: "POST",
    headers: { Authorization: `Bearer ${access}` },
    body: new URLSearchParams({ receiver_uuids: JSON.stringify([to]), template_object: JSON.stringify(template) }),
  });
  return body.successful_receiver_uuids?.includes(to) ?? false;
}
