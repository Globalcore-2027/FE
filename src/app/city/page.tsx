"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { CITY_LEGS, CITY_SPOTS, DEMO_KIDS, DEMO_WEEKS } from "@/lib/city";

const CityMap = dynamic(() => import("@/components/CityMap"), {
  ssr: false,
  loading: () => <div className="map" aria-busy="true" />,
});

type Report = { headline: string; items: { place: string; finding: string; suggestion: string }[]; caution: string };

const pct = (x: number) => `${Math.round(x * 100)}%`;

export default function CityPage() {
  const [report, setReport] = useState<Report | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function make() {
    setBusy(true);
    setError(null);
    try {
      const r = await fetch("/api/report", { method: "POST" });
      const j = (await r.json()) as { report?: Report; error?: string };
      if (!r.ok || !j.report) throw new Error(j.error ?? "리포트를 만들지 못했어요.");
      setReport(j.report);
    } catch (e) {
      setError(e instanceof Error ? e.message : "리포트를 만들지 못했어요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page">
      <div className="page-head">
        <span className="demo-note">
          데모 데이터: 가상의 한빛초 4~6학년 {DEMO_KIDS}명, {DEMO_WEEKS}주
        </span>
        <h1>동네 하굣길</h1>
        <p>
          아이 이름 없이 거점별, 구간별 숫자만 모여요.
          <br />
          스마트횡단보도와 CCTV가 닿지 않는 구간을 보는 자료예요.
        </p>
      </div>

      <div className="city">
        <section aria-labelledby="map-title">
          <h2 id="map-title" className="visually-hidden">
            지도
          </h2>
          <CityMap />
          <div className="legend">
            <span>
              <i style={{ ["--dot" as string]: "var(--color-accent-2)" }} />
              세이프 루트 거점 (원이 클수록 도장이 많아요)
            </span>
            <span>
              <i style={{ ["--dot" as string]: "var(--color-mint-deep)" }} />
              새 통학로 (담장 안쪽 보행로)
            </span>
            <span>
              <i style={{ ["--dot" as string]: "var(--color-accent-deep)" }} />
              어린이보호구역 (공공데이터)
            </span>
          </div>
        </section>

        <section className="sheet" aria-labelledby="legs-title">
          <h2 id="legs-title">구간별</h2>
          <table className="table">
            <thead>
              <tr>
                <th scope="col">구간</th>
                <th scope="col">평소</th>
                <th scope="col">10분 넘게 늦음</th>
                <th scope="col">정한 길 벗어남</th>
              </tr>
            </thead>
            <tbody>
              {CITY_LEGS.map((l) => (
                <tr key={l.id} data-hot={l.late >= 0.1 ? "true" : "false"}>
                  <td>
                    {l.from}에서 {l.to}
                    <span className="note">
                      몰리는 때 {l.peak}
                      {l.note ? `. ${l.note}` : ""}
                    </span>
                  </td>
                  <td className="num">{l.typical}분</td>
                  <td className="num">{pct(l.late)}</td>
                  <td className="num">{pct(l.offRoute)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="small muted foot-note">
            거점 {CITY_SPOTS.length}곳. 도장이 적은 구간이 곧 위험한 구간은 아니에요. 사고 이력, 조도, 현장 확인과 같이 봐야 해요.
          </p>
        </section>

        <section className="sheet report" aria-labelledby="report-title" aria-busy={busy}>
          <div className="route-head">
            <h2 id="report-title">이번 주 확인할 구간</h2>
            <button type="button" className="btn btn--primary" onClick={make} disabled={busy}>
              {busy ? "AI가 읽는 중" : report ? "다시 만들기" : "AI 리포트 만들기"}
            </button>
          </div>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          {busy && !report && (
            <div aria-hidden="true">
              <div className="skeleton" />
              <div className="skeleton" />
              <div className="skeleton" />
            </div>
          )}
          {!busy && !report && !error && (
            <p className="muted">위 집계를 AI가 읽고, 자치경찰단과 지자체가 먼저 볼 구간을 세 개 안으로 골라요.</p>
          )}
          {report && (
            <>
              <p>
                <strong>{report.headline}</strong>
              </p>
              <ol>
                {report.items.map((it) => (
                  <li key={it.place}>
                    <strong>{it.place}</strong>
                    {it.finding} {it.suggestion}
                  </li>
                ))}
              </ol>
              <p className="small muted foot-note">{report.caution}</p>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
