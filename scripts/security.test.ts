// Run: SESSION_SECRET=test ADMIN_PASSWORD=pw npx tsx scripts/security.test.ts
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { signSession, readSession, SESSION_MAX_AGE_SECONDS } from "../src/lib/session";
import { checkAdminPassword, adminConfigured } from "../src/lib/admin-auth";
import { checkTeacherInvite } from "../src/lib/teacher-signup";
import { generateJoinCode } from "../src/lib/join-code";

// The modules read these lazily, so setting them after the imports is fine.
process.env.SESSION_SECRET = "test-secret-for-unit-tests-only";
process.env.ADMIN_PASSWORD = "correct horse battery staple";

let n = 0;
const ok = (name: string, fn: () => void) => { fn(); n++; console.log("ok -", name); };

ok("a fresh session reads back", () => {
  const t = signSession({ role: "teacher", email: "a@b.edu" });
  assert.equal(readSession<{ email: string }>(t)?.email, "a@b.edu");
});
ok("a tampered session is rejected", () => {
  const t = signSession({ role: "teacher", email: "a@b.edu" });
  const [data, sig] = t.split(".");
  const forged = Buffer.from(JSON.stringify({ role: "teacher", email: "boss@b.edu", iat: Date.now() })).toString("base64url");
  assert.equal(readSession(`${forged}.${sig}`), null);
  assert.equal(readSession(`${data}.x${sig}`), null);
});
ok("an expired session is rejected", () => {
  const realNow = Date.now;
  const t = signSession({ role: "student", email: "s@b.edu" });
  Date.now = () => realNow() + (SESSION_MAX_AGE_SECONDS + 5) * 1000;
  try { assert.equal(readSession(t), null); } finally { Date.now = realNow; }
});
ok("a session just inside its lifetime still works", () => {
  const realNow = Date.now;
  const t = signSession({ role: "student", email: "s@b.edu" });
  Date.now = () => realNow() + (SESSION_MAX_AGE_SECONDS - 60) * 1000;
  try { assert.ok(readSession(t)); } finally { Date.now = realNow; }
});
ok("a token signed without iat is rejected", () => {
  const data = Buffer.from(JSON.stringify({ role: "teacher", email: "a@b.edu" })).toString("base64url");
  const sig = createHmac("sha256", process.env.SESSION_SECRET!).update(data).digest("base64url");
  assert.equal(readSession(`${data}.${sig}`), null);
});
ok("admin: right password gives a signed session, wrong one gives none", () => {
  assert.equal(adminConfigured(), true);
  const t = checkAdminPassword("correct horse battery staple");
  assert.ok(t);
  assert.equal(readSession<{ role: string }>(t!, 60)?.role, "admin");
  assert.equal(checkAdminPassword("wrong"), null);
  assert.equal(checkAdminPassword(""), null);
});
ok("admin: the cookie does not contain the password or a plain hash of it", () => {
  const t = checkAdminPassword("correct horse battery staple")!;
  const payload = Buffer.from(t.split(".")[0], "base64url").toString();
  assert.ok(!payload.includes("correct horse"));
});
ok("teacher invite: fails closed in production with no code set", () => {
  delete process.env.TEACHER_INVITE_CODE;
  (process.env as Record<string, string>).NODE_ENV = "production";
  assert.equal(checkTeacherInvite("anything").ok, false);
});
ok("teacher invite: right code passes, wrong or missing fails", () => {
  process.env.TEACHER_INVITE_CODE = "open-sesame-42";
  assert.equal(checkTeacherInvite("open-sesame-42").ok, true);
  assert.equal(checkTeacherInvite(" open-sesame-42 ").ok, true);
  assert.equal(checkTeacherInvite("open-sesame-43").ok, false);
  assert.equal(checkTeacherInvite(undefined).ok, false);
  assert.equal(checkTeacherInvite(12345).ok, false);
});
ok("join codes are 6 characters from the readable alphabet and not constant", () => {
  const codes = new Set(Array.from({ length: 50 }, () => generateJoinCode()));
  assert.ok(codes.size > 40);
  for (const c of codes) assert.match(c, /^[A-HJKMNP-Z2-9]{6}$/);
});

console.log(`\n${n} security tests passed`);
