/* eslint-disable @next/next/no-img-element -- 크기가 작은 SVG라 최적화가 필요 없다 */
import Link from "next/link";
import { LockIcon } from "@/components/common/Icons";
import "./start.css";

export default function StartPage() {
  return (
    <main className="start">
      <div>
        <p className="start__name">세이프 루트</p>
        <h1>누가 사용할까요?</h1>
      </div>
      {/* 거점이 예시 동네라 실제 위치로는 닿지 않는다. 실제 거점을 넣기 전까지 모의 이동으로 연다 */}
      <Link className="start__kid" href="/kid/character?sim=1">
        <strong>아이</strong>
        모험하러 갈래요
        <svg viewBox="0 0 342 200" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 52C70-4 150 6 200 30C250 4 300 2 342 22V200H0Z" fill="var(--k-hill-far)" />
          <path d="M0 102C80 52 220 56 342 94V200H0Z" fill="var(--k-hill)" />
        </svg>
        <img className="start__home" src="/kid/spot/home.svg" alt="" />
        <img className="start__friend" src="/kid/character/deer.svg" alt="" />
      </Link>
      <Link className="start__parent" href="/pin">
        <span>
          <strong>보호자</strong>
          하굣길을 확인하고 일정을 정해요
        </span>
        <LockIcon />
      </Link>
    </main>
  );
}
