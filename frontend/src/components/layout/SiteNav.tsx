"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLockup } from "@/components/brand/AxiomMark";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function SiteNav({ compact }: { compact?: boolean }) {
  const pathname = usePathname();
  const { user, loading } = useAuth();
  const { t } = useI18n();
  const onLogin = pathname === "/login";
  const links = [
    { href: "/#product", label: t("nav.product") },
    { href: "/tutor", label: t("nav.tutor") },
    { href: "/solver", label: t("nav.solver") },
    { href: "/tongjie", label: t("nav.community") },
  ];

  return (
    <header className="glass-nav sticky top-0 z-40">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4 sm:h-16 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="md:hidden">
            <BrandLockup compact />
          </span>
          <span className="hidden md:inline-flex">
            <BrandLockup />
          </span>
        </Link>

        {!compact && !onLogin ? (
          <nav className="hidden items-center gap-1 md:flex">
            {links.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-btn px-3 py-1.5 text-[13.5px] text-ink-500 hover:bg-ink-100 hover:text-ink-950",
                  "dark:text-ink-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        ) : null}

        <div className="ml-auto flex items-center gap-2">
          {!compact && !onLogin ? (
            <Link href="/tongjie" className="whitespace-nowrap rounded-btn px-2 py-1.5 text-[12.5px] text-ink-500 hover:bg-ink-100 hover:text-ink-950 dark:text-ink-400 dark:hover:bg-white/[0.06] dark:hover:text-white md:hidden">
              Axiom community
            </Link>
          ) : null}
          <ThemeToggle inline />
          {!onLogin ? (
            loading ? (
              <span className="skeleton hidden h-9 w-16 md:inline-flex" />
            ) : user ? (
              <Link href="/home" className="btn-ghost hidden h-9 px-3 md:inline-flex">
                {t("nav.overview")}
              </Link>
            ) : (
              <Link href="/login" className="btn-ghost hidden h-9 px-3 md:inline-flex">
                {t("common.login")}
              </Link>
            )
          ) : null}
          <Link
            href={user ? "/tutor" : "/login?next=/tutor"}
            className="btn-primary h-9 px-3.5"
          >
            {t("nav.startLearning")}
          </Link>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const { t } = useI18n();
  return (
    <footer className="border-t border-white/40 bg-white/20 dark:border-white/10 dark:bg-white/[0.03]">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-[13px] text-ink-400 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>AXIOM · Understand. Adapt. Evolve.</p>
        <div className="flex flex-wrap gap-4">
          <Link href="/tutor" className="hover:text-ink-700 dark:hover:text-ink-200">
            {t("nav.tutor")}
          </Link>
          <Link href="/solver" className="hover:text-ink-700 dark:hover:text-ink-200">
            {t("nav.solver")}
          </Link>
          <Link href="/tongjie" className="hover:text-ink-700 dark:hover:text-ink-200">
            {t("nav.community")}
          </Link>
          <Link href="/login" className="hover:text-ink-700 dark:hover:text-ink-200">
            {t("common.login")}
          </Link>
        </div>
      </div>
    </footer>
  );
}
