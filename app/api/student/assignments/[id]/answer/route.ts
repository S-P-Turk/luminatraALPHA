import { NextResponse } from "next/server";
import { db } from "@/src/prisma/db";
import { getCurrentStudentSession } from "@/src/lib/student-auth";
import { gradeIfNeeded, forStudent } from "@/src/lib/grading";
import { GRACE_SECONDS, type LeaveKind, type QuizIntegrity } from "@/src/lib/quiz-integrity";

export async function POST(request: Request, ctx: RouteContext<"/api/student/assignments/[id]/answer">) {
  const session = await getCurrentStudentSession();
  if (!session) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  const { id: idParam } = await ctx.params;
  const id = Number(idParam);
  if (!Number.isInteger(id)) {
    return NextResponse.json({ error: "Invalid assignment id." }, { status: 400 });
  }

  const submission = await db.orm.public.Submission
    .where({ assignmentId: id, studentEmail: session.email })
    .first();
  if (!submission) {
    return NextResponse.json({ error: "No submission found for this assignment." }, { status: 404 });
  }

  const assignment = await db.orm.public.Assignment.where({ id }).select("quizOpen").first();
  if (!assignment?.quizOpen) {
    return NextResponse.json({ error: "Your teacher hasn't started the quiz yet." }, { status: 400 });
  }
  if (submission.quizAnswers != null) {
    return NextResponse.json({ error: "You've already answered this quiz." }, { status: 409 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Expected JSON body." }, { status: 400 });
  }

  const answers = (body as { answers?: unknown })?.answers;
  if (!Array.isArray(answers) || !answers.every((a) => typeof a === "string")) {
    return NextResponse.json({ error: "answers must be a list of strings." }, { status: 400 });
  }
  if (answers.length > 10 || answers.some((a) => a.length > 2000)) {
    return NextResponse.json({ error: "Keep each answer under 2,000 characters." }, { status: 400 });
  }

  // How the quiz was taken. Time comes from the server's clock; the rest is
  // what the page observed, capped and cleaned. Context for the teacher only.
  const prior = submission.quizIntegrity as QuizIntegrity | null;
  let quizIntegrity: QuizIntegrity | null = null;
  if (prior?.startedAt) {
    const reported = ((body as { integrity?: Record<string, unknown> })?.integrity ?? {}) as Record<string, unknown>;
    const kinds: LeaveKind[] = ["tab", "window", "fullscreen"];
    const leaves = (Array.isArray(reported.leaves) ? reported.leaves : [])
      .filter((l): l is { at: string; kind: LeaveKind } => !!l && kinds.includes((l as { kind: LeaveKind }).kind))
      .slice(0, 100)
      .map((l) => ({ at: typeof l.at === "string" ? l.at.slice(0, 30) : "", kind: l.kind }));
    const num = (v: unknown, max: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(Math.max(0, Math.round(v)), max) : 0);
    const serverSeconds = Math.round((Date.now() - Date.parse(prior.startedAt)) / 1000);
    quizIntegrity = {
      ...prior,
      submittedAt: new Date().toISOString(),
      serverSeconds,
      overTime: serverSeconds > prior.limitSeconds + GRACE_SECONDS,
      leaves: [...(prior.leaves ?? []), ...leaves].slice(0, 100),
      pasteAttempts: (prior.pasteAttempts ?? 0) + num(reported.pasteAttempts, 1000),
      fullscreen: reported.fullscreen === true || prior.fullscreen,
      perQuestionSeconds: (Array.isArray(reported.perQuestionSeconds) ? reported.perQuestionSeconds : []).slice(0, 10).map((v) => num(v, 3600)),
    };
  }

  await db.orm.public.Submission.where({ id: submission.id }).update({ quizAnswers: answers, ...(quizIntegrity ? { quizIntegrity: quizIntegrity as never } : {}) });

  // Grade right away so a failed comprehension check is flagged (and the
  // student is asked to explain) before the teacher sees it.
  const graded = await gradeIfNeeded({ ...submission, quizAnswers: answers });

  return NextResponse.json({
    submission: forStudent({ ...submission, quizAnswers: answers, quizIntegrity: quizIntegrity ?? submission.quizIntegrity, reportCard: graded.reportCard, status: graded.status }),
  });
}
