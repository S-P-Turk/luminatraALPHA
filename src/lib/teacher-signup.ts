import { timingSafeEqual } from "node:crypto";

// Anyone on the internet could otherwise create a teacher account, and
// teachers can trigger paid AI calls. During the pilot, setting a teacher's
// first password (new account, or an account whose password was reset)
// needs the invitation code in TEACHER_INVITE_CODE. Existing teachers who
// already have a password are unaffected.
//
// In production with no TEACHER_INVITE_CODE set, nobody can create one
// (fail closed). Locally (NODE_ENV != production) it is open for development.

export const INVITE_CONTACT = "s.patrick.turk@gmail.com";

export type InviteResult = { ok: true } | { ok: false; error: string };

export function checkTeacherInvite(given: unknown): InviteResult {
  const real = process.env.TEACHER_INVITE_CODE;
  if (!real) {
    if (process.env.NODE_ENV !== "production") return { ok: true };
    return { ok: false, error: `Teacher accounts are by invitation during the pilot. Email ${INVITE_CONTACT} to get one.` };
  }
  const a = Buffer.from(typeof given === "string" ? given.trim() : "");
  const b = Buffer.from(real);
  if (a.length === b.length && timingSafeEqual(a, b)) return { ok: true };
  return { ok: false, error: `That invitation code isn't right. Teacher accounts are by invitation; email ${INVITE_CONTACT} to get one.` };
}
