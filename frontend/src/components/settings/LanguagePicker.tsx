"use client";

import { LOCALES, useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function LanguagePicker({
  tone = "community",
  showHeading = true,
}: {
  tone?: "community" | "study";
  showHeading?: boolean;
}) {
  const { locale, setLocale, t } = useI18n();

  return (
    <div>
      {showHeading ? (
        <>
          <p className={tone === "community" ? "text-[15px] font-medium" : "text-[15px] font-medium text-ink-950 dark:text-ink-50"}>
            {t("settings.language")}
          </p>
          <p className={tone === "community" ? "mt-0.5 text-[13px] text-neutral-500" : "mt-0.5 text-[13px] text-ink-500"}>
            {t("settings.languageHint")}
          </p>
        </>
      ) : (
        <p className={tone === "community" ? "text-[13px] text-neutral-500" : "text-[13px] text-ink-500"}>
          {t("settings.languageHint")}
        </p>
      )}
      <div className={showHeading ? "mt-3 flex flex-wrap gap-2" : "mt-3 flex flex-wrap gap-2"}>
        {LOCALES.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setLocale(item.id)}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-[13px] font-medium transition",
              locale === item.id
                ? tone === "community"
                  ? "bg-neutral-950 text-white dark:bg-white dark:text-neutral-950"
                  : "bg-ink-950 text-white dark:bg-white dark:text-ink-950"
                : tone === "community"
                  ? "bg-neutral-100 text-neutral-600 dark:bg-white/[0.06] dark:text-neutral-300"
                  : "bg-ink-100 text-ink-600 dark:bg-white/[0.06] dark:text-ink-300"
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}
