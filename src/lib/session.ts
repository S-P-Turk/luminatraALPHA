import { createHmac, timingSafeEqual } from "node:crypto";

// Signed session cookies: "<base64url payload>.<base64url HMAC>". Without the
// signature anyone could edit their cookie to become another user, which
// would make passwords pointless. Needs SESSION_SECRET in the environment.

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s) throw new Error("SESSION_SECRET is not set.");
  return s;
}

function mac(data: string): string {
  return createHmac("sha256", secret()).update(data).digest("base64url");
}

export function signSession(payload: object): string {
  const data = Buffer.from(JSON.stringify({ ...payload, iat: Date.now() })).toString("base64url");
  return `${data}.${mac(data)}`;
}

// Sessions expire on the server, not just in the browser: a copied cookie
// stops working after this long even if the browser keeps it.
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 14; // 14 days

export function readSession<T>(token: string | undefined, maxAgeSeconds: number = SESSION_MAX_AGE_SECONDS): T | null {
  if (!token) return null;
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  const data = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  let expected: string;
  try {
    expected = mac(data);
  } catch {
    return null;
  }
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(data, "base64url").toString()) as T & { iat?: unknown };
    // Every token we sign carries iat; one without it (or an old one) is rejected.
    if (typeof payload.iat !== "number" || Date.now() - payload.iat > maxAgeSeconds * 1000 || payload.iat > Date.now() + 60_000) return null;
    return payload as T;
  } catch {
    return null;
  }
}

export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_MAX_AGE_SECONDS,
};
