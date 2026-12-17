"use client";

import { useEffect, useState } from "react";
import { toast } from "./Toaster";
import { Spinner } from "./Spinner";

type RosterStudent = { name: string; email: string; joinedAt: string; hasPassword: boolean; extraTimePercent: number };

const EXTRA_TIME_OPTIONS = [0, 25, 50, 100, 150, 200];

// Students in a class, with a password reset for when someone forgets theirs.
export function ClassRoster({ classId }: { classId: string }) {
  const [students, setStudents] = useState<RosterStudent[] | null>(null);
  const [resetting, setResetting] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);

  useEffect(() => {
    void fetch(`/api/classes/${classId}/students`)
      .then((r) => (r.ok ? r.json() : { students: [] }))
      .then((d) => setStudents(d.students))
      .catch(() => setStudents([]));
  }, [classId]);

  async function setExtraTime(email: string, name: string, percent: number) {
    const before = students?.find((s) => s.email === email)?.extraTimePercent ?? 0;
    setStudents((prev) => prev?.map((s) => (s.email === email ? { ...s, extraTimePercent: percent } : s)) ?? prev);
    const res = await fetch(`/api/classes/${classId}/students/extra-time`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, percent }),
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setStudents((prev) => prev?.map((s) => (s.email === email ? { ...s, extraTimePercent: before } : s)) ?? prev);
      toast(d.error ?? "Couldn't save extra time.", "error");
      return;
    }
    toast(percent ? `${name} gets +${percent}% time on quizzes.` : `${name} gets the normal quiz time.`);
  }

  async function reset(email: string, name: string) {
    setResetting(email);
    try {
      const res = await fetch(`/api/classes/${classId}/students/reset`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        toast(d.error ?? "Couldn't reset that password.", "error");
        return;
      }
      setStudents((prev) => prev?.map((s) => (s.email === email ? { ...s, hasPassword: false } : s)) ?? prev);
      toast(`${name} can now create a new password at sign-in.`);
    } finally {
      setResetting(null);
      setConfirming(null);
    }
  }

  return (
    <div style={{ background: "#fff", border: "1px solid var(--lum-border)", borderRadius: 10, padding: "16px 18px" }}>
      <h2 style={{ margin: 0, fontSize: 18 }}>
        Students{students ? ` (${students.length})` : ""}
      </h2>
      <p style={{ margin: "4px 0 12px", fontSize: 13, color: "var(--lum-muted)" }}>
        Students join with your class code. If one forgets their password, reset it here — they&apos;ll create a new
        one the next time they sign in, so ask them to sign in right away. Extra time applies to every quiz that
        student starts from now on.
      </p>
      {students === null && <div style={{ fontSize: 13, color: "var(--lum-muted)" }}>Loading…</div>}
      {students?.length === 0 && (
        <div style={{ fontSize: 13, color: "var(--lum-muted)" }}>No students have joined yet.</div>
      )}
      <div style={{ display: "flex", flexDirection: "column" }}>
        {students?.map((s) => (
          <div
            key={s.email}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              padding: "9px 0",
              borderTop: "1px solid var(--lum-border)",
              fontSize: 14,
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 600 }}>{s.name}</div>
              <div style={{ fontSize: 12, color: "var(--lum-muted)", overflow: "hidden", textOverflow: "ellipsis" }}>
                {s.email}
                {!s.hasPassword && " · no password yet"}
              </div>
            </div>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--lum-muted)", flexShrink: 0 }}>
              Extra time
              <select
                value={s.extraTimePercent}
                onChange={(e) => void setExtraTime(s.email, s.name, Number(e.target.value))}
                aria-label={`Extra quiz time for ${s.name}`}
                style={{ fontSize: 12, padding: "4px 6px", border: "1px solid var(--lum-border-strong)", borderRadius: 6, background: "#fff" }}
              >
                {EXTRA_TIME_OPTIONS.map((p) => (
                  <option key={p} value={p}>{p === 0 ? "None" : `+${p}%`}</option>
                ))}
              </select>
            </label>
            {s.hasPassword &&
              (confirming === s.email ? (
                <span style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                  <button
                    onClick={() => reset(s.email, s.name)}
                    disabled={resetting === s.email}
                    style={{
                      background: "var(--lum-ink)",
                      color: "#fff",
                      border: "none",
                      borderRadius: 6,
                      padding: "6px 10px",
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "inline-flex",
                      gap: 6,
                      alignItems: "center",
                    }}
                  >
                    {resetting === s.email && <Spinner size={11} />} Confirm reset
                  </button>
                  <button
                    onClick={() => setConfirming(null)}
                    style={{
                      background: "#fff",
                      border: "1px solid var(--lum-border-strong)",
                      borderRadius: 6,
                      padding: "6px 10px",
                      fontSize: 12,
                      cursor: "pointer",
                    }}
                  >
                    Cancel
                  </button>
                </span>
              ) : (
                <button
                  onClick={() => setConfirming(s.email)}
                  style={{
                    flexShrink: 0,
                    background: "#fff",
                    color: "var(--lum-ink)",
                    border: "1px solid var(--lum-border-strong)",
                    borderRadius: 6,
                    padding: "6px 10px",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Reset password
                </button>
              ))}
          </div>
        ))}
      </div>
    </div>
  );
}
