// Quiz lockdown: rules and the record of how a quiz was taken. Client-safe.
//
// A web page can't lock the computer (only installed apps like Respondus or
// Safe Exam Browser can). What it can do: full screen, one question at a time
// on a timer, no pasting, and a record of every time the student left. The
// record is context for the teacher, never part of the score.

export const SECONDS_PER_QUESTION = 90;
export const MIN_SECONDS_PER_QUESTION = 30;
export const MAX_SECONDS_PER_QUESTION = 600;
export const MAX_EXTRA_TIME_PERCENT = 200;

/** Seconds one question gets: the assignment's time plus this student's extra time. */
export function questionSeconds(base: number | null | undefined, extraPercent: number | null | undefined): number {
  const b = Math.min(Math.max(Math.round(Number(base) || SECONDS_PER_QUESTION), MIN_SECONDS_PER_QUESTION), MAX_SECONDS_PER_QUESTION);
  const e = Math.min(Math.max(Math.round(Number(extraPercent) || 0), 0), MAX_EXTRA_TIME_PERCENT);
  return Math.round(b * (1 + e / 100));
}

// Network and clock slack before a submission counts as over time.
export const GRACE_SECONDS = 20;

export type LeaveKind = "tab" | "window" | "fullscreen";

export type QuizIntegrity = {
  startedAt: string; // server time the student pressed Start
  submittedAt?: string;
  limitSeconds: number;
  secondsPerQuestion?: number; // per-question time this student had (older records: 90)
  extraTimePercent?: number; // accommodation applied, if any
  lockdown?: boolean; // false when the teacher turned lockdown off (older records: on)
  serverSeconds?: number; // time used, measured by the server
  overTime?: boolean;
  reloads: number; // opened the quiz again after starting
  leaves: { at: string; kind: LeaveKind }[];
  pasteAttempts: number;
  fullscreen: boolean; // whether full screen was available and entered
  perQuestionSeconds: number[];
};

const fmt = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}m ${String(Math.round(s % 60)).padStart(2, "0")}s` : `${Math.round(s)}s`);

/** One line for the teacher, plus whether anything is worth a look. */
export function integritySummary(q: QuizIntegrity | null | undefined): { text: string; notable: boolean } | null {
  if (!q?.startedAt) return null;
  const parts: string[] = [];
  const lockdownOff = q.lockdown === false;
  if (q.serverSeconds != null) parts.push(`took ${fmt(q.serverSeconds)} of ${fmt(q.limitSeconds)}`);
  if (q.extraTimePercent) parts.push(`extra time +${q.extraTimePercent}%`);
  if (lockdownOff) parts.push("lockdown was off");
  const tabs = q.leaves.filter((l) => l.kind !== "fullscreen").length;
  const fs = q.leaves.filter((l) => l.kind === "fullscreen").length;
  if (tabs) parts.push(`left the quiz ${tabs}×`);
  if (fs) parts.push(`exited full screen ${fs}×`);
  if (q.pasteAttempts) parts.push(`${q.pasteAttempts} paste${q.pasteAttempts > 1 ? "s" : ""} blocked`);
  if (q.reloads) parts.push(`reopened the quiz ${q.reloads}×`);
  if (q.overTime) parts.push("submitted over time");
  if (!q.fullscreen && !lockdownOff) parts.push("no full screen (device didn't allow it)");
  const notable = tabs + fs + q.pasteAttempts + q.reloads > 0 || !!q.overTime;
  if (!notable && !lockdownOff) parts.push("stayed on the quiz the whole time");
  return { text: parts.join(" · "), notable };
}
