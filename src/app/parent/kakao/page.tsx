"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { fmt, parseHM } from "@/lib/model";
import { type ChatMessage, clockNow, update, useAppState } from "@/lib/store";

type Schedule = {
  kind: "weekly" | "notice" | "unknown";
  days: { weekday: string; dismissal: string | null; next: { place: string; start: string | null; end: string | null }[] }[];
  changes: { date: string; weekday: string | null; dismissal: string | null; reason: string }[];
  summary: string;
};

type Kakao = { configured: boolean; connected: boolean } | null;

const SAMPLE = `[한빛초등학교 가정통신문]
12월 8일(화) 교직원 연수로 5교시 수업 후 13:50에 하교합니다.
방과후학교는 운영하지 않습니다.`;

/** 사진을 긴 변 1600px JPEG로 줄여서 보낸다 */
async function shrink(file: File): Promise<{ data: string; mediaType: string; preview: string }> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const url = canvas.toDataURL("image/jpeg", 0.85);
  return { data: url.split(",")[1], mediaType: "image/jpeg", preview: url };
}

function scheduleText(r: Schedule): string {
  const lines = [r.summary];
  for (const c of r.changes) lines.push(`${c.date}${c.dismissal ? `, ${c.dismissal} 하교` : ""} (${c.reason})`);
  for (const d of r.days.slice(0, 5)) {
    const after = d.next.map((n) => `${n.place}${n.start ? ` ${n.start}` : ""}`).join(", ");
    lines.push(`${d.weekday}: ${d.dismissal ?? "하교 시각 모름"}${after ? `, 이후 ${after}` : ""}`);
  }
  return lines.join("\n");
}

