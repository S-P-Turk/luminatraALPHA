import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import { TEACHER_COOKIE } from "@/src/lib/auth";
import { STUDENT_COOKIE } from "@/src/lib/student-auth";
import { signSession, SESSION_COOKIE_OPTIONS } from "@/src/lib/session";
import { DEMO_SIGN_IN, ensureDemoStudent, ensureDemoWorld, TEACHER_EMAIL } from "@/src/lib/demo";

// One-click demo sign-in, no email or password.
//   teacher: signs in as the shared demo professor, who sees every demo
//            student's work in the WR 152 class.
//   student: creates a fresh demo student each time, enrolled in WR 152, so
//            visitors never share a submission or a resubmission.
export async function POST(request: Request) {
  if (!DEMO_SIGN_IN) return NextResponse.json({ error: "Demo sign-in is turned off." }, { status: 404 });
  const body = await request.json().catch(() => null);
  const role = body?.role === "teacher" ? "teacher" : body?.role === "student" ? "student" : null;
  if (!role) return NextResponse.json({ error: "Unknown role." }, { status: 400 });

  try {
    const { cls } = await ensureDemoWorld();
    const store = await cookies();
    if (role === "teacher") {
      store.set(TEACHER_COOKIE, signSession({ role: "teacher", email: TEACHER_EMAIL }), SESSION_COOKIE_OPTIONS);
      return NextResponse.json({ ok: true });
    }
    const tag = randomBytes(3).toString("hex").toUpperCase();
    const email = `demo-${tag.toLowerCase()}@nowhere.edu`;
    const name = `Demo Student ${tag}`;
    await ensureDemoStudent(email, name, cls.id);
    store.set(STUDENT_COOKIE, signSession({ role: "student", name, email }), SESSION_COOKIE_OPTIONS);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Couldn't start the demo." }, { status: 500 });
  }
}
