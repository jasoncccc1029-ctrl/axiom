"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Brain,
  ClipboardCheck,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Sparkles,
  TrendingUp,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { AxiomMark, BrandLockup } from "@/components/brand/AxiomMark";
import { AccountStatus } from "@/components/layout/AccountStatus";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { openCommandPalette } from "@/components/layout/CommandPalette";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";

const STORAGE_KEY = "axiom-sidebar-collapsed";

type NavItem = {
  href: string;
  label: string;
  icon?: typeof LayoutDashboard;
  mark?: boolean;
  badge?: string;
};

export function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { t } = useI18n();
  const learnNav: NavItem[] = [
    { href: "/home", label: t("nav.overview"), icon: LayoutDashboard },
    { href: "/tutor", label: t("nav.tutor"), icon: Sparkles },
    { href: "/solver", label: t("nav.solver"), icon: Brain },
    { href: "/materials", label: t("nav.materials"), icon: BookOpen },
    { href: "/progress", label: t("nav.progress"), icon: TrendingUp },
    { href: "/evaluation", label: t("nav.evaluation"), icon: ClipboardCheck },
  ];
  const communityNav: NavItem[] = [{ href: "/tongjie", label: t("nav.community"), mark: true, badge: "116" }];
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(STORAGE_KEY) === "1");
    } catch {
      // ignore
    }
    setReady(true);
  }, []);

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  }

  const navLinks = (
    items: NavItem[],
    opts?: { onNavigate?: () => void; compact?: boolean }
  ) =>
    items.map((item) => {
      const active =
        item.href === "/home"
          ? pathname === "/home"
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
      const Icon = item.icon;
      const compact = opts?.compact;
      const featured = Boolean(item.badge);
      return (
        <Link
          key={item.href}
          href={item.href}
          title={item.label}
          onClick={opts?.onNavigate}
          className={cn(
            "group relative flex items-center rounded-btn text-[13.5px] tracking-tight",
            compact ? "justify-center px-0 py-2.5" : "gap-2.5 px-2.5 py-2",
            active
              ? featured
                ? "bg-ink-950 text-white dark:bg-white dark:text-ink-950"
                : "bg-ink-100 text-ink-950 dark:bg-white/[0.07] dark:text-white"
              : featured
                ? "text-ink-800 hover:bg-ink-100 dark:text-ink-100 dark:hover:bg-white/[0.05]"
                : "text-ink-500 hover:bg-ink-100 hover:text-ink-950 dark:text-ink-400 dark:hover:bg-white/[0.05] dark:hover:text-white"
          )}
        >
          {active && !compact ? (
            <span aria-hidden className="absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-full bg-accent-500" />
          ) : null}
          {item.mark ? (
            <AxiomMark
              size={20}
              className={cn(
                "rounded-[6px] ring-1 ring-ink-950/15 dark:ring-white/25",
                active && featured ? "ring-white/55 dark:ring-ink-950/25" : ""
              )}
            />
          ) : Icon ? (
            <Icon
              className={cn("h-[18px] w-[18px] shrink-0", active ? "" : "opacity-70")}
              strokeWidth={active ? 2.1 : 1.75}
            />
          ) : null}
          {!compact ? (
            <span className="flex min-w-0 flex-1 items-center justify-between gap-2">
              <span className="whitespace-nowrap">{item.label}</span>
              {featured ? (
                <span
                  className={cn(
                    "rounded-[7px] px-1.5 py-0.5 font-mono text-[10px] tracking-wide",
                    active
                      ? "bg-white/15 text-white dark:bg-ink-950/10 dark:text-ink-950"
                      : "bg-accent-50 text-accent-800 dark:bg-accent-400/10 dark:text-accent-200"
                  )}
                >
                  {item.badge}
                </span>
              ) : null}
            </span>
          ) : null}
        </Link>
      );
    });

  return (
    <>
      <header className="glass-nav fixed inset-x-0 top-0 z-40 flex h-12 items-center gap-2 px-3 md:hidden">
        <button
          type="button"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-btn text-ink-700 hover:bg-ink-100 dark:text-ink-200 dark:hover:bg-white/[0.06]"
          onClick={() => setMobileOpen(true)}
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <Link href="/home" className="flex min-w-0 items-center gap-2">
          <AxiomMark size={22} />
          <span className="hidden text-sm font-semibold text-ink-950 dark:text-ink-50 min-[420px]:inline">
            AXIOM
          </span>
        </Link>
        <button
          type="button"
          onClick={() => openCommandPalette()}
          className="ml-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-btn text-ink-500 hover:bg-ink-100 dark:hover:bg-white/[0.06]"
          aria-label={t("nav.openCommand")}
        >
          <Search className="h-4 w-4" />
        </button>
        <Link
          href="/tongjie"
          className="shrink-0 whitespace-nowrap rounded-btn bg-ink-950 px-2.5 py-1 text-[12px] font-medium text-white dark:bg-white dark:text-ink-950"
        >
          Axiom community
        </Link>
        <AccountStatus inline className="max-w-[28%] shrink" />
      </header>

      <aside
        className={cn(
          "relative hidden h-full shrink-0 flex-col overflow-y-auto rounded-none border-y-0 border-l-0 border-r border-ink-200/70 bg-[var(--surface)] dark:border-white/[0.06] md:flex",
          ready ? (collapsed ? "w-16" : "w-56") : "w-56",
          collapsed ? "p-2.5" : "p-3"
        )}
      >
        <Link
          href="/home"
          title="Axiom"
          className={cn(
            "group mb-7 flex items-center gap-2.5 px-1",
            collapsed && "mb-5 justify-center px-0"
          )}
        >
          {collapsed ? <AxiomMark size={30} /> : <BrandLockup />}
        </Link>

        <button
          type="button"
          onClick={() => openCommandPalette()}
          className={cn(
            "mb-3 flex items-center rounded-btn border border-ink-200/80 text-[12.5px] text-ink-500 hover:bg-ink-50 dark:border-white/10 dark:hover:bg-white/[0.04]",
            collapsed ? "justify-center py-2" : "gap-2 px-2.5 py-2"
          )}
          title={t("nav.commandHint")}
        >
          <Search className="h-3.5 w-3.5" />
          {!collapsed ? (
            <>
              <span className="flex-1 text-left">{t("common.search")}</span>
              <kbd className="font-mono text-[10px] text-ink-400">Ctrl K</kbd>
            </>
          ) : null}
        </button>

        <nav className="flex flex-1 flex-col gap-0.5">
          {navLinks(learnNav, { compact: collapsed })}
          <div className={cn("my-3 h-px bg-ink-100 dark:bg-white/[0.06]", collapsed && "mx-1")} />
          {navLinks(communityNav, { compact: collapsed })}
          {navLinks([{ href: "/settings", label: t("common.settings"), icon: Settings }], { compact: collapsed })}
        </nav>

        <div className={cn("mt-3 flex flex-col gap-1.5", collapsed && "items-stretch")}>
          <AccountStatus compact={collapsed} />
          <ThemeToggle compact={collapsed} />
          {user ? (
            <button
              type="button"
              onClick={() => logout()}
              title={t("common.logout")}
              className={cn(
                "flex items-center rounded-lg text-sm text-ink-500 hover:bg-ink-100 hover:text-ink-900 dark:hover:bg-ink-800 dark:hover:text-ink-50",
                collapsed ? "justify-center py-2.5" : "gap-2 px-2.5 py-2"
              )}
            >
              <LogOut className="h-4 w-4 shrink-0" />
              {!collapsed ? <span className="truncate">{t("common.logout")}</span> : null}
            </button>
          ) : (
            <Link
              href="/login"
              title={t("common.login")}
              className={cn(
                "flex items-center rounded-lg text-sm text-ink-500 hover:bg-ink-100 hover:text-ink-900 dark:hover:bg-ink-800 dark:hover:text-ink-50",
                collapsed ? "justify-center py-2.5" : "gap-2 px-2.5 py-2",
                pathname === "/login" && "bg-ink-100 text-ink-950 dark:bg-ink-800 dark:text-ink-50"
              )}
            >
              <LogIn className="h-4 w-4 shrink-0" />
              {!collapsed ? <span>{t("common.login")}</span> : null}
            </Link>
          )}
          <button
            type="button"
            onClick={toggleCollapsed}
            className={cn(
              "flex items-center rounded-lg text-ink-400 hover:bg-ink-100 hover:text-ink-700 dark:hover:bg-ink-800",
              collapsed ? "justify-center py-2.5" : "gap-2 px-2.5 py-2 text-xs"
            )}
            aria-label={collapsed ? t("nav.expandSidebar") : t("nav.collapseSidebar")}
            title={collapsed ? t("common.expand") : t("common.collapse")}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
            {!collapsed ? <span>{t("common.collapse")}</span> : null}
          </button>
        </div>
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-ink-950/45 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu overlay"
          />
          <div className="glass absolute inset-y-0 left-0 flex w-[78%] max-w-xs flex-col animate-modalIn p-4">
            <button
              type="button"
              className="mb-3 ml-auto flex h-8 w-8 items-center justify-center rounded-lg text-ink-500 hover:bg-ink-100"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
            >
              <X className="h-4 w-4" />
            </button>
            <Link
              href="/home"
              className="mb-5 flex items-center gap-2.5"
              onClick={() => setMobileOpen(false)}
            >
              <BrandLockup />
            </Link>
            <AccountStatus className="mb-3 px-0.5" />
            <div className="mb-3">
              <ThemeToggle />
            </div>
            <nav className="flex flex-1 flex-col gap-0.5">
              {navLinks(learnNav, { onNavigate: () => setMobileOpen(false) })}
              <div className="my-3 h-px bg-ink-100 dark:bg-ink-800" />
              {navLinks(communityNav, { onNavigate: () => setMobileOpen(false) })}
              {navLinks([{ href: "/settings", label: t("common.settings"), icon: Settings }], { onNavigate: () => setMobileOpen(false) })}
            </nav>
            <div className="mt-3 border-t border-ink-100 pt-3 dark:border-ink-800">
              {user ? (
                <button
                  type="button"
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-ink-600"
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                  }}
                >
                  <LogOut className="h-4 w-4" />
                  {t("common.logout")}
                </button>
              ) : (
                <Link
                  href="/login"
                  className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-ink-600"
                  onClick={() => setMobileOpen(false)}
                >
                  <LogIn className="h-4 w-4" />
                  {t("common.login")}
                </Link>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
