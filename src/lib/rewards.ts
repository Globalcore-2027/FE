/** 동네 제휴처가 내놓는 별 보상. 시연용 예시이고 실제 가게가 아니다 */
export interface Reward {
  id: string;
  partner: string;
  /** 거점 가게, 돌봄기관, 공공, 동네 가게 */
  kind: string;
  title: string;
  stars: number;
  /** 하굣길 거점이면 그 거점 코드 */
  spot?: string;
}

export const REWARDS: Reward[] = [
  { id: "store-milk", partner: "안심지킴이 편의점", kind: "거점 가게", title: "우유 한 개", stars: 100, spot: "store" },
  { id: "book-sale", partner: "동네 책방", kind: "동네 가게", title: "그림책 10% 할인", stars: 200 },
  { id: "care-class", partner: "다함께돌봄센터", kind: "돌봄기관", title: "방과후 체험 프로그램 1회", stars: 300, spot: "center" },
  { id: "library-play", partner: "구립 어린이도서관", kind: "공공", title: "주말 책 놀이 자리 먼저 신청", stars: 300 },
];

export const rewardOf = (id: string) => REWARDS.find((r) => r.id === id) ?? null;

/** 아이 화면과 알림에 보일 약속 글 */
export const promiseTextOf = (r: Reward) => `${r.partner}에서 ${r.title}`;

/** 보상을 받을 때 가게에 보여 주는 코드. 같은 보상과 목표 달성 날이면 같은 코드가 나온다 */
export function exchangeCode(rewardId: string, date: string) {
  let hash = 0;
  for (const ch of `${rewardId}:${date}`) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return `SR-${hash.toString(36).toUpperCase().padStart(6, "0").slice(-6)}`;
}
