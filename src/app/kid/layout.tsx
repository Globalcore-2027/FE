import WalkProvider from "@/components/kid/WalkProvider";
import "./kid.css";

export default function KidLayout({ children }: LayoutProps<"/kid">) {
  return (
    <div className="kid">
      <WalkProvider>{children}</WalkProvider>
    </div>
  );
}
