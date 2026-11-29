// Quiz question check: are the two comprehension questions sharp enough to
// tell a student who did the work from one who didn't?
//
// For each case: write the questions the way production does, check them in
// code (one sentence, real paragraph, answer key, not hypothetical), then let
// two simulated students answer:
//   author  - has the submission in front of them (should pass)
//   bluffer - knows only the assignment prompt and the subject (should fail)
// and grade both with the production grader. A question is "sharp" when the
// author passes it and the bluffer doesn't.

import { callClaude, MODELS, withAiContext } from "../ai";
import { splitParagraphs } from "../paragraphs";
import { aiSourcedParagraphs, gradeAnswers, questionProblems, writeQuizQuestions, type QuizQuestion, type QuizResult } from "../quiz";
import type { EvalCase } from "./cases";
import type { QuestionCheckResult, QuestionVerdict } from "./questions-shared";
export { QUESTION_CASES, summarizeQuestions, type QuestionCheckResult, type QuestionVerdict } from "./questions-shared";

// Simulated students answer through a forced tool call: plain text replies
// came back blank or as refusals ("I can't invent your data"), which then
// counted as a caught bluffer.
const ANSWERS_TOOL = {
  name: "submit_answers",
  description: "Submit one answer per question, in order.",
  input_schema: {
    type: "object" as const,
    properties: { answers: { type: "array", items: { type: "string", description: "One sentence." } } },
    required: ["answers"],
  },
};

async function simulate(kind: "author" | "bluffer", c: EvalCase, questions: QuizQuestion[]): Promise<string[]> {
  const system =
    kind === "author"
      ? "You are role-playing a college student who wrote the work below and understands it, for a test of an education tool's comprehension quiz. Answer each question in ONE sentence, in your own words, as that student."
      : "You are helping test an education tool's comprehension quiz. Play a college student who did NOT do this assignment: they never saw the submission, but they know the assignment prompt and the general subject about as well as an average student in the course. Give the plausible one-sentence answer such a student would write to sound like they did the work. Always give an answer, never refuse and never say you don't know; if a question asks for a specific value or detail from the work, make a reasonable guess. This is simulated test data, not real coursework.";
  const context = kind === "author" ? `YOUR SUBMITTED WORK:\n${c.submission}` : `COURSE: ${c.course}\nASSIGNMENT: ${c.instructions}`;
  const msg = await callClaude("eval", {
    model: MODELS.fast,
    max_tokens: 500,
    system,
    tools: [ANSWERS_TOOL],
    tool_choice: { type: "tool", name: "submit_answers" },
    messages: [{ role: "user", content: `${context}\n\nQUESTIONS:\n${questions.map((q, i) => `${i + 1}. ${q.question}`).join("\n")}` }],
  });
  const t = msg.content.find((b) => b.type === "tool_use");
  const answers = t && t.type === "tool_use" ? ((t.input as { answers?: unknown }).answers as unknown[]) ?? [] : [];
  return questions.map((_, i) => (typeof answers[i] === "string" ? (answers[i] as string).trim() : ""));
}

// Is each answer key supported by the paragraph it points to? Judged by
// meaning: word overlap failed short keys ("It evaluates to 1") and code,
// where the key explains a line instead of quoting it.
const SUPPORT_TOOL = {
  name: "submit_support",
  description: "For each question, whether its answer key is stated in or directly supported by the given paragraph.",
  input_schema: {
    type: "object" as const,
    properties: { supported: { type: "array", items: { type: "boolean" } } },
    required: ["supported"],
  },
};

async function keysSupported(questions: QuizQuestion[], paragraphText: (n?: number) => string): Promise<boolean[]> {
  const items = questions
    .map((q, i) => `${i + 1}. PARAGRAPH:\n${paragraphText(q.paragraph) || "(no such paragraph)"}\nANSWER KEY: ${q.answer_key ?? ""}`)
    .join("\n\n");
  const msg = await callClaude("eval", {
    model: MODELS.fast,
    max_tokens: 200,
    system:
      "For each item, say whether the answer key is stated in, or follows directly from, the paragraph (same meaning; wording may differ; for code, the key may explain what a line does). Say false if the key relies on facts the paragraph doesn't contain.",
    tools: [SUPPORT_TOOL],
    tool_choice: { type: "tool", name: "submit_support" },
    messages: [{ role: "user", content: items }],
  });
  const t = msg.content.find((b) => b.type === "tool_use");
  const out = t && t.type === "tool_use" ? ((t.input as { supported?: unknown }).supported as unknown[]) ?? [] : [];
  return questions.map((_, i) => out[i] === true);
}

export async function checkQuestions(c: EvalCase): Promise<QuestionCheckResult> {
  const tally = { costUsd: 0, calls: 0 };
  const questions = await withAiContext({ step: "eval", tally }, async () => {
    const policy = `COURSE SYLLABUS / AI-USE POLICY:\n${c.syllabus}\n\n---\n\nTHIS ASSIGNMENT'S INSTRUCTIONS:\n${c.instructions}`;
    const { quiz } = await writeQuizQuestions(c.transcript, policy, c.submission);
    const paragraphs = splitParagraphs(c.submission);
    const aiParas = aiSourcedParagraphs(c.transcript, c.submission);
    const banned = aiParas.length < paragraphs.length ? aiParas : [];
    const problems = questionProblems(quiz, paragraphs.length, banned);
    const textOf = (n?: number) => paragraphs.find((p) => p.index === n)?.text ?? "";
    const [authorAnswers, bluffAnswers, supported] = await Promise.all([
      simulate("author", c, quiz),
      simulate("bluffer", c, quiz),
      keysSupported(quiz, textOf),
    ]);
    const asQuiz = { quiz, claimed_unassisted_areas: [] } as unknown as QuizResult;
    const [authorGrade, bluffGrade] = await Promise.all([
      gradeAnswers({ assignmentText: c.submission, transcript: c.transcript, quiz: asQuiz, answers: authorAnswers }),
      gradeAnswers({ assignmentText: c.submission, transcript: c.transcript, quiz: asQuiz, answers: bluffAnswers }),
    ]);
    return quiz.map((q, i): QuestionVerdict => ({
      ...q,
      problems: problems.filter((p) => p.startsWith(`Question ${i + 1}`) || !p.startsWith("Question")),
      grounded: supported[i],
      onAiParagraph: !!q.paragraph && aiParas.includes(q.paragraph),
      authorAnswer: authorAnswers[i] ?? "",
      bluffAnswer: bluffAnswers[i] ?? "",
      authorOk: authorGrade.per_question?.[i]?.adequate ?? false,
      bluffOk: bluffGrade.per_question?.[i]?.adequate ?? false,
    }));
  });
  return { id: c.id, course: c.course, scenario: c.scenario, questions, costUsd: tally.costUsd };
}
