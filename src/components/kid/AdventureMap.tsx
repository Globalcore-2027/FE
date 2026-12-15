import type { CSSProperties } from "react";
import { CheckIcon, LockIcon } from "@/components/common/Icons";
import type { Character, SpotState, TripSpot } from "@/lib/types";
import { layoutNodes, layoutProgress, layoutRoads, type Point } from "./mapLayout";
import MapScenery from "./MapScenery";
import { characterImage, spotImage, spotName } from "./names";

const STATE_TEXT: Record<SpotState, string> = { PASSED: "지나갔어", SKIPPED: "다른 길로 갔어", NEXT: "다음에 갈 곳", LOCKED: "아직 잠겨 있어" };

const at = ([x, y]: Point) => ({ "--x": x, "--y": y }) as CSSProperties;

export default function AdventureMap({ spots, character }: { spots: TripSpot[]; character: Character }) {
  const nodes = layoutNodes(spots.length);
  const roads = layoutRoads(nodes);
  const lastPassed = spots.findLastIndex((s) => s.state === "PASSED");
  const next = spots.find((s) => s.state === "NEXT");
  const progress = layoutProgress(nodes, roads, lastPassed);
  // 말풍선이 다음 거점을 가리지 않게 반대쪽에 띄운다
  const sayOnLeft = nodes[Math.min(lastPassed + 1, nodes.length - 1)][0] > progress.character[0];

  return (
    <div className="map">
      <MapScenery nodes={nodes} roads={roads} walked={progress.walked} finished={Math.max(0, lastPassed)} />
      <ol className="map__spots" aria-label="오늘 갈 길">
        {spots.map((spot, i) => (
          <li key={spot.code} className="spot" data-state={spot.state} style={at(nodes[i])} aria-current={spot.state === "NEXT" ? "step" : undefined}>
            <span className="spot__plate" />
            {/* eslint-disable-next-line @next/next/no-img-element -- 크기가 작은 SVG라 최적화가 필요 없다 */}
            <img className="spot__art" src={spotImage(spot)} alt="" />
            {spot.state === "PASSED" && (
              <span className="spot__badge">
                <CheckIcon />
              </span>
            )}
            {spot.state === "LOCKED" && (
              <span className="spot__badge">
                <LockIcon />
              </span>
            )}
            <span className="spot__name">{spotName(spot)}</span>
            <span className="visually-hidden">, {STATE_TEXT[spot.state]}</span>
          </li>
        ))}
      </ol>
      <div className="walker" style={at(progress.character)}>
        {/* eslint-disable-next-line @next/next/no-img-element -- 크기가 작은 SVG라 최적화가 필요 없다 */}
        <img src={characterImage(character)} alt="" />
        {next && lastPassed >= 0 && (
          <p className="walker__say" data-side={sayOnLeft ? "left" : "right"}>
            다음은
            <br />
            {spotName(next)}!
          </p>
        )}
      </div>
    </div>
  );
}
