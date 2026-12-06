"use client";

import Link from "next/link";
import { CHILD, fmt, spotById } from "@/lib/model";
import { LEGS, TYPICAL_START, update, useAppState } from "@/lib/store";

export default function SettingsPage() {
  const s = useAppState();
  const set = (patch: Partial<typeof s.settings>) => update((st) => ({ ...st, settings: { ...st.settings, ...patch } }));

  return (
    <main className="page">
      <div className="settings">
        <div className="page-head">
          <Link className="link" href="/parent">
            카톡으로 돌아가기
          </Link>
          <h1>알림 설정</h1>
          <p>
            시간을 하나하나 넣지 않아도 돼요.
            <br />
            {CHILD.name}의 지난 4주 도장 기록에서 요일별 리듬을 배워요.
          </p>
        </div>

        <section className="sheet" aria-labelledby="learned">
          <h2 id="learned">배운 화요일 리듬</h2>
          <table className="table">
            <thead>
              <tr>
                <th scope="col">구간</th>
                <th scope="col">평소 걸린 시간</th>
                <th scope="col">흔들림</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>하교 (학교 정문 도장)</td>
                <td className="num">{fmt(TYPICAL_START)}</td>
                <td className="num">
                  {s.override ? `오늘은 ${fmt(s.override.start)}` : ""}
                </td>
              </tr>
              {LEGS.map((l) => (
                <tr key={`${l.from}-${l.to}`}>
                  <td>
                    {spotById(l.from).name}에서 {spotById(l.to).name}까지
                  </td>
                  <td className="num">{Math.round(l.typical)}분</td>
                  <td className="num">±{Math.max(1, Math.round(l.spread))}분</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="small muted foot-note">
            늦음 기준은 구간마다 &lsquo;평소 시간 + 흔들림의 두 배&rsquo;이고, 최소 여유보다 짧아지지 않아요.
          </p>
        </section>

        <section className="sheet" aria-labelledby="levels">
          <h2 id="levels">알림 단계</h2>
          <div className="field">
            <label id="grace-label">최소 여유</label>
            <div className="row" role="group" aria-labelledby="grace-label">
              {[3, 5, 10].map((v) => (
                <button key={v} type="button" className="btn btn--small" aria-pressed={s.settings.minGrace === v} onClick={() => set({ minGrace: v })}>
                  {v}분
                </button>
              ))}
            </div>
            <p className="small muted">이만큼 지나면 다음 기관 단말에 먼저 &lsquo;아직 안 옴&rsquo;이 떠요.</p>
          </div>
          <div className="field foot-note">
            <label id="parent-label">부모 카톡까지</label>
            <div className="row" role="group" aria-labelledby="parent-label">
              {[5, 10, 15].map((v) => (
                <button key={v} type="button" className="btn btn--small" aria-pressed={s.settings.parentAfter === v} onClick={() => set({ parentAfter: v })}>
                  {v}분 더
                </button>
              ))}
            </div>
            <p className="small muted">기관에서 먼저 확인할 시간을 두고, 그래도 안 오면 카톡을 보내요.</p>
          </div>
          <label className="check foot-note">
            <input type="checkbox" checked={s.settings.dailySummary} onChange={(e) => set({ dailySummary: e.target.checked })} />
            집에 도착하면 하루 요약 한 번 받기
          </label>
        </section>
      </div>
    </main>
  );
}
