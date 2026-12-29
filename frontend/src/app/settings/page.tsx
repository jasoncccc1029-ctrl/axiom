"use client";

import Link from "next/link";
import { LanguagePicker } from "@/components/settings/LanguagePicker";
import { useI18n } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

export default function StudySettingsPage() {
  const { t } = useI18n();
  const { resolved, mode, setMode } = useTheme();

  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight text-ink-950 dark:text-ink-50">{t("settings.title")}</h1>
      <p className="mt-2 text-[15px] leading-7 text-ink-500">{t("settings.subtitle")}</p>

      <section className="mt-8 rounded-card border border-ink-200/80 p-5 dark:border-white/10">
        <h2 className="text-[13px] font-semibold tracking-wide text-ink-400">{t("settings.appearance")}</h2>
        <p className="mt-3 text-[15px] font-medium text-ink-950 dark:text-ink-50">
          {t("settings.currentTheme", { theme: resolved === "dark" ? t("theme.dark") : t("theme.light") })}
        </p>
        <p className="mt-0.5 text-[13px] text-ink-500">{t("settings.themeHint")}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {(["light", "dark", "system"] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setMode(item)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-[13px] font-medium transition",
                mode === item
                  ? "bg-ink-950 text-white dark:bg-white dark:text-ink-950"
                  : "bg-ink-100 text-ink-600 dark:bg-white/[0.06] dark:text-ink-300"
              )}
            >
              {item === "light" ? t("theme.light") : item === "dark" ? t("theme.dark") : t("theme.followSystem")}
            </button>
          ))}
        </div>
      </section>

      <section className="mt-4 rounded-card border border-ink-200/80 p-5 dark:border-white/10">
        <LanguagePicker tone="study" />
      </section>

      <Link href="/tongjie/settings" className="mt-6 inline-flex text-[13.5px] text-ink-500 hover:text-ink-900 dark:hover:text-white">
        Axiom community · {t("common.settings")}
      </Link>
    </div>
  );
}
