"use client";

import { useWalkContext } from "./WalkProvider";

/** 발표자가 모의 이동을 멈추거나 처음으로 돌린다. 주소에 ?sim=1이 있을 때만 보인다 */
export default function SimControls() {
  const { sim, isWalking } = useWalkContext();
  if (!sim) return null;
  return (
    <div className="sim">
      {isWalking && (
        <button type="button" onClick={sim.toggle}>
          {sim.paused ? "다시 걷기" : "멈추기"}
        </button>
      )}
      <button type="button" onClick={() => void sim.reset()}>
        {sim.failed ? "실패, 다시 누르기" : "처음부터"}
      </button>
    </div>
  );
}
