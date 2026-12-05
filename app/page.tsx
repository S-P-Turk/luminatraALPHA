import Link from "next/link";
import type { CSSProperties } from "react";
import { DemoButton } from "@/src/components/DemoButton";
import { LogoMark } from "@/src/components/LogoMark";
import { DEMO_SIGN_IN } from "@/src/lib/demo-flag";

// Public home page — doubles as the link to share in outreach.

const PILOT_EMAIL = "s.patrick.turk@gmail.com";
const HIGHLIGHT = "#f6e2bd";
const AMBER = "#d9963a";
const MUTED = "#555a69";
const SERIF = "var(--font-serif), Georgia, serif";
const WRAP: CSSProperties = { width: "100%", maxWidth: 1200, margin: "0 auto", padding: "0 24px", boxSizing: "border-box" };

// Example only: the four students from the intro video.
const examples = [
  { initials: "MC", name: "Maya Chen", reason: "Wrote it herself, answered both questions", flag: false },
  { initials: "JE", name: "Jordan Ellis", reason: "Used AI within the rules and marked it", flag: false },
  { initials: "EP", name: "Ethan Park", reason: "Said no AI, then missed both questions", flag: true },
  { initials: "PN", name: "Priya Nair", reason: "Most paragraphs match her AI chat, unmarked", flag: true },
];

const steps = [
  { n: "1", title: "Paste your syllabus", body: "Luminatra turns your AI policy into a one-page rules card, and points out what it doesn't answer." },
  { n: "2", title: "Students show their AI chat", body: "They hand in their work together with the full conversation, or click once to say they used none." },
  { n: "3", title: "Two quick questions in class", body: "A short timed quiz on paragraphs each student wrote. If they wrote it, it's easy." },
  { n: "4", title: "You decide", body: "You see who's worth a closer look and why. Nothing is ever an automatic verdict." },
];

const principles = [
  { title: "Disclosure over detection", body: "AI detectors guess, and they misfire. Luminatra works from what students actually show you." },
  { title: "Suggests, never accuses", body: "Every flag is a reason to look closer, spelled out in plain words. A person always makes the call." },
  { title: "Understanding is the point", body: "The quiz asks whether students can explain their own work, the thing integrity policies protect." },
];

const primaryButton: CSSProperties = {
  background: "var(--lum-ink)",
  color: "#fff",
  border: "1px solid var(--lum-ink)",
  textDecoration: "none",
  padding: "14px 22px",
  borderRadius: 10,
  fontSize: 16,
  fontWeight: 600,
  display: "inline-block",
};
const secondaryButton: CSSProperties = {
  ...primaryButton,
  background: "#fff",
  color: "var(--lum-ink)",
  border: "1px solid var(--lum-border-strong)",
};
const sectionTitle: CSSProperties = { margin: 0, fontFamily: SERIF, fontSize: "clamp(30px, 4vw, 40px)", fontWeight: 600, letterSpacing: "-0.01em" };

