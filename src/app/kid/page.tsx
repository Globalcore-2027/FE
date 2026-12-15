"use client";

import Link from "next/link";
import { LockIcon, PhoneIcon, StarIcon } from "@/components/common/Icons";
import AdventureMap from "@/components/kid/AdventureMap";
import Arrived from "@/components/kid/Arrived";
import KidLoading from "@/components/kid/KidLoading";
import SimControls from "@/components/kid/SimControls";
import Stamps from "@/components/kid/Stamps";
import { useWalkContext } from "@/components/kid/WalkProvider";

export default function KidPage() {
  const { today, loadError, isWalking, walkError, start } = useWalkContext();
  if (!today) return <KidLoading failed={loadError !== null} />;
  if (today.trip.status === "ARRIVED") {
    return (
      <>
        <SimControls />
        <Arrived today={today} />
      </>
    );
  }

  const { spots } = today.trip;
  const done = spots.filter((s) => s.state === "PASSED").length;

  return (
    <main className="adventure">
      <h1 className="visually-hidden">{today.child.name}의 모험 지도</h1>
      <AdventureMap spots={spots} character={today.child.character} />
      <div className="adventure__top">
        <Link className="kid-pill" href="/kid/treasure" aria-label={`내 보물, 별 ${today.points.total}개`}>
          <StarIcon />
          {today.points.total}
        </Link>
        <Link className="kid-pill is-quiet" href="/parent" aria-label="보호자 화면으로 가기">
          <LockIcon />
          어른
        </Link>
      </div>
      <SimControls />
      <div className="adventure__bar">
        {isWalking && walkError === "DENIED" ? (
          <>
            <p role="alert">
              어른에게 위치를
              <br />
              켜 달라고 해 줘
            </p>
            <button type="button" className="kid-button" onClick={() => void start()}>
              켰어!
            </button>
          </>
        ) : isWalking ? (
          <>
            <div>
              <p>
                발자국 {done}/{spots.length}
              </p>
              <Stamps done={done} total={spots.length} />
            </div>
            <Link className="kid-button is-coral" href="/kid/help">
              <PhoneIcon />
              도와줘
            </Link>
          </>
        ) : (
          <button type="button" className="kid-button" onClick={() => void start()}>
            {done > 0 ? "계속 걷기" : "모험 시작!"}
          </button>
        )}
      </div>
    </main>
  );
}
