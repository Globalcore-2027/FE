/* eslint-disable @next/next/no-img-element -- 크기가 작은 SVG라 최적화가 필요 없다 */
import Link from "next/link";
import { StarIcon } from "@/components/common/Icons";
import type { TodayResponse } from "@/lib/types";
import Hills from "./Hills";
import { characterImage, spotImage } from "./names";
import Stamps from "./Stamps";

export default function Arrived({ today }: { today: TodayResponse }) {
  const { spots } = today.trip;
  const goal = spots[spots.length - 1];
  const passed = spots.filter((s) => s.state === "PASSED").length;
  return (
    <main className="kid-screen arrived">
      <Hills top={40} />
      <h1 className="kid-title">
        {goal.kind === "HOME" ? "집에" : goal.name} 도착했어!
      </h1>
      <div className="arrived__scene">
        <img src={spotImage(goal)} alt="" />
        <img src={characterImage(today.child.character)} alt="" />
      </div>
      <section className="kid-panel" aria-label="오늘 모험 결과">
        <p className="arrived__result">
          <span>
            발자국 {passed}/{spots.length}
          </span>
          <span>
            <StarIcon />별 {today.points.today}개
          </span>
        </p>
        <Stamps done={passed} total={spots.length} big />
        <Link className="kid-button" href="/kid/treasure">
          내 보물 보기
        </Link>
      </section>
    </main>
  );
}