export default function ParentPage() {
  const s = useAppState();
  const [kakao, setKakao] = useState<Kakao>(null);
  const [kakaoNote, setKakaoNote] = useState<string | null>(null);
  const [push, setPush] = useState<ChatMessage | null>(null);
  const [text, setText] = useState("");
  const [image, setImage] = useState<{ data: string; mediaType: string; preview: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mine, setMine] = useState<{ id: string; at: number; text?: string; preview?: string }[]>([]);
  const [results, setResults] = useState<Record<string, Schedule>>({});
  const seen = useRef<Set<string> | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  // 카카오 연결 상태와 로그인에서 돌아온 결과
  useEffect(() => {
    const q = new URLSearchParams(location.search).get("kakao");
    if (q) history.replaceState(null, "", "/parent/kakao");
    const notes: Record<string, string> = {
      ok: "카카오톡과 연결했어요. 이제 알림이 진짜 카톡으로도 가요.",
      fail: "카카오 연결에 실패했어요. 다시 시도해 주세요.",
      nokey: "서버에 카카오 앱 키가 없어요. .env에 KAKAO_REST_API_KEY를 넣어 주세요.",
    };
    fetch("/api/kakao/status")
      .then((r) => r.json())
      .then((k: Kakao) => {
        setKakao(k);
        if (q && notes[q]) setKakaoNote(notes[q]);
      })
      .catch(() => setKakao({ configured: false, connected: false }));
  }, []);

  // 새 알림: 폰 푸시처럼 위에 띄우고, 카카오가 연결돼 있으면 진짜 카톡으로도 보낸다
  useEffect(() => {
    if (seen.current === null) {
      seen.current = new Set(s.messages.map((m) => m.id));
      return;
    }
    const fresh = s.messages.filter((m) => !seen.current!.has(m.id));
    if (!fresh.length) return;
    fresh.forEach((m) => seen.current!.add(m.id));
    const loud = fresh.filter((m) => m.push);
    if (loud.length) setPush(loud[loud.length - 1]);
    endRef.current?.scrollIntoView({ block: "end" });
  }, [s.messages]);

  useEffect(() => {
    if (!kakao?.connected) return;
    const todo = s.messages.filter((m) => m.push && !s.kakaoSent.includes(m.id));
    if (!todo.length) return;
    update((st) => ({ ...st, kakaoSent: [...st.kakaoSent, ...todo.map((m) => m.id)] }));
    for (const m of todo) {
      fetch("/api/kakao/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: `${m.title ?? ""}\n${m.text}` }),
      })
        .then(async (r) => {
          if (!r.ok) setKakaoNote(((await r.json().catch(() => null)) as { error?: string } | null)?.error ?? "카톡 전송에 실패했어요.");
        })
        .catch(() => setKakaoNote("카톡 전송에 실패했어요."));
    }
  }, [kakao, s.messages, s.kakaoSent]);

  useEffect(() => {
    if (!push) return;
    const t = setTimeout(() => setPush(null), 6000);
    return () => clearTimeout(t);
  }, [push]);

  // 처음 열면 마지막 메시지가 보이게
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, []);

  async function send() {
    if (busy || (!text.trim() && !image)) return;
    setBusy(true);
    setError(null);
    const id = `p-${Date.now()}`;
    const at = Math.round(clockNow(s.clock));
    setMine((m) => [...m, { id, at, text: text.trim() || undefined, preview: image?.preview }]);
    const body = { text: text.trim() || undefined, image: image ? { data: image.data, mediaType: image.mediaType } : undefined };
    setText("");
    setImage(null);
    try {
      const r = await fetch("/api/schedule", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const j = (await r.json()) as { schedule?: Schedule; error?: string };
      if (!r.ok || !j.schedule) throw new Error(j.error ?? "일정을 읽지 못했어요.");
      setResults((x) => ({ ...x, [id]: j.schedule! }));
      update((st) => ({
        ...st,
        messages: [
          ...st.messages,
          { id: `sched-${id}`, at, kind: "schedule", title: "일정을 읽었어요", text: scheduleText(j.schedule!) },
        ],
      }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "일정을 읽지 못했어요.");
    } finally {
      setBusy(false);
    }
  }

  function applyToday(r: Schedule) {
    const change = r.changes.find((c) => c.dismissal && parseHM(c.dismissal) != null);
    const tue = r.days.find((d) => d.weekday === "화" && d.dismissal && parseHM(d.dismissal) != null);
    const hm = change?.dismissal ?? tue?.dismissal;
    const start = hm ? parseHM(hm) : null;
    if (start == null) return;
    update((st) => ({
      ...st,
      override: { start, note: change?.reason ?? "주간 시간표" },
      messages: [
        ...st.messages,
        {
          id: `applied-${start}-${Date.now()}`,
          at: Math.round(clockNow(st.clock)),
          kind: "info",
          title: "오늘 기준을 바꿨어요",
          text: `오늘은 하교를 ${fmt(start)}로 보고 늦음을 판단할게요.`,
        },
      ],
    }));
  }

  const todayHM = (r: Schedule) =>
    r.changes.find((c) => c.dismissal && parseHM(c.dismissal) != null)?.dismissal ??
    r.days.find((d) => d.weekday === "화" && d.dismissal)?.dismissal ??
    null;

  // 부모가 보낸 말풍선과 채널 메시지를 시간순으로 섞는다
  const items = [
    ...s.messages.map((m) => ({ type: "msg" as const, at: m.at, key: m.id, m })),
    ...mine.map((m) => ({ type: "mine" as const, at: m.at, key: m.id, m })),
  ].sort((a, b) => a.at - b.at);

  return (
    <main className="kakao">
      <div className="kakao__head">
        <strong>세이프 루트</strong>
        <span className="small muted">알림 채널</span>
        <Link href="/parent/settings">알림 설정</Link>
      </div>

      {kakao && (
        <div className="kakao__connect">
          {kakao.connected ? (
            <span>진짜 카카오톡으로도 받는 중이에요.</span>
          ) : (
            <>
              <span>시연 폰에서 진짜 카톡으로 받기</span>
              <a className="btn btn--small btn--primary" href="/api/kakao/login">
                카카오 연결
              </a>
            </>
          )}
        </div>
      )}
      {kakaoNote && <p className="kakao__connect" role="status">{kakaoNote}</p>}

      <div className="kakao__list" aria-label="세이프 루트 메시지" aria-live="polite">
        <span className="kakao__day">{s.dateLabel}</span>
        {items.map((it) =>
          it.type === "msg" ? (
            <div key={it.key} className="msg" data-kind={it.m.kind}>
              <span className="msg__avatar" aria-hidden="true">세</span>
              <div>
                <div className="msg__who">세이프 루트</div>
                <div className="msg__row">
                  <div className="msg__card">
                    {it.m.title && <div className="msg__band">{it.m.title}</div>}
                    <div className="msg__body">
                      {it.m.text}
                      {it.m.kind === "schedule" &&
                        (() => {
                          const r = results[it.m.id.replace("sched-", "")];
                          const hm = r ? todayHM(r) : null;
                          if (!hm) return null;
                          const applied = s.override?.start === parseHM(hm);
                          return (
                            <button type="button" className="btn btn--small" disabled={applied} onClick={() => applyToday(r!)}>
                              {applied ? "오늘 기준에 반영됨" : `오늘 하교 ${hm}로 반영`}
                            </button>
                          );
                        })()}
                    </div>
                  </div>
                  <span className="msg__time">{fmt(it.m.at)}</span>
                </div>
              </div>
            </div>
          ) : (
            <div key={it.key} className="mine">
              <span className="msg__time">{fmt(it.m.at)}</span>
              <div className="mine__bubble">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {it.m.preview && <img src={it.m.preview} alt="올린 일정 사진" />}
                {it.m.text}
              </div>
            </div>
          ),
        )}
        {busy && <div className="typing">일정을 읽는 중이에요</div>}
        <div ref={endRef} />
      </div>

      <form
        className="composer"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <label className="visually-hidden" htmlFor="sched-text">
          시간표나 가정통신문 내용
        </label>
        <textarea
          id="sched-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="시간표, 학원 안내문, 가정통신문 사진이나 글을 보내면 오늘 기준 시각을 맞춰요"
        />
        {image && <p className="small">사진 1장을 붙였어요.</p>}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="row">
          <span className="btn btn--small file-btn">
            사진 붙이기
            <input
              type="file"
              accept="image/*"
              aria-label="일정 사진 붙이기"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                try {
                  setImage(await shrink(f));
                } catch {
                  setError("사진을 열지 못했어요.");
                }
              }}
            />
          </span>
          <button type="button" className="btn btn--small" onClick={() => setText(SAMPLE)}>
            예시 공지 넣기
          </button>
          <button type="submit" className="btn btn--small btn--primary" disabled={busy || (!text.trim() && !image)}>
            {busy ? "읽는 중" : "보내기"}
          </button>
        </div>
      </form>

      {push && (
        <div className="push" role="status">
          <span className="msg__avatar" aria-hidden="true">세</span>
          <p>
            <strong>{push.title}</strong>
            <br />
            {push.text.split("\n")[0]}
          </p>
          <button type="button" onClick={() => setPush(null)}>
            닫기
          </button>
        </div>
      )}
    </main>
  );
}
