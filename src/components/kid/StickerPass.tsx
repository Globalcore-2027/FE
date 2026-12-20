/* eslint-disable @next/next/no-img-element -- 크기가 작은 SVG라 최적화가 필요 없다 */
"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { StarIcon } from "@/components/common/Icons";
import { api } from "@/lib/api";
import { stickerResult } from "@/lib/sticker";
import type { PassResult } from "@/lib/types";
import Hills from "./Hills";
import { characterImage, spotImage, spotName } from "./names";

const COPY = {
  ALREADY: ["여기는 벌써", "지나왔어!"],
  NOT_TODAY: ["오늘 길에는", "없는 곳이야"],
  UNKNOWN: ["우리 모험의", "스티커가 아니야"],
};

export default function StickerPass({ token }: { token: string }) {
  const [result, setResult] = useState<PassResult | null>(null);
  const [failed, setFailed] = useState(false);
  const started = useRef(false);

  const send = useCallback(() => {
    api.postPass({ method: "NFC_TAG", tagToken: token }).then(setResult, () => setFailed(true));
  }, [token]);

  // 화면이 두 번 그려져도 한 번만 보낸다. 두 번째 답은 "벌써 지나왔어"가 되기 때문이다
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    send();
  }, [send]);

  if (!result) {
    return (
      <main className="kid-screen is-center">
        <p role="status">{failed ? "인터넷이 잠깐 끊겼어." : "도장을 찍고 있어"}</p>
        {failed && (
          <button
            type="button"
            className="kid-button"
            onClick={() => {
              setFailed(false);
              send();
            }}
          >
            다시 해 볼래
          </button>
        )}
      </main>
    );
  }

  const kind = stickerResult(result);
  const { trip, child } = result.today;
  const spot = trip.spots.find((s) => s.code === result.spot);
  const arrived = trip.status === "ARRIVED";
  const title = kind === "PASSED" && spot ? (arrived ? [spot.kind === "HOME" ? "집에" : spot.name, "도착했어!"] : [spotName(spot), "통과!"]) : COPY[kind === "PASSED" ? "UNKNOWN" : kind];
  return (
    <main className="kid-screen arrived">
      <Hills top={40} />
      <h1 className="kid-title" role="status">
        {title[0]}
        <br />
        {title[1]}
      </h1>
      <div className="arrived__scene">
        <img src={spotImage(spot ?? { kind: "FAMILY" })} alt="" />
        <img src={characterImage(child.character)} alt="" />
      </div>
      {kind === "PASSED" && (
        <span className="kid-pill">
          <StarIcon />별 {result.pointsEarned}개
        </span>
      )}
      <Link className="kid-button" href="/kid">
        {arrived ? "오늘 모험 보기" : "지도 보기"}
      </Link>
    </main>
  );
}
