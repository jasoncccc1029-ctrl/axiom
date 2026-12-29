"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, FileDown, FileText, ListChecks, LogOut, MessageSquareText, Moon, Sun, Swords } from "lucide-react";
import { PageHeader, LINE, btn } from "@/components/tongjie/ui";
import { LanguagePicker } from "@/components/settings/LanguagePicker";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const { resolved, toggle, mode, setMode } = useTheme();
  const { t } = useI18n();
  const router = useRouter();

  const links = [
    { href: "/tongjie/essays", label: t("settings.essays"), hint: t("settings.essaysHint"), icon: FileText },
    { href: "/tongjie/exams", label: t("settings.exams"), hint: t("settings.examsHint"), icon: FileDown },
    { href: "/tongjie/plan", label: t("settings.plan"), hint: t("settings.planHint"), icon: ListChecks },
    { href: "/tongjie/books", label: t("nav.books"), hint: t("settings.booksHint"), icon: BookOpen },
    { href: "/tongjie/quiz", label: t("settings.quiz"), hint: t("settings.quizHint"), icon: Swords },
    { href: "/tongjie/feedback", label: t("settings.feedback"), hint: t("settings.feedbackHint"), icon: MessageSquareText },
  ];

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <PageHeader title={t("settings.title")} subtitle={t("settings.subtitle")} />
      <section className="px-4 py-5">
        <h2 className="text-[13px] font-semibold tracking-wide text-neutral-500">{t("settings.account")}</h2>
        <div className={cn("mt-3 rounded-2xl border px-4 py-4", LINE)}>
          {user ? (
            <>
              <p className="text-[16px] font-semibold">{user.name}</p>
              <p className="mt-0.5 text-[13px] text-neutral-500">{user.email}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href="/tongjie/me" className={btn("soft", "sm")}>
                  {t("settings.viewProfile")}
                </Link>
                <button
                  type="button"
                  className={btn("ghost", "sm")}
                  onClick={() => {
                    logout();
                    router.push("/tongjie");
                  }}
                >
                  <LogOut className="h-4 w-4" />
                  {t("common.logout")}
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="text-[15px] leading-6 text-neutral-600 dark:text-neutral-300">{t("settings.loginHint")}</p>
              <Link href="/login?next=/tongjie/settings" className={btn("accent", "md", "mt-4")}>
                {t("common.login")}
              </Link>
            </>
          )}
        </div>
      </section>

      <section className="px-4 pb-5">
        <h2 className="text-[13px] font-semibold tracking-wide text-neutral-500">{t("settings.appearance")}</h2>
        <div className={cn("mt-3 rounded-2xl border px-4 py-4", LINE)}>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[15px] font-medium">
                {t("settings.currentTheme", { theme: resolved === "dark" ? t("theme.dark") : t("theme.light") })}
              </p>
              <p className="mt-0.5 text-[13px] text-neutral-500">{t("settings.themeHint")}</p>
            </div>
            <button type="button" onClick={toggle} className={btn("soft", "sm")} aria-label={t("theme.toggle")}>
              {resolved === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              {t("theme.switch")}
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {(["light", "dark", "system"] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setMode(item)}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-[13px] font-medium transition",
                  mode === item ? "bg-neutral-950 text-white dark:bg-white dark:text-neutral-950" : "bg-neutral-100 text-neutral-600 dark:bg-white/[0.06] dark:text-neutral-300"
                )}
              >
                {item === "light" ? t("theme.light") : item === "dark" ? t("theme.dark") : t("theme.followSystem")}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 pb-5">
        <h2 className="text-[13px] font-semibold tracking-wide text-neutral-500">{t("settings.language")}</h2>
        <div className={cn("mt-3 rounded-2xl border px-4 py-4", LINE)}>
          <LanguagePicker showHeading={false} />
        </div>
      </section>

      <section className="px-4 pb-8">
        <h2 className="text-[13px] font-semibold tracking-wide text-neutral-500">{t("settings.tools")}</h2>
        <ul className={cn("mt-3 overflow-hidden rounded-2xl border", LINE)}>
          {links.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.href} className={cn("border-b last:border-b-0", LINE)}>
                <Link href={item.href} className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-neutral-50 dark:hover:bg-white/[0.03]">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-neutral-100 text-neutral-600 dark:bg-white/[0.06] dark:text-neutral-300">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-medium">{item.label}</span>
                    <span className="block text-[12.5px] text-neutral-500">{item.hint}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <Link href="/" className="mt-5 inline-flex text-[13.5px] text-neutral-500 transition hover:text-neutral-900 dark:hover:text-white">
          {t("settings.backToStudy")}
        </Link>
      </section>
    </div>
  );
}
