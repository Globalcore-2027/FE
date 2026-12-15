import type { CareCenter } from "./care";
import type { Minute } from "./types";

/** 서울 열린데이터광장의 돌봄시설 한 줄. 키움센터(OA-20965)와 지역아동센터(OA-20967)가 같은 이름을 쓴다 */
export interface SeoulRow {
  FCLTY_ID: string;
  FCLTY_NM: string;
  SVC_CL_NM: string;
  ATDRC_NM: string;
  AGE_SE_NM: string;
  X_CRDNT_VALUE: string;
  Y_CRDNT_VALUE: string;
  BASS_ADRES: string;
  SEMSTR_BEGIN_TIME: string;
  SEMSTR_END_TIME: string;
  RNTFEE_FREE_AT: string;
  UPDT_DT?: string;
  DE_RNTFEE_FREE_AT?: string;
  DE_SELF_ALOTM?: number;
  /** 일시돌봄 정원. 키움센터에만 있다 */
  ONCE_CARE_PSNCPA_CO?: number;
}

/** "1300" → 780. 비었거나 시각이 아니면 null */
function toMinute(text: string): Minute | null {
  if (!/^\d{4}$/.test(text)) return null;
  const hour = Number(text.slice(0, 2));
  const minute = Number(text.slice(2));
  return hour <= 24 && minute < 60 ? hour * 60 + minute : null;
}

/** 화면에서 쓰는 모양으로 바꾼다. 시간이나 위치가 빠진 곳과 시험용 자료는 뺀다 */
export function toCenter(row: SeoulRow): CareCenter | null {
  const open = toMinute(row.SEMSTR_BEGIN_TIME);
  const close = toMinute(row.SEMSTR_END_TIME);
  const lat = Number(row.Y_CRDNT_VALUE);
  const lng = Number(row.X_CRDNT_VALUE);
  const inSeoul = lat > 37.4 && lat < 37.72 && lng > 126.7 && lng < 127.3;
  if (open === null || close === null || open >= close || !inSeoul) return null;
  if (row.AGE_SE_NM !== "초등학생" || row.FCLTY_NM.includes("테스트")) return null;

  const once = row.ONCE_CARE_PSNCPA_CO ?? 0;
  const free = (row.DE_RNTFEE_FREE_AT ?? row.RNTFEE_FREE_AT) === "Y";
  const fee = row.DE_SELF_ALOTM ?? 0;
  return {
    id: row.FCLTY_ID,
    name: row.FCLTY_NM,
    kind: row.SVC_CL_NM,
    address: row.BASS_ADRES,
    lat,
    lng,
    open,
    close,
    free,
    feeNote: free ? "무료" : fee > 0 ? `하루 ${fee.toLocaleString("ko-KR")}원` : "이용료 문의",
    dropIn: once > 0 ? "YES" : "ASK",
    dropInSeats: once > 0 ? once : null,
    updated: row.UPDT_DT?.slice(0, 10) ?? "",
  };
}
