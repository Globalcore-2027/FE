"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { fmt } from "@/lib/model";
import { resetDemo, setClock, START_MINUTE, useAppState, useNow, useWatcher } from "@/lib/store";

const LINKS = [
  { href: "/", label: "소개" },
  { href: "/spot", label: "거점 단말 (아이)" },
  { href: "/parent", label: "부모 카톡" },
  { href: "/city", label: "지자체" },
];

const JUMPS: [string, number][] = [
  ["하교 전 14:30", START_MINUTE],
  ["센터 출발 16:20", 16 * 60 + 20],
  ["학원 늦음 16:45", 16 * 60 + 45],
  ["귀가 18:00", 18 * 60],
];

export default function TopBar() {
  const path = usePathname();
  const s = useAppState();
  const now = useNow();
  useWatcher();

  return (
    <header className="bar">
      <div className="bar__in">
        <Link href="/" className="wordmark">
          세이프 루트
        </Link>
        <nav className="nav" aria-label="화면">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} aria-current={path === l.href || (l.href !== "/" && path.startsWith(l.href)) ? "page" : undefined}>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="clock">
          <div>
            <div className="clock__label">시연 시계, {s.dateLabel}</div>
            <div className="clock__time" aria-live="off">
              {fmt(now)}
            </div>
          </div>
          <button
            type="button"
            className={`btn btn--small ${s.clock.running ? "" : "btn--primary"}`}
            onClick={() => setClock({ running: !s.clock.running })}
          >
            {s.clock.running ? "멈춤" : "시간 흐르기"}
          </button>
          <details>
            <summary className="btn btn--small">시간 옮기기</summary>
            <div className="clock__menu">
              <div className="row">
                {JUMPS.map(([label, at]) => (
                  <button key={label} type="button" className="btn btn--small" onClick={() => setClock({ at })}>
                    {label}
                  </button>
                ))}
              </div>
              <div>
                <div className="small muted">빠르기 (실제 1초에 흐르는 분)</div>
                <div className="row">
                  {[0.5, 1, 3].map((v) => (
                    <button
                      key={v}
                      type="button"
                      className="btn btn--small"
                      aria-pressed={s.clock.speed === v}
                      onClick={() => setClock({ speed: v })}
                    >
                      {v}분
                    </button>
                  ))}
                </div>
              </div>
              <button type="button" className="btn btn--small" onClick={resetDemo}>
                시연 처음부터
              </button>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
