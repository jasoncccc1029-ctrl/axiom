"use client";

import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function AxiomMark({
  className,
  size = 40,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <img
      src="/axiom-mark.png"
      alt=""
      width={size}
      height={size}
      className={cn("shrink-0", className)}
      style={{ width: size, height: size }}
      aria-hidden
    />
  );
}

export function BrandLockup({
  compact = false,
  inverted = false,
}: {
  compact?: boolean;
  inverted?: boolean;
}) {
  const { t } = useI18n();
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <AxiomMark size={compact ? 28 : 32} />
      {!compact ? (
        <span className="min-w-0">
          <span
            className={cn(
              "block text-[15px] font-semibold leading-none",
              inverted ? "text-white" : "text-ink-950 dark:text-ink-50"
            )}
          >
            AXIOM
          </span>
          <span
            className={cn(
              "mt-1.5 block truncate text-[11px] leading-none",
              inverted ? "text-white/55" : "text-ink-400 dark:text-ink-500"
            )}
          >
            {t("brand.tagline")}
          </span>
        </span>
      ) : null}
    </span>
  );
}
