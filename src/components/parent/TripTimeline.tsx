import { CheckIcon } from "@/components/common/Icons";
import { formatTime } from "@/lib/format";
import type { PassMethod, Trip } from "@/lib/types";

const METHOD: Record<PassMethod, string> = { GPS: "자동 확인", NFC_TAG: "NFC 도장", NFC_CARD: "카드" };

export default function TripTimeline({ trip }: { trip: Trip }) {
  return (
    <ol className="p-list">
      {trip.spots.map((spot) => (
        <li key={spot.code} className="p-row" data-state={spot.state}>
          <span className="p-row__time">
            {spot.passedAt !== undefined ? formatTime(spot.passedAt) : spot.code === trip.expected?.spot ? formatTime(trip.expected.minute) : ""}
          </span>
          <span className="p-row__name">{spot.name}</span>
          {spot.state === "PASSED" && (
            <span className="p-row__note">
              {METHOD[spot.method ?? "GPS"]}
              <CheckIcon />
            </span>
          )}
          {spot.state === "SKIPPED" && <span className="p-row__note">확인 안 됨</span>}
          {spot.state === "NEXT" && <span className="p-row__note">다음 거점</span>}
        </li>
      ))}
    </ol>
  );
}
