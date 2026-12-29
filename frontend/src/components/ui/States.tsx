"use client";

import type { ReactNode } from "react";
import { AxiomLoader } from "@/components/ui/AxiomLoader";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function LoadingBlock({ rows = 3, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn("space-y-5", className)}>
      <div className="flex justify-center py-4">
        <AxiomLoader />
      </div>
      <div className="space-y-3" aria-hidden>
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="skeleton h-11 w-full"
            style={{ width: i === rows - 1 ? "65%" : "100%" }}
          />
        ))}
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="glass-card flex flex-col items-start px-5 py-10 sm:items-center sm:text-center">
      {title ? (
        <h3 className="text-base font-semibold tracking-tight text-ink-950 dark:text-ink-50">
          {title}
        </h3>
      ) : null}
      {description ? (
        <p className="mt-1.5 max-w-sm text-sm leading-6 text-ink-500 dark:text-ink-400">
          {description}
        </p>
      ) : null}
      {action ? <div className={title || description ? "mt-4" : undefined}>{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title,
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  const { t } = useI18n();
  return (
    <div className="rounded-xl border border-red-200/80 bg-red-50/80 px-4 py-3.5 dark:border-red-900/80 dark:bg-red-950/40">
      {title ? <h3 className="text-sm font-medium text-red-900 dark:text-red-100">{title}</h3> : null}
      <p className={cn("text-sm leading-6 text-red-700 dark:text-red-200", title && "mt-1")}>
        {message}
      </p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-2.5 text-sm text-red-800 underline underline-offset-2 dark:text-red-200"
        >
          {t("common.retry")}
        </button>
      ) : null}
    </div>
  );
}

export function UploadProgress({ percent, label }: { percent: number; label?: string }) {
  return (
    <div>
      {label ? (
        <div className="mb-1.5 flex items-center justify-between text-xs text-ink-500">
          <span>{label}</span>
          <span>{percent}%</span>
        </div>
      ) : (
        <p className="mb-1.5 text-right text-xs text-ink-400">{percent}%</p>
      )}
      <div className="h-1 overflow-hidden rounded-full bg-ink-100 dark:bg-ink-800">
        <div
          className="h-full origin-left rounded-full bg-accent-500 transition-transform duration-300"
          style={{ transform: `scaleX(${percent / 100})` }}
        />
      </div>
    </div>
  );
}
