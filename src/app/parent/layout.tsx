import PinGate from "@/components/parent/PinGate";
import TabBar from "@/components/parent/TabBar";
import "./parent.css";

export default function ParentLayout({ children }: LayoutProps<"/parent">) {
  return (
    <div className="parent">
      <PinGate>
        {children}
        <TabBar />
      </PinGate>
    </div>
  );
}
