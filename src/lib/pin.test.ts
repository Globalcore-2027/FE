import { beforeEach, expect, it, vi } from "vitest";

function memory() {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k) };
}

beforeEach(() => {
  vi.stubGlobal("localStorage", memory());
  vi.stubGlobal("sessionStorage", memory());
  vi.resetModules();
});

it("PIN을 저장할 때 숫자를 그대로 남기지 않는다", async () => {
  const { savePin, hasPin } = await import("./pin");
  expect(hasPin()).toBe(false);
  await savePin("4821");
  expect(hasPin()).toBe(true);
  const { salt, hash } = JSON.parse(localStorage.getItem("saferoute-pin")!) as { salt: string; hash: string };
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(salt + "4821"));
  expect(hash).toBe(Buffer.from(bytes).toString("hex"));
});

it("맞으면 열리고 틀리면 남은 횟수를 알려 준다", async () => {
  const { savePin, checkPin, lock, isUnlocked } = await import("./pin");
  await savePin("4821");
  lock();
  expect(await checkPin("0000")).toEqual({ ok: false, triesLeft: 4, waitMin: 0 });
  expect(isUnlocked()).toBe(false);
  expect(await checkPin("4821")).toEqual({ ok: true });
  expect(isUnlocked()).toBe(true);
});

it("5번 틀리면 맞는 PIN도 5분 동안 막는다", async () => {
  const { savePin, checkPin } = await import("./pin");
  await savePin("4821");
  for (let i = 0; i < 5; i++) await checkPin("0000", 1_000);
  expect(await checkPin("4821", 2_000)).toMatchObject({ ok: false, waitMin: 5 });
  expect(await checkPin("4821", 1_000 + 5 * 60_000)).toEqual({ ok: true });
});

it("PIN을 바꾸면 예전 PIN으로 연 창은 다시 잠긴다", async () => {
  const { savePin, isUnlocked } = await import("./pin");
  await savePin("4821");
  const otherTab = memory();
  otherTab.setItem("saferoute-unlocked", sessionStorage.getItem("saferoute-unlocked")!);
  await savePin("1357");
  expect(isUnlocked()).toBe(true);
  vi.stubGlobal("sessionStorage", otherTab);
  expect(isUnlocked()).toBe(false);
  await expect(savePin("0000")).rejects.toThrow("PIN_EXISTS");
});

it("동시에 눌러도 잠금을 지우지 않는다", async () => {
  const { savePin, checkPin } = await import("./pin");
  await savePin("4821");
  await Promise.all(Array.from({ length: 5 }, () => checkPin("0000", 1_000)));
  expect(await checkPin("4821", 2_000)).toMatchObject({ ok: false, waitMin: 5 });
});
