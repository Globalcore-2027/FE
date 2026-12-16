import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

const IV = 12;
const TAG = 16;
const keyOf = (secret: string) => createHash("sha256").update(`saferoute-cookie:${secret}`).digest();

/** 브라우저가 들고 있어도 읽거나 고칠 수 없게 잠근다 (AES-256-GCM) */
export function seal(value: unknown, secret: string): string {
  const iv = randomBytes(IV);
  const cipher = createCipheriv("aes-256-gcm", keyOf(secret), iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
}

/** 고쳐졌거나 다른 열쇠로 잠근 값이면 null */
export function unseal<T>(text: string, secret: string): T | null {
  try {
    const raw = Buffer.from(text, "base64url");
    const decipher = createDecipheriv("aes-256-gcm", keyOf(secret), raw.subarray(0, IV), { authTagLength: TAG });
    decipher.setAuthTag(raw.subarray(IV, IV + TAG));
    return JSON.parse(Buffer.concat([decipher.update(raw.subarray(IV + TAG)), decipher.final()]).toString("utf8")) as T;
  } catch {
    return null;
  }
}
