"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import SubHeader from "@/components/parent/SubHeader";
import { canWriteTag, writeTag } from "@/lib/nfc";
import { STICKER_SPOTS, stickerUrl } from "@/lib/sticker";

const noop = () => () => {};

/** 거점에 붙일 스티커를 준비하는 사람이 쓴다. 보호자와 아이 화면에서는 들어오지 않는다 */
export default function SpotPage() {
  const origin = useSyncExternalStore(noop, () => location.origin, () => "");
  const writable = useSyncExternalStore(noop, canWriteTag, () => false);
  const [waiting, setWaiting] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const turn = useRef<AbortController | null>(null);
  useEffect(() => () => turn.current?.abort(), []);

  async function write(code: string, name: string) {
    turn.current?.abort();
    const mine = (turn.current = new AbortController());
    setWaiting(code);
    setNote(`${name} 스티커를 폰 뒷면에 대 주세요.`);
    try {
      await writeTag(stickerUrl(origin, code), mine.signal);
      if (turn.current === mine) setNote(`${name} 스티커를 만들었어요.`);
    } catch {
      // 다른 거점을 눌러 멈춘 것은 실패가 아니다
      if (turn.current === mine) setNote("스티커에 쓰지 못했어요. NFC가 켜져 있는지 보고 다시 해 주세요.");
    }
    if (turn.current === mine) setWaiting(null);
  }

  async function copy(code: string, name: string) {
    try {
      await navigator.clipboard.writeText(stickerUrl(origin, code));
      setNote(`${name} 주소를 복사했어요.`);
    } catch {
      setNote("복사하지 못했어요. 주소를 길게 눌러 복사해 주세요.");
    }
  }

  return (
    <main className="p-page is-sub">
      <SubHeader title="스티커 만들기" />
      <div>
        <h2 className="p-title">
          거점마다 스티커를
          <br />
          하나씩 만들어요
        </h2>
        <p className="p-desc">
          {writable ? (
            "거점을 고르고 빈 스티커를 폰 뒷면에 대세요."
          ) : (
            <>
              주소를 복사해 NFC 쓰기 앱에 넣으세요.
              <br />
              안드로이드 Chrome에서는 여기서 바로 쓸 수 있어요.
            </>
          )}
        </p>
      </div>
      <ul className="p-card-list">
        {STICKER_SPOTS.map(({ code, name }) => (
          <li key={code}>
            <span>
              <strong>{name}</strong>
              <small>{stickerUrl(origin, code)}</small>
            </span>
            <button type="button" className="p-link" onClick={() => void (writable ? write(code, name) : copy(code, name))}>
              {writable ? (waiting === code ? "기다리는 중" : "쓰기") : "복사"}
            </button>
          </li>
        ))}
      </ul>
      <p className="p-desc" role="status">
        {note}
      </p>
    </main>
  );
}
