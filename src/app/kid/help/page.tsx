/* eslint-disable @next/next/no-img-element -- 크기가 작은 SVG라 최적화가 필요 없다 */
"use client";

import Link from "next/link";
import { BackIcon, PhoneIcon } from "@/components/common/Icons";
import { characterImage } from "@/components/kid/names";
import { useWalkContext } from "@/components/kid/WalkProvider";

export default function HelpPage() {
  const { today } = useWalkContext();
  return (
    <main className="kid-screen help">
      <Link className="kid-back" href="/kid" aria-label="지도로 돌아가기">
        <BackIcon />
      </Link>
      <h1 className="kid-title">
        괜찮아,
        <br />
        도와줄게!
      </h1>
      <img className="help__friend" src={characterImage(today?.child.character ?? "DEER")} alt="" />
      <div className="help__actions">
        {/* 보호자 번호는 가족 연결을 만들 때 넣는다. 그 전에는 번호 없이 전화 앱만 연다 */}
        <a className="kid-button is-coral is-tall" href="tel:">
          <PhoneIcon />
          우리 가족에게 전화
        </a>
        <Link className="kid-button is-tall" href="/kid">
          <img src="/kid/spot/safe-store.svg" alt="" />
          안심 편의점으로 가기
        </Link>
        <a className="kid-button is-plain" href="tel:112">
          <PhoneIcon />
          112에 전화
        </a>
      </div>
    </main>
  );
}
