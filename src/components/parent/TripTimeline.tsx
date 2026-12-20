import { CheckIcon } from "@/components/common/Icons";
import { formatTime } from "@/lib/format";
import type { PassMethod, Trip } from "@/lib/types";

const METHOD: Record<PassMethod, string> = { GPS: "자동 확인", NFC_TAG: "NFC 도장", NFC_CARD: "카드" };

/** 거점을 위에서 아래로 잇는 단계 목록. 왼쪽 점과 선으로 어디까지 왔는지 보여 준다 */
export default function TripTimeline({ trip }: { trip: Trip }) {
  return (
    <ol className="p-list p-steps-list">
      {trip.spots.map((spot) => {
        const expected = spot.code === trip.expected?.spot ? trip.expected.minute : undefined;
        const sub =
          spot.state === "PASSED"
            ? `${formatTime(spot.passedAt ?? 0)} · ${METHOD[spot.method ?? "GPS"]}`
            : spot.state === "NEXT"
              ? expected !== undefined
                ? `다음 거점 · ${formatTime(expected)} 예정`
                : "다음 거점"
              : spot.state === "SKIPPED"
                ? "확인 안 됨"
                : "";
        return (
          <li key={spot.code} className="p-step" data-state={spot.state}>
            <span className="p-step__mark" aria-hidden="true">
              {spot.state === "PASSED" && <CheckIcon />}
            </span>
            <span className="p-step__text">
              <span className="p-step__name">{spot.name}</span>
              {sub && <small>{sub}</small>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
