"use client";

import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { LINE } from "@/components/tongjie/ui";
import { cn } from "@/lib/utils";

export function Sheet({
  label,
  onClose,
  busy = false,
  narrow = false,
  children,
}: {
  label: string;
  onClose: () => void;
  busy?: boolean;
  narrow?: boolean;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, busy]);

  const host = typeof document !== "undefined" ? document.querySelector<HTMLElement>(".tj") : null;
  const sheet = (
    <div
      className="tj-backdrop fixed inset-0 z-[60] flex items-end justify-center bg-neutral-950/40 sm:items-center sm:p-4"
      onClick={() => {
        if (!busy) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "tj-sheet max-h-[92dvh] w-full overflow-y-auto rounded-t-[24px] border bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-neutral-950 dark:bg-[#12151a] dark:text-white sm:rounded-3xl sm:pb-5",
          narrow ? "max-w-sm" : "max-w-lg",
          LINE
        )}
      >
        {children}
      </div>
    </div>
  );
  return host ? createPortal(sheet, host) : sheet;
}
