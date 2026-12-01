import type { Secrets } from "./tokens";

export const ACCESS_COOKIE = "mensa_access";
export const COLLEGA_COOKIE = "mensa_collega";

/** Senza entrambe le variabili il servizio è spento (tutto risponde 404). */
export function getSecrets(): Secrets | null {
  const qrKey = process.env.MENSA_QR_KEY;
  const cookieSecret = process.env.MENSA_COOKIE_SECRET;
  if (!qrKey || !cookieSecret) return null;
  return { qrKey, cookieSecret };
}

export function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  };
}
