import "./parent.css";

export default function ParentLayout({ children }: LayoutProps<"/parent">) {
  return <div className="parent">{children}</div>;
}
