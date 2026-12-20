import "../parent/parent.css";

export default function SpotLayout({ children }: LayoutProps<"/spot">) {
  return <div className="parent">{children}</div>;
}
