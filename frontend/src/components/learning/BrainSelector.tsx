"use client";

import { cn } from "@/lib/utils";
import type { BrainId, BrainOption } from "@/lib/brain";

export function BrainSelector({
  value,
  options,
  onChange,
  disabled,
  compact,
}: {
  value: BrainId;
  options: BrainOption[];
  onChange: (id: BrainId) => void;
  disabled?: boolean;
  compact?: boolean;
}) {
  const list =
    options.length > 0
      ? options
      : [
          { id: "auto", label: "自動", available: true, detail: "" },
          { id: "gemini", label: "Gemini", available: true, detail: "" },
          { id: "deepseek", label: "DeepSeek", available: false, detail: "" },
          { id: "openai", label: "OpenAI", available: false, detail: "" },
        ];

  const current = list.find((o) => o.id === value);

  return (
    <label
      className={cn(
        "inline-flex items-center gap-1.5 rounded-btn border border-ink-200/90 bg-ink-50/80 text-ink-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-ink-200",
        compact ? "h-8 px-2.5 text-xs" : "px-3 py-1.5 text-sm",
        disabled && "opacity-50"
      )}
      title={current?.detail || "切換 AI（暫存在此瀏覽器，不必登入）"}
    >
      <span className="text-[10px] text-ink-400">AI</span>
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value as BrainId)}
        className={cn(
          "max-w-[9.5rem] cursor-pointer bg-transparent font-medium text-ink-800 outline-none disabled:cursor-not-allowed dark:text-ink-100",
          compact ? "text-xs" : "text-sm"
        )}
        aria-label="AI 服務"
      >
        {list.map((opt) => (
          <option key={opt.id} value={opt.id} disabled={!opt.available && opt.id !== "auto"}>
            {opt.label}
            {!opt.available && opt.id !== "auto" ? "（未設定）" : ""}
          </option>
        ))}
      </select>
    </label>
  );
}
