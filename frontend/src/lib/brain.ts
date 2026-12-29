export const BRAIN_STORAGE_KEY = "axiom_ai_provider";

export type BrainId = "auto" | "gemini" | "deepseek" | "openai" | "ollama";

export type BrainOption = {
  id: string;
  label: string;
  available: boolean;
  detail: string;
};

export function loadBrainPreference(): BrainId {
  if (typeof window === "undefined") return "auto";
  const raw = window.localStorage.getItem(BRAIN_STORAGE_KEY) || "auto";
  if (
    raw === "gemini" ||
    raw === "deepseek" ||
    raw === "openai" ||
    raw === "ollama" ||
    raw === "auto"
  ) {
    return raw;
  }
  return "auto";
}

export function saveBrainPreference(id: BrainId): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(BRAIN_STORAGE_KEY, id);
}
