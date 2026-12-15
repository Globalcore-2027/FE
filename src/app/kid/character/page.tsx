/* eslint-disable @next/next/no-img-element -- 크기가 작은 SVG라 최적화가 필요 없다 */
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Hills from "@/components/kid/Hills";
import KidLoading from "@/components/kid/KidLoading";
import { CHARACTERS, characterImage } from "@/components/kid/names";
import { useWalkContext } from "@/components/kid/WalkProvider";
import { api } from "@/lib/api";
import type { Character, TodayResponse } from "@/lib/types";

export default function CharacterPage() {
  const router = useRouter();
  const { today, loadError, apply } = useWalkContext();
  const [picked, setPicked] = useState<Character | null>(null);
  const [failed, setFailed] = useState(false);
  if (!today) return <KidLoading failed={loadError !== null} />;
  const current = picked ?? today.child.character;

  async function save(now: TodayResponse) {
    try {
      await api.putCharacter(current);
      apply({ ...now, child: { ...now.child, character: current } });
      router.push("/kid");
    } catch {
      setFailed(true);
    }
  }

  return (
    <main className="kid-screen pick">
      <Hills top={34} />
      <h1 className="kid-title">누구랑 같이 갈까?</h1>
      <img className="pick__big" src={characterImage(current)} alt="" />
      <fieldset className="pick__panel">
        <legend className="visually-hidden">캐릭터</legend>
        <div className="pick__grid">
          {CHARACTERS.map(({ id, name }) => (
            <label key={id} className="pick__one">
              <input type="radio" name="character" value={id} checked={id === current} onChange={() => setPicked(id)} aria-label={name} />
              <img src={characterImage(id)} alt="" />
            </label>
          ))}
        </div>
        <button type="button" className="kid-button" onClick={() => void save(today)}>
          {failed ? "한 번 더 눌러 줘!" : "이 친구랑 갈래!"}
        </button>
      </fieldset>
    </main>
  );
}
