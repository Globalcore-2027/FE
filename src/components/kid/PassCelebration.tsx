/* eslint-disable @next/next/no-img-element -- 크기가 작은 SVG라 최적화가 필요 없다 */
"use client";

import { useEffect, useEffectEvent } from "react";
import { StarIcon } from "@/components/common/Icons";
import type { Character, PassResult } from "@/lib/types";
import { characterImage, spotImage, spotName } from "./names";

const SHOW_MS = 4_000;

/** 거점을 지나면 잠깐 보이고 스스로 닫힌다. 걷는 아이가 누를 것은 없다 */
export default function PassCelebration({ result, character, onClose }: { result: PassResult; character: Character; onClose: () => void }) {
  const close = useEffectEvent(onClose);
  useEffect(() => {
    const id = setTimeout(() => close(), SHOW_MS);
    return () => clearTimeout(id);
  }, [result.spot]);

  const { spots } = result.today.trip;
  const spot = spots.find((s) => s.code === result.spot);
  const next = spots.find((s) => s.state === "NEXT");
  if (!spot) return null;

  return (
    <div className="celebrate" role="status">
      <p className="kid-title">
        {spotName(spot)}
        <br />
        통과!
      </p>
      <div className="celebrate__scene">
        <img src={spotImage(spot)} alt="" />
        <img src={characterImage(character)} alt="" />
      </div>
      <span className="kid-pill">
        <StarIcon />별 {result.pointsEarned}개
      </span>
      {next && (
        <p>
          다음은 {spotName(next)}.
          <br />
          계속 걸어가자!
        </p>
      )}
    </div>
  );
}
