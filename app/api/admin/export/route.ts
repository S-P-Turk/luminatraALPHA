import { NextResponse } from "next/server";
import { db } from "@/src/prisma/db";
import { isAdmin } from "@/src/lib/admin-auth";

// Read-only export of recent submissions with their full analysis, for
// debugging the model. Signed-in admin only: this is real student work, so
// there is deliberately no token-in-the-URL access (URLs end up in logs and
// browser history). Never writes anything.

export async function GET(request: Request) {
  const url = new URL(request.url);
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  const limit = Math.min(50, Number(url.searchParams.get("limit") ?? 20) || 20);

  // Beta-sized table: load and slice in code.
  const rows = (await db.orm.public.Submission.orderBy((s) => s.createdAt.desc()).all()).slice(0, limit);

  const out = [];
  for (const s of rows) {
    const a = await db.orm.public.Assignment.where({ id: s.assignmentId }).select("title", "instructions", "quizOpen").first();
    const c = await db.orm.public.Class.where({ id: s.classId }).select("name", "syllabusText").first();
    out.push({
      id: s.id,
      createdAt: s.createdAt,
      student: s.studentName,
      status: s.status,
      class: c?.name,
      syllabus: c?.syllabusText?.slice(0, 4000),
      assignment: a?.title,
      instructions: a?.instructions,
      quizOpen: a?.quizOpen,
      submission: s.assignmentText,
      transcript: s.transcript,
      analysis: s.quiz,
      quizAnswers: s.quizAnswers,
      reportCard: s.reportCard,
      studentResponse: s.studentResponse,
    });
  }
  return NextResponse.json({ count: out.length, submissions: out });
}
