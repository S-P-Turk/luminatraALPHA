// Share links to a student's AI chats. Client-safe (no server imports).
// Links are stored as given and never fetched: the teacher opens them to
// compare the original conversation with the pasted transcript.

export type ChatLink = { url: string; addedAt: string };

const MAX_LINKS = 10;

const PROVIDERS: [RegExp, string][] = [
  [/(^|\.)chatgpt\.com$|(^|\.)openai\.com$/, "ChatGPT"],
  [/(^|\.)claude\.ai$/, "Claude"],
  [/(^|\.)gemini\.google\.com$|^g\.co$/, "Gemini"],
  [/(^|\.)copilot\.microsoft\.com$|(^|\.)bing\.com$/, "Copilot"],
  [/(^|\.)perplexity\.ai$/, "Perplexity"],
  [/(^|\.)grok\.com$|(^|\.)x\.com$/, "Grok"],
  [/(^|\.)deepseek\.com$/, "DeepSeek"],
  [/(^|\.)meta\.ai$/, "Meta AI"],
];

/** Which AI tool a link belongs to, for display. */
export function chatLinkProvider(url: string): string {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return PROVIDERS.find(([re]) => re.test(host))?.[1] ?? host;
  } catch {
    return "link";
  }
}

/** Parse links pasted one per line (or separated by spaces). */
export function parseChatLinks(text: string): { urls: string[]; error?: string } {
  const parts = text.split(/\s+/).map((p) => p.trim()).filter(Boolean);
  const urls: string[] = [];
  for (const p of parts) {
    let u: URL;
    try {
      u = new URL(p);
    } catch {
      return { urls, error: `"${p.slice(0, 60)}" isn't a link. Paste full links starting with https://.` };
    }
    if (u.protocol !== "https:" && u.protocol !== "http:") return { urls, error: "Links must start with https://." };
    if (p.length > 500) return { urls, error: "One of the links is too long." };
    if (!urls.includes(u.toString())) urls.push(u.toString());
  }
  if (urls.length > MAX_LINKS) return { urls, error: `Add at most ${MAX_LINKS} links.` };
  return { urls };
}

/** Existing links plus new ones, without duplicates. */
export function mergeChatLinks(existing: unknown, urls: string[]): ChatLink[] {
  const prior = Array.isArray(existing) ? (existing as ChatLink[]).filter((l) => l && typeof l.url === "string") : [];
  const now = new Date().toISOString();
  const out = [...prior];
  for (const url of urls) if (!out.some((l) => l.url === url)) out.push({ url, addedAt: now });
  return out.slice(0, MAX_LINKS * 2);
}
