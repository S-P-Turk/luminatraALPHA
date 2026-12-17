"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Spinner } from "./Spinner";
import { SECONDS_PER_QUESTION, type LeaveKind } from "@/src/lib/quiz-integrity";

// The comprehension quiz in lockdown mode: full screen, one question at a
// time on a timer, no pasting, and every time the student leaves is recorded
// for the teacher. A web page can't stop a second device or another app; this
// makes leaving hard and visible, which is what a monitored room needs.

export type ReportedIntegrity = {
  leaves: { at: string; kind: LeaveKind }[];
  pasteAttempts: number;
  fullscreen: boolean;
  perQuestionSeconds: number[];
};

type Props = {
  assignmentId: string;
  questions: { question: string }[];
  alreadyStarted: boolean;
  /** Seconds per question for this student (assignment time plus any extra time). */
  secondsPerQuestion?: number;
  /** False when the teacher turned lockdown off: timed and one question at a time, but no full screen or leave tracking. */
  lockdown?: boolean;
  saving: boolean;
  onSubmit: (answers: string[], integrity: ReportedIntegrity) => Promise<void>;
};

const ink = "#1F1D1A";
const muted = "#6B665C";
const amber = "#A86A12";

export function LockedQuiz({ assignmentId, questions, alreadyStarted, secondsPerQuestion, lockdown: lockdownProp = true, saving, onSubmit }: Props) {
  const n = questions.length;
  // The server's numbers win once the quiz starts; the props only fill the intro text.
  const [secs, setSecs] = useState(secondsPerQuestion ?? SECONDS_PER_QUESTION);
  const [lockdown, setLockdown] = useState(lockdownProp);
  const [phase, setPhase] = useState<"intro" | "running" | "done">("intro");
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<string[]>(() => questions.map(() => ""));
  const [deadline, setDeadline] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  // Mutable record, so event listeners don't need to re-subscribe.
  const log = useRef<ReportedIntegrity>({ leaves: [], pasteAttempts: 0, fullscreen: false, perQuestionSeconds: [] });
  const questionStart = useRef(0);
  const finishing = useRef(false);
  const answersRef = useRef(answers);
  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  const leave = useCallback((kind: LeaveKind) => {
    if (finishing.current) return;
    log.current.leaves.push({ at: new Date().toISOString(), kind });
    setNotice(
      kind === "fullscreen"
        ? "You left full screen. Your teacher will see this. The quiz continues."
        : "You left the quiz page. Your teacher will see this. The quiz continues."
    );
  }, []);

  const finish = useCallback(async () => {
    if (finishing.current) return;
    finishing.current = true;
    setPhase("done");
    if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
    await onSubmit(answersRef.current.map((a) => a.trim()), log.current);
  }, [onSubmit]);

  const advance = useCallback(() => {
    const spent = (Date.now() - questionStart.current) / 1000;
    log.current.perQuestionSeconds[index] = Math.round(spent);
    if (index >= n - 1) {
      void finish();
      return;
    }
    const t0 = Date.now();
    setIndex(index + 1);
    questionStart.current = t0;
    setNow(t0);
    setDeadline(t0 + secs * 1000);
  }, [index, n, finish, secs]);

  async function start() {
    setStarting(true);
    setError(null);
    try {
      const res = await fetch(`/api/student/assignments/${assignmentId}/quiz-start`, { method: "POST" });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(d.error ?? "Couldn't start the quiz.");
        return;
      }
      const perQ = Number(d.secondsPerQuestion) > 0 ? Number(d.secondsPerQuestion) : SECONDS_PER_QUESTION;
      const locked = d.lockdown !== false;
      setSecs(perQ);
      setLockdown(locked);
      // Full screen where the browser allows it (iPhone Safari doesn't).
      if (locked) {
        try {
          await document.documentElement.requestFullscreen?.();
          log.current.fullscreen = !!document.fullscreenElement;
        } catch {
          log.current.fullscreen = false;
        }
      }
      // The server's clock is the official one: resume where time says.
      const elapsed = Number(d.elapsedSeconds) || 0;
      const startIndex = Math.floor(elapsed / perQ);
      if (startIndex >= n) {
        setPhase("running");
        void finish();
        return;
      }
      const left = perQ - (elapsed % perQ);
      const t0 = Date.now();
      setIndex(startIndex);
      questionStart.current = t0;
      setNow(t0); // the clock state still holds the time the page loaded
      setDeadline(t0 + left * 1000);
      setPhase("running");
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setStarting(false);
    }
  }

  // Clock: ticks the display and moves on when a question's time is up.
  const deadlineRef = useRef(0);
  const advanceRef = useRef(advance);
  useEffect(() => {
    deadlineRef.current = deadline;
    advanceRef.current = advance;
  }, [deadline, advance]);
  useEffect(() => {
    if (phase !== "running") return;
    const t = setInterval(() => {
      const t0 = Date.now();
      setNow(t0);
      if (deadlineRef.current && t0 >= deadlineRef.current && !finishing.current) {
        deadlineRef.current = 0; // fire once per question
        advanceRef.current();
      }
    }, 250);
    return () => clearInterval(t);
  }, [phase]);

  // Watch for leaving the page, the window, or full screen.
  useEffect(() => {
    if (phase !== "running" || !lockdown) return;
    const onVisibility = () => {
      if (document.visibilityState === "hidden") leave("tab");
    };
    const onBlur = () => {
      // A hidden tab also blurs; only count a blur while the page is still visible
      // (another app or window took focus).
      if (document.visibilityState === "visible") leave("window");
    };
    const onFullscreen = () => {
      if (log.current.fullscreen && !document.fullscreenElement) leave("fullscreen");
    };
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    document.addEventListener("fullscreenchange", onFullscreen);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("fullscreenchange", onFullscreen);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [phase, leave, lockdown]);

  const block = (e: React.SyntheticEvent) => {
    if (!lockdown) return;
    e.preventDefault();
    if (e.type === "paste" || e.type === "drop") {
      log.current.pasteAttempts++;
      setNotice("Pasting is turned off for this quiz. Type your answer.");
    }
  };

  if (phase === "intro") {
    return (
      <div style={{ background: "#fff", border: "1px solid #E4E0D6", borderRadius: 10, padding: "20px 22px", display: "flex", flexDirection: "column", gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 16, fontWeight: 700, margin: "0 0 4px" }}>Quick comprehension check</h2>
          <p style={{ margin: 0, fontSize: 13, color: muted }}>
            {n} questions about what you wrote. One sentence each, in your own words.
          </p>
        </div>
        <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.7, color: ink }}>
          {lockdown && <li>The quiz opens in full screen, one question at a time.</li>}
          {!lockdown && <li>One question at a time.</li>}
          <li>You have {secs} seconds per question. When time runs out, it moves on with what you typed.</li>
          <li>You can&apos;t go back to an earlier question{lockdown ? ", and pasting is turned off" : ""}.</li>
          {lockdown && <li>Stay on this page. If you switch tabs or apps, or leave full screen, your teacher will see it.</li>}
        </ul>
        {alreadyStarted && (
          <div style={{ fontSize: 13, color: amber }}>
            You already started this quiz. The time kept running, and your teacher will see that you reopened it.
          </div>
        )}
        {error && <div style={{ fontSize: 13, color: "#A0442C" }}>{error}</div>}
        <button
          type="button"
          onClick={() => void start()}
          disabled={starting}
          style={{ alignSelf: "flex-start", background: ink, color: "#fff", border: "none", borderRadius: 8, padding: "11px 18px", fontSize: 14, fontWeight: 600, cursor: starting ? "default" : "pointer" }}
        >
          {starting ? "Starting…" : alreadyStarted ? "Resume quiz" : "Start quiz"}
        </button>
      </div>
    );
  }

  const left = Math.max(0, Math.ceil((deadline - now) / 1000));
  const last = index >= n - 1;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Comprehension quiz"
      onCopy={block}
      onCut={block}
      onPaste={block}
      onDrop={block}
      onContextMenu={block}
      style={{ position: "fixed", inset: 0, zIndex: 1000, background: "#F7F5F0", display: "flex", alignItems: "center", justifyContent: "center", padding: 20, userSelect: "none" }}
    >
      <div style={{ width: "100%", maxWidth: 640, background: "#fff", border: "1px solid #E4E0D6", borderRadius: 12, padding: "24px 26px", display: "flex", flexDirection: "column", gap: 14 }}>
        {phase === "done" ? (
          <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 15 }}>
            <Spinner size={22} /> {saving ? "Checking your answers…" : "Submitting your answers…"}
          </div>
        ) : (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", fontSize: 13, color: muted }}>
              <span>Question {index + 1} of {n}</span>
              <span style={{ fontVariantNumeric: "tabular-nums", fontWeight: 700, fontSize: 18, color: left <= 15 ? "#A0442C" : ink }}>
                {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
              </span>
            </div>
            <div style={{ height: 4, background: "#EEEAE1", borderRadius: 2, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${(left / secs) * 100}%`, background: left <= 15 ? "#A0442C" : ink, transition: "width 0.25s linear" }} />
            </div>
            <div style={{ fontSize: 17, fontWeight: 600, lineHeight: 1.4, color: ink }}>{questions[index].question}</div>
            <textarea
              key={index}
              autoFocus
              rows={3}
              value={answers[index]}
              onChange={(e) => setAnswers((prev) => prev.map((a, i) => (i === index ? e.target.value : a)))}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              placeholder="One sentence, in your own words."
              style={{ fontSize: 15, padding: "10px 12px", border: "1px solid #D8D3C7", borderRadius: 8, fontFamily: "inherit", resize: "vertical", userSelect: "text" }}
            />
            {notice && <div style={{ fontSize: 13, color: amber }}>{notice}</div>}
            <button
              type="button"
              onClick={advance}
              style={{ alignSelf: "flex-end", background: ink, color: "#fff", border: "none", borderRadius: 8, padding: "10px 18px", fontSize: 14, fontWeight: 600, cursor: "pointer" }}
            >
              {last ? "Submit answers" : "Next question"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
