import { createStore } from "./storage";

const MAX_TRIES = 5;
const LOCK_MS = 5 * 60_000;
const UNLOCKED = "saferoute-unlocked";

const pinStore = createStore("saferoute-pin", { salt: "", hash: "", fails: 0, lockedUntil: 0 });

async function digest(pin: string, salt: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(salt + pin));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

export const hasPin = () => pinStore.get().hash !== "";

/** 이 창에서 보호자 화면을 열어도 되는지. PIN을 정하지 않았으면 막지 않는다 */
export const isUnlocked = () => !hasPin() || sessionStorage.getItem(UNLOCKED) === "1";
export const unlock = () => sessionStorage.setItem(UNLOCKED, "1");
export const lock = () => sessionStorage.removeItem(UNLOCKED);

export async function savePin(pin: string) {
  const salt = crypto.randomUUID();
  pinStore.set({ salt, hash: await digest(pin, salt), fails: 0, lockedUntil: 0 });
  unlock();
}

export type PinResult = { ok: true } | { ok: false; triesLeft: number; waitMin: number };

/** 5번 틀리면 5분 동안 막는다. 아이가 장난으로 누르는 것을 막는 정도이고 강한 보안은 아니다 */
export async function checkPin(pin: string, now = Date.now()): Promise<PinResult> {
  const { salt, hash, fails, lockedUntil } = pinStore.get();
  if (now < lockedUntil) return { ok: false, triesLeft: 0, waitMin: Math.ceil((lockedUntil - now) / 60_000) };
  if ((await digest(pin, salt)) === hash) {
    pinStore.set({ fails: 0, lockedUntil: 0 });
    unlock();
    return { ok: true };
  }
  const failed = fails + 1;
  const locked = failed >= MAX_TRIES;
  pinStore.set({ fails: locked ? 0 : failed, lockedUntil: locked ? now + LOCK_MS : 0 });
  return { ok: false, triesLeft: locked ? 0 : MAX_TRIES - failed, waitMin: locked ? LOCK_MS / 60_000 : 0 };
}
