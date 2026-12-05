"use client";

import { useState, type CSSProperties } from "react";

// One-click demo from the home page: same call as the demo buttons on the
// sign-in pages (src/components/AuthForm.tsx), then straight into the app.
export function DemoButton({ role, label, style }: { role: "teacher" | "student"; label: string; style: CSSProperties }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function start() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Couldn't start the demo.");
        setBusy(false);
        return;
      }
      window.location.assign(role === "teacher" ? "/classes" : "/student");
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
      setBusy(false);
    }
  }

  return (
    <span style={{ display: "inline-flex", flexDirection: "column", gap: 6 }}>
      <button type="button" onClick={start} disabled={busy} style={{ ...style, cursor: "pointer", fontFamily: "inherit" }}>
        {busy ? "Opening the demo…" : label}
      </button>
      {error && (
        <span role="alert" style={{ fontSize: 13, color: "#9a3b2e" }}>
          {error}
        </span>
      )}
    </span>
  );
}
