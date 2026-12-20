import { describe, expect, it } from "vitest";
import { findCenters, formatDistance, formProblem, mergeCenters, SAMPLE_CENTERS, toRegistered, withPlaces } from "./care";
import { distanceM } from "./geo/distance";

const gap = { from: 760, to: 1000 };
const places = { school: { lat: 37.6, lng: 127.01 }, home: { lat: 37.606, lng: 127.0158 } };
const none = { dropIn: false, free: false, near: false };
const ids = (filter = none, g = gap) => findCenters(SAMPLE_CENTERS, g, places, filter).map((c) => c.id);

it("학교나 집에서 가까운 순서로 보여 준다", () => {
  const found = findCenters(SAMPLE_CENTERS, gap, places, none);
  expect(found.map((c) => c.id)).toEqual(["a", "b", "c"]);
  expect(found[0].from).toBe("집");
});

it("조건을 고르면 좁혀진다", () => {
  expect(ids({ ...none, dropIn: true })).toEqual(["a", "c"]);
  expect(ids({ dropIn: true, free: true, near: true })).toEqual(["a"]);
});

it("비는 시간과 겹치지 않으면 빼고, 전부 맡길 수 있는지 알려 준다", () => {
  expect(ids(none, { from: 1150, to: 1200 })).toEqual([]);
  const found = findCenters(SAMPLE_CENTERS, gap, places, none);
  expect(found.map((c) => c.coversAll)).toEqual([false, true, false]);
});

it("거리를 읽기 쉽게 적는다", () => {
  expect([formatDistance(432), formatDistance(1234)]).toEqual(["430m", "1.2km"]);
});

describe("기관 등록", () => {
  const school = { lat: 37.6, lng: 127.01 };
  const form = { name: " 새싹돌봄 ", kind: "기타", address: "", phone: "0212345678", open: 780, close: 1140, walkMin: 10, dropInSeats: 0, fee: 3000, intro: "", photo: "" };

  it("걸어서 걸리는 시간만큼 학교에서 떨어진 곳에 두고, 정원이 없으면 문의로 받는다", () => {
    const c = toRegistered(form, school, "self-1", "2026-12-20");
    expect(c.name).toBe("새싹돌봄");
    expect(Math.round(distanceM(school, c))).toBeGreaterThan(550);
    expect(Math.round(distanceM(school, c))).toBeLessThan(650);
    expect([c.dropIn, c.free, c.feeNote, c.self]).toEqual(["ASK", false, "하루 3,000원", true]);
  });

  it("이름, 운영 시간, 전화번호가 맞지 않으면 알려 준다", () => {
    expect(formProblem(form)).toBeNull();
    expect(formProblem({ ...form, name: " " })).toContain("이름");
    expect(formProblem({ ...form, open: 1140 })).toContain("운영 시간");
    expect(formProblem({ ...form, phone: "123" })).toContain("전화번호");
  });

  it("직접 등록한 곳을 먼저 두고 같은 곳은 한 번만 둔다", () => {
    const mine = toRegistered(form, school, "a", "");
    expect(mergeCenters(SAMPLE_CENTERS, [mine]).map((c) => c.id)).toEqual(["a", "b", "c"]);
  });
});

it("카카오맵 기관을 기준으로 두고 공공데이터의 같은 곳에서 운영 시간을 가져온다", () => {
  const place = (id: string, name: string) => ({ id, name, kind: "지역아동센터", phone: "02-1", address: "주소", lat: 37.601, lng: 127.011, url: "https://place.map.kakao.com/1" });
  const merged = withPlaces(SAMPLE_CENTERS, [place("k1", "○○ 지역아동센터"), place("k2", "새 지역아동센터")]);
  expect(merged.map((c) => c.id)).toEqual(["b", "k2", "a", "c"]);
  expect([merged[0].open, merged[0].phone, merged[0].hoursKnown]).toEqual([720, "02-1", undefined]);
  expect(merged[1].hoursKnown).toBe(false);
  expect(findCenters([merged[1]], gap, places, none)[0].coversAll).toBe(false);
});

it("이름이 달라도 가깝고 종류가 같으면 한 곳으로 합친다", () => {
  const publicCenter = { ...SAMPLE_CENTERS[0], id: "p1", name: "성북5호점 우리동네키움센터(정릉2동)", kind: "우리동네키움센터", lat: 37.6, lng: 127.01 };
  const near = { id: "k1", name: "우리동네키움센터 성북5호점", kind: "우리동네키움센터", phone: "02-1", address: "", lat: 37.6005, lng: 127.0101, url: "" };
  const otherKind = { ...near, id: "k2", name: "행복한지역아동센터", kind: "지역아동센터" };
  const merged = withPlaces([publicCenter], [near, otherKind]);
  expect(merged.map((c) => c.id)).toEqual(["p1", "k2"]);
  expect(merged[0].phone).toBe("02-1");
});