export default function Home() {
  return (
    <main style={{ color: "var(--lum-ink)" }}>
      {/* Hero */}
      <section style={{ ...WRAP, paddingTop: 72, paddingBottom: 88, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 56 }}>
        <div style={{ flex: "1 1 440px", minWidth: 0, display: "flex", flexDirection: "column", gap: 22 }}>
          <span style={{ fontSize: 13, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--lum-accent)" }}>
            For courses that allow some AI
          </span>
          <h1 style={{ margin: 0, fontSize: "clamp(40px, 6vw, 62px)", lineHeight: 1.05, letterSpacing: "-0.02em" }}>
            See how your students <span style={{ background: `linear-gradient(transparent 58%, ${HIGHLIGHT} 58%)` }}>really</span> used AI.
          </h1>
          <p style={{ margin: 0, fontSize: 19, lineHeight: 1.55, color: MUTED, maxWidth: 540 }}>
            Students hand in their work with their AI chat. Luminatra checks both against your syllabus, asks two quick questions about what
            they wrote, and shows you who&apos;s worth a closer look. You decide.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, paddingTop: 6 }}>
            {DEMO_SIGN_IN ? (
              <>
                <DemoButton role="teacher" label="Try it as a professor" style={primaryButton} />
                <DemoButton role="student" label="Try it as a student" style={secondaryButton} />
              </>
            ) : (
              <>
                <Link href="/login" style={primaryButton}>
                  Professor sign in
                </Link>
                <Link href="/student/login" style={secondaryButton}>
                  Student sign in
                </Link>
              </>
            )}
          </div>
          {DEMO_SIGN_IN && <span style={{ fontSize: 14, color: MUTED }}>No sign-up. Opens a demo in one click.</span>}
        </div>

        <div
          style={{
            flex: "1 1 420px",
            minWidth: 0,
            background: "#fff",
            border: "1px solid var(--lum-border)",
            borderRadius: 18,
            padding: 20,
            boxShadow: "0 24px 48px -24px #1e223033",
            display: "flex",
            flexDirection: "column",
            gap: 4,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
              gap: 12,
              padding: "4px 14px 14px",
              borderBottom: "1px solid var(--lum-border)",
              marginBottom: 6,
            }}
          >
            <span style={{ fontSize: 16, fontWeight: 600 }}>WR 152 · Research paper excerpt</span>
            <span style={{ fontSize: 13, color: MUTED }}>Example</span>
          </div>
          {examples.map((s) => (
            <div
              key={s.name}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
                padding: "12px 14px",
                borderRadius: 10,
                background: s.flag ? HIGHLIGHT : "transparent",
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: "50%",
                  background: "#ece7dc",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 13,
                  fontWeight: 600,
                  flexShrink: 0,
                }}
              >
                {s.initials}
              </span>
              <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
                <span style={{ fontSize: 15, fontWeight: 600 }}>{s.name}</span>
                <span style={{ fontSize: 13, color: MUTED }}>{s.reason}</span>
              </span>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  padding: "4px 10px",
                  borderRadius: 999,
                  whiteSpace: "nowrap",
                  background: s.flag ? "var(--lum-ink)" : "#e4efe8",
                  color: s.flag ? "#fff" : "#2f6149",
                }}
              >
                {s.flag ? "Needs review" : "Looks fine"}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how" style={{ background: "#fff", borderTop: "1px solid var(--lum-border)", borderBottom: "1px solid var(--lum-border)" }}>
        <div style={{ ...WRAP, paddingTop: 80, paddingBottom: 80, display: "flex", flexDirection: "column", gap: 44 }}>
          <h2 style={sectionTitle}>How it works</h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 40 }}>
            {steps.map((s) => (
              <div key={s.n} style={{ flex: "1 1 220px", minWidth: 0, display: "flex", flexDirection: "column", gap: 12 }}>
                <span style={{ fontFamily: SERIF, fontSize: 40, fontWeight: 600, color: AMBER, lineHeight: 1 }}>{s.n}</span>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>{s.title}</h3>
                <p style={{ margin: 0, fontSize: 15, lineHeight: 1.55, color: MUTED }}>{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Principles */}
      <section style={{ ...WRAP, paddingTop: 80, paddingBottom: 80, display: "flex", flexDirection: "column", gap: 36 }}>
        <h2 style={sectionTitle}>What we believe</h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 24 }}>
          {principles.map((p) => (
            <div
              key={p.title}
              style={{
                flex: "1 1 260px",
                minWidth: 0,
                background: "#fff",
                border: "1px solid var(--lum-border)",
                borderRadius: 14,
                padding: 28,
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              <h3 style={{ margin: 0, fontFamily: SERIF, fontSize: 23, fontWeight: 600 }}>{p.title}</h3>
              <p style={{ margin: 0, fontSize: 15, lineHeight: 1.55, color: MUTED }}>{p.body}</p>
            </div>
          ))}
        </div>
        <p style={{ margin: 0, fontSize: 15, color: MUTED }}>Student names and emails are removed before any AI step.</p>
      </section>

      {/* Pilot */}
      <section id="pilot" style={{ ...WRAP, paddingBottom: 88 }}>
        <div
          style={{
            background: "var(--lum-ink)",
            color: "#fff",
            borderRadius: 20,
            padding: "clamp(28px, 5vw, 56px)",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 28,
          }}
        >
          <div style={{ flex: "1 1 400px", minWidth: 0, display: "flex", flexDirection: "column", gap: 12 }}>
            <h2 style={{ margin: 0, fontFamily: SERIF, fontSize: "clamp(28px, 3.5vw, 36px)", fontWeight: 600 }}>
              Pilot it on one assignment this spring.
            </h2>
            <p style={{ margin: 0, fontSize: 17, lineHeight: 1.55, color: "#d6d8df" }}>
              Free for a small group of professors. Setup takes about 10 minutes: paste your syllabus and create an assignment.
            </p>
          </div>
          <a
            href={`mailto:${PILOT_EMAIL}?subject=${encodeURIComponent("Luminatra pilot")}`}
            style={{ ...primaryButton, background: AMBER, border: `1px solid ${AMBER}`, color: "var(--lum-ink)" }}
          >
            Ask about the pilot
          </a>
        </div>
      </section>

      <footer style={{ borderTop: "1px solid var(--lum-border)" }}>
        <div
          style={{
            ...WRAP,
            minHeight: 72,
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            fontSize: 14,
            color: MUTED,
          }}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8, color: "var(--lum-ink)" }}>
            <LogoMark size={18} />
            <span style={{ fontFamily: SERIF, fontWeight: 600 }}>Luminatra</span>
          </span>
          <span>© 2026 Luminatra · Beta</span>
        </div>
      </footer>
    </main>
  );
}
