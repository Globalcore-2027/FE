"use client";

import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { isUnlocked } from "@/lib/pin";

const noop = () => () => {};

/** PIN을 정해 둔 기기에서는 PIN을 누른 창에서만 보호자 화면을 연다 */
export default function PinGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const open = useSyncExternalStore<boolean | null>(noop, isUnlocked, () => null);
  useEffect(() => {
    if (open === false) router.replace("/pin");
  }, [open, router]);
  return open ? children : null;
}
