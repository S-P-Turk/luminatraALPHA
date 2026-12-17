import { NextResponse } from "next/server";
import { db } from "@/src/prisma/db";
import { getCurrentStudentSession } from "@/src/lib/student-auth";
import { questionSeconds, type QuizIntegrity } from "@/src/lib/quiz-integrity";

// Starts the timed quiz. The server's clock is the official start, so
// reloading the page doesn't reset the time; opening it again is recorded.
export async function POST(_request: Request, ctx: RouteContext<"/api/student/assignments/[id]/quiz-start">) {
  const session = await getCurrentStudentSession();
  if (!session) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id)) return NextResponse.json({ error: "Invalid assignment id." }, { status: 400 });

  const assignment = await db.orm.public.Assignment.where({ id }).select("quizOpen", "classId", "quizLockdown", "quizSecondsPerQuestion").first();
  if (!assignment?.quizOpen) return NextResponse.json({ error: "Your teacher hasn't started the quiz yet." }, { status: 400 });
  const sub = await db.orm.public.Submission.where({ assignmentId: id, studentEmail: session.email }).first();
  if (!sub) return NextResponse.json({ error: "No submission found for this assignment." }, { status: 404 });
  if (sub.quizAnswers != null) return NextResponse.json({ error: "You've already answered this quiz." }, { status: 409 });
  const count = ((sub.quiz as { quiz?: unknown[] } | null)?.quiz ?? []).length;
  if (!count) return NextResponse.json({ error: "The quiz isn't ready yet. Try again in a few seconds." }, { status: 409 });

  const enrollment = await db.orm.public.Enrollment
    .where({ classId: assignment.classId, studentEmail: session.email })
    .select("extraTimePercent")
    .first();
  const extra = enrollment?.extraTimePercent ?? 0;
  const perQuestion = questionSeconds(assignment.quizSecondsPerQuestion, extra);

  const prior = sub.quizIntegrity as QuizIntegrity | null;
  const integrity: QuizIntegrity = prior?.startedAt
    ? { ...prior, reloads: (prior.reloads ?? 0) + 1 }
    : {
        startedAt: new Date().toISOString(),
        limitSeconds: count * perQuestion,
        secondsPerQuestion: perQuestion,
        ...(extra ? { extraTimePercent: extra } : {}),
        ...(assignment.quizLockdown === false ? { lockdown: false } : {}),
        reloads: 0,
        leaves: [],
        pasteAttempts: 0,
        fullscreen: false,
        perQuestionSeconds: [],
      };
  await db.orm.public.Submission.where({ id: sub.id }).update({ quizIntegrity: integrity as never });
  return NextResponse.json({
    startedAt: integrity.startedAt,
    limitSeconds: integrity.limitSeconds,
    secondsPerQuestion: integrity.secondsPerQuestion ?? 90,
    lockdown: integrity.lockdown !== false,
    elapsedSeconds: Math.max(0, (Date.now() - Date.parse(integrity.startedAt)) / 1000),
  });
}
