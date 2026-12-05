// The Luminatra mark: a page with one line highlighted, the passage worth a
// closer look. Ink lines use currentColor so the mark works on dark grounds.
// Keep in sync with app/icon.svg (the favicon).
export function LogoMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" style={{ color: "var(--lum-ink)", flexShrink: 0 }}>
      <rect x="6" y="27" width="52" height="12" rx="3" fill="#d9963a" />
      <rect x="10" y="12" width="44" height="6" rx="3" fill="currentColor" />
      <rect x="10" y="30" width="36" height="6" rx="3" fill="currentColor" />
      <rect x="10" y="48" width="28" height="6" rx="3" fill="currentColor" />
    </svg>
  );
}
