"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { CheckIcon } from "@/components/common/Icons";
import { careStore } from "@/lib/care";
import { formatDate } from "@/lib/format";
import { useStore } from "@/lib/useStore";

const STEPS = [
  ["신청 접수", "기관이 신청 내용을 확인해요."],
  ["기관 연락", "적어 주신 연락처로 기관이 연락해요."],
  ["이용 확정", "통화로 시간과 준비물을 정해요."],
];

function Done() {
  const id = useSearchParams().get("id");
  const { requests } = useStore(careStore);
  const request = requests.find((r) => r.id === id);

  return (
    <main className="p-page is-sub p-done">
      <div className="p-done__mark" aria-hidden="true">
        <CheckIcon />
      </div>
      <h1 className="p-title" role="status">
        이용 신청을
        <br />
        보냈어요
      </h1>
      {request && (
        <p className="p-desc">
          {request.centerName} · {formatDate(request.date)} · {request.type}
        </p>
      )}
      <ol className="p-steps">
        {STEPS.map(([title, text], i) => (
          <li key={title}>
            <b>{i + 1}</b>
            <strong>{title}</strong>
            <small>{text}</small>
          </li>
        ))}
      </ol>
      <p className="p-desc">지금은 시연용이라 기관에 실제로 전달되지 않아요.</p>
      <div className="p-done__actions">
        <Link className="p-button is-line" href="/parent/care">
          닫기
        </Link>
        <Link className="p-button" href="/parent/care#requests">
          신청 내역 보기
        </Link>
      </div>
    </main>
  );
}

export default function CareDonePage() {
  return (
    <Suspense fallback={<main className="p-page is-sub" />}>
      <Done />
    </Suspense>
  );
}
