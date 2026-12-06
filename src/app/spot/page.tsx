"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { CHILD, FRIEND, MAX_POINTS, ROUTE, type SpotId, fmt, points, spotById } from "@/lib/model";
import { expectationFor, tap, useAppState, useNow } from "@/lib/store";

const STAMP_COLORS = ["var(--color-accent)", "var(--color-mint)", "var(--color-sugar)", "var(--color-sand)"];

/** 같은 리더기를 쓰는 센터 입구는 하나로 고르고, 들어올 때와 나갈 때를 순서로 나눈다 */
const PICKS: { id: SpotId; label: string }[] = [
  { id: "school", label: "학교 정문" },
  { id: "crosswalk", label: "스마트횡단보도" },
  { id: "center-in", label: "센터 입구" },
  { id: "safehouse", label: "지킴이집" },
  { id: "academy", label: "학원 입구" },
  { id: "home", label: "집 현관" },
];

const noop = () => () => {};

type NDEFReaderLike = { scan: () => Promise<void>; onreading: (() => void) | null };

export default function SpotPage() {
  const s = useAppState();
  const now = useNow();
  const [pick, setPick] = useState<SpotId>("school");
  const [hit, setHit] = useState<string | null>(null);
  const nfcSupported = useSyncExternalStore(noop, () => "NDEFReader" in window, () => false);
  const [nfc, setNfc] = useState<"idle" | "on" | "error">("idle");
  const [newest, setNewest] = useState<SpotId | null>(null);

  const childStamps = s.stamps.filter((x) => x.card === "child");
  const stamped = (id: SpotId) => childStamps.find((x) => x.spot === id);

  // 센터 입구 리더기: 이미 들어왔으면 이번 도장은 '나감'
  const target: SpotId = pick === "center-in" && stamped("center-in") ? "center-out" : pick;
  const spot = spotById(target);
  const p = points(s.stamps);
  const e = expectationFor(s);
  const waitingHere = s.waiting && (s.waiting.spot === target || (pick === "center-in" && s.waiting.spot === "center-out"));

  useEffect(() => {
    if (!hit) return;
    const t = setTimeout(() => setHit(null), 1800);
    return () => clearTimeout(t);
  }, [hit]);

  function doTap(card: "child" | "friend") {
    tap(target, card);
    setNewest(card === "child" ? target : null);
    setHit(card === "child" ? `${CHILD.name} 도장 찍었어요` : `${FRIEND.name} 도장 찍었어요`);
  }

  async function startNfc() {
    try {
      const Reader = (window as unknown as { NDEFReader: new () => NDEFReaderLike }).NDEFReader;
      const reader = new Reader();
      await reader.scan();
      reader.onreading = () => doTap("child");
      setNfc("on");
    } catch {
      setNfc("error");
    }
  }

  return (
    <main className="page">
      <div className="page-head">
        <h1>거점 단말</h1>
        <p>
          거점마다 놓인 리더기예요. 아이는 휴대폰 없이 카드만 대요.
          <br />
          위치는 따로 추적하지 않아요.
        </p>
      </div>

      <div className="terminal">
        <section className="sheet" aria-labelledby="reader-title">
          <h2 id="reader-title">이 단말이 놓인 곳</h2>
          <div className="picker" role="group" aria-label="거점 고르기">
            {PICKS.map((x) => (
              <button key={x.id} type="button" className="btn btn--small" aria-pressed={pick === x.id} onClick={() => setPick(x.id)}>
                {x.label}
              </button>
            ))}
          </div>

          <div className="reader">
            <div>
              <div className="reader__spot">{spot.kind}</div>
              <div className="reader__name">{spot.name}</div>
            </div>
            <div className="reader__pad" data-hit={hit ? "true" : "false"} aria-live="polite">
              {hit ? <span className="reader__hit">{hit}</span> : <span>여기에 카드를<br />대 주세요</span>}
            </div>
            <div className="reader__cards">
              <button type="button" className="btn btn--primary" onClick={() => doTap("child")}>
                {CHILD.card} 대기
              </button>
              <button type="button" className="btn" onClick={() => doTap("friend")}>
                친구 {FRIEND.card} 대기
              </button>
            </div>
            {nfcSupported && nfc === "idle" && (
              <button type="button" className="btn btn--small" onClick={startNfc}>
                진짜 NFC 카드로 찍기
              </button>
            )}
            {nfc === "on" && <p className="small">NFC 카드를 기다리고 있어요. 아무 카드나 대면 서준 도장이 찍혀요.</p>}
            {nfc === "error" && <p className="small">NFC를 켜지 못했어요. 버튼으로 찍어 주세요.</p>}
          </div>

          {waitingHere && s.waiting && (
            <p className="waiting" role="status">
              기다리는 아이: {CHILD.name}. 평소 {fmt(s.waiting.expected)}쯤 오는데 아직 안 왔어요.
            </p>
          )}
        </section>

        <section className="sheet" aria-labelledby="route-title">
          <div className="route-head">
            <h2 id="route-title">
              {CHILD.name}의 오늘 하굣길 ({CHILD.grade})
            </h2>
            <div className="score">
              <b>{p.total}</b>
              <span className="muted">/ {MAX_POINTS}점</span>
            </div>
          </div>
          <ol className="stamps">
            {ROUTE.map((id, i) => {
              const sp = spotById(id);
              const st = stamped(id);
              const late = !st && s.waiting?.spot === id;
              return (
                <li
                  key={id}
                  className="stamp"
                  data-done={st ? "true" : "false"}
                  data-new={st && newest === id ? "true" : "false"}
                  data-late={late ? "true" : "false"}
                  style={{ ["--stamp-c" as string]: STAMP_COLORS[i % STAMP_COLORS.length] }}
                >
                  <span className="stamp__mark" aria-hidden="true">
                    {st ? "찍음" : i + 1}
                  </span>
                  <span className="stamp__text">
                    <strong>{sp.mission}</strong>
                    <span>
                      {sp.name}
                      {!sp.required && <span className="optional"> (지나가면 +5점)</span>}
                    </span>
                  </span>
                  <span className="stamp__time">{st ? fmt(st.at) : late ? "아직" : ""}</span>
                </li>
              );
            })}
          </ol>
          {p.together > 0 && <p className="small muted">친구와 같이 찍은 곳 {p.together}곳, 보너스 {p.together * 5}점</p>}

          <div className="rhythm" aria-live="polite">
            {e ? (
              <>
                <strong>
                  다음 도장: {spotById(e.next).name}, 평소 {fmt(e.at)}쯤
                </strong>
                <span className="muted">{e.basis} (지난 4주 화요일 기록으로 배운 리듬)</span>
                <ol>
                  <li>
                    {fmt(e.stage1)}까지 안 오면 {spotById(e.next).name} 단말에 &lsquo;아직 안 옴&rsquo;
                  </li>
                  <li>{fmt(e.stage2)}까지 안 오면 부모 카톡</li>
                </ol>
                {now > e.at && now < e.stage1 && <span className="small">조금 늦어지고 있어요. 아직 알림은 보내지 않아요.</span>}
              </>
            ) : (
              <strong>오늘 하굣길이 끝났어요.</strong>
            )}
          </div>
        </section>
      </div>

      <p className="small muted foot-note">
        점수는 정한 길 순서대로 찍기와 친구와 같이 찍기로만 모여요. 빨리 걸어도 점수가 오르지 않아요.
      </p>
    </main>
  );
}
