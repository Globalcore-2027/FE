import { createStore } from "./storage";

/** 보호자가 정하는 값. 이 기기에만 저장한다 */
export const settingsStore = createStore("saferoute-settings", {
  childPhone: "",
  parentPhone: "",
  /** 예상 시각보다 이만큼 지나면 늦음으로 본다(분) */
  alertAfterMin: 10,
  arrivalAlert: true,
  promiseText: "주말에 도서관 가기",
  promiseGoal: 200,
  /** 동네 보상을 골랐으면 그 보상 id. 비었으면 가족끼리 정한 약속이다 */
  promiseRewardId: "",
});

export const toPhone = (text: string) => text.replace(/[^\d+]/g, "");
