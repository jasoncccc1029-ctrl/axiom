"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Flame,
  FolderOpen,
  Home,
  LayoutGrid,
  MessageSquareText,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  PenLine,
  Plus,
  Search,
  Settings,
  Swords,
  Target,
  UserRound,
  Users,
} from "lucide-react";
import { AxiomMark } from "@/components/brand/AxiomMark";
import { TongjieChromeProvider, useTongjieChrome } from "@/components/tongjie/chrome";
import { LINE } from "@/components/tongjie/ui";
import {
  communityStats,
  getCommunityHome,
  listThreadPosts,
  recommendedPosts,
  SUBJECTS,
  subjectActivity,
  trendingPosts,
  type CommunityPost,
  type ExamSnapshot,
} from "@/lib/community";
import { useI18n } from "@/lib/i18n";
import type { MessageKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const NAV: { href: string; labelKey: MessageKey; icon: typeof Home }[] = [
  { href: "/tongjie", labelKey: "common.home", icon: Home },
  { href: "/tongjie/search", labelKey: "nav.explore", icon: Search },
  { href: "/tongjie/discuss", labelKey: "nav.discuss", icon: MessageSquareText },
  { href: "/tongjie/books", labelKey: "nav.books", icon: BookOpen },
  { href: "/tongjie/resources", labelKey: "nav.resources", icon: FolderOpen },
  { href: "/tongjie/exams", labelKey: "nav.examHall", icon: Swords },
  { href: "/tongjie/groups", labelKey: "nav.groups", icon: Users },
  { href: "/tongjie/quiz", labelKey: "nav.quiz", icon: Swords },
  { href: "/tongjie/challenges", labelKey: "nav.challenges", icon: Target },
  { href: "/tongjie/trending", labelKey: "nav.trending", icon: Flame },
  { href: "/tongjie/more", labelKey: "common.more", icon: LayoutGrid },
  { href: "/tongjie/me", labelKey: "nav.me", icon: UserRound },
  { href: "/tongjie/settings", labelKey: "common.settings", icon: Settings },
];

const PRIMARY_NAV = new Set(["/tongjie", "/tongjie/search", "/tongjie/discuss", "/tongjie/books", "/tongjie/more", "/tongjie/me"]);

const MOBILE_NAV: { href: string; labelKey: MessageKey; icon: typeof Home }[] = [
  { href: "/tongjie", labelKey: "common.home", icon: Home },
  { href: "/tongjie/search", labelKey: "nav.explore", icon: Search },
  { href: "/tongjie/discuss", labelKey: "nav.discuss", icon: MessageSquareText },
  { href: "/tongjie/me", labelKey: "nav.me", icon: UserRound },
];

function isActive(pathname: string, href: string) {
  if (href === "/tongjie") return pathname === "/tongjie";
  if (href === "/tongjie/me") return pathname === "/tongjie/me" || pathname.startsWith("/tongjie/u/");
  return pathname.startsWith(href);
}

export function TongjieShell({ children }: { children: React.ReactNode }) {
  return (
    <TongjieChromeProvider>
      <TongjieShellInner>{children}</TongjieShellInner>
    </TongjieChromeProvider>
  );
}

function TongjieShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { t } = useI18n();
  const { navCollapsed, railCollapsed, toggleNav, toggleRail } = useTongjieChrome();
  const showLabels = !navCollapsed;
  const navItems = showLabels ? NAV : NAV.filter((item) => PRIMARY_NAV.has(item.href));
  const onPrimary = NAV.some((item) => PRIMARY_NAV.has(item.href) && isActive(pathname, item.href));

  return (
    <div className="tj fixed inset-0 z-40 overflow-hidden text-neutral-950 dark:text-neutral-50">
      <div className="flex h-full">
        <aside
          className={cn(
            "tj-noscroll hidden min-h-0 shrink-0 flex-col overflow-y-auto py-4 transition-[width,padding] duration-200 md:flex",
            showLabels ? "w-[248px] px-3" : "w-[72px] items-center px-2"
          )}
        >
          <Link
            href="/tongjie"
            className={cn(
              "mb-5 flex items-center rounded-xl py-1 transition hover:bg-neutral-100/80 active:scale-[0.98] dark:hover:bg-white/[0.05]",
              showLabels ? "gap-2.5 px-2" : "h-11 w-11 justify-center"
            )}
            aria-label="Axiom community"
          >
            <AxiomMark size={28} />
            {showLabels ? (
              <span className="min-w-0">
                <span className="block whitespace-nowrap text-[14px] font-semibold leading-5">Axiom community</span>
              </span>
            ) : null}
          </Link>
          <nav className={cn("flex flex-1 flex-col gap-1", showLabels ? "" : "items-center")}>
            {navItems.map((item) => {
              const active = isActive(pathname, item.href) || (!showLabels && item.href === "/tongjie/more" && !onPrimary);
              const Icon = item.icon;
              const label = t(item.labelKey);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={label}
                  aria-label={label}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-11 items-center rounded-xl text-[15px] transition duration-150 active:scale-[0.98]",
                    showLabels ? "w-full gap-3 px-3" : "w-11 justify-center",
                    active
                      ? "bg-neutral-100 font-semibold text-neutral-950 dark:bg-white/[0.08] dark:text-white"
                      : "text-neutral-600 hover:bg-neutral-100/80 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-white/[0.05] dark:hover:text-white"
                  )}
                >
                  <Icon className="h-[22px] w-[22px] shrink-0" strokeWidth={active ? 2.2 : 1.75} />
                  {showLabels ? <span>{label}</span> : null}
                </Link>
              );
            })}
          </nav>
          <div className={cn("mt-3 flex flex-col gap-1", showLabels ? "" : "items-center")}>
            <Link
              href="/"
              title="Axiom"
              aria-label="Axiom"
              className={cn(
                "flex h-11 items-center rounded-xl text-[14px] text-neutral-500 transition hover:bg-neutral-100/80 hover:text-neutral-900 dark:hover:bg-white/[0.05] dark:hover:text-white",
                showLabels ? "w-full gap-3 px-3" : "w-11 justify-center"
              )}
            >
              <AxiomMark size={20} />
              {showLabels ? <span>Axiom</span> : null}
            </Link>
            <button
              type="button"
              onClick={toggleNav}
              aria-expanded={!navCollapsed}
              aria-label={navCollapsed ? t("nav.expandNav") : t("nav.collapseNav")}
              title={navCollapsed ? t("common.expand") : t("common.collapse")}
              className={cn(
                "flex h-11 items-center rounded-xl text-[13px] text-neutral-500 transition hover:bg-neutral-100/80 hover:text-neutral-900 dark:hover:bg-white/[0.05] dark:hover:text-white",
                showLabels ? "w-full gap-3 px-3" : "w-11 justify-center"
              )}
            >
              {navCollapsed ? <PanelLeftOpen className="h-5 w-5" strokeWidth={1.75} /> : <PanelLeftClose className="h-5 w-5" strokeWidth={1.75} />}
              {showLabels ? <span>{t("common.collapse")}</span> : null}
            </button>
            <Link
              href="/tongjie?compose=1"
              aria-label={t("common.post")}
              title={t("common.post")}
              className={cn(
                "mt-2 flex items-center justify-center rounded-full bg-neutral-950 text-white transition hover:bg-neutral-800 active:scale-95 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200",
                showLabels ? "h-11 w-full gap-2 text-[15px] font-semibold" : "h-12 w-12"
              )}
            >
              {showLabels ? <PenLine className="h-5 w-5" strokeWidth={2} /> : <Plus className="h-6 w-6" strokeWidth={2.2} />}
              {showLabels ? <span>{t("common.post")}</span> : null}
            </Link>
          </div>
        </aside>

        <div className="flex min-h-0 min-w-0 flex-1 justify-center">
          <main
            className={cn(
              "tj-fade flex min-h-0 w-full max-w-[880px] flex-1 flex-col overflow-hidden pb-[calc(68px+env(safe-area-inset-bottom))] md:pb-0"
            )}
          >
            {children}
          </main>
        </div>

        {railCollapsed ? null : <RightRail />}
      </div>

      {railCollapsed ? (
        <button
          type="button"
          onClick={toggleRail}
          aria-expanded={false}
          aria-label={t("nav.expandTrending")}
          title={t("nav.expandTrending")}
          className="fixed right-4 top-4 z-50 hidden h-10 w-10 items-center justify-center rounded-full text-neutral-500 transition hover:bg-neutral-100/80 hover:text-neutral-900 dark:hover:bg-white/[0.05] dark:hover:text-white lg:flex"
        >
          <PanelRightOpen className="h-5 w-5" strokeWidth={1.75} />
        </button>
      ) : null}

      <nav
        className={cn(
          "fixed inset-x-0 bottom-0 z-50 flex border-t bg-white/95 px-1 pb-[max(0.4rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-[18px] dark:bg-[#0b0d10]/95 md:hidden",
          LINE
        )}
      >
        {MOBILE_NAV.slice(0, 2).map((item) => (
          <MobileItem key={item.href} item={item} pathname={pathname} />
        ))}
        <Link
          href="/tongjie?compose=1"
          className="flex flex-1 flex-col items-center gap-0.5 py-0.5 text-[11px] font-medium text-neutral-500 transition active:scale-95"
        >
          <span className="flex h-8 w-11 items-center justify-center rounded-full bg-neutral-950 text-white dark:bg-white dark:text-neutral-950">
            <Plus className="h-[18px] w-[18px]" strokeWidth={2.2} />
          </span>
          {t("common.post")}
        </Link>
        {MOBILE_NAV.slice(2).map((item) => (
          <MobileItem key={item.href} item={item} pathname={pathname} />
        ))}
      </nav>
    </div>
  );
}

