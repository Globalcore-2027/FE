"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarIcon, HomeIcon, PeopleIcon, PersonIcon, RouteIcon } from "@/components/common/Icons";

const TABS = [
  { href: "/parent", name: "오늘", Icon: HomeIcon },
  { href: "/parent/route", name: "귀갓길", Icon: RouteIcon },
  { href: "/parent/schedule", name: "일정", Icon: CalendarIcon },
  { href: "/parent/care", name: "돌봄", Icon: PeopleIcon },
  { href: "/parent/me", name: "마이", Icon: PersonIcon },
];

/** 탭 첫 화면에서만 보인다. 안쪽 화면에는 아래 버튼이 있다 */
export default function TabBar() {
  const path = usePathname();
  if (!TABS.some((t) => t.href === path)) return null;
  return (
    <nav className="p-tabs" aria-label="보호자 메뉴">
      {TABS.map(({ href, name, Icon }) => (
        <Link key={href} href={href} aria-current={href === path ? "page" : undefined}>
          <span className="p-tabs__icon">
            <Icon />
          </span>
          {name}
        </Link>
      ))}
    </nav>
  );
}
