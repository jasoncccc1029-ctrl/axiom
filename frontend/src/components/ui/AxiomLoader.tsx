"use client";

import { AxiomMark } from "@/components/brand/AxiomMark";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function AxiomLoader({
  label,
  compact = false,
  className,
}: {
  label?: string;
  compact?: boolean;
  className?: string;
}) {
  const { t } = useI18n();
  const text = label ?? t("common.loading");
  return (
    <div
      className={cn("axiom-loader", compact && "axiom-loader-compact", className)}
      role="status"
      aria-live="polite"
      aria-label={text}
    >
      <span className="axiom-loader-mark" aria-hidden>
        <span className="axiom-loader-ring" />
        {compact ? null : <AxiomMark size={28} className="rounded-[8px]" />}
      </span>
      {compact ? <span className="sr-only">{text}</span> : <span className="axiom-loader-label">{text}</span>}
    </div>
  );
}