function MobileItem({
  item,
  pathname,
}: {
  item: (typeof MOBILE_NAV)[number];
  pathname: string;
}) {
  const { t } = useI18n();
  const active = isActive(pathname, item.href);
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex flex-1 flex-col items-center gap-0.5 py-0.5 text-[11px] font-medium transition-colors active:scale-95",
        active ? "text-neutral-950 dark:text-white" : "text-neutral-500"
      )}
    >
      <span className="flex h-8 w-14 items-center justify-center">
        <Icon className="h-[22px] w-[22px]" strokeWidth={active ? 2.3 : 1.75} />
      </span>
      {t(item.labelKey)}
    </Link>
  );
}

function RightRail() {
  const { t } = useI18n();
  const { toggleRail } = useTongjieChrome();
  const [exam, setExam] = useState<ExamSnapshot | null>(null);
  const [posts, setPosts] = useState<CommunityPost[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    void getCommunityHome()
      .then((home) => setExam(home.exam))
      .catch(() => setExam(null));
    void listThreadPosts({})
      .then((rows) => {
        setPosts(rows);
        setError(false);
      })
      .catch(() => {
        setPosts([]);
        setError(true);
      });
  }, []);

  const trending = useMemo(() => (posts ? trendingPosts(posts.filter((post) => post.like_count + post.comment_count > 0), 5) : []), [posts]);
  const subjects = useMemo(() => (posts ? subjectActivity(posts) : []), [posts]);
  const stats = useMemo(() => (posts ? communityStats(posts) : null), [posts]);
  const recommended = useMemo(() => (posts ? recommendedPosts(posts, 4) : []), [posts]);
  const popularSubjects = subjects.length > 0 ? subjects : SUBJECTS.map((subject) => ({ subject, count: 0 }));

  return (
    <aside className="tj-noscroll hidden w-[320px] shrink-0 overflow-y-auto px-5 py-5 lg:block">
      <div className="mb-3 flex items-center justify-end">
        <button
          type="button"
          onClick={toggleRail}
          aria-expanded={true}
          aria-label={t("nav.collapseTrending")}
          title={t("common.collapse")}
          className="flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-[13px] text-neutral-500 transition hover:bg-neutral-50 hover:text-neutral-900 dark:hover:bg-white/[0.05] dark:hover:text-white"
        >
          <PanelRightClose className="h-4 w-4" strokeWidth={1.75} />
          {t("common.collapse")}
        </button>
      </div>
      {exam ? (
        <section className={cn("rounded-2xl border px-4 py-4", LINE)}>
          <p className="text-[12px] font-medium text-neutral-500">{t("community.countdown")}</p>
          <p className="mt-1 text-[28px] font-semibold tabular-nums tracking-tight">
            {exam.phase === "before" ? exam.days_left : exam.phase === "during" ? t("community.during") : t("community.ended")}
            {exam.phase === "before" ? <span className="ml-1 text-[14px] font-normal text-neutral-500">{t("community.days")}</span> : null}
          </p>
          <p className="mt-2 text-[12.5px] leading-5 text-neutral-500">1/22–1/24</p>
        </section>
      ) : null}

      <RailSection title={t("community.hotDiscuss")} href="/tongjie/trending">
        {posts === null ? <p className="px-1 py-3 text-[13px] text-neutral-500">{t("common.loading")}…</p> : null}
        {posts && trending.length === 0 ? (
          <p className="px-1 py-3 text-[13px] leading-6 text-neutral-500">
            {error ? t("community.noDiscuss") : t("community.noHot")}
          </p>
        ) : null}
        {trending.map((post) => (
          <Link key={post.id} href={`/tongjie/p/${post.id}`} className="block rounded-xl px-1 py-2.5 transition hover:bg-neutral-50 dark:hover:bg-white/[0.04]">
            <p className="line-clamp-2 text-[14px] font-medium leading-5">{post.title || post.body}</p>
            <p className="mt-1 text-[12px] tabular-nums text-neutral-500">
              {t("community.engagement", { board: post.board, likes: post.like_count, comments: post.comment_count })}
            </p>
          </Link>
        ))}
      </RailSection>

      <RailSection title={t("community.hotSubjects")} href="/tongjie/search">
        {posts === null ? <p className="px-1 py-3 text-[13px] text-neutral-500">{t("common.loading")}…</p> : null}
        {posts && subjects.length === 0 ? (
          <p className="px-1 py-3 text-[13px] leading-6 text-neutral-500">{t("community.noSubjects")}</p>
        ) : null}
        {posts && subjects.length > 0
          ? popularSubjects.slice(0, 6).map((item) => (
              <Link
                key={item.subject}
                href={`/tongjie?board=${encodeURIComponent(item.subject)}`}
                className="flex items-center justify-between rounded-xl px-1 py-2 text-[14px] transition hover:bg-neutral-50 dark:hover:bg-white/[0.04]"
              >
                <span>{item.subject}</span>
                <span className="tabular-nums text-neutral-500">{t("community.count", { count: item.count })}</span>
              </Link>
            ))
          : null}
      </RailSection>

      <RailSection title={t("community.activity")}>
        {posts === null ? <p className="px-1 py-3 text-[13px] text-neutral-500">{t("common.loading")}…</p> : null}
        {stats && stats.posts === 0 ? (
          <p className="px-1 py-3 text-[13px] leading-6 text-neutral-500">
            {error ? t("community.noStats") : t("community.noPosts")}
          </p>
        ) : null}
        {stats && stats.posts > 0 ? (
          <dl className="grid grid-cols-2 gap-2 px-1 py-2">
            <Stat label={t("community.posts")} value={stats.posts} />
            <Stat label={t("community.authors")} value={stats.authors} />
            <Stat label={t("community.likes")} value={stats.likes} />
            <Stat label={t("community.comments")} value={stats.comments} />
          </dl>
        ) : null}
      </RailSection>

      <RailSection title={t("community.recommended")} href="/tongjie">
        {posts === null ? <p className="px-1 py-3 text-[13px] text-neutral-500">{t("common.loading")}…</p> : null}
        {posts && recommended.length === 0 ? (
          <p className="px-1 py-3 text-[13px] leading-6 text-neutral-500">{t("community.noRecommend")}</p>
        ) : null}
        {recommended.map((post) => (
          <Link key={post.id} href={`/tongjie/p/${post.id}`} className="block rounded-xl px-1 py-2.5 transition hover:bg-neutral-50 dark:hover:bg-white/[0.04]">
            <p className="line-clamp-2 text-[14px] font-medium leading-5">{post.title || post.body}</p>
            <p className="mt-1 text-[12px] text-neutral-500">
              {post.author_name}
              {post.editorial || post.demo ? ` · ${t("community.demo")}` : ""} · {post.board}
            </p>
          </Link>
        ))}
      </RailSection>

      <p className="mt-5 px-1 text-[12px] leading-5 text-neutral-400">
        {t("community.disclaimer")}
      </p>
    </aside>
  );
}

function RailSection({ title, href, children }: { title: string; href?: string; children: React.ReactNode }) {
  const { t } = useI18n();
  return (
    <section className={cn("mt-4 rounded-2xl border px-3 py-3", LINE)}>
      <div className="flex items-center justify-between px-1">
        <h2 className="text-[14px] font-semibold">{title}</h2>
        {href ? (
          <Link href={href} className="text-[12.5px] text-neutral-500 transition hover:text-accent-600">
            {t("common.view")}
          </Link>
        ) : null}
      </div>
      <div className="mt-1">{children}</div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl bg-neutral-50 px-3 py-2.5 dark:bg-white/[0.04]">
      <dt className="text-[12px] text-neutral-500">{label}</dt>
      <dd className="mt-0.5 text-[18px] font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
