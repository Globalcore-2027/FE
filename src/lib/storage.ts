/** 기기에 저장하는 작은 상태. 같은 브라우저의 아이 창과 보호자 창이 함께 쓴다 */
export function createStore<T extends object>(key: string, initial: T) {
  const listeners = new Set<() => void>();
  let cachedText: string | null = null;
  let cached: T = initial;

  function get(): T {
    let text: string | null = null;
    try {
      text = localStorage.getItem(key);
    } catch {
      // 저장소를 막아 둔 브라우저에서는 처음 값으로 쓴다
    }
    // 내용이 같으면 같은 객체를 돌려줘야 화면이 끝없이 다시 그려지지 않는다
    if (text !== cachedText) {
      cachedText = text;
      try {
        cached = text ? { ...initial, ...(JSON.parse(text) as Partial<T>) } : initial;
      } catch {
        cached = initial;
      }
    }
    return cached;
  }

  /** 저장하지 못하면 false. 화면은 바꾸지 않고 그대로 둔다 */
  function set(patch: Partial<T>): boolean {
    try {
      localStorage.setItem(key, JSON.stringify({ ...get(), ...patch }));
    } catch {
      return false;
    }
    listeners.forEach((l) => l());
    return true;
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) listener();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  }

  return { get, set, subscribe, initial };
}
