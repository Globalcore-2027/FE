import type { Character, SpotKind, TripSpot } from "@/lib/types";

export const CHARACTERS: { id: Character; name: string }[] = [
  { id: "DEER", name: "노루" },
  { id: "PUPPY", name: "강아지" },
  { id: "CAT", name: "고양이" },
  { id: "RABBIT", name: "토끼" },
  { id: "PANDA", name: "판다" },
  { id: "PENGUIN", name: "펭귄" },
  { id: "GIRL", name: "양 갈래 머리 친구" },
  { id: "BOY", name: "안경 쓴 친구" },
];

export const characterImage = (id: Character) => `/kid/character/${id.toLowerCase()}.svg`;

/** 아이가 읽기 쉬운 거점 이름과 그림. 없으면 보호자가 적은 이름과 깃발 */
const KID_SPOT: Partial<Record<SpotKind, { name: string; image: string }>> = {
  SCHOOL: { name: "학교", image: "school" },
  YELLOW_CARPET: { name: "노란 카펫", image: "yellow-carpet" },
  SAFE_STORE: { name: "안심 편의점", image: "safe-store" },
  PARK: { name: "놀이터", image: "park" },
  HOME: { name: "우리 집", image: "home" },
};

export const spotName = (spot: Pick<TripSpot, "kind" | "name">) => KID_SPOT[spot.kind]?.name ?? spot.name;
export const spotImage = (spot: Pick<TripSpot, "kind">) => `/kid/spot/${KID_SPOT[spot.kind]?.image ?? "flag"}.svg`;
