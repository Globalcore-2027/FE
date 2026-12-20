import type { Metadata } from "next";
import StickerPass from "@/components/kid/StickerPass";

export const metadata: Metadata = { robots: { index: false } };

/** NFC 스티커가 여는 주소. 통과는 화면이 열린 뒤에 보낸다. 미리보기가 주소를 읽어도 기록되지 않는다 */
export default async function StickerPage({ params }: PageProps<"/t/[token]">) {
  const { token } = await params;
  return <StickerPass token={decode(token)} />;
}

/** 잘못된 %가 섞인 주소도 화면은 열고, 서버가 모르는 스티커로 답하게 한다 */
function decode(token: string) {
  try {
    return decodeURIComponent(token);
  } catch {
    return token;
  }
}
