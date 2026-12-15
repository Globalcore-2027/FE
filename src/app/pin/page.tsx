"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, useSyncExternalStore } from "react";
import { BackIcon, EraseIcon } from "@/components/common/Icons";
import { checkPin, hasPin, savePin, subscribePin } from "@/lib/pin";
import "./pin.css";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "erase"];
type Step = "check" | "new" | "again";

const TITLE: Record<Step, string> = { check: "PIN 번호를 눌러 주세요", new: "새 PIN 네 자리를 정해 주세요", again: "한 번 더 눌러 주세요" };
const NOTE: Record<Step, string> = { check: "보호자만 볼 수 있는 화면이에요", new: "아이가 보호자 화면을 열지 못하게 해요", again: "방금 정한 번호를 확인해요" };

function Pin() {
  const router = useRouter();
  const isChange = useSearchParams().get("change") === "1";
  const exists = useSyncExternalStore<boolean | null>(subscribePin, hasPin, () => null);
  const [step, setStep] = useState<Step | null>(null);
  const [digits, setDigits] = useState("");
  const [first, setFirst] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (exists === null) return null;
  const now: Step = step ?? (exists ? "check" : "new");

  async function finish(pin: string) {
    if (now === "new") {
      setFirst(pin);
      setStep("again");
      return;
    }
    if (now === "again") {
      if (pin !== first) {
        setStep("new");
        setError("번호가 달라요. 처음부터 정해 주세요.");
        return;
      }
      await savePin(pin);
      router.replace(isChange ? "/parent/me" : "/parent");
      return;
    }
    const result = await checkPin(pin);
    if (result.ok) {
      if (isChange) setStep("new");
      else router.replace("/parent");
    } else {
      setError(result.waitMin > 0 ? `여러 번 틀렸어요. ${result.waitMin}분 뒤에 다시 눌러 주세요.` : `번호가 달라요. ${result.triesLeft}번 더 할 수 있어요.`);
    }
  }

  async function press(key: string) {
    if (key === "erase") {
      setDigits(digits.slice(0, -1));
      return;
    }
    setError("");
    const next = digits + key;
    setDigits(next);
    if (next.length < 4) return;
    setBusy(true);
    try {
      await finish(next);
    } catch (e) {
      setStep(null);
      setError(e instanceof Error && e.message === "PIN_EXISTS" ? "이미 정한 PIN이 있어요. 그 번호를 눌러 주세요." : "저장하지 못했어요. 다시 눌러 주세요.");
    } finally {
      setDigits("");
      setBusy(false);
    }
  }

  return (
    <main className="pin">
      <Link href={isChange ? "/parent/me" : "/"} aria-label="뒤로 가기">
        <BackIcon />
      </Link>
      <h1>{TITLE[now]}</h1>
      <p className="pin__note" data-error={error !== ""} role="status">
        {error || NOTE[now]}
      </p>
      <div className="pin__dots" role="img" aria-label={`네 자리 중 ${digits.length}자리 입력함`}>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} data-on={i < digits.length} />
        ))}
      </div>
      {now === "new" && !isChange && (
        <button type="button" className="pin__skip" onClick={() => router.replace("/parent")}>
          나중에 정할게요
        </button>
      )}
      <div className="pin__keys">
        {KEYS.map((key) =>
          key === "" ? (
            <span key="blank" />
          ) : (
            <button key={key} type="button" disabled={busy} aria-label={key === "erase" ? "지우기" : undefined} onClick={() => void press(key)}>
              {key === "erase" ? <EraseIcon /> : key}
            </button>
          ),
        )}
      </div>
    </main>
  );
}

export default function PinPage() {
  return (
    <Suspense>
      <Pin />
    </Suspense>
  );
}
