/** 안드로이드 Chrome에만 있다. 타입이 표준에 없어 쓰는 만큼만 적는다 */
interface NdefWriter {
  write(message: { records: { recordType: "url"; data: string }[] }, options?: { signal?: AbortSignal }): Promise<void>;
}

const writerOf = () => (globalThis as { NDEFReader?: new () => NdefWriter }).NDEFReader;

export const canWriteTag = () => writerOf() !== undefined;

/** 스티커를 댈 때까지 기다렸다가 주소를 넣는다 */
export async function writeTag(url: string, signal: AbortSignal) {
  const Writer = writerOf();
  if (!Writer) throw new Error("NFC를 쓸 수 없다");
  await new Writer().write({ records: [{ recordType: "url", data: url }] }, { signal });
}
