import { NextResponse } from "next/server";
import { db } from "@/src/prisma/db";
import { getCurrentTeacher } from "@/src/lib/current-teacher";
import { MAX_EXTRA_TIME_PERCENT } from "@/src/lib/quiz-integrity";

// Extra quiz time for one student (an accommodation), as a percent of the
// normal time. Applies the next time that student starts a quiz.
export async function POST(request: Request, ctx: RouteContext<"/api/classes/[id]/students/extra-time">) {
  const teacher = await getCurrentTeacher();
  if (!teacher) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const classId = Number((await ctx.params).id);
  const cls = await db.orm.public.Class.where({ id: classId, teacherId: teacher.id }).select("id").first();
  if (!cls) return NextResponse.json({ error: "Class not found." }, { status: 404 });

  const body = await request.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const percent = Number(body?.percent);
  if (!Number.isInteger(percent) || percent < 0 || percent > MAX_EXTRA_TIME_PERCENT) {
    return NextResponse.json({ error: `Extra time must be a whole percent from 0 to ${MAX_EXTRA_TIME_PERCENT}.` }, { status: 400 });
  }
  const enrolled = await db.orm.public.Enrollment.where({ classId, studentEmail: email }).select("id").first();
  if (!enrolled) return NextResponse.json({ error: "That student isn't in this class." }, { status: 404 });

  await db.orm.public.Enrollment.where({ id: enrolled.id }).update({ extraTimePercent: percent });
  return NextResponse.json({ ok: true, percent });
}
