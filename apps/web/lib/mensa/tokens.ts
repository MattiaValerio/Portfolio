/** Firme HMAC con Web Crypto: funzionano sia in middleware (edge) sia in Node. */
export type Secrets = { cookieSecret: string; qrKey: string };

const enc = new TextEncoder();

async function hmac(key: string, data: string): Promise<string> {
  const k = await crypto.subtle.importKey(
    "raw",
    enc.encode(key),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = new Uint8Array(
    await crypto.subtle.sign("HMAC", k, enc.encode(data)),
  );
  return Array.from(sig, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// I cookie dipendono dalla Chiave QR: ruotarla li invalida.
const bound = (s: Secrets) => `${s.cookieSecret}:${s.qrKey}`;

export async function signAccess(s: Secrets): Promise<string> {
  return hmac(bound(s), "access");
}

export async function verifyAccess(
  s: Secrets,
  value?: string,
): Promise<boolean> {
  if (!value) return false;
  return safeEqual(value, await signAccess(s));
}

export async function signCollega(s: Secrets, id: string): Promise<string> {
  return `${id}.${await hmac(bound(s), `collega:${id}`)}`;
}

export async function verifyCollega(
  s: Secrets,
  value?: string,
): Promise<string | null> {
  if (!value) return null;
  const dot = value.lastIndexOf(".");
  if (dot < 1) return null;
  const id = value.slice(0, dot);
  return safeEqual(value, await signCollega(s, id)) ? id : null;
}

// Il token dell'ordine NON dipende dalla Chiave QR: i link nelle mail restano validi.
export async function signOrdine(s: Secrets, id: number): Promise<string> {
  return hmac(s.cookieSecret, `ordine:${id}`);
}

export async function verifyOrdine(
  s: Secrets,
  id: number,
  token?: string,
): Promise<boolean> {
  if (!token) return false;
  return safeEqual(token, await signOrdine(s, id));
}
