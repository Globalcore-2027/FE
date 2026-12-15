"use client";

import { useSyncExternalStore } from "react";
import type { createStore } from "./storage";

/** 저장소가 바뀌면 화면을 다시 그린다. 다른 창에서 바꾼 것도 따라간다 */
export function useStore<T extends object>(store: ReturnType<typeof createStore<T>>): T {
  return useSyncExternalStore(store.subscribe, store.get, () => store.initial);
}
