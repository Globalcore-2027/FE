import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { PassRequest, PassResult } from "../types";
import { createPassQueue } from "./passQueue";

const pass = (spot: string): PassRequest => ({ method: "GPS", spot });
const ok = (body: PassRequest) => ({ spot: "spot" in body ? body.spot : "" }) as PassResult;

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

it("끊겼다가 이어지면 빠뜨리지 않고 순서대로 다시 보낸다", async () => {
  let online = false;
  const done: string[] = [];
  const queue = createPassQueue(async (b) => (online ? ok(b) : Promise.reject(new Error("NETWORK"))), (r) => done.push(r.spot), () => true);
  queue.add(pass("carpet"));
  queue.add(pass("store"));
  await vi.advanceTimersByTimeAsync(1_000);
  expect(done).toEqual([]);
  online = true;
  await vi.advanceTimersByTimeAsync(5_000);
  expect(done).toEqual(["carpet", "store"]);
});

it("다시 보내도 안 되는 오류면 버리고 다음 것을 보낸다", async () => {
  const done: string[] = [];
  const queue = createPassQueue(async (b) => ("spot" in b && b.spot === "bad" ? Promise.reject(new Error("SPOT_40401")) : ok(b)), (r) => done.push(r.spot), () => false);
  queue.add(pass("bad"));
  queue.add(pass("store"));
  await vi.advanceTimersByTimeAsync(0);
  expect(done).toEqual(["store"]);
});

it("멈춘 뒤에 온 답은 새 걷기에 전하지 않는다", async () => {
  const done: string[] = [];
  const queue = createPassQueue(
    (b) => new Promise((resolve) => setTimeout(() => resolve(ok(b)), 1_000)),
    (r) => done.push(r.spot),
    () => true,
  );
  queue.add(pass("carpet"));
  queue.stop();
  await vi.advanceTimersByTimeAsync(2_000);
  expect(done).toEqual([]);
});
