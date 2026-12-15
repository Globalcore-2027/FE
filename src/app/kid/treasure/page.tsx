/* eslint-disable @next/next/no-img-element -- 크기가 작은 SVG라 최적화가 필요 없다 */
"use client";

import Link from "next/link";
import { BackIcon, StarIcon } from "@/components/common/Icons";
import Hills from "@/components/kid/Hills";
import KidLoading from "@/components/kid/KidLoading";
import { characterImage } from "@/components/kid/names";
import { useWalkContext } from "@/components/kid/WalkProvider";

export default function TreasurePage() {
  const { today, loadError } = useWalkContext();
  if (!today) return <KidLoading failed={loadError !== null} />;
  const { promise, points } = today;
  const left = promise ? Math.max(0, promise.goal - points.total) : 0;

  return (
    <main className="kid-screen treasure">
      <Hills top={50} />
      <Link className="kid-back" href="/kid" aria-label="지도로 돌아가기">
        <BackIcon />
      </Link>
      <h1 className="kid-title">별을 {points.total}개 모았어!</h1>
      <span className="star">
        <StarIcon />
      </span>
      <Link href="/kid/character" aria-label="캐릭터 바꾸기">
        <img className="treasure__friend" src={characterImage(today.child.character)} alt="" />
        <span className="kid-pill is-quiet">바꾸기</span>
      </Link>
      {promise && (
        <section className="kid-panel" aria-label="별 약속">
          <p>별 {promise.goal}개를 모으면</p>
          <strong>{promise.text}</strong>
          <progress value={Math.min(points.total, promise.goal)} max={promise.goal} aria-label="모은 별" />
          <p>{left > 0 ? `${left}개만 더 모으면 돼!` : "다 모았어! 보여 주러 가자"}</p>
        </section>
      )}
    </main>
  );
}
