import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "node:crypto";
import { readSession, signSession } from "./session";

// Admin access is separate from teacher login: the admin page spends API
// credits and can read all student work, so it requires ADMIN_PASSWORD from
// the deployment's environment.
//
// The cookie is a signed, expiring session (not a hash of the password), so
// a copied cookie stops working after ADMIN_SESSION_SECONDS, and changing
// ADMIN_PASSWORD or SESSION_SECRET signs the admin out everywhere.

export const ADMIN_COOKIE = "lum_admin";
export const ADMIN_SESSION_SECONDS = 60 * 60 * 24 * 7; // 7 days

/** Keyed fingerprint of the password; ties a session to the current password. */
function fingerprint(password: string): string {
  return createHmac("sha256", process.env.SESSION_SECRET ?? "")
    .update(`luminatra-admin-pw:${password}`)
    .digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export function adminConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.SESSION_SECRET);
}

/** The cookie value to set when the password is right, otherwise null. */
export function checkAdminPassword(candidate: string): string | null {
  const real = process.env.ADMIN_PASSWORD;
  if (!real || !adminConfigured()) return null;
  if (!safeEqual(fingerprint(candidate), fingerprint(real))) return null;
  return signSession({ role: "admin", pw: fingerprint(real) });
}

export async function isAdmin(): Promise<boolean> {
  const real = process.env.ADMIN_PASSWORD;
  if (!real || !adminConfigured()) return false;
  const store = await cookies();
  const session = readSession<{ role?: string; pw?: string }>(store.get(ADMIN_COOKIE)?.value, ADMIN_SESSION_SECONDS);
  return session?.role === "admin" && typeof session.pw === "string" && safeEqual(session.pw, fingerprint(real));
}

/** For admin API routes: a 401 response when not signed in as admin. */
export async function requireAdmin(): Promise<Response | null> {
  if (await isAdmin()) return null;
  return Response.json({ error: "Admin only." }, { status: 401 });
}
