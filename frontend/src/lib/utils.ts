export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

export function formatMinutes(minutes: number) {
  if (minutes < 60) return `${minutes} 分`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} 時 ${m} 分` : `${h} 時`;
}

export function formatPercent(rate: number) {
  return `${Math.round(rate * 100)}%`;
}

/** Backend still emits a few English status lines. Show Chinese in the UI. */
export function learnerNote(message: string | null | undefined, fallback: string) {
  const text = (message || "").trim();
  if (!text || text === "Not enough data yet.") return fallback;
  if (text.includes("No problems available")) {
    return "這個科目還沒有題庫題目，可以直接在下方提問。";
  }
  return text;
}
