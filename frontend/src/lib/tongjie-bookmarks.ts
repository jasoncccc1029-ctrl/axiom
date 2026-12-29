const KEY = "tongjie-bookmarks-v1";

function read(): number[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is number => typeof id === "number" && Number.isFinite(id));
  } catch {
    return [];
  }
}

function write(ids: number[]) {
  window.localStorage.setItem(KEY, JSON.stringify(ids));
}

export function listBookmarks(): number[] {
  return read();
}

export function isBookmarked(id: number): boolean {
  return read().includes(id);
}

export function toggleBookmark(id: number): boolean {
  const current = read();
  const next = current.includes(id) ? current.filter((item) => item !== id) : [id, ...current];
  write(next);
  return next.includes(id);
}
