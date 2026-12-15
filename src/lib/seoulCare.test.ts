import { expect, it } from "vitest";
import { toCenter, type SeoulRow } from "./seoulCare";

/** 2026-12-15에 실제로 받은 줄에서 필요한 값만 남겼다 */
const row: SeoulRow = {
  FCLTY_ID: "SC260901",
  FCLTY_NM: "서초7호점 우리동네키움센터",
  SVC_CL_NM: "우리동네키움센터",
  ATDRC_NM: "서초구",
  AGE_SE_NM: "초등학생",
  X_CRDNT_VALUE: "126.98902442418128",
  Y_CRDNT_VALUE: "37.48230051554142",
  BASS_ADRES: "서울특별시 서초구 서초대로 50",
  SEMSTR_BEGIN_TIME: "1300",
  SEMSTR_END_TIME: "1900",
  RNTFEE_FREE_AT: "",
  UPDT_DT: "2026-12-01 16:46:17.0",
  DE_RNTFEE_FREE_AT: "Y",
  DE_SELF_ALOTM: 0,
  ONCE_CARE_PSNCPA_CO: 7,
};

it("운영시간, 일시돌봄 정원, 하루 이용료를 읽는다", () => {
  expect(toCenter(row)).toMatchObject({ open: 780, close: 1140, dropIn: "YES", dropInSeats: 7, free: true, feeNote: "무료", updated: "2026-12-01" });
});

it("하루 이용료가 있으면 금액을, 모르면 문의라고 적는다", () => {
  expect(toCenter({ ...row, DE_RNTFEE_FREE_AT: "N", DE_SELF_ALOTM: 2500 })?.feeNote).toBe("하루 2,500원");
  expect(toCenter({ ...row, DE_RNTFEE_FREE_AT: "", DE_SELF_ALOTM: 0 })?.feeNote).toBe("이용료 문의");
});

it("갱신일이 빠져도 나머지는 보여 준다", () => {
  expect(toCenter({ ...row, UPDT_DT: undefined })?.updated).toBe("");
});

it("일시돌봄 정원이 없으면 하루 이용을 확신하지 않는다", () => {
  expect(toCenter({ ...row, ONCE_CARE_PSNCPA_CO: undefined })).toMatchObject({ dropIn: "ASK", dropInSeats: null });
});

it("시간이나 위치가 빠졌거나 시험용이면 뺀다", () => {
  expect(toCenter({ ...row, SEMSTR_BEGIN_TIME: "" })).toBeNull();
  expect(toCenter({ ...row, Y_CRDNT_VALUE: "" })).toBeNull();
  expect(toCenter({ ...row, FCLTY_NM: "테스트지역아동센터" })).toBeNull();
  expect(toCenter({ ...row, AGE_SE_NM: "영유아" })).toBeNull();
});
