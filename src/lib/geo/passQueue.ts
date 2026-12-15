import type { PassRequest, PassResult } from "../types";

const RETRY_MS = 5_000;

/** 통과를 순서대로 보낸다. 인터넷이 끊기면 남겨 두었다가 다시 보낸다. 좌표는 담지 않는다 */
export function createPassQueue(
  send: (body: PassRequest) => Promise<PassResult>,
  onDone: (result: PassResult) => void,
  canRetry: (error: unknown) => boolean,
) {
  const waiting: PassRequest[] = [];
  let sending = false;
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function flush() {
    if (sending) return;
    sending = true;
    clearTimeout(timer);
    while (waiting.length > 0) {
      try {
        const result = await send(waiting[0]);
        if (stopped) return;
        onDone(result);
      } catch (e) {
        if (stopped) return;
        if (canRetry(e)) {
          timer = setTimeout(flush, RETRY_MS);
          break;
        }
      }
      waiting.shift();
    }
    sending = false;
  }

  return {
    add(body: PassRequest) {
      waiting.push(body);
      void flush();
    },
    stop() {
      stopped = true;
      clearTimeout(timer);
      waiting.length = 0;
    },
  };
}
