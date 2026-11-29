"use client";

import { useState } from "react";
import { K, Cell, Btn } from "../ui";

// One button that creates the demo professor and student accounts and the
// WR 152 demo class. Passwords are created by whoever signs in first.

type Result = { teacher: string; teacherHasPassword: boolean; student: string; studentHasPassword: boolean; className: string; joinCode: string | null };

export function DemoSetup() {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/admin/demo-setup", { method: "POST" }).catch(() => null);
    const d = res ? await res.json().catch(() => ({})) : {};
    if (res?.ok) setResult(d);
    else setError(d.error ?? "Couldn't create the demo accounts.");
    setBusy(false);
  }

  const pw = (has: boolean) => (has ? "password already set" : "creates a password at first sign-in");
  return (
    <Cell label="demo accounts · WR 152 (Boston University)" refId="B4" id="demo-setup">
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginBottom: result || error ? 10 : 0 }}>
        <Btn primary onClick={() => void run()} disabled={busy}>
          {busy ? "creating…" : "create demo accounts"}
        </Btn>
        <span style={{ fontFamily: K.mono, fontSize: 12, color: K.mute }}>
          professor + student account, WR 152 class with 2 open assignments, student enrolled. safe to run again.
        </span>
      </div>
      {error && <div style={{ fontFamily: K.mono, fontSize: 12, color: K.clay }}>{error}</div>}
      {result && (
        <div style={{ fontFamily: K.mono, fontSize: 12, lineHeight: 1.7 }}>
          <div>professor: {result.teacher} · {pw(result.teacherHasPassword)} · sign in at /login</div>
          <div>student: {result.student} · {pw(result.studentHasPassword)} · sign in at /student/login</div>
          <div>class: {result.className} · join code {result.joinCode ?? "—"}</div>
        </div>
      )}
    </Cell>
  );
}
