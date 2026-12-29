"use client";

import { AxiomMark } from "@/components/brand/AxiomMark";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const LETTERS = ["A", "X", "I", "O", "M"] as const;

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
      <span className="axiom-loader-stage" aria-hidden>
        <span className="axiom-loader-halo" />
        <span className="axiom-loader-orbit">
          <span className="axiom-loader-spark" />
        </span>
        <span className="axiom-loader-mark-wrap">
          {compact ? null : (
            <svg className="axiom-loader-draw" viewBox="0 0 100 100">
              <path d="M30 78 C34 62 42 34 50 18" />
              <path d="M50 18 C58 34 68 62 72 78" />
            </svg>
          )}
          <AxiomMark size={compact ? 20 : 54} className="axiom-loader-mark rounded-[14px]" />
          <span className="axiom-loader-sheen" />
        </span>
      </span>
      {compact ? (
        <span className="sr-only">{text}</span>
      ) : (
        <>
          <span className="axiom-loader-word" aria-hidden>
            {LETTERS.map((letter, index) => (
              <i key={letter} style={{ ["--i" as string]: String(index) }}>
                {letter}
              </i>
            ))}
          </span>
          <span className="axiom-loader-scan" aria-hidden />
          <span className="axiom-loader-label">{text}</span>
        </>
      )}
    </div>
  );
}
