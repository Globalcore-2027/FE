import type { LatLng } from "./distance";
import type { Fix } from "./judge";
import type { PositionSource } from "./source";

const TICK_MS = 500;

interface SimOptions {
  /** 거점 하나에서 다음 거점까지 걸리는 실제 시간(ms) */
  legMs?: number;
  /** 실제 시간보다 몇 배 빨리 흐르는지. 거점에 머문 시간도 이만큼 빨리 찬다 */
  timeScale?: number;
}

/** 발표장에서 쓰는 모의 이동. 거점을 차례로 잇는 길 위의 가짜 위치를 준다 */
export class SimSource implements PositionSource {
  private elapsed: number;
  private paused = false;
  private readonly legMs: number;
  private readonly timeScale: number;

  constructor(
    private readonly path: LatLng[],
    startIndex = 0,
    { legMs = 12_000, timeScale = 8 }: SimOptions = {},
  ) {
    this.legMs = legMs;
    this.timeScale = timeScale;
    this.elapsed = startIndex * legMs;
  }

  start(onFix: (fix: Fix) => void) {
    let simAt = Date.now();
    const tick = () => {
      simAt += TICK_MS * this.timeScale;
      onFix({ ...this.position(), accuracyM: 8, at: simAt });
      if (!this.paused) this.elapsed = Math.min(this.elapsed + TICK_MS, (this.path.length - 1) * this.legMs);
    };
    const id = setInterval(tick, TICK_MS);
    return () => clearInterval(id);
  }

  setPaused(paused: boolean) {
    this.paused = paused;
  }

  private position(): LatLng {
    const i = Math.min(Math.floor(this.elapsed / this.legMs), this.path.length - 1);
    const from = this.path[i];
    const to = this.path[i + 1] ?? from;
    const t = this.elapsed / this.legMs - i;
    return { lat: from.lat + (to.lat - from.lat) * t, lng: from.lng + (to.lng - from.lng) * t };
  }
}
