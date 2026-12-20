"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import SubHeader from "@/components/parent/SubHeader";
import { CARE_KINDS, careStore, formProblem, toRegistered, type CenterForm } from "@/lib/care";
import { formatTime } from "@/lib/format";
import { useToday } from "@/lib/hooks";
import { CARE_PLACES } from "@/lib/route";
import { toPhone } from "@/lib/settings";

const START: CenterForm = { name: "", kind: CARE_KINDS[0], address: "", phone: "", open: 13 * 60, close: 19 * 60, walkMin: 10, dropInSeats: 3, fee: 0, intro: "", photo: "" };

/** 기기에 저장할 만큼 사진을 줄인다. 사진에 든 촬영 위치도 이때 빠진다 */
async function shrinkPhoto(file: File): Promise<string> {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 900 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas.toDataURL("image/jpeg", 0.8);
}

/** "13:30" → 810. 시각으로 읽을 수 없으면 원래 값을 둔다 */
const minuteOf = (text: string, fallback: number) => (/^\d{2}:\d{2}$/.test(text) ? Number(text.slice(0, 2)) * 60 + Number(text.slice(3)) : fallback);

/** 돌봄기관이 직접 기관을 등록한다. 등록한 곳은 보호자의 돌봄 목록에 함께 보인다 */
export default function CareRegisterPage() {
  const router = useRouter();
  const { today } = useToday();
  const [form, setForm] = useState(START);
  const [problem, setProblem] = useState("");
  const set = (patch: Partial<CenterForm>) => setForm({ ...form, ...patch });

  async function pickPhoto(input: HTMLInputElement) {
    const file = input.files?.[0];
    if (!file) return;
    try {
      set({ photo: await shrinkPhoto(file) });
      setProblem("");
    } catch {
      setProblem("이 사진은 열 수 없어요. 다른 사진으로 해 주세요.");
    }
  }

  function submit() {
    if (!today) return;
    const found = formProblem(form);
    if (found) return setProblem(found);
    const center = toRegistered(form, CARE_PLACES.school, `self-${Date.now().toString(36)}`, today.clock.date);
    if (!careStore.set({ registered: [center, ...careStore.get().registered] })) return setProblem("이 브라우저에 저장할 수 없어요. 일반 창에서 열어 주세요.");
    router.replace(`/parent/care/${encodeURIComponent(center.id)}`);
  }

  return (
    <main className="p-page is-sub">
      <SubHeader title="기관 등록" back="/parent/care" />
      <div>
        <h2 className="p-title">
          하루 맡길 곳을 찾는
          <br />
          보호자에게 기관을 알려요
        </h2>
        <p className="p-desc">
          등록한 기관은 근처 보호자의 돌봄 목록에 보여요.
          <br />
          지금은 시연용이라 이 기기에만 저장해요.
        </p>
      </div>
      <div className="p-lines">
        <label className="p-photo-pick" data-empty={!form.photo}>
          기관 사진 (선택)
          {/* eslint-disable-next-line @next/next/no-img-element -- 방금 고른 사진의 데이터 주소다 */}
          {form.photo ? <img src={form.photo} alt="고른 기관 사진" /> : <span>사진을 골라 주세요</span>}
          <input type="file" accept="image/*" className="visually-hidden" onChange={(e) => void pickPhoto(e.target)} />
        </label>
        <label>
          기관 이름
          <input type="text" maxLength={30} placeholder="○○다함께돌봄센터" value={form.name} onChange={(e) => set({ name: e.target.value })} />
        </label>
        <label>
          종류
          <select value={form.kind} onChange={(e) => set({ kind: e.target.value })}>
            {CARE_KINDS.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <label>
          주소 (선택)
          <input type="text" maxLength={60} placeholder="도로명 주소" value={form.address} onChange={(e) => set({ address: e.target.value })} />
        </label>
        <label>
          전화번호
          <input type="tel" inputMode="tel" placeholder="02-000-0000" value={form.phone} onChange={(e) => set({ phone: toPhone(e.target.value) })} />
        </label>
        <div className="p-lines__pair">
          <label>
            여는 시각
            <input type="time" value={formatTime(form.open)} onChange={(e) => set({ open: minuteOf(e.target.value, form.open) })} />
          </label>
          <label>
            닫는 시각
            <input type="time" value={formatTime(form.close)} onChange={(e) => set({ close: minuteOf(e.target.value, form.close) })} />
          </label>
        </div>
        <label>
          학교에서 걸어서
          <select value={form.walkMin} onChange={(e) => set({ walkMin: Number(e.target.value) })}>
            {[5, 10, 15, 20, 30].map((n) => (
              <option key={n} value={n}>
                {n}분
              </option>
            ))}
          </select>
        </label>
        <label>
          하루 이용 정원
          <select value={form.dropInSeats} onChange={(e) => set({ dropInSeats: Number(e.target.value) })}>
            <option value={0}>전화로 문의 받기</option>
            {[1, 2, 3, 5, 10].map((n) => (
              <option key={n} value={n}>
                {n}명
              </option>
            ))}
          </select>
        </label>
        <label>
          하루 이용료 (원)
          <input type="number" inputMode="numeric" min={0} step={1000} value={form.fee} onChange={(e) => set({ fee: Math.max(0, Number(e.target.value) || 0) })} />
        </label>
        <label>
          기관 소개 (선택)
          <textarea rows={3} maxLength={120} placeholder="프로그램, 간식, 하원 방법을 적어 주세요" value={form.intro} onChange={(e) => set({ intro: e.target.value })} />
        </label>
      </div>
      {problem && (
        <p className="p-notice" role="alert">
          {problem}
        </p>
      )}
      <button type="button" className="p-button is-bottom" onClick={submit}>
        등록하기
      </button>
    </main>
  );
}
