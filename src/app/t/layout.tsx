import KakaoAlerts from "@/components/common/KakaoAlerts";
import "../kid/kid.css";

export default function StickerLayout({ children }: LayoutProps<"/t">) {
  return (
    <div className="kid">
      {/* 집 스티커로 하굣길이 끝나도 도착을 알린다 */}
      <KakaoAlerts />
      {children}
    </div>
  );
}
