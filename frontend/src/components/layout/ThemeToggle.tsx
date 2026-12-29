"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme, type ThemeMode } from "@/lib/theme";
import { cn } from "@/lib/utils";

const options: { id: ThemeMode; label: string; icon: typeof Sun }[] = [
  { id: "light", label: "淺色", icon: Sun },
  { id: "dark", label: "深色", icon: Moon },
  { id: "system", label: "系統", icon: Monitor },
];

export function ThemeToggle({
  compact,
  inline,
}: {
  compact?: boolean;
  inline?: boolean;
}) {
  const { mode, setMode, resolved, toggle } = useTheme();

  if (compact || inline) {
    const Icon = resolved === "dark" ? Moon : Sun;
    return (
      <button
        type="button"
        onClick={toggle}
        title={resolved === "dark" ? "切換淺色" : "切換深色"}
        aria-label={resolved === "dark" ? "切換淺色" : "切換深色"}
        className={cn(
          "flex items-center justify-center rounded-btn text-ink-500 transition duration-150 hover:bg-ink-100 hover:text-ink-900 dark:hover:bg-white/[0.06] dark:hover:text-white",
          inline ? "h-9 w-9" : "w-full py-2.5"
        )}
      >
        <Icon className="h-4 w-4" />
      </button>
    );
  }

  return (
    <div
      className="flex rounded-btn bg-ink-50 p-0.5 dark:bg-white/[0.04]"
      role="group"
      aria-label="外觀主題"
    >
      {options.map((opt) => {
        const Icon = opt.icon;
        const active = mode === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            title={opt.label}
            aria-label={opt.label}
            aria-pressed={active}
            onClick={() => setMode(opt.id)}
            className={cn(
              "flex flex-1 items-center justify-center gap-1 rounded-md px-2 py-1.5 text-[11px] transition",
              active
                ? "bg-white text-ink-950 shadow-soft dark:bg-ink-800 dark:text-ink-50"
                : "text-ink-400 hover:text-ink-700 dark:hover:text-ink-200"
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
