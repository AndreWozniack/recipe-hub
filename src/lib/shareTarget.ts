export interface SharedContent {
  url?: string;
  text?: string;
}

const PENDING_KEY = "hub-pending-share";

export function parseShared(params: URLSearchParams): SharedContent | null {
  const [url, text, title] = ["url", "text", "title"].map((key) => params.get(key)?.trim() ?? "");
  const link = [url, text, title].join(" ").match(/https?:\/\/\S+/)?.[0];
  if (link) return { url: link };
  const joined = [title, text].filter(Boolean).join("\n");
  return joined ? { text: joined } : null;
}

// sessionStorage: sobrevive ao redirecionamento de login na mesma aba.
export function storePendingShare(content: SharedContent) {
  sessionStorage.setItem(PENDING_KEY, JSON.stringify(content));
}

export function readPendingShare(): SharedContent | null {
  const raw = sessionStorage.getItem(PENDING_KEY);
  return raw ? (JSON.parse(raw) as SharedContent) : null;
}

export function clearPendingShare() {
  sessionStorage.removeItem(PENDING_KEY);
}
