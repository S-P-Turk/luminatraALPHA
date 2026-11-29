import { NextResponse } from "next/server";
import { requireAdmin } from "@/src/lib/admin-auth";
import { CLASS_NAME, ensureDemoStudent, ensureDemoWorld, removeDemoStudentsFromClass, STUDENT_EMAIL, STUDENT_NAME, TEACHER_EMAIL } from "@/src/lib/demo";

// Creates exampleprofessor@nowhere.edu, examplestudent@nowhere.edu and the
// WR 152 demo class. Safe to run again. Passwords stay unset; each account
// creates its own at first sign-in.
export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const body = await request.json().catch(() => null);
  if (body?.action === "remove-demo-students") {
    try {
      return NextResponse.json({ removed: await removeDemoStudentsFromClass() });
    } catch (e) {
      return NextResponse.json({ error: e instanceof Error ? e.message : "Couldn't remove the demo students." }, { status: 500 });
    }
  }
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
