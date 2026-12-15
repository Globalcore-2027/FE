import Link from "next/link";
import { BackIcon } from "@/components/common/Icons";

export default function SubHeader({ title, back }: { title: string; back?: string }) {
  return (
    <header className="p-sub-header">
      {back && (
        <Link href={back} aria-label="뒤로 가기">
          <BackIcon />
        </Link>
      )}
      <h1>{title}</h1>
    </header>
  );
}
