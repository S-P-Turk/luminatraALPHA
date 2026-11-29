import { NextResponse } from "next/server";
import { requireAdmin } from "@/src/lib/admin-auth";
import { CLASS_NAME, ensureDemoStudent, ensureDemoWorld, STUDENT_EMAIL, STUDENT_NAME, TEACHER_EMAIL } from "@/src/lib/demo";

// Creates exampleprofessor@nowhere.edu, examplestudent@nowhere.edu and the
// WR 152 demo class. Safe to run again. Passwords stay unset; each account
// creates its own at first sign-in.
export async function POST() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const { teacher, cls } = await ensureDemoWorld();
    const student = await ensureDemoStudent(STUDENT_EMAIL, STUDENT_NAME, cls.id);
    return NextResponse.json({
      teacher: TEACHER_EMAIL,
      teacherHasPassword: !!teacher.passwordHash,
      student: STUDENT_EMAIL,
      studentHasPassword: !!student.passwordHash,
      className: CLASS_NAME,
      joinCode: cls.joinCode,
    });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Couldn't create the demo accounts." }, { status: 500 });
  }
}
