import KakaoAlerts from "@/components/common/KakaoAlerts";
import WalkProvider from "@/components/kid/WalkProvider";
import "./kid.css";

export default function KidLayout({ children }: LayoutProps<"/kid">) {
  return (
    <div className="kid">
      <KakaoAlerts />
      <WalkProvider>{children}</WalkProvider>
    </div>
  );
}
