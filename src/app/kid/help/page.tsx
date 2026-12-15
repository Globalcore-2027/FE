/* eslint-disable @next/next/no-img-element -- 크기가 작은 SVG라 최적화가 필요 없다 */
"use client";

import Link from "next/link";
import { BackIcon, PhoneIcon } from "@/components/common/Icons";
import { characterImage } from "@/components/kid/names";
import { useWalkContext } from "@/components/kid/WalkProvider";
import { settingsStore } from "@/lib/settings";
import { useStore } from "@/lib/useStore";

export default function HelpPage() {
  const { today } = useWalkContext();
  const { parentPhone } = useStore(settingsStore);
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
        {parentPhone && (
          <a className="kid-button is-coral is-tall" href={`tel:${parentPhone}`}>
            <PhoneIcon />
            우리 가족에게 전화
          </a>
        )}
        <Link className="kid-button is-tall" href="/kid">
          <img src="/kid/spot/safe-store.svg" alt="" />
          지도에서 편의점 찾기
        </Link>
        <a className="kid-button is-plain" href="tel:112">
          <PhoneIcon />
          112에 전화
        </a>
      </div>
    </main>
  );
}
