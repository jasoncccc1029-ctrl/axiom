"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Brain, LayoutDashboard, Sparkles, TrendingUp } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function MobileTabBar() {
  const pathname = usePathname();
  const { t } = useI18n();
  const tabs = [
    { href: "/home", label: t("nav.overview"), icon: LayoutDashboard },
    { href: "/tutor", label: t("nav.tutor"), icon: Sparkles },
    { href: "/solver", label: t("nav.solver"), icon: Brain },
    { href: "/progress", label: t("nav.progress"), icon: TrendingUp },
  ];
  if (pathname === "/tutor") return null;

  return (
    <nav className="glass-nav fixed inset-x-0 bottom-0 z-40 rounded-none border-x-0 border-b-0 border-t border-white/40 pb-[env(safe-area-inset-bottom)] md:hidden dark:border-white/15">
      <div className="grid grid-cols-4">
        {tabs.map((tab) => {
          const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "flex flex-col items-center gap-1 py-2.5 text-[11px]",
                active ? "text-ink-950 dark:text-white" : "text-ink-400"
              )}
            >
              <Icon className="h-4 w-4" strokeWidth={active ? 2.2 : 1.75} />
              {tab.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
